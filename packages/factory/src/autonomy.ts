import { addEntry } from "./library.ts";
import {
	answerDecision,
	createDecision,
	type FactoryPaths,
	loadDecisions,
	loadGraph,
	loadPolicies,
	readLedger,
	saveDecision,
	savePolicies,
} from "./state.ts";
import type { AutonomyLevel, Clock, Decision, Policy } from "./types.ts";
import { NEVER_PROMOTABLE_CLASSES } from "./types.ts";

const LEVELS: readonly AutonomyLevel[] = ["ask", "propose", "act", "silent"];
const DEFAULT_AFTER_MS = 24 * 60 * 60 * 1000;
const STREAK = 3;
const MIN_WORD_CHARS = 5;
const MAX_TRIGGERS = 5;
const MAX_QUESTION_CHARS = 300;

function neverPromotable(cls: string): boolean {
	return (NEVER_PROMOTABLE_CLASSES as readonly string[]).includes(cls);
}

export function levelFor(policies: Record<string, Policy>, cls: string): AutonomyLevel {
	if (neverPromotable(cls)) return "ask";
	return policies[cls]?.level ?? "ask";
}

function nextLevel(level: AutonomyLevel): AutonomyLevel {
	return LEVELS[Math.min(LEVELS.indexOf(level) + 1, LEVELS.length - 1)] as AutonomyLevel;
}

function prevLevel(level: AutonomyLevel): AutonomyLevel {
	return LEVELS[Math.max(LEVELS.indexOf(level) - 1, 0)] as AutonomyLevel;
}

/** Files a new decision according to its class's level. Returns "applied" when the factory answered it under policy. */
export function fileDecision(
	paths: FactoryPaths,
	draft: Omit<Decision, "id" | "createdAt">,
	clock: Clock,
): { decision: Decision; outcome: "asked" | "proposed" | "applied" } {
	const policies = loadPolicies(paths);
	const level = levelFor(policies, draft.class);
	const optionIds = draft.options.map((o) => o.id);
	const ask = () => ({ decision: createDecision(paths, draft, clock), outcome: "asked" as const });

	// A policy answer that parked these beats before did not hold (the beats came back and parked again), so
	// the owner decides this time instead of the factory looping on its own choice.
	if (level !== "ask" && draft.parks.length > 0) {
		const looped = loadDecisions(paths).some(
			(d) => d.class === draft.class && d.answer?.byPolicy === true && d.parks.some((b) => draft.parks.includes(b)),
		);
		if (looped) return ask();
	}

	if (level === "propose") {
		if (!draft.factoryChoice) return ask();
		const defaultAt = new Date(clock.now().getTime() + DEFAULT_AFTER_MS).toISOString();
		return { decision: createDecision(paths, { ...draft, defaultAt }, clock), outcome: "proposed" };
	}
	if (level === "act" || level === "silent") {
		// The policy was approved for one option; it does not cover a different recommendation.
		const policy = policies[draft.class];
		const option = policy?.option ?? draft.factoryChoice;
		if (!option || !optionIds.includes(option) || draft.factoryChoice !== option) return ask();
		const created = createDecision(paths, draft, clock);
		const decision = answerDecision(paths, created.id, {
			option,
			channel: "policy",
			at: clock.now().toISOString(),
			byPolicy: true,
		});
		return { decision, outcome: "applied" };
	}
	return ask();
}

/** Answers propose-level decisions whose defaultAt has passed. Returns the ids answered. */
export function applyDefaults(paths: FactoryPaths, clock: Clock): string[] {
	const now = clock.now();
	const answered: string[] = [];
	const policies = loadPolicies(paths);
	for (const d of loadDecisions(paths)) {
		if (d.answer || !d.defaultAt || !d.factoryChoice) continue;
		if (Date.parse(d.defaultAt) > now.getTime()) continue;
		// The level may have been lowered (a reversal) since the default was set; then the owner decides.
		if (levelFor(policies, d.class) === "ask") {
			saveDecision(paths, { ...d, defaultAt: undefined });
			continue;
		}
		answerDecision(paths, d.id, {
			option: d.factoryChoice,
			channel: "policy-default",
			at: now.toISOString(),
			byPolicy: true,
		});
		answered.push(d.id);
	}
	return answered;
}

/** Called after an owner answer: may file a policy proposal; applies an approved policy decision. */
export function onAnswered(paths: FactoryPaths, decision: Decision, clock: Clock): void {
	if (decision.class === "policy") {
		applyPolicyAnswer(paths, decision, clock);
		return;
	}
	if (neverPromotable(decision.class) || decision.answer?.byPolicy) return;
	const cls = decision.class;
	const all = loadDecisions(paths);
	const rejections = all
		.filter((d) => d.class === "policy" && d.meta?.targetClass === cls && d.answer?.option === "reject")
		.map((d) => Date.parse((d.answer as NonNullable<Decision["answer"]>).at));
	const lastRejection = Math.max(0, ...rejections);

	const recent = all
		.filter((d) => d.class === cls && d.answer && !d.reversedAt && !d.answer.byPolicy)
		.sort(
			(a, b) =>
				Date.parse((a.answer as NonNullable<Decision["answer"]>).at) -
				Date.parse((b.answer as NonNullable<Decision["answer"]>).at),
		)
		.slice(-STREAK);
	if (recent.length < STREAK) return;
	const option = recent[0]?.answer?.option;
	if (!recent.every((d) => d.answer?.option === option && d.factoryChoice === option)) return;
	if (recent.some((d) => Date.parse((d.answer as NonNullable<Decision["answer"]>).at) <= lastRejection)) return;
	if (all.some((d) => d.class === "policy" && !d.answer && d.meta?.targetClass === cls)) return;

	const current = levelFor(loadPolicies(paths), cls);
	if (current === "silent" || !option) return;
	const ownerAnswered = all.filter((d) => d.class === cls && d.answer && !d.answer.byPolicy);
	const agreed = ownerAnswered.filter((d) => d.answer?.option === d.factoryChoice).length;
	createDecision(
		paths,
		{
			class: "policy",
			question: `For '${cls}' decisions you chose '${option}' the last ${STREAK} times, matching my recommendation each time. Over all, you agreed with my recommendation in ${agreed} of ${ownerAnswered.length} answered '${cls}' decisions. Let me decide these myself (next level: ${nextLevel(current)})?`,
			context: `Decisions: ${recent.map((d) => d.id).join(", ")}.`,
			options: [
				{ id: "approve", label: "Approve" },
				{ id: "reject", label: "Reject" },
			],
			recommendation: "approve",
			factoryChoice: "approve",
			parks: [],
			meta: { targetClass: cls, option },
		},
		clock,
	);
}

function applyPolicyAnswer(paths: FactoryPaths, decision: Decision, clock: Clock): void {
	if (decision.answer?.option !== "approve") return;
	const cls = decision.meta?.targetClass;
	if (!cls || neverPromotable(cls)) return;
	const policies = loadPolicies(paths);
	const from = levelFor(policies, cls);
	if (from === "silent") return;
	const to = nextLevel(from);
	const at = clock.now().toISOString();
	const existing = policies[cls];
	policies[cls] = {
		class: cls,
		level: to,
		option: decision.meta?.option,
		approvedAt: at,
		history: [...(existing?.history ?? []), { at, from, to, reason: `owner approved ${decision.id}` }],
	};
	savePolicies(paths, policies);
}

/** Lowercase words of at least five characters from the titles of the parked beats, at most five. */
function triggerWords(paths: FactoryPaths, beatIds: string[]): string[] {
	let titles: string[];
	try {
		const graph = loadGraph(paths);
		titles = beatIds.flatMap((id) => graph.filter((b) => b.id === id).map((b) => b.title));
	} catch {
		return [];
	}
	const words = titles
		.flatMap((t) => t.toLowerCase().match(/[a-z0-9]+/g) ?? [])
		.filter((w) => w.length >= MIN_WORD_CHARS);
	return [...new Set(words)].slice(0, MAX_TRIGGERS);
}

/** Owner reversed a decision: lower its class one level, and keep what the correction taught as a lesson. */
export function onReversed(paths: FactoryPaths, decision: Decision, clock: Clock): void {
	const existing = loadPolicies(paths)[decision.class];
	if (existing) {
		const policies = loadPolicies(paths);
		const policy = policies[decision.class] as Policy;
		const from = policy.level;
		const to = prevLevel(from);
		if (to !== from) {
			policy.level = to;
			policy.history = [
				...policy.history,
				{ at: clock.now().toISOString(), from, to, reason: `owner reversed ${decision.id}` },
			];
			savePolicies(paths, policies);
		}
	}
	if (decision.parks.length === 0) return;
	const trigger = triggerWords(paths, decision.parks);
	// Never always-loaded: with no usable trigger the lesson is rejected rather than loaded everywhere.
	addEntry(
		paths,
		{
			id: `owner-correction-${decision.id}`,
			rung: "lesson",
			trigger,
			advice: `The owner reversed '${decision.answer?.option ?? "?"}' for a '${decision.class}' decision: ${decision.question.slice(0, MAX_QUESTION_CHARS)}`,
			evidence: [
				{
					kind: "owner-correction",
					beats: decision.parks,
					signature: decision.id,
					detail: `reversed ${decision.id}`,
				},
			],
			confidence: "medium",
		},
		readLedger(paths),
		clock,
	);
}
