// One run of a session kept in a SQLite file: finish what an earlier process left, answer one input, report what it
// cost. An input sent with a request id is answered once, however many processes it takes.
import type { ModelThinkingLevel } from "@draht/ai";
import type { Models } from "@draht/ai/models";
import { BACKGROUND_CONTEXT, type Context } from "@draht/chord/context";
import type { PermissionMode } from "@draht/coding-agent";
import {
	AssistantEntry,
	type Conversation,
	type EntryId,
	type EntryRecord,
	type ModelRef,
	type Report,
	ToolResultEntry,
} from "@draht/durable";
import { openNodeSqliteStorage } from "@draht/durable/storage/sqlite/node";
import { openDurableHost } from "./host.ts";
import { acquireStoreLock } from "./lock.ts";

const PAGE = 200;

export interface RunSessionOptions {
	/** The session's SQLite file, created on first use. Its lock file sits next to it. */
	readonly store: string;
	/** The directory the agent works in; set when the session is created. */
	readonly cwd: string;
	readonly models: Models;
	/** The model; set when the session is created. */
	readonly model: ModelRef;
	/** The model's thinking level; set when the session is created. Default: Durable's. */
	readonly thinkingLevel?: ModelThinkingLevel;
	readonly mode: PermissionMode;
	/** The input to answer. Without one, the run only finishes the work an earlier process left. */
	readonly input?: string;
	/**
	 * Names the input within this session. A later process that sends the same id gets the same submission: it waits
	 * for the answer, or returns the one already given, and the input is not placed a second time.
	 */
	readonly requestId?: string;
	/** More instructions for the system prompt. */
	readonly instructions?: string;
	/** Skill files or directories to offer. */
	readonly skills?: readonly string[];
	/** The project root that bounds the search for context files. */
	readonly contextRoot?: string;
	readonly agentDir?: string;
	/** Whether the project's own `permissions.yml` applies. */
	readonly projectTrusted?: boolean;
	/** How long to wait for another process that holds the store before giving up; default: not at all. */
	readonly lockWaitMs?: number;
	/** Aborting closes the session with its work kept, and rejects the run with `SessionInterrupted`. */
	readonly signal?: AbortSignal;
	readonly onReport?: (report: Report) => void;
}

/** Tokens and cost of the model requests counted; `costUsd` is the catalog's price for them. */
export interface RunUsage {
	readonly inputTokens: number;
	readonly outputTokens: number;
	readonly costUsd: number;
}

export interface RunSessionResult {
	/**
	 * `answered`: the input has its answer. `unanswered`: it ended without one (`reason` says why). `idle`: there was
	 * no input, and nothing is left unfinished.
	 */
	readonly status: "answered" | "unanswered" | "idle";
	/** The answer's text; for `idle`, the session's newest answer; empty when there is none. */
	readonly text: string;
	readonly reason?: string;
	/** The input had been placed by an earlier process, which this run continued or whose answer it returns. */
	readonly resumed: boolean;
	/** With an input: everything since it was placed, earlier processes included. Without: the whole session. */
	readonly usage: RunUsage;
	/** Tool results in the same range. */
	readonly toolCalls: number;
}

/** The one line `draht-durable run --json` prints: the run's result, or why there is none. */
export type RunJsonLine =
	| ({ readonly type: "result" } & RunSessionResult)
	| { readonly type: "error"; readonly error: string };

/** The run was stopped through its signal; the session keeps its work. */
export class SessionInterrupted extends Error {
	constructor() {
		super("The session was interrupted; its work is kept in the store");
		this.name = "SessionInterrupted";
	}
}

/** Runs the session once, as described on `RunSessionOptions`. An "ask" is blocked: nobody is there to answer. */
export async function runSession(options: RunSessionOptions): Promise<RunSessionResult> {
	const context: Context = BACKGROUND_CONTEXT;
	const lock = await acquireStoreLock(options.store, { waitMs: options.lockWaitMs, signal: options.signal });
	try {
		options.signal?.throwIfAborted();
		const host = await openDurableHost(
			{
				storage: await openNodeSqliteStorage(options.store),
				models: options.models,
				cwd: options.cwd,
				agentDir: options.agentDir,
				contextRoot: options.contextRoot,
				instructions: options.instructions,
				skills: options.skills,
				permission: {
					mode: () => options.mode,
					projectTrusted: options.projectTrusted,
					ask: { kind: "block" },
				},
				onReport: options.onReport,
			},
			context,
		);
		try {
			return await interruptible(options.signal, async () => {
				const root = await host.harness.root(context, {
					agent: { model: options.model, cwd: options.cwd, thinkingLevel: options.thinkingLevel },
				});
				const newestBefore = (await root.entries({ order: "descending" }, 1, undefined, context)).items[0]?.id;
				host.harness.resume();
				if (options.input === undefined) {
					await root.waitForIdle(context);
					const counted = await count(root, undefined, context);
					return { status: "idle", resumed: false, ...counted };
				}
				const submission = await root.submit(
					{ type: "input", content: options.input, requestId: options.requestId },
					context,
				);
				const settled = await submission.wait(context);
				const placed = settled.type === "input" ? settled.entry : undefined;
				const resumed =
					placed !== undefined &&
					newestBefore !== undefined &&
					(await root.entries({ minEntryId: placed, maxEntryId: newestBefore }, 1, undefined, context)).items
						.length > 0;
				const counted = await count(root, placed, context);
				if (settled.status === "done" && settled.type === "input") {
					const answer = await root.commit((tx) => tx.entry(AssistantEntry, settled.answer), context);
					return { status: "answered", resumed, ...counted, text: textOf(answer) };
				}
				return {
					status: "unanswered",
					resumed,
					...counted,
					text: "",
					reason: settled.status === "unanswered" ? settled.reason : `settled as ${settled.status}`,
				};
			});
		} finally {
			await host.close(context);
		}
	} finally {
		lock.release();
	}
}

/** `work()`, given up with `SessionInterrupted` as soon as the signal aborts. */
async function interruptible<T>(signal: AbortSignal | undefined, work: () => Promise<T>): Promise<T> {
	if (signal === undefined) return work();
	if (signal.aborted) throw new SessionInterrupted();
	let onAbort: (() => void) | undefined;
	const interrupted = new Promise<never>((_resolve, reject) => {
		onAbort = () => reject(new SessionInterrupted());
		signal.addEventListener("abort", onAbort, { once: true });
	});
	const running = work();
	// The work loses the race when interrupted; what it rejects with after the session closes is not an error to report.
	running.catch(() => {});
	try {
		return await Promise.race([running, interrupted]);
	} finally {
		if (onAbort !== undefined) signal.removeEventListener("abort", onAbort);
	}
}

/** Usage, tool results and the newest answer's text over the entries from `from` on, or over all of them. */
async function count(
	conversation: Conversation,
	from: EntryId | undefined,
	context: Context,
): Promise<Pick<RunSessionResult, "usage" | "toolCalls" | "text">> {
	let inputTokens = 0;
	let outputTokens = 0;
	let costUsd = 0;
	let toolCalls = 0;
	let text = "";
	let cursor: Awaited<ReturnType<Conversation["entries"]>>["next"];
	do {
		const page = await conversation.entries({ order: "ascending", minEntryId: from }, PAGE, cursor, context);
		for (const entry of page.items) {
			if (ToolResultEntry.is(entry)) toolCalls++;
			if (!AssistantEntry.is(entry)) continue;
			const message = entry.model?.[0];
			if (message?.role !== "assistant") continue;
			inputTokens += message.usage.input;
			outputTokens += message.usage.output;
			costUsd += message.usage.cost.total;
			text = textOf(entry);
		}
		cursor = page.next;
	} while (cursor !== undefined);
	return { usage: { inputTokens, outputTokens, costUsd }, toolCalls, text };
}

/** The text parts of an entry's model message, joined. */
function textOf(entry: EntryRecord | undefined): string {
	const message = entry?.model?.[0];
	if (message === undefined) return "";
	if (typeof message.content === "string") return message.content;
	return message.content.map((part) => (part.type === "text" ? part.text : "")).join("");
}
