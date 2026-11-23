// Library maintenance pass: retire, draft skills from proven lessons, adopt by replay.
// Rungs "script" and "check" are never auto-promoted: a script runs unreviewed code and a
// check changes what counts as done, so both need the owner (file a decision instead).
// A skill is promoted only after the sample replay and the held-out confirmation both adopt it and the
// "library-promotion" decision is answered approve (by the owner, or by policy once the owner has earned that level).
import * as fs from "node:fs";
import * as path from "node:path";
import { fileDecision } from "./autonomy.ts";
import { budgetStatus } from "./budget.ts";
import { sweepSessionDirs } from "./executor.ts";
import { addWorktree, headCommit, removeWorktree } from "./git.ts";
import { isolationProblem, pauseRequested, TamperError, withGuard } from "./guard.ts";
import { loadLibrary, overBudget, promotionCandidates, retireEntry, retireStale, updateEntry } from "./library.ts";
import { drainQueue, factoryHome, flushQueue } from "./queue.ts";
import { hasEligibleBeats, replayEntry, replayLibrary } from "./replay.ts";
import {
	acquireLock,
	appendLedger,
	type FactoryPaths,
	loadBeatStates,
	loadConfig,
	loadControl,
	loadDecisions,
	loadGraph,
	readLedger,
} from "./state.ts";
import type { Clock, Executor, LibraryEntry, OutboundMessage } from "./types.ts";

const PROMOTION_CLASS = "library-promotion";
const ID_PATTERN = /^[a-z0-9][a-z0-9-]*$/;

export interface ImproveResult {
	retired: string[];
	/** Entries whose rung changed to skill during this pass (after an approved library-promotion decision). */
	promoted: string[];
	rejected: string[];
	/** Entries whose skill draft passed both replays and now waits on a library-promotion decision. */
	proposed: string[];
	/** Held-out confirmation: entry id -> adopted on held-out beats. */
	confirmed: Record<string, boolean>;
}

function draftTask(entry: LibraryEntry): string {
	return [
		"Write a skill file that turns the following proven lesson into a reusable procedure for future work in this repository.",
		"",
		`Lesson id: ${entry.id}`,
		`Triggers: ${entry.trigger.join(", ") || "(always)"}`,
		`Lesson: ${entry.advice}`,
		`Evidence: ${entry.evidence.map((e) => `${e.kind} ${e.signature}: ${e.detail}`).join("; ")}`,
		"",
		"Requirements:",
		`- YAML frontmatter with name: ${entry.id} and a description that includes a sentence saying when to use the skill.`,
		"- Then the concrete procedure, short and checkable.",
		"- No secrets, tokens or absolute local paths.",
		"- Do not edit files; answer with the whole SKILL.md inside exactly one ```markdown block.",
	].join("\n");
}

function lastMarkdownBlock(text: string): string | null {
	let last: string | null = null;
	for (const m of text.matchAll(/```markdown[^\S\n]*\n([\s\S]*?)\n```/g)) last = m[1] ?? null;
	return last && last.trim().length > 0 ? last : null;
}

function skillArtifactFor(id: string): string {
	return path.join("skills", id, "SKILL.md");
}

/**
 * Applies answered library-promotion decisions: approve turns the lesson into a skill, reject deletes the draft,
 * a reversed approval demotes it again. Idempotent; call it from the cycle or daemon after decisions change.
 */
export function applyLibraryDecisions(paths: FactoryPaths, clock: Clock): string[] {
	const promoted: string[] = [];
	const at = () => clock.now().toISOString();
	const library = loadLibrary(paths);
	for (const d of loadDecisions(paths)) {
		if (d.class !== PROMOTION_CLASS || !d.answer) continue;
		const id = d.meta?.entry;
		if (!id || !ID_PATTERN.test(id)) continue;
		const entry = library.find((e) => e.id === id);
		const artifact = skillArtifactFor(id);
		const skillDir = path.join(paths.libraryDir, "skills", id);
		if (d.reversedAt) {
			if (entry?.rung === "skill" && entry.artifact === artifact && d.answer.option === "approve") {
				updateEntry(paths, id, (e) => {
					e.rung = "lesson";
					e.artifact = undefined;
				});
				fs.rmSync(skillDir, { recursive: true, force: true });
				appendLedger(paths, {
					type: "library",
					at: at(),
					entry: id,
					event: "rejected",
					detail: "promotion reversed by the owner",
				});
			}
			continue;
		}
		if (!entry || entry.retiredAt || entry.rung !== "lesson") continue;
		if (d.answer.option !== "approve") {
			fs.rmSync(skillDir, { recursive: true, force: true });
			continue;
		}
		if (!fs.existsSync(path.join(paths.libraryDir, artifact))) {
			appendLedger(paths, {
				type: "library",
				at: at(),
				entry: id,
				event: "rejected",
				detail: "approved skill draft is missing",
			});
			continue;
		}
		updateEntry(paths, id, (e) => {
			e.rung = "skill";
			e.artifact = artifact;
		});
		appendLedger(paths, {
			type: "library",
			at: at(),
			entry: id,
			event: "promoted",
			detail: `lesson -> skill (${artifact}) by ${d.id}`,
		});
		promoted.push(id);
	}
	return promoted;
}

export interface ImproveOptions {
	paths: FactoryPaths;
	executor: Executor;
	clock: Clock;
	timeoutMs: number;
	sample: number;
	/** Delivers a tamper alert. */
	notify?: (msg: OutboundMessage) => Promise<void>;
}

export async function improveLibrary(opts: ImproveOptions): Promise<ImproveResult> {
	const { paths } = opts;
	const result: ImproveResult = { retired: [], promoted: [], rejected: [], proposed: [], confirmed: {} };
	// Callers must not hold the lock themselves: it is not re-entrant.
	const release = acquireLock(paths);
	if (!release) return result;
	try {
		const noIsolation = isolationProblem(loadConfig(paths));
		if (noIsolation) throw new Error(`refusing to run sessions: ${noIsolation}`);
		drainQueue(paths, opts.clock);
		await improveLocked(opts, result);
	} catch (err) {
		// The guard already restored state, paused the factory, filed the decision and sent the alert.
		if (!(err instanceof TamperError)) throw err;
	} finally {
		try {
			drainQueue(paths, opts.clock);
		} finally {
			release();
		}
		flushQueue(paths, opts.clock);
	}
	return result;
}

async function improveLocked(opts: ImproveOptions, result: ImproveResult): Promise<void> {
	const { paths, executor, clock } = opts;
	const at = () => clock.now().toISOString();
	const config = loadConfig(paths);

	// Under the lock: nothing of ours is running, so any leftover agent or prompt dir is stale.
	sweepSessionDirs([factoryHome(paths), paths.worktreesDir]);
	result.promoted.push(...applyLibraryDecisions(paths, clock));
	result.retired = retireStale(paths, loadLibrary(paths), readLedger(paths), clock);
	for (const id of overBudget(loadLibrary(paths), config.alwaysLoadedBudgetBytes)) {
		if (retireEntry(paths, id, "always-loaded entries exceed the byte budget; weakest retired", clock)) {
			result.retired.push(id);
		}
	}

	const beats = loadGraph(paths);
	const states = loadBeatStates(paths);
	// A draft already waiting on the owner, or one the owner declined, is not drafted again.
	const blocked = new Set(
		loadDecisions(paths)
			.filter((d) => d.class === PROMOTION_CLASS && (!d.answer || d.answer.option !== "approve" || d.reversedAt))
			.map((d) => d.meta?.entry),
	);
	const candidates = promotionCandidates(loadLibrary(paths)).filter((e) => !blocked.has(e.id));

	for (const candidate of candidates) {
		drainQueue(paths, clock);
		if (budgetStatus(paths, config, clock).stop || loadControl(paths).paused) break;
		const original = loadLibrary(paths).find((e) => e.id === candidate.id);
		if (!original || original.retiredAt || original.rung !== "lesson") continue;
		const artifact = skillArtifactFor(original.id);
		const file = path.join(paths.libraryDir, artifact);
		const discardDraft = () => fs.rmSync(path.dirname(file), { recursive: true, force: true });
		const reject = (detail: string) => {
			discardDraft();
			appendLedger(paths, { type: "library", at: at(), entry: original.id, event: "rejected", detail });
			result.rejected.push(original.id);
		};

		// A draft nobody can judge would cost a session and then fail replay by construction.
		if (!hasEligibleBeats({ beats, states, heldOut: false }) || !hasEligibleBeats({ beats, states, heldOut: true })) {
			continue;
		}
		const head = await headCommit(paths.repo, config.integrationBranch);
		const worktree = await addWorktree(paths.repo, paths.worktreesDir, head);
		let skillText: string | null = null;
		try {
			const res = await withGuard(
				paths,
				config,
				`skill draft for ${original.id}`,
				(signal) =>
					executor.run({
						workdir: worktree,
						task: draftTask(original),
						skills: [],
						appendSystemPrompt: "",
						timeoutMs: opts.timeoutMs,
						signal,
					}),
				{ clock, notify: opts.notify, usageOf: (r) => ({ ...r.usage, complete: r.complete }), workdir: worktree },
			);
			skillText = lastMarkdownBlock(res.finalText);
			appendLedger(paths, {
				type: "attempt",
				at: at(),
				cycleId: "improve",
				beat: original.id,
				phase: "reflect",
				attempt: 1,
				ok: skillText !== null,
				usage: { ...res.usage, complete: res.complete },
				toolCalls: res.toolCalls,
				durationMs: res.durationMs,
				libraryLoaded: [],
			});
		} finally {
			try {
				await removeWorktree(paths.repo, worktree);
			} catch {
				// A leftover worktree must not abort the pass.
			}
		}
		if (skillText === null) {
			reject("no SKILL.md block in draft");
			continue;
		}

		fs.mkdirSync(path.dirname(file), { recursive: true });
		fs.writeFileSync(file, `${skillText}\n`);
		const replayOpts = {
			paths,
			executor,
			beats,
			states,
			sample: opts.sample,
			clock,
			timeoutMs: opts.timeoutMs,
			notify: opts.notify,
		};
		// The replay judges a skill-rung copy but only writes its result onto the on-disk lesson.
		const draft: LibraryEntry = { ...original, rung: "skill", artifact };
		const replay = await replayEntry({ ...replayOpts, entry: draft, heldOut: false });
		if (replay.incomplete) {
			discardDraft();
			break;
		}
		if (!replay.adopted) {
			reject("skill draft not adopted by replay");
			continue;
		}
		const confirmation = await replayEntry({ ...replayOpts, entry: draft, heldOut: true });
		if (confirmation.incomplete) {
			discardDraft();
			break;
		}
		result.confirmed[original.id] = confirmation.adopted;
		if (!confirmation.adopted) {
			reject("skill draft not confirmed on held-out beats");
			continue;
		}

		fileDecision(
			paths,
			{
				class: PROMOTION_CLASS,
				question: `Promote lesson '${original.id}' to a skill?`,
				context: [
					`Lesson: ${original.advice}`,
					`Draft: ${artifact}`,
					`Sample replay: with ${replay.withEntry.passes}/${replay.withEntry.runs}, without ${replay.without.passes}/${replay.without.runs}.`,
					`Held-out confirmation: with ${confirmation.withEntry.passes}/${confirmation.withEntry.runs}, without ${confirmation.without.passes}/${confirmation.without.runs}.`,
				].join("\n"),
				options: [
					{ id: "approve", label: "Promote to skill" },
					{ id: "reject", label: "Keep as lesson" },
				],
				recommendation: "approve",
				factoryChoice: "approve",
				parks: [],
				meta: { entry: original.id, artifact },
			},
			clock,
		);
		result.proposed.push(original.id);
	}

	// A decision answered by policy is already approved; apply it without waiting for the next pass.
	for (const id of applyLibraryDecisions(paths, clock)) {
		if (!result.promoted.includes(id)) result.promoted.push(id);
	}

	if (loadLibrary(paths).some((e) => !e.retiredAt) && !pauseRequested(paths)) {
		await replayLibrary({
			paths,
			executor,
			beats,
			states,
			sample: opts.sample,
			clock,
			timeoutMs: opts.timeoutMs,
			notify: opts.notify,
		});
	}
}
