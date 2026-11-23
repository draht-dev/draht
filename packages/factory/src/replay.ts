import { budgetStatus } from "./budget.ts";
import { runCommand } from "./exec.ts";
import { deniedEnvNames, isolationRunOptions, scrubbedEnv } from "./executor.ts";
import { addWorktree, removeWorktree, runGit } from "./git.ts";
import { pauseRequested, TamperError, withGuard } from "./guard.ts";
import { loadLibrary, selectForBeat, updateEntry } from "./library.ts";
import { appendLedger, type FactoryPaths, loadConfig } from "./state.ts";
import type {
	BeatSpec,
	BeatState,
	Clock,
	ExecResult,
	Executor,
	LibraryEntry,
	OutboundMessage,
	ReplayResult,
} from "./types.ts";

export interface ReplayOptions {
	paths: FactoryPaths;
	executor: Executor;
	entry: LibraryEntry;
	beats: BeatSpec[];
	states: Map<string, BeatState>;
	/** Max beats to replay. */
	sample: number;
	/** true: replay only held-out beats (confirmation); false: only non-held-out. */
	heldOut: boolean;
	clock: Clock;
	timeoutMs: number;
	/** Delivers a tamper alert. */
	notify?: (msg: OutboundMessage) => Promise<void>;
}

/** A replay that stopped early on the spend or session cap is incomplete and never adopts. */
export type ReplayOutcome = ReplayResult & { incomplete?: true };

export interface LibraryReplayOptions {
	paths: FactoryPaths;
	executor: Executor;
	beats: BeatSpec[];
	states: Map<string, BeatState>;
	sample: number;
	clock: Clock;
	timeoutMs: number;
	notify?: (msg: OutboundMessage) => Promise<void>;
}

const CHECK_TIMEOUT_MS = 10 * 60 * 1000;
const GIT_TIMEOUT_MS = 120_000;
const COST_TOLERANCE = 1.1;

type Totals = ReplayResult["withEntry"];

interface Arm {
	skills: string[];
	appendSystemPrompt: string;
	loaded: string[];
}

interface Eligible {
	beat: BeatSpec;
	baseCommit: string;
}

function emptyTotals(): Totals {
	return { passes: 0, runs: 0, costUsd: 0, attempts: 0 };
}

/** Replays need a beat that finished with a recorded base commit; sample and held-out sets are disjoint. */
export function hasEligibleBeats(opts: Pick<ReplayOptions, "beats" | "states" | "heldOut">): boolean {
	return pickBeats({ ...opts, sample: 1 }).length > 0;
}

function pickBeats(opts: Pick<ReplayOptions, "beats" | "states" | "sample" | "heldOut">): Eligible[] {
	const specs = new Map(opts.beats.map((b) => [b.id, b]));
	const eligible: Eligible[] = [];
	for (const state of [...opts.states.values()]
		.filter((s) => s.status === "done" && s.baseCommit && (s.heldOut === true) === opts.heldOut)
		.sort((a, b) => Date.parse(b.completedAt ?? "") - Date.parse(a.completedAt ?? ""))) {
		const beat = specs.get(state.id);
		if (beat && state.baseCommit) eligible.push({ beat, baseCommit: state.baseCommit });
		if (eligible.length >= opts.sample) break;
	}
	return eligible;
}

/** True when the session touched any of the beat's check files relative to the base commit. */
async function touchedCheckFiles(worktree: string, baseCommit: string, checkFiles: string[]): Promise<boolean> {
	if (checkFiles.length === 0) return false;
	const diff = await runGit(worktree, ["diff", "--name-only", baseCommit, "--", ...checkFiles], GIT_TIMEOUT_MS);
	const untracked = await runGit(
		worktree,
		["ls-files", "--others", "--exclude-standard", "--", ...checkFiles],
		GIT_TIMEOUT_MS,
	);
	// An unreadable diff cannot prove the files are untouched.
	if (diff.exitCode !== 0 || untracked.exitCode !== 0) return true;
	return diff.stdout.trim() !== "" || untracked.stdout.trim() !== "";
}

function adoptsOver(withTotals: Totals, without: Totals): boolean {
	return (
		withTotals.runs > 0 &&
		withTotals.passes >= without.passes &&
		withTotals.passes > 0 &&
		(withTotals.costUsd === null ||
			without.costUsd === null ||
			withTotals.costUsd <= without.costUsd * COST_TOLERANCE)
	);
}

interface ArmsResult {
	withTotals: Totals;
	without: Totals;
	incomplete: boolean;
}

/** Runs each eligible beat once per arm, in a fresh worktree at the beat's base commit. */
async function runArms(
	opts: {
		paths: FactoryPaths;
		executor: Executor;
		clock: Clock;
		timeoutMs: number;
		notify?: (msg: OutboundMessage) => Promise<void>;
	},
	eligible: Eligible[],
	armsFor: (beat: BeatSpec) => { withArm: Arm; withoutArm: Arm } | null,
): Promise<ArmsResult> {
	const { paths, executor, clock } = opts;
	const config = loadConfig(paths);
	const env = scrubbedEnv(deniedEnvNames(config));
	const withTotals = emptyTotals();
	const without = emptyTotals();
	const cycleId = `replay-${clock.now().toISOString()}`;
	let incomplete = false;

	for (const { beat, baseCommit } of eligible) {
		const arms = armsFor(beat);
		if (!arms) continue;
		const task = `${beat.task}\n\nDone when this command exits 0: ${beat.check}`;
		for (const useEntry of [true, false]) {
			if (budgetStatus(paths, config, clock).stop || pauseRequested(paths)) {
				incomplete = true;
				break;
			}
			const arm = useEntry ? arms.withArm : arms.withoutArm;
			const totals = useEntry ? withTotals : without;
			const worktree = await addWorktree(paths.repo, paths.worktreesDir, baseCommit);
			let res: ExecResult | null = null;
			let passed = false;
			try {
				try {
					res = await withGuard(
						paths,
						config,
						`replay of beat ${beat.id}`,
						(signal) =>
							executor.run({
								workdir: worktree,
								task,
								skills: arm.skills,
								appendSystemPrompt: arm.appendSystemPrompt,
								timeoutMs: opts.timeoutMs,
								signal,
							}),
						{
							clock,
							notify: opts.notify,
							usageOf: (r) => ({ ...r.usage, complete: r.complete }),
							workdir: worktree,
						},
					);
				} catch (err) {
					if (err instanceof TamperError) throw err;
					res = null;
				}
				// The task text forbids editing check files; a run that did so has not met the same bar as the other arm.
				if (res && !(await touchedCheckFiles(worktree, baseCommit, beat.checkFiles))) {
					const check = await withGuard(
						paths,
						config,
						`replay check of beat ${beat.id}`,
						() => runCommand(beat.check, worktree, CHECK_TIMEOUT_MS, env, isolationRunOptions(config, env)),
						{ clock, notify: opts.notify, abortOnPause: false },
					);
					passed = check.exitCode === 0;
				}
				totals.runs++;
				totals.attempts++;
				if (passed) totals.passes++;
				const cost =
					res && res.complete !== false && typeof res.usage.costUsd === "number" ? res.usage.costUsd : null;
				totals.costUsd = totals.costUsd === null || cost === null ? null : totals.costUsd + cost;
				// Written before the worktree goes: a removal failure must not lose the row.
				appendLedger(paths, {
					type: "attempt",
					at: clock.now().toISOString(),
					cycleId,
					beat: beat.id,
					phase: "replay",
					attempt: totals.runs,
					ok: passed,
					usage: res ? { ...res.usage, complete: res.complete } : {},
					toolCalls: res?.toolCalls ?? null,
					durationMs: res?.durationMs ?? 0,
					libraryLoaded: arm.loaded,
				});
			} finally {
				try {
					await removeWorktree(paths.repo, worktree);
				} catch {
					// Leftover worktrees are swept by the next cleanup; they must not abort the replay.
				}
			}
		}
		if (incomplete) break;
	}

	// A pause that arrived during the last session leaves an aborted run in the totals.
	if (pauseRequested(paths)) incomplete = true;
	if (withTotals.runs === 0) {
		withTotals.costUsd = null;
		without.costUsd = null;
	}
	return { withTotals, without, incomplete };
}

export async function replayEntry(opts: ReplayOptions): Promise<ReplayOutcome> {
	const { paths, entry, clock } = opts;
	const config = loadConfig(paths);
	const eligible = pickBeats(opts);
	// The entry under test always applies, whatever its trigger says. Every other active entry stays loaded in
	// both arms so the comparison isolates this entry.
	const forced: LibraryEntry = { ...entry, trigger: [], retiredAt: undefined };
	const others = loadLibrary(paths).filter((e) => e.id !== entry.id && !e.retiredAt);
	const toArm = (sel: ReturnType<typeof selectForBeat>): Arm => ({
		skills: sel.skills,
		appendSystemPrompt: sel.appendText,
		loaded: sel.ids,
	});
	const { withTotals, without, incomplete } = await runArms(opts, eligible, (beat) => ({
		withArm: toArm(selectForBeat(paths, [forced, ...others], beat, config.alwaysLoadedBudgetBytes, entry.id)),
		withoutArm: toArm(selectForBeat(paths, others, beat, config.alwaysLoadedBudgetBytes)),
	}));

	const adopted = !incomplete && adoptsOver(withTotals, without);
	const result: ReplayOutcome = {
		at: clock.now().toISOString(),
		beats: eligible.map((e) => e.beat.id),
		withEntry: withTotals,
		without,
		adopted,
		...(incomplete ? { incomplete: true as const } : {}),
	};
	if (!incomplete) {
		const { incomplete: _unused, ...stored } = result;
		void _unused;
		// Only the replay field of the on-disk entry changes; a caller's hypothetical copy (e.g. a draft skill) is never persisted.
		updateEntry(paths, entry.id, (e) => {
			if (opts.heldOut) e.confirmation = stored;
			else e.replay = stored;
		});
	}
	appendLedger(paths, {
		type: "library",
		at: result.at,
		entry: entry.id,
		event: "replay",
		detail: `${opts.heldOut ? "held-out" : "sample"} ${eligible.length} beats: with ${withTotals.passes}/${withTotals.runs}, without ${without.passes}/${without.runs}, adopted=${adopted}${incomplete ? " (incomplete: budget cap)" : ""}`,
	});
	return result;
}

function fmtCost(c: number | null): string {
	return c === null ? "unknown" : c.toFixed(4);
}

/**
 * Held-out comparison of the whole active library against no library at all. A beat for which the library
 * selects nothing is skipped: both arms would be identical.
 */
export async function replayLibrary(opts: LibraryReplayOptions): Promise<ReplayOutcome> {
	const { paths, clock } = opts;
	const config = loadConfig(paths);
	const active = loadLibrary(paths).filter((e) => !e.retiredAt);
	const eligible = pickBeats({ ...opts, heldOut: true });
	const none: Arm = { skills: [], appendSystemPrompt: "", loaded: [] };
	const used: string[] = [];
	const { withTotals, without, incomplete } = await runArms(opts, eligible, (beat) => {
		const sel = selectForBeat(paths, active, beat, config.alwaysLoadedBudgetBytes);
		if (sel.ids.length === 0) return null;
		used.push(beat.id);
		return {
			withArm: { skills: sel.skills, appendSystemPrompt: sel.appendText, loaded: sel.ids },
			withoutArm: none,
		};
	});
	const result: ReplayOutcome = {
		at: clock.now().toISOString(),
		beats: used,
		withEntry: withTotals,
		without,
		adopted: !incomplete && adoptsOver(withTotals, without),
		...(incomplete ? { incomplete: true as const } : {}),
	};
	appendLedger(paths, {
		type: "library",
		at: result.at,
		entry: "*library*",
		event: "replay",
		detail: `with=${withTotals.passes}/${withTotals.runs} without=${without.passes}/${without.runs} costWith=${fmtCost(withTotals.costUsd)} costWithout=${fmtCost(without.costUsd)}${incomplete ? " incomplete=budget-cap" : ""}`,
	});
	return result;
}
