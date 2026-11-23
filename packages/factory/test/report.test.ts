import * as fs from "node:fs";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import { saveEntry as saveEntryFor } from "../src/library.ts";
import { buildReport } from "../src/report.ts";
import { answerDecision, appendLedger, createDecision, saveBeatState, savePolicies } from "../src/state.ts";
import type { Clock, LedgerRow } from "../src/types.ts";
import { beat, makeFactory } from "./helpers.ts";

const NOW = new Date("2026-03-08T08:00:00.000Z");
const CLOCK: Clock = { now: () => NOW };
const SINCE = new Date("2026-03-01T08:00:00.000Z");

describe("buildReport", () => {
	it("renders every section and writes the file", async () => {
		const { paths } = await makeFactory({
			beats: [beat("shipped"), beat("stuck")],
			markers: [
				{ id: "tests", kind: "engineering", direction: "up", measure: "echo 1", target: 1 },
				{
					id: "signups",
					kind: "business",
					direction: "up",
					measure: "echo 1",
					lagDays: 7,
					noiseBand: 5,
					unit: "users",
				},
				{ id: "broken", kind: "engineering", direction: "down", measure: "false" },
			],
		});
		const mk = (at: string, marker: string, value: number | null, error?: string) =>
			appendLedger(paths, { type: "marker", at, cycleId: "c", marker, value, ...(error ? { error } : {}) });
		mk("2026-03-01T07:00:00.000Z", "tests", 0.5);
		mk("2026-03-07T07:00:00.000Z", "tests", 0.9);
		mk("2026-03-01T07:00:00.000Z", "signups", 100);
		mk("2026-03-07T07:00:00.000Z", "signups", 102);
		mk("2026-03-07T07:00:00.000Z", "broken", null, "exit code 1");

		saveBeatState(paths, {
			id: "shipped",
			status: "done",
			attempts: 1,
			mergedCommit: "abcdef0123456789",
			completedAt: "2026-03-05T00:00:00.000Z",
			updatedAt: "2026-03-05T00:00:00.000Z",
		});
		const stuck = createDecision(
			paths,
			{
				class: "beat-stuck",
				question: "Beat stuck failed. Retry or skip?",
				context: "",
				options: [
					{ id: "retry", label: "Retry" },
					{ id: "skip", label: "Skip" },
				],
				recommendation: "skip",
				parks: ["stuck"],
			},
			CLOCK,
		);
		saveBeatState(paths, {
			id: "stuck",
			status: "parked",
			attempts: 3,
			parkedBy: stuck.id,
			updatedAt: "2026-03-06T00:00:00.000Z",
		});
		appendLedger(paths, {
			type: "library",
			at: "2026-03-04T00:00:00.000Z",
			entry: "lesson-x",
			event: "added",
			detail: "Always run the linter",
		});
		appendLedger(paths, {
			type: "hypothesis",
			at: "2026-03-06T00:00:00.000Z",
			beat: "shipped",
			marker: "tests",
			outcome: "hit",
			before: 0.5,
			after: 0.9,
		});
		const attempt = (at: string, costUsd: number | null) =>
			appendLedger(paths, {
				type: "attempt",
				at,
				cycleId: "c",
				beat: "shipped",
				phase: "green",
				attempt: 1,
				ok: true,
				usage: { costUsd },
				toolCalls: null,
				durationMs: 1,
				libraryLoaded: [],
			});
		attempt("2026-03-03T00:00:00.000Z", 0.5);
		attempt("2026-03-08T01:00:00.000Z", 0.25);
		attempt("2026-03-08T02:00:00.000Z", null);

		const msg = buildReport(paths, { since: SINCE, clock: CLOCK });
		expect(msg.kind).toBe("report");
		expect(msg.title).toBe("Factory report 2026-03-08");
		for (const heading of [
			"## 1. Markers",
			"## 2. Shipped",
			"## 3. Blocked",
			"## 4. Decisions needed",
			"## 5. Decided under policy",
			"## 6. What the factory learned",
			"## 7. Compounding",
			"## 8. Hypotheses",
			"## 9. Guard breaches",
			"## 10. Spend",
		]) {
			expect(msg.body).toContain(heading);
		}
		expect(msg.body).toMatch(/\| tests \| engineering \| 0\.9 \| 0\.5 \| \+0\.4 \| - \| up to 1 \|/);
		expect(msg.body).toMatch(
			/\| signups \| business \| 102 users \| 100 users \| \+2 \| ±5 \| - \| within noise band; lag 7d \|/,
		);
		expect(msg.body).toContain("measure failed: exit code 1");
		expect(msg.body).toContain("- shipped: Beat shipped (abcdef01)");
		expect(msg.body).toContain(`- stuck: Beat stuck - parked by ${stuck.id}: Beat stuck failed. Retry or skip?`);
		expect(msg.body).toContain(`/decide ${stuck.id} skip`);
		expect(msg.body).toContain("options: retry, skip");
		expect(msg.body).toContain("unblocks: stuck");
		expect(msg.body).toContain("added lesson-x: Always run the linter");
		expect(msg.body).toContain("shipped on tests: hit (0.5 -> 0.9)");
		expect(msg.body).toContain("Period: 7 day(s)");
		expect(msg.body).toContain("previous period");
		expect(msg.body).toMatch(/- Today: \$0\.2500 over 2 session\(s\)/);
		expect(msg.body).toMatch(/- Period: \$0\.7500 over 3 session\(s\)/);

		const files = fs.readdirSync(paths.reportsDir);
		expect(files).toEqual(["2026-03-08T08-00-00.000Z.md"]);
		expect(fs.readFileSync(path.join(paths.reportsDir, files[0] as string), "utf8")).toBe(msg.body);
	});

	it("renders empty states and n/a values on a fresh factory", async () => {
		const { paths } = await makeFactory({});
		const { body } = buildReport(paths, { since: SINCE, clock: CLOCK });
		expect(body).toContain("No markers configured.");
		expect(body).toContain("Nothing shipped in this period.");
		expect(body).toContain("No parked beats.");
		expect(body).toContain("No open decisions.");
		expect(body).toContain("n/a");
		expect(body).toContain("- Today: n/a over 0 session(s)");
	});
});

const draftDecision = (
	over: Partial<Parameters<typeof createDecision>[1]> = {},
): Parameters<typeof createDecision>[1] => ({
	class: "beat-stuck",
	question: "q",
	context: "",
	options: [
		{ id: "yes", label: "Yes" },
		{ id: "no", label: "No" },
	],
	parks: [],
	...over,
});

const attemptRow = (at: string, costUsd: number | null, complete?: boolean): LedgerRow => ({
	type: "attempt",
	at,
	cycleId: "c",
	beat: "b",
	phase: "green",
	attempt: 1,
	ok: true,
	usage: { costUsd, ...(complete === undefined ? {} : { complete }) },
	toolCalls: null,
	durationMs: 1,
	libraryLoaded: [],
});

describe("buildReport additions", () => {
	it("reports today's budget against the caps", async () => {
		const { paths } = await makeFactory({ config: { spendCapUsdPerDay: 10, maxSessionsPerDay: 7 } });
		appendLedger(paths, attemptRow("2026-03-08T01:00:00.000Z", 0.5));
		appendLedger(paths, attemptRow("2026-03-08T02:00:00.000Z", null));
		const { body } = buildReport(paths, { since: SINCE, clock: CLOCK });
		expect(body).toContain("$1.5000 charged of $10.0000 ($0.5000 reported, 1 session(s) with unknown cost");
		expect(body).toContain("Sessions today: 2 of 7");
	});

	it("shows what a decision unblocks, the full beat-approval question, and strips control characters", async () => {
		const { paths } = await makeFactory({ beats: [beat("a")] });
		createDecision(
			paths,
			draftDecision({
				class: "beat-approval",
				question: "Approve these beats?\n- a: first\n- b: \u001b[31msecond\u0007",
				parks: ["a", "b"],
			}),
			CLOCK,
		);
		const { body } = buildReport(paths, { since: SINCE, clock: CLOCK });
		expect(body).toContain("    Approve these beats?\n    - a: first\n    - b: [31msecond");
		expect(body).toContain("unblocks: a, b");
		expect(body).not.toContain("\u001b");
		expect(body).not.toContain("\u0007");
	});

	it("strips control characters from titles and lesson text", async () => {
		const { paths } = await makeFactory({ beats: [beat("s", { title: "Evil\u001b]0;pwn\u0007 title" })] });
		saveBeatState(paths, {
			id: "s",
			status: "done",
			attempts: 1,
			completedAt: "2026-03-05T00:00:00.000Z",
			updatedAt: "2026-03-05T00:00:00.000Z",
		});
		appendLedger(paths, {
			type: "library",
			at: "2026-03-05T00:00:00.000Z",
			entry: "l1",
			event: "added",
			detail: "lesson\u001b[2Jtext",
		});
		const { body } = buildReport(paths, { since: SINCE, clock: CLOCK });
		expect(body).toContain("Evil]0;pwn title");
		expect(body).toContain("lesson[2Jtext");
		expect(body).not.toMatch(/[\u0000-\u0008\u000b-\u001f]/);
	});

	it("lists decisions applied under policy, except silent ones", async () => {
		const { paths } = await makeFactory({});
		const mk = (cls: string) =>
			createDecision(paths, draftDecision({ class: cls, question: `question for ${cls}` }), CLOCK);
		const act = mk("lint-fix");
		const silent = mk("typo-fix");
		const manual = mk("other");
		savePolicies(paths, {
			"lint-fix": { class: "lint-fix", level: "act", option: "yes", history: [] },
			"typo-fix": { class: "typo-fix", level: "silent", option: "yes", history: [] },
		});
		const at = "2026-03-07T00:00:00.000Z";
		answerDecision(paths, act.id, { option: "yes", channel: "policy", at, byPolicy: true });
		answerDecision(paths, silent.id, { option: "yes", channel: "policy", at, byPolicy: true });
		answerDecision(paths, manual.id, { option: "no", channel: "cli", at });
		const { body } = buildReport(paths, { since: SINCE, clock: CLOCK });
		expect(body).toContain(`${act.id} [lint-fix] option yes applied at level act`);
		expect(body).not.toContain(`${silent.id} [typo-fix]`);
		expect(body).not.toContain(`${manual.id} [other]`);
	});

	it("shows the detectable change for business markers every period", async () => {
		const { paths } = await makeFactory({
			markers: [
				{ id: "tests", kind: "engineering", direction: "up", measure: "echo 1" },
				{ id: "signups", kind: "business", direction: "up", measure: "echo 1", noiseBand: 5 },
				{ id: "revenue", kind: "business", direction: "up", measure: "echo 1" },
			],
		});
		const { body } = buildReport(paths, { since: SINCE, clock: CLOCK });
		expect(body).toContain("| Detectable change |");
		const row = (id: string) => body.split("\n").find((l) => l.startsWith(`| ${id} |`)) ?? "";
		expect(row("signups")).toContain("| ±5 |");
		expect(row("revenue")).toContain("| no noise band set |");
		expect(row("tests")).not.toContain("noise band");
		expect(row("tests")).not.toContain("±");
	});

	it("caveats every scored hypothesis and states the noise band for business markers", async () => {
		const { paths } = await makeFactory({
			markers: [
				{ id: "tests", kind: "engineering", direction: "up", measure: "echo 1" },
				{ id: "signups", kind: "business", direction: "up", measure: "echo 1", noiseBand: 5 },
				{ id: "revenue", kind: "business", direction: "up", measure: "echo 1" },
			],
		});
		for (const [beatId, marker, outcome] of [
			["b1", "tests", "hit"],
			["b2", "signups", "miss"],
			["b3", "revenue", "hit"],
		] as const) {
			appendLedger(paths, {
				type: "hypothesis",
				at: "2026-03-06T00:00:00.000Z",
				beat: beatId,
				marker,
				outcome,
				before: 1,
				after: 2,
			});
		}
		const { body } = buildReport(paths, { since: SINCE, clock: CLOCK });
		const lines = body.split("\n").filter((l) => /^- b\d on/.test(l));
		expect(lines).toHaveLength(3);
		for (const l of lines) expect(l).toContain("no experiment: moved after the change, cause not established");
		expect(lines[0]).not.toContain("noise");
		expect(lines[1]).toContain("changes smaller than ±5 are not distinguishable from noise");
		expect(lines[2]).toContain("no noise band set: any change may be noise");
	});

	it("lists guard misses and open guard-breach decisions", async () => {
		const { paths } = await makeFactory({
			markers: [
				{ id: "speed", kind: "engineering", direction: "up", measure: "echo 1", guards: ["quality"] },
				{ id: "quality", kind: "engineering", direction: "up", measure: "echo 1" },
			],
		});
		appendLedger(paths, {
			type: "hypothesis",
			at: "2026-03-06T00:00:00.000Z",
			beat: "g1",
			marker: "quality",
			outcome: "miss",
			before: 5,
			after: 3,
		});
		appendLedger(paths, {
			type: "hypothesis",
			at: "2026-03-06T00:00:00.000Z",
			beat: "g2",
			marker: "speed",
			outcome: "miss",
			before: 5,
			after: 3,
		});
		const d = createDecision(
			paths,
			draftDecision({ class: "guard-breach", question: "Guard quality worsened" }),
			CLOCK,
		);
		const { body } = buildReport(paths, { since: SINCE, clock: CLOCK });
		const section = body.slice(body.indexOf("## 9. Guard breaches"), body.indexOf("## 10. Spend"));
		expect(section).toContain("g1 on guard quality: miss (5 -> 3)");
		expect(section).not.toContain("g2");
		expect(section).toContain(`open decision ${d.id}: Guard quality worsened`);
	});

	it("reports the whole-library measurement and warns after three flat ones", async () => {
		const { paths } = await makeFactory({});
		const row = (at: string, w: number, wo: number) =>
			appendLedger(paths, {
				type: "library",
				at,
				entry: "*library*",
				event: "replay",
				detail: `with=${w}/4 without=${wo}/4 costWith=n/a costWithout=n/a`,
			});
		expect(buildReport(paths, { since: SINCE, clock: CLOCK }).body).toContain("not measured yet");
		row("2026-03-02T00:00:00.000Z", 3, 1);
		row("2026-03-04T00:00:00.000Z", 2, 2);
		let body = buildReport(paths, { since: SINCE, clock: CLOCK }).body;
		expect(body).toContain("2 passes with the library, 2 without (2 measurement(s))");
		expect(body).not.toContain("is not improving");
		row("2026-03-06T00:00:00.000Z", 2, 3);
		body = buildReport(paths, { since: SINCE, clock: CLOCK }).body;
		expect(body).toContain("The library is not improving held-out results.");
	});

	it("renders replay and confirmation numbers per entry and lists entries over budget", async () => {
		const { paths } = await makeFactory({ config: { alwaysLoadedBudgetBytes: 90 } });
		const stats = { loads: 0, passes: 0, failures: 0 };
		const result = (w: number, wo: number, adopted: boolean) => ({
			at: "2026-03-06T00:00:00.000Z",
			beats: ["x"],
			withEntry: { passes: w, runs: 3, costUsd: 0.3, attempts: 3 },
			without: { passes: wo, runs: 3, costUsd: 0.2, attempts: 3 },
			adopted,
		});
		const entry = (id: string, extra: object = {}) => ({
			id,
			rung: "lesson" as const,
			trigger: [],
			advice: `${id} ${"x".repeat(60)}`,
			evidence: [],
			confidence: "medium" as const,
			createdAt: "2026-03-01T00:00:00.000Z",
			stats,
			...extra,
		});
		saveEntryFor(paths, entry("alpha", { replay: result(3, 1, true), confirmation: result(2, 2, false) }));
		saveEntryFor(paths, entry("beta"));
		const { body } = buildReport(paths, { since: SINCE, clock: CLOCK });
		expect(body).toContain("- alpha: replay: with entry 3/3 passes, $0.3000; without 1/3 passes, $0.2000; adopted");
		expect(body).toContain(
			"- alpha: held-out confirmation: with entry 2/3 passes, $0.3000; without 2/3 passes, $0.2000; not adopted",
		);
		expect(body).toMatch(/Over the always-loaded budget of 90 bytes: (alpha|beta)/);
	});
});
