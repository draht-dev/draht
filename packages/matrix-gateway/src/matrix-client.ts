import type { MatrixMessage } from "./routing.ts";

interface MatrixClientOptions {
	homeserver: string;
	accessToken: string;
	fetch?: typeof globalThis.fetch;
	random?: () => string;
}

interface MatrixSyncResult {
	nextBatch: string;
	messages: MatrixMessage[];
}

export class MatrixClient {
	private readonly fetch: typeof globalThis.fetch;
	private readonly random: () => string;
	private readonly options: MatrixClientOptions;

	public constructor(options: MatrixClientOptions) {
		this.options = options;
		this.fetch = options.fetch ?? globalThis.fetch;
		this.random = options.random ?? (() => crypto.randomUUID());
	}

	public async sync(since?: string): Promise<MatrixSyncResult> {
		const url = new URL("/_matrix/client/v3/sync", this.options.homeserver);
		url.searchParams.set("timeout", "30000");
		if (since) url.searchParams.set("since", since);
		const response = await this.fetch(url.toString(), { headers: this.headers() });
		const body = await this.json(response);
		const messages: MatrixMessage[] = [];
		const rooms = body.rooms?.join ?? {};
		for (const [roomId, room] of Object.entries(rooms) as Array<[string, any]>) {
			for (const event of room.timeline?.events ?? []) {
				if (event.type !== "m.room.message" || event.content?.msgtype !== "m.text") continue;
				if (
					typeof event.event_id !== "string" ||
					typeof event.sender !== "string" ||
					typeof event.content?.body !== "string"
				)
					continue;
				const relation = event.content["m.relates_to"];
				messages.push({
					eventId: event.event_id,
					roomId,
					sender: event.sender,
					body: event.content.body,
					threadRootId:
						relation?.rel_type === "m.thread" && typeof relation.event_id === "string"
							? relation.event_id
							: undefined,
				});
			}
		}
		if (typeof body.next_batch !== "string") throw new Error("Matrix sync response omitted next_batch");
		return { nextBatch: body.next_batch, messages };
	}

	public async reply(input: { roomId: string; threadRootId?: string; body: string }): Promise<void> {
		const txnId = this.random();
		const url = new URL(
			`/_matrix/client/v3/rooms/${encodeURIComponent(input.roomId)}/send/m.room.message/${encodeURIComponent(txnId)}`,
			this.options.homeserver,
		);
		const content: Record<string, unknown> = { msgtype: "m.text", body: input.body };
		if (input.threadRootId) {
			content["m.relates_to"] = {
				rel_type: "m.thread",
				event_id: input.threadRootId,
				is_falling_back: true,
				"m.in_reply_to": { event_id: input.threadRootId },
			};
		}
		const response = await this.fetch(url.toString(), {
			method: "PUT",
			headers: { ...this.headers(), "Content-Type": "application/json" },
			body: JSON.stringify(content),
		});
		await this.json(response);
	}

	private headers(): HeadersInit {
		return { Authorization: `Bearer ${this.options.accessToken}` };
	}

	private async json(response: Response): Promise<any> {
		const body = await response.json().catch(() => undefined);
		if (!response.ok) throw new Error(`Matrix request failed (${response.status}): ${JSON.stringify(body)}`);
		return body;
	}
}
