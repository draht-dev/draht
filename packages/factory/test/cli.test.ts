import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import { type CliIo, main } from "../src/cli.ts";
import { factoryHome } from "../src/queue.ts";
import {
	acquireLock,
	createDecision,
	loadControl,
	loadDecisions,
	resolvePaths,
	untrustedGitConfig,
} from "../src/state.ts";
import { tempDir, tempRepo } from "./helpers-d.ts";

function io(cwd: string): CliIo & { out: string[]; err: string[] } {
	const out: string[] = [];
	const err: string[] = [];
	return { out, err, stdout: (t) => out.push(t), stderr: (t) => err.push(t), cwd, env: {} };
}

describe("cli", () => {
	it("init, decide, status, pause", async () => {
		const repo = tempRepo();
		const specFile = path.join(tempDir(), "spec.md");
		fs.writeFileSync(specFile, "# my spec\n");

		const a = io(repo);
		expect(await main(["init", "--spec", specFile], a)).toBe(0);
		expect(fs.readFileSync(resolvePaths(repo).spec, "utf8")).toBe("# my spec\n");
		expect(await main(["init", "--spec", specFile], io(repo))).toBe(1);

		const paths = resolvePaths(repo);
		createDecision(
			paths,
			{
				class: "beat-stuck",
				question: "Retry?",
				context: "",
				options: [{ id: "retry", label: "Retry" }],
				parks: [],
			},
			{ now: () => new Date() },
		);
		const b = io(tempDir());
		expect(await main(["--repo", repo, "decisions"], b)).toBe(0);
		expect(b.out.join("")).toContain("d1 [beat-stuck] Retry?");
		const c = io(repo);
		expect(await main(["decide", "d1", "retry", "--note", "go ahead"], c)).toBe(0);
		expect(c.out.join("")).toBe("d1: retry recorded\n");
		expect(loadDecisions(paths)[0].answer).toMatchObject({ option: "retry", channel: "cli", note: "go ahead" });
		const d = io(repo);
		expect(await main(["status"], d)).toBe(0);
		expect(d.out.join("")).toContain("open decisions: 0");
		expect(await main(["pause"], io(repo))).toBe(0);
		expect(loadControl(paths)).toEqual({ paused: true, pausedBy: "cli" });
	});

	it("queues decide, pause and resume instead of writing state while another process holds the lock", async () => {
		const repo = tempRepo();
		const specFile = path.join(tempDir(), "spec.md");
		fs.writeFileSync(specFile, "# s\n");
		await main(["init", "--spec", specFile], io(repo));
		const paths = resolvePaths(repo);
		createDecision(
			paths,
			{ class: "x", question: "q", context: "", options: [{ id: "o", label: "o" }], parks: [] },
			{ now: () => new Date() },
		);
		fs.writeFileSync(paths.lock, String(process.ppid));
		const out = io(repo);
		expect(await main(["decide", "d1", "o"], out)).toBe(0);
		expect(out.out.join("")).toContain("queued");
		expect(await main(["pause"], io(repo))).toBe(0);
		expect(loadDecisions(paths)[0]?.answer).toBeUndefined();
		expect(loadControl(paths).paused).toBe(false);
		expect(fs.readdirSync(path.join(factoryHome(paths), "queue"))).toHaveLength(2);
	});

	it("trust-git-config records the repo's program-running config as accepted", async () => {
		const repo = tempRepo();
		const specFile = path.join(tempDir(), "spec.md");
		fs.writeFileSync(specFile, "# s\n");
		await main(["init", "--spec", specFile], io(repo));
		spawnSync("git", ["config", "filter.x.clean", "cat"], { cwd: repo });
		const paths = resolvePaths(repo);
		expect(await untrustedGitConfig(paths)).toHaveLength(1);
		const out = io(repo);
		expect(await main(["trust-git-config"], out)).toBe(0);
		expect(out.out.join("")).toBe("trusted 1 git config entry\n");
		expect(await untrustedGitConfig(paths)).toEqual([]);
	});

	it("trust-git-config refuses while the cycle lock is held", async () => {
		const repo = tempRepo();
		const specFile = path.join(tempDir(), "spec.md");
		fs.writeFileSync(specFile, "# s\n");
		await main(["init", "--spec", specFile], io(repo));
		spawnSync("git", ["config", "filter.x.clean", "cat"], { cwd: repo });
		const paths = resolvePaths(repo);
		const release = acquireLock(paths);
		try {
			const out = io(repo);
			expect(await main(["trust-git-config"], out)).toBe(1);
			expect(out.err.join("")).toContain("cycle lock held");
			expect(await untrustedGitConfig(paths)).toHaveLength(1);
		} finally {
			release?.();
		}
	});

	it("exits 2 with usage for unknown commands, missing args and unknown options", async () => {
		for (const argv of [["frobnicate"], [], ["decide", "d1"], ["status", "--bogus", "1"], ["init"]]) {
			const i = io(tempRepo());
			expect(await main(argv, i)).toBe(2);
			expect(i.err.join("")).toContain("usage:");
		}
	});

	it("exits 1 when the factory is not initialised", async () => {
		const i = io(tempRepo());
		expect(await main(["status"], i)).toBe(1);
		expect(i.err.join("")).not.toBe("");
	});
});
