// The hosted agent end to end, with a scripted model: its tools run in the session's directory behind draht's
// permission gate, and a call parked for a person survives the process that asked.
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ToolResultMessage } from "@draht/ai";
import { createModels } from "@draht/ai/models";
import { fauxAssistantMessage, fauxProvider, fauxToolCall } from "@draht/ai/providers/faux";
import { BACKGROUND_CONTEXT } from "@draht/chord/context";
import type { PermissionMode, PermissionRule } from "@draht/coding-agent";
import { type Conversation, MemoryStorage, type Storage, ToolResultEntry } from "@draht/durable";
import { openNodeSqliteStorage } from "@draht/durable/storage/sqlite/node";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
	type AskPolicy,
	answerPermission,
	type DurableHost,
	openDurableHost,
	type PermissionQuestion,
} from "../src/index.ts";

const context = BACKGROUND_CONTEXT;
const MODEL = { provider: "faux", modelId: "faux-1" };
const HOUR = 60 * 60 * 1000;

/** A model that answers with the scripted messages, in order. */
function scriptedModels() {
	const faux = fauxProvider();
	const models = createModels();
	models.setProvider(faux.provider);
	return { faux, models };
}

/** One tool call as the model's whole answer. */
const calls = (name: string, args: Parameters<typeof fauxToolCall>[1]) =>
	fauxAssistantMessage(fauxToolCall(name, args), { stopReason: "toolUse" });

/** The text of the conversation's newest tool result, and whether it is an error. */
async function newestToolResult(conversation: Conversation): Promise<{ text: string; isError: boolean }> {
	const page = await conversation.entries({ order: "descending" }, 20, undefined, context);
	const message = page.items.find((entry) => ToolResultEntry.is(entry))?.model?.[0] as ToolResultMessage;
	const text = message.content.map((part) => (part.type === "text" ? part.text : "")).join("");
	return { text, isError: message.isError };
}

/** Resolves with the next question the gate asks. */
function nextQuestion(asked: PermissionQuestion[]): Promise<PermissionQuestion> {
	const seen = asked.length;
	return new Promise((resolve) => {
		const poll = () => {
			const question = asked[seen];
			if (question === undefined) setTimeout(poll, 2);
			else resolve(question);
		};
		poll();
	});
}

describe("a hosted Durable agent", () => {
	let workspace: string;
	let agentDir: string;
	let host: DurableHost | undefined;

	beforeEach(() => {
		workspace = mkdtempSync(join(tmpdir(), "draht-durable-host-"));
		agentDir = mkdtempSync(join(tmpdir(), "draht-durable-host-agent-"));
	});

	afterEach(async () => {
		await host?.close(context);
		host = undefined;
		rmSync(workspace, { recursive: true, force: true });
		rmSync(agentDir, { recursive: true, force: true });
	});

	/** Opens a host over `storage` whose gate uses exactly `rules`. */
	async function open(options: {
		storage?: Storage;
		models: ReturnType<typeof scriptedModels>["models"];
		mode?: PermissionMode;
		rules?: readonly PermissionRule[];
		ask?: AskPolicy;
	}): Promise<Conversation> {
		host = await openDurableHost(
			{
				storage: options.storage ?? new MemoryStorage(),
				models: options.models,
				cwd: workspace,
				agentDir,
				contextRoot: workspace,
				permission: {
					mode: () => options.mode ?? "ask",
					rules: options.rules === undefined ? undefined : () => options.rules ?? [],
					ask: options.ask ?? { kind: "block" },
				},
			},
			context,
		);
		return host.harness.root(context, { agent: { model: MODEL, cwd: workspace } });
	}

	it("runs an allowed tool in the session's directory", async () => {
		const { faux, models } = scriptedModels();
		faux.setResponses([calls("write", { path: "note.txt", content: "kept" }), fauxAssistantMessage("Written.")]);
		const root = await open({ models, rules: [{ tool: "write", action: "allow" }] });

		const settled = await (await root.submit({ type: "input", content: "Write the note" }, context)).wait(context);

		expect(settled.status).toBe("done");
		expect(readFileSync(join(workspace, "note.txt"), "utf8")).toBe("kept");
	});

	it("blocks a call a rule denies, with the gate's reason as the tool result", async () => {
		const { faux, models } = scriptedModels();
		faux.setResponses([calls("write", { path: "note.txt", content: "never" }), fauxAssistantMessage("Refused.")]);
		const root = await open({ models, rules: [{ tool: "write", action: "deny" }] });

		await (await root.submit({ type: "input", content: "Write the note" }, context)).wait(context);

		const result = await newestToolResult(root);
		expect(result.isError).toBe(true);
		expect(result.text).toContain("write");
		expect(existsSync(join(workspace, "note.txt"))).toBe(false);
	});

	it("blocks a call that needs approval when nobody can be asked", async () => {
		const { faux, models } = scriptedModels();
		faux.setResponses([calls("write", { path: "note.txt", content: "never" }), fauxAssistantMessage("Refused.")]);
		const root = await open({ models, rules: [{ tool: "write", action: "approve" }], ask: { kind: "block" } });

		await (await root.submit({ type: "input", content: "Write the note" }, context)).wait(context);

		const result = await newestToolResult(root);
		expect(result.isError).toBe(true);
		expect(result.text).toContain("nobody is available to approve it");
		expect(existsSync(join(workspace, "note.txt"))).toBe(false);
	});

	it("applies draht's default rules and mode when the host names none", async () => {
		const { faux, models } = scriptedModels();
		faux.setResponses([
			calls("bash", { command: "echo safe > safe.txt" }),
			calls("bash", { command: "rm -rf /" }),
			fauxAssistantMessage("Done."),
		]);
		const root = await open({ models, mode: "auto" });

		await (await root.submit({ type: "input", content: "Clean up" }, context)).wait(context);

		expect(existsSync(join(workspace, "safe.txt"))).toBe(true);
		const result = await newestToolResult(root);
		expect(result.isError).toBe(true);
		expect(result.text).toContain("dangerous pattern");
	});

	it("parks a call that needs approval and runs it once a person allows it", async () => {
		const { faux, models } = scriptedModels();
		faux.setResponses([calls("write", { path: "note.txt", content: "approved" }), fauxAssistantMessage("Written.")]);
		const asked: PermissionQuestion[] = [];
		const root = await open({
			models,
			rules: [{ tool: "write", action: "approve" }],
			ask: { kind: "park", timeoutMs: HOUR, ask: (question) => asked.push(question) },
		});

		const submission = await root.submit({ type: "input", content: "Write the note" }, context);
		const question = await nextQuestion(asked);

		expect(question.toolName).toBe("write");
		expect(question.arguments).toEqual({ path: "note.txt", content: "approved" });
		expect(existsSync(join(workspace, "note.txt"))).toBe(false);
		expect(await answerPermission(host!.harness, question, true, context)).toBe("delivered");
		expect((await submission.wait(context)).status).toBe("done");
		expect(readFileSync(join(workspace, "note.txt"), "utf8")).toBe("approved");
	});

	it("blocks a parked call a person denies", async () => {
		const { faux, models } = scriptedModels();
		faux.setResponses([calls("write", { path: "note.txt", content: "never" }), fauxAssistantMessage("Refused.")]);
		const asked: PermissionQuestion[] = [];
		const root = await open({
			models,
			rules: [{ tool: "write", action: "approve" }],
			ask: { kind: "park", timeoutMs: HOUR, ask: (question) => asked.push(question) },
		});

		const submission = await root.submit({ type: "input", content: "Write the note" }, context);
		await answerPermission(host!.harness, await nextQuestion(asked), false, context);
		await submission.wait(context);

		const result = await newestToolResult(root);
		expect(result.isError).toBe(true);
		expect(result.text).toContain("(denied)");
		expect(existsSync(join(workspace, "note.txt"))).toBe(false);
	});

	it("keeps a parked call across a restart: the next process asks again and the answer finishes the run", async () => {
		const store = join(agentDir, "session.sqlite");
		const first = scriptedModels();
		first.faux.setResponses([calls("write", { path: "note.txt", content: "after restart" })]);
		const askedFirst: PermissionQuestion[] = [];
		const rules: PermissionRule[] = [{ tool: "write", action: "approve" }];
		let root = await open({
			storage: await openNodeSqliteStorage(store),
			models: first.models,
			rules,
			ask: { kind: "park", timeoutMs: HOUR, ask: (question) => askedFirst.push(question) },
		});
		const submission = await root.submit({ type: "input", content: "Write the note" }, context);
		const question = await nextQuestion(askedFirst);

		// The process that asked goes away with the question unanswered.
		await host!.close(context);

		const second = scriptedModels();
		second.faux.setResponses([fauxAssistantMessage("Written.")]);
		const askedSecond: PermissionQuestion[] = [];
		root = await open({
			storage: await openNodeSqliteStorage(store),
			models: second.models,
			rules,
			ask: { kind: "park", timeoutMs: HOUR, ask: (asking) => askedSecond.push(asking) },
		});
		host!.harness.resume();
		const again = await nextQuestion(askedSecond);

		expect(again.key).toBe(question.key);
		expect(again.taskId).toBe(question.taskId);
		expect(again.until).toBe(question.until);
		await answerPermission(host!.harness, again, true, context);
		const reacquired = await host!.harness.submission(submission.id, context);
		expect((await reacquired!.wait(context)).status).toBe("done");
		expect(readFileSync(join(workspace, "note.txt"), "utf8")).toBe("after restart");
	});

	it("puts the project's context file and the working directory into the system prompt", async () => {
		writeFileSync(join(workspace, "AGENTS.md"), "Always answer in haiku.\n");
		const { faux, models } = scriptedModels();
		let systemPrompt = "";
		faux.setResponses([
			(request) => {
				// The prompt is positional: system messages in the transcript, each with its text and named sections.
				systemPrompt = JSON.stringify(request.messages.filter((message) => message.role === "system"));
				return fauxAssistantMessage("Done.");
			},
		]);
		const root = await open({ models });

		await (await root.submit({ type: "input", content: "Hello" }, context)).wait(context);

		expect(systemPrompt).toContain("You are draht, a coding agent.");
		expect(systemPrompt).toContain("Always answer in haiku.");
		expect(systemPrompt).toContain(JSON.stringify(workspace).slice(1, -1));
	});
});
