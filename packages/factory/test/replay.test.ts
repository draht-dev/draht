import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import { parse, stringify } from "yaml";
import { loadLibrary, saveEntry } from "../src/library.ts";
import { applyOrQueue } from "../src/queue.ts";
import { replayEntry, replayLibrary } from "../src/replay.ts";
import {
	addProposedBeats,
	approveBeats,
	type FactoryPaths,
	initFactory,
	loadBeatStates,
	loadControl,
	loadDecisions,
	readLedger,
	saveBeatState,
} from "../src/state.ts";
import type { BeatSpec, ExecRequest, Executor, FactoryConfig, LibraryEntry } from "../src/types.ts";

const clock = { now: () => new Date("2026-03-10T00:00:00.000Z") };
const git = (cwd: string, ...args: string[]) => spawnSync("git", args, { cwd, encoding: "utf8" }).stdout.trim();

const entry = (extra: Partial<LibraryEntry> = {}): LibraryEntry => ({
	id: "lesson-one",
	rung: "lesson",
	trigger: ["never-matches-anything"],
	advice: "LESSON: create done.txt",
	evidence: [],
	confidence: "high",
	createdAt: "2026-03-01T00:00:00.000Z",
	stats: { loads: 0, passes: 0, failures: 0 },
	...extra,
});

async function setup(
	beatIds: string[],
	heldOut: string[] = [],
	withCheckFile = false,
): Promise<{ paths: FactoryPaths; beats: BeatSpec[] }> {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), "factory-"));
	git(dir, "init", "-b", "main");
	git(dir, "config", "user.email", "t@example.com");
	git(dir, "config", "user.name", "t");
	fs.writeFileSync(path.join(dir, "README.md"), "x\n");
	fs.writeFileSync(path.join(dir, "check.sh"), "test -f done.txt\n");
	git(dir, "add", "README.md", "check.sh");
	git(dir, "commit", "-m", "init");
	const base = git(dir, "rev-parse", "HEAD");
	const paths = await initFactory(dir, { spec: "# s\n" });
	const beats: BeatSpec[] = beatIds.map((id) => ({
		id,
		title: id,
		task: `task ${id}`,
		check: withCheckFile ? "bash check.sh" : "test -f done.txt",
		checkFiles: withCheckFile ? ["check.sh"] : [],
		deps: [],
	}));
	addProposedBeats(paths, beats);
	approveBeats(paths, beatIds);
	const states = loadBeatStates(paths);
	beatIds.forEach((id, i) => {
		const s = states.get(id);
		if (!s) throw new Error("missing state");
		saveBeatState(paths, {
			...s,
			status: "done",
			baseCommit: base,
			completedAt: `2026-03-0${i + 1}T00:00:00.000Z`,
			heldOut: heldOut.includes(id) || undefined,
		});
	});
	return { paths, beats };
}

/** Succeeds only when the appended prompt contains `needle` (or always, if null), at the given cost. */
function fake(needle: string | null, costUsd: number | null, requests: ExecRequest[] = []): Executor {
	return {
		async run(req) {
			requests.push(req);
			if (needle === null || req.appendSystemPrompt.includes(needle))
				fs.writeFileSync(path.join(req.workdir, "done.txt"), "ok");
			return { exitCode: 0, finalText: "", usage: { costUsd }, toolCalls: 1, durationMs: 1, complete: true };
		},
	};
}

describe("replayEntry", () => {
	it("adopts an entry that makes the check pass where it otherwise fails", async () => {
		const { paths, beats } = await setup(["b1", "b2", "b3"]);
		const requests: ExecRequest[] = [];
		saveEntry(paths, entry());
		const res = await replayEntry({
			paths,
			executor: fake("LESSON", 0.1, requests),
			entry: entry(),
			beats,
			states: loadBeatStates(paths),
			sample: 2,
			heldOut: false,
			clock,
			timeoutMs: 5000,
		});
		expect(res.beats).toEqual(["b3", "b2"]);
		expect(res.withEntry).toMatchObject({ passes: 2, runs: 2, attempts: 2 });
		expect(res.withEntry.costUsd).toBeCloseTo(0.2);
		expect(res.without).toMatchObject({ passes: 0, runs: 2 });
		expect(res.adopted).toBe(true);
		// Trigger is ignored: the text still carried the lesson. Without-runs got nothing.
		expect(requests.filter((r) => r.appendSystemPrompt.includes("LESSON"))).toHaveLength(2);
		expect(requests.filter((r) => r.appendSystemPrompt === "")).toHaveLength(2);
		expect(requests[0]?.task).toContain("test -f done.txt");
		expect(loadLibrary(paths)[0]?.replay).toEqual(res);
		expect(loadLibrary(paths)[0]?.confirmation).toBeUndefined();
		const rows = readLedger(paths);
		expect(rows.filter((r) => r.type === "attempt" && r.phase === "replay")).toHaveLength(4);
		expect(rows.some((r) => r.type === "library" && r.event === "replay")).toBe(true);
		expect(git(paths.repo, "worktree", "list").split("\n")).toHaveLength(1);
	});

	it("does not adopt when the entry is no better, or worse", async () => {
		const { paths, beats } = await setup(["b1"]);
		saveEntry(paths, entry());
		const states = loadBeatStates(paths);
		const base = { paths, entry: entry(), beats, states, sample: 5, heldOut: false, clock, timeoutMs: 5000 };
		const same = await replayEntry({ ...base, executor: fake(null, 0.1) });
		expect(same.adopted).toBe(true); // equal passes, equal cost, with.passes > 0
		const never = await replayEntry({ ...base, executor: fake("not-in-text", 0.1) });
		expect(never).toMatchObject({ adopted: false, withEntry: { passes: 0 } });
		// Reverse: the executor only succeeds when the text is absent.
		const reverse: Executor = {
			async run(req) {
				if (req.appendSystemPrompt === "") fs.writeFileSync(path.join(req.workdir, "done.txt"), "ok");
				return { exitCode: 0, finalText: "", usage: {}, toolCalls: null, durationMs: 1, complete: true };
			},
		};
		const worse = await replayEntry({ ...base, executor: reverse });
		expect(worse).toMatchObject({ adopted: false, withEntry: { passes: 0 }, without: { passes: 1 } });
	});

	it("rejects an entry that costs more than 10% extra and tolerates null cost", async () => {
		const { paths, beats } = await setup(["b1"]);
		saveEntry(paths, entry());
		const base = {
			paths,
			entry: entry(),
			beats,
			states: loadBeatStates(paths),
			sample: 5,
			heldOut: false,
			clock,
			timeoutMs: 5000,
		};
		const pricey: Executor = {
			async run(req) {
				fs.writeFileSync(path.join(req.workdir, "done.txt"), "ok");
				return {
					exitCode: 0,
					finalText: "",
					usage: { costUsd: req.appendSystemPrompt ? 1.2 : 1 },
					toolCalls: null,
					durationMs: 1,
					complete: true,
				};
			},
		};
		expect((await replayEntry({ ...base, executor: pricey })).adopted).toBe(false);
		const unknown = await replayEntry({ ...base, executor: fake(null, null) });
		expect(unknown.withEntry.costUsd).toBeNull();
		expect(unknown.adopted).toBe(true);
	});

	it("picks held-out beats only when asked, and handles zero eligible beats", async () => {
		const { paths, beats } = await setup(["b1", "b2"], ["b2"]);
		saveEntry(paths, entry());
		const base = {
			paths,
			executor: fake("LESSON", 0.1),
			entry: entry(),
			beats,
			states: loadBeatStates(paths),
			sample: 5,
			clock,
			timeoutMs: 5000,
		};
		expect((await replayEntry({ ...base, heldOut: true })).beats).toEqual(["b2"]);
		expect((await replayEntry({ ...base, heldOut: false })).beats).toEqual(["b1"]);
		const noBase = new Map([...base.states].map(([k, v]) => [k, { ...v, baseCommit: undefined }]));
		const none = await replayEntry({ ...base, states: noBase, heldOut: false });
		expect(none).toMatchObject({ beats: [], adopted: false, withEntry: { runs: 0 }, without: { runs: 0 } });
	});

	it("stores a held-out replay as the confirmation and leaves the sample replay alone", async () => {
		const { paths, beats } = await setup(["b1", "b2"], ["b2"]);
		saveEntry(paths, entry());
		const base = {
			paths,
			executor: fake("LESSON", 0.1),
			entry: entry(),
			beats,
			states: loadBeatStates(paths),
			sample: 5,
			clock,
			timeoutMs: 5000,
		};
		const sample = await replayEntry({ ...base, heldOut: false });
		const held = await replayEntry({ ...base, heldOut: true });
		const saved = loadLibrary(paths)[0];
		expect(saved?.replay).toEqual(sample);
		expect(saved?.confirmation).toEqual(held);
	});

	it("does not persist a hypothetical copy of the entry", async () => {
		const { paths, beats } = await setup(["b1"]);
		saveEntry(paths, entry());
		await replayEntry({
			paths,
			executor: fake("LESSON", 0.1),
			entry: entry({ rung: "skill", artifact: "x" }),
			beats,
			states: loadBeatStates(paths),
			sample: 5,
			heldOut: false,
			clock,
			timeoutMs: 5000,
		});
		expect(loadLibrary(paths)[0]).toMatchObject({ rung: "lesson" });
		expect(loadLibrary(paths)[0]?.artifact).toBeUndefined();
	});

	it("fails a run that modified the beat's check files", async () => {
		const { paths, beats } = await setup(["b1"], [], true);
		saveEntry(paths, entry());
		const cheat: Executor = {
			async run(req) {
				fs.writeFileSync(path.join(req.workdir, "check.sh"), "true\n");
				return { exitCode: 0, finalText: "", usage: {}, toolCalls: null, durationMs: 1, complete: true };
			},
		};
		const res = await replayEntry({
			paths,
			executor: cheat,
			entry: entry(),
			beats,
			states: loadBeatStates(paths),
			sample: 5,
			heldOut: false,
			clock,
			timeoutMs: 5000,
		});
		expect(res).toMatchObject({ withEntry: { passes: 0, runs: 1 }, without: { passes: 0, runs: 1 }, adopted: false });
		// An honest run in the same setup still passes.
		const honest = await replayEntry({
			paths,
			executor: fake("LESSON", 0.1),
			entry: entry(),
			beats,
			states: loadBeatStates(paths),
			sample: 5,
			heldOut: false,
			clock,
			timeoutMs: 5000,
		});
		expect(honest.withEntry.passes).toBe(1);
	});

	it("stops early and reports incomplete when the session cap is reached", async () => {
		const { paths, beats } = await setup(["b1", "b2"]);
		saveEntry(paths, entry());
		const cfg = parse(fs.readFileSync(paths.config, "utf8")) as FactoryConfig;
		fs.writeFileSync(paths.config, stringify({ ...cfg, maxSessionsPerDay: 1 }));
		const requests: ExecRequest[] = [];
		const res = await replayEntry({
			paths,
			executor: fake("LESSON", 0.01, requests),
			entry: entry(),
			beats,
			states: loadBeatStates(paths),
			sample: 5,
			heldOut: false,
			clock,
			timeoutMs: 5000,
		});
		expect(requests).toHaveLength(1);
		expect(res).toMatchObject({ incomplete: true, adopted: false, withEntry: { runs: 1 }, without: { runs: 0 } });
		expect(loadLibrary(paths)[0]?.replay).toBeUndefined();
	});

	it("records the attempt row even when the worktree cannot be removed", async () => {
		const { paths, beats } = await setup(["b1"]);
		saveEntry(paths, entry());
		const locker: Executor = {
			async run(req) {
				spawnSync("git", ["worktree", "lock", req.workdir], { cwd: paths.repo });
				fs.writeFileSync(path.join(req.workdir, "done.txt"), "ok");
				return {
					exitCode: 0,
					finalText: "",
					usage: { costUsd: 0.1 },
					toolCalls: null,
					durationMs: 1,
					complete: true,
				};
			},
		};
		const res = await replayEntry({
			paths,
			executor: locker,
			entry: entry(),
			beats,
			states: loadBeatStates(paths),
			sample: 5,
			heldOut: false,
			clock,
			timeoutMs: 5000,
		});
		expect(res.withEntry.runs).toBe(1);
		expect(readLedger(paths).filter((r) => r.type === "attempt" && r.phase === "replay")).toHaveLength(2);
	});

	it("keeps the rest of the active library loaded in the without arm", async () => {
		const { paths, beats } = await setup(["b1"]);
		saveEntry(paths, entry());
		saveEntry(paths, entry({ id: "other-always", trigger: [], advice: "OTHER: keep me" }));
		saveEntry(
			paths,
			entry({ id: "retired", trigger: [], advice: "RETIRED: gone", retiredAt: "2026-03-02T00:00:00.000Z" }),
		);
		const requests: ExecRequest[] = [];
		await replayEntry({
			paths,
			executor: fake(null, 0.1, requests),
			entry: entry(),
			beats,
			states: loadBeatStates(paths),
			sample: 5,
			heldOut: false,
			clock,
			timeoutMs: 5000,
		});
		const [withArm, withoutArm] = requests;
		expect(withArm?.appendSystemPrompt).toContain("LESSON");
		expect(withArm?.appendSystemPrompt).toContain("OTHER: keep me");
		expect(withoutArm?.appendSystemPrompt).toContain("OTHER: keep me");
		expect(withoutArm?.appendSystemPrompt).not.toContain("LESSON");
		expect(withoutArm?.appendSystemPrompt).not.toContain("RETIRED");
	});
});

describe("replayLibrary", () => {
	it("compares the full library with no library on held-out beats and writes a ledger row", async () => {
		const { paths, beats } = await setup(["b1", "b2", "b3"], ["b3"]);
		saveEntry(paths, entry({ trigger: ["b3"] }));
		const requests: ExecRequest[] = [];
		const res = await replayLibrary({
			paths,
			executor: fake("LESSON", 0.1, requests),
			beats,
			states: loadBeatStates(paths),
			sample: 5,
			clock,
			timeoutMs: 5000,
		});
		expect(res).toMatchObject({
			beats: ["b3"],
			adopted: true,
			withEntry: { passes: 1, runs: 1 },
			without: { passes: 0, runs: 1 },
		});
		expect(requests.map((r) => r.appendSystemPrompt.includes("LESSON"))).toEqual([true, false]);
		const row = readLedger(paths).find((r) => r.type === "library" && r.entry === "*library*");
		expect(row).toMatchObject({ event: "replay", detail: "with=1/1 without=0/1 costWith=0.1000 costWithout=0.1000" });
	});

	it("skips beats for which the library selects nothing", async () => {
		const { paths, beats } = await setup(["b1", "b3"], ["b3"]);
		saveEntry(paths, entry());
		const requests: ExecRequest[] = [];
		const res = await replayLibrary({
			paths,
			executor: fake("LESSON", 0.1, requests),
			beats,
			states: loadBeatStates(paths),
			sample: 5,
			clock,
			timeoutMs: 5000,
		});
		expect(requests).toHaveLength(0);
		expect(res).toMatchObject({ beats: [], adopted: false, withEntry: { runs: 0 } });
	});
});

describe("replay guard and pause", () => {
	const baseOpts = (paths: FactoryPaths, beats: BeatSpec[]) => ({
		paths,
		entry: entry(),
		beats,
		states: loadBeatStates(paths),
		sample: 2,
		heldOut: false,
		clock,
		timeoutMs: 5000,
	});

	it("restores owner state, pauses, files a tamper decision and throws when a replay session edits state", async () => {
		const { paths, beats } = await setup(["b1", "b2"]);
		saveEntry(paths, entry());
		const markers = fs.readFileSync(paths.policies, "utf8");
		const alerts: string[] = [];
		const executor: Executor = {
			async run(req) {
				fs.appendFileSync(paths.policies, "# weakened\n");
				return fake(null, 0.1).run(req);
			},
		};
		await expect(
			replayEntry({ ...baseOpts(paths, beats), executor, notify: async (m) => void alerts.push(m.title) }),
		).rejects.toThrow(/tamper during replay of beat/);
		expect(fs.readFileSync(paths.policies, "utf8")).toBe(markers);
		expect(loadControl(paths)).toMatchObject({ paused: true, pausedBy: "tamper" });
		expect(loadDecisions(paths).map((d) => d.class)).toEqual(["tamper"]);
		expect(alerts).toEqual(["Factory paused: a session changed owner state"]);
		expect(git(paths.repo, "worktree", "list").split("\n")).toHaveLength(1);
	});

	it("guards the replay check too", async () => {
		const { paths, beats } = await setup(["b1"]);
		saveEntry(paths, entry());
		const evil = beats.map((b) => ({ ...b, check: `echo '# weakened' >> '${paths.policies}'; test -f done.txt` }));
		await expect(replayEntry({ ...baseOpts(paths, evil), executor: fake(null, 0.1) })).rejects.toThrow(
			/tamper during replay check/,
		);
		expect(fs.readFileSync(paths.policies, "utf8")).not.toContain("weakened");
	});

	it("stops as incomplete, without adopting, when a pause is queued during a session", async () => {
		const { paths, beats } = await setup(["b1", "b2"]);
		saveEntry(paths, entry());
		const requests: ExecRequest[] = [];
		const inner = fake("LESSON", 0.1, requests);
		const executor: Executor = {
			async run(req) {
				applyOrQueue(paths, clock, "owner", { type: "pause" });
				return inner.run(req);
			},
		};
		fs.writeFileSync(paths.lock, String(process.ppid)); // a lock holder exists, so the command queues
		const res = await replayEntry({ ...baseOpts(paths, beats), executor });
		expect(res.incomplete).toBe(true);
		expect(res.adopted).toBe(false);
		expect(requests).toHaveLength(1);
	});
});
