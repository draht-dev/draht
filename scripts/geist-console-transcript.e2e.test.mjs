/**
 * The conversation in the served console (geist/0.6): a tool call drawn as its own card while it runs, the
 * conversation so far drawn for a phone that opens the session later, and redrawn rather than doubled after a
 * dropped connection.
 *
 * Three real processes, none of them imported into this file, in the shape of
 * `scripts/geist-console-permission.e2e.test.mjs` (read its header for why each is spawned rather than constructed):
 *
 *   • the emitted draht binary (`packages/coding-agent/dist/cli.js`) with `--attachable` against the keyless stub
 *     provider, SCRIPTED to run one real `bash` command, in `yolo` mode so nothing is asked;
 *   • a daemon on an ephemeral loopback port serving the bundle at `/ui`, with a device store;
 *   • headless Chromium, through `scripts/browser-harness.mjs`.
 *
 * Every assertion is a DOM assertion against bytes the running daemon served. The command's output is a marker only
 * the real command prints, so a card showing it proves the result crossed the session's socket, the bridge and the
 * WebSocket as a `tool_result` frame and was drawn.
 *
 * Run: node --test --test-timeout=300000 scripts/geist-console-transcript.e2e.test.mjs
 */

import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { dirname, join } from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { launchHeadlessBrowser, VIEWPORTS, waitForServer, waitForText } from "./browser-harness.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = join(HERE, "..");
const DRAHT_CLI = join(REPO_ROOT, "packages/coding-agent/dist/cli.js");

const OPERATOR_TOKEN = "aGVsbG8+d29ybGQ/Cg==";
const BOOTSTRAP_COUNT = 4;

/** Printed by the scripted command and by nothing else, built so the command line itself does not contain it. */
const OUTPUT_MARKER = "TOOL-OUTPUT-7d2e";
const COMMAND = `printf 'TOOL-OUTPUT-%s\\n' 7d2e`;
const CALL_ID = "call-printf";
const PROMPT = "run the scripted command";

/** The same device-store host the permission suite runs; see its header for why the shipped CLI cannot. */
const DEVICE_HOST = `
import { DeviceRegistry } from ${JSON.stringify(join(REPO_ROOT, "packages/geist-core/src/index.ts"))};
import { startGateway } from ${JSON.stringify(join(REPO_ROOT, "packages/gateway/src/gateway/server.ts"))};

const [port, socketDir, devicesPath, authToken, count] = process.argv.slice(2);
const registry = new DeviceRegistry({ path: devicesPath });
const CREDENTIAL_TTL_MS = 3_600_000;
const issue = (deviceId, credential) => ({
	ok: true,
	deviceId,
	credential,
	issuedAt: new Date().toISOString(),
	expiresAt: new Date(Date.now() + CREDENTIAL_TTL_MS).toISOString(),
});

const devices = {
	pair({ bootstrapToken, device }) {
		const exchanged = registry.exchange(bootstrapToken, device);
		if (!exchanged.ok) return { ok: false, reason: exchanged.reason };
		return issue(exchanged.deviceId, exchanged.credential);
	},
	authenticate({ deviceId, credential }) {
		const verified = registry.verify(deviceId, credential);
		if (!verified.ok) return { ok: false, reason: verified.outcome };
		const rotated = registry.rotate(deviceId);
		if (!rotated.ok) return { ok: false, reason: rotated.reason };
		return issue(deviceId, rotated.credential);
	},
};

const bootstraps = [];
for (let i = 0; i < Number(count); i += 1) bootstraps.push(registry.mintBootstrap({ ttlMs: CREDENTIAL_TTL_MS }).token);

const { server } = startGateway({ port: Number(port), host: "127.0.0.1", authToken, socketDir, devices });
process.stdout.write(JSON.stringify({ bootstraps }) + "\\n");
process.stderr.write("draht-gateway listening on " + server.port + "\\n");
`;

/** A Unix socket path over ~104 bytes fails to bind with EINVAL, so everything sits directly under /tmp. */
const tempDirs = [];
function tempDir(prefix) {
	const dir = mkdtempSync(`/tmp/${prefix}`);
	tempDirs.push(dir);
	return dir;
}

const children = [];
function track(child) {
	children.push(child);
	return child;
}

function collect(stream, sink) {
	stream.on("data", (chunk) => {
		sink.text += String(chunk);
	});
}

/** Poll until `probe` yields something truthy; the value is awaited, so a Promise does not count as an answer. */
async function until(probe, what, timeoutMs = 30_000) {
	const deadline = Date.now() + timeoutMs;
	for (;;) {
		const value = await probe();
		if (value) return value;
		if (Date.now() > deadline) {
			throw new Error(`Timed out after ${timeoutMs}ms waiting for ${typeof what === "function" ? what() : what}`);
		}
		await new Promise((resolve) => setTimeout(resolve, 25));
	}
}

function freeLoopbackPort() {
	return new Promise((resolve, reject) => {
		const probe = createServer();
		probe.once("error", reject);
		probe.listen(0, "127.0.0.1", () => {
			const { port } = probe.address();
			probe.close(() => resolve(port));
		});
	});
}

function sockets(socketDir) {
	try {
		return readdirSync(socketDir).filter((entry) => entry.endsWith(".sock"));
	} catch {
		return [];
	}
}

let harness;
let origin;
let sessionId;
let sessionCwd;
let drahtStderr;
let bootstraps = [];

function consoleUrl() {
	const token = bootstraps.shift();
	if (!token) throw new Error(`out of bootstrap tokens — mint more than ${BOOTSTRAP_COUNT}`);
	return `${origin}/ui#token=${encodeURIComponent(token)}`;
}

/** Record every WebSocket the page constructs, so a test can drop a live one. */
async function traceSockets(context) {
	await context.addInitScript(() => {
		window.__sockets = [];
		const Native = window.WebSocket;
		window.WebSocket = new Proxy(Native, {
			construct(target, args) {
				const record = { socket: null };
				window.__sockets.push(record);
				const socket = new target(...args);
				record.socket = socket;
				return socket;
			},
		});
	});
}

function dropLiveSocket(page) {
	return page.evaluate(() => {
		const live = window.__sockets.filter((record) => record.socket?.readyState === WebSocket.OPEN);
		for (const record of live) record.socket.close(4000, "dropped");
		return live.length;
	});
}

/** The conversation on screen, as plain data: one row per entry, a tool card with its parts. */
function conversation(page) {
	return page.evaluate(() =>
		[...document.querySelectorAll("#transcript .entry[data-kind]")].map((entry) =>
			entry.dataset.kind === "tool"
				? {
						kind: "tool",
						id: entry.dataset.toolCallId,
						state: entry.dataset.state,
						name: entry.querySelector(".tool-name").textContent,
						summary: entry.querySelector(".tool-summary").textContent,
						result: entry.querySelector(".tool-result").textContent,
					}
				: { kind: entry.dataset.kind, text: entry.textContent },
		),
	);
}

/** A page that has paired, connected and opened the session. */
async function openSession(page) {
	await page.goto(consoleUrl());
	await waitForText(page, "#status", "connected", { timeout: 30_000 });
	await page.click(`#fleet [data-session-id="${sessionId}"]`);
	await waitForText(page, "#session-cwd", sessionCwd, { timeout: 20_000 });
}

before(
	async () => {
		const build = spawnSync("bun", ["run", "build"], { cwd: join(REPO_ROOT, "packages/coding-agent"), encoding: "utf8" });
		if (build.status !== 0) throw new Error(`draht build failed:\n${build.stderr}`);
		if (!existsSync(DRAHT_CLI)) throw new Error(`draht build produced no ${DRAHT_CLI}`);

		const agentDir = tempDir("gct-a-");
		const home = tempDir("gct-h-");
		sessionCwd = realpathSync(tempDir("gct-c-"));

		// One scripted turn that runs the command; the stub answers the next turn with its text reply.
		const script = JSON.stringify([{ toolCalls: [{ id: CALL_ID, name: "bash", arguments: { command: COMMAND } }] }]);
		drahtStderr = { text: "" };
		const draht = track(
			spawn("node", [DRAHT_CLI, "--attachable", "--mode", "rpc", "--provider", "draht-stub", "--model", "stub-1"], {
				cwd: sessionCwd,
				env: {
					PATH: process.env.PATH,
					HOME: home,
					TMPDIR: home,
					DRAHT_CODING_AGENT_DIR: agentDir,
					DRAHT_STUB_PROVIDER: "1",
					DRAHT_STUB_PROVIDER_TOKENS_PER_SECOND: "60",
					DRAHT_STUB_TOOL_CALLS: script,
					DRAHT_PERMISSION_MODE: "yolo",
				},
				stdio: ["pipe", "ignore", "pipe"],
			}),
		);
		collect(draht.stderr, drahtStderr);

		const socketDir = join(agentDir, "sockets");
		const socketFile = await until(
			() => {
				if (draht.exitCode !== null) {
					throw new Error(`draht exited with ${draht.exitCode} before publishing a socket:\n${drahtStderr.text}`);
				}
				return sockets(socketDir)[0];
			},
			() => `draht to publish its socket (stderr: ${drahtStderr.text})`,
		);
		sessionId = socketFile.slice(0, -".sock".length);

		const hostDir = tempDir("gct-g-");
		const hostFile = join(hostDir, "device-gateway.ts");
		writeFileSync(hostFile, DEVICE_HOST, "utf8");
		const port = await freeLoopbackPort();
		const daemonStderr = { text: "" };
		const daemonStdout = { text: "" };
		const daemonEnv = { ...process.env, HOME: home, DRAHT_CODING_AGENT_DIR: agentDir };
		delete daemonEnv.DRAHT_PERMISSION_MODE;
		const daemon = track(
			spawn(
				"bun",
				[hostFile, String(port), socketDir, join(hostDir, "devices.json"), OPERATOR_TOKEN, String(BOOTSTRAP_COUNT)],
				{ env: daemonEnv, stdio: ["ignore", "pipe", "pipe"] },
			),
		);
		collect(daemon.stdout, daemonStdout);
		collect(daemon.stderr, daemonStderr);
		await until(
			() => daemonStderr.text.includes("draht-gateway listening"),
			() => `the daemon to report a bound port (stderr: ${daemonStderr.text})`,
		);
		bootstraps = JSON.parse(daemonStdout.text.trim()).bootstraps;

		origin = `http://127.0.0.1:${port}`;
		await waitForServer(`${origin}/health`);
		harness = await launchHeadlessBrowser();
	},
	{ timeout: 600_000 },
);

after(async () => {
	await harness?.close();
	for (const child of children) child.kill("SIGKILL");
	for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
});

describe("the conversation in the served console (geist/0.6)", () => {
	const pages = [];
	/** What the first phone drew live, which the second must be shown on opening the session. */
	let drawnLive;

	after(async () => {
		for (const { close } of pages) await close?.();
	});

	it("draws a tool call as its own card while it runs, with the command and the output it really printed", async () => {
		const first = await harness.newPage(VIEWPORTS.mobile);
		pages.push(first);
		await openSession(first.page);

		await first.page.fill("#prompt", PROMPT);
		await first.page.click("#send");

		const answered = await until(
			async () => {
				const rows = await conversation(first.page);
				const card = rows.find((row) => row.kind === "tool");
				const answer = rows.findLast((row) => row.kind === "agent");
				// The whole answer, not the first streamed characters of it.
				return card?.state === "done" && answer?.text === `stub: ${PROMPT}` ? rows : null;
			},
			async () => `the card and the answer (drawn: ${JSON.stringify(await conversation(first.page))}\n${drahtStderr.text.slice(-3000)})`,
			90_000,
		);

		const card = answered.find((row) => row.kind === "tool");
		assert.deepEqual(
			{ id: card.id, name: card.name, summary: card.summary },
			{ id: CALL_ID, name: "bash", summary: COMMAND },
		);
		assert.match(card.result, new RegExp(OUTPUT_MARKER), "the card shows what the command really printed");
		// A frame, not text: nothing of the call leaked into an answer bubble as the old `[Tool: bash]` line.
		const bubbles = answered.filter((row) => row.kind === "agent").map((row) => row.text);
		assert.equal(bubbles.some((text) => text.includes("[Tool:") || text.includes(OUTPUT_MARKER)), false, JSON.stringify(bubbles));
		drawnLive = answered;
	});

	it("shows a phone that opens the session later the conversation so far, as the first phone drew it", async () => {
		const second = await harness.newPage(VIEWPORTS.mobile);
		pages.push(second);
		// Traced from the first load, for the next test's dropped connection.
		await traceSockets(second.context);
		await openSession(second.page);

		const shown = await until(
			async () => {
				const rows = await conversation(second.page);
				return rows.some((row) => row.kind === "tool") ? rows : null;
			},
			async () => `the conversation on the second phone (drawn: ${JSON.stringify(await conversation(second.page))})`,
		);

		// The second phone did not type the prompt, and is shown it all the same.
		assert.deepEqual(shown, [
			{ kind: "you", text: PROMPT },
			...drawnLive.filter((row) => row.kind === "tool" || row.kind === "agent"),
		]);
	});

	it("redraws the conversation after a dropped connection instead of showing it twice", async () => {
		const [, second] = pages;
		const before = await conversation(second.page);
		// Stamped, so a page that kept what it had (no redraw) cannot pass for one that redrew: only the session's
		// transcript can put the prompt and the card's output back.
		await second.page.evaluate(() => {
			document.querySelector('#transcript .entry[data-kind="you"]').remove();
			document.querySelector('#transcript .entry[data-kind="tool"] .tool-result').textContent = "STALE";
		});
		assert.notDeepEqual(await conversation(second.page), before, "the stamp did not take");

		assert.equal(await dropLiveSocket(second.page), 1, "there should have been exactly one live socket to drop");
		await waitForText(second.page, "#status", "connected", { timeout: 30_000 });
		await second.page
			.locator(`#fleet [aria-current="true"][data-session-id="${sessionId}"]`)
			.waitFor({ state: "attached", timeout: 30_000 });

		const after = await until(async () => {
			const rows = await conversation(second.page);
			return rows.length === before.length ? rows : null;
		}, async () => `the redrawn conversation (drawn: ${JSON.stringify(await conversation(second.page))})`);
		assert.deepEqual(after, before);
		assert.equal(after.filter((row) => row.kind === "tool").length, 1, "the reconnect drew the tool call twice");
	});

	it("did all of that with no console or page errors", () => {
		for (const { errors } of pages) assert.deepEqual(errors, []);
	});
});
