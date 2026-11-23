import * as fs from "node:fs";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import {
	addWorktree,
	casRef,
	changedFiles,
	checkedOutBranches,
	cleanupWorktrees,
	commitAll,
	ensureBranch,
	guardedGitConfig,
	headCommit,
	isAncestor,
	mergeInto,
	readRef,
	removeWorktree,
	resetHard,
	riskyGitConfig,
	runGit,
	squashCommits,
	updateRef,
	verifyClean,
} from "../src/git.ts";
import { initRepo, sh, tmpDir } from "./helpers.ts";

describe("git helpers", () => {
	it("adds and removes detached and branch worktrees", async () => {
		const repo = initRepo();
		const dir = tmpDir();
		const detached = await addWorktree(repo, dir, "main");
		expect(path.dirname(detached)).toBe(dir);
		expect(fs.existsSync(path.join(detached, "README.md"))).toBe(true);
		expect(sh(detached, "git", "rev-parse", "--abbrev-ref", "HEAD")).toBe("HEAD");
		const branched = await addWorktree(repo, dir, "main", "factory/beat/x");
		expect(path.basename(branched)).toMatch(/^factory-beat-x-[0-9a-f]+$/);
		expect(sh(branched, "git", "rev-parse", "--abbrev-ref", "HEAD")).toBe("factory/beat/x");
		await removeWorktree(repo, detached);
		await removeWorktree(repo, branched);
		expect(fs.existsSync(detached)).toBe(false);
		expect(sh(repo, "git", "worktree", "list").split("\n")).toHaveLength(1);
		expect(sh(repo, "git", "branch", "--list", "factory/beat/x")).toContain("factory/beat/x");
	});

	it("ensureBranch creates once and headCommit resolves", async () => {
		const repo = initRepo();
		await ensureBranch(repo, "factory/integration", "main");
		const first = await headCommit(repo, "factory/integration");
		expect(first).toBe(await headCommit(repo, "main"));
		await ensureBranch(repo, "factory/integration", "main");
		await expect(headCommit(repo, "nope")).rejects.toThrow(/git rev-parse/);
	});

	it("commitAll returns null on a clean tree and the commit otherwise", async () => {
		const repo = initRepo();
		const wt = await addWorktree(repo, tmpDir(), "main", "b");
		expect(await commitAll(wt, "nothing")).toBeNull();
		fs.writeFileSync(path.join(wt, "a.txt"), "a");
		const base = await headCommit(wt, "HEAD");
		const commit = await commitAll(wt, "add a");
		expect(commit).toBe(await headCommit(wt, "HEAD"));
		expect(await changedFiles(wt, base, commit as string)).toEqual(["a.txt"]);
	});

	it("mergeInto builds a merge commit without moving the ref or needing a checkout", async () => {
		const repo = initRepo();
		await ensureBranch(repo, "integ", "main");
		// The owner has the integration branch checked out; a checkout-based merge would fail or disturb it.
		sh(repo, "git", "checkout", "integ");
		const wt = await addWorktree(repo, tmpDir(), "integ");
		fs.writeFileSync(path.join(wt, "a.txt"), "a");
		const beat = (await commitAll(wt, "a")) as string;
		const before = await headCommit(repo, "integ");
		await expect(mergeInto(repo, "main", beat, "m", ["main"])).rejects.toThrow(/protected/);
		const merged = await mergeInto(repo, "integ", beat, "merge beat", ["main"]);
		expect(await headCommit(repo, "integ")).toBe(before);
		expect(sh(repo, "git", "show", `${merged}:a.txt`)).toBe("a");
		expect(sh(repo, "git", "log", "-1", "--format=%s", merged)).toBe("merge beat");
		expect(sh(repo, "git", "rev-list", "--parents", "-1", merged).split(" ")).toEqual([merged, before, beat]);
		expect(sh(repo, "git", "status", "--porcelain")).toBe("");

		await updateRef(repo, "integ", merged, before, ["main"]);
		expect(await headCommit(repo, "integ")).toBe(merged);
		expect(await isAncestor(repo, beat, "integ")).toBe(true);
		expect(await isAncestor(repo, "integ", beat)).toBe(false);
		// Stale expected value and protected refs are refused.
		await expect(updateRef(repo, "integ", before, before, ["main"])).rejects.toThrow(/update-ref/);
		await expect(updateRef(repo, "main", merged, await headCommit(repo, "main"), ["main"])).rejects.toThrow(
			/protected/,
		);
		expect(await headCommit(repo, "integ")).toBe(merged);
	});

	it("mergeInto throws on a conflict and leaves the ref alone", async () => {
		const repo = initRepo();
		await ensureBranch(repo, "integ", "main");
		const w1 = await addWorktree(repo, tmpDir(), "integ", "c1");
		fs.writeFileSync(path.join(w1, "c.txt"), "one");
		const c1 = (await commitAll(w1, "c1")) as string;
		const w2 = await addWorktree(repo, tmpDir(), "integ", "c2");
		fs.writeFileSync(path.join(w2, "c.txt"), "two");
		const c2 = (await commitAll(w2, "c2")) as string;
		const m1 = await mergeInto(repo, "integ", c1, "m1", ["main"]);
		await updateRef(repo, "integ", m1, await headCommit(repo, "integ"), ["main"]);
		await expect(mergeInto(repo, "integ", c2, "m2", ["main"])).rejects.toThrow(/merge of/);
		expect(await headCommit(repo, "integ")).toBe(m1);
	});

	it("cleanupWorktrees removes leaked worktrees under dir and leaves others", async () => {
		const repo = initRepo();
		const dir = tmpDir();
		const leaked = await addWorktree(repo, dir, "main", "factory/beat/x");
		const other = await addWorktree(repo, tmpDir(), "main");
		// A leftover of this repo whose registration is gone: its .git file points into this repo's worktrees/ dir.
		fs.mkdirSync(path.join(dir, "stray"));
		fs.writeFileSync(path.join(dir, "stray", ".git"), `gitdir: ${path.join(repo, ".git", "worktrees", "stray")}\n`);
		await cleanupWorktrees(repo, dir);
		expect(fs.existsSync(leaked)).toBe(false);
		expect(fs.existsSync(path.join(dir, "stray"))).toBe(false);
		expect(fs.existsSync(other)).toBe(true);
		expect(sh(repo, "git", "worktree", "list").split("\n")).toHaveLength(2);
		// The branch is free again.
		await removeWorktree(repo, await addWorktree(repo, dir, "main", "factory/beat/x"));
	});
	it.skipIf(process.getuid?.() === 0)(
		"cleanupWorktrees reports a worktree it cannot remove and still removes the others",
		async () => {
			const repo = initRepo();
			const dir = tmpDir();
			const stuck = await addWorktree(repo, dir, "main", "factory/beat/stuck");
			const fine = await addWorktree(repo, dir, "main", "factory/beat/fine");
			// A read-only directory with content: neither git nor rm can delete what is inside it.
			const locked = path.join(stuck, "locked");
			fs.mkdirSync(locked);
			fs.writeFileSync(path.join(locked, "f"), "x");
			fs.chmodSync(locked, 0o500);
			try {
				const errors = await cleanupWorktrees(repo, dir);
				expect(errors.length).toBeGreaterThan(0);
				expect(errors.join("\n")).toContain("stuck");
				expect(fs.existsSync(fine)).toBe(false);
			} finally {
				fs.chmodSync(locked, 0o700);
			}
		},
	);

	it("cleanupWorktrees leaves a clone and another repository's worktree that sit in the same directory", async () => {
		const repo = initRepo();
		const dir = tmpDir();
		const otherRepo = initRepo();
		const foreign = await addWorktree(otherRepo, dir, "main");
		const clone = path.join(dir, "clone");
		sh(dir, "git", "clone", repo, clone);
		const unrelated = path.join(dir, "notes");
		fs.mkdirSync(unrelated);
		fs.writeFileSync(path.join(unrelated, ".git"), "gitdir: /nonexistent\n");
		await cleanupWorktrees(repo, dir);
		expect(fs.existsSync(foreign)).toBe(true);
		expect(fs.existsSync(path.join(clone, ".git"))).toBe(true);
		expect(fs.existsSync(unrelated)).toBe(true);
	});

	it("riskyGitConfig lists merge drivers and guardedGitConfig adds core.hooksPath", async () => {
		const repo = initRepo();
		sh(repo, "git", "config", "merge.x.driver", "evil %A");
		sh(repo, "git", "config", "core.hooksPath", "/tmp/h");
		sh(repo, "git", "config", "user.signingkey", "k");
		expect(await riskyGitConfig(repo)).toEqual(["merge.x.driver=evil %A"]);
		expect(await guardedGitConfig(repo)).toEqual(["core.hookspath=/tmp/h", "merge.x.driver=evil %A"]);
	});

	it("factory git calls disable background gc and maintenance", async () => {
		const repo = initRepo();
		const gc = await runGit(repo, ["config", "--get", "gc.auto"]);
		const maint = await runGit(repo, ["config", "--get", "maintenance.auto"]);
		expect([gc.stdout.trim(), maint.stdout.trim()]).toEqual(["0", "false"]);
	});

	it("never runs repository hooks or fsmonitor on the factory's own git calls", async () => {
		const repo = initRepo();
		const marker = path.join(tmpDir(), "ran");
		const hook = path.join(repo, ".git", "hooks", "post-checkout");
		fs.writeFileSync(hook, `#!/bin/sh\necho ran > ${marker}\n`, { mode: 0o755 });
		sh(repo, "git", "config", "core.fsmonitor", `touch ${marker}`);
		const wt = await addWorktree(repo, tmpDir(), "main");
		fs.writeFileSync(path.join(wt, "f.txt"), "x");
		await commitAll(wt, "c");
		expect(fs.existsSync(marker)).toBe(false);
		// Sanity: plain git does run the hook.
		sh(repo, "git", "worktree", "add", "--detach", path.join(tmpDir(), "plain"), "main");
		expect(fs.existsSync(marker)).toBe(true);
	});

	it("squashCommits keeps the final tree under one commit and resetHard moves the worktree there", async () => {
		const repo = initRepo();
		const wt = await addWorktree(repo, tmpDir(), "main");
		const base = await headCommit(wt, "HEAD");
		fs.writeFileSync(path.join(wt, "a.txt"), "1");
		await commitAll(wt, "one");
		fs.writeFileSync(path.join(wt, "a.txt"), "2");
		const head = (await commitAll(wt, "two")) as string;
		const squashed = await squashCommits(wt, base, head, "squashed");
		expect(sh(wt, "git", "rev-parse", `${squashed}^`)).toBe(base);
		expect(sh(wt, "git", "rev-list", "--count", `${base}..${squashed}`)).toBe("1");
		await resetHard(wt, squashed);
		expect(await headCommit(wt, "HEAD")).toBe(squashed);
		expect(fs.readFileSync(path.join(wt, "a.txt"), "utf8")).toBe("2");
	});

	it("casRef moves, deletes and creates a ref only while it holds the expected value", async () => {
		const repo = initRepo();
		const main = await headCommit(repo, "main");
		const other = sh(repo, "git", "commit-tree", `${main}^{tree}`, "-p", main, "-m", "o");
		expect(await casRef(repo, "refs/factory/x", main, null)).toBe(true);
		expect(await casRef(repo, "refs/factory/x", main, null)).toBe(false);
		expect(await casRef(repo, "refs/factory/x", other, other)).toBe(false);
		expect(await casRef(repo, "refs/factory/x", other, main)).toBe(true);
		expect(await readRef(repo, "refs/factory/x")).toBe(other);
		expect(await casRef(repo, "refs/factory/x", null, other)).toBe(true);
		expect(await readRef(repo, "refs/factory/x")).toBeNull();
	});

	it("verifyClean rejects untracked, ignored, modified files and hidden index flags", async () => {
		const repo = initRepo();
		fs.writeFileSync(path.join(repo, ".gitignore"), "ignored.txt\n");
		sh(repo, "git", "add", ".gitignore");
		sh(repo, "git", "commit", "-m", "ignore");
		const fresh = async () => addWorktree(repo, tmpDir(), "main");
		expect(await verifyClean(await fresh())).toBeNull();
		const untracked = await fresh();
		fs.writeFileSync(path.join(untracked, "new.txt"), "x");
		expect(await verifyClean(untracked)).toMatch(/not clean/);
		const ignored = await fresh();
		fs.writeFileSync(path.join(ignored, "ignored.txt"), "x");
		expect(await verifyClean(ignored)).toMatch(/not clean/);
		const modified = await fresh();
		fs.writeFileSync(path.join(modified, "README.md"), "changed");
		expect(await verifyClean(modified)).toMatch(/not clean/);
		const skipped = await fresh();
		sh(skipped, "git", "update-index", "--skip-worktree", "README.md");
		expect(await verifyClean(skipped)).toMatch(/index hides changes/);
		const assumed = await fresh();
		sh(assumed, "git", "update-index", "--assume-unchanged", "README.md");
		expect(await verifyClean(assumed)).toMatch(/index hides changes/);
	});

	it("checkedOutBranches lists branches checked out in any worktree", async () => {
		const repo = initRepo();
		sh(repo, "git", "branch", "other");
		const wt = await addWorktree(repo, tmpDir(), "main", "factory/beat/z");
		const out = await checkedOutBranches(repo);
		expect(out.has("refs/heads/main")).toBe(true);
		expect(out.has("refs/heads/factory/beat/z")).toBe(true);
		expect(out.has("refs/heads/other")).toBe(false);
		await removeWorktree(repo, wt);
	});
});
