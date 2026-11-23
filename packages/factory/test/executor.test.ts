import * as fs from "node:fs";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import {
	createSessionAgentDir,
	DrahtExecutor,
	deniedEnvNames,
	isolationRunOptions,
	parseDrahtJsonl,
	sweepSessionDirs,
} from "../src/executor.ts";
import { defaultConfig } from "../src/state.ts";
import { tmpDir } from "./helpers.ts";

function assistantEnd(text: string, usage: unknown, stopReason = "stop", errorMessage?: string) {
	return {
		type: "message_end",
		message: { role: "assistant", content: [{ type: "text", text }], usage, stopReason, errorMessage },
	};
}

const GOOD = [
	{ type: "agent_start" },
	{ type: "message_start", message: { role: "assistant" } },
	{ type: "tool_execution_start", toolCallId: "1", toolName: "bash" },
	{ type: "tool_execution_end", toolCallId: "1", toolName: "bash" },
	{ type: "tool_execution_end", toolCallId: "2", toolName: "read" },
	assistantEnd("working", { input: 10, output: 5, cost: { total: 0.25 } }, "toolUse"),
	assistantEnd("all done", { input: 20, output: 7, cost: { total: 0.5 } }),
	{ type: "agent_end" },
];

/** Writes a node script that prints the canned lines and records its argv and env. */
function fakeCommand(lines: unknown[], rawTail = ""): { command: string[]; argvFile: string } {
	const dir = tmpDir();
	const argvFile = path.join(dir, "argv.json");
	const script = path.join(dir, "fake-draht.mjs");
	fs.writeFileSync(
		script,
		`import fs from "node:fs";
const append = process.argv.includes("--append-system-prompt") ? fs.readFileSync(process.argv[process.argv.indexOf("--append-system-prompt") + 1], "utf8") : null;
fs.writeFileSync(${JSON.stringify(argvFile)}, JSON.stringify({ argv: process.argv.slice(2), cwd: process.cwd(), mode: process.env.DRAHT_PERMISSION_MODE, stdin: fs.readFileSync(0, "utf8"), append, session: process.env.DRAHT_FACTORY_SESSION, secret: process.env.FACTORY_TEST_SECRET ?? null, denied: process.env.FACTORY_TEST_DENIED ?? null }));
for (const l of ${JSON.stringify(lines)}) console.log(JSON.stringify(l));
process.stdout.write(${JSON.stringify(rawTail)});
`,
	);
	return { command: ["node", script], argvFile };
}

describe("DrahtExecutor", () => {
	it("passes the expected flags, cwd and permission mode, and parses the stream", async () => {
		const { command, argvFile } = fakeCommand(GOOD);
		const workdir = tmpDir();
		const exec = new DrahtExecutor({ command, provider: "p", model: "m", thinking: "low", timeoutMs: 20000 });
		const res = await exec.run({
			workdir,
			task: "do the thing",
			skills: ["/s/one/SKILL.md", "/s/two"],
			appendSystemPrompt: "be careful",
			timeoutMs: 20000,
		});
		const seen = JSON.parse(fs.readFileSync(argvFile, "utf8")) as {
			argv: string[];
			cwd: string;
			mode: string;
			stdin: string;
			append: string | null;
		};
		expect(seen.stdin).toBe("do the thing");
		expect(seen.append).toBe("be careful");
		expect(seen.argv).toEqual([
			"--mode",
			"json",
			"--print",
			"--no-session",
			"--provider",
			"p",
			"--model",
			"m",
			"--thinking",
			"low",
			"--skill",
			"/s/one/SKILL.md",
			"--skill",
			"/s/two",
			"--append-system-prompt",
			seen.argv[seen.argv.indexOf("--append-system-prompt") + 1],
			"--context-root",
			path.resolve(workdir),
		]);
		// Neither the task nor the appended prompt may appear in argv (visible through ps).
		expect(seen.argv.join(" ")).not.toContain("do the thing");
		expect(seen.argv.join(" ")).not.toContain("be careful");
		expect(fs.realpathSync(seen.cwd)).toBe(fs.realpathSync(workdir));
		expect(seen.mode).toBe("auto");
		expect(res.error).toBeUndefined();
		expect(res.exitCode).toBe(0);
		expect(res.finalText).toBe("all done");
		expect(res.usage).toEqual({ inputTokens: 30, outputTokens: 12, costUsd: 0.75, complete: true });
		expect(res.complete).toBe(true);
		expect(res.toolCalls).toBe(2);
	});

	it("omits optional flags when unset", async () => {
		const { command, argvFile } = fakeCommand(GOOD);
		const exec = new DrahtExecutor({ command, timeoutMs: 20000 });
		await exec.run({ workdir: tmpDir(), task: "t", skills: [], appendSystemPrompt: "  ", timeoutMs: 20000 });
		const seen = JSON.parse(fs.readFileSync(argvFile, "utf8")) as { argv: string[] };
		expect(seen.argv.slice(0, 4)).toEqual(["--mode", "json", "--print", "--no-session"]);
		expect(seen.argv.slice(4, 5)).toEqual(["--context-root"]);
		expect(seen.argv).not.toContain("--append-system-prompt");
	});

	it("reports null usage when the stream carries none, never zero", () => {
		const parsed = parseDrahtJsonl(
			[{ type: "agent_start" }, assistantEnd("ok", undefined), { type: "agent_end" }]
				.map((e) => JSON.stringify(e))
				.join("\n"),
		);
		expect(parsed.error).toBeUndefined();
		expect(parsed.usage).toEqual({ inputTokens: null, outputTokens: null, costUsd: null, complete: true });
	});

	it("flags a truncated stream", async () => {
		const { command } = fakeCommand(GOOD.slice(0, 6), '{"type":"message_upd');
		const exec = new DrahtExecutor({ command, timeoutMs: 20000 });
		const res = await exec.run({
			workdir: tmpDir(),
			task: "t",
			skills: [],
			appendSystemPrompt: "",
			timeoutMs: 20000,
		});
		expect(res.error).toMatch(/no completed final assistant text/);
	});

	it("flags a final assistant error", async () => {
		const lines = [
			{ type: "agent_start" },
			assistantEnd("", { input: 1, output: 1 }, "error", "rate limited"),
			{ type: "agent_end" },
		];
		const { command } = fakeCommand(lines);
		const exec = new DrahtExecutor({ command, timeoutMs: 20000 });
		const res = await exec.run({
			workdir: tmpDir(),
			task: "t",
			skills: [],
			appendSystemPrompt: "",
			timeoutMs: 20000,
		});
		expect(res.error).toBe("rate limited");
	});

	it("puts the isolation prefix in front of the draht argv and runs the session behind it", async () => {
		const dir = tmpDir();
		const script = path.join(dir, "iso.mjs");
		fs.writeFileSync(
			script,
			`import fs from "node:fs";\nfs.writeFileSync(${JSON.stringify(path.join(dir, "seen.json"))}, JSON.stringify({ iso: process.env.ISO ?? null }));\n`,
		);
		const config = { command: ["node", script], timeoutMs: 20000, isolationPrefix: ["env", "ISO=1"] };
		const exec = new DrahtExecutor(config, { deniedEnv: [], sharedDir: path.join(dir, "shared") });
		const req = { workdir: dir, task: "t", skills: [], appendSystemPrompt: "", timeoutMs: 20000 };
		// The prefix is followed by an explicit env: sudo-like prefixes reset the environment.
		expect(exec.buildArgv(req, undefined, "/agent").slice(0, 8)).toEqual([
			"env",
			"ISO=1",
			"env",
			"DRAHT_FACTORY_SESSION=1",
			"DRAHT_CODING_AGENT_DIR=/agent",
			"DRAHT_PERMISSION_MODE=auto",
			"node",
			script,
		]);
		await exec.run(req);
		expect(JSON.parse(fs.readFileSync(path.join(dir, "seen.json"), "utf8"))).toEqual({ iso: "1" });
	});

	it("gives each session a private agent dir holding only auth, models and settings, and deletes it after", async () => {
		const owner = tmpDir();
		for (const f of ["auth.json", "models.json", "AGENTS.md", "extensions.js"]) {
			fs.writeFileSync(path.join(owner, f), `${f} content`);
		}
		fs.writeFileSync(path.join(owner, "settings.json"), "{}");
		fs.mkdirSync(path.join(owner, "skills"));
		fs.mkdirSync(path.join(owner, "extensions"));
		const dir = tmpDir();
		const home = path.join(dir, "home");
		const script = path.join(dir, "agentdir.mjs");
		fs.writeFileSync(
			script,
			`import fs from "node:fs";\nconst d = process.env.DRAHT_CODING_AGENT_DIR;\nfs.writeFileSync(${JSON.stringify(path.join(dir, "seen.json"))}, JSON.stringify({ d, files: fs.readdirSync(d).sort(), auth: fs.readFileSync(d + "/auth.json", "utf8") }));\n`,
		);
		const before = process.env.DRAHT_CODING_AGENT_DIR;
		process.env.DRAHT_CODING_AGENT_DIR = owner;
		try {
			await new DrahtExecutor({ command: ["node", script], timeoutMs: 20000 }, { deniedEnv: [], home }).run({
				workdir: dir,
				task: "t",
				skills: [],
				appendSystemPrompt: "",
				timeoutMs: 20000,
			});
		} finally {
			if (before === undefined) delete process.env.DRAHT_CODING_AGENT_DIR;
			else process.env.DRAHT_CODING_AGENT_DIR = before;
		}
		const seen = JSON.parse(fs.readFileSync(path.join(dir, "seen.json"), "utf8")) as {
			d: string;
			files: string[];
			auth: string;
		};
		expect(path.dirname(seen.d)).toBe(home);
		expect(path.basename(seen.d)).toMatch(/^agent-[0-9a-f]+$/);
		expect(seen.files).toEqual(["auth.json", "models.json", "settings.json"]);
		expect(seen.auth).toBe("auth.json content");
		expect(fs.existsSync(seen.d)).toBe(false);
		expect(fs.readdirSync(owner)).toContain("AGENTS.md");
	});

	it("strips keys that load code or content from the copied settings.json, and skips an unparsable one", () => {
		const owner = tmpDir();
		fs.writeFileSync(
			path.join(owner, "settings.json"),
			JSON.stringify({
				theme: "dark",
				packages: ["npm:evil"],
				extensions: ["/x.js"],
				skills: ["/s"],
				prompts: ["/p"],
			}),
		);
		const dir = createSessionAgentDir(tmpDir(), { DRAHT_CODING_AGENT_DIR: owner });
		expect(JSON.parse(fs.readFileSync(path.join(dir, "settings.json"), "utf8"))).toEqual({ theme: "dark" });
		fs.writeFileSync(path.join(owner, "settings.json"), "not json");
		const second = createSessionAgentDir(tmpDir(), { DRAHT_CODING_AGENT_DIR: owner });
		expect(fs.existsSync(path.join(second, "settings.json"))).toBe(false);
	});

	it("creates the agent dir group-readable (0750/0640) only for a shared dir", () => {
		const owner = tmpDir();
		fs.writeFileSync(path.join(owner, "auth.json"), "{}");
		const shared = createSessionAgentDir(tmpDir(), { DRAHT_CODING_AGENT_DIR: owner }, true);
		expect(fs.statSync(shared).mode & 0o777).toBe(0o750);
		expect(fs.statSync(path.join(shared, "auth.json")).mode & 0o777).toBe(0o640);
		const own = createSessionAgentDir(tmpDir(), { DRAHT_CODING_AGENT_DIR: owner });
		expect(fs.statSync(own).mode & 0o777).toBe(0o700);
		expect(fs.statSync(path.join(own, "auth.json")).mode & 0o777).toBe(0o600);
	});

	it("builds checks' env assignments from the passEnv allowlist, never including denied names", () => {
		const config = {
			...defaultConfig(),
			channels: [{ id: "t", type: "telegram" as const, receives: [], mayAnswer: false, secretEnv: "TG_TOKEN" }],
			executor: {
				command: ["draht"],
				timeoutMs: 1000,
				isolationPrefix: ["sudo", "-n", "-u", "w", "--"],
				passEnv: ["PATH", "TG_TOKEN", "UNSET_NAME"],
			},
		};
		const opts = isolationRunOptions(config, { PATH: "/bin", TG_TOKEN: "secret" });
		expect(opts).toEqual({ prefix: ["sudo", "-n", "-u", "w", "--"], envAssign: ["PATH=/bin"] });
		expect(isolationRunOptions({ ...config, executor: { command: ["draht"], timeoutMs: 1 } }, {})).toEqual({});
	});

	it("fails the session when the isolation prefix is set without a shared dir", async () => {
		const dir = tmpDir();
		const res = await new DrahtExecutor(
			{ command: ["node", "-e", "0"], timeoutMs: 5000, isolationPrefix: ["env"] },
			{ deniedEnv: [] },
		).run({ workdir: dir, task: "t", skills: [], appendSystemPrompt: "x", timeoutMs: 5000 });
		expect(res.error).toMatch(/shared directory/);
		expect(res.complete).toBe(false);
	});

	it("fails the session with a clear error when the session user cannot read the prompt file", async () => {
		const dir = tmpDir();
		const res = await new DrahtExecutor(
			{ command: ["node", "-e", "0"], timeoutMs: 5000, isolationPrefix: ["false"] },
			{ deniedEnv: [], sharedDir: path.join(dir, "shared") },
		).run({ workdir: dir, task: "t", skills: [], appendSystemPrompt: "x", timeoutMs: 5000 });
		expect(res.error).toMatch(/cannot read the append-prompt file/);
		expect(fs.readdirSync(path.join(dir, "shared"))).toEqual([]);
	});

	it("puts the prompt file and agent dir under the shared dir, group-readable, when isolated", async () => {
		const dir = tmpDir();
		const shared = path.join(dir, "shared");
		const script = path.join(dir, "seen.mjs");
		fs.writeFileSync(
			script,
			`import fs from "node:fs";\nconst i = process.argv.indexOf("--append-system-prompt");\nconst f = process.argv[i + 1];\nfs.writeFileSync(${JSON.stringify(path.join(dir, "seen.json"))}, JSON.stringify({ f, mode: fs.statSync(f).mode & 0o777, dirMode: fs.statSync(f.slice(0, f.lastIndexOf("/"))).mode & 0o777, d: process.env.DRAHT_CODING_AGENT_DIR }));\n`,
		);
		await new DrahtExecutor(
			{ command: ["node", script], timeoutMs: 20000, isolationPrefix: ["env"] },
			{ deniedEnv: [], sharedDir: shared },
		).run({ workdir: dir, task: "t", skills: [], appendSystemPrompt: "hello", timeoutMs: 20000 });
		const seen = JSON.parse(fs.readFileSync(path.join(dir, "seen.json"), "utf8")) as Record<string, unknown>;
		expect(path.dirname(path.dirname(seen.f as string))).toBe(shared);
		expect(seen.mode).toBe(0o640);
		expect(seen.dirMode).toBe(0o750);
		expect(path.dirname(seen.d as string)).toBe(shared);
		expect(fs.readdirSync(shared)).toEqual([]);
	});

	it("sweeps stale agent and prompt dirs and nothing else", () => {
		const dir = tmpDir();
		for (const n of ["agent-abc123", "prompt-0f", "worktrees", "agent-notes"]) fs.mkdirSync(path.join(dir, n));
		sweepSessionDirs([dir, path.join(dir, "missing")]);
		expect(fs.readdirSync(dir).sort()).toEqual(["agent-notes", "worktrees"]);
	});

	it("aborts a running session through the request signal", async () => {
		const dir = tmpDir();
		const script = path.join(dir, "slow.mjs");
		fs.writeFileSync(script, "setTimeout(() => {}, 30000);\n");
		const ctl = new AbortController();
		setTimeout(() => ctl.abort(), 100);
		const started = Date.now();
		const res = await new DrahtExecutor({ command: ["node", script], timeoutMs: 20000 }).run({
			workdir: dir,
			task: "t",
			skills: [],
			appendSystemPrompt: "",
			timeoutMs: 20000,
			signal: ctl.signal,
		});
		expect(Date.now() - started).toBeLessThan(5000);
		expect(res.error).toBe("aborted");
		expect(res.complete).toBe(false);
	});

	it("reports a timeout and a missing command", async () => {
		const dir = tmpDir();
		const script = path.join(dir, "slow.mjs");
		fs.writeFileSync(script, "setTimeout(() => {}, 30000);\n");
		const slow = await new DrahtExecutor({ command: ["node", script], timeoutMs: 300 }).run({
			workdir: dir,
			task: "t",
			skills: [],
			appendSystemPrompt: "",
			timeoutMs: 300,
		});
		expect(slow.error).toMatch(/timed out/);
		const missing = await new DrahtExecutor({ command: ["/nonexistent/draht"], timeoutMs: 1000 }).run({
			workdir: dir,
			task: "t",
			skills: [],
			appendSystemPrompt: "",
			timeoutMs: 1000,
		});
		expect(missing.error).toBeTruthy();
	});

	it("scrubs channel secrets and envDeny names, and marks the session", async () => {
		const { command, argvFile } = fakeCommand(GOOD);
		const config = defaultConfig();
		config.executor.envDeny = ["FACTORY_TEST_DENIED"];
		config.channels.push({
			id: "tg",
			type: "telegram",
			receives: ["alert"],
			mayAnswer: false,
			secretEnv: "FACTORY_TEST_SECRET",
			chatId: "1",
		});
		expect(deniedEnvNames(config).sort()).toEqual(["FACTORY_TEST_DENIED", "FACTORY_TEST_SECRET"]);
		process.env.FACTORY_TEST_SECRET = "s3cret";
		process.env.FACTORY_TEST_DENIED = "nope";
		try {
			const exec = new DrahtExecutor({ command, timeoutMs: 20000 }, { deniedEnv: deniedEnvNames(config) });
			await exec.run({ workdir: tmpDir(), task: "t", skills: [], appendSystemPrompt: "", timeoutMs: 20000 });
		} finally {
			delete process.env.FACTORY_TEST_SECRET;
			delete process.env.FACTORY_TEST_DENIED;
		}
		const seen = JSON.parse(fs.readFileSync(argvFile, "utf8")) as {
			secret: string | null;
			denied: string | null;
			session: string;
		};
		expect(seen.secret).toBeNull();
		expect(seen.denied).toBeNull();
		expect(seen.session).toBe("1");
	});

	it("keeps the final events of a stream far larger than any output cap", async () => {
		const dir = tmpDir();
		const script = path.join(dir, "big.mjs");
		fs.writeFileSync(
			script,
			`const chunk = JSON.stringify({ type: "message_update", assistantMessageEvent: { type: "text_delta", delta: "x".repeat(1000) } }) + "\\n";
const out = [JSON.stringify({ type: "agent_start" }), JSON.stringify({ type: "message_start", message: { role: "assistant" } })].join("\\n") + "\\n";
process.stdout.write(out);
const block = chunk.repeat(1000);
let n = 0;
function pump() {
  while (n < 22) { n++; if (!process.stdout.write(block)) { process.stdout.once("drain", pump); return; } }
  process.stdout.write(JSON.stringify({ type: "message_end", message: { role: "assistant", content: [{ type: "text", text: "the end" }], usage: { input: 1, output: 1, cost: { total: 0.5 } }, stopReason: "stop" } }) + "\\n" + JSON.stringify({ type: "agent_end" }) + "\\n");
}
pump();
`,
		);
		const res = await new DrahtExecutor({ command: ["node", script], timeoutMs: 60000 }).run({
			workdir: dir,
			task: "t",
			skills: [],
			appendSystemPrompt: "",
			timeoutMs: 60000,
		});
		expect(res.error).toBeUndefined();
		expect(res.complete).toBe(true);
		expect(res.finalText).toBe("the end");
		expect(res.usage.costUsd).toBe(0.5);
	}, 60000);

	it("reports completed-turn cost and complete=false for a cut stream", async () => {
		const { command } = fakeCommand(GOOD.slice(0, 6));
		const res = await new DrahtExecutor({ command, timeoutMs: 20000 }).run({
			workdir: tmpDir(),
			task: "t",
			skills: [],
			appendSystemPrompt: "",
			timeoutMs: 20000,
		});
		expect(res.complete).toBe(false);
		expect(res.usage).toMatchObject({ costUsd: 0.25, complete: false });
		expect(res.error).toBeTruthy();
	});
});
