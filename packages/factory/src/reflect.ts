import { budgetStatus } from "./budget.ts";
import { withGuard } from "./guard.ts";
import { addEntry } from "./library.ts";
import { appendLedger, type FactoryPaths, loadConfig } from "./state.ts";
import type {
	BeatSpec,
	BeatState,
	Clock,
	Evidence,
	Executor,
	LedgerRow,
	LibraryEntry,
	OutboundMessage,
} from "./types.ts";

export interface ReflectOptions {
	paths: FactoryPaths;
	executor: Executor;
	beat: BeatSpec;
	state: BeatState;
	ledger: LedgerRow[];
	clock: Clock;
	/** Worktree holding the beat's final state, read-only for the reflector. */
	workdir: string;
	timeoutMs: number;
	/** Delivers a tamper alert. */
	notify?: (msg: OutboundMessage) => Promise<void>;
}

const CONFIDENCES: readonly string[] = ["low", "medium", "high"];

function buildTask(beat: BeatSpec, ledger: LedgerRow[]): string {
	const rows = ledger
		.filter((r) => r.type === "attempt" && r.beat === beat.id)
		.map((r) =>
			r.type === "attempt"
				? `- phase=${r.phase} attempt=${r.attempt} ok=${r.ok} failure=${r.failure ?? "(none)"}`
				: "",
		);
	return [
		"You are reviewing one finished unit of work (a beat) to extract lessons that will help future beats in this project.",
		"",
		`Beat ${beat.id}: ${beat.title}`,
		`Task: ${beat.task}`,
		`Check: ${beat.check}`,
		"",
		"Attempts recorded for this beat:",
		rows.length > 0 ? rows.join("\n") : "- (none)",
		"",
		"Propose lessons that would have prevented a failure or saved work. Every lesson needs evidence the factory can verify against the attempt rows above:",
		'- "check-flip": the beat failed with failure signature S and a later attempt passed. beats = [this beat id], signature = S exactly as written above.',
		'- "repeat": the same failure signature S appears in at least 2 distinct beats. Only usable if you can name beats whose rows show it.',
		'- "owner-correction": signature is the id of a decision the owner reversed.',
		"A lesson whose evidence does not match the recorded rows is discarded, so copy signatures exactly. Do not invent evidence.",
		"",
		"Do not edit any files.",
		"Answer with exactly one ```json block holding an array of objects:",
		'{"id": "lowercase-kebab-id", "trigger": ["keyword", ...], "advice": "one or two sentences, at most 600 characters", "evidence": [{"kind": "check-flip", "beats": ["<beat id>"], "signature": "<signature>", "detail": "<why>"}], "confidence": "low|medium|high"}',
		"An empty array [] is a normal and often correct answer.",
	].join("\n");
}

function lastJsonBlock(text: string): string | null {
	let last: string | null = null;
	for (const m of text.matchAll(/```json[^\S\n]*\n([\s\S]*?)```/g)) last = m[1] ?? null;
	return last;
}

function toDraft(item: unknown): Omit<LibraryEntry, "createdAt" | "stats"> | null {
	if (typeof item !== "object" || item === null) return null;
	const i = item as Record<string, unknown>;
	if (typeof i.id !== "string" || typeof i.advice !== "string") return null;
	const trigger = Array.isArray(i.trigger) ? i.trigger.filter((t): t is string => typeof t === "string") : [];
	const evidence = Array.isArray(i.evidence) ? (i.evidence as Evidence[]) : [];
	const confidence = typeof i.confidence === "string" && CONFIDENCES.includes(i.confidence) ? i.confidence : "low";
	return {
		id: i.id,
		rung: "lesson",
		trigger: trigger.map((t) => t.toLowerCase()),
		advice: i.advice,
		evidence,
		confidence: confidence as LibraryEntry["confidence"],
	};
}

export async function reflectOnBeat(opts: ReflectOptions): Promise<{ added: string[]; rejected: string[] }> {
	const { paths, beat, state, ledger, clock } = opts;
	// Held-out beats exist to confirm adoption by replay; the reflector must never see them.
	if (state.heldOut) return { added: [], rejected: [] };

	const config = loadConfig(paths);
	const budget = budgetStatus(paths, config, clock);
	if (budget.stop) {
		appendLedger(paths, {
			type: "library",
			at: clock.now().toISOString(),
			entry: `reflect:${beat.id}`,
			event: "rejected",
			detail: `reflection skipped: ${budget.stop}`,
		});
		return { added: [], rejected: [] };
	}

	const task = buildTask(beat, ledger);
	const res = await withGuard(
		paths,
		config,
		`reflection of beat ${beat.id}`,
		(signal) =>
			opts.executor.run({
				workdir: opts.workdir,
				task,
				skills: [],
				appendSystemPrompt: "",
				timeoutMs: opts.timeoutMs,
				signal,
			}),
		{ clock, notify: opts.notify, usageOf: (r) => ({ ...r.usage, complete: r.complete }), workdir: opts.workdir },
	);
	appendLedger(paths, {
		type: "attempt",
		at: clock.now().toISOString(),
		cycleId: "reflect",
		beat: beat.id,
		phase: "reflect",
		attempt: state.attempts,
		ok: res.exitCode === 0 && !res.error,
		usage: { ...res.usage, complete: res.complete },
		toolCalls: res.toolCalls,
		durationMs: res.durationMs,
		libraryLoaded: [],
	});

	const added: string[] = [];
	const rejected: string[] = [];
	const block = lastJsonBlock(res.finalText);
	if (block === null) return { added, rejected };
	let items: unknown;
	try {
		items = JSON.parse(block);
	} catch {
		return { added, rejected };
	}
	if (!Array.isArray(items)) return { added, rejected };
	for (const [n, item] of items.entries()) {
		const draft = toDraft(item);
		if (!draft) {
			rejected.push(`item-${n}`);
			continue;
		}
		const out = addEntry(paths, draft, ledger, clock, { requireBeat: beat.id });
		(out.added ? added : rejected).push(draft.id);
	}
	return { added, rejected };
}
