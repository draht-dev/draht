// Runs one cycle whose resumable executor dies with the whole process in the middle of a step, as a crash of the
// factory would. Usage: node crash-cycle.ts <repo> <red|green> <file for the cut-off request>
import * as fs from "node:fs";
import * as path from "node:path";
import { runCycle } from "../../src/cycle.ts";
import { resolvePaths } from "../../src/state.ts";
import type { ExecResult, Executor } from "../../src/types.ts";

const [repo, crashIn, requestFile] = process.argv.slice(2);
if (repo === undefined || requestFile === undefined || (crashIn !== "red" && crashIn !== "green")) {
	throw new Error("usage: crash-cycle.ts <repo> <red|green> <request file>");
}

const done: ExecResult = {
	exitCode: 0,
	finalText: "",
	usage: { inputTokens: 1, outputTokens: 1, costUsd: 0.01 },
	toolCalls: 1,
	durationMs: 1,
	complete: true,
};

const executor: Executor = {
	resumable: true,
	async run(req) {
		const phase = req.task.startsWith("Write only these check files") ? "red" : "green";
		if (phase === crashIn) {
			// Half of the step's work is on disk when the process dies.
			if (phase === "red") {
				fs.mkdirSync(path.join(req.workdir, "test"), { recursive: true });
				fs.writeFileSync(path.join(req.workdir, "test/a.sh"), "exit 1 # half written\n");
			} else fs.writeFileSync(path.join(req.workdir, "partial.txt"), "work in progress\n");
			fs.writeFileSync(requestFile, JSON.stringify({ workdir: req.workdir, session: req.session }));
			process.kill(process.pid, "SIGKILL");
			await new Promise(() => {});
		}
		fs.mkdirSync(path.join(req.workdir, "test"), { recursive: true });
		fs.writeFileSync(path.join(req.workdir, "test/a.sh"), "grep -q hello a.txt\n");
		return done;
	},
};

await runCycle({
	paths: resolvePaths(repo),
	executor,
	clock: { now: () => new Date("2026-03-01T12:00:00.000Z") },
	notify: async () => {},
});
