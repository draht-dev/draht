// The real spawner starts a `draht-durable` session with the argv it gives draht, and accepts it: the child claims
// `<id>.lock` with its own pid and publishes `<id>.sock` inside the handshake deadline. Stopping it leaves the
// session's store behind, and a second spawn of the same id opens that store again.
import { afterAll, describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { connect } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SessionSpawner } from "../session/spawn-primitive.js";

const REPO = join(import.meta.dir, "..", "..", "..", "..");
const DURABLE_HOST = join(REPO, "packages", "durable-host", "src", "main.ts");

const roots: string[] = [];
function tempRoot(prefix: string): string {
	const dir = realpathSync(mkdtempSync(join(tmpdir(), prefix)));
	roots.push(dir);
	return dir;
}

afterAll(() => {
	for (const dir of roots) rmSync(dir, { recursive: true, force: true });
});

/** The first frame the socket sends after an attach. */
function attachAndReadFirstFrame(socketPath: string): Promise<{ type: string } & Record<string, unknown>> {
	return new Promise((resolve, reject) => {
		const socket = connect(socketPath);
		let buffer = "";
		socket.setEncoding("utf8");
		socket.once("error", reject);
		socket.on("connect", () => {
			socket.write(`${JSON.stringify({ type: "attach", clientId: "e2e", mode: "read-only" })}\n`);
		});
		socket.on("data", (chunk: string) => {
			buffer += chunk;
			const newline = buffer.indexOf("\n");
			if (newline < 0) return;
			socket.destroy();
			resolve(JSON.parse(buffer.slice(0, newline)));
		});
	});
}

describe("a draht-durable harness spawned by the gateway", () => {
	test("joins the fleet under the spawner's own lock check, and keeps its store across a second spawn", async () => {
		const agentDir = tempRoot("dh-agent-");
		const project = tempRoot("dh-project-");
		const socketDir = join(agentDir, "sockets");
		const spawner = new SessionSpawner({ agentDir, socketDir });
		const launch = () =>
			spawner.launch({
				sessionId: "durable-e2e",
				executable: process.execPath,
				// A model is named so no settings are needed; no request is made in this test.
				leadingArgs: [DURABLE_HOST, "--model", "none/none"],
				projectRoot: project,
				credentialEnv: [],
			});

		const first = await launch();
		const lock = readFileSync(join(socketDir, "durable-e2e.lock"), "utf8").split("\n")[0];
		expect(lock).toBe(String(first.pid));
		expect(await attachAndReadFirstFrame(join(socketDir, "durable-e2e.sock"))).toMatchObject({
			type: "session_metadata",
			sessionId: "durable-e2e",
			cwd: project,
		});
		const store = join(agentDir, "durable", "durable-e2e.sqlite");
		expect(existsSync(store)).toBe(true);

		await spawner.stop(first.pid);
		expect(existsSync(join(socketDir, "durable-e2e.sock"))).toBe(false);
		expect(existsSync(join(socketDir, "durable-e2e.lock"))).toBe(false);
		expect(existsSync(store)).toBe(true);
		expect(existsSync(`${store}.lock`)).toBe(false);

		const second = await launch();
		expect(second.pid).not.toBe(first.pid);
		await spawner.stop(second.pid);
	}, 60_000);
});
