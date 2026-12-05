// A hosted session on draht's attach socket, driven by a raw socket client as the gateway's bridge drives it: input
// in, the transcript out, a parked tool call asked as a permission frame, and the ask kept across a restart.
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { connect, type Socket } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createModels } from "@draht/ai/models";
import { fauxAssistantMessage, fauxProvider, fauxToolCall } from "@draht/ai/providers/faux";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { type AttachableSession, StoreBusyError, serveAttachable } from "../src/index.ts";

const MODEL = { provider: "faux", modelId: "faux-1" };
const HOUR = 60 * 60 * 1000;

type Faux = ReturnType<typeof fauxProvider>;
type Responses = Parameters<Faux["setResponses"]>[0];

type Frame = { type: string } & Record<string, unknown>;

/** A socket client that records every frame it receives. */
class Client {
	readonly frames: Frame[] = [];
	readonly #socket: Socket;
	#buffer = "";

	private constructor(socket: Socket) {
		this.#socket = socket;
		socket.setEncoding("utf8");
		socket.on("data", (chunk: string) => {
			this.#buffer += chunk;
			let newline = this.#buffer.indexOf("\n");
			while (newline >= 0) {
				const line = this.#buffer.slice(0, newline);
				this.#buffer = this.#buffer.slice(newline + 1);
				if (line.trim() !== "") this.frames.push(JSON.parse(line) as Frame);
				newline = this.#buffer.indexOf("\n");
			}
		});
	}

	static async attach(
		socketPath: string,
		clientId: string,
		capabilities: string[] = ["permission-relay"],
	): Promise<Client> {
		const socket = connect(socketPath);
		await new Promise<void>((resolve, reject) => {
			socket.once("connect", resolve);
			socket.once("error", reject);
		});
		const client = new Client(socket);
		client.send({ type: "attach", clientId, mode: "read-write", capabilities });
		await client.next((frame) => frame.type === "session_metadata");
		return client;
	}

	send(frame: Frame): void {
		this.#socket.write(`${JSON.stringify(frame)}\n`);
	}

	/** Resolves with the first frame received so far or later that `match` accepts. */
	next(match: (frame: Frame) => boolean, timeoutMs = 10_000): Promise<Frame> {
		const started = Date.now();
		return new Promise((resolve, reject) => {
			const poll = () => {
				const found = this.frames.find(match);
				if (found !== undefined) resolve(found);
				else if (Date.now() - started > timeoutMs)
					reject(new Error(`no matching frame; got ${JSON.stringify(this.frames)}`));
				else setTimeout(poll, 5);
			};
			poll();
		});
	}

	/** Everything the session printed so far. */
	output(): string {
		return this.frames
			.filter((frame) => frame.type === "output")
			.map((frame) => String(frame.data))
			.join("");
	}

	close(): void {
		this.#socket.destroy();
	}
}

/** Waits until `check` holds. */
async function until(check: () => boolean, timeoutMs = 10_000): Promise<void> {
	const started = Date.now();
	while (!check()) {
		if (Date.now() - started > timeoutMs) throw new Error("condition not reached in time");
		await new Promise((resolve) => setTimeout(resolve, 5));
	}
}

describe("a session served on the attach socket", () => {
	let workspace: string;
	let agentDir: string;
	let socketDir: string;
	let store: string;
	const sessions: AttachableSession[] = [];
	const clients: Client[] = [];

	beforeEach(() => {
		workspace = mkdtempSync(join(tmpdir(), "draht-durable-attach-"));
		agentDir = mkdtempSync(join(tmpdir(), "draht-durable-attach-agent-"));
		socketDir = join(agentDir, "sockets");
		store = join(agentDir, "session.sqlite");
	});

	afterEach(async () => {
		for (const client of clients.splice(0)) client.close();
		for (const session of sessions.splice(0)) await session.stop();
		rmSync(workspace, { recursive: true, force: true });
		rmSync(agentDir, { recursive: true, force: true });
	});

	/** Serves the test session in "ask" mode with draht's default rules: reads run, a shell command is asked. */
	async function serve(responses: Responses): Promise<AttachableSession> {
		const faux = fauxProvider();
		const models = createModels();
		models.setProvider(faux.provider);
		faux.setResponses(responses);
		const session = await serveAttachable({
			sessionId: "s-1",
			socketDir,
			store,
			cwd: workspace,
			models,
			model: MODEL,
			mode: "ask",
			askTimeoutMs: HOUR,
			agentDir,
			contextRoot: workspace,
			projectTrusted: false,
		});
		sessions.push(session);
		return session;
	}

	async function attach(session: AttachableSession, clientId = "phone", capabilities?: string[]): Promise<Client> {
		const client = await Client.attach(session.socketPath, clientId, capabilities);
		clients.push(client);
		return client;
	}

	it("publishes the socket and its lock under the gateway's names", async () => {
		const session = await serve([]);

		expect(session.socketPath).toBe(join(socketDir, "s-1.sock"));
		expect(existsSync(join(socketDir, "s-1.sock"))).toBe(true);
		expect(readFileSync(join(socketDir, "s-1.lock"), "utf8").split("\n")[0]).toBe(String(process.pid));
		const client = await attach(session);
		const metadata = client.frames.find((frame) => frame.type === "session_metadata");
		expect(metadata).toMatchObject({ sessionId: "s-1", cwd: workspace });
	});

	it("answers input and streams the answer, the tool call and its result", async () => {
		const session = await serve([
			fauxAssistantMessage(fauxToolCall("read", { path: "README.md" }), { stopReason: "toolUse" }),
			fauxAssistantMessage("All read."),
		]);
		const client = await attach(session);

		client.send({ type: "input", clientId: "phone", data: "Read the readme" });
		await until(() => client.output().includes("All read."));

		const output = client.output();
		expect(output).toContain("[Tool: read]");
		expect(output.indexOf("[Tool: read]")).toBeLessThan(output.indexOf("All read."));
		expect(output.split("All read.")).toHaveLength(2);
	});

	it("sends a client that draws the conversation the tool call and its result as frames, not text", async () => {
		writeFileSync(join(workspace, "README.md"), "# the readme\n");
		const session = await serve([
			fauxAssistantMessage(fauxToolCall("read", { path: "README.md" }), { stopReason: "toolUse" }),
			fauxAssistantMessage("All read."),
		]);
		const phone = await attach(session, "phone", ["permission-relay", "transcript"]);
		const terminal = await attach(session, "terminal");

		phone.send({ type: "input", clientId: "phone", data: "Read the readme" });
		await until(() => phone.output().includes("All read.") && terminal.output().includes("All read."));

		const call = phone.frames.find((frame) => frame.type === "tool_call");
		expect(call).toMatchObject({ toolName: "read", summary: "README.md" });
		const result = phone.frames.find((frame) => frame.type === "tool_result");
		expect(result).toMatchObject({ toolCallId: call?.toolCallId, toolName: "read", isError: false });
		expect(result?.text).toContain("# the readme");
		expect(phone.output()).not.toContain("[Tool: read]");
		// The same call, as the text a client that does not draw it has always been sent.
		expect(terminal.output()).toContain("[Tool: read]");
		expect(terminal.frames.map((frame) => frame.type)).not.toContain("tool_call");
	});

	it("sends a client that attaches later the conversation so far, and again after a restart", async () => {
		writeFileSync(join(workspace, "README.md"), "# the readme\n");
		const first = await serve([
			fauxAssistantMessage(fauxToolCall("read", { path: "README.md" }), { stopReason: "toolUse" }),
			fauxAssistantMessage("All read."),
		]);
		const before = await attach(first);
		before.send({ type: "input", clientId: "phone", data: "Read the readme" });
		await until(() => before.output().includes("All read."));

		const late = await attach(first, "late", ["transcript"]);
		const transcript = await late.next((frame) => frame.type === "transcript");
		const expected = [
			{ kind: "user", text: "Read the readme" },
			{ kind: "tool_call", toolName: "read", summary: "README.md" },
			{ kind: "tool_result", toolName: "read", isError: false },
			{ kind: "assistant", text: "All read." },
		];
		expect(transcript).toMatchObject({ truncated: false, entries: expected });
		// Sent right after the metadata, before anything else.
		expect(late.frames.map((frame) => frame.type).slice(0, 2)).toEqual(["session_metadata", "transcript"]);

		await first.stop();
		sessions.splice(sessions.indexOf(first), 1);
		// Attached the moment the socket exists, as the phone does after a resume. The host publishes its socket before it
		// reads the store, so a transcript sent in between is empty and the one sent once the store is read replaces it.
		// In one process the store is usually read before the attach is handled, so this test does not reach that window;
		// the re-send itself is covered in coding-agent's socket-transcript test.
		const serving = serve([]);
		await until(() => existsSync(join(socketDir, "s-1.sock")));
		const resumed = await Client.attach(join(socketDir, "s-1.sock"), "resumed", ["transcript"]);
		clients.push(resumed);
		await serving;
		await until(() => {
			const all = resumed.frames.filter((frame) => frame.type === "transcript");
			const last = all[all.length - 1] as { entries?: unknown[] } | undefined;
			return (last?.entries?.length ?? 0) > 0;
		});
		const replayed = resumed.frames.filter((frame) => frame.type === "transcript").at(-1);
		expect(replayed).toMatchObject({ truncated: false, entries: expected });
	});

	it("asks a call that needs approval on the socket and runs it once allowed", async () => {
		const session = await serve([
			fauxAssistantMessage(fauxToolCall("bash", { command: "echo approved > note.txt" }), { stopReason: "toolUse" }),
			fauxAssistantMessage("Written."),
		]);
		const client = await attach(session);

		client.send({ type: "input", clientId: "phone", data: "Write the note" });
		const request = await client.next((frame) => frame.type === "permission_request");

		expect(request).toMatchObject({
			method: "confirm",
			toolName: "bash",
			command: "echo approved > note.txt",
			options: [
				{ id: "allow", label: "Allow" },
				{ id: "deny", label: "Deny" },
			],
		});
		expect(existsSync(join(workspace, "note.txt"))).toBe(false);
		client.send({ type: "permission_response", clientId: "phone", requestId: request.requestId, optionId: "allow" });

		const resolved = await client.next((frame) => frame.type === "permission_resolved");
		expect(resolved).toMatchObject({ requestId: request.requestId, decision: "approved", chosenOptionId: "allow" });
		await until(() => client.output().includes("Written."));
		expect(readFileSync(join(workspace, "note.txt"), "utf8")).toBe("approved\n");
	});

	it("refuses an answer to a request that is not pending, and an option that was not offered", async () => {
		const session = await serve([
			fauxAssistantMessage(fauxToolCall("bash", { command: "echo x > x.txt" }), { stopReason: "toolUse" }),
			fauxAssistantMessage("Refused."),
		]);
		const client = await attach(session);
		client.send({ type: "permission_response", clientId: "phone", requestId: "nope", optionId: "allow" });
		const unknown = await client.next((frame) => frame.type === "error");
		expect(unknown).toMatchObject({ code: "PERMISSION_UNKNOWN_REQUEST" });

		client.send({ type: "input", clientId: "phone", data: "Write" });
		const request = await client.next((frame) => frame.type === "permission_request");
		client.send({ type: "permission_response", clientId: "phone", requestId: request.requestId, optionId: "always" });

		await client.next((frame) => frame.type === "error" && frame.code === "PERMISSION_INVALID_OPTION");
		expect(existsSync(join(workspace, "x.txt"))).toBe(false);
	});

	it("keeps a parked call across a restart and shows it to a client that attaches afterwards", async () => {
		const first = await serve([
			fauxAssistantMessage(fauxToolCall("bash", { command: "echo later > later.txt" }), { stopReason: "toolUse" }),
		]);
		const before = await attach(first);
		before.send({ type: "input", clientId: "phone", data: "Write later" });
		const asked = await before.next((frame) => frame.type === "permission_request");

		// The host goes away with the question unanswered; its clients see the prompt taken down.
		await first.stop();
		sessions.splice(sessions.indexOf(first), 1);
		const cancelled = await before.next((frame) => frame.type === "permission_resolved");
		expect(cancelled).toMatchObject({ decision: "cancelled" });

		const second = await serve([fauxAssistantMessage("Written later.")]);
		const after = await attach(second, "laptop");
		const replayed = await after.next((frame) => frame.type === "permission_request");
		expect(replayed.requestId).toBe(asked.requestId);
		after.send({ type: "permission_response", clientId: "laptop", requestId: replayed.requestId, optionId: "allow" });

		await until(() => after.output().includes("Written later."));
		expect(readFileSync(join(workspace, "later.txt"), "utf8")).toBe("later\n");
	});

	it("refuses a second host for the same store", async () => {
		await serve([]);

		await expect(serve([])).rejects.toBeInstanceOf(StoreBusyError);
	});
});
