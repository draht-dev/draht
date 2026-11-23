import type { Channel, ChannelConfig, OutboundMessage } from "../types.ts";
import { renderText } from "./text.ts";

/** Slack treats & < > as control characters (links, mentions); model-written text must not use them. */
function escapeSlack(text: string): string {
	return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

/** Send-only: incoming webhooks cannot receive. The URL is the secret and never appears in errors. */
export class SlackChannel implements Channel {
	readonly id: string;
	readonly config: ChannelConfig;
	private readonly url: string;
	private readonly fetchImpl: typeof fetch;

	constructor(config: ChannelConfig, url: string, fetchImpl: typeof fetch = fetch) {
		this.id = config.id;
		this.config = config;
		this.url = url;
		this.fetchImpl = fetchImpl;
	}

	async send(msg: OutboundMessage): Promise<void> {
		let res: Response;
		try {
			res = await this.fetchImpl(this.url, {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({ text: escapeSlack(renderText(msg)) }),
			});
		} catch (err) {
			throw new Error(
				`slack channel ${this.id}: request failed: ${(err as Error).message.replaceAll(this.url, "[webhook]")}`,
			);
		}
		if (!res.ok) throw new Error(`slack channel ${this.id}: HTTP ${res.status}`);
	}
}
