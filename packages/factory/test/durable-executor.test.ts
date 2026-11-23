// The durable executor against a stand-in for `draht-durable`: what it passes, how it reads the result line, and
// that it ends a session it could not finish cleanly.
import * as fs from "node:fs";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import { parse, stringify } from "yaml";
import {
	createExecutor,
	DrahtExecutor,
	DurableExecutor,
	DurableResultReader,
	sweepSessionDirs,
} from "../src/executor.ts";
import { loadConfig } from "../src/state.ts";
import { makeFactory, tmpDir } from "./helpers.ts";

interface Invocation {
	argv: string[];
	cwd: string;
	stdin: string | null;
	append: string | null;
	mode: string | null;
	marker: string | null;
	agentDir: string | null;
	auth: string | null;
}

const ANSWERED = {
	type: "result",
	status: "answered",
	text: "all done",
	resumed: false,
	usage: { inputTokens: 30, outputTokens: 12, costUsd: 0.75 },
	toolCalls: 2,
};

/** A node script standing in for draht-durable: records every invocation, then prints `line` for `run`. */
function fakeHost(line: unknown, behaviour = ""): { command: string[]; invocations: () => Invocation[] } {
	const dir = tmpDir();
	const log = path.join(dir, "invocations.jsonl");
	const script = path.join(dir, "fake-durable.mjs");
	fs.writeFileSync(
		script,
		`import fs from "node:fs";
const argv = process.argv.slice(2);
const run = argv[0] === "run";
const flag = (name) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : null);
fs.appendFileSync(${JSON.stringify(log)}, JSON.stringify({
	argv,
	cwd: process.cwd(),
	stdin: run ? fs.readFileSync(0, "utf8") : null,
	append: flag("--append-system-prompt") ? fs.readFileSync(flag("--append-system-prompt"), "utf8") : null,
	mode: process.env.DRAHT_PERMISSION_MODE ?? null,
	marker: process.env.DRAHT_FACTORY_SESSION ?? null,
	agentDir: process.env.DRAHT_CODING_AGENT_DIR ?? null,
	auth: run && fs.existsSync(process.env.DRAHT_CODING_AGENT_DIR + "/auth.json") ? fs.readFileSync(process.env.DRAHT_CODING_AGENT_DIR + "/auth.json", "utf8") : null,
}) + "\\n");
if (run) {
	${behaviour}
	console.log(${JSON.stringify(typeof line === "string" ? line : JSON.stringify(line))});
}
`,
	);
	return {
		command: ["node", script],
		invocations: () =>
			fs.existsSync(log)
				? fs
						.readFileSync(log, "utf8")
						.split("\n")
						.filter((l) => l)
						.map((l) => JSON.parse(l) as Invocation)
				: [],
	};
}

const request = (workdir: string, session?: { store: string; requestId: string }) => ({
	workdir,
	task: "do the thing",
	skills: ["/s/one/SKILL.md"],
	appendSystemPrompt: "be careful",
	timeoutMs: 20000,
	session,
});

describe("DurableExecutor", () => {
	it("names the store and request, passes the task on stdin and reads the result", async () => {
		const host = fakeHost({ ...ANSWERED, resumed: true });
		const workdir = tmpDir();
		const store = path.join(tmpDir(), "green.sqlite");
		const exec = new DurableExecutor(
			{ harness: "durable", command: host.command, provider: "p", model: "m", thinking: "low", timeoutMs: 20000 },
			{ deniedEnv: [], home: tmpDir() },
		);

		const res = await exec.run(request(workdir, { store, requestId: "a:green:1" }));

		expect(res).toMatchObject({
			exitCode: 0,
			finalText: "all done",
			usage: { inputTokens: 30, outputTokens: 12, costUsd: 0.75, complete: true },
			toolCalls: 2,
			complete: true,
			resumed: true,
		});
		expect(res.error).toBeUndefined();
		const calls = host.invocations();
		expect(calls).toHaveLength(1);
		const call = calls[0] as Invocation;
		const argv = call.argv;
		const flagValue = (name: string) => argv[argv.indexOf(name) + 1];
		expect(argv[0]).toBe("run");
		expect(argv).toContain("--json");
		expect(flagValue("--store")).toBe(store);
		expect(flagValue("--request-id")).toBe("a:green:1");
		expect(flagValue("--cwd")).toBe(workdir);
		expect(flagValue("--context-root")).toBe(workdir);
		expect(flagValue("--lock-wait-ms")).toBe("20000");
		expect(flagValue("--model")).toBe("p/m");
		expect(flagValue("--thinking")).toBe("low");
		expect(flagValue("--skill")).toBe("/s/one/SKILL.md");
		expect(argv.at(-1)).toBe("-");
		expect(argv).not.toContain("do the thing");
		expect(call).toMatchObject({
			cwd: workdir,
			stdin: "do the thing",
			append: "be careful",
			mode: "auto",
			marker: "1",
		});
	});

	it("reports a session that ended without an answer as a failed, complete session", async () => {
		const host = fakeHost({ ...ANSWERED, status: "unanswered", text: "", reason: "max_turns" });
		const exec = new DurableExecutor({ command: host.command, timeoutMs: 20000 }, { deniedEnv: [], home: tmpDir() });

		const res = await exec.run(request(tmpDir(), { store: path.join(tmpDir(), "s.sqlite"), requestId: "r" }));

		expect(res.error).toBe("the session ended without an answer: max_turns");
		expect(res.complete).toBe(true);
		expect(res.usage).toMatchObject({ costUsd: 0.75, complete: true });
		// A session that ended by itself holds nothing: nobody is asked to stop.
		expect(host.invocations().map((c) => c.argv[0])).toEqual(["run"]);
	});

	it("treats a run without a result line as cut off, and stops whoever holds the store", async () => {
		const host = fakeHost("not json");
		const store = path.join(tmpDir(), "s.sqlite");
		const exec = new DurableExecutor({ command: host.command, timeoutMs: 20000 }, { deniedEnv: [], home: tmpDir() });

		const res = await exec.run(request(tmpDir(), { store, requestId: "r" }));

		expect(res.error).toBe("draht-durable printed no result");
		expect(res.complete).toBe(false);
		expect(res.usage).toEqual({ inputTokens: null, outputTokens: null, costUsd: null, complete: false });
		const calls = host.invocations();
		expect(calls.map((c) => c.argv[0])).toEqual(["run", "stop"]);
		expect(calls[1]?.argv).toEqual(["stop", "--store", store]);
	});

	it("stops the store's holder after a timeout", async () => {
		const host = fakeHost(ANSWERED, "await new Promise((resolve) => setTimeout(resolve, 60000));");
		const store = path.join(tmpDir(), "s.sqlite");
		const exec = new DurableExecutor({ command: host.command, timeoutMs: 20000 }, { deniedEnv: [], home: tmpDir() });

		const res = await exec.run({ ...request(tmpDir(), { store, requestId: "r" }), timeoutMs: 300 });

		expect(res.error).toBe("timed out after 300ms");
		expect(res.complete).toBe(false);
		expect(host.invocations().map((c) => c.argv[0])).toEqual(["run", "stop"]);
	});

	it("reports the host's own error line", async () => {
		const host = fakeHost({ type: "error", error: "The store /x is in use by process 7" });
		const exec = new DurableExecutor({ command: host.command, timeoutMs: 20000 }, { deniedEnv: [], home: tmpDir() });

		const res = await exec.run(request(tmpDir(), { store: path.join(tmpDir(), "s.sqlite"), requestId: "r" }));

		expect(res.error).toBe("The store /x is in use by process 7");
		expect(res.complete).toBe(false);
	});

	it("uses a throwaway store when the request names no session", async () => {
		const host = fakeHost(ANSWERED);
		const home = tmpDir();
		const exec = new DurableExecutor({ command: host.command, timeoutMs: 20000 }, { deniedEnv: [], home });

		const res = await exec.run(request(tmpDir()));

		expect(res.finalText).toBe("all done");
		const argv = (host.invocations()[0] as Invocation).argv;
		const store = argv[argv.indexOf("--store") + 1] as string;
		expect(path.dirname(path.dirname(store))).toBe(home);
		expect(path.basename(path.dirname(store))).toMatch(/^store-[0-9a-f]+$/);
		expect(fs.existsSync(path.dirname(store))).toBe(false);
		expect(fs.readdirSync(home)).toEqual([]);
	});

	it("keeps a session's agent directory next to its store, where a sweep of leftovers does not reach it", async () => {
		const owner = tmpDir();
		fs.writeFileSync(path.join(owner, "auth.json"), '{"token":"t"}');
		const before = process.env.DRAHT_CODING_AGENT_DIR;
		process.env.DRAHT_CODING_AGENT_DIR = owner;
		try {
			const host = fakeHost(ANSWERED);
			const home = tmpDir();
			const sessionDir = path.join(home, "wt.session");
			fs.mkdirSync(sessionDir);
			const session = { store: path.join(sessionDir, "green.sqlite"), requestId: "a:green:1" };
			const exec = new DurableExecutor({ command: host.command, timeoutMs: 20000 }, { deniedEnv: [], home });

			await exec.run(request(tmpDir(), session));
			// What the next cycle does first, while a session orphaned by a crash may still be reading its credentials.
			sweepSessionDirs([home, sessionDir]);
			await exec.run(request(tmpDir(), session));

			const agentDir = path.join(sessionDir, "agent");
			expect(host.invocations().map((c) => [c.agentDir, c.auth])).toEqual([
				[agentDir, '{"token":"t"}'],
				[agentDir, '{"token":"t"}'],
			]);
			expect(fs.readFileSync(path.join(agentDir, "auth.json"), "utf8")).toBe('{"token":"t"}');
			expect(fs.readdirSync(home)).toEqual(["wt.session"]);
		} finally {
			if (before === undefined) delete process.env.DRAHT_CODING_AGENT_DIR;
			else process.env.DRAHT_CODING_AGENT_DIR = before;
		}
	});

	it("counts an answer without text as a failure", () => {
		const reader = new DurableResultReader();
		reader.feed(JSON.stringify({ ...ANSWERED, text: "  " }));

		expect(reader.finish()).toMatchObject({
			error: "draht-durable output has no final assistant text",
			complete: true,
		});
	});
});

describe("executor.harness", () => {
	it("selects the executor, and defaults to draht", async () => {
		const options = { deniedEnv: [], home: tmpDir() };
		const durable = createExecutor({ harness: "durable", command: ["x"], timeoutMs: 1 }, options);
		const draht = createExecutor({ command: ["x"], timeoutMs: 1 }, options);

		expect(durable).toBeInstanceOf(DurableExecutor);
		expect(durable.resumable).toBe(true);
		expect(draht).toBeInstanceOf(DrahtExecutor);
		expect(draht).not.toBeInstanceOf(DurableExecutor);
		expect(draht.resumable).toBe(false);
	});

	it("is read from config.yaml and validated", async () => {
		const { paths } = await makeFactory({});
		const write = (executor: Record<string, unknown>) => {
			const config = parse(fs.readFileSync(paths.config, "utf8")) as Record<string, unknown>;
			fs.writeFileSync(paths.config, stringify({ ...config, executor }));
		};

		write({ harness: "durable", command: ["draht-durable"], timeoutMs: 1000, provider: "p", model: "m" });
		expect(loadConfig(paths).executor).toMatchObject({ harness: "durable", command: ["draht-durable"] });

		write({ harness: "pi", command: ["x"], timeoutMs: 1000 });
		expect(() => loadConfig(paths)).toThrow(/executor.harness must be "draht" or "durable"/);

		write({ harness: "durable", command: ["x"], timeoutMs: 1000, model: "m" });
		expect(() => loadConfig(paths)).toThrow(/must be set together/);
	});
});
