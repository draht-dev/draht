/**
 * `DRAHT_ALLOWED_MODELS` on the RPC surface: an unattended client (the Matrix
 * gateway, say) must not be able to pick, list or cycle onto a model the
 * operator left out. Drives the real RPC wire protocol (stdin JSON lines in,
 * stdout JSON lines out) against the faux provider.
 */

import { afterEach, describe, expect, it, vi } from "vitest";
import type { AgentSessionRuntime } from "../src/core/agent-session-runtime.ts";
import { runRpcMode } from "../src/modes/rpc/rpc-mode.ts";
import { createHarness, type Harness } from "./test-harness.ts";

const rpcIo = vi.hoisted(() => ({
	outputLines: [] as string[],
	lineHandler: undefined as ((line: string) => void) | undefined,
}));

vi.mock("../src/core/output-guard.js", () => ({
	flushRawStdout: vi.fn(async () => {}),
	takeOverStdout: vi.fn(),
	waitForRawStdoutBackpressure: vi.fn(async () => {}),
	writeRawStdout: (line: string) => {
		rpcIo.outputLines.push(line);
	},
}));

vi.mock("../src/modes/rpc/jsonl.js", () => ({
	attachJsonlLineReader: vi.fn((_stream: NodeJS.ReadableStream, onLine: (line: string) => void) => {
		rpcIo.lineHandler = onLine;
		return () => {};
	}),
	serializeJsonLine: (value: unknown) => `${JSON.stringify(value)}\n`,
}));

const WAIT_TIMEOUT_MS = 5000;

type Response = { id?: string; type: string; command?: string; success?: boolean; error?: string; data?: unknown };

function responseFor(id: string): Response | undefined {
	return rpcIo.outputLines
		.flatMap((line) => line.split("\n"))
		.filter((line) => line.trim().length > 0)
		.map((line) => JSON.parse(line) as Response)
		.find((line) => line.type === "response" && line.id === id);
}

async function request(command: Record<string, unknown> & { id: string }): Promise<Response> {
	if (!rpcIo.lineHandler) throw new Error("RPC line handler not attached");
	rpcIo.lineHandler(JSON.stringify(command));
	let response: Response | undefined;
	await vi.waitFor(
		() => {
			response = responseFor(command.id);
			expect(response).toBeDefined();
		},
		{ timeout: WAIT_TIMEOUT_MS },
	);
	return response!;
}

describe("RPC model policy (DRAHT_ALLOWED_MODELS)", () => {
	let harness: Harness | undefined;

	afterEach(() => {
		harness?.cleanup();
		harness = undefined;
		rpcIo.outputLines = [];
		rpcIo.lineHandler = undefined;
		vi.unstubAllEnvs();
	});

	async function startRpc(allowedModels: string | undefined): Promise<void> {
		if (allowedModels === undefined) vi.stubEnv("DRAHT_ALLOWED_MODELS", undefined);
		else vi.stubEnv("DRAHT_ALLOWED_MODELS", allowedModels);
		harness = await createHarness();
		const runtimeHost = {
			session: harness.session,
			newSession: vi.fn(async () => ({ cancelled: true })),
			switchSession: vi.fn(async () => ({ cancelled: true })),
			fork: vi.fn(async () => ({ cancelled: true, selectedText: "" })),
			dispose: vi.fn(async () => {}),
			setRebindSession: vi.fn(),
		} as unknown as AgentSessionRuntime;
		void runRpcMode(runtimeHost);
		await vi.waitFor(() => expect(rpcIo.lineHandler).toBeDefined(), { timeout: WAIT_TIMEOUT_MS });
	}

	it("leaves model selection unrestricted when no policy is configured", async () => {
		await startRpc(undefined);

		const listed = await request({ id: "list", type: "get_available_models" });
		expect(listed.success).toBe(true);
		expect((listed.data as { models: Array<{ provider: string; id: string }> }).models).toContainEqual(
			expect.objectContaining({ provider: "faux", id: "faux-1" }),
		);
		expect(await request({ id: "set", type: "set_model", provider: "faux", modelId: "faux-1" })).toMatchObject({
			success: true,
		});
	});

	it("allows a listed model and denies an unlisted one before looking it up", async () => {
		await startRpc("faux/faux-1");

		expect(await request({ id: "ok", type: "set_model", provider: "faux", modelId: "faux-1" })).toMatchObject({
			success: true,
		});
		const denied = await request({ id: "no", type: "set_model", provider: "faux", modelId: "faux-2" });
		expect(denied.success).toBe(false);
		expect(denied.error).toMatch(/denied by DRAHT_ALLOWED_MODELS: faux\/faux-2/);
	});

	it("hides models outside the policy from get_available_models", async () => {
		await startRpc("openai/gpt-5.6");

		const listed = await request({ id: "list", type: "get_available_models" });
		expect(listed.success).toBe(true);
		expect((listed.data as { models: unknown[] }).models).toEqual([]);
	});

	it("disables cycle_model while a policy is configured", async () => {
		await startRpc("faux/faux-1");

		const cycled = await request({ id: "cycle", type: "cycle_model" });
		expect(cycled.success).toBe(false);
		expect(cycled.error).toMatch(/DRAHT_ALLOWED_MODELS/);
	});
});
