// Tamper guard around every session, check and marker measure.
//
// This is honest detection of naive edits, not a security boundary: a session running as the daemon's own OS user
// can do anything the daemon can. Real isolation is `executor.isolationPrefix` (another user, a sandbox).
//
// The guard needs no trust map because owner mutations made through the factory never happen while a session runs:
// they are applied under the cycle lock or queued (queue.ts) and applied at safe points. So a change between
// snapshot and comparison is the session's, or the owner editing a file by hand. Therefore:
//  - factory-written state (policies, control, beats, decisions, library), hooks and info files are quarantined and
//    restored;
//  - owner-edited files (spec, markers, graph, config) and the risky subset of .git/config are never rewritten: the
//    change is flagged, the factory pauses, and the owner answers "resume" if it was them;
//  - refs the owner may legitimately move (main, master) are only reported, never rewound.
//  Only what the factory reads is watched; editor swap files and unrelated config keys are ignored.
import * as crypto from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileDecision } from "./autonomy.ts";
import { casRef, commonGitDir, currentBranchRef, guardedGitConfig, listRefs, readRef } from "./git.ts";
import { factoryHome, queuedPause } from "./queue.ts";
import type { FactoryPaths } from "./state.ts";
import { appendLedger, loadControl, saveControl, systemClock } from "./state.ts";
import type { Clock, FactoryConfig, OutboundMessage, Usage } from "./types.ts";

/** How often a running session checks for a pause (seconds-scale; tests shorten it). */
export const guardSettings = { pollMs: 2000 };

const MAX_PROBLEMS_LISTED = 20;

const sha256 = (data: string | Buffer): string => crypto.createHash("sha256").update(data).digest("hex");

/** Thrown after a session tampered with owner state and the damage was undone and the factory paused. */
export class TamperError extends Error {
	readonly problems: string[];
	readonly notes: string[];
	readonly quarantine: string;
	readonly label: string;
	readonly usage: Usage;
	readonly durationMs: number;
	/** Problems that were flagged but not undone: owner-edited files and git config. */
	readonly kept: string[];
	constructor(
		label: string,
		problems: string[],
		notes: string[],
		quarantine: string,
		usage: Usage,
		durationMs: number,
		kept: string[] = [],
	) {
		super(`tamper during ${label}: ${problems.join(", ")}`);
		this.problems = problems;
		this.notes = notes;
		this.quarantine = quarantine;
		this.label = label;
		this.usage = usage;
		this.durationMs = durationMs;
		this.kept = kept;
	}
}

export function tamperAlert(err: TamperError): OutboundMessage {
	return {
		kind: "alert",
		title: "Factory paused: a session changed owner state",
		body: `During ${err.label} state the factory watches changed. Factory-written files and hooks were restored and factory-owned refs were put back where they could be. Owner-edited files and git config entries are never rewritten${err.kept.length > 0 ? ` (not reverted here: ${err.kept.length})` : ""}. The factory is paused.\n\n${err.problems
			.slice(0, MAX_PROBLEMS_LISTED)
			.map((p) => `- ${p}`)
			.join(
				"\n",
			)}\n\nThe changed files were copied to ${err.quarantine} first. A ref entry names the commit the ref had been moved to; it is still in the object database. If this was you (an edit to spec, markers, graph, config or .git/config), answer resume. Otherwise review, then answer the tamper decision.`,
	};
}

/** True when the owner asked for a pause: already applied, or waiting in the command queue. */
export function pauseRequested(paths: FactoryPaths): boolean {
	return queuedPause(paths) || loadControl(paths).paused;
}

/** Why sessions may not run, or null. */
export function isolationProblem(config: FactoryConfig): string | null {
	const { requireIsolation, isolationPrefix } = config.executor;
	return requireIsolation && (!isolationPrefix || isolationPrefix.length === 0)
		? "executor.requireIsolation is set but executor.isolationPrefix is not"
		: null;
}

interface Entry {
	/** owner: edited by hand, flagged only. factory: restored. */
	kind: "owner" | "factory";
	hash: string;
	data?: Buffer;
	link?: string;
	mode: number;
}

interface Snapshot {
	files: Map<string, Entry>;
	/** The risky subset of .git/config (guardedGitConfig). */
	gitConfig: string[];
	ledger: Buffer;
	/** Full ref name -> commit (null when absent) for factory-owned refs. */
	refs: Map<string, string | null>;
	protectedRefs: Map<string, string | null>;
	gitDir: string;
}

function walkFiles(
	root: string,
	prefix: string,
	skip: (abs: string, rel: string, isDir: boolean) => boolean,
	out: Map<string, Entry>,
	kindOf: (rel: string) => Entry["kind"],
): void {
	const walk = (dir: string) => {
		let names: fs.Dirent[];
		try {
			names = fs.readdirSync(dir, { withFileTypes: true });
		} catch {
			return;
		}
		for (const d of names) {
			const abs = path.join(dir, d.name);
			const rel = path.relative(root, abs).split(path.sep).join("/");
			const isDir = d.isDirectory();
			if (skip(abs, rel, isDir)) continue;
			const kind = kindOf(rel);
			if (isDir) walk(abs);
			else if (d.isSymbolicLink()) {
				const link = fs.readlinkSync(abs);
				out.set(`${prefix}${rel}`, { kind, hash: sha256(`link:${link}`), link, mode: 0o777 });
			} else if (d.isFile()) {
				const data = fs.readFileSync(abs);
				const mode = fs.statSync(abs).mode & 0o777;
				out.set(`${prefix}${rel}`, { kind, hash: sha256(`${mode}:`) + sha256(data), data, mode });
			}
		}
	};
	walk(root);
}

const STATE = "state/";
const GIT = "git/";

const OWNER_STATE_FILES = new Set(["spec.md", "markers.yaml", "graph.yaml", "config.yaml"]);
/** Written by the factory (or by owner commands under the lock) and read by it. */
const FACTORY_STATE_FILES = new Set(["policies.yaml", "control.json"]);
const STATE_DIRS = new Set(["beats", "decisions", "library"]);
const INFO_FILES = new Set(["attributes", "grafts", "sparse-checkout"]);

/** Which watched kind a state-dir path (relative, "/"-separated) is, or null when the factory does not read it. */
function stateKind(paths: FactoryPaths, rel: string): Entry["kind"] | null {
	if (OWNER_STATE_FILES.has(rel)) return "owner";
	if (FACTORY_STATE_FILES.has(rel) || rel === path.basename(paths.gitConfigBaseline)) return "factory";
	if (/^(beats|decisions)\/[^/]+\.json$/.test(rel) || rel.startsWith("library/")) return "factory";
	return null;
}

function collectFiles(paths: FactoryPaths, gitDir: string): Map<string, Entry> {
	const root = path.dirname(paths.config);
	const out = new Map<string, Entry>();
	walkFiles(
		root,
		STATE,
		(_abs, rel, isDir) => (isDir ? !STATE_DIRS.has(rel.split("/")[0] as string) : stateKind(paths, rel) === null),
		out,
		(rel) => stateKind(paths, rel) ?? "factory",
	);
	// Files git itself runs or reads configuration from.
	const gitFiles = new Map<string, Entry>();
	walkFiles(
		path.join(gitDir, "hooks"),
		`${GIT}hooks/`,
		() => false,
		gitFiles,
		() => "factory",
	);
	walkFiles(
		path.join(gitDir, "info"),
		`${GIT}info/`,
		(_abs, rel, isDir) => isDir || !INFO_FILES.has(rel),
		gitFiles,
		() => "factory",
	);
	for (const [k, v] of gitFiles) out.set(k, v);
	return out;
}

function absOf(paths: FactoryPaths, gitDir: string, key: string): string {
	return key.startsWith(GIT)
		? path.join(gitDir, key.slice(GIT.length))
		: path.join(path.dirname(paths.config), key.slice(STATE.length));
}

async function watchedRefs(
	repo: string,
	config: FactoryConfig,
	allow: Set<string>,
): Promise<Map<string, string | null>> {
	const out = new Map<string, string | null>();
	for (const [name, commit] of await listRefs(repo, ["refs/factory/", "refs/heads/factory/"])) out.set(name, commit);
	const integration = `refs/heads/${config.integrationBranch}`;
	out.set(integration, await readRef(repo, integration));
	for (const a of allow) out.delete(a);
	return out;
}

/** Unreadable config compares equal to itself, so a broken file alone is not tamper. */
async function readGitConfig(repo: string): Promise<string[]> {
	try {
		return await guardedGitConfig(repo);
	} catch {
		return ["<unreadable>"];
	}
}

async function takeSnapshot(paths: FactoryPaths, config: FactoryConfig, allow: Set<string>): Promise<Snapshot> {
	const gitDir = await commonGitDir(paths.repo);
	const protectedRefs = new Map<string, string | null>();
	for (const b of config.protectedBranches)
		protectedRefs.set(`refs/heads/${b}`, await readRef(paths.repo, `refs/heads/${b}`));
	return {
		files: collectFiles(paths, gitDir),
		gitConfig: await readGitConfig(paths.repo),
		ledger: fs.existsSync(paths.ledger) ? fs.readFileSync(paths.ledger) : Buffer.alloc(0),
		refs: await watchedRefs(paths.repo, config, allow),
		protectedRefs,
		gitDir,
	};
}

function restoreFile(abs: string, entry: Entry): void {
	fs.mkdirSync(path.dirname(abs), { recursive: true, mode: 0o700 });
	fs.rmSync(abs, { force: true });
	if (entry.link !== undefined) fs.symlinkSync(entry.link, abs);
	else fs.writeFileSync(abs, entry.data ?? Buffer.alloc(0), { mode: entry.mode });
}

function shortRef(ref: string): string {
	return ref.replace(/^refs\/heads\//, "");
}

interface Findings {
	problems: string[];
	notes: string[];
	quarantine: string;
	/** Problems that were flagged but not undone. */
	kept: string[];
}

const SUMMARY_LINES = 3;
const SUMMARY_LINE_CHARS = 100;

/** Short description of how an owner-edited file changed: line counts and the first changed lines. */
function summarizeChange(before: Buffer | undefined, after: Buffer | undefined): string {
	if (!after) return "deleted";
	if (!before) return "created";
	const old = before.toString("utf8").split("\n");
	const next = after.toString("utf8").split("\n");
	const oldSet = new Set(old);
	const nextSet = new Set(next);
	const added = next.filter((l) => !oldSet.has(l));
	const removed = old.filter((l) => !nextSet.has(l));
	const show = (sign: string, lines: string[]) =>
		lines.slice(0, SUMMARY_LINES).map((l) => `${sign}${l.trim().slice(0, SUMMARY_LINE_CHARS)}`);
	const head = `+${added.length} -${removed.length} lines`;
	const sample = [...show("-", removed), ...show("+", added)];
	return sample.length > 0 ? `${head}: ${sample.join(" | ")}` : "permissions or line order changed";
}

/** Copies what changed to quarantine, then undoes every difference. */
async function compareAndRestore(
	paths: FactoryPaths,
	config: FactoryConfig,
	snap: Snapshot,
	allow: Set<string>,
	home: string,
): Promise<Findings> {
	const problems: string[] = [];
	const kept: string[] = [];
	const notes: string[] = [];
	const quarantine = path.join(
		home,
		"quarantine",
		`${new Date().toISOString().replace(/[:.]/g, "-")}-${crypto.randomBytes(3).toString("hex")}`,
	);
	const keep = (key: string, abs: string) => {
		try {
			const dest = path.join(quarantine, key);
			fs.mkdirSync(path.dirname(dest), { recursive: true, mode: 0o700 });
			fs.copyFileSync(abs, dest);
		} catch {
			// a symlink or vanished file cannot be copied; the problem is still reported
		}
	};

	const now = collectFiles(paths, snap.gitDir);
	const label = (key: string) =>
		key.startsWith(GIT) ? `git:${key.slice(GIT.length)}` : `state:${key.slice(STATE.length)}`;
	for (const [key, entry] of now) {
		const before = snap.files.get(key);
		if (before?.hash === entry.hash) continue;
		const abs = absOf(paths, snap.gitDir, key);
		keep(key, abs);
		if (entry.kind === "owner") {
			const flagged = `${label(key)} (${summarizeChange(before?.data, entry.data)})`;
			problems.push(flagged);
			kept.push(flagged);
			continue;
		}
		problems.push(label(key));
		if (before) restoreFile(abs, before);
		else fs.rmSync(abs, { force: true });
	}
	for (const [key, before] of snap.files) {
		if (now.has(key)) continue;
		if (before.kind === "owner") {
			const flagged = `${label(key)} (deleted)`;
			problems.push(flagged);
			kept.push(flagged);
			continue;
		}
		problems.push(label(key));
		restoreFile(absOf(paths, snap.gitDir, key), before);
	}

	// Compared by value, never rewritten: the owner may have edited .git/config by hand.
	const nowConfig = await readGitConfig(paths.repo);
	const keyOf = (e: string) => e.slice(0, Math.max(e.indexOf("="), 0) || e.length);
	const flaggedKeys = new Set<string>();
	for (const e of nowConfig) if (!snap.gitConfig.includes(e)) flaggedKeys.add(keyOf(e));
	const nowKeys = new Set(nowConfig.map(keyOf));
	for (const e of snap.gitConfig) if (!nowConfig.includes(e) && !nowKeys.has(keyOf(e))) flaggedKeys.add(keyOf(e));
	for (const key of [...flaggedKeys].sort()) {
		const flagged = `git-config:${key}`;
		problems.push(flagged);
		kept.push(flagged);
	}

	const current = await watchedRefs(paths.repo, config, allow);
	const refLog: string[] = [];
	for (const ref of new Set([...snap.refs.keys(), ...current.keys()])) {
		const was = snap.refs.get(ref) ?? null;
		const is = current.get(ref) ?? null;
		if (was === is) continue;
		const restored = await casRef(paths.repo, ref, was, is);
		problems.push(`ref:${shortRef(ref)}:${is ?? "deleted"}${restored ? "" : " (not restored: moved again)"}`);
		refLog.push(`${ref} was ${was ?? "absent"} now ${is ?? "absent"}`);
	}
	for (const [ref, was] of snap.protectedRefs) {
		const is = await readRef(paths.repo, ref);
		if (is !== was)
			notes.push(
				`protected branch ${shortRef(ref)} moved from ${was ?? "absent"} to ${is ?? "deleted"}; left as is`,
			);
	}
	if (refLog.length > 0) {
		fs.mkdirSync(quarantine, { recursive: true, mode: 0o700 });
		fs.writeFileSync(path.join(quarantine, "refs.txt"), `${refLog.join("\n")}\n`, { mode: 0o600 });
	}

	const ledger = fs.existsSync(paths.ledger) ? fs.readFileSync(paths.ledger) : Buffer.alloc(0);
	const len = snap.ledger.length;
	if (ledger.length < len || !ledger.subarray(0, len).equals(snap.ledger)) {
		problems.push("ledger:altered");
		fs.mkdirSync(quarantine, { recursive: true, mode: 0o700 });
		fs.writeFileSync(path.join(quarantine, "ledger.jsonl"), ledger, { mode: 0o600 });
		fs.writeFileSync(paths.ledger, snap.ledger, { mode: 0o600 });
	} else if (ledger.length > len) {
		problems.push("ledger:appended");
		fs.mkdirSync(quarantine, { recursive: true, mode: 0o700 });
		fs.writeFileSync(path.join(quarantine, "ledger.jsonl"), ledger, { mode: 0o600 });
		fs.truncateSync(paths.ledger, len);
	}
	return { problems, notes, quarantine, kept };
}

export interface GuardOptions<T> {
	clock?: Clock;
	/** Delivers the tamper alert and protected-branch notices. */
	notify?: (msg: OutboundMessage) => Promise<void>;
	usageOf?: (result: T) => Usage;
	/** The session's worktree: the branch it has checked out may be moved by the session (its own commits). */
	workdir?: string;
	/** Poll for a pause and abort the signal passed to fn (sessions; not checks). Default true. */
	abortOnPause?: boolean;
	/**
	 * Shared by all guarded calls of one cycle: the protected-branch alert is sent once per cycle (every move still
	 * gets a ledger note). Without it every call that sees a move alerts.
	 */
	alertOnce?: { protectedBranch: boolean };
}

/**
 * Runs fn (a session, check or marker measure), then verifies that owner state is unchanged. On a difference it
 * quarantines the changed files, restores state and factory-owned refs (compare-and-swap), pauses the factory with
 * pausedBy "tamper", files a tamper decision, alerts and throws TamperError. fn receives a signal that aborts when
 * the owner pauses while it runs; callers recheck the pause after it returns.
 */
export async function withGuard<T>(
	paths: FactoryPaths,
	config: FactoryConfig,
	label: string,
	fn: (signal: AbortSignal) => Promise<T>,
	opts: GuardOptions<T> = {},
): Promise<T> {
	const clock = opts.clock ?? systemClock;
	const allow = new Set<string>();
	if (opts.workdir) {
		const own = await currentBranchRef(opts.workdir);
		const owned = [
			`refs/heads/${config.integrationBranch}`,
			...config.protectedBranches.map((b) => `refs/heads/${b}`),
		];
		if (own && !owned.includes(own)) allow.add(own);
	}
	const snap = await takeSnapshot(paths, config, allow);
	const started = Date.now();
	const controller = new AbortController();
	let poll: NodeJS.Timeout | undefined;
	if (opts.abortOnPause !== false) {
		poll = setInterval(() => {
			try {
				if (pauseRequested(paths)) controller.abort();
			} catch {
				controller.abort(); // an unreadable control file: stop, the comparison below reports it
			}
		}, guardSettings.pollMs);
		poll.unref();
	}
	let value: T | undefined;
	let thrown: unknown;
	let failed = false;
	try {
		value = await fn(controller.signal);
	} catch (err) {
		failed = true;
		thrown = err;
	} finally {
		if (poll) clearInterval(poll);
	}

	const home = factoryHome(paths);
	const found = await compareAndRestore(paths, config, snap, allow, home);
	const notify = async (msg: OutboundMessage) => {
		try {
			await opts.notify?.(msg);
		} catch {
			// delivery is best effort; the decision and ledger remain the record
		}
	};
	if (found.notes.length > 0) {
		try {
			appendLedger(paths, {
				type: "command",
				at: clock.now().toISOString(),
				origin: "guard",
				command: "protected-branch-moved",
				reply: `${label}: ${found.notes.join("; ")}`,
			});
		} catch {
			// the alert below is the fallback record
		}
	}
	if (found.problems.length === 0) {
		if (found.notes.length > 0 && !opts.alertOnce?.protectedBranch) {
			if (opts.alertOnce) opts.alertOnce.protectedBranch = true;
			await notify({
				kind: "alert",
				title: "Protected branch moved during a session",
				body: `${found.notes.map((n) => `- ${n}`).join("\n")}\n\nThe factory does not rewrite protected branches and keeps running.`,
			});
		}
		if (failed) throw thrown;
		return value as T;
	}

	const usage = value !== undefined && opts.usageOf ? opts.usageOf(value) : {};
	const err = new TamperError(
		label,
		found.problems,
		found.notes,
		found.quarantine,
		usage,
		Date.now() - started,
		found.kept,
	);
	saveControl(paths, { paused: true, pausedBy: "tamper" });
	try {
		fileDecision(
			paths,
			{
				class: "tamper",
				question: `Watched state changed during ${label}. Resume the factory or keep it paused?`,
				context:
					`${err.problems.slice(0, MAX_PROBLEMS_LISTED).join("\n")}\n${err.notes.join("\n")}\nQuarantined copies: ${err.quarantine}`.trim(),
				options: [
					{ id: "resume", label: "Resume" },
					{ id: "keep-paused", label: "Keep paused" },
				],
				recommendation: "keep-paused",
				parks: [],
			},
			clock,
		);
	} catch (decisionError) {
		err.notes.push(`tamper decision not filed: ${(decisionError as Error).message}`);
	}
	await notify(tamperAlert(err));
	throw err;
}
