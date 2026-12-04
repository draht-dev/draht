import { describe, expect, it } from "vitest";
import { PERMISSION_MODES } from "../../coding-agent/src/core/multi-agent/permission-gate.ts";
import { GATEWAY_PERMISSION_MODES, parseGatewayConfig } from "../src/config.ts";

const REQUIRED = {
	DRAHT_MATRIX_HOMESERVER: "https://matrix.example.test",
	DRAHT_MATRIX_ACCESS_TOKEN: "matrix-token",
	DRAHT_MATRIX_ALLOWED_ROOMS: "!work:example.test",
	DRAHT_MATRIX_ALLOWED_USERS: "@oskar:example.test",
	DRAHT_CODING_AGENT_WORKSPACE: "/workspace",
};

describe("parseGatewayConfig", () => {
	it("reads a fixed workspace, the configured model and the allowlists", () => {
		const config = parseGatewayConfig({
			...REQUIRED,
			DRAHT_MATRIX_ALLOWED_ROOMS: "!work:example.test, !ops:example.test",
			DRAHT_CODING_AGENT_WORKSPACE: "/srv/work/draht/draht-mono",
			DRAHT_CODING_AGENT_PROVIDER: "openai",
			DRAHT_CODING_AGENT_MODEL: "gpt-5.6",
		});

		expect(config).toMatchObject({
			homeserver: "https://matrix.example.test",
			allowedRooms: new Set(["!work:example.test", "!ops:example.test"]),
			allowedUsers: new Set(["@oskar:example.test"]),
			workspace: "/srv/work/draht/draht-mono",
			provider: "openai",
			model: "gpt-5.6",
			botMention: "@draht",
		});
	});

	it("defaults to the approval-required supervised mode when no permission mode is configured", () => {
		expect(parseGatewayConfig(REQUIRED).permissionMode).toBe("supervised");
		expect(parseGatewayConfig({ ...REQUIRED, DRAHT_PERMISSION_MODE: "  " }).permissionMode).toBe("supervised");
	});

	it.each(["ask", "auto", "yolo"] as const)("accepts %s only as an explicit operator opt-in", (mode) => {
		expect(parseGatewayConfig({ ...REQUIRED, DRAHT_PERMISSION_MODE: mode }).permissionMode).toBe(mode);
		expect(parseGatewayConfig({ ...REQUIRED, DRAHT_PERMISSION_MODE: ` ${mode.toUpperCase()} ` }).permissionMode).toBe(
			mode,
		);
	});

	it("offers exactly the modes the coding-agent accepts, so none is silently reinterpreted by the child", () => {
		expect(GATEWAY_PERMISSION_MODES).toEqual(PERMISSION_MODES);
	});

	it("rejects a missing allowlist rather than accepting every room or sender", () => {
		const { DRAHT_MATRIX_ALLOWED_ROOMS: _rooms, ...withoutRooms } = REQUIRED;
		expect(() => parseGatewayConfig(withoutRooms)).toThrow(/DRAHT_MATRIX_ALLOWED_ROOMS/);
		const { DRAHT_MATRIX_ALLOWED_USERS: _users, ...withoutUsers } = REQUIRED;
		expect(() => parseGatewayConfig(withoutUsers)).toThrow(/DRAHT_MATRIX_ALLOWED_USERS/);
		expect(() => parseGatewayConfig({ ...REQUIRED, DRAHT_MATRIX_ALLOWED_USERS: " , " })).toThrow(
			/DRAHT_MATRIX_ALLOWED_USERS/,
		);
	});

	it.each(["unbounded", "default"])("rejects %s instead of falling back to some mode", (mode) => {
		expect(() => parseGatewayConfig({ ...REQUIRED, DRAHT_PERMISSION_MODE: mode })).toThrow(/DRAHT_PERMISSION_MODE/);
	});
});
