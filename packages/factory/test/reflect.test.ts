import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import { loadLibrary } from "../src/library.ts";
import { reflectOnBeat } from "../src/reflect.ts";
import { appendLedger, type FactoryPaths, initFactory, loadConfig, loadControl, readLedger } from "../src/state.ts";
import type { BeatSpec, BeatState, ExecRequest, Executor, LedgerRow } from "../src/types.ts";

const clock = { now: () => new Date("2026-03-01T00:00:00.000Z") };
const beat: BeatSpec = { id: "b1", title: "t", task: "do", check: "true", checkFiles: [], deps: [] };
const state = (extra: Partial<BeatState> = {}): BeatState => ({
	id: "b1",
	status: "done",
	attempts: 2,
	updatedAt: "x",
	...extra,
});

async function setup(): Promise<FactoryPaths> {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), "factory-"));
	spawnSync("git", ["init", "-b", "main"], { cwd: dir });
	return initFactory(dir, { spec: "# s\n" });
}

const attempt = (at: string, ok: boolean, failure?: string): Extract<LedgerRow, { type: "attempt" }> => ({
	type: "attempt",
	at,
	cycleId: "c",
	beat: "b1",
	phase: "green",
	attempt: 1,
	ok,
	failure,
	usage: {},
	durationMs: 1,
	libraryLoaded: [],
});
const ledger = [attempt("2026-02-01T00:00:00Z", false, "check:exit1:boom"), attempt("2026-02-01T01:00:00Z", true)];

function fake(answer: string): Executor & { requests: ExecRequest[] } {
	const requests: ExecRequest[] = [];
	return {
		requests,
		async run(req) {
			requests.push(req);
			return {
				exitCode: 0,
				finalText: answer,
				usage: { costUsd: 0.2 },
				toolCalls: 1,
				durationMs: 5,
				complete: true,
			};
		},
	};
}

const item = (id: string, signature: string) => ({
	id,
	trigger: ["Parser"],
	advice: "Do the thing.",
	evidence: [{ kind: "check-flip", beats: ["b1"], signature, detail: "d" }],
	confidence: "high",
});

describe("reflectOnBeat", () => {
	it("never runs the executor for a held-out beat", async () => {
		const paths = await setup();
		const executor = fake("[]");
		const out = await reflectOnBeat({
			paths,
			executor,
			beat,
			state: state({ heldOut: true }),
			ledger,
			clock,
			workdir: paths.repo,
			timeoutMs: 1000,
		});
		expect(out).toEqual({ added: [], rejected: [] });
		expect(executor.requests).toHaveLength(0);
		expect(readLedger(paths)).toHaveLength(0);
	});

	it("adds the backed lesson, rejects the unbacked one, and records a reflect attempt", async () => {
		const paths = await setup();
		const answer = `thinking\n\`\`\`json\n[]\n\`\`\`\nfinal:\n\`\`\`json\n${JSON.stringify([item("good-one", "check:exit1:boom"), item("made-up", "invented")])}\n\`\`\``;
		const executor = fake(answer);
		const out = await reflectOnBeat({
			paths,
			executor,
			beat,
			state: state(),
			ledger,
			clock,
			workdir: "/some/dir",
			timeoutMs: 1000,
		});
		expect(out).toEqual({ added: ["good-one"], rejected: ["made-up"] });
		const [saved] = loadLibrary(paths);
		expect(saved).toMatchObject({ id: "good-one", rung: "lesson", trigger: ["parser"], confidence: "high" });
		const req = executor.requests[0] as ExecRequest;
		expect(req.workdir).toBe("/some/dir");
		expect(req.task).toContain("check:exit1:boom");
		expect(req.task).toContain("phase=green attempt=1 ok=false");
		const reflect = readLedger(paths).find((r) => r.type === "attempt" && r.phase === "reflect");
		expect(reflect).toMatchObject({ beat: "b1", ok: true, usage: { costUsd: 0.2 } });
	});

	it("treats [] and unparseable answers as nothing to add", async () => {
		const paths = await setup();
		for (const text of ["```json\n[]\n```", "no block", "```json\n{not json\n```"]) {
			const out = await reflectOnBeat({
				paths,
				executor: fake(text),
				beat,
				state: state(),
				ledger,
				clock,
				workdir: paths.repo,
				timeoutMs: 1000,
			});
			expect(out).toEqual({ added: [], rejected: [] });
		}
	});

	it("rejects malformed items without throwing", async () => {
		const paths = await setup();
		const out = await reflectOnBeat({
			paths,
			executor: fake('```json\n[42, {"id": "x"}]\n```'),
			beat,
			state: state(),
			ledger,
			clock,
			workdir: paths.repo,
			timeoutMs: 1000,
		});
		expect(out.added).toEqual([]);
		expect(out.rejected).toHaveLength(2);
	});

	it("rejects injected lessons that cite another beat's flip or carry an empty trigger", async () => {
		const paths = await setup();
		const other = (at: string, ok: boolean, failure?: string): LedgerRow => ({
			...attempt(at, ok, failure),
			beat: "b2",
		});
		const both = [
			...ledger,
			other("2026-02-02T00:00:00Z", false, "check:exit1:other"),
			other("2026-02-02T01:00:00Z", true),
		];
		const items = [
			{
				...item("cites-other", "check:exit1:other"),
				evidence: [{ kind: "check-flip", beats: ["b2"], signature: "check:exit1:other", detail: "" }],
			},
			{ ...item("always-on", "check:exit1:boom"), trigger: [] },
			item("legit", "check:exit1:boom"),
		];
		const out = await reflectOnBeat({
			paths,
			executor: fake(`\`\`\`json\n${JSON.stringify(items)}\n\`\`\``),
			beat,
			state: state(),
			ledger: both,
			clock,
			workdir: paths.repo,
			timeoutMs: 1000,
		});
		expect(out).toEqual({ added: ["legit"], rejected: ["cites-other", "always-on"] });
		expect(loadLibrary(paths).map((e) => e.id)).toEqual(["legit"]);
	});

	it("skips with a ledger row when the budget is capped", async () => {
		const paths = await setup();
		const config = loadConfig(paths);
		const spent: LedgerRow = {
			...attempt("2026-03-01T00:00:00.000Z", true),
			usage: { costUsd: config.spendCapUsdPerDay + 1, complete: true },
		};
		appendLedger(paths, spent);
		const executor = fake("[]");
		const out = await reflectOnBeat({
			paths,
			executor,
			beat,
			state: state(),
			ledger,
			clock,
			workdir: paths.repo,
			timeoutMs: 1000,
		});
		expect(out).toEqual({ added: [], rejected: [] });
		expect(executor.requests).toHaveLength(0);
		expect(readLedger(paths).at(-1)).toMatchObject({
			type: "library",
			event: "rejected",
			detail: expect.stringContaining("spend-cap"),
		});
	});
});

describe("reflectOnBeat guard", () => {
	it("restores state, pauses and throws when the reflection session edits owner state", async () => {
		const paths = await setup();
		const before = fs.readFileSync(paths.policies, "utf8");
		const executor: Executor = {
			async run() {
				fs.appendFileSync(paths.policies, "# weakened\n");
				return { exitCode: 0, finalText: "", usage: {}, toolCalls: 0, durationMs: 1, complete: true };
			},
		};
		await expect(
			reflectOnBeat({ paths, executor, beat, state: state(), ledger, clock, workdir: paths.repo, timeoutMs: 1000 }),
		).rejects.toThrow(/tamper during reflection of beat b1/);
		expect(fs.readFileSync(paths.policies, "utf8")).toBe(before);
		expect(loadControl(paths)).toMatchObject({ paused: true, pausedBy: "tamper" });
	});
});
