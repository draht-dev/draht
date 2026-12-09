import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { access } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fauxAssistantMessage, fauxToolCall } from "@draht/ai";
import type { ToolResultMessage } from "@draht/ai/compat";
import { afterAll, afterEach, describe, expect, it } from "vitest";
import { createReadTool, type ReadOperations, type ReadToolOutput } from "../../../src/core/tools/read.ts";
import { createCodemodeExtension } from "../../../src/extensions/codemode/index.ts";
import { createHarness, getToolResult, type Harness } from "../harness.ts";

/** The read tool's limit for what scripts get. */
const SCRIPT_LIMIT = 16 * 1024 * 1024;

/** About 145 KB over 3001 lines, as the access log in #66: past both of read's model-facing caps. */
function accessLog(): string {
	const lines = ["ts method path status ms"];
	for (let i = 1; i <= 3000; i++) {
		lines.push(`2026-12-09T00:00:${String(i % 60).padStart(2, "0")}Z GET /api/v1/items/${i % 7} 200 ${i}`);
	}
	return lines.join("\n");
}

/** Lines of 1 KiB, about 17 MiB in all: past the script limit. */
function overLimitFile(): string {
	const lines: string[] = [];
	for (let i = 0; i < 17 * 1024; i++) lines.push(`${String(i).padStart(6, "0")} ${"x".repeat(1016)}`);
	return `${lines.join("\n")}\n`;
}

describe("#66 codemode read is never silently truncated", () => {
	const harnesses: Harness[] = [];

	afterEach(() => {
		while (harnesses.length > 0) harnesses.pop()?.cleanup();
	});

	async function run(code: string, files: Record<string, string>): Promise<string> {
		const harness = await createHarness({
			initialActiveToolNames: ["codemode", "read"],
			extensionFactories: [createCodemodeExtension()],
		});
		harnesses.push(harness);
		for (const [name, content] of Object.entries(files)) writeFileSync(join(harness.tempDir, name), content);
		harness.setResponses([
			fauxAssistantMessage([fauxToolCall("codemode", { code })], { stopReason: "toolUse" }),
			fauxAssistantMessage("done"),
		]);
		await harness.session.prompt("go");
		const result: ToolResultMessage = getToolResult(harness, "codemode");
		expect(result.isError).toBe(false);
		return result.content
			.slice(1)
			.map((block) => (block.type === "text" ? block.text : `<${block.type}>`))
			.join("\n");
	}

	it("gives a script the whole file past the model's 2000-line and 50 KB caps", async () => {
		const log = accessLog();
		expect(Buffer.byteLength(log)).toBeGreaterThan(100 * 1024);
		const out = await run(
			'const r = await tools.read({ path: "access.log" });\nreturn JSON.stringify([typeof r, r.split("\\n").length, r.endsWith("200 3000")]);',
			{ "access.log": log },
		);
		expect(out).toBe('["string",3001,true]');
	});

	it("gives a script exactly the lines offset and limit select, without continuation notes", async () => {
		const out = await run('return JSON.stringify(await tools.read({ path: "access.log", offset: 2, limit: 2 }));', {
			"access.log": accessLog(),
		});
		expect(out).toBe(
			JSON.stringify(
				"2026-12-09T00:00:01Z GET /api/v1/items/1 200 1\n2026-12-09T00:00:02Z GET /api/v1/items/2 200 2",
			),
		);
	});

	it("resolves to a partial block past the script limit, and a script reading on gets the whole file", async () => {
		const file = overLimitFile();
		const out = await run(
			[
				'let r = await tools.read({ path: "big.txt" });',
				"const first = typeof r === 'string' ? 'string' : r.type;",
				"let text = '';",
				"let reads = 1;",
				"while (typeof r !== 'string') {",
				"  text += r.text + '\\n';",
				"  r = await tools.read({ path: 'big.txt', offset: r.next_offset });",
				"  reads++;",
				"}",
				"text += r;",
				"return JSON.stringify([first, reads, text.length]);",
			].join("\n"),
			{ "big.txt": file },
		);
		expect(out).toBe(JSON.stringify(["partial", 2, file.length]));
	}, 60_000);
});

describe("#66 read's structured result for programmatic callers", () => {
	const dir = mkdtempSync(join(tmpdir(), "draht-66-"));
	afterAll(() => rmSync(dir, { recursive: true, force: true }));

	// Without createReadStream, the read tool loads the whole file instead of streaming it.
	const bufferOps: ReadOperations = {
		readFile: async (path) => readFileSync(path),
		access: (path) => access(path),
	};
	const modes = [
		{ name: "streamed", operations: undefined },
		{ name: "loaded whole", operations: bufferOps },
	];

	async function read(
		operations: ReadOperations | undefined,
		args: { path: string; offset?: number; limit?: number },
	): Promise<{ text: string; structured: ReadToolOutput }> {
		const result = await createReadTool(dir, { operations }).execute("call", args);
		const block = result.content[0];
		// The read tool's outputSchema is ReadToolOutput.
		return { text: block?.type === "text" ? block.text : "", structured: result.structuredContent as ReadToolOutput };
	}

	for (const { name, operations } of modes) {
		it(`keeps the model's capped text and gives the whole selection to scripts (${name})`, async () => {
			const log = accessLog();
			writeFileSync(join(dir, "access.log"), log);
			const { text, structured } = await read(operations, { path: "access.log" });
			expect(text).toMatch(/\n\n\[Showing lines 1-\d+ of 3001 \(50\.0KB limit\)\. Use offset=\d+ to continue\.\]$/);
			expect(structured).toBe(log);
		});

		it(`marks a selection past the script limit as partial, with whole lines and the offset to read on (${name})`, async () => {
			const file = overLimitFile();
			writeFileSync(join(dir, "big.txt"), file);
			const lines = file.split("\n");
			const { structured } = await read(operations, { path: "big.txt", offset: 3 });
			if (typeof structured === "string" || structured.type !== "partial")
				throw new Error("expected a partial block");
			const kept = structured.text.split("\n");
			expect(Buffer.byteLength(structured.text)).toBeLessThanOrEqual(SCRIPT_LIMIT);
			expect(kept).toEqual(lines.slice(2, 2 + kept.length));
			expect(structured.next_offset).toBe(3 + kept.length);
			expect(structured.total_lines).toBe(lines.length);
			expect(structured.note).toBe(
				`Showing lines 3-${2 + kept.length} of ${lines.length}: the rest is over the 16.0MB limit. Read on with offset=${structured.next_offset}.`,
			);
		});

		it(`cuts a first line that alone is past the script limit at a character boundary (${name})`, async () => {
			// Two-byte characters with the limit falling inside one of them.
			const long = `a${"é".repeat(SCRIPT_LIMIT / 2)}`;
			writeFileSync(join(dir, "long.txt"), `${long}\nnext`);
			const { structured } = await read(operations, { path: "long.txt" });
			if (typeof structured === "string" || structured.type !== "partial")
				throw new Error("expected a partial block");
			expect(structured.text).toBe(long.slice(0, SCRIPT_LIMIT / 2));
			expect(structured.next_offset).toBe(2);
			expect(structured.total_lines).toBe(2);
			expect(structured.note).toBe(
				"Line 1 is 16.0MB, over the 16.0MB limit: text holds its start. Read on with offset=2.",
			);
		});
	}
});
