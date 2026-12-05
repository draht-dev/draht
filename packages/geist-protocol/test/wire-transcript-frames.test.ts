/**
 * The geist/0.6 wire surface: `transcript`, `tool_call` and `tool_result`, the conversation for a renderer that draws
 * it itself.
 *
 * A SCHEMA TEST, not a transport one. It proves what parses and what is refused. The producer side (what a session
 * builds, and that it stays inside these bounds) is `packages/coding-agent/test/socket-transcript.test.ts`; the
 * recorded half is the corpus under `conformance/geist-0.6/`.
 */

import { describe, expect, test } from "bun:test";
import {
	CLIENT_FRAME_TYPES,
	decodeServerFrame,
	encodeFrame,
	GEIST_PROTOCOL_VERSION,
	SERVER_FRAME_TYPES,
	ToolCallFrameSchema,
	ToolResultFrameSchema,
	TranscriptFrameSchema,
} from "../src/wire.js";

const toolCall = { type: "tool_call" as const, toolCallId: "call-1", toolName: "bash", summary: "ls -la\n\tpwd" };
const toolResult = {
	type: "tool_result" as const,
	toolCallId: "call-1",
	toolName: "bash",
	isError: false,
	text: "total 0\nREADME.md\n",
};
const transcript = {
	type: "transcript" as const,
	entries: [
		{ kind: "user" as const, text: "list the files" },
		{ kind: "assistant" as const, text: "Listing them." },
		{ kind: "tool_call" as const, toolCallId: "call-1", toolName: "bash", summary: "ls" },
		{ kind: "tool_result" as const, toolCallId: "call-1", toolName: "bash", isError: false, text: "README.md\n" },
		{ kind: "assistant" as const, text: "One file" },
	],
	truncated: true,
};

describe("the published member is 0.6", () => {
	test("GEIST_PROTOCOL_VERSION is the current member", () => {
		expect(GEIST_PROTOCOL_VERSION).toBe("0.6");
	});

	test("the three 0.6 message types are server frames, and no client frame shares their names", () => {
		for (const type of ["transcript", "tool_call", "tool_result"]) {
			expect([...SERVER_FRAME_TYPES]).toContain(type);
			expect([...CLIENT_FRAME_TYPES] as string[]).not.toContain(type);
		}
	});
});

describe("the transcript frames", () => {
	test("each round-trips decode to encode byte-identically", () => {
		for (const frame of [toolCall, toolResult, transcript]) {
			const raw = encodeFrame(frame);
			const decoded = decodeServerFrame(raw);
			expect(decoded.ok).toBe(true);
			if (decoded.ok) expect(encodeFrame(decoded.frame)).toBe(raw);
		}
	});

	test("text keeps its line breaks and tabs, and nothing else a terminal would act on", () => {
		expect(ToolResultFrameSchema.safeParse({ ...toolResult, text: "a\n\tb" }).success).toBe(true);
		// CR overwrites a line on a terminal; ESC starts a control sequence; RLO reorders what is shown.
		for (const hostile of ["a\rb", "a\u001b[2Jb", "a‮b", "a\u0000b"]) {
			expect(ToolResultFrameSchema.safeParse({ ...toolResult, text: hostile }).success).toBe(false);
			expect(ToolCallFrameSchema.safeParse({ ...toolCall, summary: hostile }).success).toBe(false);
			expect(
				TranscriptFrameSchema.safeParse({ ...transcript, entries: [{ kind: "user", text: hostile }] }).success,
			).toBe(false);
		}
	});

	test("each text field is bounded in grapheme clusters, at the producer's budgets", () => {
		// Astral emoji: two code units and one cluster each, so a code-unit bound would refuse the full budget.
		const clusters = (count: number) => "😀".repeat(count);
		const fits = (schema: typeof ToolResultFrameSchema | typeof ToolCallFrameSchema, frame: object) =>
			schema.safeParse(frame).success;

		expect(fits(ToolCallFrameSchema, { ...toolCall, toolName: clusters(128) })).toBe(true);
		expect(fits(ToolCallFrameSchema, { ...toolCall, toolName: clusters(129) })).toBe(false);
		expect(fits(ToolCallFrameSchema, { ...toolCall, summary: clusters(1000) })).toBe(true);
		expect(fits(ToolCallFrameSchema, { ...toolCall, summary: clusters(1001) })).toBe(false);
		expect(fits(ToolResultFrameSchema, { ...toolResult, text: clusters(4000) })).toBe(true);
		expect(fits(ToolResultFrameSchema, { ...toolResult, text: clusters(4001) })).toBe(false);

		const entry = (kind: "user" | "assistant", count: number) =>
			TranscriptFrameSchema.safeParse({ ...transcript, entries: [{ kind, text: clusters(count) }] }).success;
		expect(entry("user", 4000)).toBe(true);
		expect(entry("user", 4001)).toBe(false);
		expect(entry("assistant", 8000)).toBe(true);
		expect(entry("assistant", 8001)).toBe(false);
	});

	test("a tool call id is a join key bounded at 128 code units, and may be empty", () => {
		expect(ToolCallFrameSchema.safeParse({ ...toolCall, toolCallId: "" }).success).toBe(true);
		expect(ToolCallFrameSchema.safeParse({ ...toolCall, toolCallId: "x".repeat(128) }).success).toBe(true);
		expect(ToolCallFrameSchema.safeParse({ ...toolCall, toolCallId: "x".repeat(129) }).success).toBe(false);
	});

	test("a transcript entry of a kind the wire does not declare is refused", () => {
		const unknown = { ...transcript, entries: [{ kind: "thinking", text: "hm" }] };
		expect(TranscriptFrameSchema.safeParse(unknown).success).toBe(false);
	});
});
