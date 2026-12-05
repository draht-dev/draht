// The conversation for a client that draws it itself (geist/0.6): the `transcript` sent on attach and the live
// `tool_call` / `tool_result` frames, as the socket server gates them and as a draht session builds them.
import { mkdtemp, rm } from "node:fs/promises";
import { connect, type Socket } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import type { AssistantMessage, Message } from "@draht/ai";
import { afterEach, describe, expect, test } from "vitest";
import { ENV_AGENT_DIR } from "../src/config.ts";
import type { AgentSession, AgentSessionEvent } from "../src/core/agent-session.ts";
import {
	makeSessionAttachable,
	SocketServer,
	TRANSCRIPT_MAX_BYTES,
	toolCallMessage,
	toolResultMessage,
	transcriptEntries,
	transcriptMessage,
} from "../src/core/socket-server/index.ts";
import type { ServerMessage, TranscriptEntry } from "../src/core/socket-server/types.ts";

/** The transport's frame cap (`DEFAULT_TRANSPORT_LIMITS.maxFrameBytes` in geist-protocol). */
const MAX_FRAME_BYTES = 64 * 1024;

const tempDirs: string[] = [];
const sockets: Socket[] = [];

async function createTempDir(): Promise<string> {
	const dir = await mkdtemp(path.join(tmpdir(), "dsock-tr-"));
	tempDirs.push(dir);
	return dir;
}

afterEach(async () => {
	for (const socket of sockets.splice(0)) socket.destroy();
	for (const dir of tempDirs.splice(0)) await rm(dir, { recursive: true, force: true });
});

async function waitFor(predicate: () => boolean, message: string, timeoutMs = 5000): Promise<void> {
	const deadline = Date.now() + timeoutMs;
	while (Date.now() < deadline) {
		if (predicate()) return;
		await new Promise((resolve) => setTimeout(resolve, 10));
	}
	throw new Error(`Timed out waiting for: ${message}`);
}

/** A raw socket-wire client: attaches with exactly the capabilities given, and records every frame. */
async function attach(
	socketPath: string,
	clientId: string,
	capabilities: string[],
	mode: "read-write" | "read-only" = "read-write",
): Promise<ServerMessage[]> {
	const frames: ServerMessage[] = [];
	const socket = connect(socketPath);
	sockets.push(socket);
	let buffer = "";
	socket.on("data", (chunk) => {
		buffer += chunk.toString();
		const lines = buffer.split("\n");
		buffer = lines.pop() ?? "";
		for (const line of lines) if (line.trim()) frames.push(JSON.parse(line) as ServerMessage);
	});
	await new Promise<void>((resolve, reject) => {
		socket.once("connect", resolve);
		socket.once("error", reject);
	});
	socket.write(`${JSON.stringify({ type: "attach", clientId, mode, capabilities })}\n`);
	await waitFor(() => frames.some((frame) => frame.type === "session_metadata"), `${clientId}'s metadata`);
	return frames;
}

function assistant(content: AssistantMessage["content"]): AssistantMessage {
	return {
		role: "assistant",
		content,
		api: "faux",
		provider: "faux",
		model: "faux",
		usage: {
			input: 0,
			output: 0,
			cacheRead: 0,
			cacheWrite: 0,
			totalTokens: 0,
			cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 },
		},
		stopReason: "toolUse",
		timestamp: 0,
	} as AssistantMessage;
}

describe("building the transcript", () => {
	test("is what was typed, each answer's text, and each tool call with its result, in order", () => {
		const messages: Message[] = [
			{
				role: "user",
				content: [
					{ type: "text", text: "list the files" },
					{ type: "image", data: "", mimeType: "image/png" },
				],
				timestamp: 0,
			},
			assistant([
				{ type: "thinking", thinking: "the user wants ls" },
				{ type: "text", text: "Listing them." },
				{ type: "toolCall", id: "t1", name: "bash", arguments: { command: "ls -la" } },
			]),
			{
				role: "toolResult",
				toolCallId: "t1",
				toolName: "bash",
				content: [{ type: "text", text: "README.md" }],
				isError: false,
				timestamp: 0,
			},
		];

		expect(transcriptEntries(messages, "One fi")).toEqual([
			{ kind: "user", text: "list the files\n[image]" },
			{ kind: "assistant", text: "Listing them." },
			{ kind: "tool_call", toolCallId: "t1", toolName: "bash", summary: "ls -la" },
			{ kind: "tool_result", toolCallId: "t1", toolName: "bash", isError: false, text: "README.md" },
			{ kind: "assistant", text: "One fi" },
		]);
	});

	test("a call is summarized by its command, else its path, else its arguments", () => {
		expect(toolCallMessage("a", "bash", { command: "make", timeout: 5 }).summary).toBe("make");
		expect(toolCallMessage("a", "read", { path: "src/x.ts", offset: 3 }).summary).toBe("src/x.ts");
		expect(toolCallMessage("a", "grep", { pattern: "foo" }).summary).toBe('{"pattern":"foo"}');
		expect(toolCallMessage("a", "now", {}).summary).toBe("");
	});

	test("text keeps its lines and loses what a terminal would act on; ids are cut, never elided", () => {
		const result = toolResultMessage("x".repeat(300), "bash", true, "a\n\tb\rc\u001b[2Jd‮e");
		expect(result.text).toBe("a\n\tb␍c␛[2Jd�e");
		expect(result.toolCallId).toBe("x".repeat(128));
	});

	test("a result too long for the wire keeps its head and tail and says how much went", () => {
		const text = `HEAD\n${"middle line\n".repeat(2000)}TAIL`;
		const result = toolResultMessage("t", "bash", false, text);
		expect(result.text.startsWith("HEAD\n")).toBe(true);
		expect(result.text.endsWith("TAIL")).toBe(true);
		expect(result.text).toMatch(/…\[\d+ chars elided\]…/);
	});

	test("every frame fits the transport's frame cap, even built from text that escapes to the most JSON", () => {
		// Quotes and backslashes escape to two bytes each; line breaks too. Wide clusters spend bytes, not graphemes.
		for (const filler of ['"\\', "\n\t", "😀", "é̂̃̄"]) {
			const huge = filler.repeat(40_000);
			const call = toolCallMessage(huge, huge, { command: huge });
			const result = toolResultMessage(huge, huge, false, huge);
			const entries = transcriptEntries(
				[{ role: "user", content: huge, timestamp: 0 }, assistant([{ type: "text", text: huge }])],
				huge,
			);
			for (const frame of [call, result, transcriptMessage(entries)]) {
				expect(Buffer.byteLength(JSON.stringify(frame))).toBeLessThanOrEqual(MAX_FRAME_BYTES);
			}
		}
	});

	test("keeps the newest entries that fit, and says older ones were left out", () => {
		const entries: TranscriptEntry[] = [];
		for (let index = 0; index < 400; index++)
			entries.push({ kind: "assistant", text: `answer ${index} ${"x".repeat(200)}` });

		const frame = transcriptMessage(entries);

		expect(frame.truncated).toBe(true);
		expect(frame.entries.at(-1)).toEqual(entries.at(-1));
		expect(frame.entries.length).toBeLessThan(entries.length);
		expect(Buffer.byteLength(JSON.stringify(frame.entries))).toBeLessThanOrEqual(TRANSCRIPT_MAX_BYTES + 2);
		expect(transcriptMessage(entries.slice(-2))).toEqual({
			type: "transcript",
			entries: entries.slice(-2),
			truncated: false,
		});
		expect(transcriptMessage(entries.slice(-2), true).truncated).toBe(true);
	});

	test("stops reading a long history once older messages could not fit, with the same frame as reading all of it", () => {
		const messages: Message[] = [];
		for (let index = 0; index < 2000; index++)
			messages.push({ role: "user", content: `question ${index} ${"q".repeat(2000)}`, timestamp: index });
		const everyEntry = messages.flatMap((message) => transcriptEntries([message]));

		const read = transcriptEntries(messages, "still writing");

		expect(read.length).toBeLessThan(everyEntry.length / 10);
		expect(read.at(-1)).toEqual({ kind: "assistant", text: "still writing" });
		expect(transcriptMessage(read)).toEqual(
			transcriptMessage([...everyEntry, { kind: "assistant", text: "still writing" }]),
		);
		expect(transcriptMessage(read).truncated).toBe(true);
	});
});

describe("the socket server's transcript frames", () => {
	async function serving(): Promise<SocketServer> {
		const socketDir = await createTempDir();
		const server = new SocketServer({ sessionId: "tr", socketDir, cwd: socketDir });
		await server.start();
		return server;
	}

	test("a client that declared the capability is sent the transcript after its metadata and before any replayed ask", async () => {
		const server = await serving();
		try {
			const transcript = transcriptMessage([{ kind: "user", text: "hi" }]);
			server.onTranscriptReplay(() => transcript);
			server.onAttachReplay((clientId) => server.sendErrorToClient(clientId, "stands in for a replayed ask", "ASK"));

			const capable = await attach(server.socketPath, "phone", ["permission-relay", "transcript"]);
			const plain = await attach(server.socketPath, "terminal", ["permission-relay"]);
			await waitFor(() => capable.length >= 3 && plain.length >= 2, "both attaches to finish");

			expect(capable.slice(0, 3).map((frame) => frame.type)).toEqual(["session_metadata", "transcript", "error"]);
			expect(capable[1]).toEqual(transcript);
			expect(plain.map((frame) => frame.type)).not.toContain("transcript");
		} finally {
			await server.stop();
		}
	});

	test("a read-only client may watch, so it is sent the transcript too", async () => {
		const server = await serving();
		try {
			server.onTranscriptReplay(() => transcriptMessage([]));
			const watcher = await attach(server.socketPath, "watcher", ["transcript"], "read-only");
			await waitFor(() => watcher.some((frame) => frame.type === "transcript"), "the transcript");
		} finally {
			await server.stop();
		}
	});

	test("a tool call goes out as a frame to capable clients and as the old text to the rest", async () => {
		const server = await serving();
		try {
			const capable = await attach(server.socketPath, "phone", ["transcript"]);
			const plain = await attach(server.socketPath, "terminal", []);
			const call = toolCallMessage("t1", "bash", { command: "ls" });
			const result = toolResultMessage("t1", "bash", false, "README.md");

			server.broadcastToolCall(call, "\n[Tool: bash]\n");
			server.broadcastToolResult(result, "README.md\n");
			// An empty fallback sends the plain client nothing at all.
			server.broadcastToolResult(toolResultMessage("t2", "bash", false, ""), "");
			server.broadcastOutput("done", "stdout");
			await waitFor(
				() =>
					capable.some((f) => f.type === "output") && plain.some((f) => f.type === "output" && f.data === "done"),
				"the output after the tool frames",
			);

			expect(capable.filter((frame) => frame.type !== "client_joined").slice(1)).toEqual([
				call,
				result,
				toolResultMessage("t2", "bash", false, ""),
				{ type: "output", data: "done", stream: "stdout" },
			]);
			expect(plain.slice(1)).toEqual([
				{ type: "output", data: "\n[Tool: bash]\n", stream: "stdout" },
				{ type: "output", data: "README.md\n", stream: "stdout" },
				{ type: "output", data: "done", stream: "stdout" },
			]);
		} finally {
			await server.stop();
		}
	});

	test("a transcript sent again replaces the one a client was sent before the conversation was read", async () => {
		const server = await serving();
		try {
			let entries: TranscriptEntry[] = [];
			server.onTranscriptReplay(() => transcriptMessage(entries));
			const early = await attach(server.socketPath, "early", ["transcript"]);
			const plain = await attach(server.socketPath, "plain", []);
			await waitFor(() => early.some((frame) => frame.type === "transcript"), "the empty transcript");

			entries = [{ kind: "user", text: "from the store" }];
			server.broadcastTranscript();
			await waitFor(
				() => early.filter((frame) => frame.type === "transcript").length === 2,
				"the second transcript",
			);

			expect(early.filter((frame) => frame.type === "transcript")).toEqual([
				transcriptMessage([]),
				transcriptMessage(entries),
			]);
			expect(plain.map((frame) => frame.type)).not.toContain("transcript");
		} finally {
			await server.stop();
		}
	});

	test("a transcript sent again is followed by the permission replay, since the client redraws without its asks", async () => {
		const server = await serving();
		try {
			server.onTranscriptReplay(() => transcriptMessage([]));
			const replayedTo: string[] = [];
			server.onAttachReplay((clientId) => {
				replayedTo.push(clientId);
				server.sendErrorToClient(clientId, "stands in for a replayed ask", "ASK");
			});
			const phone = await attach(server.socketPath, "phone", ["permission-relay", "transcript"]);
			const watcher = await attach(server.socketPath, "watcher", ["transcript"]);
			await waitFor(() => phone.some((frame) => frame.type === "error"), "the attach replay");

			server.broadcastTranscript();
			await waitFor(() => phone.filter((frame) => frame.type === "error").length === 2, "the second replay");

			expect(replayedTo).toEqual(["phone", "phone"]);
			const afterAttach = phone.slice(phone.findIndex((frame) => frame.type === "error") + 1);
			expect(afterAttach.filter((frame) => frame.type !== "client_joined").map((frame) => frame.type)).toEqual([
				"transcript",
				"error",
			]);
			expect(watcher.filter((frame) => frame.type === "error")).toEqual([]);
		} finally {
			await server.stop();
		}
	});

	test("a transcript that cannot be built is reported to that client, and its attach still completes", async () => {
		const server = await serving();
		try {
			server.onTranscriptReplay(() => {
				throw new Error("the store is gone");
			});
			const capable = await attach(server.socketPath, "phone", ["transcript"]);
			const other = await attach(server.socketPath, "terminal", []);
			await waitFor(
				() => capable.some((frame) => frame.type === "client_joined"),
				"the next client to be announced",
			);

			expect(capable[1]).toMatchObject({ type: "error", code: "TRANSCRIPT_UNAVAILABLE" });
			expect(other.map((frame) => frame.type)).not.toContain("error");
		} finally {
			await server.stop();
		}
	});
});

describe("a draht session's transcript frames", () => {
	/** A session double: the listener the socket subscribes, the messages and the streamed message it reads. */
	function fakeSession(id: string) {
		let listener: ((event: AgentSessionEvent) => void) | undefined;
		const state: { messages: Message[]; streamingMessage: AssistantMessage | undefined } = {
			messages: [],
			streamingMessage: undefined,
		};
		const session = {
			sessionManager: { getHeader: () => ({ id }) },
			subscribe: (callback: (event: AgentSessionEvent) => void) => {
				listener = callback;
				return () => {
					listener = undefined;
				};
			},
			prompt: async () => {},
			get messages() {
				return state.messages;
			},
			get state() {
				return state;
			},
		} as unknown as AgentSession;
		const emit = (event: object) => listener?.(event as AgentSessionEvent);
		return { session, state, emit };
	}

	async function attachable(id: string) {
		const agentDir = await createTempDir();
		const fake = fakeSession(id);
		const previous = process.env[ENV_AGENT_DIR];
		process.env[ENV_AGENT_DIR] = agentDir;
		try {
			const handle = await makeSessionAttachable({ session: fake.session, enabled: true, cwd: agentDir });
			return { ...fake, handle, socketPath: path.join(agentDir, "sockets", `${id}.sock`) };
		} finally {
			if (previous === undefined) delete process.env[ENV_AGENT_DIR];
			else process.env[ENV_AGENT_DIR] = previous;
		}
	}

	test("tool calls go out as frames, and a client attaching mid-answer is shown it so far", async () => {
		const { state, emit, handle, socketPath } = await attachable("drt1");
		try {
			const phone = await attach(socketPath, "phone", ["transcript"]);
			emit({ type: "tool_execution_start", toolCallId: "t1", toolName: "bash", args: { command: "ls" } });
			emit({
				type: "tool_execution_end",
				toolCallId: "t1",
				toolName: "bash",
				result: { content: [{ type: "text", text: "README.md" }] },
				isError: false,
			});
			await waitFor(() => phone.some((frame) => frame.type === "tool_result"), "the tool result");
			expect(phone.filter((frame) => frame.type === "tool_call" || frame.type === "tool_result")).toEqual([
				toolCallMessage("t1", "bash", { command: "ls" }),
				toolResultMessage("t1", "bash", false, "README.md"),
			]);

			state.messages = [{ role: "user", content: "list the files", timestamp: 0 }];
			state.streamingMessage = assistant([{ type: "text", text: "There is one f" }]);
			const late = await attach(socketPath, "late", ["transcript"]);
			await waitFor(() => late.some((frame) => frame.type === "transcript"), "the late client's transcript");

			expect(late.find((frame) => frame.type === "transcript")).toEqual({
				type: "transcript",
				entries: [
					{ kind: "user", text: "list the files" },
					// Ended, but not yet among the messages: kept until its message arrives.
					{ kind: "tool_result", toolCallId: "t1", toolName: "bash", isError: false, text: "README.md" },
					{ kind: "assistant", text: "There is one f" },
				],
				truncated: false,
			});
		} finally {
			await handle.stop();
		}
	});

	test("a result whose run ended without recording it is not kept", async () => {
		const { emit, handle, socketPath } = await attachable("drt3");
		try {
			emit({
				type: "tool_execution_end",
				toolCallId: "t1",
				toolName: "bash",
				result: { content: [{ type: "text", text: "cut off" }] },
				isError: true,
			});
			emit({ type: "agent_end", messages: [] });

			const phone = await attach(socketPath, "phone", ["transcript"]);
			await waitFor(() => phone.some((frame) => frame.type === "transcript"), "the transcript");

			expect(phone.find((frame) => frame.type === "transcript")).toEqual(transcriptMessage([]));
		} finally {
			await handle.stop();
		}
	});

	test("a result is shown once, from the messages, after its message arrives", async () => {
		const { state, emit, handle, socketPath } = await attachable("drt2");
		try {
			const call = assistant([{ type: "toolCall", id: "t1", name: "bash", arguments: { command: "ls" } }]);
			const result: Message = {
				role: "toolResult",
				toolCallId: "t1",
				toolName: "bash",
				content: [{ type: "text", text: "README.md" }],
				isError: false,
				timestamp: 0,
			};
			emit({ type: "tool_execution_end", toolCallId: "t1", toolName: "bash", result, isError: false });
			state.messages = [call, result];
			emit({ type: "message_end", message: result });

			const phone = await attach(socketPath, "phone", ["transcript"]);
			await waitFor(() => phone.some((frame) => frame.type === "transcript"), "the transcript");

			const transcript = phone.find((frame) => frame.type === "transcript");
			expect(transcript).toEqual(transcriptMessage(transcriptEntries([call, result])));
		} finally {
			await handle.stop();
		}
	});
});
