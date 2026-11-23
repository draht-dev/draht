// `runSession()`: one process's share of a session kept in a SQLite file. An input named by a request id is answered
// once across processes, and only one process holds a store at a time.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createModels } from "@draht/ai/models";
import { fauxAssistantMessage, fauxProvider, fauxToolCall } from "@draht/ai/providers/faux";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
	acquireStoreLock,
	type RunSessionOptions,
	runSession,
	SessionInterrupted,
	StoreBusyError,
	stopStoreHolder,
	storeHolder,
	storeLockPath,
} from "../src/index.ts";

const MODEL = { provider: "faux", modelId: "faux-1" };

type Faux = ReturnType<typeof fauxProvider>;
type Responses = Parameters<Faux["setResponses"]>[0];
type Responder = Extract<Responses[number], (...args: never[]) => unknown>;

/** A model that answers with the scripted messages, in order. */
function scriptedModels(responses: Responses) {
	const faux = fauxProvider();
	const models = createModels();
	models.setProvider(faux.provider);
	faux.setResponses(responses);
	return models;
}

/** Writes `note.txt` first, then says it is done: the right next step whatever the transcript already holds. */
const writeThenDone: Responder = (request) =>
	request.messages.at(-1)?.role === "toolResult"
		? fauxAssistantMessage("Done.")
		: fauxAssistantMessage(fauxToolCall("write", { path: "note.txt", content: "kept" }), { stopReason: "toolUse" });

describe("a session run", () => {
	let workspace: string;
	let agentDir: string;
	let store: string;

	beforeEach(() => {
		workspace = mkdtempSync(join(tmpdir(), "draht-durable-run-"));
		agentDir = mkdtempSync(join(tmpdir(), "draht-durable-run-agent-"));
		store = join(agentDir, "session.sqlite");
	});

	afterEach(() => {
		rmSync(workspace, { recursive: true, force: true });
		rmSync(agentDir, { recursive: true, force: true });
	});

	/** The options every run of the test session shares. */
	const options = (extra: Partial<RunSessionOptions> & Pick<RunSessionOptions, "models">): RunSessionOptions => ({
		store,
		cwd: workspace,
		model: MODEL,
		mode: "yolo",
		agentDir,
		contextRoot: workspace,
		...extra,
	});

	it("answers an input and counts the tool calls it took", async () => {
		const result = await runSession(
			options({ models: scriptedModels([writeThenDone, writeThenDone]), input: "Write the note" }),
		);

		expect(result).toMatchObject({ status: "answered", text: "Done.", resumed: false, toolCalls: 1 });
		expect(readFileSync(join(workspace, "note.txt"), "utf8")).toBe("kept");
		expect(existsSync(storeLockPath(store))).toBe(false);
	});

	it("returns the answer already given when the same request id is sent again, without asking the model", async () => {
		await runSession(
			options({
				models: scriptedModels([writeThenDone, writeThenDone]),
				input: "Write the note",
				requestId: "beat-1",
			}),
		);

		// No scripted responses: a model request would fail the run.
		const again = await runSession(
			options({ models: scriptedModels([]), input: "A different text, same request", requestId: "beat-1" }),
		);

		expect(again).toMatchObject({ status: "answered", text: "Done.", resumed: true, toolCalls: 1 });
	});

	it("finishes an interrupted input in the next process", async () => {
		const stop = new AbortController();
		const interrupting: Responder = (...args) => {
			// The process is stopped while the model is answering.
			stop.abort();
			return writeThenDone(...args);
		};

		await expect(
			runSession(
				options({
					models: scriptedModels([interrupting]),
					input: "Write the note",
					requestId: "beat-1",
					signal: stop.signal,
				}),
			),
		).rejects.toBeInstanceOf(SessionInterrupted);
		expect(existsSync(storeLockPath(store))).toBe(false);

		const result = await runSession(
			options({
				models: scriptedModels([writeThenDone, writeThenDone, writeThenDone]),
				input: "Write the note",
				requestId: "beat-1",
			}),
		);

		expect(result).toMatchObject({ status: "answered", text: "Done.", resumed: true });
		expect(readFileSync(join(workspace, "note.txt"), "utf8")).toBe("kept");
	});

	it("without an input, finishes what is left and returns the newest answer", async () => {
		await runSession(options({ models: scriptedModels([writeThenDone, writeThenDone]), input: "Write the note" }));

		const result = await runSession(options({ models: scriptedModels([]) }));

		expect(result).toMatchObject({ status: "idle", text: "Done.", toolCalls: 1 });
	});

	it("puts the instructions and the named skills into the system prompt", async () => {
		const skillDir = join(agentDir, "skills", "release-notes");
		mkdirSync(skillDir, { recursive: true });
		writeFileSync(
			join(skillDir, "SKILL.md"),
			"---\nname: release-notes\ndescription: Write release notes from commit subjects.\n---\n\nSteps.\n",
		);
		let systemPrompt = "";
		const capture: Responder = (request) => {
			systemPrompt = JSON.stringify(request.messages.filter((message) => message.role === "system"));
			return fauxAssistantMessage("Done.");
		};

		await runSession(
			options({
				models: scriptedModels([capture]),
				input: "Hello",
				instructions: "Never touch the check files.",
				skills: [join(skillDir, "SKILL.md")],
			}),
		);

		expect(systemPrompt).toContain("Never touch the check files.");
		expect(systemPrompt).toContain("release-notes");
		expect(systemPrompt).toContain("Write release notes from commit subjects.");
	});
});

describe("the store lock", () => {
	let dir: string;
	let store: string;

	beforeEach(() => {
		dir = mkdtempSync(join(tmpdir(), "draht-durable-lock-"));
		store = join(dir, "session.sqlite");
	});

	afterEach(() => {
		rmSync(dir, { recursive: true, force: true });
	});

	it("refuses a store another live process holds", async () => {
		// The test runner's parent is alive for the whole test.
		writeFileSync(storeLockPath(store), `${process.ppid}\n`);

		await expect(acquireStoreLock(store)).rejects.toBeInstanceOf(StoreBusyError);
		await expect(
			runSession({ store, cwd: dir, model: MODEL, mode: "yolo", models: scriptedModels([]), input: "Hello" }),
		).rejects.toBeInstanceOf(StoreBusyError);
	});

	it("takes over a lock whose holder is dead", async () => {
		const dead = spawnSync(process.execPath, ["-e", ""]).pid;
		writeFileSync(storeLockPath(store), `${dead}\n`);

		const lock = await acquireStoreLock(store);

		expect(storeHolder(store)).toBe(process.pid);
		lock.release();
		expect(existsSync(storeLockPath(store))).toBe(false);
	});

	it("waits for a holder that releases in time", async () => {
		// Another process holds the store for a moment.
		const holder = spawn(process.execPath, ["-e", "setTimeout(() => {}, 400)"], { stdio: "ignore" });
		writeFileSync(storeLockPath(store), `${holder.pid}\n`);

		const started = Date.now();
		const lock = await acquireStoreLock(store, { waitMs: 5000 });

		expect(Date.now() - started).toBeGreaterThanOrEqual(200);
		expect(storeHolder(store)).toBe(process.pid);
		lock.release();
	});

	it("refuses a second holder in the same process", async () => {
		const first = await acquireStoreLock(store);

		await expect(acquireStoreLock(store, { waitMs: 200 })).rejects.toBeInstanceOf(StoreBusyError);
		first.release();
		(await acquireStoreLock(store)).release();
	});

	it("stops the process that holds a store", async () => {
		const holder = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], {
			stdio: "ignore",
			detached: true,
		});
		const exited = new Promise<NodeJS.Signals | null>((resolve) =>
			holder.once("exit", (_code, signal) => resolve(signal)),
		);
		writeFileSync(storeLockPath(store), `${holder.pid}\n`);

		expect(await stopStoreHolder(store, 2000)).toBe(true);
		expect(await exited).toBe("SIGTERM");
		expect(storeHolder(store)).toBeUndefined();
		expect(await stopStoreHolder(store)).toBe(false);
	});
});
