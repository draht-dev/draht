import * as crypto from "node:crypto";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import type { RunOptions } from "./exec.ts";
import { runArgv } from "./exec.ts";
import type { ExecRequest, ExecResult, Executor, ExecutorConfig, FactoryConfig, Usage } from "./types.ts";

type Json = Record<string, unknown>;

/** Set in every session's env; the MCP server refuses to start under it so a session cannot answer its own decisions. */
export const SESSION_ENV_MARKER = "DRAHT_FACTORY_SESSION";

function isObject(v: unknown): v is Json {
	return typeof v === "object" && v !== null && !Array.isArray(v);
}

function num(v: unknown): number | null {
	return typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null;
}

interface Parsed {
	finalText: string;
	usage: Usage;
	toolCalls: number | null;
	error?: string;
	/** The stream reached agent_end after its last assistant message and nothing was dropped. */
	complete: boolean;
}

/** Env var names a session, check or marker run must not see: every channel secret plus executor.envDeny. */
export function deniedEnvNames(config: FactoryConfig): string[] {
	const names = new Set<string>(config.executor.envDeny ?? []);
	for (const c of config.channels) if (c.secretEnv) names.add(c.secretEnv);
	return [...names];
}

/**
 * executor.passEnv is read from config.yaml by loadConfig but is not part of the shared ExecutorConfig type: the
 * names of environment variables handed to isolated checks and measures (sudo and similar reset the environment).
 */
export type ExecutorSettings = ExecutorConfig & { passEnv?: string[] };

/**
 * Run options for checks and marker measures: the isolation prefix plus NAME=value assignments for the allowlisted
 * variables that are set and not denied. Without a prefix nothing changes (the command inherits `env` directly).
 * The values appear in the argv of the prefix process, so list only variables that may be visible in `ps`.
 */
export function isolationRunOptions(
	config: FactoryConfig,
	env: NodeJS.ProcessEnv,
): Pick<RunOptions, "prefix" | "envAssign"> {
	const prefix = config.executor.isolationPrefix;
	if (!prefix || prefix.length === 0) return {};
	const denied = new Set(deniedEnvNames(config));
	const envAssign: string[] = [];
	for (const name of (config.executor as ExecutorSettings).passEnv ?? []) {
		const value = env[name];
		if (value !== undefined && !denied.has(name)) envAssign.push(`${name}=${value}`);
	}
	return { prefix, envAssign };
}

/** process.env minus the denied names. */
export function scrubbedEnv(denied: readonly string[]): NodeJS.ProcessEnv {
	const env: NodeJS.ProcessEnv = { ...process.env };
	for (const name of denied) delete env[name];
	return env;
}

/**
 * Incremental parser for the draht JSONL stream. It keeps only the final assistant message, summed usage of
 * completed turns and a tool count, so a long session cannot push its final events out of a buffer.
 */
export class JsonlStreamParser {
	private finalText = "";
	private terminal: Json | undefined;
	private completed = false;
	private incomplete = false;
	private assistants = 0;
	private toolCalls = 0;
	private streamError: string | undefined;
	private input: number | null = 0;
	private output: number | null = 0;
	private cost: number | null = 0;
	private dropped = false;

	/** Marks that a line was lost (over-long line), which makes the stream incomplete. */
	markDropped(): void {
		this.dropped = true;
	}

	feed(line: string): void {
		if (!line.trim()) return;
		let event: unknown;
		try {
			event = JSON.parse(line);
		} catch {
			// A truncated last line means the stream was cut; the completed flag catches it.
			return;
		}
		if (!isObject(event) || typeof event.type !== "string") return;
		const message = isObject(event.message) ? event.message : undefined;
		if (event.type === "agent_start") {
			this.completed = false;
			this.terminal = undefined;
			this.finalText = "";
		} else if (event.type === "agent_end") {
			this.completed = true;
		} else if ((event.type === "message_start" && message?.role === "assistant") || event.type === "message_update") {
			this.incomplete = true;
			this.completed = false;
			const ame = isObject(event.assistantMessageEvent) ? event.assistantMessageEvent : undefined;
			if (ame?.type === "error") {
				const e = ame.error;
				this.streamError =
					isObject(e) && typeof e.errorMessage === "string" ? e.errorMessage : "assistant stream error";
			}
		} else if (event.type === "tool_execution_end") {
			this.toolCalls++;
			this.completed = false;
		} else if (event.type === "message_end" && message?.role === "assistant") {
			this.terminal = message;
			this.completed = false;
			this.incomplete = false;
			this.assistants++;
			const parts: string[] = [];
			if (Array.isArray(message.content)) {
				for (const part of message.content) {
					if (isObject(part) && part.type === "text" && typeof part.text === "string") parts.push(part.text);
				}
			}
			this.finalText = parts.join("\n");
			const usage = isObject(message.usage) ? message.usage : undefined;
			const c = usage && isObject(usage.cost) ? num(usage.cost.total) : null;
			const i = usage ? num(usage.input) : null;
			const o = usage ? num(usage.output) : null;
			this.input = this.input === null || i === null ? null : this.input + i;
			this.output = this.output === null || o === null ? null : this.output + o;
			this.cost = this.cost === null || c === null ? null : this.cost + c;
		}
	}

	finish(): Parsed {
		let error: string | undefined;
		const stop = this.terminal?.stopReason;
		if (stop === "error" || stop === "aborted") {
			error =
				typeof this.terminal?.errorMessage === "string" && this.terminal.errorMessage.trim()
					? this.terminal.errorMessage
					: `Assistant ${stop}`;
		} else if (
			!this.completed ||
			this.incomplete ||
			this.assistants === 0 ||
			stop !== "stop" ||
			!this.finalText.trim() ||
			this.dropped
		) {
			error = this.streamError ?? "draht output has no completed final assistant text";
		}
		const complete = this.completed && !this.incomplete && this.assistants > 0 && !this.dropped;
		// Completed turns are always billed, even when the stream was cut afterwards: report them as a lower bound.
		const known = this.assistants > 0;
		return {
			finalText: this.finalText,
			usage: known
				? { inputTokens: this.input, outputTokens: this.output, costUsd: this.cost, complete }
				: { inputTokens: null, outputTokens: null, costUsd: null, complete },
			toolCalls: this.assistants > 0 ? this.toolCalls : null,
			error,
			complete,
		};
	}
}

/** Parses a whole draht-jsonl stdout (tests and replays); the executor itself feeds the parser line by line. */
export function parseDrahtJsonl(stdout: string): Parsed {
	const parser = new JsonlStreamParser();
	for (const line of stdout.split(/\r?\n/)) parser.feed(line);
	return parser.finish();
}

export interface DrahtExecutorOptions {
	/** Env var names removed from the session's environment (see deniedEnvNames). */
	deniedEnv: string[];
	/** Where per-session agent dirs and prompt files are created without isolation (the factory home). Default: the OS temp dir. */
	home?: string;
	/**
	 * Where they are created with an isolation prefix: the worktrees dir, which the daemon and the session user
	 * must share through a group. Required when isolationPrefix is set.
	 */
	sharedDir?: string;
}

/** Settings keys that make draht load code or content from places the factory does not control. */
const SETTINGS_STRIP = ["packages", "extensions", "skills", "prompts"];

const SESSION_DIR_PATTERN = /^(agent|prompt)-[0-9a-f]+$/;

/** Removes per-session agent and prompt dirs a crashed run left behind. Call under the cycle lock. */
export function sweepSessionDirs(dirs: string[]): void {
	for (const dir of dirs) {
		let names: string[];
		try {
			names = fs.readdirSync(dir);
		} catch {
			continue;
		}
		for (const name of names) {
			if (!SESSION_DIR_PATTERN.test(name)) continue;
			try {
				fs.rmSync(path.join(dir, name), { recursive: true, force: true });
			} catch {
				// not removable by this user; the next sweep tries again
			}
		}
	}
}

/** Only these files carry the owner's provider access; global extensions, skills and AGENTS.md are not copied. */
const AGENT_DIR_FILES = ["auth.json", "models.json", "settings.json"];

/** The owner's agent dir, resolved as coding-agent does. */
function ownerAgentDir(env: NodeJS.ProcessEnv): string {
	const fromEnv = env.DRAHT_CODING_AGENT_DIR;
	if (!fromEnv) return path.join(os.homedir(), ".draht", "agent");
	if (fromEnv === "~") return os.homedir();
	return fromEnv.startsWith("~/") ? path.join(os.homedir(), fromEnv.slice(2)) : fromEnv;
}

/** settings.json without the keys that load extensions, packages, skills or prompts; null when it is not a JSON object. */
function strippedSettings(text: string): string | null {
	let parsed: unknown;
	try {
		parsed = JSON.parse(text);
	} catch {
		return null;
	}
	if (!isObject(parsed)) return null;
	const kept: Json = { ...parsed };
	for (const key of SETTINGS_STRIP) delete kept[key];
	return `${JSON.stringify(kept, null, 2)}\n`;
}

/**
 * A private agent dir holding only auth, models and settings, so nothing planted in the owner's dir is loaded.
 * `shared` makes it readable by the group (0750/0640) for a session user in the same group; otherwise 0700/0600.
 */
export function createSessionAgentDir(home: string, env: NodeJS.ProcessEnv, shared = false): string {
	const dirMode = shared ? 0o750 : 0o700;
	const fileMode = shared ? 0o640 : 0o600;
	fs.mkdirSync(home, { recursive: true, mode: 0o700 });
	const dir = path.join(home, `agent-${crypto.randomBytes(6).toString("hex")}`);
	fs.mkdirSync(dir, { mode: dirMode });
	fs.chmodSync(dir, dirMode);
	const owner = ownerAgentDir(env);
	for (const name of AGENT_DIR_FILES) {
		const src = path.join(owner, name);
		if (!fs.existsSync(src)) continue;
		const dest = path.join(dir, name);
		if (name === "settings.json") {
			// An unparsable settings file is not copied: defaults are safer than unknown content.
			const text = strippedSettings(fs.readFileSync(src, "utf8"));
			if (text !== null) fs.writeFileSync(dest, text, { mode: fileMode });
		} else {
			fs.copyFileSync(src, dest);
		}
		if (fs.existsSync(dest)) fs.chmodSync(dest, fileMode);
	}
	return dir;
}

/** Spawns draht headless: --mode json --print --no-session ... and parses the JSONL stream. */
export class DrahtExecutor implements Executor {
	readonly config: ExecutorConfig;
	private readonly denied: string[];
	private readonly home: string;
	private readonly sharedDir: string | undefined;
	constructor(config: ExecutorConfig, options?: DrahtExecutorOptions) {
		this.config = config;
		this.home = options?.home ?? os.tmpdir();
		this.sharedDir = options?.sharedDir;
		this.denied = [...new Set([...(config.envDeny ?? []), ...(options?.deniedEnv ?? [])])];
	}

	/** The task travels on stdin and the appended prompt in a file, so neither shows up in `ps`. */
	buildArgv(req: ExecRequest, appendPromptFile?: string, agentDir?: string): string[] {
		const c = this.config;
		const prefix = c.isolationPrefix ?? [];
		// A prefix such as sudo resets the environment, so what the session needs is passed explicitly after it.
		const sessionEnv =
			prefix.length > 0
				? [
						"env",
						`${SESSION_ENV_MARKER}=1`,
						...(agentDir ? [`DRAHT_CODING_AGENT_DIR=${agentDir}`] : []),
						"DRAHT_PERMISSION_MODE=auto",
					]
				: [];
		const argv = [...prefix, ...sessionEnv, ...c.command, "--mode", "json", "--print", "--no-session"];
		if (c.provider) argv.push("--provider", c.provider);
		if (c.model) argv.push("--model", c.model);
		if (c.thinking) argv.push("--thinking", c.thinking);
		for (const skill of req.skills) argv.push("--skill", skill);
		if (appendPromptFile) argv.push("--append-system-prompt", appendPromptFile);
		// AGENTS.md discovery must not climb out of the worktree into the owner's checkout.
		argv.push("--context-root", path.resolve(req.workdir));
		return argv;
	}

	private failure(error: string): ExecResult {
		return {
			exitCode: null,
			finalText: "",
			usage: { inputTokens: null, outputTokens: null, costUsd: null, complete: false },
			toolCalls: null,
			error,
			durationMs: 0,
			complete: false,
		};
	}

	/** Can the session's user read the prompt file? Without this draht would treat the path as prompt text. */
	private async promptReadable(file: string, cwd: string): Promise<boolean> {
		const prefix = this.config.isolationPrefix ?? [];
		if (prefix.length === 0) {
			try {
				fs.accessSync(file, fs.constants.R_OK);
				return true;
			} catch {
				return false;
			}
		}
		const res = await runArgv([...prefix, "test", "-r", file], cwd, 15_000);
		return res.exitCode === 0;
	}

	async run(req: ExecRequest): Promise<ExecResult> {
		const isolated = (this.config.isolationPrefix ?? []).length > 0;
		if (isolated && !this.sharedDir) {
			return this.failure("isolation needs a shared directory for the agent dir and prompt file (sharedDir)");
		}
		const base = isolated ? (this.sharedDir as string) : this.home;
		let promptDir: string | undefined;
		let promptFile: string | undefined;
		let agentDir: string | undefined;
		try {
			if (req.appendSystemPrompt.trim()) {
				fs.mkdirSync(base, { recursive: true, mode: 0o700 });
				promptDir = path.join(base, `prompt-${crypto.randomBytes(6).toString("hex")}`);
				fs.mkdirSync(promptDir, { mode: isolated ? 0o750 : 0o700 });
				fs.chmodSync(promptDir, isolated ? 0o750 : 0o700);
				promptFile = path.join(promptDir, "append.md");
				fs.writeFileSync(promptFile, req.appendSystemPrompt, { mode: isolated ? 0o640 : 0o600 });
				fs.chmodSync(promptFile, isolated ? 0o640 : 0o600);
				if (!(await this.promptReadable(promptFile, req.workdir))) {
					return this.failure(
						`the session user cannot read the append-prompt file ${promptFile}; the directory ${base} must be shared with it through a group`,
					);
				}
			}
			const env = scrubbedEnv(this.denied);
			agentDir = createSessionAgentDir(base, env, isolated);
			env.DRAHT_CODING_AGENT_DIR = agentDir;
			env.DRAHT_PERMISSION_MODE = "auto";
			env[SESSION_ENV_MARKER] = "1";
			const parser = new JsonlStreamParser();
			const res = await runArgv(
				this.buildArgv(req, promptFile, agentDir),
				req.workdir,
				req.timeoutMs,
				env,
				req.task,
				{
					onStdoutLine: (line) => parser.feed(line),
					// The stream is parsed incrementally; retaining stdout would only cost memory.
					maxOutputBytes: 1024 * 1024,
					signal: req.signal,
				},
			);
			if (res.lineOverflow) parser.markDropped();
			const parsed = parser.finish();
			let error = parsed.error;
			if (res.aborted) error = "aborted";
			else if (res.timedOut) error = `timed out after ${req.timeoutMs}ms`;
			else if (res.exitCode !== 0 && !error)
				error = `draht exited with code ${res.exitCode}: ${res.stderr.trim().slice(-500)}`;
			else if (res.exitCode === null && !error) error = `draht failed to run: ${res.stderr.trim().slice(-500)}`;
			const complete = parsed.complete && !res.timedOut && !res.aborted;
			return {
				exitCode: res.exitCode,
				finalText: parsed.finalText,
				usage: { ...parsed.usage, complete },
				toolCalls: parsed.toolCalls,
				error,
				durationMs: res.durationMs,
				complete,
			};
		} finally {
			if (promptDir) fs.rmSync(promptDir, { recursive: true, force: true });
			if (agentDir) fs.rmSync(agentDir, { recursive: true, force: true });
		}
	}
}
