// A hosted session published on draht's attach socket, so the gateway can spawn it, list it in the fleet and attach
// renderers to it exactly as it does for a `draht --attachable` process: input becomes queued input, the answer
// streams out as `output` frames, each tool call goes out as `tool_call` and `tool_result` frames (or as `output`
// text to a client that does not draw them), a client that draws the conversation is sent it on attach, and a parked
// tool call is asked as a `permission_request`.
import { join } from "node:path";
import type { Message, ModelThinkingLevel } from "@draht/ai";
import type { Models } from "@draht/ai/models";
import { BACKGROUND_CONTEXT, type Context } from "@draht/chord/context";
import {
	boundedSafeText,
	type PermissionMode,
	type PermissionRequestMessage,
	type PermissionResponseMessage,
	SocketServer,
	type ToolCallMessage,
	type ToolResultMessage,
	type TranscriptMessage,
	toolCallMessage,
	toolResultMessage,
	toolResultText,
	transcriptEntries,
	transcriptMessage,
} from "@draht/coding-agent";
import {
	AssistantEntry,
	type Conversation,
	type ConversationView,
	type EntryId,
	type EntryRecord,
	type Harness,
	type ModelRef,
	type Report,
	ToolResultEntry,
	UserEntry,
} from "@draht/durable";
import { openNodeSqliteStorage } from "@draht/durable/storage/sqlite/node";
import { openDurableHost } from "./host.ts";
import { acquireStoreLock, type StoreLock } from "./lock.ts";
import { answerPermission, type PermissionQuestion } from "./permission.ts";

const context: Context = BACKGROUND_CONTEXT;

/** The two answers a parked call offers. */
const ALLOW = "allow";
const DENY = "deny";

/** Grapheme budgets of the wire's fields, as `wire.ts` asserts them. */
const BUDGET = { toolName: 128, cwd: 1024, title: 200, message: 4000, command: 4000, path: 1024 } as const;

/** Where a {@link TranscriptRelay} sends what is new: the socket server's broadcasts. */
export interface TranscriptSink {
	broadcastOutput(data: string, stream?: "stdout" | "stderr"): void;
	broadcastToolCall(message: ToolCallMessage, fallback: string): void;
	broadcastToolResult(message: ToolResultMessage, fallback: string): void;
}

/**
 * Turns successive views of a conversation into what attached clients are shown: the answer as it streams, as
 * `output`; each tool call and its result, as `tool_call` and `tool_result` frames to a client that draws them and
 * as a `[Tool: name]` line and the result's text to one that does not. What was in the transcript before the first
 * view is not sent again; it is in {@link transcript}, which a client that draws the conversation is sent on attach.
 */
export class TranscriptRelay {
	readonly #sink: TranscriptSink;
	readonly #printed = new Set<EntryId>();
	/** The text of the in-flight answer already sent. */
	#streamed = "";
	#view: ConversationView | undefined;
	/** Output text not yet sent: flushed before each tool frame, so the frames keep the transcript's order. */
	#pending = "";

	constructor(sink: TranscriptSink) {
		this.#sink = sink;
	}

	/** Sends what is new in this view. The first view only sets where the stream starts. */
	advance(view: ConversationView): void {
		const first = this.#view === undefined;
		this.#view = view;
		if (first) {
			for (const entry of view.entries) this.#printed.add(entry.id);
			this.#streamed = partialText(view);
			return;
		}
		for (const entry of view.entries) {
			if (this.#printed.has(entry.id)) continue;
			this.#printed.add(entry.id);
			this.#entry(entry);
		}
		const partial = partialText(view);
		if (partial.startsWith(this.#streamed)) {
			this.#pending += partial.slice(this.#streamed.length);
			this.#streamed = partial;
		} else if (partial !== "") {
			// Another attempt, or a partial cut back: start its text on a line of its own.
			this.#pending += `\n${partial}`;
			this.#streamed = partial;
		}
		this.#flush();
	}

	/**
	 * The conversation as attached clients have been shown it, as of the last view: the window's entries and the answer
	 * streamed so far. `truncated` when the window does not start the transcript.
	 */
	transcript(): TranscriptMessage {
		const view = this.#view;
		if (view === undefined) return transcriptMessage([]);
		const messages: Message[] = [];
		for (const entry of view.entries) {
			if (UserEntry.is(entry) || AssistantEntry.is(entry) || ToolResultEntry.is(entry))
				messages.push(...(entry.model ?? []));
		}
		return transcriptMessage(transcriptEntries(messages, this.#streamed), view.before !== undefined);
	}

	#flush(): void {
		if (this.#pending === "") return;
		this.#sink.broadcastOutput(this.#pending, "stdout");
		this.#pending = "";
	}

	#entry(entry: EntryRecord): void {
		if (AssistantEntry.is(entry)) {
			const message = entry.model?.[0];
			if (message?.role !== "assistant") return;
			const text = textParts(message.content);
			// The streamed part of the answer is already on screen.
			this.#pending += text.startsWith(this.#streamed) ? text.slice(this.#streamed.length) : text;
			this.#streamed = "";
			if (text !== "") this.#pending += "\n";
			for (const part of message.content) {
				if (part.type !== "toolCall") continue;
				this.#flush();
				this.#sink.broadcastToolCall(
					toolCallMessage(part.id, part.name, part.arguments),
					`\n[Tool: ${part.name}]\n`,
				);
			}
			return;
		}
		if (ToolResultEntry.is(entry)) {
			const message = entry.model?.[0];
			if (message?.role !== "toolResult") return;
			const text = textParts(message.content);
			this.#flush();
			this.#sink.broadcastToolResult(
				toolResultMessage(message.toolCallId, message.toolName, message.isError, toolResultText(message.content)),
				text === "" ? "" : `${text}\n`,
			);
		}
	}
}

/** The text of the answer being generated, as far as it is committed. */
function partialText(view: ConversationView): string {
	const live = view.docs["pi.live"];
	const generation = live?.generation;
	if (typeof generation !== "object" || generation === null || Array.isArray(generation)) return "";
	const message = generation.message;
	if (typeof message !== "object" || message === null || Array.isArray(message)) return "";
	return Array.isArray(message.content) ? textParts(message.content) : "";
}

/** The text parts of message content, joined. */
function textParts(content: unknown): string {
	if (typeof content === "string") return content;
	if (!Array.isArray(content)) return "";
	let text = "";
	for (const part of content) {
		if (typeof part === "object" && part !== null && "type" in part && part.type === "text" && "text" in part) {
			text += String(part.text);
		}
	}
	return text;
}

/** The asks of parked tool calls, relayed to the clients attached to one socket. */
export class SocketPermissionAsks {
	readonly #server: SocketServer;
	readonly #harness: () => Harness | undefined;
	readonly #cwd: string;
	readonly #pending = new Map<string, { question: PermissionQuestion; frame: PermissionRequestMessage }>();
	readonly #timers = new Map<string, NodeJS.Timeout>();

	constructor(server: SocketServer, harness: () => Harness | undefined, cwd: string) {
		this.#server = server;
		this.#harness = harness;
		this.#cwd = cwd;
		server.onAttachReplay((clientId) => {
			for (const { frame } of this.#pending.values()) server.sendPermissionRequest(clientId, frame);
		});
		server.onPermissionResponse((message, clientId) => void this.#answer(message, clientId));
	}

	/** The park policy's `ask`: shows the question once, however often the parked call is checked. */
	ask(question: PermissionQuestion): void {
		const requestId = question.key;
		if (this.#pending.has(requestId)) return;
		const frame = requestFrame(question, this.#cwd);
		this.#pending.set(requestId, { question, frame });
		// The hook blocks the call once its deadline passes; the clients take the prompt down then.
		const timer = setTimeout(
			() => this.#settle(requestId, "expired", null, null),
			Math.max(0, question.until - Date.now()),
		);
		timer.unref();
		this.#timers.set(requestId, timer);
		this.#server.broadcastPermissionRequest(frame);
	}

	/** Takes every prompt down, as cancelled: the host is going away and the calls stay parked in the store. */
	cancelAll(): void {
		for (const requestId of [...this.#pending.keys()]) this.#settle(requestId, "cancelled", null, null);
	}

	async #answer(message: PermissionResponseMessage, clientId: string): Promise<void> {
		const pending = this.#pending.get(message.requestId);
		if (pending === undefined) {
			this.#server.sendErrorToClient(
				clientId,
				"No such permission request is pending",
				"PERMISSION_UNKNOWN_REQUEST",
			);
			return;
		}
		if (message.optionId !== ALLOW && message.optionId !== DENY) {
			this.#server.sendErrorToClient(clientId, "That option was not offered", "PERMISSION_INVALID_OPTION");
			return;
		}
		const harness = this.#harness();
		if (harness === undefined) return;
		// Claimed before the await: a second answer racing this one is told it is no longer pending.
		this.#pending.delete(message.requestId);
		const allow = message.optionId === ALLOW;
		const result = await answerPermission(harness, pending.question, allow, context);
		if (result === "delivered" || result === "duplicate") {
			this.#resolved(message.requestId, allow ? "approved" : "denied", message.optionId, clientId);
			return;
		}
		// The call is no longer waiting (it ended, or its task is gone): nothing was granted or refused.
		this.#server.sendErrorToClient(
			clientId,
			`The answer could not be delivered (${result})`,
			"PERMISSION_ALREADY_RESOLVED",
		);
		this.#resolved(message.requestId, "cancelled", null, null);
	}

	#settle(
		requestId: string,
		decision: "approved" | "denied" | "cancelled" | "expired",
		chosenOptionId: string | null,
		clientId: string | null,
	): void {
		if (this.#pending.delete(requestId)) this.#resolved(requestId, decision, chosenOptionId, clientId);
	}

	#resolved(
		requestId: string,
		decision: "approved" | "denied" | "cancelled" | "expired",
		chosenOptionId: string | null,
		clientId: string | null,
	): void {
		const timer = this.#timers.get(requestId);
		if (timer !== undefined) clearTimeout(timer);
		this.#timers.delete(requestId);
		this.#server.broadcastPermissionResolved({
			type: "permission_resolved",
			requestId,
			decision,
			chosenOptionId,
			surface: clientId === null ? "system" : "attach",
			clientId,
		});
	}
}

/** The `permission_request` frame of a parked call; every free-text field neutralized and bounded. */
export function requestFrame(question: PermissionQuestion, cwd: string): PermissionRequestMessage {
	let truncated = false;
	const bound = (raw: string, budget: number): string => {
		const result = boundedSafeText(raw, budget);
		truncated = truncated || result.truncated;
		return result.value;
	};
	const args = question.arguments as Record<string, unknown>;
	const frame: PermissionRequestMessage = {
		type: "permission_request",
		requestId: question.key,
		method: "confirm",
		toolCallId: question.key,
		toolName: bound(question.toolName, BUDGET.toolName),
		cwd: bound(cwd, BUDGET.cwd),
		title: bound(`Allow ${question.toolName}?`, BUDGET.title),
		message: bound(question.reason, BUDGET.message),
		truncated: false,
		options: [
			{ id: ALLOW, label: "Allow" },
			{ id: DENY, label: "Deny" },
		],
		requestedAt: new Date().toISOString(),
		deadline: new Date(question.until).toISOString(),
	};
	if (typeof args.command === "string") frame.command = bound(args.command, BUDGET.command);
	if (typeof args.path === "string") frame.path = bound(args.path, BUDGET.path);
	frame.truncated = truncated;
	return frame;
}

export interface AttachableSessionOptions {
	/** The gateway's id for the session: the socket is `<socketDir>/<sessionId>.sock`. */
	readonly sessionId: string;
	readonly socketDir: string;
	/** The session's SQLite file. */
	readonly store: string;
	readonly cwd: string;
	readonly models: Models;
	readonly model: ModelRef;
	readonly thinkingLevel?: ModelThinkingLevel;
	readonly mode: PermissionMode;
	/** How long a parked call waits for an answer. */
	readonly askTimeoutMs: number;
	readonly contextRoot?: string;
	readonly agentDir?: string;
	readonly projectTrusted?: boolean;
	readonly onReport?: (report: Report) => void;
}

/** A published session; `stop()` takes the socket down and closes the session with its work kept. */
export interface AttachableSession {
	readonly socketPath: string;
	readonly conversation: Conversation;
	readonly harness: Harness;
	stop(): Promise<void>;
}

/**
 * Opens the session in the store, publishes it on the attach socket and finishes whatever an earlier process left
 * unfinished. The store lock is taken first and the socket lock second, as `SocketServer` takes it: a second host for
 * the same session is refused before it binds anything.
 */
export async function serveAttachable(options: AttachableSessionOptions): Promise<AttachableSession> {
	const lock: StoreLock = await acquireStoreLock(options.store);
	let harness: Harness | undefined;
	const server = new SocketServer({ sessionId: options.sessionId, socketDir: options.socketDir, cwd: options.cwd });
	const asks = new SocketPermissionAsks(server, () => harness, options.cwd);
	let closeHost: (() => Promise<void>) | undefined;
	try {
		await server.start();
		const host = await openDurableHost(
			{
				storage: await openNodeSqliteStorage(options.store),
				models: options.models,
				cwd: options.cwd,
				agentDir: options.agentDir,
				contextRoot: options.contextRoot,
				permission: {
					mode: () => options.mode,
					projectTrusted: options.projectTrusted,
					ask: { kind: "park", timeoutMs: options.askTimeoutMs, ask: (question) => asks.ask(question) },
				},
				onReport: options.onReport,
			},
			context,
		);
		harness = host.harness;
		closeHost = () => host.close(context);
		const conversation = await host.harness.root(context, {
			agent: { model: options.model, cwd: options.cwd, thinkingLevel: options.thinkingLevel },
		});

		const relay = new TranscriptRelay(server);
		server.onTranscriptReplay(() => relay.transcript());
		const watch = await conversation.watch(context);
		relay.advance(watch.value);
		// The socket was published before the store was read: a client that attached in between was sent an empty
		// transcript, which this replaces. On a resume from the phone that is the ordinary case, not a race.
		server.broadcastTranscript();
		watch.start(async (call) => {
			if (call.kind !== "value") return;
			relay.advance(call.value);
		});

		server.onInput((data, clientId) => {
			// Queued behind a running turn, as a draht session queues remote input; never dropped.
			void conversation
				.submit({ type: "input", content: data, whenBusy: "followUp", onAbort: "keep" }, context)
				.catch((error: unknown) =>
					server.sendErrorToClient(
						clientId,
						`The input was not accepted: ${error instanceof Error ? error.message : String(error)}`,
						"PROMPT_REJECTED",
					),
				);
		});
		host.harness.resume();

		let stopped = false;
		return {
			socketPath: join(options.socketDir, `${options.sessionId}.sock`),
			conversation,
			harness: host.harness,
			async stop() {
				if (stopped) return;
				stopped = true;
				asks.cancelAll();
				await watch.stop();
				await server.stop();
				await host.close(context);
				lock.release();
			},
		};
	} catch (error) {
		asks.cancelAll();
		await server.stop().catch(() => {});
		await closeHost?.().catch(() => {});
		lock.release();
		throw error;
	}
}
