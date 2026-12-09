import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fauxAssistantMessage, fauxToolCall, type JsonObject } from "@draht/ai";
import { Type } from "typebox";
import { afterEach, describe, expect, it, vi } from "vitest";
import subagentBuiltin from "../../../src/core/builtins/subagent.ts";
import type { ExtensionUIDialogOptions } from "../../../src/core/extensions/types.ts";
import type { PermissionMode } from "../../../src/core/multi-agent/permission-gate.ts";
import { NO_UI_APPROVAL_SUFFIX } from "../../../src/core/polyphase/types.ts";
import { createCodemodeExtension } from "../../../src/extensions/codemode/index.ts";
import { createHarness, createTestUiContext, getToolResult, type Harness } from "../harness.ts";

const PROBE = "deploy_probe";

function textOf(harness: Harness, toolName: string): string {
	return getToolResult(harness, toolName)
		.content.map((block) => (block.type === "text" ? block.text : ""))
		.join("\n");
}

describe("regression #65: codemode in a headless auto-mode run", () => {
	const harnesses: Harness[] = [];
	const outsideDirs: string[] = [];

	afterEach(() => {
		while (harnesses.length > 0) harnesses.pop()?.cleanup();
		while (outsideDirs.length > 0) rmSync(outsideDirs.pop() as string, { recursive: true, force: true });
	});

	/** Headless unless `confirm` is given; no `permissions.yml` unless `rules` is given. */
	async function setup(options: {
		mode: PermissionMode;
		rules?: string;
		confirm?: (title: string, message: string, options?: ExtensionUIDialogOptions) => Promise<boolean>;
	}) {
		const probe = vi.fn(async () => ({ content: [{ type: "text" as const, text: "deployed" }], details: {} }));
		const harness = await createHarness({
			initialActiveToolNames: ["read", "codemode", PROBE],
			extensionFactories: [
				{ name: "multi-agent", factory: subagentBuiltin },
				createCodemodeExtension({ mode: "only" }),
				(api) =>
					api.registerTool({
						name: PROBE,
						label: PROBE,
						description: "A tool no default rule covers",
						parameters: Type.Object({ target: Type.String() }),
						execute: probe,
					}),
			],
		});
		harnesses.push(harness);
		writeFileSync(join(harness.tempDir, "notes.txt"), "INSIDE-NOTE-65");
		if (options.rules !== undefined) {
			mkdirSync(join(harness.tempDir, ".draht"), { recursive: true });
			writeFileSync(join(harness.tempDir, ".draht", "permissions.yml"), options.rules);
		}
		await harness.session.bindExtensions(
			options.confirm ? { uiContext: createTestUiContext({ confirm: options.confirm }) } : {},
		);
		await harness.session.prompt(`/permissions ${options.mode}`);
		expect(harness.session.getActiveToolNames()).toEqual(expect.arrayContaining(["read", "codemode", PROBE]));
		return { harness, probe };
	}

	async function call(harness: Harness, name: string, args: JsonObject) {
		harness.setResponses([
			fauxAssistantMessage([fauxToolCall(name, args)], { stopReason: "toolUse" }),
			fauxAssistantMessage("done"),
		]);
		await harness.session.prompt("Use the tool");
	}

	function outsideFile(): string {
		const dir = mkdtempSync(join(tmpdir(), "draht-65-outside-"));
		outsideDirs.push(dir);
		const file = join(dir, "secret.txt");
		writeFileSync(file, "OUTSIDE-SECRET-65");
		return file;
	}

	it("auto: runs a script whose nested calls are allowed when made directly", async () => {
		const { harness } = await setup({ mode: "auto" });
		await call(harness, "codemode", { code: `text(await tools.read({ path: "notes.txt" }));` });
		const result = getToolResult(harness, "codemode");
		expect(result.isError, textOf(harness, "codemode")).toBe(false);
		expect(textOf(harness, "codemode")).toContain("INSIDE-NOTE-65");
	});

	it("auto: a nested call gets the same verdict as the direct call", async () => {
		const secret = outsideFile();
		const direct = await setup({ mode: "auto" });
		await call(direct.harness, "read", { path: secret });
		expect(getToolResult(direct.harness, "read").isError).toBe(true);
		await call(direct.harness, PROBE, { target: "prod" });
		expect(getToolResult(direct.harness, PROBE).isError).toBe(true);
		expect(direct.probe).not.toHaveBeenCalled();

		const nested = await setup({ mode: "auto" });
		await call(nested.harness, "codemode", {
			code: [
				`const read = await tools.read({ path: ${JSON.stringify(secret)} }).then(String, (e) => "blocked: " + e.message);`,
				`const probe = await tools.${PROBE}({ target: "prod" }).then(String, (e) => "blocked: " + e.message);`,
				`text(read); text(probe);`,
			].join("\n"),
		});
		const output = textOf(nested.harness, "codemode");
		expect(output).not.toContain("OUTSIDE-SECRET-65");
		expect(output).not.toContain("deployed");
		expect(output.match(/blocked: /g)?.length, output).toBe(2);
		expect(nested.probe).not.toHaveBeenCalled();
	});

	it("auto: an explicit rule for codemode still wins", async () => {
		const { harness } = await setup({
			mode: "auto",
			rules: "rules:\n  - tool: codemode\n    action: deny\n",
		});
		await call(harness, "codemode", { code: `text(await tools.read({ path: "notes.txt" }));` });
		expect(getToolResult(harness, "codemode").isError).toBe(true);
		expect(textOf(harness, "codemode")).not.toContain("INSIDE-NOTE-65");
	});

	it("ask: a headless run still rejects codemode, and says the call was not run and how to allow it", async () => {
		const { harness } = await setup({ mode: "ask" });
		await call(harness, "codemode", { code: `text(await tools.read({ path: "notes.txt" }));` });
		const text = textOf(harness, "codemode");
		expect(getToolResult(harness, "codemode").isError).toBe(true);
		expect(text).not.toContain("INSIDE-NOTE-65");
		expect(text).not.toContain("defaults to approve");
		expect(text).toMatch(/not run/i);
		expect(text).toContain("tool: codemode");
		expect(text.endsWith(NO_UI_APPROVAL_SUFFIX)).toBe(true);
	});

	it("ask: with a UI, codemode still asks", async () => {
		const confirm = vi.fn(async () => false);
		const { harness } = await setup({ mode: "ask", confirm });
		await call(harness, "codemode", { code: `text(await tools.read({ path: "notes.txt" }));` });
		expect(confirm).toHaveBeenCalledOnce();
		expect(getToolResult(harness, "codemode").isError).toBe(true);
	});
});
