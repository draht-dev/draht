/**
 * The frames a {@link TRANSCRIPT_CAPABILITY} client is sent (geist/0.6), built from a session's messages: the
 * `transcript` replayed on attach, and the live `tool_call` and `tool_result`.
 *
 * Shared by every host that publishes a session on the attach socket (a draht session, a Durable session host), so a
 * renderer is shown one conversation the same way whichever agent runs it.
 *
 * Every text field is the session's own text, neutralized and bounded here, at construction, with line breaks and tabs
 * kept (`boundedSafeText` with `lineBreaks`). The bounds are what keep each frame inside the transport's 64 KiB
 * `maxFrameBytes` with no splitting: a neutralized field escapes to at most twice its UTF-8 bytes in JSON (only TAB,
 * LF, `"` and `\` are escaped, each to two bytes), so a `tool_result` is at most ~17 KiB encoded, and a `transcript`
 * keeps only the newest entries that fit {@link TRANSCRIPT_MAX_BYTES}.
 */

import type { AssistantMessage, ImageContent, Message, TextContent } from "@draht/ai";
import { boundedSafeText } from "./safe-text.js";
import type {
	ToolCallMessage,
	ToolResultMessage,
	TranscriptEntry,
	TranscriptMessage,
	TranscriptToolCallEntry,
	TranscriptToolResultEntry,
} from "./types.js";

/** One bound per field: grapheme clusters, and the UTF-8 bytes they may take. */
interface FieldBound {
	readonly graphemes: number;
	readonly bytes: number;
}

/**
 * The bounds, per field. Mirrored in grapheme clusters by `packages/geist-protocol/src/wire.ts`, which re-asserts them;
 * the byte halves are this side's alone.
 */
export const TRANSCRIPT_FIELD_BOUNDS = {
	toolName: { graphemes: 128, bytes: 512 },
	summary: { graphemes: 1000, bytes: 2048 },
	user: { graphemes: 4000, bytes: 8192 },
	assistant: { graphemes: 8000, bytes: 16384 },
	toolResult: { graphemes: 4000, bytes: 8192 },
} as const satisfies Record<string, FieldBound>;

/** Ids are join keys the provider chose, not text: cut to the wire's bound, never elided in the middle. */
export const TRANSCRIPT_ID_MAX_LENGTH = 128;

/**
 * Encoded bytes a `transcript` frame's entries may take. Under the 64 KiB `maxFrameBytes` with room for the envelope,
 * and over the largest single entry (an answer: 16 KiB, at most 32 KiB encoded), so the newest entry always fits.
 */
export const TRANSCRIPT_MAX_BYTES = 48 * 1024;

/** What stands in for an image in text: the frames carry no binary. */
const IMAGE_PLACEHOLDER = "[image]";

function bounded(raw: string, bound: FieldBound): string {
	return boundedSafeText(raw, bound.graphemes, bound.bytes, { lineBreaks: true }).value;
}

function boundedId(id: string): string {
	return id.length > TRANSCRIPT_ID_MAX_LENGTH ? id.slice(0, TRANSCRIPT_ID_MAX_LENGTH) : id;
}

/** The text of message content: text parts in order, an image as {@link IMAGE_PLACEHOLDER}. */
function contentText(content: string | readonly (TextContent | ImageContent)[]): string {
	if (typeof content === "string") return content;
	const parts: string[] = [];
	for (const part of content) parts.push(part.type === "text" ? part.text : IMAGE_PLACEHOLDER);
	return parts.join("\n");
}

/** What a call is about: its command, else its path, else its arguments as JSON. Empty when it has none. */
export function summarizeToolArguments(args: unknown): string {
	if (typeof args !== "object" || args === null) return "";
	const record = args as Record<string, unknown>;
	for (const key of ["command", "path", "file_path"]) {
		const value = record[key];
		if (typeof value === "string") return value;
	}
	return Object.keys(record).length === 0 ? "" : JSON.stringify(record);
}

function toolCallFields(toolCallId: string, toolName: string, args: unknown): Omit<ToolCallMessage, "type"> {
	return {
		toolCallId: boundedId(toolCallId),
		toolName: bounded(toolName, TRANSCRIPT_FIELD_BOUNDS.toolName),
		summary: bounded(summarizeToolArguments(args), TRANSCRIPT_FIELD_BOUNDS.summary),
	};
}

function toolResultFields(
	toolCallId: string,
	toolName: string,
	isError: boolean,
	text: string,
): Omit<ToolResultMessage, "type"> {
	return {
		toolCallId: boundedId(toolCallId),
		toolName: bounded(toolName, TRANSCRIPT_FIELD_BOUNDS.toolName),
		isError,
		text: bounded(text, TRANSCRIPT_FIELD_BOUNDS.toolResult),
	};
}

/** The `tool_call` frame of a call that started. */
export function toolCallMessage(toolCallId: string, toolName: string, args: unknown): ToolCallMessage {
	return { type: "tool_call", ...toolCallFields(toolCallId, toolName, args) };
}

/** The `tool_result` frame of a call that ended, `text` being the result's text. */
export function toolResultMessage(
	toolCallId: string,
	toolName: string,
	isError: boolean,
	text: string,
): ToolResultMessage {
	return { type: "tool_result", ...toolResultFields(toolCallId, toolName, isError, text) };
}

/** The text of a tool result's content, as {@link toolResultMessage} takes it. */
export function toolResultText(content: string | readonly (TextContent | ImageContent)[]): string {
	return contentText(content);
}

function assistantEntries(message: AssistantMessage, into: TranscriptEntry[]): void {
	let text = "";
	const flush = () => {
		if (text !== "") into.push({ kind: "assistant", text: bounded(text, TRANSCRIPT_FIELD_BOUNDS.assistant) });
		text = "";
	};
	for (const part of message.content) {
		if (part.type === "text") text += part.text;
		else if (part.type === "toolCall") {
			flush();
			const entry: TranscriptToolCallEntry = {
				kind: "tool_call",
				...toolCallFields(part.id, part.name, part.arguments),
			};
			into.push(entry);
		}
	}
	flush();
}

/** The entries one message contributes, oldest first. */
function messageEntries(message: Message): TranscriptEntry[] {
	const entries: TranscriptEntry[] = [];
	if (message.role === "user") {
		const text = contentText(message.content);
		if (text !== "") entries.push({ kind: "user", text: bounded(text, TRANSCRIPT_FIELD_BOUNDS.user) });
	} else if (message.role === "assistant") {
		assistantEntries(message, entries);
	} else if (message.role === "toolResult") {
		const entry: TranscriptToolResultEntry = {
			kind: "tool_result",
			...toolResultFields(message.toolCallId, message.toolName, message.isError, contentText(message.content)),
		};
		entries.push(entry);
	}
	return entries;
}

/** Bytes an entry takes in a `transcript` frame's `entries`, with its separating comma. */
function entryCost(entry: TranscriptEntry): number {
	return Buffer.byteLength(JSON.stringify(entry)) + 1;
}

/**
 * The transcript entries of `messages`, oldest first, each bounded: what was typed, the text of each answer, and each
 * tool call with its result. Thinking, system messages and empty text are left out. `partial` is the answer still
 * being written, as far as it has been streamed, and comes last.
 *
 * Messages are read newest first and reading stops once the entries exceed {@link TRANSCRIPT_MAX_BYTES}: older ones
 * could not fit a `transcript` frame, and bounding a long session's whole history on every attach would block the
 * event loop. What is returned still overflows the frame when anything was left out, so {@link transcriptMessage}
 * marks it `truncated`.
 */
export function transcriptEntries(messages: readonly Message[], partial = ""): TranscriptEntry[] {
	const newestFirst: TranscriptEntry[][] = [];
	let bytes = 0;
	const take = (group: TranscriptEntry[]) => {
		newestFirst.push(group);
		for (const entry of group) bytes += entryCost(entry);
	};
	if (partial !== "") take([{ kind: "assistant", text: bounded(partial, TRANSCRIPT_FIELD_BOUNDS.assistant) }]);
	for (let i = messages.length - 1; i >= 0 && bytes <= TRANSCRIPT_MAX_BYTES; i--) take(messageEntries(messages[i]));
	return newestFirst.reverse().flat();
}

/**
 * The `transcript` frame: the newest of `entries` (oldest first, already bounded) whose encoding fits
 * {@link TRANSCRIPT_MAX_BYTES}. `earlierLeftOut` says the caller already had older entries it did not pass, which
 * makes the frame `truncated` as surely as an entry dropped here does.
 */
export function transcriptMessage(entries: readonly TranscriptEntry[], earlierLeftOut = false): TranscriptMessage {
	let bytes = 0;
	let first = entries.length;
	while (first > 0) {
		// One comma between entries; the envelope is outside the budget.
		const cost = entryCost(entries[first - 1]);
		if (bytes + cost > TRANSCRIPT_MAX_BYTES) break;
		bytes += cost;
		first--;
	}
	return { type: "transcript", entries: entries.slice(first), truncated: earlierLeftOut || first > 0 };
}
