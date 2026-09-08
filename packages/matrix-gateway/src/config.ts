export type GatewayPermissionMode = "default" | "auto" | "yolo";

export interface GatewayConfig {
	homeserver: string;
	accessToken: string;
	allowedRooms: Set<string>;
	allowedUsers: Set<string>;
	workspace: string;
	provider?: string;
	model?: string;
	permissionMode: GatewayPermissionMode;
	botMention: string;
	sessionDir: string;
}

const PERMISSION_MODES = new Set<GatewayPermissionMode>(["default", "auto", "yolo"]);

function required(env: NodeJS.ProcessEnv, name: string): string {
	const value = env[name]?.trim();
	if (!value) throw new Error(`${name} must be set`);
	return value;
}

function csv(env: NodeJS.ProcessEnv, name: string): Set<string> {
	const values = required(env, name)
		.split(",")
		.map((value) => value.trim())
		.filter(Boolean);
	if (values.length === 0) throw new Error(`${name} must include at least one value`);
	return new Set(values);
}

export function parseGatewayConfig(env: NodeJS.ProcessEnv): GatewayConfig {
	const permissionMode = (env.DRAHT_PERMISSION_MODE?.trim() || "yolo") as GatewayPermissionMode;
	if (!PERMISSION_MODES.has(permissionMode)) {
		throw new Error(`DRAHT_PERMISSION_MODE must be one of ${[...PERMISSION_MODES].join(", ")}`);
	}

	return {
		homeserver: required(env, "DRAHT_MATRIX_HOMESERVER"),
		accessToken: required(env, "DRAHT_MATRIX_ACCESS_TOKEN"),
		allowedRooms: csv(env, "DRAHT_MATRIX_ALLOWED_ROOMS"),
		allowedUsers: csv(env, "DRAHT_MATRIX_ALLOWED_USERS"),
		workspace: required(env, "DRAHT_CODING_AGENT_WORKSPACE"),
		provider: env.DRAHT_CODING_AGENT_PROVIDER?.trim() || undefined,
		model: env.DRAHT_CODING_AGENT_MODEL?.trim() || undefined,
		permissionMode,
		botMention: env.DRAHT_MATRIX_MENTION?.trim() || "@draht",
		sessionDir: env.DRAHT_MATRIX_SESSION_DIR?.trim() || ".draht-matrix/sessions",
	};
}
