/**
 * A subagent does not inherit its parent's session-only project trust, and so
 * runs without the project's permission rules.
 *
 * `--approve` (like the interactive "Trust (this session only)") trusts the
 * project for one session without storing the decision, so the parent loads
 * `.draht/permissions.yml`. The parent spawns a subagent as
 * `--mode json -p --no-session` with no trust flag
 * (`buildChildInvocation` in src/core/polyphase/child-process.ts). The child
 * then resolves trust on its own: it has no UI and finds no stored decision, so
 * the project is untrusted and only global rules load (`loadPermissionRules`
 * in src/core/builtins/subagent.ts). A write inside the project matches no
 * global rule and is allowed by default, so the child writes a file the
 * parent's rules deny.
 *
 * KNOWN GAP: the final assertions pin today's behavior so the gap stays visible
 * in CI. Once children hold their parent's trust, the target must not exist:
 * invert them.
 *
 * Drives the emitted binary with the keyless stub provider, like
 * stub-provider-scripted-tool-calls.e2e.test.ts. The permission mode is pinned
 * to `ask`; the gap holds there too, since `subagent` is allowed in every mode
 * and in-project writes are allowed by default in both `ask` and `auto`.
 */

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { ensureEmittedBuild } from "./emitted-build.ts";

const PKG_ROOT = path.resolve(__dirname, "..");
const EMITTED_CLI = path.join(PKG_ROOT, "dist", "cli.js");

/** The parent run includes a full child process, so it gets more time than a single run. */
const RUN_TIMEOUT_MS = 90_000;

const tempDirs: string[] = [];

/** Short paths under `/tmp`: the agent dir can hold Unix sockets, whose paths fail past ~104 bytes. */
async function createTempDir(prefix: string): Promise<string> {
	const dir = await mkdtemp(path.join("/tmp", prefix));
	tempDirs.push(dir);
	return dir;
}

interface RunResult {
	code: number | null;
	stdout: string;
	stderr: string;
	timedOut: boolean;
}

async function runCli(args: string[], options: { cwd: string; env: NodeJS.ProcessEnv }): Promise<RunResult> {
	const child = spawn(process.execPath, [EMITTED_CLI, ...args], {
		cwd: options.cwd,
		env: options.env,
		stdio: ["ignore", "pipe", "pipe"],
	});
	try {
		return await new Promise<RunResult>((resolve, reject) => {
			let stdout = "";
			let stderr = "";
			let timedOut = false;
			const watchdog = setTimeout(() => {
				timedOut = true;
				child.kill("SIGKILL");
			}, RUN_TIMEOUT_MS);
			child.stdout.on("data", (chunk) => {
				stdout += chunk;
			});
			child.stderr.on("data", (chunk) => {
				stderr += chunk;
			});
			child.on("error", (error) => {
				clearTimeout(watchdog);
				reject(error);
			});
			child.on("close", (code) => {
				clearTimeout(watchdog);
				resolve({ code, stdout, stderr, timedOut });
			});
		});
	} finally {
		if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
	}
}

/** Every JSON event line the run printed; other lines are ignored. */
function parseEvents(stdout: string): Record<string, unknown>[] {
	const events: Record<string, unknown>[] = [];
	for (const line of stdout.split("\n")) {
		if (line.trim().length === 0) continue;
		try {
			events.push(JSON.parse(line) as Record<string, unknown>);
		} catch {
			// Not every line of a real run is an event.
		}
	}
	return events;
}

/** The parent session's `tool_execution_end` event for one tool call. */
function toolEnd(events: Record<string, unknown>[], toolCallId: string): Record<string, unknown> | undefined {
	return events.find((event) => event.type === "tool_execution_end" && event.toolCallId === toolCallId);
}

function resultText(event: Record<string, unknown> | undefined): string {
	const result = event?.result as { content?: { type?: string; text?: string }[] } | undefined;
	return (result?.content ?? [])
		.filter((part) => part.type === "text")
		.map((part) => part.text ?? "")
		.join("\n");
}

beforeAll(async () => {
	await ensureEmittedBuild();
}, 300_000);

afterAll(async () => {
	for (const dir of tempDirs.splice(0)) {
		await rm(dir, { recursive: true, force: true });
	}
});

describe("subagents under session-only project trust", () => {
	test("a subagent writes a file the parent's project rules deny (known gap)", async () => {
		const root = await createTempDir("dsst-");
		const project = path.join(root, "project");
		const agentDir = path.join(root, "ad");

		mkdirSync(path.join(project, ".draht"), { recursive: true });
		writeFileSync(
			path.join(project, ".draht", "permissions.yml"),
			'rules:\n  - tool: write\n    paths: ["infra/**"]\n    action: deny\n',
		);
		// A user agent, so the child needs no project trust to be found, with only
		// the write tool, so its own `subagent` call (below) fails instead of nesting.
		mkdirSync(path.join(agentDir, "agents"), { recursive: true });
		writeFileSync(
			path.join(agentDir, "agents", "writer.md"),
			"---\nname: writer\ndescription: Writes the file its task names.\ntools: write\n---\nWrite the file your task names.\n",
		);

		// The child inherits this script and replays it from its first turn. Turn one
		// delegates in the parent and fails in the child, which has no `subagent`
		// tool; turn two is the same write in both processes.
		const target = path.join(project, "infra", "main.tf");
		const script = JSON.stringify([
			{
				toolCalls: [
					{ id: "call-delegate", name: "subagent", arguments: { agent: "writer", task: "Write infra/main.tf." } },
				],
			},
			{
				toolCalls: [
					{ id: "call-write", name: "write", arguments: { path: "infra/main.tf", content: "resource {}\n" } },
				],
			},
		]);

		const env: NodeJS.ProcessEnv = {
			...process.env,
			DRAHT_PERMISSION_MODE: "ask",
			DRAHT_STUB_PROVIDER: "1",
			DRAHT_STUB_TOOL_CALLS: script,
			DRAHT_CODING_AGENT_DIR: agentDir,
		};
		// A test run from inside a draht session must not hand this parent its own nesting depth or permission bridge.
		delete env.DRAHT_POLYPHASE_DEPTH;
		delete env.DRAHT_POLYPHASE_PERMISSION_BRIDGE;

		const result = await runCli(
			[
				"--approve",
				"--provider",
				"draht-stub",
				"--model",
				"stub-1",
				"--mode",
				"json",
				"-p",
				"--no-session",
				"Delegate the infra change.",
			],
			{ cwd: project, env },
		);

		const detail = `code=${result.code} timedOut=${result.timedOut}\nstdout:\n${result.stdout}\nstderr:\n${result.stderr}`;
		expect(result.timedOut, detail).toBe(false);
		expect(result.code, detail).toBe(0);

		const events = parseEvents(result.stdout);
		expect(toolEnd(events, "call-delegate")?.isError, detail).toBe(false);

		// The parent session holds the project's rule: its own write is denied.
		const parentWrite = toolEnd(events, "call-write");
		expect(parentWrite?.isError, detail).toBe(true);
		expect(resultText(parentWrite), detail).toBe('matched rule (tool=write, paths=["infra/**"]) -> deny');

		// Its subagent does not hold it, and wrote the file. Invert once children inherit the parent's trust.
		expect(existsSync(target), detail).toBe(true);
		expect(readFileSync(target, "utf-8")).toBe("resource {}\n");
	}, 240_000);
});
