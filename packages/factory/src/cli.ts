#!/usr/bin/env node
import * as fs from "node:fs";
import * as path from "node:path";
import { pathToFileURL } from "node:url";
import { createChannels } from "./channels/index.ts";
import { runCycle } from "./cycle.ts";
import { createExecutor, type DrahtExecutor, deniedEnvNames } from "./executor.ts";
import { ChannelHub } from "./hub.ts";
import { improveLibrary } from "./improve.ts";
import { startMcpServer } from "./mcp.ts";
import { factoryHome, offsetFile } from "./queue.ts";
import { buildReport } from "./report.ts";
import { startDaemon } from "./scheduler.ts";
import type { FactoryPaths } from "./state.ts";
import { acquireLock, initFactory, loadConfig, resolvePaths, systemClock, trustGitConfig } from "./state.ts";
import type { FactoryConfig, InboundCommand } from "./types.ts";

export interface CliIo {
	stdout: (text: string) => void;
	stderr: (text: string) => void;
	cwd: string;
	env: NodeJS.ProcessEnv;
}

const USAGE = `usage: draht-factory [--repo <dir>] [--state-dir <dir>] <command>

commands:
  init --spec <file>
  cycle
  report [--since-hours N]
  serve
  mcp
  decide <id> <option> [--note text]
  reverse <id>
  pause | resume | status | decisions
  trust-git-config
  improve [--sample N]
`;

const VALUE_FLAGS = new Set(["--repo", "--state-dir", "--spec", "--since-hours", "--sample", "--note"]);

class UsageError extends Error {}

interface Parsed {
	flags: Map<string, string>;
	positional: string[];
}

function parseArgs(args: string[]): Parsed {
	const flags = new Map<string, string>();
	const positional: string[] = [];
	for (let i = 0; i < args.length; i++) {
		const a = args[i];
		if (a.startsWith("--")) {
			if (!VALUE_FLAGS.has(a)) throw new UsageError(`unknown option ${a}`);
			const value = args[++i];
			if (value === undefined) throw new UsageError(`${a} needs a value`);
			flags.set(a, value);
		} else {
			positional.push(a);
		}
	}
	return { flags, positional };
}

function intFlag(flags: Map<string, string>, name: string, fallback: number): number {
	const raw = flags.get(name);
	if (raw === undefined) return fallback;
	const n = Number(raw);
	if (!Number.isFinite(n) || n <= 0 || (name === "--sample" && !Number.isInteger(n))) {
		throw new UsageError(`${name} must be a positive ${name === "--sample" ? "integer" : "number"}`);
	}
	return n;
}

function drahtExecutor(config: FactoryConfig, paths: FactoryPaths): DrahtExecutor {
	return createExecutor(config.executor, {
		deniedEnv: deniedEnvNames(config),
		home: factoryHome(paths),
		sharedDir: paths.worktreesDir,
	});
}

/** The worktrees directory is configuration, so the paths are resolved again once the config can be read. */
function resolveConfiguredPaths(repo: string, stateDir: string | undefined, command: string): FactoryPaths {
	const base = resolvePaths(repo, stateDir);
	if (command === "init") return base;
	try {
		return resolvePaths(repo, stateDir, loadConfig(base).worktreesDir);
	} catch {
		// An unreadable config is reported by the command's own loadConfig, with the same message.
		return base;
	}
}

function localHub(paths: FactoryPaths): ChannelHub {
	// Local commands never broadcast, so a missing channel secret must not block them.
	return new ChannelHub(paths, [], systemClock);
}

function fullHub(paths: FactoryPaths, env: NodeJS.ProcessEnv): ChannelHub {
	const config = loadConfig(paths);
	const channels = createChannels(config.channels, env, path.dirname(paths.config), (id) => offsetFile(paths, id));
	return new ChannelHub(paths, channels, systemClock);
}

function waitForSignal(): Promise<void> {
	return new Promise((resolve) => {
		const done = () => {
			process.off("SIGINT", done);
			process.off("SIGTERM", done);
			resolve();
		};
		process.once("SIGINT", done);
		process.once("SIGTERM", done);
	});
}

/** Returns the process exit code. */
export async function main(argv: string[], io: CliIo): Promise<number> {
	try {
		const [command, ...rest] = (() => {
			const first = argv.findIndex((a, i) => !a.startsWith("--") && !(i > 0 && VALUE_FLAGS.has(argv[i - 1])));
			if (first < 0) throw new UsageError("missing command");
			return [argv[first], ...argv.slice(0, first), ...argv.slice(first + 1)];
		})();
		const { flags, positional } = parseArgs(rest);
		const paths = resolveConfiguredPaths(
			path.resolve(io.cwd, flags.get("--repo") ?? "."),
			flags.get("--state-dir"),
			command,
		);
		const need = (n: number, what: string) => {
			if (positional.length !== n) throw new UsageError(`${command} takes ${what}`);
		};
		const local = async (cmd: InboundCommand) => {
			loadConfig(paths); // fail on an uninitialised state dir instead of creating files in it
			io.stdout(`${await localHub(paths).handle({ channel: "cli", command: cmd })}\n`);
			return 0;
		};

		switch (command) {
			case "init": {
				need(0, "no positional arguments");
				const specFile = flags.get("--spec");
				if (!specFile) throw new UsageError("init needs --spec <file>");
				const spec = fs.readFileSync(path.resolve(io.cwd, specFile), "utf8");
				const initialised = await initFactory(paths.repo, { spec, stateDir: flags.get("--state-dir") });
				io.stdout(`initialised ${path.dirname(initialised.config)}\n`);
				return 0;
			}
			case "cycle": {
				need(0, "no positional arguments");
				const config = loadConfig(paths);
				const hub = fullHub(paths, io.env);
				const result = await runCycle({
					paths,
					executor: drahtExecutor(config, paths),
					clock: systemClock,
					notify: (m) => hub.broadcast(m),
				});
				io.stdout(`${JSON.stringify(result, null, 2)}\n`);
				return 0;
			}
			case "report": {
				need(0, "no positional arguments");
				loadConfig(paths);
				const hours = intFlag(flags, "--since-hours", 24);
				const hub = fullHub(paths, io.env);
				const msg = buildReport(paths, {
					since: new Date(systemClock.now().getTime() - hours * 60 * 60 * 1000),
					clock: systemClock,
				});
				io.stdout(`${msg.body}\n`);
				await hub.broadcast(msg);
				return 0;
			}
			case "serve": {
				need(0, "no positional arguments");
				const config = loadConfig(paths);
				const stop = startDaemon({
					paths,
					executor: drahtExecutor(config, paths),
					hub: fullHub(paths, io.env),
					clock: systemClock,
				});
				io.stderr("factory: daemon started\n");
				await waitForSignal();
				stop();
				return 0;
			}
			case "mcp": {
				need(0, "no positional arguments");
				loadConfig(paths);
				const server = await startMcpServer({ paths, hub: localHub(paths), clock: systemClock });
				await waitForSignal();
				await server.close();
				return 0;
			}
			case "decide": {
				need(2, "<id> <option>");
				const note = flags.get("--note");
				return await local({
					type: "answer",
					decision: positional[0],
					option: positional[1],
					...(note ? { note } : {}),
				});
			}
			case "reverse":
				need(1, "<id>");
				return await local({ type: "reverse", decision: positional[0] });
			case "pause":
			case "resume":
			case "status":
			case "decisions":
				need(0, "no positional arguments");
				return await local({ type: command });
			case "trust-git-config": {
				need(0, "no positional arguments");
				loadConfig(paths);
				// Trusting while a session runs would bless the very change the guard is about to flag.
				const release = acquireLock(paths);
				if (!release) throw new Error("the factory is running (cycle lock held); retry when it is idle");
				let entries: string[];
				try {
					entries = await trustGitConfig(paths);
				} finally {
					release();
				}
				io.stdout(`trusted ${entries.length} git config entr${entries.length === 1 ? "y" : "ies"}\n`);
				return 0;
			}
			case "improve": {
				need(0, "no positional arguments");
				const config = loadConfig(paths);
				const result = await improveLibrary({
					paths,
					executor: drahtExecutor(config, paths),
					clock: systemClock,
					timeoutMs: config.executor.timeoutMs,
					sample: intFlag(flags, "--sample", 3),
					// Built on demand: improve must not need channel secrets unless something has to be reported.
					notify: (m) => fullHub(paths, io.env).broadcast(m),
				});
				io.stdout(`${JSON.stringify(result, null, 2)}\n`);
				return 0;
			}
			default:
				throw new UsageError(`unknown command "${command}"`);
		}
	} catch (err) {
		if (err instanceof UsageError) {
			io.stderr(`${err.message}\n${USAGE}`);
			return 2;
		}
		io.stderr(`${(err as Error).message}\n`);
		return 1;
	}
}

const entry = process.argv[1];
// npm bin links are symlinks; import.meta.url is the resolved path.
if (entry && import.meta.url === pathToFileURL(fs.realpathSync(entry)).href) {
	void main(process.argv.slice(2), {
		stdout: (t) => process.stdout.write(t),
		stderr: (t) => process.stderr.write(t),
		cwd: process.cwd(),
		env: process.env,
	}).then((code) => {
		process.exitCode = code;
	});
}
