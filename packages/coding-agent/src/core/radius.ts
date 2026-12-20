import type { Api, Model, ProviderResponse } from "@draht/ai";
import { DEFAULT_RADIUS_GATEWAY, normalizeRadiusGatewayUrl } from "@draht/ai/providers/radius-config";
import type { AgentSession } from "./agent-session.ts";

export const RADIUS_PROVIDER_ID = "radius";
export const ENV_RADIUS_GATEWAY = "DRAHT_RADIUS_GATEWAY";
/** MCP endpoint of the gateway the built-in Radius provider signs in to. */
export const RADIUS_MCP_URL = `${normalizeRadiusGatewayUrl(DEFAULT_RADIUS_GATEWAY)}/mcp`;

type CreditPool = "plan" | "payg";

// Only the latest observed HTTP 2xx response counts. Requests that bypass onResponse
// (such as WebSocket requests) neither replace the label nor break a warning sequence.
const lastPool = new WeakMap<AgentSession, { provider: string; modelId: string; pool: CreditPool }>();

export function handleRadiusBillingResponse(
	session: AgentSession,
	model: Model<Api>,
	response: ProviderResponse,
): string | undefined {
	const pool = model.api === "pi-messages" ? response.headers["x-radius-credit-pool"] : undefined;
	// Other providers and BYOK routes don't report a Radius credit pool.
	if (pool !== "plan" && pool !== "payg") {
		lastPool.delete(session);
		return;
	}

	const previous = getRadiusCreditPool(session, model);
	lastPool.set(session, { provider: model.provider, modelId: model.id, pool });
	if (previous === "plan" && pool === "payg") {
		return "Your Radius membership credits have been used up. This model is now using pay-as-you-go credits.";
	}
	return undefined;
}

export function getRadiusCreditPool(session: AgentSession, model: Model<Api>): CreditPool | undefined {
	if (model.api !== "pi-messages") return undefined;
	const last = lastPool.get(session);
	return last?.provider === model.provider && last.modelId === model.id ? last.pool : undefined;
}

/** Radius gateway origin, honoring the `DRAHT_RADIUS_GATEWAY` override. */
export function getRadiusGatewayUrl(): string {
	return normalizeRadiusGatewayUrl(process.env[ENV_RADIUS_GATEWAY] ?? DEFAULT_RADIUS_GATEWAY);
}

/** draht's own bug report intake; independent of the Radius model provider's gateway. */
export const DEFAULT_BUG_REPORT_GATEWAY = "https://radius.draht.dev";
export const ENV_BUG_REPORT_GATEWAY = "DRAHT_BUG_REPORT_GATEWAY";

/**
 * Gateway that accepts `/bug` uploads, honoring the `DRAHT_BUG_REPORT_GATEWAY` override.
 *
 * Bug reports go to the draht maintainers' own intake, not the Radius model provider's gateway:
 * configuring a Radius provider must never redirect bug reports to radius.pi.dev.
 */
export function getBugReportGatewayUrl(): string {
	const configured = process.env[ENV_BUG_REPORT_GATEWAY]?.trim();
	return normalizeRadiusGatewayUrl(configured || DEFAULT_BUG_REPORT_GATEWAY);
}
