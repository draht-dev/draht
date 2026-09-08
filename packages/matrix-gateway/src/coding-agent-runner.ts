import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { assistantText, buildRpcLaunch, type RpcLaunchInput } from "./rpc-session.ts";

export interface RpcRunnerOptions {
	workspace: string;
	sessionDir: string;
	provider?: string;
	model?: string;
	permissionMode: "default" | "auto" | "yolo";
	env?: NodeJS.ProcessEnv;
	rpcEntry?: string;
}

/** One prompt per supervised process. The on-disk session ID preserves conversation state. */
export class CodingAgentRpcRunner {
	public constructor(private readonly options: RpcRunnerOptions) {}

	public async run(input: { sessionId: string; prompt: string }): Promise<string> {
		await mkdir(this.options.sessionDir, { recursive: true, mode: 0o700 });
		const launch = buildRpcLaunch({
			rpcEntry: this.options.rpcEntry ?? fileURLToPath(import.meta.resolve("@draht/coding-agent/rpc-entry")),
			workspace: this.options.workspace,
			sessionDir: this.options.sessionDir,
			sessionId: input.sessionId,
			provider: this.options.provider,
			model: this.options.model,
			permissionMode: this.options.permissionMode,
			env: this.options.env ?? process.env,
		} satisfies RpcLaunchInput);
		return await new Promise<string>((resolve, reject) => {
			const child = spawn(launch.command, launch.args, { cwd: this.options.workspace, env: launch.env, stdio: ["pipe", "pipe", "pipe"] });
			let finalText: string | undefined;
			let settled = false;
			let stderr = "";
			const lines = createInterface({ input: child.stdout });
			lines.on("line", (line) => {
				try {
					const event = JSON.parse(line);
					finalText = assistantText(event) ?? finalText;
					if (event.type === "agent_settled") {
						settled = true;
						child.kill("SIGTERM");
					}
				} catch {
					reject(new Error("coding-agent RPC emitted invalid JSON"));
					child.kill("SIGTERM");
				}
			});
			child.stderr.on("data", (chunk) => {
				stderr = `${stderr}${chunk}`.slice(-4000);
			});
			child.once("error", reject);
			child.once("exit", (code, signal) => {
				if (settled && finalText) resolve(finalText);
				else reject(new Error(`coding-agent RPC exited before completion (code=${code}, signal=${signal}): ${stderr}`));
			});
			child.stdin.write(`${JSON.stringify({ id: "matrix-prompt", type: "prompt", message: input.prompt })}\n`);
		});
	}
}
