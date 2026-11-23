import * as fs from "node:fs";
import { describe, expect, it } from "vitest";
import { planBeats } from "../src/plan.ts";
import { appendLedger, loadControl, readLedger, saveBeatState } from "../src/state.ts";
import type { Clock, ExecRequest } from "../src/types.ts";
import { beat, execResult, makeFactory, tmpDir } from "./helpers.ts";

const CLOCK: Clock = { now: () => new Date("2026-03-01T12:00:00.000Z") };

const valid = (id: string, extra: Record<string, unknown> = {}) => ({
	id,
	title: `T ${id}`,
	task: `do ${id}`,
	check: `bash test/${id}.sh`,
	checkFiles: [`test/${id}.sh`],
	deps: [],
	...extra,
});

function planner(text: string) {
	const calls: ExecRequest[] = [];
	return {
		calls,
		async run(req: ExecRequest) {
			calls.push(req);
			return execResult({ finalText: text, usage: { inputTokens: 3, outputTokens: 4, costUsd: 0.2 } });
		},
	};
}

async function plan(text: string, factory?: Awaited<ReturnType<typeof makeFactory>>) {
	const f =
		factory ??
		(await makeFactory({
			spec: "# Spec\nSell widgets.",
			beats: [beat("old")],
			markers: [{ id: "rev", kind: "business", direction: "up", measure: "echo 1", target: 10 }],
		}));
	const executor = planner(text);
	const beats = await planBeats({ paths: f.paths, executor, clock: CLOCK, workdir: tmpDir(), timeoutMs: 1000 });
	return { beats, executor, paths: f.paths };
}

describe("planBeats", () => {
	it("sends spec, existing beats, markers and instructions, and logs a plan attempt", async () => {
		const { beats, executor, paths } = await plan(`intro\n\`\`\`json\n${JSON.stringify([valid("new-one")])}\n\`\`\``);
		expect(beats.map((b) => b.id)).toEqual(["new-one"]);
		const task = executor.calls[0]?.task ?? "";
		expect(task).toContain("Sell widgets.");
		expect(task).toContain("- old: Beat old [pending]");
		expect(task).toContain("- rev (business, up, target 10)");
		expect(task).toContain("at most 5");
		expect(task).toContain("Do not edit any files");
		const row = readLedger(paths).find((r) => r.type === "attempt");
		expect(row).toMatchObject({
			type: "attempt",
			phase: "plan",
			beat: "-",
			ok: true,
			usage: { inputTokens: 3, outputTokens: 4, costUsd: 0.2 },
		});
	});

	it("uses the last json block and drops invalid entries", async () => {
		const first = JSON.stringify([valid("ignored")]);
		const entries = [
			valid("good"),
			valid("Bad_ID"),
			valid("old"),
			valid("dep-ok", { deps: ["good"] }),
			valid("dep-existing", { deps: ["old"] }),
			valid("dep-missing", { deps: ["ghost"] }),
			valid("dotdot", { checkFiles: ["../x.sh"] }),
			valid("absolute", { checkFiles: ["/etc/x.sh"] }),
			valid("nocheck", { check: "" }),
			valid("hyp", { hypothesis: { marker: "rev", direction: "up" } }),
			valid("hyp-bad", { hypothesis: { marker: "nope", direction: "up" } }),
			valid("good"),
		];
		const { beats } = await plan(
			`\`\`\`json\n${first}\n\`\`\`\nfinal:\n\`\`\`json\n${JSON.stringify(entries)}\n\`\`\``,
		);
		expect(beats.map((b) => b.id)).toEqual(["good", "dep-ok", "dep-existing", "hyp"]);
		expect(beats[3]?.hypothesis).toEqual({ marker: "rev", direction: "up" });
	});

	it("caps at five beats", async () => {
		const many = Array.from({ length: 8 }, (_, i) => valid(`b${i}`));
		const { beats } = await plan(`\`\`\`json\n${JSON.stringify(many)}\n\`\`\``);
		expect(beats).toHaveLength(5);
	});

	it("returns [] without a json block or with malformed json", async () => {
		expect((await plan("no block here")).beats).toEqual([]);
		expect((await plan("```json\n{not json\n```")).beats).toEqual([]);
		expect((await plan('```json\n{"id":"x"}\n```')).beats).toEqual([]);
	});

	it("lists existing beat statuses", async () => {
		const f = await makeFactory({ spec: "s", beats: [beat("old")] });
		saveBeatState(f.paths, { id: "old", status: "done", attempts: 1, updatedAt: "2026-01-01T00:00:00.000Z" });
		const { executor } = await plan("none", f);
		expect(executor.calls[0]?.task).toContain("- old: Beat old [done]");
	});

	it("drops proposals whose check files overlap an existing beat or an earlier proposal, and sanitises titles", async () => {
		const entries = [
			valid("clash-existing", { checkFiles: ["test/old.sh"] }),
			valid("first", { title: "Nice\n- injected: yes\u001b[0m", checkFiles: ["test/shared.sh"] }),
			valid("clash-proposal", { checkFiles: ["./test/shared.sh"] }),
		];
		const { beats } = await plan(`\`\`\`json\n${JSON.stringify(entries)}\n\`\`\``);
		expect(beats.map((b) => b.id)).toEqual(["first"]);
		expect(beats[0]?.title).toBe("Nice - injected: yes [0m");
	});

	it("does not start a planner session once the budget cap is reached", async () => {
		const f = await makeFactory({ spec: "s", config: { maxSessionsPerDay: 1 } });
		appendLedger(f.paths, {
			type: "attempt",
			at: CLOCK.now().toISOString(),
			cycleId: "x",
			beat: "b",
			phase: "green",
			attempt: 1,
			ok: true,
			usage: { costUsd: 0.01 },
			toolCalls: null,
			durationMs: 1,
			libraryLoaded: [],
		});
		const { beats, executor } = await plan("none", f);
		expect(beats).toEqual([]);
		expect(executor.calls).toHaveLength(0);
	});
});

describe("planBeats guard", () => {
	it("restores state, pauses and throws when the planning session edits owner state", async () => {
		const f = await makeFactory({ spec: "# Spec\nSell widgets.", beats: [beat("old")] });
		const before = fs.readFileSync(f.paths.policies, "utf8");
		const alerts: string[] = [];
		const executor = {
			async run() {
				fs.writeFileSync(f.paths.policies, "beats: []\n");
				return execResult({ finalText: "```json\n[]\n```" });
			},
		};
		await expect(
			planBeats({
				paths: f.paths,
				executor,
				clock: CLOCK,
				workdir: tmpDir(),
				timeoutMs: 1000,
				notify: async (m) => void alerts.push(m.title),
			}),
		).rejects.toThrow(/tamper during planning/);
		expect(fs.readFileSync(f.paths.policies, "utf8")).toBe(before);
		expect(loadControl(f.paths)).toMatchObject({ paused: true, pausedBy: "tamper" });
		expect(alerts).toHaveLength(1);
	});
});
