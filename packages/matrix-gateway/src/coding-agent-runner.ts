import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import type { GatewayPermissionMode } from "./config.ts";
import { assistantText, buildRpcLaunch, dialogDenial, type RpcLaunchInput } from "./rpc-session.ts";

export interface RpcRunnerOptions {
	workspace: string;
	sessionDir: string;
	provider?: string;
	model?: string;
	permissionMode: GatewayPermissionMode;
	env?: NodeJS.ProcessEnv;
	rpcEntry?: string;
}

/** The line appended to a reply when the run hit approval requests the gateway had to deny. */
export function denialNote(count: number, permissionMode: GatewayPermissionMode): string {
	const requests = count === 1 ? "1 request that needed approval was" : `${count} requests that needed approval were`;
	return `(${requests} denied: Matrix cannot approve yet and the gateway runs with DRAHT_PERMISSION_MODE=${permissionMode}.)`;
}

/** One prompt per supervised process. The on-disk session ID preserves conversation state. */
export class CodingAgentRpcRunner {
	private readonly options: RpcRunnerOptions;

	public constructor(options: RpcRunnerOptions) {
		this.options = options;
	}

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
			const child = spawn(launch.command, launch.args, {
				cwd: this.options.workspace,
				env: launch.env,
				stdio: ["pipe", "pipe", "pipe"],
			});
			let finalText: string | undefined;
			let settled = false;
			let denied = 0;
			let stderr = "";
			const send = (message: unknown) => {
				if (!child.stdin.writable) return;
				child.stdin.write(`${JSON.stringify(message)}\n`);
			};
			// A child that exits early closes its stdin; the exit handler reports that, not EPIPE.
			child.stdin.on("error", () => {});
			const lines = createInterface({ input: child.stdout });
			lines.on("line", (line) => {
				let event: unknown;
				try {
					event = JSON.parse(line);
				} catch {
					reject(new Error("coding-agent RPC emitted invalid JSON"));
					child.kill("SIGTERM");
					return;
				}
				const denial = dialogDenial(event);
				if (denial) {
					denied++;
					send(denial);
					return;
				}
				finalText = assistantText(event) ?? finalText;
				if ((event as { type?: unknown }).type === "agent_settled") {
					settled = true;
					child.kill("SIGTERM");
				}
			});
			child.stderr.on("data", (chunk) => {
				stderr = `${stderr}${chunk}`.slice(-4000);
			});
			child.once("error", reject);
			child.once("exit", (code, signal) => {
				if (settled && finalText) {
					resolve(denied > 0 ? `${finalText}\n\n${denialNote(denied, this.options.permissionMode)}` : finalText);
				} else {
					reject(
						new Error(`coding-agent RPC exited before completion (code=${code}, signal=${signal}): ${stderr}`),
					);
				}
			});
			send({ id: "matrix-prompt", type: "prompt", message: input.prompt });
		});
	}
}
