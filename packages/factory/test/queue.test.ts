import * as fs from "node:fs";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import { ChannelHub } from "../src/hub.ts";
import {
	applyOrQueue,
	drainQueue,
	factoryHome,
	flushQueue,
	offsetFile,
	QUEUED_REPLY,
	queuedPause,
} from "../src/queue.ts";
import { acquireLock, createDecision, loadControl, loadDecisions, readLedger, saveControl } from "../src/state.ts";
import type { Clock } from "../src/types.ts";
import { tempFactory } from "./helpers-d.ts";

const clock: Clock = { now: () => new Date("2026-03-04T10:00:00.000Z") };

const draft = {
	class: "x",
	question: "q",
	context: "",
	options: [
		{ id: "a", label: "A" },
		{ id: "b", label: "B" },
	],
	parks: [],
};

function queueFiles(paths: Awaited<ReturnType<typeof tempFactory>>): string[] {
	const dir = path.join(factoryHome(paths), "queue");
	return fs.existsSync(dir) ? fs.readdirSync(dir).sort() : [];
}

describe("queue", () => {
	it("applies at once when the lock is free", async () => {
		const paths = await tempFactory();
		expect(applyOrQueue(paths, clock, "cli", { type: "pause" })).toBe("paused by cli");
		expect(loadControl(paths)).toEqual({ paused: true, pausedBy: "cli" });
		expect(queueFiles(paths)).toEqual([]);
		expect(fs.existsSync(paths.lock)).toBe(false);
	});

	it("queues, with private modes, while another live process holds the lock, and touches no state", async () => {
		const paths = await tempFactory();
		const d = createDecision(paths, draft, clock);
		const ledgerBefore = fs.readFileSync(paths.ledger, "utf8");
		fs.writeFileSync(paths.lock, String(process.ppid));
		expect(applyOrQueue(paths, clock, "telegram", { type: "answer", decision: d.id, option: "a" })).toBe(
			QUEUED_REPLY,
		);
		const [name] = queueFiles(paths);
		const file = path.join(factoryHome(paths), "queue", name as string);
		expect(name).toMatch(/^\d{15}-[0-9a-f]+\.json$/);
		expect(fs.statSync(file).mode & 0o777).toBe(0o600);
		expect(fs.statSync(path.dirname(file)).mode & 0o777).toBe(0o700);
		expect(JSON.parse(fs.readFileSync(file, "utf8"))).toMatchObject({
			origin: "telegram",
			command: { type: "answer", decision: d.id, option: "a" },
			at: clock.now().toISOString(),
		});
		expect(loadDecisions(paths)[0]?.answer).toBeUndefined();
		expect(fs.readFileSync(paths.ledger, "utf8")).toBe(ledgerBefore);
	});

	it("drains in order under the held lock, deleting each file and leaving the decision ledger rows", async () => {
		const paths = await tempFactory();
		const d = createDecision(paths, draft, clock);
		fs.writeFileSync(paths.lock, String(process.ppid));
		applyOrQueue(paths, clock, "tg", { type: "answer", decision: d.id, option: "a" });
		applyOrQueue(paths, clock, "tg", { type: "answer", decision: d.id, option: "b" }); // already answered: rejected
		applyOrQueue(paths, clock, "tg", { type: "pause" });
		applyOrQueue(paths, clock, "tg", { type: "run-now" });
		fs.rmSync(paths.lock);
		const release = acquireLock(paths);
		const replies = drainQueue(paths, clock);
		release?.();
		expect(replies).toEqual([
			`${d.id}: a recorded`,
			`decision ${d.id} is already answered`,
			"paused by tg",
			"cycle requested",
		]);
		expect(queueFiles(paths)).toEqual([]);
		expect(loadDecisions(paths)[0]?.answer).toMatchObject({ option: "a", channel: "tg" });
		expect(
			readLedger(paths)
				.filter((r) => r.type === "decision")
				.map((r) => (r as { event: string }).event),
		).toEqual(["created", "answered"]);
		expect(loadControl(paths)).toMatchObject({ paused: true, pausedBy: "tg" });
		expect(loadControl(paths).runNowRequestedAt).toBe(clock.now().toISOString());
	});

	it("queuedPause peeks without applying; the last pause or resume wins", async () => {
		const paths = await tempFactory();
		fs.writeFileSync(paths.lock, String(process.ppid));
		expect(queuedPause(paths)).toBe(false);
		applyOrQueue(paths, clock, "cli", { type: "pause" });
		expect(queuedPause(paths)).toBe(true);
		expect(queueFiles(paths)).toHaveLength(1);
		applyOrQueue(paths, clock, "cli", { type: "resume" });
		expect(queuedPause(paths)).toBe(false);
		applyOrQueue(paths, clock, "cli", { type: "pause" });
		expect(queuedPause(paths)).toBe(true);
		expect(loadControl(paths).paused).toBe(false);
	});

	it("sets aside a malformed queue file instead of applying or looping on it", async () => {
		const paths = await tempFactory();
		const dir = path.join(factoryHome(paths), "queue");
		fs.mkdirSync(dir, { recursive: true });
		fs.writeFileSync(
			path.join(dir, "000000000000001-aa.json"),
			'{"origin":"x","command":{"type":"status"},"at":"t"}',
		);
		fs.writeFileSync(path.join(dir, "000000000000002-bb.json"), "not json");
		const release = acquireLock(paths);
		expect(drainQueue(paths, clock)).toEqual([]);
		release?.();
		expect(queueFiles(paths).filter((n) => n.endsWith(".json"))).toEqual([]);
	});

	it("flushQueue applies what was queued after the holder's last drain, and does nothing while locked", async () => {
		const paths = await tempFactory();
		fs.writeFileSync(paths.lock, String(process.ppid));
		applyOrQueue(paths, clock, "cli", { type: "pause" });
		flushQueue(paths, clock);
		expect(loadControl(paths).paused).toBe(false);
		fs.rmSync(paths.lock);
		flushQueue(paths, clock);
		expect(loadControl(paths).paused).toBe(true);
		expect(fs.existsSync(paths.lock)).toBe(false);
	});

	it("a command queued just as the lock holder releases is applied, not stranded", async () => {
		const paths = await tempFactory();
		const release = acquireLock(paths);
		expect(release).not.toBeNull();
		// The holder releases after the failed acquire and before the queue file is written: the clock is read in between.
		const racing: Clock = {
			now: () => {
				release?.();
				return clock.now();
			},
		};
		expect(applyOrQueue(paths, racing, "tg", { type: "pause" })).toBe(QUEUED_REPLY);
		expect(queueFiles(paths)).toEqual([]);
		expect(loadControl(paths)).toMatchObject({ paused: true, pausedBy: "tg" });
	});

	it("renames a command to .applying while it is applied and deletes it after", async () => {
		const paths = await tempFactory();
		fs.writeFileSync(paths.lock, String(process.ppid));
		applyOrQueue(paths, clock, "tg", { type: "pause" });
		fs.rmSync(paths.lock);
		const during: string[][] = [];
		const watching: Clock = {
			now: () => {
				during.push(queueFiles(paths));
				return clock.now();
			},
		};
		drainQueue(paths, watching);
		expect(during[0]?.[0]).toMatch(/\.json\.applying$/);
		expect(queueFiles(paths)).toEqual([]);
	});

	it("moves a leftover .applying file to .failed and reports it instead of applying it again", async () => {
		const paths = await tempFactory();
		const dir = path.join(factoryHome(paths), "queue");
		fs.mkdirSync(dir, { recursive: true });
		const entry = { origin: "tg", command: { type: "pause" }, at: clock.now().toISOString() };
		fs.writeFileSync(path.join(dir, "000000000000001-aa.json.applying"), JSON.stringify(entry));
		const replies = drainQueue(paths, clock);
		expect(replies.join("\n")).toMatch(/interrupted mid-apply/);
		expect(queueFiles(paths)).toEqual(["000000000000001-aa.json.failed"]);
		expect(loadControl(paths).paused).toBe(false);
		expect(readLedger(paths).some((r) => r.type === "command" && r.command === "queue-interrupted")).toBe(true);
	});

	it("skips a queued resume that predates the tamper pause, and applies a later one", async () => {
		const paths = await tempFactory();
		createDecision(paths, { ...draft, class: "tamper" }, clock);
		saveControl(paths, { paused: true, pausedBy: "tamper" });
		const dir = path.join(factoryHome(paths), "queue");
		fs.mkdirSync(dir, { recursive: true });
		const queue = (name: string, at: string, type = "resume") =>
			fs.writeFileSync(path.join(dir, name), JSON.stringify({ origin: "tg", command: { type }, at }));
		queue("000000000000000-00.json", "2026-03-04T09:30:00.000Z", "pause");
		queue("000000000000001-aa.json", "2026-03-04T09:00:00.000Z");
		// The stale resume does not cancel the queued pause.
		expect(queuedPause(paths)).toBe(true);
		const replies = drainQueue(paths, clock);
		expect(replies.join("\n")).toMatch(/skipped: it was queued at 2026-03-04T09:00:00.000Z, before the tamper pause/);
		expect(loadControl(paths)).toMatchObject({ paused: true, pausedBy: "tamper" });
		queue("000000000000002-bb.json", "2026-03-04T11:00:00.000Z");
		drainQueue(paths, clock);
		expect(loadControl(paths).paused).toBe(false);
	});

	it("answering a tamper decision with resume resumes the factory", async () => {
		const paths = await tempFactory();
		fs.writeFileSync(paths.control, JSON.stringify({ paused: true, pausedBy: "tamper" }));
		const d = createDecision(
			paths,
			{
				...draft,
				class: "tamper",
				options: [
					{ id: "resume", label: "r" },
					{ id: "keep-paused", label: "k" },
				],
			},
			clock,
		);
		applyOrQueue(paths, clock, "cli", { type: "answer", decision: d.id, option: "keep-paused" });
		expect(loadControl(paths).paused).toBe(true);
		const d2 = createDecision(
			paths,
			{
				...draft,
				class: "tamper",
				options: [
					{ id: "resume", label: "r" },
					{ id: "keep-paused", label: "k" },
				],
			},
			clock,
		);
		applyOrQueue(paths, clock, "cli", { type: "answer", decision: d2.id, option: "resume" });
		expect(loadControl(paths)).toEqual({ paused: false });
	});

	it("keeps the telegram offset out of the state dir", async () => {
		const paths = await tempFactory();
		const file = offsetFile(paths, "tg main");
		expect(path.dirname(file)).toBe(factoryHome(paths));
		expect(path.basename(file)).toBe("telegram-tg_main.offset");
		expect(file.startsWith(path.dirname(paths.config))).toBe(false);
	});

	it("the hub queues mutating commands while the lock is held and still enforces permissions", async () => {
		const paths = await tempFactory();
		const hub = new ChannelHub(paths, [], clock);
		fs.writeFileSync(paths.lock, String(process.ppid));
		expect(await hub.handle({ channel: "mcp", command: { type: "pause" } })).toBe(QUEUED_REPLY);
		expect(await hub.handle({ channel: "ghost", command: { type: "pause" } })).toBe("not allowed from ghost");
		expect(queueFiles(paths)).toHaveLength(1);
		expect(await hub.handle({ channel: "cli", command: { type: "decisions" } })).toBe("no open decisions");
	});
});
