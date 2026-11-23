import { describe, expect, it, vi } from "vitest";
import { ChannelHub } from "../src/hub.ts";
import { appendLedger, createDecision, loadControl, loadDecisions } from "../src/state.ts";
import type { Channel, ChannelConfig, Clock, InboundMessage, OutboundMessage } from "../src/types.ts";
import { tempFactory } from "./helpers-d.ts";

const clock: Clock = { now: () => new Date("2026-03-04T10:00:00.000Z") };

function fake(id: string, over: Partial<ChannelConfig> = {}, fail = false): Channel & { sent: OutboundMessage[] } {
	const sent: OutboundMessage[] = [];
	return {
		id,
		sent,
		config: { id, type: "file", receives: ["report", "alert"], mayAnswer: false, ...over },
		async send(msg) {
			if (fail) throw new Error(`boom ${id}`);
			sent.push(msg);
		},
	};
}

const draft = {
	class: "beat-stuck",
	question: "Retry?",
	context: "",
	options: [
		{ id: "retry", label: "Retry" },
		{ id: "skip", label: "Skip" },
	],
	recommendation: "retry",
	parks: [],
};

describe("broadcast", () => {
	it("targets by kind, tolerates partial failure, throws when all fail", async () => {
		const paths = await tempFactory();
		const a = fake("a");
		const b = fake("b", {}, true);
		const c = fake("c", { receives: ["decision"] });
		const stderr = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
		const hub = new ChannelHub(paths, [a, b, c], clock);
		await hub.broadcast({ kind: "report", title: "t", body: "b" });
		expect(a.sent).toHaveLength(1);
		expect(c.sent).toHaveLength(0);
		expect(stderr).toHaveBeenCalledWith(expect.stringContaining("boom b"));
		await expect(
			new ChannelHub(paths, [b], clock).broadcast({ kind: "report", title: "t", body: "b" }),
		).rejects.toThrow(/failed/);
		await expect(
			new ChannelHub(paths, [], clock).broadcast({ kind: "report", title: "t", body: "b" }),
		).resolves.toBeUndefined();
		stderr.mockRestore();
	});
});

describe("handle", () => {
	it("enforces the permission matrix", async () => {
		const paths = await tempFactory();
		const hub = new ChannelHub(paths, [fake("ro"), fake("rw", { mayAnswer: true })], clock);
		expect(await hub.handle({ channel: "ghost", command: { type: "status" } })).toBe("not allowed from ghost");
		expect(await hub.handle({ channel: "ro", command: { type: "pause" } })).toBe("not allowed from ro");
		expect(await hub.handle({ channel: "ro", command: { type: "run-now" } })).toBe("not allowed from ro");
		expect(await hub.handle({ channel: "ro", command: { type: "answer", decision: "d1", option: "x" } })).toBe(
			"not allowed from ro",
		);
		expect(loadControl(paths).paused).toBe(false);
		expect(await hub.handle({ channel: "ro", command: { type: "status" } })).toContain("running");
		expect(await hub.handle({ channel: "ro", command: { type: "decisions" } })).toBe("no open decisions");
		expect(await hub.handle({ channel: "rw", command: { type: "pause" } })).toContain("paused");
		expect(await hub.handle({ channel: "cli", command: { type: "resume" } })).toBe("resumed");
		expect(await hub.handle({ channel: "mcp", command: { type: "pause" } })).toContain("paused");
		expect(loadControl(paths)).toEqual({ paused: true, pausedBy: "mcp" });
	});

	it("answers and reverses decisions", async () => {
		const paths = await tempFactory();
		const d = createDecision(paths, draft, clock);
		const hub = new ChannelHub(paths, [], clock);
		expect(await hub.handle({ channel: "cli", command: { type: "decisions" } })).toBe(
			`${d.id} [beat-stuck] Retry? — options: retry, skip (recommend: retry)`,
		);
		expect(await hub.handle({ channel: "cli", command: { type: "answer", decision: d.id, option: "nope" } })).toMatch(
			/not an option/,
		);
		expect(
			await hub.handle({ channel: "cli", command: { type: "answer", decision: d.id, option: "retry", note: "ok" } }),
		).toBe(`${d.id}: retry recorded`);
		expect(loadDecisions(paths)[0].answer).toEqual({
			option: "retry",
			channel: "cli",
			at: clock.now().toISOString(),
			note: "ok",
		});
		expect(
			await hub.handle({ channel: "cli", command: { type: "answer", decision: d.id, option: "retry" } }),
		).toMatch(/already answered/);
		expect(await hub.handle({ channel: "cli", command: { type: "reverse", decision: d.id } })).toBe(
			`${d.id}: reversed`,
		);
		expect(loadDecisions(paths)[0].reversedAt).toBeDefined();
	});

	it("run-now sets the request and status summarises ledger and spend", async () => {
		const paths = await tempFactory();
		const hub = new ChannelHub(paths, [], clock);
		await hub.handle({ channel: "cli", command: { type: "run-now" } });
		expect(loadControl(paths).runNowRequestedAt).toBe(clock.now().toISOString());
		const attempt = (at: string, costUsd: number | null) =>
			appendLedger(paths, {
				type: "attempt",
				at,
				cycleId: "c1",
				beat: "b",
				phase: "green",
				attempt: 1,
				ok: true,
				usage: { costUsd },
				durationMs: 1,
				libraryLoaded: [],
			});
		attempt("2026-03-04T01:00:00.000Z", 0.5);
		attempt("2026-03-04T02:00:00.000Z", null);
		attempt("2026-03-03T23:00:00.000Z", 9);
		appendLedger(paths, { type: "cycle-end", at: "2026-03-04T03:00:00.000Z", cycleId: "c1", summary: "1 done" });
		createDecision(paths, draft, clock);
		const status = await hub.handle({ channel: "cli", command: { type: "status" } });
		expect(status).toContain("last cycle: 1 done (2026-03-04T03:00:00.000Z)");
		expect(status).toContain("open decisions: 1");
		expect(status).toContain("$0.50 reported, $1.50 charged (1 unknown-cost), 2 sessions");
	});

	it("rejects a button answer whose stamp does not match the decision's createdAt", async () => {
		const paths = await tempFactory();
		const hub = new ChannelHub(paths, [fake("rw", { mayAnswer: true })], clock);
		const d = createDecision(paths, draft, clock);
		const stamp = Math.floor(Date.parse(d.createdAt) / 1000);
		const answer = (createdAt: number) =>
			({ channel: "rw", command: { type: "answer", decision: d.id, option: "retry", createdAt } }) as InboundMessage;
		expect(await hub.handle(answer(stamp - 5))).toContain("out of date");
		expect(loadDecisions(paths)[0].answer).toBeUndefined();
		expect(await hub.handle(answer(stamp))).toBe(`${d.id}: retry recorded`);
	});
});
