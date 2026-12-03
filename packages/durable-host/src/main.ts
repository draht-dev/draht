#!/usr/bin/env node
// `draht-durable`: runs a draht agent session kept in a SQLite file. `run` finishes whatever an earlier process left
// unfinished there and answers one input; `stop` ends the process that holds a store. Stopping loses nothing committed.
import { mkdirSync, readFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { text as readStream } from "node:stream/consumers";
import { parseArgs } from "node:util";
import type { ModelThinkingLevel } from "@draht/ai";
import { MODEL_THINKING_LEVELS } from "@draht/ai/providers/model-schema";
import {
	DEFAULT_SESSION_PERMISSION_MODE,
	getAgentDir,
	isPermissionMode,
	ModelRuntime,
	type PermissionMode,
	resolvePermissionExpiryMs,
	SettingsManager,
} from "@draht/coding-agent";
import type { ModelRef } from "@draht/durable";
import { serveAttachable } from "./attach.ts";
import { StoreBusyError, stopStoreHolder } from "./lock.ts";
import { type RunJsonLine, runSession, SessionInterrupted } from "./run.ts";
import { writeSessionHeader } from "./session-header.ts";

/** The ids the gateway mints and resumes; the id also names the store and its header, so nothing path-like passes. */
const SESSION_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9-]{0,127}$/;

const USAGE = `Usage: draht-durable run --store <file> [options] [input | -]
       draht-durable stop --store <file>
       draht-durable --session-id <id> --attachable [--mode rpc] [--no-approve] [--context-root <dir>]

run: answers one input in the session, after finishing what an earlier run left unfinished. Without an input it
only finishes that work and prints the newest answer. "-" reads the input from standard input.

  --store <file>                  the session's SQLite file, created on first use
  --cwd <dir>                     the directory the agent works in (default: the current one); set when the session is created
  --model <provider/id>           the model (default: draht's configured default); set when the session is created
  --thinking <level>              the model's thinking level (${MODEL_THINKING_LEVELS.join(", ")}); set when the session is created
  --mode <mode>                   permission mode: supervised, ask, auto or yolo (default: DRAHT_PERMISSION_MODE, else auto)
  --request-id <id>               names the input: a rerun with the same id continues or returns that input's answer
  --append-system-prompt <file>   more instructions for the system prompt, read from a file
  --skill <path>                  a skill file or directory to offer; may be repeated
  --context-root <dir>            the project root: no context file outside it is read
  --lock-wait-ms <n>              wait this long for another process that holds the store (default: 0)
  --json                          print one JSON line with the result instead of the answer's text

A tool call that would need approval is blocked, since nobody is asked.

stop: ends the process holding the store (SIGTERM, then SIGKILL). The session's work stays in the store.

--attachable: serves the session on draht's attach socket, <agent dir>/sockets/<id>.sock, the way the gateway
spawns "draht --attachable": attached clients send input and see the transcript stream, and a tool call that
needs approval is asked on the socket and waits there, across restarts. The session lives in
<agent dir>/durable/<id>.sqlite (or the file --session <file> names), in the current directory. Beside that
default store the host writes <id>.session.json, which lists the session in the gateway's history so the phone
can resume it; a --session <file> store is not listed. Runs until
SIGTERM or SIGINT. --mode only takes rpc here, for the gateway's argv; the permission mode comes from
DRAHT_PERMISSION_MODE. The project's own permissions.yml never applies.

Exit codes: 0 answered or nothing left to do, 1 unanswered or failed, 2 usage, 3 the store is in use, 130 interrupted.`;

await main(process.argv.slice(2)).then(
	(code) => {
		process.exitCode = code;
	},
	(error: unknown) => {
		console.error(error instanceof Error ? error.message : String(error));
		process.exitCode = 1;
	},
);

/** Runs the command line; resolves with the exit code. */
async function main(argv: readonly string[]): Promise<number> {
	const { values, positionals } = parseArgs({
		args: [...argv],
		allowPositionals: true,
		options: {
			store: { type: "string" },
			cwd: { type: "string" },
			model: { type: "string" },
			mode: { type: "string" },
			thinking: { type: "string" },
			"request-id": { type: "string" },
			"append-system-prompt": { type: "string" },
			skill: { type: "string", multiple: true },
			"context-root": { type: "string" },
			"lock-wait-ms": { type: "string" },
			json: { type: "boolean" },
			"session-id": { type: "string" },
			session: { type: "string" },
			attachable: { type: "boolean" },
			"no-approve": { type: "boolean" },
			help: { type: "boolean", short: "h" },
		},
	});
	if (values.attachable && !values.help) {
		if (positionals.length > 0 || (values["session-id"] === undefined && values.session === undefined)) {
			console.error(USAGE);
			return 2;
		}
		if (values.mode !== undefined && values.mode !== "rpc") {
			throw new Error(
				`--attachable takes --mode rpc or no --mode; the permission mode comes from DRAHT_PERMISSION_MODE`,
			);
		}
		return serve({
			sessionId: values["session-id"],
			session: values.session,
			model: values.model,
			thinking: values.thinking,
			contextRoot: values["context-root"],
		});
	}
	const command = positionals[0];
	if (values.help || values.store === undefined || (command !== "run" && command !== "stop")) {
		console.error(USAGE);
		return values.help ? 0 : 2;
	}
	const store = resolve(values.store);
	if (command === "stop") {
		if (positionals.length > 1) {
			console.error(USAGE);
			return 2;
		}
		console.error((await stopStoreHolder(store)) ? "stopped" : "no process holds the store");
		return 0;
	}
	if (positionals.length > 2) {
		console.error(USAGE);
		return 2;
	}
	const cwd = resolve(values.cwd ?? process.cwd());
	const lockWaitMs = values["lock-wait-ms"] === undefined ? 0 : Number(values["lock-wait-ms"]);
	if (!Number.isFinite(lockWaitMs) || lockWaitMs < 0) throw new Error("--lock-wait-ms takes a number of milliseconds");
	const input = positionals[1] === "-" ? await readStream(process.stdin) : positionals[1];
	const instructions =
		values["append-system-prompt"] === undefined
			? undefined
			: readFileSync(resolve(values["append-system-prompt"]), "utf8");

	// A signal closes the session instead of cutting it off: a model request it stops is sent again by the next run.
	const stop = new AbortController();
	const onSignal = () => stop.abort();
	process.once("SIGINT", onSignal);
	process.once("SIGTERM", onSignal);

	const print = (line: RunJsonLine, text: string, toStderr: boolean) => {
		if (values.json) console.log(JSON.stringify(line));
		else if (toStderr) console.error(text);
		else console.log(text);
	};
	try {
		const result = await runSession({
			store,
			cwd,
			models: await ModelRuntime.create(),
			model: modelRef(values.model, cwd),
			thinkingLevel: thinkingLevel(values.thinking),
			mode: permissionMode(values.mode ?? process.env.DRAHT_PERMISSION_MODE),
			input,
			requestId: values["request-id"],
			instructions,
			skills: values.skill?.map((path) => resolve(path)),
			contextRoot: values["context-root"] === undefined ? undefined : resolve(values["context-root"]),
			lockWaitMs,
			signal: stop.signal,
			onReport: (report) => console.error(`draht-durable: ${report.kind}:`, report.error),
		});
		if (result.status === "unanswered") {
			print({ type: "result", ...result }, `draht-durable: the input was not answered (${result.reason})`, true);
			return 1;
		}
		print({ type: "result", ...result }, result.text || "(no answer in this session yet)", false);
		return 0;
	} catch (error) {
		if (error instanceof SessionInterrupted) {
			print({ type: "error", error: "interrupted" }, `draht-durable: ${error.message}`, true);
			return 130;
		}
		if (error instanceof StoreBusyError) {
			print({ type: "error", error: error.message }, `draht-durable: ${error.message}`, true);
			return 3;
		}
		const message = error instanceof Error ? error.message : String(error);
		print({ type: "error", error: message }, `draht-durable: ${message}`, true);
		return 1;
	} finally {
		process.off("SIGINT", onSignal);
		process.off("SIGTERM", onSignal);
	}
}

/** Serves one session on the attach socket until a signal ends the process; resolves with the exit code. */
async function serve(options: {
	sessionId?: string;
	session?: string;
	model?: string;
	thinking?: string;
	contextRoot?: string;
}): Promise<number> {
	const agentDir = getAgentDir();
	if (options.sessionId !== undefined && !SESSION_ID_PATTERN.test(options.sessionId)) {
		throw new Error(`--session-id takes letters, digits and dashes, got "${options.sessionId}"`);
	}
	const sessionId = options.sessionId ?? basename(options.session ?? "", ".sqlite");
	let store: string;
	// Set for the default store only, which is history: its header lets the gateway list the session and resume it.
	let historyDir: string | undefined;
	if (options.session !== undefined) store = resolve(options.session);
	else {
		historyDir = join(agentDir, "durable");
		mkdirSync(historyDir, { recursive: true, mode: 0o700 });
		store = join(historyDir, `${sessionId}.sqlite`);
	}
	const cwd = process.cwd();
	const session = await serveAttachable({
		sessionId,
		socketDir: join(agentDir, "sockets"),
		store,
		cwd,
		models: await ModelRuntime.create(),
		model: modelRef(options.model, cwd),
		thinkingLevel: thinkingLevel(options.thinking),
		mode: permissionMode(process.env.DRAHT_PERMISSION_MODE),
		askTimeoutMs: resolvePermissionExpiryMs(),
		contextRoot: options.contextRoot === undefined ? undefined : resolve(options.contextRoot),
		agentDir,
		projectTrusted: false,
		onReport: (report) => console.error(`draht-durable: ${report.kind}:`, report.error),
	});
	// After the store lock and the socket: a host that was refused either writes nothing.
	if (historyDir !== undefined) writeSessionHeader({ dir: historyDir, sessionId, cwd });
	console.error(`draht-durable: serving session ${sessionId} on ${session.socketPath}`);
	await new Promise<void>((done) => {
		process.once("SIGINT", done);
		process.once("SIGTERM", done);
	});
	await session.stop();
	return 0;
}

/** The mode named on the command line or in the environment; the session default when neither names one. */
function permissionMode(name: string | undefined): PermissionMode {
	if (name === undefined || name === "") return DEFAULT_SESSION_PERMISSION_MODE;
	if (!isPermissionMode(name)) throw new Error(`Unknown permission mode "${name}"`);
	return name;
}

/** The thinking level named on the command line, if one is. */
function thinkingLevel(name: string | undefined): ModelThinkingLevel | undefined {
	if (name === undefined) return undefined;
	const level = MODEL_THINKING_LEVELS.find((each) => each === name);
	if (level === undefined) throw new Error(`Unknown thinking level "${name}"`);
	return level;
}

/** `provider/id` as a model reference, or draht's configured default model. */
function modelRef(spec: string | undefined, cwd: string): ModelRef {
	if (spec !== undefined) {
		const slash = spec.indexOf("/");
		if (slash <= 0 || slash === spec.length - 1)
			throw new Error(`--model takes <provider>/<model id>, got "${spec}"`);
		return { provider: spec.slice(0, slash), modelId: spec.slice(slash + 1) };
	}
	const settings = SettingsManager.create(cwd);
	const provider = settings.getDefaultProvider();
	const modelId = settings.getDefaultModel();
	if (provider === undefined || modelId === undefined) {
		throw new Error("No default model is configured in draht's settings; pass --model <provider>/<model id>");
	}
	return { provider, modelId };
}
