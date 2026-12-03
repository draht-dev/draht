/**
 * A Durable session resumed from the phone, over the public protocol.
 *
 * Two kinds of real process, neither imported: the daemon its own bin starts (`bun packages/gateway/src/cli.ts`,
 * with `--registry`), and the `draht-durable` host it spawns from that registry. A `session_spawn` frame starts the
 * session; the host is stopped; the session stays in the fleet and in `GET /history` as a resumable history row,
 * because the host left a header beside its store; a `session_resume` frame starts the registry's harness again for
 * the SAME id, which reopens the SAME store.
 *
 * This is also what holds the header's spelling together: the host writes it (`durable-host/src/session-header.ts`)
 * and geist-core's history index reads it, and neither imports the other.
 */

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
	chmodSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	realpathSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import {
	FleetFrameSchema,
	GEIST_PROTOCOL_FAMILY,
	GEIST_PROTOCOL_VERSION,
	type GeistConfig,
	type GeistServerFrame,
	ServerFrameSchema,
	type SessionResumedFrame,
	type SessionSpawnedFrame,
} from "@draht/geist-protocol";
import { reapPgids, uniqueMarker } from "./helpers/process-table.js";

const REPO_ROOT = resolve(import.meta.dir, "..", "..", "..", "..");
const GATEWAY_CLI = join(REPO_ROOT, "packages", "gateway", "src", "cli.ts");
const DURABLE_HOST = join(REPO_ROOT, "packages", "durable-host", "src", "main.ts");
const TOKEN = "durable-session-resume-e2e-token";
const HARNESS_ID = "draht-durable";
const PROJECT_ID = "fixture";

const cleanup: string[] = [];
const children: Bun.Subprocess[] = [];
const pgids = new Set<number>();
const marker = uniqueMarker("dsr");

let agentDir: string;
let socketDir: string;
let projectRoot: string;
let httpBase: string;
let wsBase: string;
let daemonStderr: { text: string };

/** Under `/tmp`: a unix socket path over ~104 bytes fails to bind. */
function tempDir(prefix: string): string {
	const dir = mkdtempSync(`/tmp/${prefix}`);
	cleanup.push(dir);
	return realpathSync(dir);
}

async function until<T>(
	probe: () => T | undefined | false | null | Promise<T | undefined | false | null>,
	what: string | (() => string),
	timeoutMs = 30_000,
): Promise<T> {
	const deadline = Date.now() + timeoutMs;
	for (;;) {
		const value = await probe();
		if (value) return value as T;
		if (Date.now() >= deadline) {
			throw new Error(`timed out after ${timeoutMs} ms waiting for ${typeof what === "function" ? what() : what}`);
		}
		await Bun.sleep(50);
	}
}

function collect(stream: ReadableStream<Uint8Array>, sink: { text: string }): void {
	void (async () => {
		const decoder = new TextDecoder();
		for await (const chunk of stream) sink.text += decoder.decode(chunk, { stream: true });
	})().catch(() => {});
}

function freeLoopbackPort(): number {
	const probe = Bun.serve({ port: 0, hostname: "127.0.0.1", fetch: () => new Response("probe") });
	const claimed = probe.port;
	probe.stop(true);
	if (claimed === undefined) throw new Error("the port probe bound no TCP port");
	return claimed;
}

async function fleetRow(id: string): Promise<Record<string, unknown> | undefined> {
	const response = await fetch(`${httpBase}/fleet`, { headers: { Authorization: `Bearer ${TOKEN}` } });
	if (!response.ok) throw new Error(`GET /fleet answered ${response.status}`);
	const body = (await response.json()) as { sessions?: Record<string, unknown>[] };
	FleetFrameSchema.parse(body);
	return (body.sessions ?? []).find((row) => row.id === id);
}

async function historyRow(id: string): Promise<Record<string, unknown> | undefined> {
	const response = await fetch(`${httpBase}/history?limit=500`, { headers: { Authorization: `Bearer ${TOKEN}` } });
	if (!response.ok) throw new Error(`GET /history answered ${response.status}`);
	const body = (await response.json()) as { sessions: Record<string, unknown>[] };
	return body.sessions.find((row) => row.id === id);
}

/** One `/attach` connection: hello, then `frame`, then the first server frame of type `answer`. */
async function ask<T extends GeistServerFrame>(frame: Record<string, unknown>, answer: T["type"]): Promise<T> {
	const ws = new (WebSocket as unknown as new (url: string, opts: { headers: Record<string, string> }) => WebSocket)(
		`${wsBase}/attach`,
		{ headers: { Authorization: `Bearer ${TOKEN}` } },
	);
	const frames: GeistServerFrame[] = [];
	ws.addEventListener("message", (event: MessageEvent) => {
		frames.push(ServerFrameSchema.parse(JSON.parse(String(event.data))));
	});
	await new Promise<void>((res, rej) => {
		ws.addEventListener("open", () => res());
		ws.addEventListener("error", () => rej(new Error("the daemon refused a socket at /attach")));
	});
	try {
		ws.send(
			JSON.stringify({
				type: "hello",
				protocol: GEIST_PROTOCOL_FAMILY,
				version: GEIST_PROTOCOL_VERSION,
				client: { name: "durable-session-resume-e2e", version: "0.0.0" },
			}),
		);
		await until(() => frames.find((each) => each.type === "server_hello"), "server_hello");
		ws.send(JSON.stringify(frame));
		return (await until(
			() => frames.find((each) => each.type === answer),
			() => `${answer} (saw: ${frames.map((each) => each.type).join(", ")})`,
			// Past the spawner's 30 s handshake deadline, so a slow child is answered by its typed refusal.
			45_000,
		)) as T;
	} finally {
		try {
			ws.close();
		} catch {}
	}
}

/** The pid in `<id>.lock`: the process holding the session's socket. */
function socketHolder(id: string): number {
	return Number(readFileSync(join(socketDir, `${id}.lock`), "utf8").split("\n")[0]);
}

beforeAll(async () => {
	agentDir = tempDir("dsrA-");
	socketDir = join(agentDir, "sockets");
	const home = tempDir("dsrH-");
	projectRoot = join(tempDir("dsrP-"), marker);
	mkdirSync(projectRoot);

	const registry: GeistConfig = {
		// A model is named so the host needs no settings; nothing in this file sends it a request.
		harness: { default: HARNESS_ID, agents: { [HARNESS_ID]: { cmd: DURABLE_HOST, args: ["--model", "none/none"] } } },
		projects: { [PROJECT_ID]: { root: projectRoot } },
		approvedRoots: [REPO_ROOT, realpathSync("/tmp")],
	};
	// The loader refuses a registry that is not a 0600 file in a 0700 directory. JSON is valid YAML.
	const registryPath = join(tempDir("dsrR-"), "config.yaml");
	writeFileSync(registryPath, JSON.stringify(registry));
	chmodSync(registryPath, 0o600);

	const port = freeLoopbackPort();
	daemonStderr = { text: "" };
	const daemon = Bun.spawn(["bun", GATEWAY_CLI, "--port", String(port), "--auth", TOKEN, "--registry", registryPath], {
		env: { PATH: process.env.PATH ?? "", HOME: home, TMPDIR: home, DRAHT_CODING_AGENT_DIR: agentDir },
		stdin: "ignore",
		stdout: "ignore",
		stderr: "pipe",
	});
	children.push(daemon);
	collect(daemon.stderr as ReadableStream<Uint8Array>, daemonStderr);
	await until(
		() => daemonStderr.text.includes("draht-gateway listening"),
		() => `the daemon to report a bound port (stderr: ${daemonStderr.text})`,
	);
	httpBase = `http://127.0.0.1:${port}`;
	wsBase = `ws://127.0.0.1:${port}`;
}, 60_000);

afterAll(() => {
	// Detached, in their own groups: killing the daemon does not kill the sessions it started.
	reapPgids(pgids);
	for (const child of children) {
		try {
			child.kill("SIGKILL");
		} catch {}
	}
	for (const dir of cleanup) rmSync(dir, { recursive: true, force: true });
});

describe("a Durable session started from the phone", () => {
	test("stays in the history once its host is gone, and a resume brings back the same session", async () => {
		const spawned = await ask<SessionSpawnedFrame>(
			{ type: "session_spawn", harnessId: HARNESS_ID, projectId: PROJECT_ID },
			"session_spawned",
		);
		expect(spawned.code).toBe("spawned");
		const id = spawned.sessionId;
		if (id === undefined) throw new Error("session_spawned carried no session id");
		const firstPid = socketHolder(id);
		pgids.add(firstPid);

		const store = join(agentDir, "durable", `${id}.sqlite`);
		const headerPath = join(agentDir, "durable", `${id}.session.json`);
		const header = await until(
			() => existsSync(headerPath) && readFileSync(headerPath, "utf8"),
			"the session header",
		);
		expect(JSON.parse(header)).toMatchObject({ type: "session", id, cwd: projectRoot });
		const storeInode = statSync(store).ino;

		// While it runs it is a socket row, and already history.
		expect(await fleetRow(id)).toMatchObject({ origin: "socket", attachable: true, pid: firstPid });
		expect(await historyRow(id)).toEqual({
			id,
			cwd: projectRoot,
			startedAt: JSON.parse(header).timestamp,
			path: headerPath,
			harness: HARNESS_ID,
		});

		// The host stops; the session does not.
		process.kill(-firstPid, "SIGTERM");
		await until(async () => {
			const row = await fleetRow(id);
			return row?.origin === "history" && row;
		}, "the session to fall back to a history row");
		expect(await fleetRow(id)).toMatchObject({ origin: "history", attachable: false, resumable: true });
		expect(existsSync(store)).toBe(true);

		const resumed = await ask<SessionResumedFrame>({ type: "session_resume", sessionId: id }, "session_resumed");
		expect(resumed).toMatchObject({ sessionId: id, ok: true, code: "resumed" });

		const secondPid = socketHolder(id);
		pgids.add(secondPid);
		expect(secondPid).not.toBe(firstPid);
		expect(await fleetRow(id)).toMatchObject({ origin: "socket", attachable: true, pid: secondPid });
		// The same store, continued: not a new session under the old id.
		expect(statSync(store).ino).toBe(storeInode);
		expect(readFileSync(headerPath, "utf8")).toBe(header);

		const again = await ask<SessionResumedFrame>({ type: "session_resume", sessionId: id }, "session_resumed");
		expect(again).toMatchObject({ sessionId: id, code: "already_live" });
		expect(socketHolder(id)).toBe(secondPid);
	}, 180_000);
});
