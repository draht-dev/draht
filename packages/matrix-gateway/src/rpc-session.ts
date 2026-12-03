import type { GatewayPermissionMode } from "./config.ts";

export interface RpcLaunchInput {
	rpcEntry: string;
	workspace: string;
	sessionDir: string;
	sessionId: string;
	provider?: string;
	model?: string;
	permissionMode: GatewayPermissionMode;
	env: NodeJS.ProcessEnv;
}

export interface RpcLaunch {
	command: string;
	args: string[];
	env: NodeJS.ProcessEnv;
}

export function assistantText(event: unknown): string | undefined {
	if (typeof event !== "object" || event === null) return undefined;
	const record = event as { type?: unknown; message?: { role?: unknown; content?: unknown } };
	if (record.type !== "message_end" || record.message?.role !== "assistant" || !Array.isArray(record.message.content))
		return undefined;
	const text = record.message.content
		.filter(
			(content): content is { type: "text"; text: string } =>
				typeof content === "object" &&
				content !== null &&
				(content as { type?: unknown }).type === "text" &&
				typeof (content as { text?: unknown }).text === "string",
		)
		.map((content) => content.text)
		.join("\n");
	return text || undefined;
}

/** Dialog methods the coding-agent parks on until the client answers. The rest are fire-and-forget. */
const DIALOG_METHODS = new Set(["confirm", "select", "input", "editor"]);

/**
 * The answer to an `extension_ui_request` that waits for one, or undefined.
 *
 * Matrix has no approval UI yet, so every dialog — permission asks included —
 * is cancelled. Cancelling resolves to each dialog's negative default
 * (`confirm` → not approved), so the agent fails closed and keeps going
 * instead of parking forever on an answer nobody can give.
 */
export function dialogDenial(
	event: unknown,
): { type: "extension_ui_response"; id: string; cancelled: true } | undefined {
	if (typeof event !== "object" || event === null) return undefined;
	const record = event as { type?: unknown; id?: unknown; method?: unknown };
	if (record.type !== "extension_ui_request" || typeof record.id !== "string" || typeof record.method !== "string") {
		return undefined;
	}
	if (!DIALOG_METHODS.has(record.method)) return undefined;
	return { type: "extension_ui_response", id: record.id, cancelled: true };
}

/** Build a child environment deliberately instead of inheriting gateway secrets. */
export function buildRpcLaunch(input: RpcLaunchInput): RpcLaunch {
	const args = [
		input.rpcEntry,
		"--no-attachable",
		"--no-approve",
		"--context-root",
		input.workspace,
		"--session-id",
		input.sessionId,
		"--session-dir",
		input.sessionDir,
	];
	if (input.provider) args.push("--provider", input.provider);
	if (input.model) args.push("--model", input.model);

	const env: NodeJS.ProcessEnv = {
		PATH: input.env.PATH,
		HOME: input.env.HOME,
		LANG: input.env.LANG,
		TERM: input.env.TERM,
		DRAHT_PERMISSION_MODE: input.permissionMode,
	};
	for (const [name, value] of Object.entries(input.env)) {
		if (name.startsWith("DRAHT_CODING_AGENT_") || name.startsWith("OPENAI_") || name.startsWith("ANTHROPIC_")) {
			env[name] = value;
		}
	}
	return { command: process.execPath, args, env };
}
