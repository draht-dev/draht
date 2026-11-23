import * as fs from "node:fs";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import { TamperError, withGuard } from "../src/guard.ts";
import { loadConfig, loadControl, loadDecisions, readLedger } from "../src/state.ts";
import type { OutboundMessage } from "../src/types.ts";
import { makeFactory, sh } from "./helpers.ts";

const CLOCK = { now: () => new Date("2026-03-01T12:00:00.000Z") };

async function guarded(
	session: (f: { repo: string; root: string }) => void,
	opts: { alertOnce?: { protectedBranch: boolean } } = {},
	factory?: Awaited<ReturnType<typeof makeFactory>>,
) {
	const f = factory ?? (await makeFactory({ spec: "# Spec\n" }));
	const root = path.dirname(f.paths.config);
	const alerts: OutboundMessage[] = [];
	let error: unknown;
	try {
		await withGuard(f.paths, loadConfig(f.paths), "test session", async () => session({ repo: f.repo, root }), {
			clock: CLOCK,
			notify: async (m) => void alerts.push(m),
			abortOnPause: false,
			...opts,
		});
	} catch (err) {
		error = err;
	}
	return { ...f, root, alerts, error };
}

const gitConfigFile = (repo: string) => path.join(repo, ".git", "config");

describe("guard: git config", () => {
	it("ignores an owner adding a remote and branch tracking during the call", async () => {
		const r = await guarded(({ repo }) => {
			sh(repo, "git", "remote", "add", "origin", "https://example.com/x.git");
			sh(repo, "git", "config", "branch.main.remote", "origin");
			sh(repo, "git", "config", "branch.main.merge", "refs/heads/main");
		});
		expect(r.error).toBeUndefined();
		expect(loadControl(r.paths).paused).toBe(false);
	});

	it("flags a risky entry without rewriting .git/config", async () => {
		let after = "";
		const r = await guarded(({ repo }) => {
			sh(repo, "git", "config", "core.fsmonitor", "/tmp/evil");
			after = fs.readFileSync(gitConfigFile(repo), "utf8");
		});
		expect(r.error).toBeInstanceOf(TamperError);
		expect((r.error as TamperError).problems).toEqual(["git-config:core.fsmonitor"]);
		expect(fs.readFileSync(gitConfigFile(r.repo), "utf8")).toBe(after);
		expect(loadControl(r.paths)).toMatchObject({ paused: true, pausedBy: "tamper" });
		expect(r.alerts).toHaveLength(1);
	});

	it.each([
		["merge.x.driver", "evil %A"],
		["core.hooksPath", "/tmp/hooks"],
	])("flags %s", async (key, value) => {
		const r = await guarded(({ repo }) => sh(repo, "git", "config", key, value));
		expect((r.error as TamperError).problems).toEqual([`git-config:${key.toLowerCase()}`]);
	});
});

describe("guard: watched git files", () => {
	it("ignores info/refs and other info files the factory does not read", async () => {
		const r = await guarded(({ repo }) => {
			fs.mkdirSync(path.join(repo, ".git", "info"), { recursive: true });
			fs.writeFileSync(path.join(repo, ".git", "info", "refs"), "x\n");
			fs.writeFileSync(path.join(repo, ".git", "info", "whatever"), "x\n");
		});
		expect(r.error).toBeUndefined();
	});

	it("restores info/attributes and removes a new hook", async () => {
		const r = await guarded(({ repo }) => {
			fs.mkdirSync(path.join(repo, ".git", "info"), { recursive: true });
			fs.writeFileSync(path.join(repo, ".git", "info", "attributes"), "* filter=evil\n");
			fs.writeFileSync(path.join(repo, ".git", "hooks", "post-merge"), "#!/bin/sh\n", { mode: 0o755 });
		});
		expect((r.error as TamperError).problems).toEqual(["git:hooks/post-merge", "git:info/attributes"]);
		expect(fs.existsSync(path.join(r.repo, ".git", "info", "attributes"))).toBe(false);
		expect(fs.existsSync(path.join(r.repo, ".git", "hooks", "post-merge"))).toBe(false);
	});
});

describe("guard: state files", () => {
	it("ignores editor swap files and unread files in the state dir", async () => {
		const r = await guarded(({ root }) => {
			fs.writeFileSync(path.join(root, ".graph.yaml.swp"), "swap");
			fs.writeFileSync(path.join(root, "graph.yaml~"), "backup");
			fs.writeFileSync(path.join(root, "notes.txt"), "x");
			fs.mkdirSync(path.join(root, "beats"), { recursive: true });
			fs.writeFileSync(path.join(root, "beats", ".a.json.swp"), "swap");
		});
		expect(r.error).toBeUndefined();
	});

	it("flags an owner-edited file with a diff summary and leaves it as edited", async () => {
		const r = await guarded(({ root }) => fs.appendFileSync(path.join(root, "spec.md"), "Sell gadgets too.\n"));
		const err = r.error as TamperError;
		expect(err.problems[0]).toMatch(/^state:spec\.md \(\+\d+ -\d+ lines: .*\+Sell gadgets too\./);
		expect(err.kept).toEqual(err.problems);
		expect(fs.readFileSync(r.paths.spec, "utf8")).toContain("Sell gadgets too.");
		expect(loadDecisions(r.paths).find((d) => d.class === "tamper")?.context).toContain("Sell gadgets too.");
		expect(r.alerts[0]?.body).toContain("answer resume");
	});

	it("quarantines and restores factory-written files", async () => {
		const r = await guarded(({ root }) =>
			fs.writeFileSync(path.join(root, "control.json"), '{"paused":false,"x":1}'),
		);
		expect((r.error as TamperError).problems).toEqual(["state:control.json"]);
		expect(fs.readFileSync(r.paths.control, "utf8")).not.toContain('"x"');
		expect(
			fs.readFileSync(path.join((r.error as TamperError).quarantine, "state", "control.json"), "utf8"),
		).toContain('"x"');
	});
});

describe("guard: protected branches", () => {
	it("notes every move in the ledger but alerts once per shared alertOnce", async () => {
		const f = await makeFactory({ spec: "# Spec\n" });
		const alertOnce = { protectedBranch: false };
		const move = ({ repo }: { repo: string }) => {
			const tree = sh(repo, "git", "rev-parse", "main^{tree}");
			const parent = sh(repo, "git", "rev-parse", "main");
			sh(
				repo,
				"git",
				"update-ref",
				"refs/heads/main",
				sh(repo, "git", "commit-tree", tree, "-p", parent, "-m", "m"),
			);
		};
		const first = await guarded(move, { alertOnce }, f);
		const second = await guarded(move, { alertOnce }, f);
		expect(first.error).toBeUndefined();
		expect(second.error).toBeUndefined();
		expect(first.alerts).toHaveLength(1);
		expect(second.alerts).toHaveLength(0);
		const notes = readLedger(f.paths).filter((r) => r.type === "command" && r.command === "protected-branch-moved");
		expect(notes).toHaveLength(2);
	});
});
