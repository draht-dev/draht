import { describe, expect, it, vi } from "vitest";
import { DrahtMatrixGateway } from "../src/gateway.ts";

describe("DrahtMatrixGateway", () => {
	it("forwards one authorized mention with the mention stripped and replies in its Matrix thread", async () => {
		const run = vi.fn().mockResolvedValue("Implemented and tested it.");
		const reply = vi.fn().mockResolvedValue(undefined);
		const gateway = new DrahtMatrixGateway(
			{
				allowedRooms: new Set(["!work:example.test"]),
				allowedUsers: new Set(["@oskar:example.test"]),
				botMention: "@draht",
			},
			{ run, reply },
		);

		await gateway.handle({
			eventId: "$message",
			roomId: "!work:example.test",
			sender: "@oskar:example.test",
			body: "@draht fix the gateway",
			threadRootId: "$thread",
		});

		expect(run).toHaveBeenCalledWith({
			sessionId: expect.stringMatching(/^matrix-[a-f0-9]{32}$/),
			prompt: "fix the gateway",
		});
		expect(reply).toHaveBeenCalledWith({ roomId: "!work:example.test", threadRootId: "$thread", body: "Implemented and tested it." });
	});

	it("deduplicates Matrix event IDs before invoking the coding agent", async () => {
		const run = vi.fn().mockResolvedValue("Done");
		const reply = vi.fn().mockResolvedValue(undefined);
		const gateway = new DrahtMatrixGateway(
			{ allowedRooms: new Set(["!work:example.test"]), allowedUsers: new Set(["@oskar:example.test"]), botMention: "@draht" },
			{ run, reply },
		);
		const message = { eventId: "$message", roomId: "!work:example.test", sender: "@oskar:example.test", body: "@draht fix it" };

		await gateway.handle(message);
		await gateway.handle(message);

		expect(run).toHaveBeenCalledTimes(1);
		expect(reply).toHaveBeenCalledTimes(1);
	});
});
