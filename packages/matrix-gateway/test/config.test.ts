import { describe, expect, it } from "vitest";
import { parseGatewayConfig } from "../src/config.ts";

describe("parseGatewayConfig", () => {
	it("accepts an explicit fixed workspace, YOLO mode, and configured model", () => {
		const config = parseGatewayConfig({
			DRAHT_MATRIX_HOMESERVER: "https://matrix.example.test",
			DRAHT_MATRIX_ACCESS_TOKEN: "matrix-token",
			DRAHT_MATRIX_ALLOWED_ROOMS: "!work:example.test",
			DRAHT_MATRIX_ALLOWED_USERS: "@oskar:example.test",
			DRAHT_CODING_AGENT_WORKSPACE: "/srv/work/draht/draht-mono",
			DRAHT_CODING_AGENT_PROVIDER: "openai",
			DRAHT_CODING_AGENT_MODEL: "gpt-5.6",
			DRAHT_PERMISSION_MODE: "yolo",
		});

		expect(config).toMatchObject({
			homeserver: "https://matrix.example.test",
			allowedRooms: new Set(["!work:example.test"]),
			allowedUsers: new Set(["@oskar:example.test"]),
			workspace: "/srv/work/draht/draht-mono",
			provider: "openai",
			model: "gpt-5.6",
			permissionMode: "yolo",
			botMention: "@draht",
		});
	});

	it("rejects a missing allowlist rather than accepting every room or sender", () => {
		expect(() =>
			parseGatewayConfig({
				DRAHT_MATRIX_HOMESERVER: "https://matrix.example.test",
				DRAHT_MATRIX_ACCESS_TOKEN: "matrix-token",
				DRAHT_CODING_AGENT_WORKSPACE: "/workspace",
			}),
		).toThrow(/DRAHT_MATRIX_ALLOWED_ROOMS/);
	});

	it("rejects a permission mode outside the coding-agent contract", () => {
		expect(() =>
			parseGatewayConfig({
				DRAHT_MATRIX_HOMESERVER: "https://matrix.example.test",
				DRAHT_MATRIX_ACCESS_TOKEN: "matrix-token",
				DRAHT_MATRIX_ALLOWED_ROOMS: "!work:example.test",
				DRAHT_MATRIX_ALLOWED_USERS: "@oskar:example.test",
				DRAHT_CODING_AGENT_WORKSPACE: "/workspace",
				DRAHT_PERMISSION_MODE: "unbounded",
			}),
		).toThrow(/DRAHT_PERMISSION_MODE/);
	});
});
