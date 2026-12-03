/**
 * The coding-agent's session permission modes, strictest first (mirrors
 * `PERMISSION_MODES` in `@draht/coding-agent`'s permission gate):
 *
 * - `supervised`: shell commands AND file writes/edits need approval.
 * - `ask`: shell commands need approval.
 * - `auto`: shell commands run unless they trip the built-in danger filter.
 * - `yolo`: nothing asks; only explicit `deny` rules in permissions.yml still block.
 *
 * A Matrix room has no approval UI yet, so the runner denies every approval
 * request. Under the default `supervised` the agent can read and answer but
 * cannot run commands or change files. `ask`, `auto` and `yolo` are
 * operator opt-ins via `DRAHT_PERMISSION_MODE`.
 */
export const GATEWAY_PERMISSION_MODES = ["supervised", "ask", "auto", "yolo"] as const;

export type GatewayPermissionMode = (typeof GATEWAY_PERMISSION_MODES)[number];

/** Approval-required and the strictest mode: anything broader must be configured explicitly. */
export const DEFAULT_GATEWAY_PERMISSION_MODE: GatewayPermissionMode = "supervised";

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

function isGatewayPermissionMode(value: string): value is GatewayPermissionMode {
	return (GATEWAY_PERMISSION_MODES as readonly string[]).includes(value);
}

/**
 * Unset or blank means the default. An unknown value is an error rather than a
 * fallback, so a typo in a broader opt-in fails loudly at startup.
 */
export function parsePermissionMode(value: string | undefined): GatewayPermissionMode {
	const normalized = value?.trim().toLowerCase() ?? "";
	if (normalized === "") return DEFAULT_GATEWAY_PERMISSION_MODE;
	if (!isGatewayPermissionMode(normalized)) {
		throw new Error(`DRAHT_PERMISSION_MODE must be one of ${GATEWAY_PERMISSION_MODES.join(", ")}`);
	}
	return normalized;
}

export function parseGatewayConfig(env: NodeJS.ProcessEnv): GatewayConfig {
	return {
		homeserver: required(env, "DRAHT_MATRIX_HOMESERVER"),
		accessToken: required(env, "DRAHT_MATRIX_ACCESS_TOKEN"),
		allowedRooms: csv(env, "DRAHT_MATRIX_ALLOWED_ROOMS"),
		allowedUsers: csv(env, "DRAHT_MATRIX_ALLOWED_USERS"),
		workspace: required(env, "DRAHT_CODING_AGENT_WORKSPACE"),
		provider: env.DRAHT_CODING_AGENT_PROVIDER?.trim() || undefined,
		model: env.DRAHT_CODING_AGENT_MODEL?.trim() || undefined,
		permissionMode: parsePermissionMode(env.DRAHT_PERMISSION_MODE),
		botMention: env.DRAHT_MATRIX_MENTION?.trim() || "@draht",
		sessionDir: env.DRAHT_MATRIX_SESSION_DIR?.trim() || ".draht-matrix/sessions",
	};
}
