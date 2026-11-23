import * as crypto from "node:crypto";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { parse as parseYaml, stringify as stringifyYaml } from "yaml";
import type { ExecutorSettings } from "./executor.ts";
import { riskyGitConfig, runGit } from "./git.ts";
import type {
	BeatSpec,
	BeatState,
	ChannelConfig,
	ChannelKind,
	Clock,
	Control,
	Decision,
	DecisionAnswer,
	FactoryConfig,
	LedgerRow,
	Marker,
	MessageKind,
	Policy,
} from "./types.ts";

export interface FactoryPaths {
	repo: string;
	stateDir: string;
	spec: string;
	markers: string;
	graph: string;
	config: string;
	beatsDir: string;
	decisionsDir: string;
	policies: string;
	control: string;
	ledger: string;
	libraryDir: string;
	reportsDir: string;
	worktreesDir: string;
	lock: string;
	/** Risky repo-config entries the owner accepted; see trustGitConfig. */
	gitConfigBaseline: string;
}

export const DEFAULT_STATE_DIR = ".draht/factory";

const ID_PATTERN = /^[a-z0-9][a-z0-9-]*$/;
const CHANNEL_KINDS: readonly string[] = ["file", "command", "telegram", "slack-webhook"];
const MESSAGE_KINDS: readonly string[] = ["report", "decision", "alert"];
const RESERVED_CHANNEL_IDS: readonly string[] = ["cli", "mcp"];
const AUTONOMY_LEVELS: readonly string[] = ["ask", "propose", "act", "silent"];
const EPOCH = "1970-01-01T00:00:00.000Z";

type Json = Record<string, unknown>;

function fail(file: string, problem: string): never {
	throw new Error(`${path.basename(file)}: ${problem}`);
}

function isObject(v: unknown): v is Json {
	return typeof v === "object" && v !== null && !Array.isArray(v);
}

function isNonEmptyString(v: unknown): v is string {
	return typeof v === "string" && v.trim().length > 0;
}

const DIR_MODE = 0o700;
const FILE_MODE = 0o600;

function ensureDir(dir: string): void {
	fs.mkdirSync(dir, { recursive: true, mode: DIR_MODE });
}

const sha256 = (data: string | Buffer): string => crypto.createHash("sha256").update(data).digest("hex");

function writeAtomic(file: string, content: string): void {
	ensureDir(path.dirname(file));
	const tmp = `${file}.tmp-${process.pid}`;
	fs.writeFileSync(tmp, content, { mode: FILE_MODE });
	fs.renameSync(tmp, file);
}

/** Strips control characters and newlines so a proposed title cannot inject lines into prompts or decisions. */
export function sanitizeTitle(title: string): string {
	return title
		.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, " ")
		.replace(/ {2,}/g, " ")
		.trim();
}

function writeJson(file: string, value: unknown): void {
	writeAtomic(file, `${JSON.stringify(value, null, 2)}\n`);
}

function readJson(file: string): unknown {
	try {
		return JSON.parse(fs.readFileSync(file, "utf8"));
	} catch (err) {
		return fail(file, `cannot read JSON: ${(err as Error).message}`);
	}
}

function readYaml(file: string): unknown {
	try {
		return parseYaml(fs.readFileSync(file, "utf8"));
	} catch (err) {
		return fail(file, `cannot parse YAML: ${(err as Error).message}`);
	}
}

function realRepo(absRepo: string): string {
	try {
		return fs.realpathSync(absRepo);
	} catch {
		return absRepo; // repo does not exist yet; hash the given path
	}
}

function factoryKey(absRepo: string, stateDir: string): string {
	return sha256(`${realRepo(absRepo)}\0${stateDir}`).slice(0, 16);
}

/**
 * Per-factory directory outside the repository: worktrees, command queue, quarantine, per-session agent dirs and
 * channel offsets. The state dir is part of the key so two factories in one repository do not collide.
 */
export function factoryHomeDir(repo: string, stateDir: string): string {
	const base = process.env.XDG_STATE_HOME || path.join(os.homedir(), ".local", "state");
	return path.join(base, "draht-factory", factoryKey(path.resolve(repo), stateDir));
}

/** A configured worktreesDir is a parent: the factory always works in `<configured>/draht-factory-<key>/`. */
export function resolvePaths(repo: string, stateDir: string = DEFAULT_STATE_DIR, worktreesDir?: string): FactoryPaths {
	const absRepo = path.resolve(repo);
	const root = path.resolve(absRepo, stateDir);
	return {
		repo: absRepo,
		stateDir,
		spec: path.join(root, "spec.md"),
		markers: path.join(root, "markers.yaml"),
		graph: path.join(root, "graph.yaml"),
		config: path.join(root, "config.yaml"),
		beatsDir: path.join(root, "beats"),
		decisionsDir: path.join(root, "decisions"),
		policies: path.join(root, "policies.yaml"),
		control: path.join(root, "control.json"),
		ledger: path.join(root, "ledger.jsonl"),
		libraryDir: path.join(root, "library"),
		reportsDir: path.join(root, "reports"),
		worktreesDir: worktreesDir
			? path.join(worktreesDir, `draht-factory-${factoryKey(absRepo, stateDir)}`)
			: path.join(factoryHomeDir(absRepo, stateDir), "worktrees"),
		lock: path.join(root, "cycle.lock"),
		gitConfigBaseline: path.join(root, "git-config-baseline.json"),
	};
}

export function defaultConfig(): FactoryConfig {
	return {
		integrationBranch: "factory/integration",
		protectedBranches: ["main", "master"],
		cycleSchedule: "0 */6 * * *",
		reportSchedule: "0 8 * * *",
		improveSchedule: "0 3 * * 0",
		timezone: "UTC",
		maxBeatsPerCycle: 1,
		maxAttemptsPerBeat: 3,
		spendCapUsdPerDay: 5,
		maxSessionsPerDay: 20,
		heldOutEvery: 5,
		alwaysLoadedBudgetBytes: 4096,
		executor: { command: ["draht"], timeoutMs: 1800000 },
		channels: [
			{ id: "outbox", type: "file", path: "outbox", receives: ["report", "decision", "alert"], mayAnswer: false },
		],
	};
}

const MARKERS_TEMPLATE = `# Markers the factory measures every cycle. Owner-edited; sessions cannot change this file.
# markers:
#   - id: test-pass-rate
#     kind: engineering
#     measure: npm test --silent >/dev/null 2>&1 && echo 1 || echo 0
#     direction: up
#     target: 1
#   - id: weekly-signups
#     kind: business
#     measure: psql "$READONLY_URL" -tAc "select count(*) from signups where created_at > now() - interval '7 days'"
#     direction: up
#     unit: signups
#     lagDays: 7
#     noiseBand: 5
#     guards: [test-pass-rate]
markers: []
`;

const GRAPH_TEMPLATE = `# Beats: small units of work, each with a deterministic check that fails before and passes after.
# beats:
#   - id: add-health-endpoint
#     title: Add a /health endpoint
#     task: Add GET /health returning 200 {"ok":true}.
#     check: node test/health.check.js
#     checkFiles: [test/health.check.js]
#     deps: []
#     hypothesis: { marker: test-pass-rate, direction: up }
beats: []
`;

export async function initFactory(repo: string, opts: { spec: string; stateDir?: string }): Promise<FactoryPaths> {
	const paths = resolvePaths(repo, opts.stateDir);
	const top = await runGit(paths.repo, ["rev-parse", "--show-toplevel"], 30000);
	if (top.exitCode !== 0) throw new Error(`${paths.repo} is not a git work tree`);
	if (fs.existsSync(paths.config)) throw new Error(`factory already initialised: ${paths.config} exists`);

	ensureDir(path.resolve(paths.repo, paths.stateDir));
	for (const dir of [paths.beatsDir, paths.decisionsDir, paths.libraryDir, paths.reportsDir]) ensureDir(dir);
	writeAtomic(paths.spec, opts.spec);
	writeAtomic(paths.markers, MARKERS_TEMPLATE);
	writeAtomic(paths.graph, GRAPH_TEMPLATE);
	writeAtomic(paths.policies, "{}\n");
	writeJson(paths.control, { paused: false });
	writeAtomic(paths.config, stringifyYaml(defaultConfig()));
	await trustGitConfig(paths);

	const common = await runGit(paths.repo, ["rev-parse", "--git-common-dir"], 30000);
	if (common.exitCode !== 0) throw new Error(`git rev-parse --git-common-dir failed: ${common.stderr.trim()}`);
	const rel = path.relative(paths.repo, path.resolve(paths.repo, paths.stateDir));
	if (rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel)) {
		const exclude = path.join(path.resolve(paths.repo, common.stdout.trim()), "info", "exclude");
		const line = `/${rel.split(path.sep).join("/")}/`;
		const existing = fs.existsSync(exclude) ? fs.readFileSync(exclude, "utf8") : "";
		if (!existing.split("\n").some((l) => l.trim() === line)) {
			fs.mkdirSync(path.dirname(exclude), { recursive: true });
			fs.appendFileSync(exclude, `${existing === "" || existing.endsWith("\n") ? "" : "\n"}${line}\n`);
		}
	}
	return paths;
}

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

function posInt(file: string, key: string, v: unknown): number {
	if (typeof v !== "number" || !Number.isInteger(v) || v <= 0) fail(file, `${key} must be a positive integer`);
	return v as number;
}

function strArray(file: string, key: string, v: unknown, nonEmpty: boolean): string[] {
	if (!Array.isArray(v) || !v.every(isNonEmptyString) || (nonEmpty && v.length === 0)) {
		fail(file, `${key} must be ${nonEmpty ? "a non-empty " : "an "}array of non-empty strings`);
	}
	return v as string[];
}

function realish(p: string): string {
	try {
		return fs.realpathSync(p);
	} catch {
		return path.resolve(p);
	}
}

function validateChannel(file: string, raw: unknown, index: number, stateRoot: string): ChannelConfig {
	const key = `channels[${index}]`;
	if (!isObject(raw)) return fail(file, `${key} must be a mapping`);
	if (!isNonEmptyString(raw.id)) fail(file, `${key}.id must be a non-empty string`);
	const id = raw.id as string;
	if (RESERVED_CHANNEL_IDS.includes(id)) fail(file, `${key}.id "${id}" is reserved`);
	if (typeof raw.type !== "string" || !CHANNEL_KINDS.includes(raw.type)) {
		fail(file, `${key}.type must be one of ${CHANNEL_KINDS.join(", ")}`);
	}
	const type = raw.type as ChannelKind;
	if (!Array.isArray(raw.receives) || !raw.receives.every((r) => typeof r === "string" && MESSAGE_KINDS.includes(r))) {
		fail(file, `${key}.receives must be an array of ${MESSAGE_KINDS.join("|")}`);
	}
	if (typeof raw.mayAnswer !== "boolean") fail(file, `${key}.mayAnswer must be a boolean`);
	const channel: ChannelConfig = {
		id,
		type,
		receives: raw.receives as MessageKind[],
		mayAnswer: raw.mayAnswer as boolean,
	};
	if (type === "file") {
		if (!isNonEmptyString(raw.path)) fail(file, `${key}.path is required for file channels`);
		channel.path = path.resolve(stateRoot, raw.path as string);
	}
	if (type === "command") channel.argv = strArray(file, `${key}.argv`, raw.argv, true);
	if (type === "telegram" || type === "slack-webhook") {
		if (!isNonEmptyString(raw.secretEnv)) fail(file, `${key}.secretEnv is required for ${type} channels`);
		channel.secretEnv = raw.secretEnv as string;
	}
	if (type === "telegram") {
		if (raw.chatId === undefined || raw.chatId === null || String(raw.chatId).trim() === "") {
			fail(file, `${key}.chatId is required for telegram channels`);
		}
		channel.chatId = String(raw.chatId);
		const group = channel.chatId.startsWith("-");
		if (raw.allowedUserIds === undefined) {
			if (group) fail(file, `${key}.allowedUserIds is required when chatId is a group (negative id)`);
		} else {
			if (!Array.isArray(raw.allowedUserIds) || !raw.allowedUserIds.every(isNonEmptyString)) {
				fail(file, `${key}.allowedUserIds must be an array of non-empty strings (quote numeric ids)`);
			}
			channel.allowedUserIds = raw.allowedUserIds as string[];
			if (group && channel.allowedUserIds.length === 0)
				fail(file, `${key}.allowedUserIds must not be empty for a group chat`);
		}
	}
	return channel;
}

export function loadConfig(paths: FactoryPaths): FactoryConfig {
	const file = paths.config;
	const defaults = defaultConfig();
	const parsed = readYaml(file);
	if (parsed !== null && parsed !== undefined && !isObject(parsed)) fail(file, "top level must be a mapping");
	const raw: Json = (parsed as Json | null | undefined) ?? {};
	const pick = (key: keyof FactoryConfig): unknown => (raw[key] === undefined ? defaults[key] : raw[key]);
	const str = (
		key: "integrationBranch" | "cycleSchedule" | "reportSchedule" | "improveSchedule" | "timezone",
	): string => {
		const v = pick(key);
		if (!isNonEmptyString(v)) fail(file, `${key} must be a non-empty string`);
		return v as string;
	};

	const integrationBranch = str("integrationBranch");
	const protectedBranches = strArray(file, "protectedBranches", pick("protectedBranches"), false);
	if (protectedBranches.includes(integrationBranch)) {
		fail(file, `integrationBranch "${integrationBranch}" must not be in protectedBranches`);
	}
	const spend = pick("spendCapUsdPerDay");
	if (typeof spend !== "number" || !Number.isFinite(spend) || spend < 0) {
		fail(file, "spendCapUsdPerDay must be a number >= 0");
	}

	let rawExecutor: Json = {};
	if (raw.executor !== undefined) {
		if (!isObject(raw.executor)) fail(file, "executor must be a mapping");
		rawExecutor = raw.executor as Json;
	}
	const executor: ExecutorSettings = {
		command: strArray(
			file,
			"executor.command",
			rawExecutor.command === undefined ? defaults.executor.command : rawExecutor.command,
			true,
		),
		timeoutMs: posInt(
			file,
			"executor.timeoutMs",
			rawExecutor.timeoutMs === undefined ? defaults.executor.timeoutMs : rawExecutor.timeoutMs,
		),
	};
	if (rawExecutor.envDeny !== undefined)
		executor.envDeny = strArray(file, "executor.envDeny", rawExecutor.envDeny, false);
	if (rawExecutor.assumedSessionCostUsd !== undefined) {
		const c = rawExecutor.assumedSessionCostUsd;
		if (typeof c !== "number" || !Number.isFinite(c) || c < 0)
			fail(file, "executor.assumedSessionCostUsd must be a number >= 0");
		executor.assumedSessionCostUsd = c;
	}
	if (rawExecutor.isolationPrefix !== undefined) {
		executor.isolationPrefix = strArray(file, "executor.isolationPrefix", rawExecutor.isolationPrefix, true);
	}
	if (rawExecutor.passEnv !== undefined) {
		const names = strArray(file, "executor.passEnv", rawExecutor.passEnv, false);
		const bad = names.find((n) => !/^[A-Za-z_][A-Za-z0-9_]*$/.test(n));
		if (bad !== undefined) fail(file, `executor.passEnv: "${bad}" is not an environment variable name`);
		executor.passEnv = names;
	}
	if (rawExecutor.requireIsolation !== undefined) {
		if (typeof rawExecutor.requireIsolation !== "boolean") fail(file, "executor.requireIsolation must be a boolean");
		executor.requireIsolation = rawExecutor.requireIsolation;
	}
	for (const k of ["provider", "model", "thinking"] as const) {
		const v = rawExecutor[k];
		if (v === undefined) continue;
		if (!isNonEmptyString(v)) fail(file, `executor.${k} must be a non-empty string`);
		executor[k] = v as string;
	}
	if (rawExecutor.harness !== undefined) {
		if (rawExecutor.harness !== "draht" && rawExecutor.harness !== "durable")
			fail(file, 'executor.harness must be "draht" or "durable"');
		executor.harness = rawExecutor.harness;
		// draht-durable names a model as provider/id; one without the other cannot be passed on.
		if (executor.harness === "durable" && (executor.provider === undefined) !== (executor.model === undefined))
			fail(file, "executor.provider and executor.model must be set together for the durable harness");
	}

	const rawChannels = pick("channels");
	if (!Array.isArray(rawChannels)) fail(file, "channels must be an array");
	const stateRoot = path.dirname(file);
	const channels = (rawChannels as unknown[]).map((c, i) => validateChannel(file, c, i, stateRoot));
	const seen = new Set<string>();
	for (const c of channels) {
		if (seen.has(c.id)) fail(file, `channels: duplicate id "${c.id}"`);
		seen.add(c.id);
	}

	let worktreesDir: string | undefined;
	if (raw.worktreesDir !== undefined) {
		if (!isNonEmptyString(raw.worktreesDir) || !path.isAbsolute(raw.worktreesDir)) {
			fail(file, "worktreesDir must be an absolute path");
		}
		worktreesDir = path.resolve(raw.worktreesDir as string);
		const within = (dir: string) => {
			const rel = path.relative(realish(dir), realish(worktreesDir as string));
			return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
		};
		if (within(paths.repo)) fail(file, "worktreesDir must be outside the repository");
		if (within(stateRoot)) fail(file, "worktreesDir must be outside the state directory");
	}

	return {
		integrationBranch,
		protectedBranches,
		cycleSchedule: str("cycleSchedule"),
		reportSchedule: str("reportSchedule"),
		improveSchedule: str("improveSchedule"),
		...(worktreesDir ? { worktreesDir } : {}),
		timezone: str("timezone"),
		maxBeatsPerCycle: posInt(file, "maxBeatsPerCycle", pick("maxBeatsPerCycle")),
		maxAttemptsPerBeat: posInt(file, "maxAttemptsPerBeat", pick("maxAttemptsPerBeat")),
		spendCapUsdPerDay: spend as number,
		maxSessionsPerDay: posInt(file, "maxSessionsPerDay", pick("maxSessionsPerDay")),
		heldOutEvery: posInt(file, "heldOutEvery", pick("heldOutEvery")),
		alwaysLoadedBudgetBytes: posInt(file, "alwaysLoadedBudgetBytes", pick("alwaysLoadedBudgetBytes")),
		executor,
		channels,
	};
}

// ---------------------------------------------------------------------------
// Markers and graph
// ---------------------------------------------------------------------------

function optFinite(file: string, key: string, v: unknown): number | undefined {
	if (v === undefined) return undefined;
	if (typeof v !== "number" || !Number.isFinite(v)) fail(file, `${key} must be a finite number`);
	return v as number;
}

function readList(file: string, topKey: string): unknown[] {
	if (!fs.existsSync(file)) return [];
	const parsed = readYaml(file);
	if (parsed === null || parsed === undefined) return [];
	if (!isObject(parsed)) return fail(file, "top level must be a mapping");
	const list = parsed[topKey];
	if (list === undefined || list === null) return [];
	if (!Array.isArray(list)) return fail(file, `${topKey} must be an array`);
	return list;
}

export function loadMarkers(paths: FactoryPaths): Marker[] {
	const file = paths.markers;
	const markers: Marker[] = [];
	for (const [i, raw] of readList(file, "markers").entries()) {
		const key = `markers[${i}]`;
		if (!isObject(raw)) fail(file, `${key} must be a mapping`);
		const r = raw as Json;
		if (typeof r.id !== "string" || !ID_PATTERN.test(r.id)) fail(file, `${key}.id must match ${ID_PATTERN}`);
		const id = r.id as string;
		if (markers.some((m) => m.id === id)) fail(file, `duplicate marker id "${id}"`);
		if (r.kind !== "engineering" && r.kind !== "business") fail(file, `${key}.kind must be engineering or business`);
		if (r.direction !== "up" && r.direction !== "down") fail(file, `${key}.direction must be up or down`);
		if (!isNonEmptyString(r.measure)) fail(file, `${key}.measure must be a non-empty string`);
		const marker: Marker = {
			id,
			kind: r.kind as Marker["kind"],
			measure: r.measure as string,
			direction: r.direction as Marker["direction"],
		};
		const target = optFinite(file, `${key}.target`, r.target);
		if (target !== undefined) marker.target = target;
		const lagDays = optFinite(file, `${key}.lagDays`, r.lagDays);
		if (lagDays !== undefined) marker.lagDays = lagDays;
		const noiseBand = optFinite(file, `${key}.noiseBand`, r.noiseBand);
		if (noiseBand !== undefined) marker.noiseBand = noiseBand;
		const timeoutMs = optFinite(file, `${key}.timeoutMs`, r.timeoutMs);
		if (timeoutMs !== undefined) marker.timeoutMs = timeoutMs;
		if (r.unit !== undefined) {
			if (!isNonEmptyString(r.unit)) fail(file, `${key}.unit must be a non-empty string`);
			marker.unit = r.unit as string;
		}
		if (r.guards !== undefined) marker.guards = strArray(file, `${key}.guards`, r.guards, false);
		markers.push(marker);
	}
	for (const m of markers) {
		for (const g of m.guards ?? []) {
			if (g === m.id) fail(file, `marker "${m.id}" guards itself`);
			if (!markers.some((o) => o.id === g)) fail(file, `marker "${m.id}" guards unknown marker "${g}"`);
		}
	}
	return markers;
}

function validateBeatShape(file: string, raw: unknown, key: string): BeatSpec {
	if (!isObject(raw)) return fail(file, `${key} must be a mapping`);
	if (typeof raw.id !== "string" || !ID_PATTERN.test(raw.id)) fail(file, `${key}.id must match ${ID_PATTERN}`);
	const id = raw.id as string;
	for (const f of ["title", "task", "check"] as const) {
		if (!isNonEmptyString(raw[f])) fail(file, `${key}.${f} must be a non-empty string`);
	}
	const checkFiles = strArray(file, `${key}.checkFiles`, raw.checkFiles, false);
	for (const f of checkFiles) {
		if (path.isAbsolute(f) || path.win32.isAbsolute(f) || f.split(/[\\/]/).includes("..")) {
			fail(file, `${key}.checkFiles entry "${f}" must be a relative path without ".."`);
		}
	}
	const deps = raw.deps === undefined ? [] : strArray(file, `${key}.deps`, raw.deps, false);
	const beat: BeatSpec = {
		id,
		title: raw.title as string,
		task: raw.task as string,
		check: raw.check as string,
		checkFiles,
		deps,
	};
	if (raw.hypothesis !== undefined) {
		const h = raw.hypothesis;
		if (!isObject(h) || !isNonEmptyString(h.marker) || (h.direction !== "up" && h.direction !== "down")) {
			fail(file, `${key}.hypothesis needs marker and direction (up|down)`);
		}
		const hyp = h as Json;
		beat.hypothesis = { marker: hyp.marker as string, direction: hyp.direction as "up" | "down" };
		const size = optFinite(file, `${key}.hypothesis.size`, hyp.size);
		if (size !== undefined) beat.hypothesis.size = size;
	}
	if (raw.proposed !== undefined) {
		if (typeof raw.proposed !== "boolean") fail(file, `${key}.proposed must be a boolean`);
		if (raw.proposed) beat.proposed = true;
	}
	return beat;
}

function validateGraphRelations(file: string, beats: BeatSpec[], markerIds: Set<string> | null): void {
	const ids = new Set<string>();
	for (const b of beats) {
		if (ids.has(b.id)) fail(file, `duplicate beat id "${b.id}"`);
		ids.add(b.id);
	}
	for (const b of beats) {
		for (const d of b.deps) {
			if (d === b.id) fail(file, `beat "${b.id}" depends on itself`);
			if (!ids.has(d)) fail(file, `beat "${b.id}" depends on unknown beat "${d}"`);
		}
		if (b.hypothesis && markerIds && !markerIds.has(b.hypothesis.marker)) {
			fail(file, `beat "${b.id}" hypothesis.marker "${b.hypothesis.marker}" is not in markers.yaml`);
		}
	}
	const fileOwner = new Map<string, string>();
	for (const b of beats) {
		for (const f of new Set(b.checkFiles.map((c) => path.posix.normalize(c)))) {
			const other = fileOwner.get(f);
			if (other !== undefined) fail(file, `beats "${other}" and "${b.id}" both list check file "${f}"`);
			fileOwner.set(f, b.id);
		}
	}
	const byId = new Map(beats.map((b) => [b.id, b]));
	const state = new Map<string, 1 | 2>();
	const stack: string[] = [];
	const visit = (id: string): void => {
		const s = state.get(id);
		if (s === 2) return;
		if (s === 1) {
			const cycle = [...stack.slice(stack.indexOf(id)), id];
			fail(file, `dependency cycle: ${cycle.join(" -> ")}`);
		}
		state.set(id, 1);
		stack.push(id);
		for (const d of byId.get(id)?.deps ?? []) visit(d);
		stack.pop();
		state.set(id, 2);
	};
	for (const b of beats) visit(b.id);
}

function knownMarkerIds(paths: FactoryPaths): Set<string> | null {
	return fs.existsSync(paths.markers) ? new Set(loadMarkers(paths).map((m) => m.id)) : null;
}

export function loadGraph(paths: FactoryPaths): BeatSpec[] {
	const file = paths.graph;
	const beats = readList(file, "beats").map((raw, i) => validateBeatShape(file, raw, `beats[${i}]`));
	validateGraphRelations(file, beats, knownMarkerIds(paths));
	return beats;
}

function writeGraph(paths: FactoryPaths, beats: BeatSpec[]): void {
	writeAtomic(paths.graph, stringifyYaml({ beats }));
}

export function addProposedBeats(paths: FactoryPaths, beats: BeatSpec[]): string[] {
	const existing = loadGraph(paths);
	const added = beats.map((b, i) => {
		const shaped = validateBeatShape(paths.graph, { ...b, title: sanitizeTitle(b.title) }, `new beats[${i}]`);
		shaped.proposed = true;
		return shaped;
	});
	validateGraphRelations(paths.graph, [...existing, ...added], knownMarkerIds(paths));
	writeGraph(paths, [...existing, ...added]);
	return added.map((b) => b.id);
}

export function approveBeats(paths: FactoryPaths, ids: string[]): void {
	const beats = loadGraph(paths);
	for (const id of ids) {
		if (!beats.some((b) => b.id === id)) fail(paths.graph, `unknown beat "${id}"`);
	}
	for (const b of beats) {
		if (ids.includes(b.id)) delete b.proposed;
	}
	writeGraph(paths, beats);
}

// ---------------------------------------------------------------------------
// Beat state
// ---------------------------------------------------------------------------

export function loadBeatStates(paths: FactoryPaths): Map<string, BeatState> {
	const states = new Map<string, BeatState>();
	for (const spec of loadGraph(paths)) {
		const file = path.join(paths.beatsDir, `${spec.id}.json`);
		if (fs.existsSync(file)) {
			const stored = readJson(file);
			if (!isObject(stored) || stored.id !== spec.id || typeof stored.status !== "string") {
				fail(file, "not a valid beat state");
			}
			states.set(spec.id, stored as unknown as BeatState);
		} else {
			states.set(spec.id, {
				id: spec.id,
				status: spec.proposed ? "proposed" : "pending",
				attempts: 0,
				updatedAt: EPOCH,
			});
		}
	}
	return states;
}

export function saveBeatState(paths: FactoryPaths, state: BeatState): void {
	if (!ID_PATTERN.test(state.id)) throw new Error(`invalid beat id "${state.id}"`);
	writeJson(path.join(paths.beatsDir, `${state.id}.json`), state);
}

// ---------------------------------------------------------------------------
// Ledger
// ---------------------------------------------------------------------------

export function appendLedger(paths: FactoryPaths, row: LedgerRow): void {
	ensureDir(path.dirname(paths.ledger));
	const line = `${JSON.stringify(row)}\n`;
	fs.appendFileSync(paths.ledger, line, { mode: FILE_MODE });
}

export function readLedger(paths: FactoryPaths): LedgerRow[] {
	if (!fs.existsSync(paths.ledger)) return [];
	const lines = fs.readFileSync(paths.ledger, "utf8").split("\n");
	while (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();
	const rows: LedgerRow[] = [];
	for (const [i, line] of lines.entries()) {
		try {
			rows.push(JSON.parse(line) as LedgerRow);
		} catch {
			// A crash mid-append can only truncate the last line.
			if (i === lines.length - 1) continue;
			fail(paths.ledger, `malformed JSON on line ${i + 1}`);
		}
	}
	return rows;
}

// ---------------------------------------------------------------------------
// Decisions
// ---------------------------------------------------------------------------

function decisionNumber(id: string): number | null {
	const m = /^d(\d+)$/.exec(id);
	return m ? Number(m[1]) : null;
}

export function loadDecisions(paths: FactoryPaths): Decision[] {
	if (!fs.existsSync(paths.decisionsDir)) return [];
	const out: Array<{ n: number; decision: Decision }> = [];
	for (const name of fs.readdirSync(paths.decisionsDir)) {
		const m = /^(d\d+)\.json$/.exec(name);
		if (!m) continue;
		const file = path.join(paths.decisionsDir, name);
		const raw = readJson(file);
		if (!isObject(raw) || raw.id !== m[1]) fail(file, "not a valid decision");
		out.push({ n: decisionNumber(m[1]) as number, decision: raw as unknown as Decision });
	}
	return out.sort((a, b) => a.n - b.n).map((o) => o.decision);
}

export function saveDecision(paths: FactoryPaths, decision: Decision): void {
	if (decisionNumber(decision.id) === null) throw new Error(`invalid decision id "${decision.id}"`);
	writeJson(path.join(paths.decisionsDir, `${decision.id}.json`), decision);
}

export function createDecision(paths: FactoryPaths, draft: Omit<Decision, "id" | "createdAt">, clock: Clock): Decision {
	if (!Array.isArray(draft.options) || draft.options.length === 0) {
		throw new Error("decision needs at least one option");
	}
	const optionIds = draft.options.map((o) => o.id);
	if (new Set(optionIds).size !== optionIds.length) throw new Error("decision option ids must be unique");
	for (const [name, v] of [
		["recommendation", draft.recommendation],
		["factoryChoice", draft.factoryChoice],
	] as const) {
		if (v !== undefined && !optionIds.includes(v)) throw new Error(`decision ${name} "${v}" is not an option id`);
	}
	const max = loadDecisions(paths).reduce((acc, d) => Math.max(acc, decisionNumber(d.id) ?? 0), 0);
	const at = clock.now().toISOString();
	const decision: Decision = { ...draft, id: `d${max + 1}`, createdAt: at };
	saveDecision(paths, decision);
	appendLedger(paths, { type: "decision", at, decision: decision.id, event: "created" });
	return decision;
}

function requireDecision(paths: FactoryPaths, id: string): Decision {
	const decision = loadDecisions(paths).find((d) => d.id === id);
	if (!decision) throw new Error(`unknown decision "${id}"`);
	return decision;
}

export function answerDecision(paths: FactoryPaths, id: string, answer: DecisionAnswer): Decision {
	const decision = requireDecision(paths, id);
	if (decision.answer) throw new Error(`decision ${id} is already answered`);
	if (!decision.options.some((o) => o.id === answer.option)) {
		throw new Error(`option "${answer.option}" is not an option of decision ${id}`);
	}
	decision.answer = answer;
	saveDecision(paths, decision);
	appendLedger(paths, {
		type: "decision",
		at: answer.at,
		decision: id,
		event: answer.byPolicy ? "defaulted" : "answered",
		option: answer.option,
		channel: answer.channel,
	});
	return decision;
}

export function reverseDecision(paths: FactoryPaths, id: string, clock: Clock): Decision {
	const decision = requireDecision(paths, id);
	if (!decision.answer) throw new Error(`decision ${id} is not answered`);
	if (decision.reversedAt) throw new Error(`decision ${id} is already reversed`);
	decision.reversedAt = clock.now().toISOString();
	saveDecision(paths, decision);
	appendLedger(paths, { type: "decision", at: decision.reversedAt, decision: id, event: "reversed" });
	return decision;
}

// ---------------------------------------------------------------------------
// Policies, control, lock
// ---------------------------------------------------------------------------

export function loadPolicies(paths: FactoryPaths): Record<string, Policy> {
	if (!fs.existsSync(paths.policies)) return {};
	const raw = readYaml(paths.policies);
	if (raw === null || raw === undefined) return {};
	if (!isObject(raw)) return fail(paths.policies, "top level must be a mapping");
	for (const [cls, p] of Object.entries(raw)) {
		if (!isObject(p)) fail(paths.policies, `${cls} must be a mapping`);
		const level = (p as Json).level;
		if (typeof level !== "string" || !AUTONOMY_LEVELS.includes(level)) {
			fail(paths.policies, `${cls}.level must be one of ${AUTONOMY_LEVELS.join(", ")}`);
		}
	}
	return raw as unknown as Record<string, Policy>;
}

export function savePolicies(paths: FactoryPaths, policies: Record<string, Policy>): void {
	writeAtomic(paths.policies, stringifyYaml(policies));
}

export function loadControl(paths: FactoryPaths): Control {
	if (!fs.existsSync(paths.control)) return { paused: false };
	const raw = readJson(paths.control);
	if (!isObject(raw) || typeof raw.paused !== "boolean") return fail(paths.control, "paused must be a boolean");
	return raw as unknown as Control;
}

export function saveControl(paths: FactoryPaths, control: Control): void {
	writeJson(paths.control, control);
}

function pidAlive(pid: number): boolean {
	try {
		process.kill(pid, 0);
		return true;
	} catch (err) {
		return (err as NodeJS.ErrnoException).code !== "ESRCH";
	}
}

/** Process start time (clock ticks since boot, /proc/<pid>/stat field 22), or null when unreadable. */
export function processStart(pid: number): string | null {
	try {
		const stat = fs.readFileSync(`/proc/${pid}/stat`, "utf8");
		// The command name (field 2) may contain spaces and parentheses; fields resume after the last ")".
		const rest = stat.slice(stat.lastIndexOf(")") + 2).split(" ");
		return rest[19] ?? null;
	} catch {
		return null;
	}
}

interface LockOwner {
	pid: number;
	start: string | null;
}

/** An unreadable lock this young may still be mid-write by an older version; it is not taken over yet. */
const UNREADABLE_LOCK_GRACE_MS = 5000;

function readLock(file: string): LockOwner | null {
	let text: string;
	try {
		text = fs.readFileSync(file, "utf8").trim();
	} catch {
		return null;
	}
	if (/^\d+$/.test(text)) return { pid: Number.parseInt(text, 10), start: null };
	try {
		const raw: unknown = JSON.parse(text);
		if (isObject(raw) && typeof raw.pid === "number" && Number.isInteger(raw.pid) && raw.pid > 0) {
			return { pid: raw.pid, start: typeof raw.start === "string" ? raw.start : null };
		}
	} catch {
		// unreadable lock content counts as no owner
	}
	return null;
}

function sameOwner(a: LockOwner | null, b: LockOwner): boolean {
	return a !== null && a.pid === b.pid && a.start === b.start;
}

function lockIsStale(owner: LockOwner): boolean {
	if (!pidAlive(owner.pid)) return true;
	// PID reuse (after a reboot): same pid, different process.
	if (owner.start === null) return false;
	const live = processStart(owner.pid);
	return live !== null && live !== owner.start;
}

/**
 * The lock appears atomically with its full content: the body is written to a temp file and hard-linked to the lock
 * path (link fails if the path exists). A reader therefore never sees an empty lock from a current process.
 */
function linkLock(lock: string, body: string): boolean {
	const tmp = `${lock}.tmp-${process.pid}-${crypto.randomBytes(4).toString("hex")}`;
	fs.writeFileSync(tmp, body, { mode: FILE_MODE });
	try {
		fs.linkSync(tmp, lock);
		return true;
	} catch (err) {
		if ((err as NodeJS.ErrnoException).code !== "EEXIST") throw err;
		return false;
	} finally {
		fs.rmSync(tmp, { force: true });
	}
}

export function acquireLock(paths: FactoryPaths): (() => void) | null {
	ensureDir(path.dirname(paths.lock));
	const mine: LockOwner = { pid: process.pid, start: processStart(process.pid) };
	const body = JSON.stringify(mine);
	const release = () => {
		try {
			if (sameOwner(readLock(paths.lock), mine)) fs.unlinkSync(paths.lock);
		} catch {
			// already gone
		}
	};
	if (linkLock(paths.lock, body)) return release;

	const owner = readLock(paths.lock);
	if (owner !== null && !lockIsStale(owner)) return null;
	if (owner === null) {
		try {
			if (Date.now() - fs.statSync(paths.lock).mtimeMs < UNREADABLE_LOCK_GRACE_MS) return null;
		} catch {
			// vanished: fall through to a fresh attempt
		}
	}
	// Take over: move the stale lock aside under a unique name, then check we moved what we judged stale. If another
	// process took over first, what we moved is its live lock; put it back and give up.
	const aside = `${paths.lock}.stale-${process.pid}-${crypto.randomBytes(4).toString("hex")}`;
	try {
		fs.renameSync(paths.lock, aside);
	} catch (err) {
		if ((err as NodeJS.ErrnoException).code === "ENOENT") return linkLock(paths.lock, body) ? release : null;
		throw err;
	}
	const moved = readLock(aside);
	const stillStale = owner === null ? moved === null : sameOwner(moved, owner);
	if (!stillStale) {
		try {
			fs.linkSync(aside, paths.lock);
		} catch {
			// somebody created a new lock meanwhile; theirs stands
		}
		fs.rmSync(aside, { force: true });
		return null;
	}
	fs.rmSync(aside, { force: true });
	return linkLock(paths.lock, body) ? release : null;
}

export const systemClock: Clock = { now: () => new Date() };

// ---------------------------------------------------------------------------
// Git config baseline
// ---------------------------------------------------------------------------

/** Records the repo's current risky config entries as accepted by the owner (init, `trust-git-config`). */
export async function trustGitConfig(paths: FactoryPaths): Promise<string[]> {
	const entries = await riskyGitConfig(paths.repo);
	writeJson(paths.gitConfigBaseline, { entries, hash: sha256(entries.join("\0")) });
	return entries;
}

/** Risky repo-config entries that were not present when the owner last trusted the config. */
export async function untrustedGitConfig(paths: FactoryPaths): Promise<string[]> {
	const current = await riskyGitConfig(paths.repo);
	let accepted: string[] = [];
	if (fs.existsSync(paths.gitConfigBaseline)) {
		const raw = readJson(paths.gitConfigBaseline);
		if (!isObject(raw) || !Array.isArray(raw.entries) || !raw.entries.every((e) => typeof e === "string")) {
			fail(paths.gitConfigBaseline, "entries must be an array of strings");
		}
		accepted = (raw as { entries: string[] }).entries;
	}
	return current.filter((e) => !accepted.includes(e));
}
