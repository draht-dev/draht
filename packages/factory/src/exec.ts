import { spawn } from "node:child_process";
import { StringDecoder } from "node:string_decoder";
import type { CommandResult } from "./types.ts";

const DEFAULT_MAX_OUTPUT_BYTES = 16 * 1024 * 1024;
const DEFAULT_MAX_LINE_BYTES = 64 * 1024 * 1024;
/** After the child exits, how long a silent inherited pipe is waited on before it is destroyed. */
const DRAIN_QUIET_MS = 100;

/**
 * Timeout and abort first send SIGTERM to the process group, then SIGKILL after termGraceMs. After forceResolveMs the
 * result is returned even if output keeps arriving (a process that ignores SIGTERM or escaped the group). Mutable so
 * tests can shorten them.
 */
export const killSettings = { termGraceMs: 3000, forceResolveMs: 5000 };

export interface RunOptions {
	/** Called for every complete stdout line (without the newline), independent of the output cap. */
	onStdoutLine?: (line: string) => void;
	/** Per stream cap on retained bytes (default 16 MiB). Exceeding it sets `truncated`. */
	maxOutputBytes?: number;
	/** A single stdout line longer than this is dropped from the line callback (default 64 MiB). */
	maxLineBytes?: number;
	/** Aborting kills the command's whole process group. */
	signal?: AbortSignal;
	/**
	 * argv prefix (sandbox or other OS user) in front of the command; used by runCommand. The command then runs as
	 * `<prefix> env <envAssign> bash -c <command>`: a prefix such as sudo resets the environment, so what the command
	 * needs is passed explicitly.
	 */
	prefix?: string[];
	/** NAME=value assignments placed after `env` when a prefix is used. */
	envAssign?: string[];
}

export type RunResult = CommandResult & { truncated: boolean; lineOverflow: boolean; aborted: boolean };

/**
 * Kills the child's process group, so background children are reaped on a normal exit too. A child that calls
 * setsid escapes this; only an isolationPrefix such as `systemd-run --scope` kills everything.
 */
function killGroup(pid: number | undefined, signal: NodeJS.Signals = "SIGKILL"): void {
	if (!pid) return;
	try {
		process.kill(-pid, signal);
	} catch {
		// group already gone
	}
}

/** Runs a shell command with bash -c in cwd. Never throws for non-zero exit, timeout or spawn failure. */
export function runCommand(
	command: string,
	cwd: string,
	timeoutMs: number,
	env?: NodeJS.ProcessEnv,
	options?: RunOptions,
): Promise<RunResult> {
	const prefix = options?.prefix ?? [];
	const argv =
		prefix.length > 0
			? [...prefix, "env", ...(options?.envAssign ?? []), "bash", "-c", command]
			: ["bash", "-c", command];
	return runArgv(argv, cwd, timeoutMs, env, undefined, options);
}

/** Runs argv directly without a shell. Never throws. */
export function runArgv(
	argv: string[],
	cwd: string,
	timeoutMs: number,
	env?: NodeJS.ProcessEnv,
	stdin?: string,
	options: RunOptions = {},
): Promise<RunResult> {
	const started = Date.now();
	const maxOutput = options.maxOutputBytes ?? DEFAULT_MAX_OUTPUT_BYTES;
	const maxLine = options.maxLineBytes ?? DEFAULT_MAX_LINE_BYTES;
	return new Promise((resolve) => {
		const out: Buffer[] = [];
		const err: Buffer[] = [];
		let outBytes = 0;
		let errBytes = 0;
		let truncated = false;
		let lineOverflow = false;
		let timedOut = false;
		let settled = false;
		let aborted = false;
		let exited = false;
		let escalate: NodeJS.Timeout | undefined;
		let quiet: NodeJS.Timeout | undefined;
		let pending = "";
		let skipping = false;
		const decoder = new StringDecoder("utf8");

		const emit = (line: string) => {
			try {
				options.onStdoutLine?.(line.endsWith("\r") ? line.slice(0, -1) : line);
			} catch {
				// A faulty observer must not turn a finished command into a failure.
			}
		};
		const feed = (text: string) => {
			if (!options.onStdoutLine) return;
			let start = 0;
			if (skipping) {
				const nl = text.indexOf("\n");
				if (nl === -1) return;
				skipping = false;
				start = nl + 1;
			}
			for (;;) {
				const nl = text.indexOf("\n", start);
				if (nl === -1) break;
				emit(pending + text.slice(start, nl));
				pending = "";
				start = nl + 1;
			}
			pending += text.slice(start);
			if (pending.length > maxLine) {
				pending = "";
				skipping = true;
				lineOverflow = true;
			}
		};

		const finish = (exitCode: number | null, extraErr = "") => {
			if (settled) return;
			settled = true;
			clearTimeout(timer);
			if (quiet) clearTimeout(quiet);
			options.signal?.removeEventListener("abort", onAbort);
			child?.stdout?.destroy();
			child?.stderr?.destroy();
			if (!skipping && pending !== "") emit(pending + decoder.end());
			resolve({
				exitCode,
				stdout: Buffer.concat(out).toString("utf8"),
				stderr: Buffer.concat(err).toString("utf8") + extraErr,
				timedOut,
				durationMs: Date.now() - started,
				truncated,
				lineOverflow,
				aborted,
			});
		};

		const [cmd, ...args] = argv;
		if (!cmd) {
			resolve({
				exitCode: null,
				stdout: "",
				stderr: "empty argv",
				timedOut: false,
				durationMs: 0,
				truncated: false,
				lineOverflow: false,
				aborted: false,
			});
			return;
		}
		if (options.signal?.aborted) {
			resolve({
				exitCode: null,
				stdout: "",
				stderr: "aborted",
				timedOut: false,
				durationMs: 0,
				truncated: false,
				lineOverflow: false,
				aborted: true,
			});
			return;
		}
		const child = spawn(cmd, args, { cwd, env: env ?? process.env, detached: true, stdio: ["pipe", "pipe", "pipe"] });
		// SIGTERM now, SIGKILL later, and a forced result even if the process keeps writing. The escalation timer is
		// not cleared on settle (the process may still be alive then) but on the child's exit, so a reused pid is
		// never signalled.
		const terminate = () => {
			if (escalate || exited) return;
			killGroup(child.pid, "SIGTERM");
			escalate = setTimeout(() => killGroup(child.pid), killSettings.termGraceMs);
			escalate.unref();
			setTimeout(() => finish(null), killSettings.forceResolveMs).unref();
		};
		const timer = setTimeout(() => {
			timedOut = true;
			terminate();
		}, timeoutMs);
		const onAbort = () => {
			aborted = true;
			terminate();
		};
		options.signal?.addEventListener("abort", onAbort, { once: true });

		let exitCode: number | null = null;
		let outEnded = false;
		let errEnded = false;
		const maybeDone = () => {
			if (exited && outEnded && errEnded) finish(timedOut || aborted ? null : exitCode);
		};
		// A background process that inherited the pipes keeps them open after the child exits.
		// Settle once they go quiet instead of waiting for EOF.
		const armQuiet = () => {
			if (!exited) return;
			if (quiet) clearTimeout(quiet);
			quiet = setTimeout(() => finish(timedOut || aborted ? null : exitCode), DRAIN_QUIET_MS);
		};

		child.stdout.on("data", (d: Buffer) => {
			feed(decoder.write(d));
			const room = maxOutput - outBytes;
			if (d.length > room) truncated = true;
			if (room > 0) {
				const keep = d.length > room ? d.subarray(0, room) : d;
				out.push(keep);
				outBytes += keep.length;
			}
			armQuiet();
		});
		child.stderr.on("data", (d: Buffer) => {
			const room = maxOutput - errBytes;
			if (d.length > room) truncated = true;
			if (room > 0) {
				const keep = d.length > room ? d.subarray(0, room) : d;
				err.push(keep);
				errBytes += keep.length;
			}
			armQuiet();
		});
		child.stdout.on("end", () => {
			outEnded = true;
			maybeDone();
		});
		child.stderr.on("end", () => {
			errEnded = true;
			maybeDone();
		});
		child.on("error", (e) => finish(null, `\nspawn error: ${e.message}`));
		child.on("exit", (code) => {
			exited = true;
			exitCode = code;
			if (escalate) clearTimeout(escalate);
			killGroup(child.pid);
			maybeDone();
			armQuiet();
		});
		child.stdin.on("error", () => {});
		if (stdin !== undefined) child.stdin.end(stdin);
		else child.stdin.end();
	});
}
