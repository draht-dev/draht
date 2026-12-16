import { type ClientIdentity, DRAHT_ATTRIBUTION } from "@draht/ai";
import { VERSION } from "../config.ts";

/**
 * How draht's requests identify it to providers: a detailed `User-Agent` with draht's version, and attribution to draht as a
 * CLI agent.
 */
export function getClientIdentity(): ClientIdentity {
	return {
		userAgent: "detailed",
		version: VERSION,
		client: "draht-coding-agent",
		attribution: DRAHT_ATTRIBUTION,
	};
}
