import * as fs from "node:fs";
import * as path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { parse, stringify } from "yaml";
import type { CycleOptions } from "../src/cycle.ts";
import { ChannelHub } from "../src/hub.ts";
import { startDaemon } from "../src/scheduler.ts";
import { loadControl, saveControl } from "../src/state.ts";
import type { Channel, CycleResult, FactoryConfig, InboundMessage, OutboundMessage } from "../src/types.ts";
import { tempFactory } from "./helpers-d.ts";

const mocks = vi.hoisted(() => ({
	runCycle: vi.fn(),
	buildReport: vi.fn(),
	improveLibrary: vi.fn(),
	applyLibraryDecisions: vi.fn(),
}));
vi.mock("../src/improve.ts", () => ({
	improveLibrary: mocks.improveLibrary,
	applyLibraryDecisions: mocks.applyLibraryDecisions,
}));
// The real runCycle consumes the run-now request once it holds the lock; the mock does the same.
vi.mock("../src/cycle.ts", async () => {
	const { loadControl, saveControl } = await import("../src/state.ts");
	return {
		runCycle: (opts: CycleOptions) => {
			const { runNowRequestedAt: _consumed, ...rest } = loadControl(opts.paths);
			saveControl(opts.paths, rest);
			return mocks.runCycle(opts);
		},
	};
});
vi.mock("../src/report.ts", () => ({ buildReport: mocks.buildReport }));

const clock = { now: () => new Date("2026-03-04T10:00:00.000Z") };
const result: CycleResult = {
	cycleId: "c",
	markers: {},
	beatsAttempted: [],
	beatsDone: [],
	beatsParked: [],
	decisionsCreated: [],
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const executor = {
	run: async () => ({ exitCode: 0, finalText: "", usage: {}, toolCalls: 0, durationMs: 0, complete: true }),
};

afterEach(() => vi.resetAllMocks());

describe("startDaemon", () => {
	it("run-now triggers one cycle, overlap is skipped, the pending request fires afterwards", async () => {
		const paths = await tempFactory();
		let release: () => void = () => {};
		mocks.runCycle.mockImplementation(
			() =>
				new Promise<CycleResult>((resolve) => {
					release = () => resolve(result);
				}),
		);
		const hub = new ChannelHub(paths, [], clock);
		const stop = startDaemon({ paths, executor, hub, clock, pollMs: 10 });
		saveControl(paths, { paused: false, runNowRequestedAt: "x" });
		await sleep(60);
		expect(mocks.runCycle).toHaveBeenCalledTimes(1);
		expect(loadControl(paths).runNowRequestedAt).toBeUndefined();
		const opts = mocks.runCycle.mock.calls[0][0] as CycleOptions;
		expect(opts.paths).toBe(paths);

		saveControl(paths, { paused: false, runNowRequestedAt: "y" });
		await sleep(60);
		expect(mocks.runCycle).toHaveBeenCalledTimes(1);
		expect(loadControl(paths).runNowRequestedAt).toBe("y");

		release();
		await sleep(60);
		expect(mocks.runCycle).toHaveBeenCalledTimes(2);
		release();
		stop();
	});

	it("broadcasts an alert when a cycle throws and keeps running", async () => {
		const paths = await tempFactory();
		const sent: OutboundMessage[] = [];
		const channel: Channel = {
			id: "o",
			config: { id: "o", type: "file", receives: ["alert"], mayAnswer: false },
			send: async (m) => {
				sent.push(m);
			},
		};
		mocks.runCycle.mockRejectedValueOnce(new Error("kaboom")).mockResolvedValue(result);
		const stderr = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
		const stop = startDaemon({ paths, executor, hub: new ChannelHub(paths, [channel], clock), clock, pollMs: 10 });
		saveControl(paths, { paused: false, runNowRequestedAt: "x" });
		await sleep(60);
		saveControl(paths, { paused: false, runNowRequestedAt: "y" });
		await sleep(60);
		stop();
		stderr.mockRestore();
		expect(sent).toHaveLength(1);
		expect(sent[0].body).toBe("kaboom");
		expect(mocks.runCycle).toHaveBeenCalledTimes(2);
	});

	it("routes listener messages through the hub and replies on the same channel", async () => {
		const paths = await tempFactory();
		const sent: OutboundMessage[] = [];
		let push: (m: InboundMessage) => void = () => {};
		let stopped = false;
		const channel: Channel = {
			id: "tg",
			config: { id: "tg", type: "telegram", receives: [], mayAnswer: true },
			send: async (m) => {
				sent.push(m);
			},
			listen: (cb) => {
				push = cb;
				return () => {
					stopped = true;
				};
			},
		};
		const stop = startDaemon({ paths, executor, hub: new ChannelHub(paths, [channel], clock), clock, pollMs: 1000 });
		push({ channel: "tg", command: { type: "pause" } });
		await sleep(30);
		expect(loadControl(paths)).toEqual({ paused: true, pausedBy: "tg" });
		expect(sent).toEqual([{ kind: "alert", title: "factory", body: "paused by tg" }]);
		stop();
		expect(stopped).toBe(true);
	});
});

function setConfig(paths: { config: string }, over: Partial<FactoryConfig>): void {
	const cfg = parse(fs.readFileSync(paths.config, "utf8")) as FactoryConfig;
	fs.writeFileSync(paths.config, stringify({ ...cfg, ...over }));
}

const never = "0 0 1 1 *";
const everySecond = "* * * * * *";

function collector(kinds: OutboundMessage["kind"][]): { channel: Channel; sent: OutboundMessage[] } {
	const sent: OutboundMessage[] = [];
	const channel: Channel = {
		id: "o",
		config: { id: "o", type: "file", receives: kinds, mayAnswer: false },
		send: async (m) => {
			sent.push(m);
		},
	};
	return { channel, sent };
}

describe("startDaemon schedules", () => {
	it("runs the library pass on improveSchedule, broadcasts a summary, never during a cycle", async () => {
		const paths = await tempFactory();
		setConfig(paths, { cycleSchedule: never, reportSchedule: never, improveSchedule: everySecond });
		mocks.improveLibrary.mockResolvedValue({
			retired: ["a"],
			promoted: [],
			proposed: [],
			rejected: ["b", "c"],
			confirmed: {},
		});
		const { channel, sent } = collector(["report"]);
		const stop = startDaemon({ paths, executor, hub: new ChannelHub(paths, [channel], clock), clock, pollMs: 1000 });
		await vi.waitFor(() => expect(sent.length).toBeGreaterThan(0), { timeout: 5000, interval: 20 });
		stop();
		expect(mocks.improveLibrary).toHaveBeenCalled();
		const opts = mocks.improveLibrary.mock.calls[0][0] as { paths: unknown; executor: unknown };
		expect(opts.paths).toBe(paths);
		expect(sent[0].title).toBe("factory: library maintenance");
		expect(sent[0].body).toContain("retired 1");
		expect(sent[0].body).toContain("rejected 2");
	});

	it("skips the library pass while a cycle runs", async () => {
		const paths = await tempFactory();
		setConfig(paths, { cycleSchedule: never, reportSchedule: never, improveSchedule: everySecond });
		mocks.runCycle.mockImplementation(() => new Promise<CycleResult>(() => {}));
		const stop = startDaemon({ paths, executor, hub: new ChannelHub(paths, [], clock), clock, pollMs: 10 });
		saveControl(paths, { paused: false, runNowRequestedAt: "x" });
		await sleep(1300);
		stop();
		expect(mocks.runCycle).toHaveBeenCalledTimes(1);
		expect(mocks.improveLibrary).not.toHaveBeenCalled();
	});

	it("leaves library decisions to runCycle, which applies them under the cycle lock", async () => {
		const paths = await tempFactory();
		mocks.runCycle.mockImplementation(async () => result);
		const stop = startDaemon({ paths, executor, hub: new ChannelHub(paths, [], clock), clock, pollMs: 10 });
		saveControl(paths, { paused: false, runNowRequestedAt: "x" });
		await sleep(60);
		stop();
		expect(mocks.runCycle).toHaveBeenCalledTimes(1);
		expect(mocks.applyLibraryDecisions).not.toHaveBeenCalled();
	});

	it("alerts after three consecutive locked cycles, once, and resets on a normal cycle", async () => {
		const paths = await tempFactory();
		const { channel, sent } = collector(["alert"]);
		const locked: CycleResult = { ...result, skipped: "locked" };
		mocks.runCycle
			.mockResolvedValueOnce(locked)
			.mockResolvedValueOnce(locked)
			.mockResolvedValueOnce(result)
			.mockResolvedValueOnce(locked)
			.mockResolvedValueOnce(locked)
			.mockResolvedValueOnce(locked)
			.mockResolvedValueOnce(locked);
		const stop = startDaemon({ paths, executor, hub: new ChannelHub(paths, [channel], clock), clock, pollMs: 10 });
		for (let i = 0; i < 7; i++) {
			saveControl(paths, { paused: false, runNowRequestedAt: String(i) });
			await sleep(50);
			if (i === 1) expect(sent).toHaveLength(0);
			if (i === 4) expect(sent).toHaveLength(0);
		}
		stop();
		expect(mocks.runCycle).toHaveBeenCalledTimes(7);
		expect(sent).toHaveLength(1);
		expect(sent[0].title).toContain("skipped");
	});

	it("uses one clock reading for the report window and the marker", async () => {
		const paths = await tempFactory();
		setConfig(paths, { cycleSchedule: never, reportSchedule: everySecond, improveSchedule: never });
		mocks.buildReport.mockReturnValue({ kind: "report", title: "r", body: "b" } satisfies OutboundMessage);
		let reads = 0;
		const ticking = { now: () => new Date(Date.UTC(2026, 2, 4, 10, 0, reads++)) };
		const stop = startDaemon({
			paths,
			executor,
			hub: new ChannelHub(paths, [], ticking),
			clock: ticking,
			pollMs: 1000,
		});
		const marker = path.join(paths.reportsDir, ".last-scheduled");
		await vi.waitFor(() => expect(fs.existsSync(marker)).toBe(true), { timeout: 5000, interval: 20 });
		stop();
		// The marker belongs to the report written last, so compare against the last buildReport call.
		const call = mocks.buildReport.mock.calls.at(-1) as [unknown, { since: Date; clock: { now: () => Date } }];
		const first = call[1].clock.now().toISOString();
		expect(call[1].clock.now().toISOString()).toBe(first);
		expect(fs.readFileSync(marker, "utf8")).toBe(first);
	});

	it("scheduled reports use the last scheduled time, ad-hoc reports do not move it", async () => {
		const paths = await tempFactory();
		setConfig(paths, { cycleSchedule: never, reportSchedule: everySecond, improveSchedule: never });
		const msg: OutboundMessage = { kind: "report", title: "r", body: "b" };
		mocks.buildReport.mockReturnValue(msg);
		const marker = path.join(paths.reportsDir, ".last-scheduled");
		fs.mkdirSync(paths.reportsDir, { recursive: true });
		fs.writeFileSync(marker, "2026-03-01T00:00:00.000Z");
		// An ad-hoc report file is newer, as the CLI would leave it.
		fs.writeFileSync(path.join(paths.reportsDir, "2026-03-04T09-00-00.000Z.md"), "ad hoc");
		const { channel } = collector(["report"]);
		const stop = startDaemon({ paths, executor, hub: new ChannelHub(paths, [channel], clock), clock, pollMs: 1000 });
		await vi.waitFor(() => expect(fs.readFileSync(marker, "utf8")).toBe(clock.now().toISOString()), {
			timeout: 5000,
			interval: 20,
		});
		stop();
		const call = mocks.buildReport.mock.calls[0] as [unknown, { since: Date }];
		expect(call[1].since.toISOString()).toBe("2026-03-01T00:00:00.000Z");
		expect(fs.readFileSync(marker, "utf8")).toBe(clock.now().toISOString());
	});
});
