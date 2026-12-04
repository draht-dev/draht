import { describe, expect, it, vi } from "vitest";
import { MatrixClient } from "../src/matrix-client.ts";

describe("MatrixClient", () => {
	it("reads text timeline events and carries the native Matrix thread root", async () => {
		const fetch = vi.fn().mockResolvedValue(
			new Response(
				JSON.stringify({
					next_batch: "s1",
					rooms: {
						join: {
							"!work:example.test": {
								timeline: {
									events: [
										{
											event_id: "$message",
											sender: "@oskar:example.test",
											type: "m.room.message",
											content: {
												msgtype: "m.text",
												body: "@draht fix it",
												"m.relates_to": { rel_type: "m.thread", event_id: "$root" },
											},
										},
									],
								},
							},
						},
					},
				}),
				{ status: 200 },
			),
		);
		const client = new MatrixClient({ homeserver: "https://matrix.example.test", accessToken: "token", fetch });

		const sync = await client.sync();

		expect(sync).toEqual({
			nextBatch: "s1",
			messages: [
				{
					eventId: "$message",
					roomId: "!work:example.test",
					sender: "@oskar:example.test",
					body: "@draht fix it",
					threadRootId: "$root",
				},
			],
		});
		expect(fetch).toHaveBeenCalledWith(
			expect.stringContaining("/_matrix/client/v3/sync"),
			expect.objectContaining({ headers: { Authorization: "Bearer token" } }),
		);
	});

	it("sends replies into the originating native Matrix thread", async () => {
		const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ event_id: "$reply" }), { status: 200 }));
		const client = new MatrixClient({
			homeserver: "https://matrix.example.test",
			accessToken: "token",
			fetch,
			random: () => "tx1",
		});

		await client.reply({ roomId: "!work:example.test", threadRootId: "$root", body: "Done" });

		expect(fetch).toHaveBeenCalledWith(
			"https://matrix.example.test/_matrix/client/v3/rooms/!work%3Aexample.test/send/m.room.message/tx1",
			expect.objectContaining({
				method: "PUT",
				body: JSON.stringify({
					msgtype: "m.text",
					body: "Done",
					"m.relates_to": {
						rel_type: "m.thread",
						event_id: "$root",
						is_falling_back: true,
						"m.in_reply_to": { event_id: "$root" },
					},
				}),
			}),
		);
	});
});
