import { formatUserAgent } from "@draht/ai";

/** draht's `User-Agent` for its own requests, ending in its client token `draht-coding-agent`. */
export function getDrahtUserAgent(version: string): string {
	return formatUserAgent({ userAgent: "detailed", version, client: "draht-coding-agent" });
}
