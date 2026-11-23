import { execFileSync } from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { CommandChannel } from "../src/channels/command.ts";
import { FileChannel } from "../src/channels/file.ts";
import { createChannels, parseCommand } from "../src/channels/index.ts";
import { SlackChannel } from "../src/channels/slack.ts";
import { TelegramChannel } from "../src/channels/telegram.ts";
import type { ChannelConfig, Decision, InboundMessage } from "../src/types.ts";
import { tempDir } from "./helpers-d.ts";

const decision: Decision = {
	id: "d3",
	class: "beat-stuck",
	question: "q?",
	context: "",
	options: [
		{ id: "retry", label: "Retry" },
		{ id: "skip", label: "Skip" },
	],
	recommendation: "retry",
	parks: [],
	createdAt: "2026-01-01T00:00:00.000Z",
};

const cfg = (over: Partial<ChannelConfig>): ChannelConfig => ({
	id: "c",
	type: "file",
	receives: ["report", "decision", "alert"],
	mayAnswer: true,
	...over,
});

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("parseCommand", () => {
	const table: Array<[string, unknown]> = [
		["/decide d3 retry", { type: "answer", decision: "d3", option: "retry" }],
		[
			"  /decide d3 retry  because it is flaky ",
			{ type: "answer", decision: "d3", option: "retry", note: "because it is flaky" },
		],
		["/decide@mybot d3 skip", { type: "answer", decision: "d3", option: "skip" }],
		["/reverse d3", { type: "reverse", decision: "d3" }],
		["/reverse d3 wrong call", { type: "reverse", decision: "d3", note: "wrong call" }],
		["/pause", { type: "pause" }],
		["/resume@bot", { type: "resume" }],
		["/run", { type: "run-now" }],
		["/status", { type: "status" }],
		["/decisions", { type: "decisions" }],
		["/decide d3", null],
		["/decide", null],
		["/reverse", null],
		["/pause now", null],
		["hello", null],
		["", null],
		["decide d3 retry", null],
	];
	for (const [text, expected] of table) {
		it(JSON.stringify(text), () => expect(parseCommand(text)).toEqual(expected));
	}
});

describe("createChannels", () => {
	it("names the missing env var and never a value", () => {
		const telegram = cfg({ type: "telegram", secretEnv: "TG_TOKEN", chatId: "1" });
		expect(() => createChannels([telegram], {})).toThrow(/TG_TOKEN/);
		const slack = cfg({ type: "slack-webhook", secretEnv: "SLACK_URL" });
		expect(() => createChannels([slack], {})).toThrow(/SLACK_URL/);
	});
	it("takes the telegram offset file from the caller", () => {
		const offsets: string[] = [];
		createChannels(
			[cfg({ id: "t", type: "telegram", secretEnv: "T", chatId: "1" })],
			{ T: "tok" },
			tempDir(),
			(id) => {
				offsets.push(id);
				return "/elsewhere/t.offset";
			},
		);
		expect(offsets).toEqual(["t"]);
	});
	it("builds each type", () => {
		const dir = tempDir();
		const channels = createChannels(
			[
				cfg({ id: "f", type: "file", path: "out" }),
				cfg({ id: "x", type: "command", argv: ["true"] }),
				cfg({ id: "t", type: "telegram", secretEnv: "T", chatId: "1" }),
				cfg({ id: "s", type: "slack-webhook", secretEnv: "S" }),
			],
			{ T: "tok", S: "https://hooks.example/x" },
			dir,
		);
		expect(channels.map((c) => c.id)).toEqual(["f", "x", "t", "s"]);
		expect(channels[0].listen).toBeDefined();
		expect(channels[1].listen).toBeUndefined();
	});
});

describe("file channel", () => {
	it("writes messages with decision options", async () => {
		const dir = tempDir();
		const ch = new FileChannel(cfg({}), dir);
		await ch.send({ kind: "decision", title: "Stuck", body: "body text", decision });
		await ch.send({ kind: "decision", title: "Stuck", body: "again", decision });
		const files = fs.readdirSync(dir).filter((f) => f.endsWith(".md"));
		expect(files).toHaveLength(2);
		expect(files[0]).toMatch(/^\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d\.\d{3}Z-decision(-2)?\.md$/);
		const text = files.map((f) => fs.readFileSync(path.join(dir, f), "utf8")).join("\n");
		expect(text).toContain("# Stuck");
		expect(text).toContain("body text");
		expect(text).toContain("- retry: Retry (recommended)");
		expect(text).toContain("/decide d3 <option>");
	});

	it("round-trips an inbox", async () => {
		const dir = tempDir();
		const ch = new FileChannel(cfg({ id: "inbox-ch" }), dir, { pollMs: 20 });
		const got: InboundMessage[] = [];
		const stop = ch.listen((m) => got.push(m));
		const inbox = path.join(dir, "inbox");
		fs.writeFileSync(path.join(inbox, "a.txt"), "/decide d3 retry\nignored second line");
		fs.writeFileSync(path.join(inbox, "b.txt"), "nonsense");
		await sleep(200);
		stop();
		expect(got).toEqual([{ channel: "inbox-ch", command: { type: "answer", decision: "d3", option: "retry" } }]);
		expect(fs.readdirSync(inbox).sort()).toEqual(["a.done", "b.rejected"]);
	});
});

describe("command channel", () => {
	it("passes JSON on stdin and throws on non-zero exit", async () => {
		const dir = tempDir();
		const script = path.join(dir, "s.mjs");
		fs.writeFileSync(
			script,
			`import fs from "node:fs";const i=fs.readFileSync(0,"utf8");fs.writeFileSync(${JSON.stringify(path.join(dir, "got.json"))},i);process.exit(JSON.parse(i).kind==="alert"?3:0);`,
		);
		const ch = new CommandChannel(cfg({ type: "command" }), ["node", script], dir);
		await ch.send({ kind: "report", title: "T", body: "B" });
		expect(JSON.parse(fs.readFileSync(path.join(dir, "got.json"), "utf8"))).toMatchObject({
			kind: "report",
			title: "T",
		});
		await expect(ch.send({ kind: "alert", title: "T", body: "B" })).rejects.toThrow(/exit 3/);
	});
});

interface Call {
	url: string;
	body: Record<string, unknown>;
}

function fakeFetch(handler: (c: Call) => unknown, calls: Call[]): typeof fetch {
	return (async (url: string | URL | Request, init?: RequestInit) => {
		const call = { url: String(url), body: JSON.parse(String(init?.body)) as Record<string, unknown> };
		calls.push(call);
		const result = handler(call);
		if (result instanceof Error) throw result;
		// Real long-polls block; an instant empty reply would spin the loop and starve timers.
		if (call.url.endsWith("/getUpdates") && Array.isArray(result) && result.length === 0)
			await new Promise((r) => setTimeout(r, 15));
		return new Response(JSON.stringify({ ok: true, result }), { status: 200 });
	}) as typeof fetch;
}

describe("telegram channel", () => {
	const TOKEN = "123:SECRET-TOKEN";
	const make = (fetchImpl: typeof fetch) =>
		new TelegramChannel(cfg({ id: "tg", type: "telegram" }), {
			token: TOKEN,
			chatId: "42",
			fetchImpl,
			pollTimeoutSec: 1,
		});

	it("chunks long text and sends plain text", async () => {
		const calls: Call[] = [];
		const ch = make(fakeFetch(() => ({}), calls));
		await ch.send({ kind: "report", title: "R", body: `${"line\n".repeat(2000)}` });
		expect(calls.length).toBeGreaterThan(2);
		for (const c of calls) {
			expect(c.url).toBe(`https://api.telegram.org/bot${TOKEN}/sendMessage`);
			expect((c.body.text as string).length).toBeLessThanOrEqual(4000);
			expect(c.body.chat_id).toBe("42");
			expect(c.body.parse_mode).toBeUndefined();
			expect(c.body.reply_markup).toBeUndefined();
		}
	});

	it("attaches a keyboard for decisions, omits it when callback data is too long", async () => {
		const calls: Call[] = [];
		const ch = make(fakeFetch(() => ({}), calls));
		await ch.send({ kind: "decision", title: "D", body: "b", decision });
		expect(calls[0].body.reply_markup).toEqual({
			inline_keyboard: [
				[{ text: "Retry", callback_data: "d:d3:retry:1767225600" }],
				[{ text: "Skip", callback_data: "d:d3:skip:1767225600" }],
			],
		});
		await ch.send({
			kind: "decision",
			title: "D",
			body: "b",
			decision: { ...decision, options: [{ id: "x".repeat(70), label: "long" }] },
		});
		expect(calls[1].body.reply_markup).toBeUndefined();
	});

	it("listens: callback answers, text commands, foreign chats dropped, offset advances", async () => {
		const calls: Call[] = [];
		let polls = 0;
		const ch = make(
			fakeFetch((c) => {
				if (c.url.endsWith("/getMe")) return { username: "bot" };
				if (!c.url.endsWith("/getUpdates")) return true;
				polls++;
				if (polls === 1) {
					return [
						{
							update_id: 10,
							callback_query: { id: "cb1", data: "d:d3:retry:1767225600", message: { chat: { id: 42 } } },
						},
						{ update_id: 11, message: { text: "/pause", chat: { id: 999 } } },
						{
							update_id: 12,
							callback_query: { id: "cb2", data: "d:d3:skip:1767225600", message: { chat: { id: 999 } } },
						},
						{ update_id: 13, message: { text: "/status@bot", chat: { id: 42 } } },
					];
				}
				return [];
			}, calls),
		);
		const got: InboundMessage[] = [];
		const stop = ch.listen((m) => got.push(m));
		await sleep(100);
		stop();
		expect(got).toEqual([
			{ channel: "tg", command: { type: "answer", decision: "d3", option: "retry", createdAt: 1767225600 } },
			{ channel: "tg", command: { type: "status" } },
		]);
		const answers = calls.filter((c) => c.url.endsWith("/answerCallbackQuery"));
		expect(answers.map((a) => a.body.callback_query_id)).toEqual(["cb1"]);
		const polled = calls.filter((c) => c.url.endsWith("/getUpdates"));
		expect(polled[0].body.offset).toBe(0);
		expect(polled[1].body.offset).toBe(14);
	});

	it("stop aborts the in-flight request", async () => {
		let aborted = false;
		const fetchImpl = ((_url: string, init?: RequestInit) =>
			new Promise((_resolve, reject) => {
				init?.signal?.addEventListener("abort", () => {
					aborted = true;
					reject(new Error("aborted"));
				});
			})) as unknown as typeof fetch;
		const stop = make(fetchImpl).listen(() => {});
		await sleep(20);
		stop();
		await sleep(20);
		expect(aborted).toBe(true);
	});

	it("errors never contain the token", async () => {
		const calls: Call[] = [];
		const ch = make(
			fakeFetch(() => new Error(`connect failed for https://api.telegram.org/bot${TOKEN}/sendMessage`), calls),
		);
		const err = await ch.send({ kind: "alert", title: "a", body: "b" }).catch((e: Error) => e);
		expect((err as Error).message).toMatch(/request failed/);
		expect((err as Error).message).not.toContain("SECRET-TOKEN");
		const http = new TelegramChannel(cfg({}), {
			token: TOKEN,
			chatId: "42",
			fetchImpl: (async () =>
				new Response(JSON.stringify({ ok: false, description: `bad ${TOKEN}` }), { status: 401 })) as typeof fetch,
		});
		const err2 = await http.send({ kind: "alert", title: "a", body: "b" }).catch((e: Error) => e);
		expect((err2 as Error).message).toContain("401");
		expect((err2 as Error).message).not.toContain("SECRET-TOKEN");
	});
});

describe("slack channel", () => {
	it("posts text and hides the URL in errors", async () => {
		const calls: Call[] = [];
		const url = "https://hooks.slack.test/services/SECRET";
		const ch = new SlackChannel(
			cfg({ type: "slack-webhook" }),
			url,
			fakeFetch(() => ({}), calls),
		);
		await ch.send({ kind: "report", title: "T", body: "B" });
		expect(calls[0].url).toBe(url);
		expect(calls[0].body).toEqual({ text: "T\n\nB" });
		const bad = new SlackChannel(cfg({}), url, (async () => new Response("no", { status: 500 })) as typeof fetch);
		const err = await bad.send({ kind: "report", title: "T", body: "B" }).catch((e: Error) => e);
		expect((err as Error).message).toContain("500");
		expect((err as Error).message).not.toContain("SECRET");
	});
});

describe("telegram channel hardening", () => {
	const makeWith = (
		over: Partial<ChannelConfig>,
		handler: (c: Call) => unknown,
		extra: { offsetFile?: string; chatId?: string } = {},
	) => {
		const calls: Call[] = [];
		const ch = new TelegramChannel(cfg({ id: "tg", type: "telegram", ...over }), {
			token: "1:T",
			chatId: extra.chatId ?? "42",
			fetchImpl: fakeFetch(handler, calls),
			pollTimeoutSec: 1,
			...(extra.offsetFile ? { offsetFile: extra.offsetFile } : {}),
		});
		return { ch, calls };
	};
	const once = (updates: unknown[], me: unknown = { username: "MyBot" }) => {
		let served = false;
		return (c: Call) => {
			if (c.url.endsWith("/getMe")) return me;
			if (!c.url.endsWith("/getUpdates")) return true;
			if (served) return [];
			served = true;
			return updates;
		};
	};
	const listen = async (ch: TelegramChannel): Promise<InboundMessage[]> => {
		const got: InboundMessage[] = [];
		const stop = ch.listen((m) => got.push(m));
		await sleep(120);
		stop();
		return got;
	};
	const text = (id: number, t: string, extra: object = {}) => ({
		update_id: id,
		message: { text: t, chat: { id: 42 }, from: { id: 7 }, ...extra },
	});

	it("accepts only allowed user ids for commands and buttons", async () => {
		const { ch } = makeWith(
			{ allowedUserIds: ["7"] },
			once([
				text(1, "/pause"),
				{ update_id: 2, message: { text: "/resume", chat: { id: 42 }, from: { id: 8 } } },
				{ update_id: 3, message: { text: "/status", chat: { id: 42 } } },
				{
					update_id: 4,
					callback_query: { id: "a", data: "d:d1:x:5", from: { id: 8 }, message: { chat: { id: 42 } } },
				},
				{
					update_id: 5,
					callback_query: { id: "b", data: "d:d1:y:5", from: { id: 7 }, message: { chat: { id: 42 } } },
				},
			]),
		);
		const got = await listen(ch);
		expect(got.map((m) => m.command)).toEqual([
			{ type: "pause" },
			{ type: "answer", decision: "d1", option: "y", createdAt: 5 },
		]);
	});

	it("rejects forwarded messages", async () => {
		const { ch } = makeWith(
			{},
			once([
				text(1, "/pause", { forward_origin: { type: "user" } }),
				text(2, "/pause", { forward_from: { id: 9 } }),
				text(3, "/status"),
			]),
		);
		expect((await listen(ch)).map((m) => m.command)).toEqual([{ type: "status" }]);
	});

	it("accepts a command suffix only when it is this bot's username", async () => {
		const updates = [text(1, "/status@OtherBot"), text(2, "/pause@mybot"), text(3, "/resume")];
		const ok = makeWith({}, once(updates));
		expect((await listen(ok.ch)).map((m) => m.command)).toEqual([{ type: "pause" }, { type: "resume" }]);
		const failed = makeWith({}, once(updates, new Error("no network")));
		const stderr = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
		const got = await listen(failed.ch);
		stderr.mockRestore();
		expect(got.map((m) => m.command)).toEqual([{ type: "resume" }]);
	});

	it("requires allowedUserIds for a group chat", () => {
		expect(() => makeWith({}, () => true, { chatId: "-100123" })).toThrow(/allowedUserIds/);
		expect(() => makeWith({ allowedUserIds: ["7"] }, () => true, { chatId: "-100123" })).not.toThrow();
	});

	it("persists the update offset so a restart does not replay commands", async () => {
		const offsetFile = path.join(tempDir(), "telegram-tg.offset");
		const first = makeWith({}, once([text(10, "/pause"), text(11, "/resume")]), { offsetFile });
		expect((await listen(first.ch)).map((m) => m.command)).toEqual([{ type: "pause" }, { type: "resume" }]);
		expect(fs.readFileSync(offsetFile, "utf8")).toBe("12");
		const second = makeWith({}, once([]), { offsetFile });
		await listen(second.ch);
		const polled = second.calls.filter((c) => c.url.endsWith("/getUpdates"));
		expect(polled[0].body.offset).toBe(12);
	});
});

describe("file channel inbox hardening", () => {
	it("creates directories with mode 0700", async () => {
		const dir = path.join(tempDir(), "out");
		const ch = new FileChannel(cfg({}), dir, { pollMs: 1000 });
		const stop = ch.listen(() => {});
		stop();
		expect(fs.statSync(dir).mode & 0o777).toBe(0o700);
		expect(fs.statSync(path.join(dir, "inbox")).mode & 0o777).toBe(0o700);
	});

	it("rejects a FIFO, a symlink and a world-writable file without blocking", async () => {
		const dir = tempDir();
		const ch = new FileChannel(cfg({ id: "inbox-ch" }), dir, { pollMs: 20 });
		const got: InboundMessage[] = [];
		const stop = ch.listen((m) => got.push(m));
		const inbox = path.join(dir, "inbox");
		execFileSync("mkfifo", [path.join(inbox, "a.txt")]);
		const target = path.join(dir, "target");
		fs.writeFileSync(target, "/pause");
		fs.symlinkSync(target, path.join(inbox, "b.txt"));
		fs.writeFileSync(path.join(inbox, "c.txt"), "/pause");
		fs.chmodSync(path.join(inbox, "c.txt"), 0o666);
		fs.writeFileSync(path.join(inbox, "d.txt"), "/status");
		await sleep(250);
		stop();
		expect(got.map((m) => m.command)).toEqual([{ type: "status" }]);
		expect(fs.readdirSync(inbox).sort()).toEqual(["a.rejected", "b.rejected", "c.rejected", "d.done"]);
	});
});

describe("slack escaping", () => {
	it("escapes & < > in title and body", async () => {
		const calls: Call[] = [];
		const ch = new SlackChannel(
			cfg({ type: "slack-webhook" }),
			"https://hooks.slack.test/x",
			fakeFetch(() => ({}), calls),
		);
		await ch.send({ kind: "report", title: "a <!channel> & b", body: "<https://evil|click> x>y" });
		expect(calls[0].body.text).toBe("a &lt;!channel&gt; &amp; b\n\n&lt;https://evil|click&gt; x&gt;y");
	});
});
