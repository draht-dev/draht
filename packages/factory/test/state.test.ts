import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import {
	acquireLock,
	addProposedBeats,
	answerDecision,
	appendLedger,
	approveBeats,
	createDecision,
	defaultConfig,
	type FactoryPaths,
	factoryHomeDir,
	initFactory,
	loadBeatStates,
	loadConfig,
	loadControl,
	loadDecisions,
	loadGraph,
	loadMarkers,
	loadPolicies,
	processStart,
	readLedger,
	resolvePaths,
	reverseDecision,
	saveBeatState,
	saveControl,
	trustGitConfig,
	untrustedGitConfig,
} from "../src/state.ts";
import type { BeatSpec } from "../src/types.ts";

// Default worktrees live under $XDG_STATE_HOME; keep tests out of the real home directory.
beforeAll(() => {
	process.env.XDG_STATE_HOME = fs.mkdtempSync(path.join(os.tmpdir(), "factory-xdg-"));
});

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "factory-"));

function gitRepo(): string {
	const dir = tmp();
	spawnSync("git", ["init", "-b", "main"], { cwd: dir });
	spawnSync("git", ["config", "user.email", "t@example.com"], { cwd: dir });
	spawnSync("git", ["config", "user.name", "t"], { cwd: dir });
	return dir;
}

async function initted(): Promise<FactoryPaths> {
	return initFactory(gitRepo(), { spec: "# spec\n" });
}

const clock = (iso = "2026-01-02T03:04:05.000Z") => ({ now: () => new Date(iso) });

const beat = (id: string, extra: Partial<BeatSpec> = {}): BeatSpec => ({
	id,
	title: `t ${id}`,
	task: "do it",
	check: "true",
	checkFiles: [],
	deps: [],
	...extra,
});

function expectThrow(fn: () => unknown, ...parts: string[]) {
	let message = "";
	try {
		fn();
	} catch (err) {
		message = (err as Error).message;
	}
	expect(message).not.toBe("");
	for (const p of parts) expect(message).toContain(p);
}

describe("init and paths", () => {
	it("creates the layout and excludes the state dir once", async () => {
		const repo = gitRepo();
		const paths = await initFactory(repo, { spec: "hello" });
		expect(paths.config).toBe(path.join(paths.repo, ".draht/factory/config.yaml"));
		expect(fs.readFileSync(paths.spec, "utf8")).toBe("hello");
		expect(loadControl(paths)).toEqual({ paused: false });
		expect(loadMarkers(paths)).toEqual([]);
		expect(loadGraph(paths)).toEqual([]);
		expect(loadPolicies(paths)).toEqual({});
		for (const d of [paths.beatsDir, paths.decisionsDir, paths.libraryDir, paths.reportsDir]) {
			expect(fs.statSync(d).isDirectory()).toBe(true);
			expect(fs.statSync(d).mode & 0o777).toBe(0o700);
		}
		expect(fs.statSync(path.dirname(paths.config)).mode & 0o777).toBe(0o700);
		expect(fs.statSync(paths.config).mode & 0o777).toBe(0o600);
		expect(fs.statSync(paths.control).mode & 0o777).toBe(0o600);
		const exclude = fs.readFileSync(path.join(repo, ".git/info/exclude"), "utf8");
		expect(exclude.split("\n").filter((l) => l === "/.draht/factory/")).toHaveLength(1);
		const status = spawnSync("git", ["status", "--porcelain"], { cwd: repo, encoding: "utf8" });
		expect(status.stdout).toBe("");
	});

	it("refuses a non-repo and a second init", async () => {
		await expect(initFactory(tmp(), { spec: "x" })).rejects.toThrow(/git work tree/);
		const repo = gitRepo();
		await initFactory(repo, { spec: "x" });
		await expect(initFactory(repo, { spec: "x" })).rejects.toThrow(/already initialised/);
		const exclude = fs.readFileSync(path.join(repo, ".git/info/exclude"), "utf8");
		expect(exclude.split("\n").filter((l) => l === "/.draht/factory/")).toHaveLength(1);
	});

	it("resolves absolute paths", () => {
		const p = resolvePaths("/a/b", "state");
		expect(p.ledger).toBe("/a/b/state/ledger.jsonl");
		expect(p.lock).toBe("/a/b/state/cycle.lock");
	});

	it("puts worktrees outside the repo under XDG_STATE_HOME, keyed by the repo real path", () => {
		const repo = tmp();
		const p = resolvePaths(repo);
		const xdg = process.env.XDG_STATE_HOME as string;
		expect(path.relative(xdg, p.worktreesDir)).toMatch(/^draht-factory\/[0-9a-f]{16}\/worktrees$/);
		expect(p.worktreesDir.startsWith(repo)).toBe(false);
		expect(resolvePaths(repo).worktreesDir).toBe(p.worktreesDir);
		expect(resolvePaths(tmp()).worktreesDir).not.toBe(p.worktreesDir);
		// A configured directory is a parent; the factory always works in its own keyed subdirectory.
		expect(resolvePaths(repo, ".draht/factory", "/custom/wt").worktreesDir).toMatch(
			/^\/custom\/wt\/draht-factory-[0-9a-f]{16}$/,
		);
		const link = path.join(tmp(), "link");
		fs.symlinkSync(repo, link);
		expect(resolvePaths(link).worktreesDir).toBe(p.worktreesDir);
	});
});

describe("factory home", () => {
	it("is keyed by the repo real path and the state dir, so two factories in one repo do not collide", () => {
		const repo = tmp();
		const a = factoryHomeDir(repo, ".draht/factory");
		expect(path.relative(process.env.XDG_STATE_HOME as string, a)).toMatch(/^draht-factory\/[0-9a-f]{16}$/);
		expect(factoryHomeDir(repo, ".draht/other")).not.toBe(a);
		expect(factoryHomeDir(tmp(), ".draht/factory")).not.toBe(a);
		expect(resolvePaths(repo).worktreesDir).toBe(path.join(a, "worktrees"));
	});
});

describe("git config baseline", () => {
	it("flags program-running entries that appeared after the baseline, until trusted", async () => {
		const paths = await initted();
		expect(await untrustedGitConfig(paths)).toEqual([]);
		for (const [k, v] of [
			["filter.x.smudge", "cat"],
			["core.sshCommand", "ssh -v"],
			["core.fsmonitor", "true"],
			["diff.x.textconv", "cat"],
			["include.path", "../other"],
			["includeIf.gitdir:/x/.path", "../other"],
			["user.name", "harmless"],
		] as const) {
			spawnSync("git", ["config", k, v], { cwd: paths.repo });
		}
		const found = (await untrustedGitConfig(paths)).map((e) => e.split("=")[0]?.toLowerCase());
		expect(found).toHaveLength(6);
		expect(found).not.toContain("user.name");
		expect(await trustGitConfig(paths)).toHaveLength(6);
		expect(await untrustedGitConfig(paths)).toEqual([]);
		spawnSync("git", ["config", "filter.y.clean", "cat"], { cwd: paths.repo });
		expect(await untrustedGitConfig(paths)).toEqual(["filter.y.clean=cat"]);
	});
});

describe("config", () => {
	it("parses executor.passEnv and rejects names that are not environment variables", async () => {
		const paths = await initted();
		fs.writeFileSync(paths.config, "executor:\n  command: [draht]\n  timeoutMs: 1000\n  passEnv: [PATH, HOME]\n");
		expect(loadConfig(paths).executor).toMatchObject({ passEnv: ["PATH", "HOME"] });
		fs.writeFileSync(paths.config, 'executor:\n  passEnv: ["A=b"]\n');
		expectThrow(() => loadConfig(paths), "executor.passEnv");
	});

	it("parses executor.isolationPrefix and requireIsolation and rejects bad values", async () => {
		const paths = await initted();
		fs.writeFileSync(
			paths.config,
			"executor:\n  command: [draht]\n  timeoutMs: 1000\n  isolationPrefix: [sudo, -n, -u, worker, --]\n  requireIsolation: true\n",
		);
		expect(loadConfig(paths).executor).toMatchObject({
			isolationPrefix: ["sudo", "-n", "-u", "worker", "--"],
			requireIsolation: true,
		});
		fs.writeFileSync(paths.config, "executor:\n  isolationPrefix: []\n");
		expectThrow(() => loadConfig(paths), "executor.isolationPrefix");
		fs.writeFileSync(paths.config, "executor:\n  requireIsolation: yes please\n");
		expectThrow(() => loadConfig(paths), "executor.requireIsolation");
	});

	it("loads defaults with the outbox path made absolute", async () => {
		const paths = await initialisedPaths();
		const cfg = loadConfig(paths);
		const def = defaultConfig();
		expect(cfg.channels[0]?.path).toBe(path.join(path.dirname(paths.config), "outbox"));
		expect({ ...cfg, channels: [] }).toEqual({ ...def, channels: [] });
	});

	it("defaults improveSchedule and validates the new fields", async () => {
		const paths = await initialisedPaths();
		expect(loadConfig(paths).improveSchedule).toBe("0 3 * * 0");
		const wt = tmp();
		fs.writeFileSync(
			paths.config,
			`improveSchedule: "0 4 * * 1"\nworktreesDir: ${wt}\nexecutor:\n  envDeny: [A_SECRET]\n  assumedSessionCostUsd: 2\nchannels:\n  - {id: t, type: telegram, secretEnv: T, chatId: "-100", allowedUserIds: ["42"], receives: [], mayAnswer: true}\n`,
		);
		const cfg = loadConfig(paths);
		expect(cfg.improveSchedule).toBe("0 4 * * 1");
		expect(cfg.worktreesDir).toBe(wt);
		expect(cfg.executor.envDeny).toEqual(["A_SECRET"]);
		expect(cfg.executor.assumedSessionCostUsd).toBe(2);
		expect(cfg.channels[0]?.allowedUserIds).toEqual(["42"]);
	});

	it("rejects a worktreesDir inside the repo or the state dir", async () => {
		const paths = await initialisedPaths();
		fs.writeFileSync(paths.config, `worktreesDir: ${path.join(paths.repo, "wt")}\n`);
		expectThrow(() => loadConfig(paths), "worktreesDir", "repository");
		fs.writeFileSync(paths.config, `worktreesDir: ${path.join(path.dirname(paths.config), "wt")}\n`);
		expectThrow(() => loadConfig(paths), "worktreesDir");
		fs.writeFileSync(paths.config, `worktreesDir: ${paths.repo}\n`);
		expectThrow(() => loadConfig(paths), "worktreesDir");
	});

	it("merges partial config over defaults", async () => {
		const paths = await initialisedPaths();
		fs.writeFileSync(paths.config, "maxBeatsPerCycle: 3\nexecutor:\n  model: m\n");
		const cfg = loadConfig(paths);
		expect(cfg.maxBeatsPerCycle).toBe(3);
		expect(cfg.executor).toEqual({ command: ["draht"], timeoutMs: 1800000, model: "m" });
	});

	const bad: Array<[string, string, string]> = [
		["protected integration branch", "integrationBranch: main\n", "integrationBranch"],
		["empty integration branch", 'integrationBranch: ""\n', "integrationBranch"],
		["non-integer count", "maxBeatsPerCycle: 1.5\n", "maxBeatsPerCycle"],
		["negative spend", "spendCapUsdPerDay: -1\n", "spendCapUsdPerDay"],
		["empty executor command", "executor:\n  command: []\n", "executor.command"],
		[
			"unknown channel type",
			"channels:\n  - {id: a, type: pigeon, receives: [report], mayAnswer: false}\n",
			"channels[0].type",
		],
		[
			"reserved channel id",
			"channels:\n  - {id: cli, type: file, path: x, receives: [report], mayAnswer: false}\n",
			"reserved",
		],
		[
			"duplicate channel ids",
			"channels:\n  - {id: a, type: file, path: x, receives: [], mayAnswer: false}\n  - {id: a, type: file, path: y, receives: [], mayAnswer: false}\n",
			"duplicate",
		],
		[
			"bad receives",
			"channels:\n  - {id: a, type: file, path: x, receives: [gossip], mayAnswer: false}\n",
			"receives",
		],
		["file without path", "channels:\n  - {id: a, type: file, receives: [], mayAnswer: false}\n", "path"],
		["command without argv", "channels:\n  - {id: a, type: command, receives: [], mayAnswer: false}\n", "argv"],
		[
			"telegram without chatId",
			"channels:\n  - {id: a, type: telegram, secretEnv: T, receives: [], mayAnswer: true}\n",
			"chatId",
		],
		[
			"slack without secretEnv",
			"channels:\n  - {id: a, type: slack-webhook, receives: [], mayAnswer: false}\n",
			"secretEnv",
		],
		["empty improveSchedule", `improveSchedule: ""\n`, "improveSchedule"],
		["non-array envDeny", "executor:\n  envDeny: X\n", "executor.envDeny"],
		["negative assumed cost", "executor:\n  assumedSessionCostUsd: -1\n", "assumedSessionCostUsd"],
		["relative worktreesDir", "worktreesDir: wt\n", "worktreesDir"],
		[
			"telegram group without allowedUserIds",
			'channels:\n  - {id: a, type: telegram, secretEnv: T, chatId: "-100", receives: [], mayAnswer: true}\n',
			"allowedUserIds",
		],
		[
			"numeric allowedUserIds",
			'channels:\n  - {id: a, type: telegram, secretEnv: T, chatId: "1", allowedUserIds: [42], receives: [], mayAnswer: true}\n',
			"allowedUserIds",
		],
	];
	for (const [name, yaml, key] of bad) {
		it(`rejects ${name}`, async () => {
			const paths = await initialisedPaths();
			fs.writeFileSync(paths.config, yaml);
			expectThrow(() => loadConfig(paths), "config.yaml", key);
		});
	}
});

async function initialisedPaths(): Promise<FactoryPaths> {
	return initted();
}

describe("markers", () => {
	const write = (paths: FactoryPaths, yaml: string) => fs.writeFileSync(paths.markers, yaml);

	it("loads valid markers and tolerates a missing file", async () => {
		const paths = await initted();
		write(
			paths,
			"markers:\n  - {id: a, kind: engineering, measure: echo 1, direction: up, target: 1}\n  - {id: b, kind: business, measure: echo 2, direction: down, guards: [a], noiseBand: 2}\n",
		);
		expect(loadMarkers(paths).map((m) => m.id)).toEqual(["a", "b"]);
		fs.rmSync(paths.markers);
		expect(loadMarkers(paths)).toEqual([]);
	});

	const bad: Array<[string, string, string]> = [
		["bad id", "markers:\n  - {id: Bad, kind: engineering, measure: x, direction: up}\n", "id"],
		[
			"duplicate id",
			"markers:\n  - {id: a, kind: engineering, measure: x, direction: up}\n  - {id: a, kind: engineering, measure: x, direction: up}\n",
			"duplicate",
		],
		["bad kind", "markers:\n  - {id: a, kind: other, measure: x, direction: up}\n", "kind"],
		["empty measure", 'markers:\n  - {id: a, kind: engineering, measure: "", direction: up}\n', "measure"],
		[
			"non-finite target",
			"markers:\n  - {id: a, kind: engineering, measure: x, direction: up, target: .inf}\n",
			"target",
		],
		[
			"unknown guard",
			"markers:\n  - {id: a, kind: engineering, measure: x, direction: up, guards: [zzz]}\n",
			"unknown marker",
		],
		[
			"self guard",
			"markers:\n  - {id: a, kind: engineering, measure: x, direction: up, guards: [a]}\n",
			"guards itself",
		],
	];
	for (const [name, yaml, part] of bad) {
		it(`rejects ${name}`, async () => {
			const paths = await initted();
			write(paths, yaml);
			expectThrow(() => loadMarkers(paths), "markers.yaml", part);
		});
	}
});

describe("graph", () => {
	const write = (paths: FactoryPaths, beats: unknown) => fs.writeFileSync(paths.graph, JSON.stringify({ beats }));

	it("loads a valid graph and tolerates a missing file", async () => {
		const paths = await initted();
		write(paths, [beat("a"), beat("b", { deps: ["a"], checkFiles: ["test/x.js"] })]);
		expect(loadGraph(paths).map((b) => b.id)).toEqual(["a", "b"]);
		fs.rmSync(paths.graph);
		expect(loadGraph(paths)).toEqual([]);
	});

	it("rejects beats that share a check file", async () => {
		const paths = await initted();
		write(paths, [beat("a", { checkFiles: ["test/x.js"] }), beat("b", { checkFiles: ["./test/x.js"] })]);
		expectThrow(() => loadGraph(paths), "graph.yaml", "test/x.js", `"a"`, `"b"`);
		write(paths, [beat("a", { checkFiles: ["test/x.js"] })]);
		expectThrow(() => addProposedBeats(paths, [beat("b", { checkFiles: ["test/x.js"] })]), "test/x.js");
		expect(loadGraph(paths).map((b) => b.id)).toEqual(["a"]);
	});

	it("strips control characters and newlines from proposed titles", async () => {
		const paths = await initted();
		addProposedBeats(paths, [beat("a", { title: "Nice\n- evil: injected\u001b[31m\tbeat  " })]);
		expect(loadGraph(paths)[0]?.title).toBe("Nice - evil: injected [31m beat");
	});

	it("rejects a dependency cycle naming it", async () => {
		const paths = await initted();
		write(paths, [beat("a", { deps: ["b"] }), beat("b", { deps: ["c"] }), beat("c", { deps: ["a"] })]);
		expectThrow(() => loadGraph(paths), "graph.yaml", "cycle", "a -> b -> c -> a");
	});

	it("rejects unknown deps, duplicate ids, bad checkFiles and empty fields", async () => {
		const paths = await initted();
		write(paths, [beat("a", { deps: ["nope"] })]);
		expectThrow(() => loadGraph(paths), "unknown beat");
		write(paths, [beat("a"), beat("a")]);
		expectThrow(() => loadGraph(paths), "duplicate");
		write(paths, [beat("a", { checkFiles: ["/etc/passwd"] })]);
		expectThrow(() => loadGraph(paths), "checkFiles");
		write(paths, [beat("a", { checkFiles: ["../x"] })]);
		expectThrow(() => loadGraph(paths), "checkFiles");
		write(paths, [beat("a", { check: " " })]);
		expectThrow(() => loadGraph(paths), "check");
	});

	it("requires hypothesis markers to exist when markers.yaml exists", async () => {
		const paths = await initted();
		fs.writeFileSync(paths.markers, "markers:\n  - {id: m, kind: engineering, measure: x, direction: up}\n");
		write(paths, [beat("a", { hypothesis: { marker: "m", direction: "up" } })]);
		expect(loadGraph(paths)).toHaveLength(1);
		write(paths, [beat("a", { hypothesis: { marker: "zzz", direction: "up" } })]);
		expectThrow(() => loadGraph(paths), "hypothesis.marker");
	});

	it("addProposedBeats appends without touching existing entries", async () => {
		const paths = await initted();
		write(paths, [beat("a")]);
		const added = addProposedBeats(paths, [beat("b", { deps: ["a"] }), beat("c", { deps: ["b"] })]);
		expect(added).toEqual(["b", "c"]);
		const graph = loadGraph(paths);
		expect(graph[0]).toEqual(beat("a"));
		expect(graph.slice(1).map((b) => [b.id, b.proposed])).toEqual([
			["b", true],
			["c", true],
		]);
	});

	it("addProposedBeats is all-or-nothing", async () => {
		const paths = await initted();
		write(paths, [beat("a")]);
		const before = fs.readFileSync(paths.graph, "utf8");
		expectThrow(() => addProposedBeats(paths, [beat("b"), beat("a")]), "duplicate");
		expectThrow(() => addProposedBeats(paths, [beat("b"), beat("c", { deps: ["ghost"] })]), "unknown beat");
		expectThrow(() => addProposedBeats(paths, [beat("b", { deps: ["c"] }), beat("c", { deps: ["b"] })]), "cycle");
		expectThrow(() => addProposedBeats(paths, [beat("b"), beat("Bad Id")]), "id");
		expect(fs.readFileSync(paths.graph, "utf8")).toBe(before);
	});

	it("approveBeats clears proposed and rejects unknown ids", async () => {
		const paths = await initted();
		write(paths, [beat("a")]);
		addProposedBeats(paths, [beat("b"), beat("c")]);
		approveBeats(paths, ["b"]);
		const byId = new Map(loadGraph(paths).map((b) => [b.id, b]));
		expect("proposed" in (byId.get("b") as BeatSpec)).toBe(false);
		expect(byId.get("c")?.proposed).toBe(true);
		const before = fs.readFileSync(paths.graph, "utf8");
		expectThrow(() => approveBeats(paths, ["c", "zzz"]), "zzz");
		expect(fs.readFileSync(paths.graph, "utf8")).toBe(before);
	});
});

describe("beat state", () => {
	it("defaults, stored states, and ignoring orphans", async () => {
		const paths = await initted();
		fs.writeFileSync(paths.graph, JSON.stringify({ beats: [beat("a"), beat("b", { proposed: true })] }));
		const states = loadBeatStates(paths);
		expect(states.get("a")).toEqual({
			id: "a",
			status: "pending",
			attempts: 0,
			updatedAt: "1970-01-01T00:00:00.000Z",
		});
		expect(states.get("b")?.status).toBe("proposed");
		saveBeatState(paths, { id: "a", status: "done", attempts: 2, updatedAt: "2026-01-01T00:00:00.000Z" });
		saveBeatState(paths, { id: "orphan", status: "done", attempts: 1, updatedAt: "2026-01-01T00:00:00.000Z" });
		const again = loadBeatStates(paths);
		expect(again.get("a")?.status).toBe("done");
		expect(again.has("orphan")).toBe(false);
		expect([...again.keys()]).toEqual(["a", "b"]);
	});
});

describe("decisions", () => {
	const draft = () => ({
		class: "spend",
		question: "q?",
		context: "c",
		options: [
			{ id: "yes", label: "Yes" },
			{ id: "no", label: "No" },
		],
		recommendation: "yes",
		factoryChoice: "no",
		parks: ["a"],
	});

	it("allocates d1, d2, ... and logs creation", async () => {
		const paths = await initted();
		const d1 = createDecision(paths, draft(), clock());
		const d2 = createDecision(paths, draft(), clock());
		expect([d1.id, d2.id]).toEqual(["d1", "d2"]);
		expect(d1.createdAt).toBe("2026-01-02T03:04:05.000Z");
		fs.writeFileSync(path.join(paths.decisionsDir, "d10.json"), JSON.stringify({ ...d1, id: "d10" }));
		expect(createDecision(paths, draft(), clock()).id).toBe("d11");
		expect(loadDecisions(paths).map((d) => d.id)).toEqual(["d1", "d2", "d10", "d11"]);
		expect(readLedger(paths)[0]).toEqual({
			type: "decision",
			at: "2026-01-02T03:04:05.000Z",
			decision: "d1",
			event: "created",
		});
	});

	it("validates drafts", async () => {
		const paths = await initted();
		expectThrow(() => createDecision(paths, { ...draft(), options: [] }, clock()), "option");
		expectThrow(
			() =>
				createDecision(
					paths,
					{
						...draft(),
						options: [
							{ id: "x", label: "1" },
							{ id: "x", label: "2" },
						],
						recommendation: "x",
						factoryChoice: undefined,
					},
					clock(),
				),
			"unique",
		);
		expectThrow(() => createDecision(paths, { ...draft(), recommendation: "maybe" }, clock()), "recommendation");
		expectThrow(() => createDecision(paths, { ...draft(), factoryChoice: "maybe" }, clock()), "factoryChoice");
		expect(loadDecisions(paths)).toEqual([]);
	});

	it("answers once, rejects bad options, and reverses", async () => {
		const paths = await initted();
		createDecision(paths, draft(), clock());
		expectThrow(() => answerDecision(paths, "d9", { option: "yes", channel: "outbox", at: "t" }), "unknown");
		expectThrow(() => answerDecision(paths, "d1", { option: "maybe", channel: "outbox", at: "t" }), "maybe");
		const answered = answerDecision(paths, "d1", {
			option: "yes",
			channel: "outbox",
			at: "2026-01-03T00:00:00.000Z",
		});
		expect(answered.answer?.option).toBe("yes");
		expectThrow(() => answerDecision(paths, "d1", { option: "no", channel: "outbox", at: "t" }), "already answered");

		createDecision(paths, draft(), clock());
		expectThrow(() => reverseDecision(paths, "d2", clock()), "not answered");
		answerDecision(paths, "d2", { option: "no", channel: "outbox", at: "2026-01-03T00:00:00.000Z", byPolicy: true });
		const reversed = reverseDecision(paths, "d2", clock("2026-02-01T00:00:00.000Z"));
		expect(reversed.reversedAt).toBe("2026-02-01T00:00:00.000Z");
		expectThrow(() => reverseDecision(paths, "d2", clock()), "already reversed");

		const events = readLedger(paths).map((r) => (r.type === "decision" ? `${r.decision}:${r.event}` : r.type));
		expect(events).toEqual(["d1:created", "d1:answered", "d2:created", "d2:defaulted", "d2:reversed"]);
		expect(loadDecisions(paths)[1]?.reversedAt).toBe("2026-02-01T00:00:00.000Z");
	});
});

describe("policies and control", () => {
	it("validates policy levels and round-trips control", async () => {
		const paths = await initted();
		fs.writeFileSync(paths.policies, "docs:\n  class: docs\n  level: godmode\n  history: []\n");
		expectThrow(() => loadPolicies(paths), "policies.yaml", "level");
		fs.writeFileSync(paths.policies, "docs:\n  class: docs\n  level: act\n  history: []\n");
		expect(loadPolicies(paths).docs?.level).toBe("act");
		fs.rmSync(paths.control);
		expect(loadControl(paths)).toEqual({ paused: false });
		saveControl(paths, { paused: true, pausedBy: "cli" });
		expect(loadControl(paths)).toEqual({ paused: true, pausedBy: "cli" });
	});
});

describe("ledger", () => {
	it("round trips and handles a missing file", async () => {
		const paths = await initted();
		expect(readLedger(paths)).toEqual([]);
		appendLedger(paths, { type: "cycle-start", at: "t1", cycleId: "c1" });
		appendLedger(paths, { type: "cycle-end", at: "t2", cycleId: "c1", summary: "ok" });
		expect(readLedger(paths)).toEqual([
			{ type: "cycle-start", at: "t1", cycleId: "c1" },
			{ type: "cycle-end", at: "t2", cycleId: "c1", summary: "ok" },
		]);
	});

	it("skips a truncated final line but throws on earlier corruption", async () => {
		const paths = await initted();
		appendLedger(paths, { type: "cycle-start", at: "t1", cycleId: "c1" });
		fs.appendFileSync(paths.ledger, '{"type":"cycle-en');
		expect(readLedger(paths)).toHaveLength(1);
		fs.writeFileSync(
			paths.ledger,
			`{"type":"cycle-start","at":"t","cycleId":"c"}\nnot json\n{"type":"cycle-start","at":"t","cycleId":"d"}\n`,
		);
		expectThrow(() => readLedger(paths), "line 2");
	});
});

describe("lock", () => {
	it("acquires, contends, and releases", async () => {
		const paths = await initted();
		const release = acquireLock(paths);
		expect(release).not.toBeNull();
		const owner = JSON.parse(fs.readFileSync(paths.lock, "utf8")) as { pid: number; start: string | null };
		expect(owner.pid).toBe(process.pid);
		expect(owner.start).toBe(processStart(process.pid));
		expect(fs.statSync(paths.lock).mode & 0o777).toBe(0o600);
		expect(acquireLock(paths)).toBeNull();
		release?.();
		expect(fs.existsSync(paths.lock)).toBe(false);
		expect(acquireLock(paths)).not.toBeNull();
	});

	it("steals a lock held by a dead pid", async () => {
		const paths = await initted();
		const child = spawnSync(process.execPath, ["-e", "process.stdout.write(String(process.pid))"], {
			encoding: "utf8",
		});
		fs.writeFileSync(paths.lock, child.stdout);
		const release = acquireLock(paths);
		expect(release).not.toBeNull();
		expect((JSON.parse(fs.readFileSync(paths.lock, "utf8")) as { pid: number }).pid).toBe(process.pid);
	});

	it("takes over a lock whose pid is alive but belongs to a different process start (pid reuse)", async () => {
		const paths = await initted();
		if (processStart(process.pid) === null) return; // no /proc: start times are unavailable
		fs.writeFileSync(paths.lock, JSON.stringify({ pid: process.pid, start: "1" }));
		const release = acquireLock(paths);
		expect(release).not.toBeNull();
		release?.();
		expect(fs.existsSync(paths.lock)).toBe(false);
	});

	it("keeps a lock whose pid and start both match a live process", async () => {
		const paths = await initted();
		fs.writeFileSync(paths.lock, JSON.stringify({ pid: process.pid, start: processStart(process.pid) }));
		expect(acquireLock(paths)).toBeNull();
		fs.writeFileSync(paths.lock, JSON.stringify({ pid: process.pid, start: null }));
		expect(acquireLock(paths)).toBeNull();
	});

	it("never exposes an empty lock file: the lock appears with its full content", async () => {
		const paths = await initted();
		const release = acquireLock(paths);
		expect(JSON.parse(fs.readFileSync(paths.lock, "utf8")).pid).toBe(process.pid);
		expect(fs.readdirSync(path.dirname(paths.lock)).filter((n) => n.startsWith("cycle.lock."))).toEqual([]);
		release?.();
	});

	it("treats a fresh empty lock file as held and an old one as stale", async () => {
		const paths = await initted();
		fs.writeFileSync(paths.lock, "");
		expect(acquireLock(paths)).toBeNull();
		const old = new Date(Date.now() - 60_000);
		fs.utimesSync(paths.lock, old, old);
		const release = acquireLock(paths);
		expect(release).not.toBeNull();
		release?.();
	});

	it("lets exactly one of two takeovers of the same stale lock win, and leaves the winner's lock intact", async () => {
		const paths = await initted();
		fs.writeFileSync(paths.lock, "2147483646"); // no such process
		const first = acquireLock(paths);
		const second = acquireLock(paths);
		expect(first).not.toBeNull();
		expect(second).toBeNull();
		expect(JSON.parse(fs.readFileSync(paths.lock, "utf8")).pid).toBe(process.pid);
		expect(fs.readdirSync(path.dirname(paths.lock)).filter((n) => n.includes(".stale-"))).toEqual([]);
	});

	it("release leaves a lock owned by someone else", async () => {
		const paths = await initted();
		const release = acquireLock(paths);
		fs.writeFileSync(paths.lock, "1");
		release?.();
		expect(fs.existsSync(paths.lock)).toBe(true);
	});
});
