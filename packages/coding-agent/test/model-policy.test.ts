import { describe, expect, it } from "vitest";
import { allowsModel, parseModelAllowlist } from "../src/core/model-policy.ts";

describe("model policy", () => {
	it("defaults to unrestricted model selection when no operator policy is configured", () => {
		const policy = parseModelAllowlist(undefined);
		expect(allowsModel(policy, "openai", "gpt-5.6")).toBe(true);
	});

	it("allows only exact configured provider/model references", () => {
		const policy = parseModelAllowlist("openai/gpt-5.6,anthropic/claude-sonnet-4-5");
		expect(allowsModel(policy, "openai", "gpt-5.6")).toBe(true);
		expect(allowsModel(policy, "openai", "gpt-5.6-mini")).toBe(false);
		expect(allowsModel(policy, "anthropic", "claude-sonnet-4-5")).toBe(true);
	});

	it("rejects malformed policy entries rather than silently widening access", () => {
		expect(() => parseModelAllowlist("gpt-5.6")).toThrow(/provider\/model/);
	});
});
