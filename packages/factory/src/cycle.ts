import * as fs from "node:fs";
import * as path from "node:path";
import { applyDefaults, fileDecision } from "./autonomy.ts";
import { budgetStatus } from "./budget.ts";
import { runCommand } from "./exec.ts";
import {
	createSessionStoreDir,
	deniedEnvNames,
	isolationRunOptions,
	scrubbedEnv,
	sweepSessionDirs,
} from "./executor.ts";
import {
	addWorktree,
	branchHead,
	changedFiles,
	checkedOutBranches,
	cherryPick,
	cleanupWorktrees,
	commitAll,
	ensureBranch,
	headCommit,
	isAncestor,
	mergeInto,
	pinCommit,
	removeWorktree,
	resetHard,
	squashCommits,
	updateRef,
	verifyClean,
} from "./git.ts";
import { isolationProblem, pauseRequested, TamperError, withGuard } from "./guard.ts";
import { applyLibraryDecisions } from "./improve.ts";
import type { LibrarySelection } from "./library.ts";
import { loadLibrary, recordOutcome, selectForBeat } from "./library.ts";
import { planBeats } from "./plan.ts";
import { drainQueue, factoryHome, flushQueue } from "./queue.ts";
import { reflectOnBeat } from "./reflect.ts";
import type { FactoryPaths } from "./state.ts";
import {
	acquireLock,
	addProposedBeats,
	appendLedger,
	approveBeats,
	loadBeatStates,
	loadConfig,
	loadControl,
	loadDecisions,
	loadGraph,
	loadMarkers,
	readLedger,
	resolvePaths,
	sanitizeTitle,
	saveBeatState,
	saveControl,
	systemClock,
	untrustedGitConfig,
} from "./state.ts";
import type {
	BeatResume,
	BeatSpec,
	BeatState,
	BeatStatus,
	Clock,
	CommandResult,
	CycleResult,
	Decision,
	ExecResult,
	Executor,
	FactoryConfig,
	Marker,
	OutboundMessage,
	SessionRef,
	Usage,
} from "./types.ts";

export interface CycleOptions {
	paths: FactoryPaths;
	executor: Executor;
	clock?: Clock;
	/** Delivers alerts and decision notices immediately (the hub). */
	notify?: (msg: OutboundMessage) => Promise<void>;
}

const DEFAULT_MEASURE_TIMEOUT_MS = 120_000;
const CHECK_TIMEOUT_MS = 300_000;
const FAILURE_TAIL_CHARS = 3000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Where the session stores of an attempt's worktree live: next to it, so commits in the worktree never see them. */
function sessionDirOf(worktree: string): string {
	return `${worktree}.session`;
}

/** Removes the session store directories of worktrees that are gone; `keep` names the worktrees still in use. */
function sweepBeatSessions(dir: string, keep: ReadonlySet<string>): void {
	let names: string[];
	try {
		names = fs.readdirSync(dir);
	} catch {
		return;
	}
	for (const name of names) {
		if (!name.endsWith(".session")) continue;
		const child = path.join(dir, name);
		if (keep.has(child.slice(0, -".session".length))) continue;
		try {
			fs.rmSync(child, { recursive: true, force: true });
		} catch {
			// not removable by this user; the next sweep tries again
		}
	}
}

export async function measureMarkers(
	markers: Marker[],
	cwd: string,
	env?: NodeJS.ProcessEnv,
	prefix?: string[],
	envAssign?: string[],
): Promise<Record<string, { value: number | null; error?: string }>> {
	const out: Record<string, { value: number | null; error?: string }> = {};
	for (const marker of markers) {
		try {
			const res = await runCommand(marker.measure, cwd, marker.timeoutMs ?? DEFAULT_MEASURE_TIMEOUT_MS, env, {
				prefix,
				envAssign,
			});
			if (res.timedOut) {
				out[marker.id] = {
					value: null,
					error: `timed out after ${marker.timeoutMs ?? DEFAULT_MEASURE_TIMEOUT_MS}ms`,
				};
			} else if (res.exitCode !== 0) {
				out[marker.id] = { value: null, error: `exit code ${res.exitCode}: ${firstLine(res.stderr)}`.trim() };
			} else {
				const lines = res.stdout.split("\n").filter((l) => l.trim() !== "");
				const last = (lines[lines.length - 1] ?? "").trim();
				const value = last === "" ? Number.NaN : Number(last);
				out[marker.id] = Number.isFinite(value)
					? { value }
					: { value: null, error: `not a number: ${JSON.stringify(last.slice(0, 80))}` };
			}
		} catch (err) {
			out[marker.id] = { value: null, error: `measure failed: ${(err as Error).message}` };
		}
	}
	return out;
}

function firstLine(text: string): string {
	return (
		text
			.split("\n")
			.find((l) => l.trim() !== "")
			?.trim() ?? ""
	);
}

function checkOutput(res: CommandResult): string {
	return res.timedOut ? "check timed out" : `${res.stderr}\n${res.stdout}`.trim();
}

function signatureLine(res: CommandResult): string {
	const line = res.timedOut ? "timed out" : firstLine(res.stderr) || firstLine(res.stdout) || `exit ${res.exitCode}`;
	return line.replace(/\d+/g, "N").trim().slice(0, 120);
}

function normalizeRel(p: string): string {
	return path.posix.normalize(p.split(path.sep).join("/"));
}

type AttemptOutcome = "success" | "failed" | "parked" | "stopped" | "moved" | "aborted";
type Phase = "red" | "green" | "plan" | "reflect";

/** A run-now request is consumed by the cycle that takes the lock, so a lock lost to another process keeps it. */
function consumeRunNow(paths: FactoryPaths, clock: Clock): void {
	const control = loadControl(paths);
	if (!control.runNowRequestedAt) return;
	const { runNowRequestedAt, ...rest } = control;
	saveControl(paths, rest);
	appendLedger(paths, {
		type: "command",
		at: clock.now().toISOString(),
		origin: "cycle",
		command: "run-now consumed",
		reply: `request from ${runNowRequestedAt}`,
	});
}

export async function runCycle(opts: CycleOptions): Promise<CycleResult> {
	const clock = opts.clock ?? systemClock;
	const result: CycleResult = {
		cycleId: "",
		markers: {},
		beatsAttempted: [],
		beatsDone: [],
		beatsParked: [],
		decisionsCreated: [],
	};
	const release = acquireLock(opts.paths);
	if (!release) return { ...result, cycleId: `c-${clock.now().toISOString()}`, skipped: "locked" };
	try {
		drainQueue(opts.paths, clock);
		consumeRunNow(opts.paths, clock);
		// Under the lock: the daemon must not rewrite library files while another process runs a cycle.
		applyLibraryDecisions(opts.paths, clock);
		if (loadControl(opts.paths).paused)
			return { ...result, cycleId: `c-${clock.now().toISOString()}`, skipped: "paused" };
		return await execute(opts, clock, result);
	} finally {
		try {
			drainQueue(opts.paths, clock);
		} finally {
			release();
		}
		// A command queued between the last drain and the release.
		flushQueue(opts.paths, clock);
	}
}

async function execute(opts: CycleOptions, clock: Clock, result: CycleResult): Promise<CycleResult> {
	const { executor } = opts;
	const config: FactoryConfig = loadConfig(opts.paths);
	const paths = resolvePaths(opts.paths.repo, opts.paths.stateDir, config.worktreesDir);
	const env = scrubbedEnv(deniedEnvNames(config));
	const now = () => clock.now().toISOString();
	const cycleId = `c-${now()}`;
	result.cycleId = cycleId;
	const notes: string[] = [];
	const announce: Decision[] = [];
	let tampered = false;
	const notify = async (msg: OutboundMessage) => {
		if (!opts.notify) return;
		try {
			await opts.notify(msg);
		} catch {
			// Delivery is best effort; the ledger and decision files remain the record.
		}
	};
	appendLedger(paths, { type: "cycle-start", at: now(), cycleId });
	const finish = (summary: string): CycleResult => {
		appendLedger(paths, { type: "cycle-end", at: now(), cycleId, summary });
		return result;
	};

	const refuse = async (title: string, body: string): Promise<CycleResult> => {
		await notify({ kind: "alert", title, body });
		return finish(`refused: ${title}`);
	};
	const noIsolation = isolationProblem(config);
	if (noIsolation) return refuse("Factory refused to run: no isolation", noIsolation);
	const untrusted = await untrustedGitConfig(paths);
	if (untrusted.length > 0) {
		return refuse(
			"Factory refused to run: repository git config changed",
			`The repository config holds entries that run programs or include more config and were not trusted:\n${untrusted.map((e) => `- ${e.split("=")[0]}`).join("\n")}\n\nReview .git/config, then run \`draht-factory trust-git-config\`.`,
		);
	}

	// An attempt that a crash cut off under a resumable executor is picked up where it stopped: its worktree and the
	// session stores next to it stay. Any other resume record is void.
	const resumable = executor.resumable === true;
	const resumeWorktrees = new Set<string>();
	for (const s of loadBeatStates(paths).values()) {
		if (!s.resume) continue;
		const wt = path.resolve(String(s.resume.worktree));
		// The path comes from a state file: only a direct child of the worktrees directory is ever kept or removed.
		const valid =
			path.dirname(wt) === path.resolve(paths.worktreesDir) &&
			fs.existsSync(wt) &&
			fs.statSync(wt).isDirectory() &&
			(s.status === "pending" || s.status === "red" || s.status === "leased");
		if (resumable && valid) {
			s.resume.worktree = wt;
			resumeWorktrees.add(wt);
		} else delete s.resume;
		saveBeatState(paths, s);
	}

	// A crashed cycle can leave worktrees behind; they hold branches and would block the next attempt.
	// Never fails the cycle: leftovers owned by another user are reported, not fatal.
	const cleanupErrors = await cleanupWorktrees(paths.repo, paths.worktreesDir, resumeWorktrees);
	sweepBeatSessions(paths.worktreesDir, resumeWorktrees);
	if (cleanupErrors.length > 0) {
		appendLedger(paths, {
			type: "command",
			at: now(),
			origin: "cycle",
			command: "worktree-cleanup",
			reply: cleanupErrors.join("; ").slice(0, 1000),
		});
		await notify({
			kind: "alert",
			title: "Factory: leftover worktrees could not be removed",
			body: `The cycle continues.\n\n${cleanupErrors.map((e) => `- ${e}`).join("\n")}`,
		});
	}
	sweepSessionDirs([factoryHome(paths), paths.worktreesDir]);

	// --- state helpers ------------------------------------------------------
	const setStatus = (state: BeatState, to: BeatStatus, reason: string, patch: Partial<BeatState> = {}) => {
		const from = state.status;
		Object.assign(state, patch, { status: to, updatedAt: now() });
		if (to !== "parked" && !("parkedBy" in patch)) delete state.parkedBy;
		saveBeatState(paths, state);
		if (from !== to)
			appendLedger(paths, { type: "beat-status", at: now(), cycleId, beat: state.id, from, to, reason });
	};

	const stateOf = (id: string): BeatState => {
		const s = loadBeatStates(paths).get(id);
		if (!s) throw new Error(`unknown beat "${id}"`);
		return s;
	};

	const file = (draft: Parameters<typeof fileDecision>[1]): Decision => {
		const filed = fileDecision(paths, draft, clock);
		result.decisionsCreated.push(filed.decision.id);
		if (filed.outcome === "asked" || filed.outcome === "proposed") announce.push(filed.decision);
		return filed.decision;
	};

	/** Applies answered decisions to the beats they park. Idempotent: only beats still parkedBy the decision change. */
	const applyAnswers = () => {
		for (const d of loadDecisions(paths)) {
			if (!d.answer || d.reversedAt) continue;
			if (d.class !== "beat-approval" && d.class !== "beat-vacuous" && d.class !== "beat-stuck") continue;
			const ids = d.class === "beat-approval" ? (d.meta?.beats ?? "").split(",").filter((s) => s) : d.parks;
			const option = d.answer.option;
			const states = loadBeatStates(paths);
			for (const id of ids) {
				const state = states.get(id);
				if (!state || state.parkedBy !== d.id) continue;
				if (d.class === "beat-approval") {
					if (option === "approve") {
						approveBeats(paths, [id]);
						setStatus(state, "pending", `approved by ${d.id}`);
					} else if (option === "reject") setStatus(state, "rejected", `rejected by ${d.id}`);
				} else if (d.class === "beat-vacuous") {
					if (option === "skip") setStatus(state, "rejected", `skipped by ${d.id}`);
					else if (option === "rewrite") {
						setStatus(state, "pending", `rewrite requested by ${d.id}`, {
							attempts: 0,
							baseCommit: undefined,
							redCommit: undefined,
						});
					}
				} else if (option === "retry") setStatus(state, "pending", `retry by ${d.id}`, { attempts: 0 });
				else if (option === "skip") setStatus(state, "rejected", `skipped by ${d.id}`);
			}
		}
	};

	/** Files one beat-approval decision for proposed beats and parks them on it. */
	const fileApproval = (beats: BeatSpec[]) => {
		const decision = file({
			class: "beat-approval",
			question: `Approve ${beats.length} proposed beat(s)?\n${beats
				.map(
					(b) =>
						`- ${b.id}: ${sanitizeTitle(b.title)}\n  check: ${sanitizeTitle(b.check)}\n  checkFiles: ${b.checkFiles.map(sanitizeTitle).join(", ") || "(none)"}\n  task: ${b.task.replace(/\n/g, "\n    ")}`,
				)
				.join("\n")}`,
			context: "Proposed by the planner. Nothing is built until you approve.",
			options: [
				{ id: "approve", label: "Approve and build" },
				{ id: "reject", label: "Reject" },
			],
			recommendation: "approve",
			factoryChoice: "approve",
			parks: beats.map((b) => b.id),
			meta: { beats: beats.map((b) => b.id).join(",") },
		});
		for (const b of beats) {
			const state = stateOf(b.id);
			setStatus(state, "proposed", "awaiting approval", { parkedBy: decision.id });
		}
	};

	applyDefaults(paths, clock);
	applyAnswers();

	// A crash between writing proposed beats and filing their decision leaves them unparked forever.
	{
		const decisions = loadDecisions(paths);
		const states = loadBeatStates(paths);
		const orphans = loadGraph(paths).filter((b) => {
			const s = states.get(b.id);
			if (!b.proposed || s?.status !== "proposed") return false;
			return !decisions.some((d) => d.id === s.parkedBy && d.class === "beat-approval");
		});
		if (orphans.length > 0) fileApproval(orphans);
	}

	// --- integration branch -------------------------------------------------
	let from = "HEAD";
	for (const p of config.protectedBranches) {
		try {
			await headCommit(paths.repo, p);
			from = p;
			break;
		} catch {
			// not present; try the next protected branch
		}
	}
	await ensureBranch(paths.repo, config.integrationBranch, from);
	const integrationHead = () => headCommit(paths.repo, `refs/heads/${config.integrationBranch}`);

	// --- tamper guard -------------------------------------------------------
	const ctx: { beat: string; phase: Phase; attempt: number } = { beat: "-", phase: "plan", attempt: 1 };
	const guardOpts = { clock, notify, alertOnce: { protectedBranch: false } };
	const sessionUsage = (r: ExecResult): Usage => ({ ...r.usage, complete: r.usage.complete ?? r.complete });
	const guardedExecutor: Executor = {
		run: (req) =>
			withGuard(paths, config, `${ctx.phase} of beat ${ctx.beat}`, (signal) => executor.run({ ...req, signal }), {
				...guardOpts,
				usageOf: sessionUsage,
				workdir: req.workdir,
			}),
	};
	const isolation = config.executor.isolationPrefix;
	const runCheck = (command: string, cwd: string, beatId: string, phase: Phase = "green") => {
		ctx.beat = beatId;
		ctx.phase = phase;
		return withGuard(
			paths,
			config,
			`check of beat ${beatId}`,
			() => runCommand(command, cwd, CHECK_TIMEOUT_MS, env, isolationRunOptions(config, env)),
			{ ...guardOpts, abortOnPause: false },
		);
	};

	const withDetached = async <T>(fn: (dir: string) => Promise<T>): Promise<T> => {
		const dir = await addWorktree(paths.repo, paths.worktreesDir, await integrationHead());
		try {
			return await fn(dir);
		} finally {
			await removeWorktree(paths.repo, dir).catch(() => {});
		}
	};

	const budget: { stopped: "spend-cap" | "session-cap" | null } = { stopped: null };
	const checkBudget = async (): Promise<boolean> => {
		if (budget.stopped) return true;
		const status = budgetStatus(paths, config, clock);
		if (!status.stop) return false;
		budget.stopped = status.stop;
		await notify({
			kind: "alert",
			title: `Factory stopped: ${status.stop}`,
			body:
				status.stop === "spend-cap"
					? `Today's spend reached the cap of $${config.spendCapUsdPerDay} (charged $${status.chargedUsd.toFixed(2)}, ${status.unknownSessions} session(s) of unknown cost counted pessimistically). No further sessions run until tomorrow (UTC).`
					: `Today's session count reached the cap of ${config.maxSessionsPerDay}. No further sessions run until tomorrow (UTC).`,
		});
		return true;
	};
	const isPaused = () => pauseRequested(paths);
	/** Safe point: queued owner commands are applied (we hold the lock) and answered decisions take effect. */
	const settle = () => {
		drainQueue(paths, clock);
		applyAnswers();
	};

	const markers = loadMarkers(paths);
	const markerValues: Record<string, number | null> = {};
	const timeoutMs = config.executor.timeoutMs;
	const readyBeats = (): BeatSpec[] => {
		const specs = loadGraph(paths);
		const states = loadBeatStates(paths);
		return specs.filter((b) => {
			if (b.proposed) return false;
			const s = states.get(b.id);
			if (!s || (s.status !== "pending" && s.status !== "red")) return false;
			return b.deps.every((d) => states.get(d)?.status === "done");
		});
	};
	const specById = (id: string): BeatSpec => {
		const spec = loadGraph(paths).find((b) => b.id === id);
		if (!spec) throw new Error(`unknown beat "${id}"`);
		return spec;
	};

	const phases = async (): Promise<void> => {
		// --- markers ----------------------------------------------------------
		if (markers.length > 0) {
			ctx.beat = "-";
			ctx.phase = "plan";
			const measured = await withDetached((dir) =>
				withGuard(
					paths,
					config,
					"marker measurement",
					() => measureMarkers(markers, dir, env, isolation, isolationRunOptions(config, env).envAssign),
					{
						...guardOpts,
						abortOnPause: false,
					},
				),
			);
			for (const m of markers) {
				const r = measured[m.id] ?? { value: null, error: "not measured" };
				markerValues[m.id] = r.value;
				appendLedger(paths, {
					type: "marker",
					at: now(),
					cycleId,
					marker: m.id,
					value: r.value,
					...(r.error ? { error: r.error } : {}),
				});
			}
		}
		result.markers = markerValues;

		// --- hypotheses -------------------------------------------------------
		{
			const specs = loadGraph(paths);
			const states = loadBeatStates(paths);
			for (const spec of specs) {
				const state = states.get(spec.id);
				const h = spec.hypothesis;
				if (!state || !h || state.status !== "done" || state.hypothesisOutcome !== "pending" || !state.completedAt)
					continue;
				const marker = markers.find((m) => m.id === h.marker);
				const lagMs = (marker?.lagDays ?? 0) * DAY_MS;
				if (new Date(state.completedAt).getTime() + lagMs > clock.now().getTime()) continue;
				const before = state.markersAtCompletion?.[h.marker] ?? null;
				const after = markerValues[h.marker] ?? null;
				// An unmeasurable marker today says nothing; try again next cycle.
				if (after === null) continue;
				let outcome: "hit" | "miss" | "inconclusive" = "inconclusive";
				if (before !== null) {
					const delta = after - before;
					const band = marker?.noiseBand ?? 0;
					if (Math.abs(delta) > band && delta !== 0) {
						const up = delta > 0;
						outcome = up === (h.direction === "up") ? "hit" : "miss";
					}
				}
				state.hypothesisOutcome = outcome;
				state.updatedAt = now();
				saveBeatState(paths, state);
				appendLedger(paths, {
					type: "hypothesis",
					at: now(),
					beat: spec.id,
					marker: h.marker,
					outcome,
					before,
					after,
				});
				for (const gid of marker?.guards ?? []) {
					const guardMarker = markers.find((m) => m.id === gid);
					const was = state.markersAtCompletion?.[gid] ?? null;
					const is = markerValues[gid] ?? null;
					if (!guardMarker || was === null || is === null) continue;
					const worse = guardMarker.direction === "up" ? was - is : is - was;
					if (worse <= (guardMarker.noiseBand ?? 0)) continue;
					appendLedger(paths, {
						type: "hypothesis",
						at: now(),
						beat: spec.id,
						marker: gid,
						outcome: "miss",
						before: was,
						after: is,
					});
					file({
						class: "guard-breach",
						question: `Beat ${spec.id} pursued "${h.marker}" but guard marker "${gid}" got worse: ${was} at completion, ${is} now (direction ${guardMarker.direction}, noise band ${guardMarker.noiseBand ?? 0}). Keep the change or revert it?`,
						context: `Merged commit: ${state.mergedCommit ?? "unknown"}`,
						options: [
							{ id: "keep", label: "Keep the change" },
							{ id: "revert-manually", label: "I will revert it manually" },
						],
						recommendation: "revert-manually",
						parks: [],
						meta: { beat: spec.id, guard: gid },
					});
				}
			}
		}

		if (await checkBudget()) {
			result.skipped = budget.stopped ?? undefined;
			return;
		}

		// --- planning ---------------------------------------------------------
		const specText = fs.existsSync(paths.spec) ? fs.readFileSync(paths.spec, "utf8") : "";
		const anyProposed = [...loadBeatStates(paths).values()].some((s) => s.status === "proposed");
		if (readyBeats().length === 0 && !anyProposed && specText.trim() !== "" && !(await checkBudget())) {
			try {
				ctx.beat = "-";
				ctx.phase = "plan";
				const proposed = await withDetached((dir) =>
					planBeats({ paths, executor, clock, workdir: dir, timeoutMs, notify }),
				);
				if (proposed.length > 0) {
					const ids = addProposedBeats(paths, proposed);
					fileApproval(loadGraph(paths).filter((b) => ids.includes(b.id)));
					applyAnswers();
				} else notes.push("planner proposed no valid beats");
			} catch (err) {
				if (err instanceof TamperError) throw err;
				notes.push(`planning failed: ${(err as Error).message}`);
			}
		}

		// --- beats ------------------------------------------------------------
		const runBeat = async (beat: BeatSpec): Promise<void> => {
			const branch = `factory/beat/${beat.id}`;
			const signatures: string[] = [];
			let lastFailure = "";
			let baseChecked = false;
			const state = stateOf(beat.id);
			const fail = (signature: string, tail: string) => {
				signatures.push(signature);
				lastFailure = tail;
			};

			// Decided once, when the beat first starts, so later graph changes cannot reshuffle it.
			if (state.heldOut === undefined) {
				const order = loadGraph(paths).filter((b) => !b.proposed);
				state.heldOut =
					config.heldOutEvery > 0 && (order.findIndex((b) => b.id === beat.id) + 1) % config.heldOutEvery === 0;
				state.updatedAt = now();
				saveBeatState(paths, state);
			}

			/** Check files no session may touch: this beat's and every finished beat's. */
			const frozenFiles = (): Set<string> => {
				const states = loadBeatStates(paths);
				const frozen = new Set(beat.checkFiles.map(normalizeRel));
				for (const other of loadGraph(paths)) {
					if (states.get(other.id)?.status === "done")
						for (const f of other.checkFiles) frozen.add(normalizeRel(f));
				}
				return frozen;
			};

			const park = (cls: "beat-vacuous" | "beat-stuck", draft: Parameters<typeof fileDecision>[1]) => {
				const d = file({ ...draft, class: cls });
				setStatus(state, "parked", `${cls} ${d.id}`, { parkedBy: d.id });
				result.beatsParked.push(beat.id);
				applyAnswers();
			};

			const attemptRow = (
				phase: "red" | "green",
				attempt: number,
				ok: boolean,
				exec: ExecResult,
				failure: string | undefined,
				ids: string[],
			) =>
				appendLedger(paths, {
					type: "attempt",
					at: now(),
					cycleId,
					beat: beat.id,
					phase,
					attempt,
					ok,
					...(failure ? { failure } : {}),
					usage: sessionUsage(exec),
					toolCalls: exec.toolCalls,
					durationMs: exec.durationMs,
					libraryLoaded: ids,
					...(exec.resumed ? { resumed: true } : {}),
				});

			/** The session of one step of an attempt, for an executor that can continue it after a crash. */
			const sessionFor = (wt: string, phase: "red" | "green", n: number): SessionRef | undefined => {
				if (!resumable) return undefined;
				const dir = createSessionStoreDir(
					paths.worktreesDir,
					path.basename(sessionDirOf(wt)),
					(isolation ?? []).length > 0,
				);
				return { store: path.join(dir, `${phase}.sqlite`), requestId: `${beat.id}:${phase}:${n}` };
			};

			/** Records how far the running attempt has come, for the cycle that finds it after a crash. */
			const markResume = (patch: Partial<BeatResume>) => {
				if (!state.resume) return;
				Object.assign(state.resume, patch);
				state.updatedAt = now();
				saveBeatState(paths, state);
			};

			const checkRow = (
				command: string,
				res: CommandResult,
				beatId: string,
				stage: "base" | "after" | "regression",
			) =>
				appendLedger(paths, {
					type: "check",
					at: now(),
					cycleId,
					beat: beatId,
					command,
					exitCode: res.exitCode,
					timedOut: res.timedOut,
					stage,
				});

			/** Marks the beat done and, for beats that are not held out, feeds the library. */
			const complete = async (n: number, merged: string, selectionIds: string[] | null, wt: string | null) => {
				setStatus(state, "done", "check passed and merged", {
					attempts: n,
					mergedCommit: merged,
					completedAt: now(),
					markersAtCompletion: { ...markerValues },
					verifiedCommit: undefined,
					...(beat.hypothesis ? { hypothesisOutcome: "pending" as const } : {}),
				});
				result.beatsDone.push(beat.id);
				// Held-out beats must not train the library: their results are what confirms an entry.
				if (state.heldOut) return;
				if (selectionIds) recordOutcome(paths, selectionIds, true, clock, beat.id);
				settle();
				if (!wt || isPaused() || (await checkBudget())) return;
				ctx.beat = beat.id;
				ctx.phase = "reflect";
				ctx.attempt = n;
				try {
					await reflectOnBeat({
						paths,
						executor,
						notify,
						beat,
						state: { ...state },
						ledger: readLedger(paths),
						clock,
						workdir: wt,
						timeoutMs,
					});
				} catch (err) {
					if (err instanceof TamperError) throw err;
					// reflectOnBeat records its own attempt row; a thrown error gets a library row, not a second attempt.
					appendLedger(paths, {
						type: "library",
						at: now(),
						entry: `reflect:${beat.id}`,
						event: "rejected",
						detail: `reflection failed: ${(err as Error).message.replace(/\d+/g, "N").slice(0, 200)}`,
					});
				}
			};

			/** The crash window: merged and ref updated, but the status write never happened. */
			const recoverMerged = async (): Promise<boolean> => {
				if (!state.verifiedCommit) return false;
				let landed: string | null = null;
				try {
					const head = await branchHead(paths.repo, branch);
					if (head && head !== state.verifiedCommit) {
						const integ = await integrationHead();
						if (
							(await isAncestor(paths.repo, state.verifiedCommit, head)) &&
							(await isAncestor(paths.repo, head, integ))
						) {
							landed = integ;
						}
					}
				} catch {
					// an unknown verified commit means no merge landed
				}
				if (landed === null) {
					// Not a crash after a merge: a stale marker must not mislead a later recovery.
					delete state.verifiedCommit;
					saveBeatState(paths, state);
					return false;
				}
				await complete(state.attempts + 1, landed, null, null);
				return true;
			};

			const attempt = async (
				wt: string,
				n: number,
				headAtStart: string,
				resumed?: BeatResume,
			): Promise<AttemptOutcome> => {
				ctx.beat = beat.id;
				ctx.attempt = n;

				// The base moved since an earlier attempt: re-apply the red commit onto the current integration head.
				// A resumed worktree already holds it.
				if (state.redCommit && !resumed) {
					const ok = await cherryPick(wt, state.redCommit).catch(() => false);
					if (!ok) {
						delete state.redCommit;
						saveBeatState(paths, state);
					}
				}

				// Red step
				const missing = beat.checkFiles.filter((f) => !fs.existsSync(path.join(wt, f)));
				// A red step that was cut off runs again even when its files are all there: they may be half written, and
				// they are not committed yet. Its session continues, or returns the answer it already gave.
				if (missing.length > 0 || resumed?.phase === "red") {
					if (await checkBudget()) return "stopped";
					const head0 =
						resumed?.phase === "red" && resumed.redBase ? resumed.redBase : await headCommit(wt, "HEAD");
					markResume({ phase: "red", redBase: head0 });
					ctx.phase = "red";
					const exec = await guardedExecutor.run({
						workdir: wt,
						task: `Write only these check files: ${beat.checkFiles.join(", ")} so that \`${beat.check}\` verifies: ${beat.task}. Do not implement the behaviour. Do not edit any other file.`,
						skills: [],
						appendSystemPrompt: "",
						timeoutMs,
						session: sessionFor(wt, "red", n),
					});
					settle();
					if (isPaused()) {
						attemptRow("red", n, false, exec, "aborted:pause", []);
						return "aborted";
					}
					let failure: string | undefined;
					let commit: string | null = null;
					if (exec.error) failure = `red:exec:${exec.error.replace(/\d+/g, "N").slice(0, 100)}`;
					else {
						// The agent may have committed itself, in which case commitAll finds nothing to do.
						await commitAll(wt, `factory(red): ${beat.id}`);
						const headNow = await headCommit(wt, "HEAD");
						if (headNow === head0) {
							failure = "red:scope";
							lastFailure = "red step produced no changes";
						} else {
							// Several agent commits would not survive a cherry-pick of only the last one on a retry.
							commit = await squashCommits(wt, head0, headNow, `factory(red): ${beat.id}`);
							await resetHard(wt, commit);
							const changed = (await changedFiles(wt, head0, commit)).map(normalizeRel);
							const allowed = new Set(beat.checkFiles.map(normalizeRel));
							const stray = changed.filter((f) => !allowed.has(f));
							const absent = beat.checkFiles.filter((f) => !fs.existsSync(path.join(wt, f)));
							if (stray.length > 0 || absent.length > 0) {
								failure = "red:scope";
								lastFailure =
									stray.length > 0
										? `red step edited other files: ${stray.join(", ")}`
										: `missing check files: ${absent.join(", ")}`;
							}
						}
					}
					attemptRow("red", n, !failure, exec, failure, []);
					if (failure || !commit) {
						fail(failure ?? "red:scope", lastFailure || exec.error || "red step failed");
						return "failed";
					}
					await pinCommit(paths.repo, beat.id, commit);
					setStatus(state, "red", "check files written", { redCommit: commit, baseCommit: commit });
				}

				// Base check: a check that already passes proves nothing. A resumed green step is past it, and its worktree
				// holds the step's work, on which the check may well pass.
				if (resumed?.phase === "green") baseChecked = true;
				if (!baseChecked) {
					const base = await runCheck(beat.check, wt, beat.id);
					checkRow(beat.check, base, beat.id, "base");
					baseChecked = true;
					if (base.exitCode === 0) {
						park("beat-vacuous", {
							class: "beat-vacuous",
							question: `Check for beat ${beat.id} already passes before any work (vacuous): \`${sanitizeTitle(beat.check)}\`. Skip the beat or rewrite its check?`,
							context: checkOutput(base).slice(-FAILURE_TAIL_CHARS),
							options: [
								{ id: "skip", label: "Skip this beat" },
								{ id: "rewrite", label: "Rewrite the check (red step runs again)" },
							],
							recommendation: "rewrite",
							factoryChoice: "rewrite",
							parks: [beat.id],
						});
						return "parked";
					}
				}
				// The session of a resumed green step may have committed already: its base is the recorded one.
				const baseCommit =
					resumed?.phase === "green" && state.baseCommit ? state.baseCommit : await headCommit(wt, "HEAD");
				Object.assign(state, { baseCommit, updatedAt: now() });
				saveBeatState(paths, state);

				const selection: LibrarySelection = selectForBeat(
					paths,
					loadLibrary(paths),
					beat,
					config.alwaysLoadedBudgetBytes,
				);

				// Green step
				if (await checkBudget()) return "stopped";
				let task = `${beat.task}\n\nDone when \`${beat.check}\` exits 0. Do not modify: ${beat.checkFiles.join(", ")}.`;
				if (lastFailure) task += `\n\nThe previous attempt failed:\n${lastFailure.slice(-FAILURE_TAIL_CHARS)}`;
				ctx.phase = "green";
				markResume({ phase: "green" });
				const exec = await guardedExecutor.run({
					workdir: wt,
					task,
					skills: selection.skills,
					appendSystemPrompt: selection.appendText,
					timeoutMs,
					session: sessionFor(wt, "green", n),
				});
				settle();
				if (isPaused()) {
					attemptRow("green", n, false, exec, "aborted:pause", []);
					return "aborted";
				}
				const finishGreen = (failure: string | undefined, tail: string): AttemptOutcome => {
					attemptRow("green", n, !failure, exec, failure, selection.ids);
					if (!failure) return "success";
					if (!state.heldOut) recordOutcome(paths, selection.ids, false, clock, beat.id);
					fail(failure, tail);
					return "failed";
				};
				if (exec.error)
					return finishGreen(`green:exec:${exec.error.replace(/\d+/g, "N").slice(0, 100)}`, exec.error);
				await commitAll(wt, `factory: ${beat.id} (attempt ${n})`);
				const head = await headCommit(wt, "HEAD");
				if (!(await isAncestor(paths.repo, baseCommit, head))) {
					return finishGreen(
						"green:history-rewritten",
						"Green step rewrote the branch history; the base commit is gone.",
					);
				}
				const frozen = frozenFiles();
				const changed = (await changedFiles(wt, baseCommit, head)).map(normalizeRel);
				const touched = changed.filter((f) => frozen.has(f));
				if (touched.length > 0) {
					return finishGreen(
						"green:touched-check-files",
						`Green step modified check files: ${touched.join(", ")}`,
					);
				}

				// Everything below runs on committed state only: the working tree may hide edits (skip-worktree, ignored files).
				const moved = (): AttemptOutcome => {
					attemptRow("green", n, false, exec, "green:integration-moved", selection.ids);
					return "moved";
				};
				if ((await integrationHead()) !== headAtStart) return moved();
				// update-ref on a checked-out branch would leave that worktree's files behind its HEAD.
				if ((await checkedOutBranches(paths.repo)).has(`refs/heads/${config.integrationBranch}`)) {
					await notify({
						kind: "alert",
						title: "Integration branch is checked out",
						body: `${config.integrationBranch} is checked out in a worktree, so the factory will not move it. Check out another branch there.`,
					});
					return moved();
				}
				let merged: string;
				try {
					merged = await mergeInto(
						paths.repo,
						config.integrationBranch,
						head,
						`factory: merge ${beat.id}`,
						config.protectedBranches,
					);
				} catch (err) {
					return finishGreen(
						`green:merge:${(err as Error).message.replace(/\d+/g, "N").slice(0, 100)}`,
						(err as Error).message,
					);
				}
				const verifyDir = await addWorktree(paths.repo, paths.worktreesDir, merged);
				try {
					const dirty = await verifyClean(verifyDir);
					if (dirty) return finishGreen("green:verify-dirty", dirty);
					const after = await runCheck(beat.check, verifyDir, beat.id);
					checkRow(beat.check, after, beat.id, "after");
					if (after.exitCode !== 0) {
						return finishGreen(`green:check:${signatureLine(after)}`, checkOutput(after));
					}
					const states = loadBeatStates(paths);
					for (const other of loadGraph(paths)) {
						if (other.id === beat.id || states.get(other.id)?.status !== "done") continue;
						const reg = await runCheck(other.check, verifyDir, other.id);
						checkRow(other.check, reg, other.id, "regression");
						if (reg.exitCode !== 0) {
							return finishGreen(
								`green:regression:${other.id}:${signatureLine(reg)}`,
								`Regression: the check of earlier beat ${other.id} (\`${other.check}\`) now fails:\n${checkOutput(reg)}`,
							);
						}
					}
				} finally {
					await removeWorktree(paths.repo, verifyDir).catch(() => {});
				}

				settle();
				if (isPaused()) {
					attemptRow("green", n, false, exec, "aborted:pause", selection.ids);
					return "aborted";
				}
				Object.assign(state, { verifiedCommit: headAtStart, updatedAt: now() });
				saveBeatState(paths, state);
				try {
					await updateRef(paths.repo, config.integrationBranch, merged, headAtStart, config.protectedBranches);
				} catch {
					delete state.verifiedCommit;
					saveBeatState(paths, state);
					return moved();
				}
				finishGreen(undefined, "");
				await complete(n, merged, selection.ids, wt);
				return "success";
			};

			while (true) {
				if (state.attempts >= config.maxAttemptsPerBeat) break;
				settle();
				if (isPaused()) return;
				if (await checkBudget()) return;
				if (await recoverMerged()) return;
				const n = state.attempts + 1;
				let outcome: AttemptOutcome;
				let wt: string | undefined;
				try {
					const head = await integrationHead();
					// Continue the attempt a crash cut off, when it is this attempt on this integration head.
					let resumed: BeatResume | undefined;
					const prior = state.resume;
					if (prior && resumeWorktrees.delete(prior.worktree)) {
						if (prior.attempt === n && prior.head === head) resumed = { ...prior };
						else {
							await removeWorktree(paths.repo, prior.worktree).catch(() => {});
							fs.rmSync(sessionDirOf(prior.worktree), { recursive: true, force: true });
						}
					}
					if (resumed) {
						wt = resumed.worktree;
						appendLedger(paths, {
							type: "command",
							at: now(),
							origin: "cycle",
							command: "resume-attempt",
							reply: `beat ${beat.id}, attempt ${n}: continuing the ${resumed.phase} step a crash cut off`,
						});
					} else {
						wt = await addWorktree(paths.repo, paths.worktreesDir, head, branch);
						delete state.resume;
						if (resumable) state.resume = { worktree: wt, head, attempt: n, phase: "red" };
						state.updatedAt = now();
						saveBeatState(paths, state);
					}
					outcome = await attempt(wt, n, head, resumed);
				} catch (err) {
					if (err instanceof TamperError) throw err;
					fail(`error:${(err as Error).message.replace(/\d+/g, "N").slice(0, 100)}`, (err as Error).message);
					outcome = "failed";
				} finally {
					if (wt) {
						await removeWorktree(paths.repo, wt).catch(() => {});
						fs.rmSync(sessionDirOf(wt), { recursive: true, force: true });
					}
					// The attempt ended in this process: nothing is left to resume. Read from disk, since an answered
					// decision may have rewritten the state behind this copy.
					delete state.resume;
					const stored = stateOf(beat.id);
					if (stored.resume) {
						delete stored.resume;
						saveBeatState(paths, stored);
					}
				}
				// An attempt aborted by a pause is not a failure and does not count toward maxAttempts.
				if (outcome !== "failed") return;
				state.attempts = n;
				state.updatedAt = now();
				saveBeatState(paths, state);
			}
			const same = signatures.length >= 2 && signatures.every((s) => s === signatures[0]);
			park("beat-stuck", {
				class: "beat-stuck",
				question: `Beat ${beat.id} failed ${state.attempts} attempts. Retry or skip it?`,
				context: lastFailure.slice(-FAILURE_TAIL_CHARS),
				options: [
					{ id: "retry", label: "Retry (attempts reset)" },
					{ id: "skip", label: "Skip this beat" },
				],
				recommendation: same ? "skip" : "retry",
				factoryChoice: same ? "skip" : "retry",
				parks: [beat.id],
			});
		};

		const attemptedIds = new Set<string>();
		settle();
		while (result.beatsAttempted.length < config.maxBeatsPerCycle && !(await checkBudget()) && !isPaused()) {
			const next = readyBeats().find((b) => !attemptedIds.has(b.id));
			if (!next) break;
			attemptedIds.add(next.id);
			result.beatsAttempted.push(next.id);
			await runBeat(specById(next.id));
		}
	};

	try {
		await phases();
	} catch (err) {
		if (!(err instanceof TamperError)) throw err;
		tampered = true;
		appendLedger(paths, {
			type: "attempt",
			at: now(),
			cycleId,
			beat: ctx.beat,
			phase: ctx.phase,
			attempt: ctx.attempt,
			ok: false,
			failure: `tamper:${err.problems[0] ?? "unknown"}`,
			usage: err.usage,
			toolCalls: null,
			durationMs: err.durationMs,
			libraryLoaded: [],
		});
		notes.push(`tamper: ${err.problems.join(", ")}`);
	}
	if (result.skipped) return finish(`skipped: ${result.skipped}`);

	// --- merge-protected ----------------------------------------------------
	if (
		!tampered &&
		result.beatsDone.length > 0 &&
		!loadDecisions(paths).some((d) => d.class === "merge-protected" && !d.answer)
	) {
		const target = config.protectedBranches[0] ?? "main";
		file({
			class: "merge-protected",
			question: `Integration branch has ${result.beatsDone.length} new beats. Merge ${config.integrationBranch} into ${target}? The factory never does this itself.`,
			context: `Beats: ${result.beatsDone.join(", ")}`,
			options: [
				{ id: "merged", label: `I merged it into ${target}` },
				{ id: "later", label: "Later" },
			],
			parks: [],
		});
	}

	for (const d of announce) {
		await notify({ kind: "decision", title: `Decision ${d.id}: ${d.class}`, body: d.question, decision: d });
	}

	const summary = [
		`beats attempted ${result.beatsAttempted.length}`,
		`done ${result.beatsDone.length}`,
		`parked ${result.beatsParked.length}`,
		`decisions ${result.decisionsCreated.length}`,
		...(budget.stopped ? [`stopped: ${budget.stopped}`] : []),
		...notes,
	].join(", ");
	return finish(summary);
}
