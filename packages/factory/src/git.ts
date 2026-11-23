import * as crypto from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import type { RunResult } from "./exec.ts";
import { runArgv } from "./exec.ts";

const GIT_TIMEOUT_MS = 120_000;
const COMMIT_TIMEOUT_MS = 600_000;
const NO_OBJECT = "0".repeat(40);

/**
 * Every factory git call carries these: a session able to write .git/hooks or .git/config must not get code run by
 * the factory's own git (hooks, fsmonitor), and a signing setup must not block unattended commits.
 */
const SAFE_CONFIG = [
	"-c",
	"core.hooksPath=/dev/null",
	"-c",
	"core.fsmonitor=false",
	"-c",
	"commit.gpgsign=false",
	"-c",
	"tag.gpgsign=false",
	// No background gc or maintenance: it would rewrite refs and packs behind the guard's back.
	"-c",
	"gc.auto=0",
	"-c",
	"maintenance.auto=false",
];
const IDENTITY = ["-c", "user.name=draht-factory", "-c", "user.email=factory@localhost"];

/** process.env without GIT_* variables that redirect git (GIT_DIR, GIT_INDEX_FILE, GIT_SSH_COMMAND, ...). */
function gitEnv(): NodeJS.ProcessEnv {
	const env: NodeJS.ProcessEnv = {};
	for (const [k, v] of Object.entries(process.env)) if (!k.startsWith("GIT_")) env[k] = v;
	env.GIT_TERMINAL_PROMPT = "0";
	return env;
}

/** The single place git is spawned. Never throws. */
export function runGit(cwd: string, args: string[], timeoutMs: number = GIT_TIMEOUT_MS): Promise<RunResult> {
	return runArgv(["git", ...SAFE_CONFIG, ...args], cwd, timeoutMs, gitEnv());
}

async function git(cwd: string, args: string[], timeoutMs: number = GIT_TIMEOUT_MS): Promise<string> {
	const res = await runGit(cwd, args, timeoutMs);
	if (res.exitCode !== 0) {
		const why = res.timedOut ? "timed out" : `exit ${res.exitCode}`;
		throw new Error(`git ${args.join(" ")} failed (${why}): ${(res.stderr || res.stdout).trim()}`);
	}
	return res.stdout;
}

export async function headCommit(repo: string, ref: string): Promise<string> {
	return (await git(repo, ["rev-parse", "--verify", `${ref}^{commit}`])).trim();
}

async function branchExists(repo: string, branch: string): Promise<boolean> {
	const res = await runGit(repo, ["rev-parse", "--verify", "--quiet", `refs/heads/${branch}`]);
	return res.exitCode === 0;
}

export async function ensureBranch(repo: string, branch: string, from: string): Promise<void> {
	if (await branchExists(repo, branch)) return;
	await git(repo, ["branch", branch, from]);
}

/** Creates a detached or branch worktree under dir; returns its path. */
export async function addWorktree(repo: string, dir: string, ref: string, branch?: string): Promise<string> {
	fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
	const label = (branch ?? ref).replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+/, "") || "wt";
	const target = path.join(dir, `${label}-${crypto.randomBytes(4).toString("hex")}`);
	if (branch) await git(repo, ["worktree", "add", "-B", branch, target, ref]);
	else await git(repo, ["worktree", "add", "--detach", target, ref]);
	return target;
}

export async function removeWorktree(repo: string, worktree: string): Promise<void> {
	await git(repo, ["worktree", "remove", "--force", worktree]);
	await git(repo, ["worktree", "prune"]);
}

/** Stages everything in the worktree and commits; returns the new commit or null when nothing changed. */
export async function commitAll(worktree: string, message: string): Promise<string | null> {
	await git(worktree, ["add", "-A"]);
	const status = await git(worktree, ["status", "--porcelain"]);
	if (status.trim() === "") return null;
	await git(worktree, [...IDENTITY, "commit", "-m", message], COMMIT_TIMEOUT_MS);
	return (await git(worktree, ["rev-parse", "HEAD"])).trim();
}

export async function changedFiles(worktree: string, from: string, to: string): Promise<string[]> {
	const out = await git(worktree, ["diff", "--name-only", from, to]);
	return out.split("\n").filter((l) => l.length > 0);
}

/** One commit holding the tree of `head` on top of `base`; the refs and worktrees are not touched. */
export async function squashCommits(repo: string, base: string, head: string, message: string): Promise<string> {
	return (await git(repo, [...IDENTITY, "commit-tree", `${head}^{tree}`, "-p", base, "-m", message])).trim();
}

/** Moves the worktree's HEAD, index and files to commit. */
export async function resetHard(worktree: string, commit: string): Promise<void> {
	await git(worktree, ["reset", "--hard", commit]);
}

/** Current head commit of refs/heads/<branch>, or null when the branch does not exist. */
export async function branchHead(repo: string, branch: string): Promise<string | null> {
	const res = await runGit(repo, ["rev-parse", "--verify", "--quiet", `refs/heads/${branch}^{commit}`]);
	return res.exitCode === 0 ? res.stdout.trim() : null;
}

export async function isAncestor(repo: string, a: string, b: string): Promise<boolean> {
	const res = await runGit(repo, ["merge-base", "--is-ancestor", a, b]);
	if (res.exitCode === 0) return true;
	if (res.exitCode === 1) return false;
	throw new Error(`git merge-base --is-ancestor failed: ${(res.stderr || res.stdout).trim()}`);
}

/**
 * Merges `commit` into the head of `target` without any checkout: merge-tree computes the tree, commit-tree makes a
 * two-parent commit. Returns the merge commit; the ref is NOT moved (see updateRef). `commit` should be a SHA.
 */
export async function mergeInto(
	repo: string,
	target: string,
	commit: string,
	message: string,
	protectedBranches: string[],
): Promise<string> {
	if (protectedBranches.includes(target)) throw new Error(`refusing to merge into protected branch "${target}"`);
	const targetHead = await headCommit(repo, `refs/heads/${target}`);
	const merged = await runGit(repo, ["merge-tree", "--write-tree", targetHead, commit], COMMIT_TIMEOUT_MS);
	if (merged.exitCode !== 0) {
		const why = merged.exitCode === 1 ? "conflict" : (merged.stderr || merged.stdout).trim();
		throw new Error(`merge of ${commit} into ${target} failed: ${why}`.slice(0, 500));
	}
	const tree = merged.stdout.split("\n")[0]?.trim();
	if (!tree || !/^[0-9a-f]{40,64}$/.test(tree)) throw new Error(`git merge-tree returned no tree for ${commit}`);
	return (
		await git(
			repo,
			[...IDENTITY, "commit-tree", tree, "-p", targetHead, "-p", commit, "-m", message],
			COMMIT_TIMEOUT_MS,
		)
	).trim();
}

/** Compare-and-swap of refs/heads/<ref>; throws when the current value is not expectedOld. Refuses protected refs. */
export async function updateRef(
	repo: string,
	ref: string,
	newCommit: string,
	expectedOld: string,
	protectedBranches: string[],
): Promise<void> {
	if (protectedBranches.includes(ref)) throw new Error(`refusing to update protected branch "${ref}"`);
	await git(repo, ["update-ref", `refs/heads/${ref}`, newCommit, expectedOld]);
}

/**
 * Compare-and-swap of a full ref name: sets it to `to` (null deletes) only while it still equals `expected`
 * (null = must not exist). Returns false when the ref moved meanwhile. Callers never pass protected branches.
 */
export async function casRef(repo: string, ref: string, to: string | null, expected: string | null): Promise<boolean> {
	const old = expected ?? NO_OBJECT;
	const res =
		to === null
			? await runGit(repo, ["update-ref", "-d", ref, old])
			: await runGit(repo, ["update-ref", ref, to, old]);
	return res.exitCode === 0;
}

/** Full ref name -> commit for every ref under the given prefixes (e.g. "refs/factory/"). */
export async function listRefs(repo: string, prefixes: string[]): Promise<Map<string, string>> {
	const out = new Map<string, string>();
	const res = await runGit(repo, ["for-each-ref", "--format=%(objectname) %(refname)", ...prefixes]);
	if (res.exitCode !== 0) throw new Error(`git for-each-ref failed: ${res.stderr.trim()}`);
	for (const line of res.stdout.split("\n")) {
		const sp = line.indexOf(" ");
		if (sp > 0) out.set(line.slice(sp + 1), line.slice(0, sp));
	}
	return out;
}

/** Commit a full ref name points to, or null. */
export async function readRef(repo: string, ref: string): Promise<string | null> {
	const res = await runGit(repo, ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]);
	return res.exitCode === 0 ? res.stdout.trim() : null;
}

/** The repository's common git dir (shared by all worktrees), absolute. */
export async function commonGitDir(repo: string): Promise<string> {
	return path.resolve(repo, (await git(repo, ["rev-parse", "--git-common-dir"])).trim());
}

/** Full ref names (refs/heads/...) checked out in any worktree of the repository. */
export async function checkedOutBranches(repo: string): Promise<Set<string>> {
	const out = new Set<string>();
	const res = await runGit(repo, ["worktree", "list", "--porcelain"]);
	for (const line of res.stdout.split("\n"))
		if (line.startsWith("branch ")) out.add(line.slice("branch ".length).trim());
	return out;
}

/** Branch (full ref) the worktree has checked out, or null when detached. */
export async function currentBranchRef(worktree: string): Promise<string | null> {
	const res = await runGit(worktree, ["symbolic-ref", "-q", "HEAD"]);
	return res.exitCode === 0 ? res.stdout.trim() : null;
}

/**
 * A worktree is fit for running checks only when nothing hides in it: no untracked or ignored files, no modified
 * files, and no skip-worktree / assume-unchanged index flags. Returns the problem, or null when clean.
 */
export async function verifyClean(worktree: string): Promise<string | null> {
	const status = await runGit(worktree, ["status", "--porcelain", "--ignored"]);
	if (status.exitCode !== 0) return `git status failed: ${status.stderr.trim()}`;
	if (status.stdout.trim() !== "") return `worktree is not clean: ${status.stdout.trim().split("\n")[0]}`;
	const flags = await runGit(worktree, ["ls-files", "-v"]);
	if (flags.exitCode !== 0) return `git ls-files failed: ${flags.stderr.trim()}`;
	const hidden = flags.stdout.split("\n").find((l) => l.length > 0 && (l[0] === "S" || /^[a-z]/.test(l)));
	return hidden ? `index hides changes: ${hidden}` : null;
}

const RISKY_CONFIG = [
	/^filter\..+\.(clean|smudge|process)$/,
	/^core\.sshcommand$/,
	/^core\.fsmonitor$/,
	/^diff\..+\.textconv$/,
	/^include\.path$/,
	/^includeif\..+\.path$/,
	/^merge\..+\.driver$/,
];

/** What the tamper guard compares around a guarded call: the risky entries plus the hooks path. */
const GUARDED_CONFIG = [...RISKY_CONFIG, /^core\.hookspath$/];

/** Repo config entries (`key=value`, sorted) that make git run external programs or pull in more config. */
export async function riskyGitConfig(repo: string): Promise<string[]> {
	return configEntries(repo, RISKY_CONFIG);
}

/** The risky entries plus core.hooksPath: the subset of .git/config the tamper guard watches. */
export async function guardedGitConfig(repo: string): Promise<string[]> {
	return configEntries(repo, GUARDED_CONFIG);
}

async function configEntries(repo: string, patterns: RegExp[]): Promise<string[]> {
	const res = await runGit(repo, ["config", "--local", "-z", "--list"]);
	if (res.exitCode !== 0) {
		// Exit 1 with no output: no config file at all.
		if (res.stdout === "" && res.stderr.trim() === "") return [];
		throw new Error(`git config --list failed: ${res.stderr.trim()}`);
	}
	const out: string[] = [];
	for (const entry of res.stdout.split("\0")) {
		if (entry === "") continue;
		const nl = entry.indexOf("\n");
		const key = nl === -1 ? entry : entry.slice(0, nl);
		const value = nl === -1 ? "" : entry.slice(nl + 1);
		if (patterns.some((re) => re.test(key.toLowerCase()))) out.push(`${key}=${value}`);
	}
	return out.sort();
}

/** Keeps a commit reachable under refs/factory/pins/<name> so a reset beat branch cannot orphan it. */
export async function pinCommit(repo: string, name: string, commit: string): Promise<void> {
	await git(repo, ["update-ref", `refs/factory/pins/${name}`, commit]);
}

/** Cherry-picks commit onto the worktree HEAD. Returns false (and leaves the tree clean) on conflict. */
export async function cherryPick(worktree: string, commit: string): Promise<boolean> {
	const res = await runGit(worktree, [...IDENTITY, "cherry-pick", commit], COMMIT_TIMEOUT_MS);
	if (res.exitCode === 0) return true;
	await runGit(worktree, ["cherry-pick", "--abort"]);
	await runGit(worktree, ["reset", "--hard", "HEAD"]);
	return false;
}

function isUnder(dir: string, candidate: string): boolean {
	const rel = path.relative(dir, candidate);
	return rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel);
}

function realish(p: string): string {
	try {
		return fs.realpathSync(p);
	} catch {
		return path.resolve(p);
	}
}

/** True when child/.git is a worktree link file whose gitdir is inside this repository's worktrees/ admin dir. */
function pointsIntoAdminDir(child: string, adminDir: string): boolean {
	const dotGit = path.join(child, ".git");
	try {
		if (!fs.lstatSync(dotGit).isFile()) return false;
		const m = /^gitdir:\s*(.+)$/m.exec(fs.readFileSync(dotGit, "utf8"));
		return m ? isUnder(adminDir, realish(path.resolve(child, (m[1] as string).trim()))) : false;
	} catch {
		return false;
	}
}

/**
 * Removes this repository's worktrees under dir (left behind by a crashed cycle), then directories there whose .git
 * link points into this repository's worktrees/ admin dir. Anything else in dir (another repo's worktree, a clone)
 * is not ours and survives. dir is the factory's own `draht-factory-<hash>` directory.
 *
 * A worktree that cannot be removed (for example files owned by the session user under isolation) is reported in
 * the returned list and skipped; cleanup never throws.
 */
export async function cleanupWorktrees(
	repo: string,
	dir: string,
	keep: ReadonlySet<string> = new Set(),
): Promise<string[]> {
	const errors: string[] = [];
	const attempt = (what: string, fn: () => void) => {
		try {
			fn();
		} catch (err) {
			errors.push(`${what}: ${(err as Error).message}`);
		}
	};
	try {
		const roots = new Set([path.resolve(dir), realish(dir)]);
		const adminDir = realish(path.join(await commonGitDir(repo), "worktrees"));
		const list = await runGit(repo, ["worktree", "list", "--porcelain"]);
		for (const line of list.stdout.split("\n")) {
			if (!line.startsWith("worktree ")) continue;
			const wt = line.slice("worktree ".length).trim();
			if (![...roots].some((r) => isUnder(r, wt))) continue;
			if (keep.has(wt)) continue;
			// Twice: a locked worktree needs --force twice.
			await runGit(repo, ["worktree", "remove", "--force", "--force", wt]);
			attempt(wt, () => fs.rmSync(wt, { recursive: true, force: true }));
		}
		if (fs.existsSync(dir)) {
			for (const name of fs.readdirSync(dir)) {
				const child = path.join(dir, name);
				if (keep.has(child)) continue;
				if (pointsIntoAdminDir(child, adminDir))
					attempt(child, () => fs.rmSync(child, { recursive: true, force: true }));
			}
		}
		await runGit(repo, ["worktree", "prune"]);
	} catch (err) {
		errors.push((err as Error).message);
	}
	return errors;
}
