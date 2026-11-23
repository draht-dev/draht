// A beat attempt cut off by a crash of the factory: under a resumable executor the next cycle continues it in the
// same worktree and the same session; otherwise, or when it no longer fits, the attempt starts over.
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { runCycle } from "../src/cycle.ts";
import type { FactoryPaths } from "../src/state.ts";
import { loadBeatStates, loadConfig, readLedger, resolvePaths, saveBeatState } from "../src/state.ts";
import type { BeatState, Clock, ExecRequest, SessionRef } from "../src/types.ts";
import { beat, makeFactory, scriptedExecutor, sh, tmpDir } from "./helpers.ts";

const CLOCK: Clock = { now: () => new Date("2026-03-01T12:10:00.000Z") };
const CRASH_CYCLE = fileURLToPath(new URL("./fixtures/crash-cycle.ts", import.meta.url));

interface CutOff {
	workdir: string;
	session: SessionRef;
}

/** Runs a cycle in its own process, which dies in the middle of the named step; returns the request that was cut off. */
function crashedCycle(repo: string, crashIn: "red" | "green"): CutOff {
	const requestFile = path.join(tmpDir(), "request.json");
	const res = spawnSync(process.execPath, [CRASH_CYCLE, repo, crashIn, requestFile], {
		encoding: "utf8",
		// The same state home, so both processes resolve the same worktrees directory.
		env: { ...process.env, NODE_NO_WARNINGS: "1" },
	});
	expect(res.signal, res.stderr).toBe("SIGKILL");
	return JSON.parse(fs.readFileSync(requestFile, "utf8")) as CutOff;
}

/** The factory's paths with the worktrees directory resolved, as a cycle sees them. */
function cyclePaths(paths: FactoryPaths): FactoryPaths {
	return resolvePaths(paths.repo, paths.stateDir, loadConfig(paths).worktreesDir);
}

function stateOf(paths: FactoryPaths, id: string): BeatState {
	const state = loadBeatStates(paths).get(id);
	if (!state) throw new Error(`no state for beat ${id}`);
	return state;
}

/** A resumable stand-in for the durable executor, with the scripted steps of the other cycle tests. */
function resumableExecutor(handlers: Parameters<typeof scriptedExecutor>[0] = {}) {
	return Object.assign(scriptedExecutor(handlers), { resumable: true as const });
}

const phaseOf = (req: ExecRequest) => (req.task.startsWith("Write only these check files") ? "red" : "green");

describe("an attempt cut off by a crash", () => {
	it("continues the green step in the same worktree and session", async () => {
		const { repo, paths } = await makeFactory({ beats: [beat("a")] });
		const cut = crashedCycle(repo, "green");
		expect(cut.session.requestId).toBe("a:green:1");
		expect(stateOf(paths, "a").resume).toMatchObject({ worktree: cut.workdir, attempt: 1, phase: "green" });
		expect(fs.existsSync(path.join(cut.workdir, "partial.txt"))).toBe(true);

		const executor = resumableExecutor();
		const res = await runCycle({ paths, executor, clock: CLOCK, notify: async () => {} });

		// Only the green step ran again: the red step and the base check were done before the crash.
		expect(executor.calls.map(phaseOf)).toEqual(["green"]);
		expect(executor.calls[0]?.workdir).toBe(cut.workdir);
		expect(executor.calls[0]?.session).toEqual(cut.session);
		expect(res.beatsDone).toEqual(["a"]);
		expect(res.beatsParked).toEqual([]);
		const state = stateOf(paths, "a");
		expect(state).toMatchObject({ status: "done", attempts: 1 });
		expect(state.resume).toBeUndefined();
		// The work from before the crash is part of what merged.
		expect(sh(repo, "git", "show", "factory/integration:partial.txt")).toBe("work in progress");
		expect(sh(repo, "git", "show", "factory/integration:a.txt")).toBe("hello");
		const resumes = readLedger(paths).filter((r) => r.type === "command" && r.command === "resume-attempt");
		expect(resumes).toHaveLength(1);
		const baseChecks = readLedger(paths).filter((r) => r.type === "check" && r.stage === "base");
		expect(baseChecks).toHaveLength(1);
		expect(fs.readdirSync(cyclePaths(paths).worktreesDir).filter((n) => n.endsWith(".session"))).toEqual([]);
		expect(fs.existsSync(cut.workdir)).toBe(false);
	});

	it("runs a cut-off red step again in the same worktree and session, then goes on", async () => {
		const { repo, paths } = await makeFactory({ beats: [beat("a")] });
		const cut = crashedCycle(repo, "red");
		expect(cut.session.requestId).toBe("a:red:1");
		expect(stateOf(paths, "a").resume).toMatchObject({ worktree: cut.workdir, attempt: 1, phase: "red" });

		const executor = resumableExecutor();
		const res = await runCycle({ paths, executor, clock: CLOCK, notify: async () => {} });

		// The half-written check file is there, and the red step still runs: it was never finished.
		expect(executor.calls.map(phaseOf)).toEqual(["red", "green"]);
		expect(executor.calls[0]?.workdir).toBe(cut.workdir);
		expect(executor.calls[0]?.session).toEqual(cut.session);
		expect(executor.calls[1]?.session?.requestId).toBe("a:green:1");
		expect(res.beatsDone).toEqual(["a"]);
		expect(sh(repo, "git", "show", "factory/integration:test/a.sh")).toBe("grep -q hello a.txt");
		expect(stateOf(paths, "a").resume).toBeUndefined();
	});

	it("starts over when the integration branch moved since the attempt began", async () => {
		const { repo, paths } = await makeFactory({ beats: [beat("a")] });
		const cut = crashedCycle(repo, "green");
		const state = stateOf(paths, "a");
		saveBeatState(paths, { ...state, resume: { ...state.resume!, head: "0".repeat(40) } });

		const executor = resumableExecutor();
		const res = await runCycle({ paths, executor, clock: CLOCK, notify: async () => {} });

		expect(executor.calls.map(phaseOf)).toEqual(["green"]);
		expect(executor.calls[0]?.workdir).not.toBe(cut.workdir);
		expect(executor.calls[0]?.session?.store).not.toBe(cut.session.store);
		expect(fs.existsSync(cut.workdir)).toBe(false);
		expect(fs.existsSync(path.dirname(cut.session.store))).toBe(false);
		expect(res.beatsDone).toEqual(["a"]);
		// The work from before the crash is gone with its worktree.
		expect(() => sh(repo, "git", "show", "factory/integration:partial.txt")).toThrow();
	});

	it("starts over under an executor that cannot resume, and passes it no session", async () => {
		const { repo, paths } = await makeFactory({ beats: [beat("a")] });
		const cut = crashedCycle(repo, "green");

		const executor = scriptedExecutor({});
		const res = await runCycle({ paths, executor, clock: CLOCK, notify: async () => {} });

		expect(executor.calls.map(phaseOf)).toEqual(["green"]);
		expect(executor.calls[0]?.workdir).not.toBe(cut.workdir);
		expect(executor.calls[0]?.session).toBeUndefined();
		expect(fs.existsSync(cut.workdir)).toBe(false);
		expect(fs.existsSync(path.dirname(cut.session.store))).toBe(false);
		expect(res.beatsDone).toEqual(["a"]);
		expect(stateOf(paths, "a").resume).toBeUndefined();
	});

	it("never keeps or removes a directory outside the worktrees directory named in a resume record", async () => {
		const { repo, paths } = await makeFactory({ beats: [beat("a")] });
		crashedCycle(repo, "green");
		const outside = tmpDir();
		fs.writeFileSync(path.join(outside, "keep.txt"), "not the factory's\n");
		const state = stateOf(paths, "a");
		saveBeatState(paths, { ...state, resume: { ...state.resume!, worktree: outside } });

		const executor = resumableExecutor();
		const res = await runCycle({ paths, executor, clock: CLOCK, notify: async () => {} });

		expect(executor.calls[0]?.workdir).not.toBe(outside);
		expect(fs.readFileSync(path.join(outside, "keep.txt"), "utf8")).toBe("not the factory's\n");
		expect(res.beatsDone).toEqual(["a"]);
	});

	it("leaves no resume record behind an attempt that ends in the same process", async () => {
		const { paths } = await makeFactory({ beats: [beat("a")], config: { maxAttemptsPerBeat: 1 } });
		const seen: Array<BeatState["resume"]> = [];
		const executor = resumableExecutor({
			// A green step that does nothing: the check fails and the attempt counts as failed.
			green: () => void seen.push(stateOf(paths, "a").resume),
		});

		await runCycle({ paths, executor, clock: CLOCK, notify: async () => {} });

		expect(seen[0]).toMatchObject({ attempt: 1, phase: "green" });
		expect(stateOf(paths, "a")).toMatchObject({ attempts: 1 });
		expect(stateOf(paths, "a").resume).toBeUndefined();
		expect(fs.readdirSync(cyclePaths(paths).worktreesDir).filter((n) => n.endsWith(".session"))).toEqual([]);
	});
});
