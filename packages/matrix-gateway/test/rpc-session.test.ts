import { describe, expect, it } from "vitest";
import { assistantText, buildRpcLaunch, dialogDenial } from "../src/rpc-session.ts";

describe("buildRpcLaunch", () => {
	it("starts an isolated coding-agent RPC child in the configured workspace and never forwards Matrix credentials", () => {
		const launch = buildRpcLaunch({
			rpcEntry: "/opt/draht/rpc-entry.js",
			workspace: "/srv/work/draht/draht-mono",
			sessionDir: "/var/lib/draht-matrix/sessions",
			sessionId: "matrix-0123456789abcdef0123456789abcdef",
			provider: "openai",
			model: "gpt-5.6",
			permissionMode: "supervised",
			env: {
				PATH: "/run/current-system/sw/bin",
				HOME: "/var/lib/draht-matrix",
				DRAHT_MATRIX_ACCESS_TOKEN: "must-not-leak",
			},
		});
		expect(launch.command).toBe(process.execPath);
		expect(launch.args).toEqual([
			"/opt/draht/rpc-entry.js",
			"--no-attachable",
			"--no-approve",
			"--context-root",
			"/srv/work/draht/draht-mono",
			"--session-id",
			"matrix-0123456789abcdef0123456789abcdef",
			"--session-dir",
			"/var/lib/draht-matrix/sessions",
			"--provider",
			"openai",
			"--model",
			"gpt-5.6",
		]);
		expect(launch.env).toMatchObject({
			PATH: "/run/current-system/sw/bin",
			HOME: "/var/lib/draht-matrix",
			DRAHT_PERMISSION_MODE: "supervised",
		});
		expect(launch.env.DRAHT_MATRIX_ACCESS_TOKEN).toBeUndefined();
	});
});

describe("assistantText", () => {
	it("extracts only text content from a finalized assistant event", () => {
		expect(
			assistantText({
				type: "message_end",
				message: {
					role: "assistant",
					content: [
						{ type: "text", text: "First" },
						{ type: "image", data: "ignored" },
						{ type: "text", text: "Second" },
					],
				},
			}),
		).toBe("First\nSecond");
	});
	it("ignores non-assistant and malformed events", () => {
		expect(
			assistantText({ type: "message_end", message: { role: "user", content: [{ type: "text", text: "No" }] } }),
		).toBeUndefined();
		expect(assistantText({ type: "agent_settled" })).toBeUndefined();
	});
});

describe("dialogDenial", () => {
	it.each(["confirm", "select", "input", "editor"])(
		"cancels a %s request so the agent fails closed instead of waiting",
		(method) => {
			expect(dialogDenial({ type: "extension_ui_request", id: "ask-1", method, title: "Allow bash?" })).toEqual({
				type: "extension_ui_response",
				id: "ask-1",
				cancelled: true,
			});
		},
	);

	it("leaves fire-and-forget UI events and everything else unanswered", () => {
		expect(
			dialogDenial({ type: "extension_ui_request", id: "n-1", method: "notify", message: "hi" }),
		).toBeUndefined();
		expect(dialogDenial({ type: "extension_ui_request", id: "s-1", method: "setStatus" })).toBeUndefined();
		expect(dialogDenial({ type: "message_end", id: "x", method: "confirm" })).toBeUndefined();
		expect(dialogDenial({ type: "extension_ui_request", method: "confirm" })).toBeUndefined();
		expect(dialogDenial(null)).toBeUndefined();
	});
});
