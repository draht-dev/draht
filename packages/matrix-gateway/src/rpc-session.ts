export interface RpcLaunchInput {
	rpcEntry: string;
	workspace: string;
	sessionDir: string;
	sessionId: string;
	provider?: string;
	model?: string;
	permissionMode: "default" | "auto" | "yolo";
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
	if (record.type !== "message_end" || record.message?.role !== "assistant" || !Array.isArray(record.message.content)) return undefined;
	const text = record.message.content
		.filter((content): content is { type: "text"; text: string } =>
			typeof content === "object" && content !== null && (content as { type?: unknown }).type === "text" && typeof (content as { text?: unknown }).text === "string",
		)
		.map((content) => content.text)
		.join("\n");
	return text || undefined;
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
