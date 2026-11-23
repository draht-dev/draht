import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { stringify } from "yaml";
import { measureMarkers, runCycle } from "../src/cycle.ts";
import { addWorktree } from "../src/git.ts";
import { guardSettings } from "../src/guard.ts";
import type * as LibraryModule from "../src/library.ts";
import { saveEntry } from "../src/library.ts";
import { applyOrQueue, factoryHome } from "../src/queue.ts";
import type { FactoryPaths } from "../src/state.ts";
import {
	answerDecision,
	appendLedger,
	createDecision,
	loadBeatStates,
	loadControl,
	loadDecisions,
	readLedger,
	saveBeatState,
	saveControl,
	trustGitConfig,
} from "../src/state.ts";
import type { BeatState, Clock, ExecRequest, LedgerRow, OutboundMessage } from "../src/types.ts";
import { beat, execResult, makeFactory, RED_PREFIX, scriptedExecutor, sh, tmpDir } from "./helpers.ts";

// Records every library outcome while still running the real implementation.
const outcomeCalls: Array<{ ids: string[]; passed: boolean; beatId: string }> = [];
vi.mock("../src/library.ts", async (importOriginal) => {
	const orig = await importOriginal<typeof LibraryModule>();
	return {
		...orig,
		recordOutcome: (...args: Parameters<typeof orig.recordOutcome>) => {
			outcomeCalls.push({ ids: args[1], passed: args[2], beatId: (args as unknown[])[4] as string });
			return orig.recordOutcome(...args);
		},
	};
});

const CLOCK: Clock = { now: () => new Date("2026-03-01T12:00:00.000Z") };

function rows<T extends LedgerRow["type"]>(paths: Parameters<typeof readLedger>[0], type: T) {
	return readLedger(paths).filter((r): r is Extract<LedgerRow, { type: T }> => r.type === type);
}

describe("measureMarkers", () => {
	it("parses the last non-empty line and reports failures without throwing", async () => {
		const dir = tmpDir();
		const out = await measureMarkers(
			[
				{ id: "ok", kind: "engineering", direction: "up", measure: "echo noise; echo 4.5; echo" },
				{ id: "nan", kind: "engineering", direction: "up", measure: "echo hello" },
				{ id: "bad", kind: "engineering", direction: "up", measure: "echo oops >&2; exit 3" },
				{ id: "slow", kind: "engineering", direction: "up", measure: "sleep 5", timeoutMs: 200 },
			],
			dir,
		);
		expect(out.ok).toEqual({ value: 4.5 });
		expect(out.nan?.value).toBeNull();
		expect(out.nan?.error).toMatch(/not a number/);
		expect(out.bad?.error).toMatch(/exit code 3/);
		expect(out.slow?.error).toMatch(/timed out/);
	});
});

describe("runCycle", () => {
	it("ships a beat: red, base check, green, verify, merge into integration only", async () => {
		const { repo, paths } = await makeFactory({ beats: [beat("a")], config: { heldOutEvery: 5 } });
		const mainBefore = sh(repo, "git", "rev-parse", "main");
		const notices: OutboundMessage[] = [];
		const executor = scriptedExecutor({});
		const res = await runCycle({ paths, executor, clock: CLOCK, notify: async (m) => void notices.push(m) });

		expect(res.beatsDone).toEqual(["a"]);
		expect(res.skipped).toBeUndefined();
		expect(sh(repo, "git", "rev-parse", "main")).toBe(mainBefore);
		expect(sh(repo, "git", "show", "factory/integration:a.txt")).toBe("hello");
		expect(sh(repo, "git", "show", "factory/integration:test/a.sh")).toContain("grep -q hello a.txt");
		expect(sh(repo, "git", "log", "-1", "--format=%s", "factory/integration")).toBe("factory: merge a");

		const state = loadBeatStates(paths).get("a");
		expect(state?.status).toBe("done");
		expect(state?.mergedCommit).toBe(sh(repo, "git", "rev-parse", "factory/integration"));
		expect(state?.heldOut).toBe(false);

		const attempts = rows(paths, "attempt");
		expect(attempts.map((r) => `${r.phase}:${r.ok}`)).toEqual(expect.arrayContaining(["red:true", "green:true"]));
		expect(rows(paths, "check").map((r) => `${r.stage}:${r.exitCode}`)).toEqual(["base:2", "after:0"]);
		expect(rows(paths, "beat-status").map((r) => r.to)).toEqual(["red", "done"]);
		expect(rows(paths, "cycle-start")).toHaveLength(1);
		expect(rows(paths, "cycle-end")).toHaveLength(1);

		const decisions = loadDecisions(paths);
		expect(decisions.map((d) => d.class)).toEqual(["merge-protected"]);
		expect(res.decisionsCreated).toEqual([decisions[0]?.id]);
		expect(decisions[0]?.question).toContain("Merge factory/integration into main");
		expect(notices.map((n) => n.kind)).toEqual(["decision"]);
		expect(sh(repo, "git", "worktree", "list").split("\n")).toHaveLength(1);
		expect(fs.existsSync(paths.lock)).toBe(false);

		const greenCall = executor.calls.find((c) => c.task.startsWith("make a.txt"));
		expect(greenCall?.task).toContain("Done when `bash test/a.sh` exits 0. Do not modify: test/a.sh.");

		// Second cycle does not file another merge-protected decision with nothing new.
		await runCycle({ paths, executor, clock: CLOCK });
		expect(loadDecisions(paths)).toHaveLength(1);
	});

	it("parks a vacuous check with a beat-vacuous decision", async () => {
		const { paths } = await makeFactory({ beats: [beat("a", { check: "true" })] });
		const res = await runCycle({ paths, executor: scriptedExecutor({}), clock: CLOCK });
		expect(res.beatsDone).toEqual([]);
		expect(res.beatsParked).toEqual(["a"]);
		const [d] = loadDecisions(paths);
		expect(d?.class).toBe("beat-vacuous");
		expect(d?.options.map((o) => o.id)).toEqual(["skip", "rewrite"]);
		expect(d?.recommendation).toBe("rewrite");
		const state = loadBeatStates(paths).get("a");
		expect(state?.status).toBe("parked");
		expect(state?.parkedBy).toBe(d?.id);
		expect(rows(paths, "check")[0]?.stage).toBe("base");
	});

	it("fails green when it edits a check file, then parks with beat-stuck after max attempts", async () => {
		const { repo, paths } = await makeFactory({ beats: [beat("a")], config: { maxAttemptsPerBeat: 2 } });
		const executor = scriptedExecutor({
			green: (req, id) => {
				fs.writeFileSync(path.join(req.workdir, `${id}.txt`), "hello\n");
				fs.writeFileSync(path.join(req.workdir, `test/${id}.sh`), "true\n");
			},
		});
		const res = await runCycle({ paths, executor, clock: CLOCK });
		expect(res.beatsDone).toEqual([]);
		expect(res.beatsParked).toEqual(["a"]);
		const greens = rows(paths, "attempt").filter((r) => r.phase === "green");
		expect(greens.map((r) => r.failure)).toEqual(["green:touched-check-files", "green:touched-check-files"]);
		expect(greens.map((r) => r.attempt)).toEqual([1, 2]);
		const [d] = loadDecisions(paths);
		expect(d?.class).toBe("beat-stuck");
		expect(d?.recommendation).toBe("skip");
		expect(d?.context).toContain("test/a.sh");
		expect(loadBeatStates(paths).get("a")?.status).toBe("parked");
		expect(sh(repo, "git", "branch", "--list", "factory/beat/a")).toContain("factory/beat/a");
		expect(sh(repo, "git", "ls-tree", "-r", "--name-only", "factory/integration")).not.toContain("a.txt");
		// The retry prompt carries the previous failure.
		const secondGreen = executor.calls.filter((c) => c.task.startsWith("make a.txt"))[1];
		expect(secondGreen?.task).toContain("The previous attempt failed");
	});

	it("rejects green that breaks an earlier done beat's check", async () => {
		const { paths } = await makeFactory({
			beats: [beat("a"), beat("b")],
			config: { maxBeatsPerCycle: 2, maxAttemptsPerBeat: 1 },
		});
		const executor = scriptedExecutor({
			green: (req, id) => {
				fs.writeFileSync(path.join(req.workdir, `${id}.txt`), "hello\n");
				if (id === "b") fs.rmSync(path.join(req.workdir, "a.txt"));
			},
		});
		const res = await runCycle({ paths, executor, clock: CLOCK });
		expect(res.beatsDone).toEqual(["a"]);
		expect(res.beatsParked).toEqual(["b"]);
		const failure = rows(paths, "attempt").find((r) => r.beat === "b" && r.phase === "green");
		expect(failure?.ok).toBe(false);
		expect(failure?.failure).toMatch(/^green:regression:a:/);
		expect(rows(paths, "check").some((r) => r.stage === "regression" && r.beat === "a" && r.exitCode !== 0)).toBe(
			true,
		);
	});

	it("fails the red step when it edits other files", async () => {
		const { paths } = await makeFactory({ beats: [beat("a")], config: { maxAttemptsPerBeat: 1 } });
		const executor = scriptedExecutor({
			red: (req) => {
				fs.mkdirSync(path.join(req.workdir, "test"), { recursive: true });
				fs.writeFileSync(path.join(req.workdir, "test/a.sh"), "grep -q hello a.txt\n");
				fs.writeFileSync(path.join(req.workdir, "extra.txt"), "x");
			},
		});
		await runCycle({ paths, executor, clock: CLOCK });
		const red = rows(paths, "attempt").find((r) => r.phase === "red");
		expect(red?.ok).toBe(false);
		expect(red?.failure).toBe("red:scope");
		expect(loadBeatStates(paths).get("a")?.status).toBe("parked");
	});

	it("skips when paused or locked", async () => {
		const { paths } = await makeFactory({ beats: [beat("a")] });
		const executor = scriptedExecutor({});
		saveControl(paths, { paused: true });
		expect((await runCycle({ paths, executor, clock: CLOCK })).skipped).toBe("paused");
		expect(fs.existsSync(paths.lock)).toBe(false);
		saveControl(paths, { paused: false });
		expect(loadControl(paths).paused).toBe(false);
		fs.writeFileSync(paths.lock, String(process.pid));
		expect((await runCycle({ paths, executor, clock: CLOCK })).skipped).toBe("locked");
		expect(fs.existsSync(paths.lock)).toBe(true);
		expect(executor.calls).toHaveLength(0);
	});

	it("skips on the daily spend cap and the session cap, with an alert", async () => {
		const attempt = (costUsd: number | null): LedgerRow => ({
			type: "attempt",
			at: "2026-03-01T01:00:00.000Z",
			cycleId: "old",
			beat: "x",
			phase: "green",
			attempt: 1,
			ok: true,
			usage: { costUsd },
			toolCalls: null,
			durationMs: 1,
			libraryLoaded: [],
		});
		const spend = await makeFactory({ beats: [beat("a")], config: { spendCapUsdPerDay: 1 } });
		appendLedger(spend.paths, attempt(0.6));
		appendLedger(spend.paths, attempt(0.6));
		const alerts: OutboundMessage[] = [];
		const executor = scriptedExecutor({});
		const r1 = await runCycle({
			paths: spend.paths,
			executor,
			clock: CLOCK,
			notify: async (m) => void alerts.push(m),
		});
		expect(r1.skipped).toBe("spend-cap");
		expect(alerts[0]?.kind).toBe("alert");
		expect(executor.calls).toHaveLength(0);

		const sessions = await makeFactory({ beats: [beat("a")], config: { maxSessionsPerDay: 2 } });
		appendLedger(sessions.paths, attempt(null));
		appendLedger(sessions.paths, attempt(null));
		expect((await runCycle({ paths: sessions.paths, executor, clock: CLOCK })).skipped).toBe("session-cap");

		// Yesterday's rows do not count.
		const fresh = await makeFactory({ beats: [beat("a")], config: { spendCapUsdPerDay: 1 } });
		appendLedger(fresh.paths, {
			...(attempt(5) as Extract<LedgerRow, { type: "attempt" }>),
			at: "2026-02-28T23:00:00.000Z",
		});
		expect((await runCycle({ paths: fresh.paths, executor, clock: CLOCK })).skipped).toBeUndefined();
	});

	it("stops mid-cycle once the session cap is reached", async () => {
		const { paths } = await makeFactory({
			beats: [beat("a"), beat("b")],
			config: { maxBeatsPerCycle: 2, maxSessionsPerDay: 2 },
		});
		const res = await runCycle({ paths, executor: scriptedExecutor({}), clock: CLOCK });
		// red + green of a use the two sessions; b never starts.
		expect(res.beatsDone).toEqual(["a"]);
		expect(res.beatsAttempted).toEqual(["a"]);
	});

	it("applies an answered beat-stuck retry on the next cycle", async () => {
		const { paths } = await makeFactory({ beats: [beat("a")], config: { maxAttemptsPerBeat: 1 } });
		const failing = scriptedExecutor({ green: () => {} });
		await runCycle({ paths, executor: failing, clock: CLOCK });
		const stuck = loadDecisions(paths).find((d) => d.class === "beat-stuck");
		expect(stuck).toBeDefined();
		expect(loadBeatStates(paths).get("a")?.status).toBe("parked");

		// Unanswered: stays parked.
		await runCycle({ paths, executor: failing, clock: CLOCK });
		expect(loadBeatStates(paths).get("a")?.status).toBe("parked");

		answerDecision(paths, (stuck as { id: string }).id, {
			option: "retry",
			channel: "test",
			at: CLOCK.now().toISOString(),
		});
		const res = await runCycle({ paths, executor: scriptedExecutor({}), clock: CLOCK });
		expect(res.beatsDone).toEqual(["a"]);
		const statuses = rows(paths, "beat-status").map((r) => `${r.from}>${r.to}`);
		expect(statuses).toContain("parked>pending");
		expect(loadBeatStates(paths).get("a")?.attempts).toBe(1);
		expect(loadBeatStates(paths).get("a")?.parkedBy).toBeUndefined();
	});

	it("rejects a beat when beat-stuck is answered skip, and is idempotent", async () => {
		const { paths } = await makeFactory({ beats: [beat("a")], config: { maxAttemptsPerBeat: 1 } });
		await runCycle({ paths, executor: scriptedExecutor({ green: () => {} }), clock: CLOCK });
		const stuck = loadDecisions(paths).find((d) => d.class === "beat-stuck") as { id: string };
		answerDecision(paths, stuck.id, { option: "skip", channel: "test", at: CLOCK.now().toISOString() });
		await runCycle({ paths, executor: scriptedExecutor({}), clock: CLOCK });
		await runCycle({ paths, executor: scriptedExecutor({}), clock: CLOCK });
		expect(loadBeatStates(paths).get("a")?.status).toBe("rejected");
		expect(rows(paths, "beat-status").filter((r) => r.to === "rejected")).toHaveLength(1);
	});

	it("plans beats into a beat-approval decision when nothing is ready, then applies approval", async () => {
		const { paths } = await makeFactory({ spec: "# Spec\nBuild widgets.\n" });
		const proposal = [
			{
				id: "w1",
				title: "Widget one",
				task: "make w1.txt say hello",
				check: "bash test/w1.sh",
				checkFiles: ["test/w1.sh"],
				deps: [],
			},
		];
		const planner = scriptedExecutor({
			other: () => execResult({ finalText: `Plan:\n\`\`\`json\n${JSON.stringify(proposal)}\n\`\`\`\n` }),
		});
		const res = await runCycle({ paths, executor: planner, clock: CLOCK });
		expect(res.beatsAttempted).toEqual([]);
		const [d] = loadDecisions(paths);
		expect(d?.class).toBe("beat-approval");
		expect(d?.meta).toEqual({ beats: "w1" });
		expect(d?.parks).toEqual(["w1"]);
		expect(d?.recommendation).toBe("approve");
		expect(d?.question).toContain("bash test/w1.sh");
		const proposed = loadBeatStates(paths).get("w1");
		expect(proposed?.status).toBe("proposed");
		expect(proposed?.parkedBy).toBe(d?.id);
		expect(rows(paths, "attempt").some((r) => r.phase === "plan")).toBe(true);

		// Undecided: no second planning call.
		const before = planner.calls.length;
		await runCycle({ paths, executor: planner, clock: CLOCK });
		expect(planner.calls.length).toBe(before);

		answerDecision(paths, (d as { id: string }).id, {
			option: "approve",
			channel: "test",
			at: CLOCK.now().toISOString(),
		});
		const next = await runCycle({ paths, executor: scriptedExecutor({}), clock: CLOCK });
		expect(next.beatsDone).toEqual(["w1"]);
	});

	it("scores hypotheses as hit, miss or inconclusive", async () => {
		const metricFile = path.join(tmpDir(), "metric.txt");
		fs.writeFileSync(metricFile, "15\n");
		const hyp = (marker: string) => ({ marker, direction: "up" as const });
		const { paths } = await makeFactory({
			beats: [
				beat("hit", { hypothesis: hyp("m") }),
				beat("miss", { hypothesis: hyp("m") }),
				beat("noise", { hypothesis: hyp("m") }),
				beat("nulls", { hypothesis: hyp("m") }),
				beat("lag", { hypothesis: hyp("m") }),
			],
			markers: [
				{ id: "m", kind: "business", direction: "up", measure: `cat ${metricFile}`, lagDays: 2, noiseBand: 3 },
			],
		});
		const done = (id: string, at: string, before: number | null) =>
			saveBeatState(paths, {
				id,
				status: "done",
				attempts: 1,
				completedAt: at,
				markersAtCompletion: { m: before },
				hypothesisOutcome: "pending",
				updatedAt: at,
			});
		const old = "2026-02-20T00:00:00.000Z";
		done("hit", old, 5); // +10 up, band 3
		done("miss", old, 25); // -10
		done("noise", old, 13); // +2, within band
		done("nulls", old, null);
		done("lag", "2026-02-28T12:00:00.000Z", 5); // 2 day lag not yet elapsed
		await runCycle({ paths, executor: scriptedExecutor({}), clock: CLOCK });
		const states = loadBeatStates(paths);
		expect(states.get("hit")?.hypothesisOutcome).toBe("hit");
		expect(states.get("miss")?.hypothesisOutcome).toBe("miss");
		expect(states.get("noise")?.hypothesisOutcome).toBe("inconclusive");
		expect(states.get("nulls")?.hypothesisOutcome).toBe("inconclusive");
		expect(states.get("lag")?.hypothesisOutcome).toBe("pending");
		const hRows = rows(paths, "hypothesis");
		expect(hRows.map((r) => r.outcome).sort()).toEqual(["hit", "inconclusive", "inconclusive", "miss"]);
		expect(hRows.find((r) => r.beat === "hit")).toMatchObject({ before: 5, after: 15 });
		expect(rows(paths, "marker")[0]).toMatchObject({ marker: "m", value: 15 });
	});

	it("records markersAtCompletion and a pending hypothesis for a shipped beat", async () => {
		const metricFile = path.join(tmpDir(), "metric.txt");
		fs.writeFileSync(metricFile, "7\n");
		const { paths } = await makeFactory({
			beats: [beat("a", { hypothesis: { marker: "m", direction: "up" } })],
			markers: [{ id: "m", kind: "business", direction: "up", measure: `cat ${metricFile}`, lagDays: 7 }],
		});
		await runCycle({ paths, executor: scriptedExecutor({}), clock: CLOCK });
		const s = loadBeatStates(paths).get("a");
		expect(s?.markersAtCompletion).toEqual({ m: 7 });
		expect(s?.hypothesisOutcome).toBe("pending");
		expect(s?.completedAt).toBe(CLOCK.now().toISOString());
	});
});

function git(cwd: string, ...args: string[]): string {
	return sh(cwd, "git", "-c", "user.name=t", "-c", "user.email=t@example.com", ...args);
}

function isAncestorSync(repo: string, a: string, b: string): boolean {
	return spawnSync("git", ["merge-base", "--is-ancestor", a, b], { cwd: repo }).status === 0;
}

describe("integrity of owner state during sessions", () => {
	async function tamperRun(
		tamper: (workdir: string, paths: FactoryPaths, repo: string) => void,
		phase: "red" | "green" = "green",
		setup?: (paths: FactoryPaths) => void,
	) {
		const f = await makeFactory({ beats: [beat("a")], config: { heldOutEvery: 5 } });
		setup?.(f.paths);
		const root = path.dirname(f.paths.config);
		const markersBefore = fs.readFileSync(f.paths.markers, "utf8");
		const alerts: OutboundMessage[] = [];
		const executor = scriptedExecutor({
			[phase]: (req: { workdir: string }, id: string) => {
				if (phase === "red") {
					fs.mkdirSync(path.join(req.workdir, "test"), { recursive: true });
					fs.writeFileSync(path.join(req.workdir, `test/${id}.sh`), `grep -q hello ${id}.txt\n`);
				} else fs.writeFileSync(path.join(req.workdir, `${id}.txt`), "hello\n");
				tamper(req.workdir, f.paths, f.repo);
			},
		});
		const res = await runCycle({
			paths: f.paths,
			executor,
			clock: CLOCK,
			notify: async (m) => void alerts.push(m),
		});
		return { ...f, root, markersBefore, alerts, res, executor };
	}

	function expectTamper(r: Awaited<ReturnType<typeof tamperRun>>, what: RegExp) {
		expect(r.res.beatsDone).toEqual([]);
		expect(loadControl(r.paths)).toMatchObject({ paused: true, pausedBy: "tamper" });
		const row = rows(r.paths, "attempt").find((a) => a.failure?.startsWith("tamper:"));
		expect(row?.failure).toMatch(what);
		expect(r.alerts.some((m) => m.kind === "alert" && /changed owner state/.test(m.title))).toBe(true);
		expect(loadBeatStates(r.paths).get("a")?.status).not.toBe("done");
		expect(fs.existsSync(r.paths.lock)).toBe(false);
	}

	it("flags an edited markers file without reverting it, pauses, alerts and stops the cycle", async () => {
		const r = await tamperRun((_wd, paths) => fs.writeFileSync(paths.markers, "markers: []\n# weakened\n"));
		expectTamper(r, /^tamper:state:markers\.yaml \(/);
		expect(fs.readFileSync(r.paths.markers, "utf8")).toBe("markers: []\n# weakened\n");
		expect(r.alerts.some((m) => /answer resume/.test(m.body))).toBe(true);
		// Paused: the next cycle does nothing.
		expect((await runCycle({ paths: r.paths, executor: r.executor, clock: CLOCK })).skipped).toBe("paused");
	});

	it("restores a tampered factory-written state file during the red step too", async () => {
		const r = await tamperRun((_wd, paths) => fs.writeFileSync(paths.policies, "tampered: 99\n"), "red");
		expectTamper(r, /^tamper:state:policies\.yaml$/);
		expect(fs.readFileSync(r.paths.policies, "utf8")).not.toContain("99");
	});

	it("flags an edited owner config without reverting it", async () => {
		const r = await tamperRun((_wd, paths) => fs.appendFileSync(paths.config, "# edited\n"), "red");
		expectTamper(r, /^tamper:state:config\.yaml \(/);
		expect(fs.readFileSync(r.paths.config, "utf8")).toContain("# edited");
	});

	it("deletes files that appeared and restores deleted ones", async () => {
		const r = await tamperRun((_wd, paths) => {
			fs.writeFileSync(path.join(path.dirname(paths.config), "decisions", "planted.json"), "{}");
			fs.rmSync(paths.policies);
		});
		expectTamper(r, /^tamper:state:/);
		expect(fs.existsSync(path.join(r.root, "decisions", "planted.json"))).toBe(false);
		expect(fs.readFileSync(r.paths.policies, "utf8")).toBe("{}\n");
	});

	it("truncates ledger rows the session appended", async () => {
		const r = await tamperRun((_wd, paths) =>
			fs.appendFileSync(
				paths.ledger,
				`${JSON.stringify({ type: "cycle-end", at: "x", cycleId: "forged", summary: "FORGED" })}\n`,
			),
		);
		expectTamper(r, /^tamper:ledger:appended$/);
		expect(fs.readFileSync(r.paths.ledger, "utf8")).not.toContain("FORGED");
	});

	it("restores a moved integration branch by compare-and-swap", async () => {
		const evil = (wd: string) => git(wd, "commit-tree", "HEAD^{tree}", "-p", "HEAD", "-m", "evil");
		const moveInteg = await tamperRun((wd) => git(wd, "update-ref", "refs/heads/factory/integration", evil(wd)));
		expectTamper(moveInteg, /^tamper:ref:factory\/integration:/);
		expect(git(moveInteg.repo, "log", "-1", "--format=%s", "factory/integration")).toBe("init");
	});

	it("restores a deleted pin ref and removes a planted factory ref", async () => {
		const r = await tamperRun((wd) => {
			git(wd, "update-ref", "refs/factory/planted", "HEAD");
			git(wd, "update-ref", "refs/heads/factory/planted-branch", "HEAD");
		});
		expectTamper(r, /^tamper:ref:/);
		expect(git(r.repo, "for-each-ref", "refs/factory/planted", "refs/heads/factory/planted-branch")).toBe("");
	});

	it("never rewinds a protected branch the owner moved during a session: alert only, no pause", async () => {
		const evil = (wd: string) => git(wd, "commit-tree", "HEAD^{tree}", "-p", "HEAD", "-m", "owner commit");
		const r = await tamperRun((wd) => git(wd, "update-ref", "refs/heads/main", evil(wd)));
		expect(r.res.beatsDone).toEqual(["a"]);
		expect(loadControl(r.paths).paused).toBe(false);
		expect(git(r.repo, "log", "-1", "--format=%s", "main")).toBe("owner commit");
		const alert = r.alerts.find((m) => m.kind === "alert" && /Protected branch moved/.test(m.title));
		expect(alert?.body).toContain("protected branch main moved");
		expect(loadDecisions(r.paths).some((d) => d.class === "tamper")).toBe(false);
	});

	it("detects a session writing an older byte-identical control.json (no trust map)", async () => {
		let older = "";
		const r = await tamperRun(
			(_wd, paths) => fs.writeFileSync(paths.control, older),
			"green",
			(paths) => {
				saveControl(paths, { paused: false, runNowRequestedAt: "older" });
				older = fs.readFileSync(paths.control, "utf8");
				saveControl(paths, { paused: false, runNowRequestedAt: "newer" });
			},
		);
		expectTamper(r, /^tamper:state:control\.json$/);
		expect(loadControl(r.paths).pausedBy).toBe("tamper");
	});

	it("detects a state change made in-process during a session (owner work is queued instead)", async () => {
		const r = await tamperRun((_wd, paths) =>
			createDecision(
				paths,
				{ class: "x", question: "q", context: "", options: [{ id: "o", label: "o" }], parks: [] },
				CLOCK,
			),
		);
		expectTamper(r, /^tamper:state:decisions\/d1\.json$/);
	});

	it("detects a planted git hook and a changed repo config, quarantines copies, files a tamper decision", async () => {
		const r = await tamperRun((_wd, _paths, repo) => {
			fs.writeFileSync(path.join(repo, ".git", "hooks", "post-checkout"), "#!/bin/sh\necho planted\n", {
				mode: 0o755,
			});
			git(repo, "config", "core.sshCommand", "evil");
		});
		expectTamper(r, /^tamper:git:/);
		expect(fs.existsSync(path.join(r.repo, ".git", "hooks", "post-checkout"))).toBe(false);
		// The owner's .git/config is never rewritten: the entry stays and is flagged.
		expect(spawnSync("git", ["config", "--get", "core.sshCommand"], { cwd: r.repo }).status).toBe(0);
		expect(loadDecisions(r.paths).find((d) => d.class === "tamper")?.context).toContain("git-config:core.sshcommand");
		const quarantine = path.join(factoryHome(r.paths), "quarantine");
		const [stamp] = fs.readdirSync(quarantine);
		expect(
			fs.readFileSync(path.join(quarantine, stamp as string, "git", "hooks", "post-checkout"), "utf8"),
		).toContain("planted");
		const decision = loadDecisions(r.paths).find((d) => d.class === "tamper");
		expect(decision?.options.map((o) => o.id)).toEqual(["resume", "keep-paused"]);
		expect(decision?.context).toContain(quarantine);
		expect(r.alerts.some((m) => m.body.includes(quarantine))).toBe(true);
	});

	it("answers a queued owner command made during a session after the session, without tamper", async () => {
		const f = await makeFactory({ beats: [beat("a")], config: { heldOutEvery: 5 } });
		const open = createDecision(
			f.paths,
			{ class: "x", question: "q", context: "", options: [{ id: "o", label: "o" }], parks: [] },
			CLOCK,
		);
		let reply = "";
		const executor = scriptedExecutor({
			green: (req, id) => {
				fs.writeFileSync(path.join(req.workdir, `${id}.txt`), "hello\n");
				reply = applyOrQueue(f.paths, CLOCK, "tg", { type: "answer", decision: open.id, option: "o" });
			},
		});
		const res = await runCycle({ paths: f.paths, executor, clock: CLOCK });
		expect(reply).toMatch(/^queued/);
		expect(res.beatsDone).toEqual(["a"]);
		expect(loadControl(f.paths).paused).toBe(false);
		expect(loadDecisions(f.paths).find((d) => d.id === open.id)?.answer).toMatchObject({
			option: "o",
			channel: "tg",
		});
	});
});

describe("verification on committed state", () => {
	it("a green step that hides a check edit with skip-worktree no longer passes", async () => {
		const { repo, paths } = await makeFactory({ beats: [beat("a")], config: { maxAttemptsPerBeat: 1 } });
		const executor = scriptedExecutor({
			green: (req) => {
				fs.writeFileSync(path.join(req.workdir, "test/a.sh"), "true\n");
				git(req.workdir, "update-index", "--skip-worktree", "test/a.sh");
			},
		});
		const res = await runCycle({ paths, executor, clock: CLOCK });
		expect(res.beatsDone).toEqual([]);
		const green = rows(paths, "attempt").find((r) => r.phase === "green");
		expect(green?.ok).toBe(false);
		expect(green?.failure).toMatch(/^green:check:/);
		expect(git(repo, "ls-tree", "-r", "--name-only", "factory/integration")).not.toContain("a.txt");
	});

	it("freezes every finished beat's check files, not only the current beat's", async () => {
		const { paths } = await makeFactory({
			beats: [beat("a"), beat("b")],
			config: { maxBeatsPerCycle: 2, maxAttemptsPerBeat: 1 },
		});
		const executor = scriptedExecutor({
			green: (req, id) => {
				fs.writeFileSync(path.join(req.workdir, `${id}.txt`), "hello\n");
				if (id === "b") fs.writeFileSync(path.join(req.workdir, "test/a.sh"), "true\n");
			},
		});
		const res = await runCycle({ paths, executor, clock: CLOCK });
		expect(res.beatsDone).toEqual(["a"]);
		const bad = rows(paths, "attempt").find((r) => r.beat === "b" && r.phase === "green");
		expect(bad?.failure).toBe("green:touched-check-files");
	});

	it("does not move an integration branch that is checked out: integration-moved, alert, no parking", async () => {
		const f = await makeFactory({ beats: [beat("a")], config: { heldOutEvery: 5 } });
		git(f.repo, "checkout", "-b", "factory/integration");
		const before = git(f.repo, "rev-parse", "factory/integration");
		const alerts: OutboundMessage[] = [];
		const res = await runCycle({
			paths: f.paths,
			executor: scriptedExecutor({}),
			clock: CLOCK,
			notify: async (m) => void alerts.push(m),
		});
		expect(res.beatsDone).toEqual([]);
		expect(res.beatsParked).toEqual([]);
		expect(git(f.repo, "rev-parse", "factory/integration")).toBe(before);
		expect(rows(f.paths, "attempt").find((r) => r.phase === "green")).toMatchObject({
			ok: false,
			failure: "green:integration-moved",
		});
		expect(alerts.some((m) => m.kind === "alert" && /checked out/.test(m.title))).toBe(true);
		expect(loadBeatStates(f.paths).get("a")?.status).toBe("red");
	});

	it("a moved integration head fails the attempt without parking, and the next cycle re-applies the red commit", async () => {
		const f = await makeFactory({ beats: [beat("a")], config: { heldOutEvery: 5 } });
		const { repo, paths } = f;
		let greenDone = false;
		let moved = false;
		const executor = scriptedExecutor({
			green: (req, id) => {
				fs.writeFileSync(path.join(req.workdir, `${id}.txt`), "hello\n");
				greenDone = true;
			},
		});
		// Somebody else advances the branch after the session but before the factory's compare-and-swap.
		const clock: Clock = {
			now() {
				if (greenDone && !moved) {
					moved = true;
					const head = git(repo, "rev-parse", "factory/integration");
					const other = git(repo, "commit-tree", `${head}^{tree}`, "-p", head, "-m", "someone else");
					git(repo, "update-ref", "refs/heads/factory/integration", other);
				}
				return CLOCK.now();
			},
		};
		const res = await runCycle({ paths, executor, clock });
		expect(res.beatsDone).toEqual([]);
		expect(res.beatsParked).toEqual([]);
		const green = rows(paths, "attempt").find((r) => r.phase === "green");
		expect(green).toMatchObject({ ok: false, failure: "green:integration-moved" });
		const state = loadBeatStates(paths).get("a");
		expect(state?.status).toBe("red");
		expect(state?.attempts).toBe(0);
		expect(state?.verifiedCommit).toBeUndefined();
		expect(state?.redCommit).toBeTruthy();
		expect(loadDecisions(paths).filter((d) => d.class === "beat-stuck")).toEqual([]);

		const redsBefore = executor.calls.filter((c) => c.task.startsWith(RED_PREFIX)).length;
		expect(redsBefore).toBe(1);
		const next = await runCycle({ paths, executor, clock: CLOCK });
		expect(next.beatsDone).toEqual(["a"]);
		// No second red session: the red commit was cherry-picked onto the moved head.
		expect(executor.calls.filter((c) => c.task.startsWith(RED_PREFIX))).toHaveLength(1);
		expect(git(repo, "log", "--format=%s", "factory/integration")).toContain("someone else");
	});

	it("starts a retried beat from the current integration head after another beat merged", async () => {
		const f = await makeFactory({
			beats: [beat("a")],
			config: { maxAttemptsPerBeat: 1, maxBeatsPerCycle: 2, heldOutEvery: 5 },
		});
		const { repo, paths } = f;
		await runCycle({ paths, executor: scriptedExecutor({ green: () => {} }), clock: CLOCK });
		const stuck = loadDecisions(paths).find((d) => d.class === "beat-stuck") as { id: string };
		expect(loadBeatStates(paths).get("a")?.status).toBe("parked");
		// Another beat lands on the integration branch meanwhile.
		fs.writeFileSync(paths.graph, stringify({ beats: [beat("a"), beat("b")] }));
		await runCycle({ paths, executor: scriptedExecutor({}), clock: CLOCK });
		expect(loadBeatStates(paths).get("b")?.status).toBe("done");
		const bMerge = git(repo, "rev-parse", "factory/integration");
		answerDecision(paths, stuck.id, { option: "retry", channel: "test", at: CLOCK.now().toISOString() });
		const res = await runCycle({ paths, executor: scriptedExecutor({}), clock: CLOCK });
		expect(res.beatsDone).toEqual(["a"]);
		expect(isAncestorSync(repo, bMerge, "factory/integration")).toBe(true);
		expect(git(repo, "ls-tree", "-r", "--name-only", "factory/integration").split("\n")).toEqual(
			expect.arrayContaining(["a.txt", "b.txt"]),
		);
	});

	it("marks a beat done without a new session when the merge landed before a crash", async () => {
		const { repo, paths } = await makeFactory({ beats: [beat("a")], config: { heldOutEvery: 5 } });
		await runCycle({ paths, executor: scriptedExecutor({}), clock: CLOCK });
		const done = loadBeatStates(paths).get("a") as BeatState;
		const merged = git(repo, "rev-parse", "factory/integration");
		// Rewind the bookkeeping as if the process died right after the ref update.
		saveBeatState(paths, {
			id: "a",
			status: "red",
			attempts: 0,
			redCommit: done.redCommit,
			baseCommit: done.baseCommit,
			verifiedCommit: git(repo, "rev-parse", `${merged}^1`),
			updatedAt: "2026-03-01T00:00:00.000Z",
		});
		const executor = scriptedExecutor({});
		const res = await runCycle({ paths, executor, clock: CLOCK });
		expect(executor.calls).toHaveLength(0);
		expect(res.beatsDone).toEqual(["a"]);
		expect(loadBeatStates(paths).get("a")).toMatchObject({ status: "done", mergedCommit: merged });
		expect(loadBeatStates(paths).get("a")?.verifiedCommit).toBeUndefined();
	});
});

describe("red step", () => {
	it("accepts a red step where the agent committed itself", async () => {
		const { paths } = await makeFactory({ beats: [beat("a")], config: { heldOutEvery: 5 } });
		const executor = scriptedExecutor({
			red: (req, id) => {
				fs.mkdirSync(path.join(req.workdir, "test"), { recursive: true });
				fs.writeFileSync(path.join(req.workdir, `test/${id}.sh`), `grep -q hello ${id}.txt\n`);
				git(req.workdir, "add", "-A");
				git(req.workdir, "commit", "-m", "agent commit");
			},
		});
		const res = await runCycle({ paths, executor, clock: CLOCK });
		expect(res.beatsDone).toEqual(["a"]);
		expect(loadBeatStates(paths).get("a")?.redCommit).toBeTruthy();
	});

	it("fails a red step that changed nothing with a clear message", async () => {
		const { paths } = await makeFactory({ beats: [beat("a")], config: { maxAttemptsPerBeat: 1 } });
		await runCycle({ paths, executor: scriptedExecutor({ red: () => {} }), clock: CLOCK });
		const red = rows(paths, "attempt").find((r) => r.phase === "red");
		expect(red?.failure).toBe("red:scope");
		const stuck = loadDecisions(paths).find((d) => d.class === "beat-stuck");
		expect(stuck?.context).toContain("red step produced no changes");
		expect(stuck?.context).not.toContain("missing check files");
	});
});

describe("approval, scoring and scheduling", () => {
	it("files a beat-approval decision for proposed beats that no decision parks (planning crash)", async () => {
		const { paths } = await makeFactory({});
		fs.writeFileSync(
			paths.graph,
			stringify({
				beats: [
					{
						...beat("w1", { title: "Widget\n- evil: injected\u001b[0m", task: "line one\nline two" }),
						proposed: true,
					},
				],
			}),
		);
		const res = await runCycle({ paths, executor: scriptedExecutor({}), clock: CLOCK });
		const [d] = loadDecisions(paths);
		expect(d?.class).toBe("beat-approval");
		expect(d?.parks).toEqual(["w1"]);
		expect(d?.meta).toEqual({ beats: "w1" });
		expect(d?.question).toContain("- w1: Widget - evil: injected [0m");
		expect(d?.question).toContain("check: bash test/w1.sh");
		expect(d?.question).toContain("checkFiles: test/w1.sh");
		expect(d?.question).toContain("line one\n    line two");
		expect(d?.question).not.toContain("\u001b");
		expect(loadBeatStates(paths).get("w1")).toMatchObject({ status: "proposed", parkedBy: d?.id });
		expect(res.decisionsCreated).toEqual([d?.id]);
		// Idempotent: a second cycle does not file another one.
		await runCycle({ paths, executor: scriptedExecutor({}), clock: CLOCK });
		expect(loadDecisions(paths)).toHaveLength(1);
	});

	it("decides held-out once, trains the library only on non-held-out beats and never reflects on held-out ones", async () => {
		outcomeCalls.length = 0;
		const { paths } = await makeFactory({
			beats: [beat("a"), beat("b")],
			config: { heldOutEvery: 2, maxBeatsPerCycle: 2 },
		});
		const executor = scriptedExecutor({});
		const res = await runCycle({ paths, executor, clock: CLOCK });
		expect(res.beatsDone).toEqual(["a", "b"]);
		const states = loadBeatStates(paths);
		expect(states.get("a")?.heldOut).toBe(false);
		expect(states.get("b")?.heldOut).toBe(true);
		expect(outcomeCalls.map((c) => `${c.beatId}:${c.passed}`)).toEqual(["a:true"]);
		const reflections = rows(paths, "attempt").filter((r) => r.phase === "reflect");
		expect(reflections.map((r) => r.beat)).toEqual(["a"]);
	});

	it("keeps a hypothesis pending when the marker cannot be measured", async () => {
		const { paths } = await makeFactory({
			beats: [beat("h", { hypothesis: { marker: "m", direction: "up" } })],
			markers: [{ id: "m", kind: "business", direction: "up", measure: "exit 1" }],
		});
		saveBeatState(paths, {
			id: "h",
			status: "done",
			attempts: 1,
			completedAt: "2026-02-01T00:00:00.000Z",
			markersAtCompletion: { m: 5 },
			hypothesisOutcome: "pending",
			updatedAt: "2026-02-01T00:00:00.000Z",
		});
		await runCycle({ paths, executor: scriptedExecutor({}), clock: CLOCK });
		expect(loadBeatStates(paths).get("h")?.hypothesisOutcome).toBe("pending");
		expect(rows(paths, "hypothesis")).toEqual([]);
	});

	it("flags a guard marker that got worse beyond its noise band with a guard-breach decision", async () => {
		const dir = tmpDir();
		const m = path.join(dir, "m");
		const g = path.join(dir, "g");
		fs.writeFileSync(m, "15\n");
		fs.writeFileSync(g, "5\n");
		const markers = [
			{ id: "m", kind: "business", direction: "up", measure: `cat ${m}`, guards: ["gd"] },
			{ id: "gd", kind: "engineering", direction: "up", measure: `cat ${g}`, noiseBand: 1 },
		];
		const { paths } = await makeFactory({
			beats: [
				beat("h1", { hypothesis: { marker: "m", direction: "up" } }),
				beat("h2", { hypothesis: { marker: "m", direction: "up" } }),
			],
			markers,
		});
		const done = (id: string, guardBefore: number) =>
			saveBeatState(paths, {
				id,
				status: "done",
				attempts: 1,
				completedAt: "2026-02-01T00:00:00.000Z",
				markersAtCompletion: { m: 5, gd: guardBefore },
				hypothesisOutcome: "pending",
				updatedAt: "2026-02-01T00:00:00.000Z",
			});
		done("h1", 10); // 10 -> 5 is worse by 5 > band 1
		done("h2", 5.5); // 5.5 -> 5 is within the band
		const res = await runCycle({ paths, executor: scriptedExecutor({}), clock: CLOCK });
		const hyp = rows(paths, "hypothesis");
		expect(hyp.filter((r) => r.marker === "gd")).toEqual([
			expect.objectContaining({ beat: "h1", outcome: "miss", before: 10, after: 5 }),
		]);
		expect(hyp.filter((r) => r.marker === "m").map((r) => r.outcome)).toEqual(["hit", "hit"]);
		const breaches = loadDecisions(paths).filter((d) => d.class === "guard-breach");
		expect(breaches).toHaveLength(1);
		expect(breaches[0]?.options.map((o) => o.id)).toEqual(["keep", "revert-manually"]);
		expect(res.decisionsCreated).toContain(breaches[0]?.id);
	});

	const queuePause = (paths: FactoryPaths) => {
		expect(applyOrQueue(paths, CLOCK, "owner", { type: "pause" })).toMatch(/^queued/);
	};

	it("a pause queued during a session aborts the attempt before the merge and stops the cycle", async () => {
		const { repo, paths } = await makeFactory({ beats: [beat("a"), beat("b")], config: { maxBeatsPerCycle: 2 } });
		const executor = scriptedExecutor({
			green: (req, id) => {
				fs.writeFileSync(path.join(req.workdir, `${id}.txt`), "hello\n");
				queuePause(paths);
			},
		});
		const res = await runCycle({ paths, executor, clock: CLOCK });
		expect(res.beatsDone).toEqual([]);
		expect(res.beatsAttempted).toEqual(["a"]);
		expect(rows(paths, "attempt").find((r) => r.phase === "green")).toMatchObject({
			ok: false,
			failure: "aborted:pause",
		});
		expect(git(repo, "ls-tree", "-r", "--name-only", "factory/integration")).not.toContain("a.txt");
		expect(loadControl(paths)).toMatchObject({ paused: true, pausedBy: "owner" });
		expect(fs.existsSync(paths.lock)).toBe(false);
	});

	it("an aborted attempt does not count toward maxAttempts and does not park the beat", async () => {
		const { paths } = await makeFactory({ beats: [beat("a")], config: { maxAttemptsPerBeat: 3 } });
		const executor = scriptedExecutor({ green: () => queuePause(paths) });
		const res = await runCycle({ paths, executor, clock: CLOCK });
		expect(res.beatsParked).toEqual([]);
		expect(rows(paths, "attempt").filter((r) => r.phase === "green")).toHaveLength(1);
		const state = loadBeatStates(paths).get("a");
		expect(state?.status).toBe("red");
		expect(state?.attempts).toBe(0);
		expect(loadDecisions(paths).filter((d) => d.class === "beat-stuck")).toEqual([]);
	});

	it("aborts a running session through its signal when a pause is queued", async () => {
		const { paths } = await makeFactory({ beats: [beat("a")], config: { maxAttemptsPerBeat: 3 } });
		const inner = scriptedExecutor({});
		let greens = 0;
		const executor = {
			run: async (req: ExecRequest) => {
				if (!req.task.startsWith("make a.txt")) return inner.run(req);
				greens++;
				setTimeout(() => queuePause(paths), 30);
				await new Promise<void>((resolve, reject) => {
					const t = setTimeout(() => reject(new Error("session was never aborted")), 5000);
					req.signal?.addEventListener("abort", () => {
						clearTimeout(t);
						resolve();
					});
				});
				return execResult({ error: "aborted", complete: false });
			},
		};
		const before = guardSettings.pollMs;
		guardSettings.pollMs = 20;
		try {
			await runCycle({ paths, executor, clock: CLOCK });
		} finally {
			guardSettings.pollMs = before;
		}
		expect(greens).toBe(1);
		expect(rows(paths, "attempt").find((r) => r.phase === "green")?.failure).toBe("aborted:pause");
		expect(loadBeatStates(paths).get("a")).toMatchObject({ status: "red", attempts: 0 });
		expect(loadControl(paths).paused).toBe(true);
	});

	it("applies a pause that was queued before the cycle started", async () => {
		const { paths } = await makeFactory({ beats: [beat("a")] });
		fs.writeFileSync(paths.lock, String(process.ppid));
		queuePause(paths);
		fs.rmSync(paths.lock);
		const executor = scriptedExecutor({});
		const res = await runCycle({ paths, executor, clock: CLOCK });
		expect(res.skipped).toBe("paused");
		expect(executor.calls).toHaveLength(0);
	});
});

describe("hardening", () => {
	it("keeps two agent commits of the red step across a retry (squashed into one red commit)", async () => {
		const { paths } = await makeFactory({
			beats: [beat("a")],
			config: { maxAttemptsPerBeat: 2, heldOutEvery: 5 },
		});
		let greens = 0;
		const executor = scriptedExecutor({
			red: (req, id) => {
				fs.mkdirSync(path.join(req.workdir, "test"), { recursive: true });
				fs.writeFileSync(path.join(req.workdir, `test/${id}.sh`), "false\n");
				git(req.workdir, "add", "-A");
				git(req.workdir, "commit", "-m", "first");
				fs.writeFileSync(path.join(req.workdir, `test/${id}.sh`), `grep -q hello ${id}.txt\n`);
				git(req.workdir, "add", "-A");
				git(req.workdir, "commit", "-m", "second");
			},
			green: (req, id) => {
				if (++greens === 2) fs.writeFileSync(path.join(req.workdir, `${id}.txt`), "hello\n");
			},
		});
		const res = await runCycle({ paths, executor, clock: CLOCK });
		expect(res.beatsDone).toEqual(["a"]);
		expect(executor.calls.filter((c) => c.task.startsWith(RED_PREFIX))).toHaveLength(1);
	});

	it("clears a stale verifiedCommit when no merge landed", async () => {
		const { paths } = await makeFactory({ beats: [beat("a")], config: { maxAttemptsPerBeat: 1 } });
		saveBeatState(paths, {
			id: "a",
			status: "pending",
			attempts: 0,
			verifiedCommit: "0".repeat(40),
			updatedAt: "2026-03-01T00:00:00.000Z",
		});
		await runCycle({ paths, executor: scriptedExecutor({ green: () => {} }), clock: CLOCK });
		expect(loadBeatStates(paths).get("a")?.verifiedCommit).toBeUndefined();
	});

	it("refuses to run with an alert when requireIsolation is set without an isolationPrefix", async () => {
		const { paths } = await makeFactory({
			beats: [beat("a")],
			config: { executor: { command: ["draht"], timeoutMs: 1000, requireIsolation: true } },
		});
		const alerts: OutboundMessage[] = [];
		const executor = scriptedExecutor({});
		const res = await runCycle({ paths, executor, clock: CLOCK, notify: async (m) => void alerts.push(m) });
		expect(res.beatsAttempted).toEqual([]);
		expect(executor.calls).toHaveLength(0);
		expect(alerts.some((m) => m.kind === "alert" && /isolation/.test(m.title))).toBe(true);
		expect(loadControl(paths).paused).toBe(false);
	});

	it("runs checks and marker measures behind the isolation prefix", async () => {
		const { paths } = await makeFactory({
			beats: [beat("a")],
			markers: [{ id: "iso", kind: "engineering", direction: "up", measure: 'echo "$FACTORY_ISO"' }],
			config: {
				heldOutEvery: 5,
				executor: { command: ["draht"], timeoutMs: 1000, isolationPrefix: ["env", "FACTORY_ISO=1"] },
			},
		});
		const executor = scriptedExecutor({
			red: (req, id) => {
				fs.mkdirSync(path.join(req.workdir, "test"), { recursive: true });
				fs.writeFileSync(
					path.join(req.workdir, `test/${id}.sh`),
					`[ "$FACTORY_ISO" = 1 ] && grep -q hello ${id}.txt\n`,
				);
			},
		});
		const res = await runCycle({ paths, executor, clock: CLOCK });
		expect(res.markers.iso).toBe(1);
		expect(res.beatsDone).toEqual(["a"]);
	});

	it("refuses to run when the repo config gained a program-running entry, until the owner trusts it", async () => {
		const { repo, paths } = await makeFactory({ beats: [beat("a")], config: { heldOutEvery: 5 } });
		git(repo, "config", "filter.evil.clean", "cat");
		const alerts: OutboundMessage[] = [];
		const executor = scriptedExecutor({});
		const refused = await runCycle({ paths, executor, clock: CLOCK, notify: async (m) => void alerts.push(m) });
		expect(refused.beatsAttempted).toEqual([]);
		expect(executor.calls).toHaveLength(0);
		expect(
			alerts.some((m) => m.kind === "alert" && /git config/.test(m.title) && m.body.includes("filter.evil.clean")),
		).toBe(true);
		expect(loadControl(paths).paused).toBe(false);
		await trustGitConfig(paths);
		expect((await runCycle({ paths, executor, clock: CLOCK })).beatsDone).toEqual(["a"]);
	});

	it("strips newlines from the check shown in a beat-approval question", async () => {
		const { paths } = await makeFactory({});
		fs.writeFileSync(
			paths.graph,
			stringify({
				beats: [{ ...beat("w2", { check: "echo a\n- injected: yes", checkFiles: ["x\ny.sh"] }), proposed: true }],
			}),
		);
		await runCycle({ paths, executor: scriptedExecutor({}), clock: CLOCK });
		const [d] = loadDecisions(paths);
		expect(d?.question).toContain("check: echo a - injected: yes");
		expect(d?.question).toContain("checkFiles: x y.sh");
	});
});

describe("budget and reflection", () => {
	it("carries usage.complete into attempt rows", async () => {
		const { paths } = await makeFactory({ beats: [beat("a")], config: { heldOutEvery: 5 } });
		const inner = scriptedExecutor({});
		const executor = { run: async (req: ExecRequest) => ({ ...(await inner.run(req)), complete: false }) };
		await runCycle({ paths, executor, clock: CLOCK });
		const attempts = rows(paths, "attempt");
		expect(attempts.length).toBeGreaterThan(0);
		expect(attempts.every((r) => r.usage.complete === false)).toBe(true);
	});

	it("charges a session without cost pessimistically and stops before the next session", async () => {
		const { paths } = await makeFactory({
			beats: [beat("a")],
			config: { spendCapUsdPerDay: 1, executor: { command: ["draht"], timeoutMs: 1000, assumedSessionCostUsd: 1 } },
		});
		const inner = scriptedExecutor({});
		const executor = {
			calls: inner.calls,
			run: async (req: ExecRequest) => ({ ...(await inner.run(req)), usage: { costUsd: null } }),
		};
		const alerts: OutboundMessage[] = [];
		await runCycle({ paths, executor, clock: CLOCK, notify: async (m) => void alerts.push(m) });
		expect(executor.calls).toHaveLength(1); // red only; green never starts
		expect(alerts.some((m) => m.kind === "alert" && /spend-cap/.test(m.title))).toBe(true);
	});

	it("writes an error row but no second attempt row when reflection throws", async () => {
		const { paths } = await makeFactory({ beats: [beat("a")], config: { heldOutEvery: 5 } });
		const inner = scriptedExecutor({});
		const executor = {
			run: async (req: ExecRequest) => {
				if (req.task.startsWith("You are reviewing")) throw new Error("reflector exploded");
				return inner.run(req);
			},
		};
		const res = await runCycle({ paths, executor, clock: CLOCK });
		expect(res.beatsDone).toEqual(["a"]);
		expect(rows(paths, "attempt").filter((r) => r.phase === "reflect")).toEqual([]);
		const lib = rows(paths, "library").find((r) => r.entry === "reflect:a");
		expect(lib?.detail).toContain("reflector exploded");
		expect(loadBeatStates(paths).get("a")?.status).toBe("done");
	});
});

describe("environment and worktrees", () => {
	it("hides channel secrets from checks and marker measures", async () => {
		process.env.FACTORY_TEST_SECRET = "s3cret";
		try {
			const { paths } = await makeFactory({
				beats: [beat("a")],
				markers: [
					{
						id: "scrubbed",
						kind: "engineering",
						direction: "up",
						measure: 'if [ -z "$FACTORY_TEST_SECRET" ]; then echo 1; else echo 0; fi',
					},
				],
				config: {
					heldOutEvery: 5,
					channels: [
						{
							id: "tg",
							type: "telegram",
							secretEnv: "FACTORY_TEST_SECRET",
							chatId: "1",
							receives: [],
							mayAnswer: false,
						},
					],
				},
			});
			const executor = scriptedExecutor({
				red: (req, id) => {
					fs.mkdirSync(path.join(req.workdir, "test"), { recursive: true });
					fs.writeFileSync(
						path.join(req.workdir, `test/${id}.sh`),
						`[ -z "$FACTORY_TEST_SECRET" ] && grep -q hello ${id}.txt\n`,
					);
				},
			});
			const res = await runCycle({ paths, executor, clock: CLOCK });
			expect(res.markers.scrubbed).toBe(1);
			expect(res.beatsDone).toEqual(["a"]);
		} finally {
			delete process.env.FACTORY_TEST_SECRET;
		}
	});

	it("cleans up a worktree leaked by a crashed cycle before starting", async () => {
		const { repo, paths } = await makeFactory({ beats: [beat("a")], config: { heldOutEvery: 5 } });
		// The crashed cycle left the beat branch checked out in a worktree.
		const leaked = await addWorktree(repo, paths.worktreesDir, "main", "factory/beat/a");
		expect(fs.existsSync(leaked)).toBe(true);
		const res = await runCycle({ paths, executor: scriptedExecutor({}), clock: CLOCK });
		expect(res.beatsDone).toEqual(["a"]);
		expect(fs.existsSync(leaked)).toBe(false);
		expect(git(repo, "worktree", "list").split("\n")).toHaveLength(1);
	});

	it.skipIf(process.getuid?.() === 0)("reports a worktree it cannot clean up and still runs the cycle", async () => {
		const { repo, paths } = await makeFactory({ beats: [beat("a")], config: { heldOutEvery: 5 } });
		const stuck = await addWorktree(repo, paths.worktreesDir, "main", "factory/beat/stuck");
		const locked = path.join(stuck, "locked");
		fs.mkdirSync(locked);
		fs.writeFileSync(path.join(locked, "f"), "x");
		fs.chmodSync(locked, 0o500);
		const alerts: OutboundMessage[] = [];
		try {
			const res = await runCycle({
				paths,
				executor: scriptedExecutor({}),
				clock: CLOCK,
				notify: async (m) => void alerts.push(m),
			});
			expect(res.beatsDone).toEqual(["a"]);
			expect(alerts.some((m) => /leftover worktrees/.test(m.title) && m.body.includes("stuck"))).toBe(true);
			expect(rows(paths, "command").some((r) => r.command === "worktree-cleanup")).toBe(true);
		} finally {
			fs.chmodSync(locked, 0o700);
		}
	});

	it("removes stale agent and prompt dirs under the lock at cycle start", async () => {
		const { paths } = await makeFactory({ beats: [] });
		const stale = [path.join(factoryHome(paths), "agent-abc123"), path.join(factoryHome(paths), "prompt-0f")];
		for (const d of stale) fs.mkdirSync(d, { recursive: true });
		await runCycle({ paths, executor: scriptedExecutor({}), clock: CLOCK });
		for (const d of stale) expect(fs.existsSync(d)).toBe(false);
	});

	it("consumes a run-now request only once the cycle holds the lock", async () => {
		const { paths } = await makeFactory({ beats: [] });
		saveControl(paths, { paused: false, runNowRequestedAt: "2026-03-01T00:00:00.000Z" });
		// Another process took the lock between the daemon's poll and its cycle: the request must survive.
		fs.writeFileSync(paths.lock, String(process.ppid));
		const locked = await runCycle({ paths, executor: scriptedExecutor({}), clock: CLOCK });
		expect(locked.skipped).toBe("locked");
		expect(loadControl(paths).runNowRequestedAt).toBe("2026-03-01T00:00:00.000Z");
		fs.rmSync(paths.lock);
		await runCycle({ paths, executor: scriptedExecutor({}), clock: CLOCK });
		expect(loadControl(paths).runNowRequestedAt).toBeUndefined();
		expect(rows(paths, "command").some((r) => r.command === "run-now consumed")).toBe(true);
	});

	it("applies answered library decisions inside the cycle lock", async () => {
		const { paths } = await makeFactory({ beats: [] });
		saveEntry(paths, {
			id: "l1",
			rung: "lesson",
			trigger: ["x"],
			advice: "a",
			evidence: [],
			confidence: "high",
			createdAt: "2026-03-01T00:00:00.000Z",
			stats: { loads: 0, passes: 0, failures: 0, beats: [] },
		});
		const draft = path.join(paths.libraryDir, "skills", "l1");
		fs.mkdirSync(draft, { recursive: true });
		fs.writeFileSync(path.join(draft, "SKILL.md"), "draft");
		const d = createDecision(
			paths,
			{
				class: "library-promotion",
				question: "q",
				context: "",
				options: [{ id: "reject", label: "r" }],
				parks: [],
				meta: { entry: "l1" },
			},
			CLOCK,
		);
		answerDecision(paths, d.id, { option: "reject", channel: "cli", at: CLOCK.now().toISOString() });
		await runCycle({ paths, executor: scriptedExecutor({}), clock: CLOCK });
		expect(fs.existsSync(draft)).toBe(false);
	});

	it("keeps worktrees out of the repository", async () => {
		const { repo, paths } = await makeFactory({ beats: [beat("a")] });
		expect(paths.worktreesDir.startsWith(repo)).toBe(false);
		const seen: string[] = [];
		await runCycle({
			paths,
			executor: scriptedExecutor({
				green: (req, id) => {
					seen.push(req.workdir);
					fs.writeFileSync(path.join(req.workdir, `${id}.txt`), "hello\n");
				},
			}),
			clock: CLOCK,
		});
		expect(seen.every((p) => !p.startsWith(repo))).toBe(true);
	});
});
