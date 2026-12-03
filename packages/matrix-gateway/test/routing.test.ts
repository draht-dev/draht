import { describe, expect, it } from "vitest";
import { isAuthorizedMention, toSafeSessionId } from "../src/routing.ts";

describe("Matrix routing", () => {
	const policy = {
		allowedRooms: new Set(["!work:example.test"]),
		allowedUsers: new Set(["@oskar:example.test"]),
		botMention: "@draht",
	};

	it("only routes an authorized @draht mention from the configured room and sender", () => {
		expect(
			isAuthorizedMention(
				{
					eventId: "$event",
					roomId: "!work:example.test",
					sender: "@oskar:example.test",
					body: "@draht fix the failing test",
					threadRootId: "$root",
				},
				policy,
			),
		).toBe(true);
		expect(
			isAuthorizedMention(
				{ eventId: "$event", roomId: "!other:example.test", sender: "@oskar:example.test", body: "@draht hi" },
				policy,
			),
		).toBe(false);
		expect(
			isAuthorizedMention(
				{ eventId: "$event", roomId: "!work:example.test", sender: "@other:example.test", body: "@draht hi" },
				policy,
			),
		).toBe(false);
		expect(
			isAuthorizedMention(
				{ eventId: "$event", roomId: "!work:example.test", sender: "@oskar:example.test", body: "hello draht" },
				policy,
			),
		).toBe(false);
	});

	it("creates a stable coding-agent-safe ID without exposing Matrix identifiers", () => {
		const id = toSafeSessionId("!work:example.test", "$root");
		expect(id).toMatch(/^matrix-[a-f0-9]{32}$/);
		expect(id).toBe(toSafeSessionId("!work:example.test", "$root"));
		expect(id).not.toContain("work");
	});
});
