import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { CodingAgentRpcRunner } from "../src/coding-agent-runner.ts";

/**
 * A stand-in for `@draht/coding-agent/rpc-entry` speaking the same JSONL wire
 * protocol: on the prompt it asks for approval, then reports what it was told
 * and which permission mode it was started in, then settles.
 */
const ASKING_RPC_ENTRY = `
import { createInterface } from "node:readline";
const out = (event) => process.stdout.write(JSON.stringify(event) + "\\n");
let answer = "unanswered";
createInterface({ input: process.stdin }).on("line", (line) => {
	const command = JSON.parse(line);
	if (command.type === "prompt") {
		out({ type: "extension_ui_request", id: "notice", method: "notify", message: "starting" });
		out({ type: "extension_ui_request", id: "ask-1", method: "confirm", title: "Allow bash?", message: "rm -rf build" });
		return;
	}
	if (command.type === "extension_ui_response" && command.id === "ask-1") {
		answer = command.cancelled === true ? "cancelled" : JSON.stringify(command);
		const text = "approval=" + answer + " mode=" + process.env.DRAHT_PERMISSION_MODE;
		out({ type: "message_end", message: { role: "assistant", content: [{ type: "text", text }] } });
		out({ type: "agent_settled" });
	}
});
setInterval(() => {}, 1000);
`;

const SETTLING_RPC_ENTRY = `
import { createInterface } from "node:readline";
createInterface({ input: process.stdin }).on("line", () => {
	process.stdout.write(JSON.stringify({ type: "message_end", message: { role: "assistant", content: [{ type: "text", text: "Read it, all good." }] } }) + "\\n");
	process.stdout.write(JSON.stringify({ type: "agent_settled" }) + "\\n");
});
setInterval(() => {}, 1000);
`;

const CRASHING_RPC_ENTRY = `process.stderr.write("boom: no provider configured"); process.exit(3);`;

describe("CodingAgentRpcRunner", () => {
	let dir: string | undefined;

	afterEach(() => {
		if (dir) rmSync(dir, { recursive: true, force: true });
		dir = undefined;
	});

	function runnerFor(entrySource: string): CodingAgentRpcRunner {
		dir = mkdtempSync(join(tmpdir(), "matrix-runner-"));
		const rpcEntry = join(dir, "rpc-entry.mjs");
		writeFileSync(rpcEntry, entrySource);
		return new CodingAgentRpcRunner({
			workspace: dir,
			sessionDir: join(dir, "sessions"),
			permissionMode: "supervised",
			env: { PATH: process.env.PATH },
			rpcEntry,
		});
	}

	it("denies an approval request it cannot relay, and says so in the reply", async () => {
		const reply = await runnerFor(ASKING_RPC_ENTRY).run({ sessionId: "matrix-test", prompt: "clean the build" });

		expect(reply).toBe(
			"approval=cancelled mode=supervised\n\n(1 request that needed approval was denied: Matrix cannot approve yet and the gateway runs with DRAHT_PERMISSION_MODE=supervised.)",
		);
	});

	it("returns the assistant text unchanged when nothing needed approval", async () => {
		const reply = await runnerFor(SETTLING_RPC_ENTRY).run({ sessionId: "matrix-test", prompt: "read the README" });

		expect(reply).toBe("Read it, all good.");
	});

	it("rejects with the child's stderr when the agent exits before settling", async () => {
		await expect(runnerFor(CRASHING_RPC_ENTRY).run({ sessionId: "matrix-test", prompt: "hi" })).rejects.toThrow(
			/exited before completion \(code=3.*boom: no provider configured/s,
		);
	});
});
