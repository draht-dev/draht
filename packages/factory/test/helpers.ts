import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { parse, stringify } from "yaml";
import type { FactoryPaths } from "../src/state.ts";
import { initFactory } from "../src/state.ts";
import type { BeatSpec, ExecRequest, ExecResult, Executor, FactoryConfig } from "../src/types.ts";

// Worktrees default to $XDG_STATE_HOME/draht-factory/...; keep tests out of the real home directory.
process.env.XDG_STATE_HOME = fs.mkdtempSync(path.join(os.tmpdir(), "factory-xdg-"));

export function tmpDir(): string {
	return fs.mkdtempSync(path.join(os.tmpdir(), "factory-"));
}

export function sh(cwd: string, ...argv: string[]): string {
	const res = spawnSync(argv[0] as string, argv.slice(1), { cwd, encoding: "utf8" });
	if (res.status !== 0) throw new Error(`${argv.join(" ")} failed: ${res.stderr}`);
	return res.stdout.trim();
}

/** A git repo on main with one commit. */
export function initRepo(): string {
	const repo = tmpDir();
	sh(repo, "git", "init", "-b", "main");
	sh(repo, "git", "config", "user.email", "t@example.com");
	sh(repo, "git", "config", "user.name", "T");
	fs.writeFileSync(path.join(repo, "README.md"), "hello\n");
	sh(repo, "git", "add", "README.md");
	sh(repo, "git", "commit", "-m", "init");
	return repo;
}

export interface Factory {
	repo: string;
	paths: FactoryPaths;
}

export async function makeFactory(opts: {
	spec?: string;
	beats?: BeatSpec[];
	markers?: unknown[];
	config?: Partial<FactoryConfig>;
}): Promise<Factory> {
	const repo = initRepo();
	const paths = await initFactory(repo, { spec: opts.spec ?? "" });
	const cfg = { ...(parse(fs.readFileSync(paths.config, "utf8")) as FactoryConfig), heldOutEvery: 1, ...opts.config };
	fs.writeFileSync(paths.config, stringify(cfg));
	fs.writeFileSync(paths.graph, stringify({ beats: opts.beats ?? [] }));
	if (opts.markers) fs.writeFileSync(paths.markers, stringify({ markers: opts.markers }));
	return { repo, paths };
}

export function beat(id: string, extra: Partial<BeatSpec> = {}): BeatSpec {
	return {
		id,
		title: `Beat ${id}`,
		task: `make ${id}.txt say hello`,
		check: `bash test/${id}.sh`,
		checkFiles: [`test/${id}.sh`],
		deps: [],
		...extra,
	};
}

export function execResult(over: Partial<ExecResult> = {}): ExecResult {
	return {
		exitCode: 0,
		finalText: "",
		usage: { inputTokens: 1, outputTokens: 1, costUsd: 0.01 },
		toolCalls: 1,
		durationMs: 1,
		complete: true,
		...over,
	};
}

export const RED_PREFIX = "Write only these check files";

/** Fake executor: red writes `test/<id>.sh` (grep for hello in <id>.txt); green writes `<id>.txt`. */
export function scriptedExecutor(handlers: {
	red?: (req: ExecRequest, id: string) => void;
	green?: (req: ExecRequest, id: string) => void;
	other?: (req: ExecRequest) => ExecResult | undefined;
}): Executor & { calls: ExecRequest[] } {
	const calls: ExecRequest[] = [];
	return {
		calls,
		async run(req) {
			calls.push(req);
			const isRed = req.task.startsWith(RED_PREFIX);
			const idMatch = /test\/([a-z0-9-]+)\.sh/.exec(isRed ? req.task : req.task);
			const green = /make ([a-z0-9-]+)\.txt/.exec(req.task);
			if (isRed && idMatch) {
				const id = idMatch[1] as string;
				if (handlers.red) handlers.red(req, id);
				else {
					fs.mkdirSync(path.join(req.workdir, "test"), { recursive: true });
					fs.writeFileSync(path.join(req.workdir, `test/${id}.sh`), `grep -q hello ${id}.txt\n`);
				}
				return execResult();
			}
			if (green) {
				const id = green[1] as string;
				if (handlers.green) handlers.green(req, id);
				else fs.writeFileSync(path.join(req.workdir, `${id}.txt`), "hello\n");
				return execResult();
			}
			return handlers.other?.(req) ?? execResult();
		},
	};
}
