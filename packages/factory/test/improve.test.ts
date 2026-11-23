import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import { parse, stringify } from "yaml";
import { applyLibraryDecisions, improveLibrary } from "../src/improve.ts";
import { loadLibrary, saveEntry } from "../src/library.ts";
import { applyOrQueue } from "../src/queue.ts";
import {
	acquireLock,
	addProposedBeats,
	answerDecision,
	appendLedger,
	approveBeats,
	type FactoryPaths,
	initFactory,
	loadBeatStates,
	loadControl,
	loadDecisions,
	readLedger,
	saveBeatState,
	savePolicies,
} from "../src/state.ts";
import type { BeatSpec, ExecRequest, Executor, FactoryConfig, LibraryEntry } from "../src/types.ts";

const clock = { now: () => new Date("2026-03-10T00:00:00.000Z") };
const git = (cwd: string, ...args: string[]) => spawnSync("git", args, { cwd, encoding: "utf8" }).stdout.trim();

const lesson = (
	id: string,
	stats: LibraryEntry["stats"] = { loads: 4, passes: 4, failures: 0, beats: ["b1", "b2", "b3"] },
	extra: Partial<LibraryEntry> = {},
): LibraryEntry => ({
	id,
	rung: "lesson",
	trigger: ["nothing-matches"],
	advice: "LESSON: create done.txt",
	evidence: [],
	confidence: "high",
	createdAt: "2026-03-01T00:00:00.000Z",
	stats: { ...stats, lastLoadedAt: "2026-03-05T00:00:00.000Z" },
	...extra,
});

async function setup(): Promise<FactoryPaths> {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), "factory-"));
	git(dir, "init", "-b", "main");
	git(dir, "config", "user.email", "t@example.com");
	git(dir, "config", "user.name", "t");
	fs.writeFileSync(path.join(dir, "README.md"), "x\n");
	git(dir, "add", "README.md");
	git(dir, "commit", "-m", "init");
	git(dir, "branch", "factory/integration");
	const base = git(dir, "rev-parse", "HEAD");
	const paths = await initFactory(dir, { spec: "# s\n" });
	const ids = ["b1", "b2", "b3"];
	const beats: BeatSpec[] = ids.map((id) => ({
		id,
		title: id,
		task: `task ${id}`,
		check: "test -f done.txt",
		checkFiles: [],
		deps: [],
	}));
	addProposedBeats(paths, beats);
	approveBeats(paths, ids);
	for (const [i, id] of ids.entries()) {
		const s = loadBeatStates(paths).get(id);
		if (!s) throw new Error("missing");
		saveBeatState(paths, {
			...s,
			status: "done",
			baseCommit: base,
			completedAt: `2026-03-0${i + 1}T00:00:00.000Z`,
			heldOut: id === "b3" || undefined,
		});
	}
	return paths;
}

const SKILL = "---\nname: lesson-one\ndescription: Use when a task needs done.txt.\n---\nCreate done.txt.";

function fake(
	draftAnswer: string,
	helps: boolean,
	requests: ExecRequest[] = [],
	/** Beats on which the lesson does not help (the task text carries the beat id). */
	failOn: string[] = [],
): Executor {
	return {
		async run(req) {
			requests.push(req);
			if (req.task.startsWith("Write a skill file")) {
				return {
					exitCode: 0,
					finalText: draftAnswer,
					usage: { costUsd: 0.001 },
					toolCalls: null,
					durationMs: 1,
					complete: true,
				};
			}
			const blocked = failOn.some((id) => req.task.includes(`task ${id}`));
			if (helps && !blocked && req.appendSystemPrompt.includes("LESSON"))
				fs.writeFileSync(path.join(req.workdir, "done.txt"), "ok");
			return {
				exitCode: 0,
				finalText: "",
				usage: { costUsd: 0.001 },
				toolCalls: null,
				durationMs: 1,
				complete: true,
			};
		},
	};
}

const DRAFT = `\`\`\`markdown\n${SKILL}\n\`\`\``;
const skillFile = (paths: FactoryPaths) => path.join(paths.libraryDir, "skills", "lesson-one", "SKILL.md");

const run = (paths: FactoryPaths, executor: Executor) =>
	improveLibrary({ paths, executor, clock, timeoutMs: 5000, sample: 5 });

describe("improveLibrary", () => {
	it("drafts a skill, files a promotion decision after both replays adopt, and promotes only on approval", async () => {
		const paths = await setup();
		saveEntry(paths, lesson("lesson-one"));
		saveEntry(paths, lesson("too-new", { loads: 1, passes: 1, failures: 0 }));
		const requests: ExecRequest[] = [];
		const res = await run(paths, fake(`intro\n${DRAFT}`, true, requests));
		expect(res).toEqual({
			retired: [],
			promoted: [],
			rejected: [],
			proposed: ["lesson-one"],
			confirmed: { "lesson-one": true },
		});
		const saved = loadLibrary(paths).find((e) => e.id === "lesson-one");
		expect(saved).toMatchObject({ rung: "lesson" });
		expect(saved?.artifact).toBeUndefined();
		// Sample replay and held-out confirmation are stored separately.
		expect(saved?.replay?.adopted).toBe(true);
		expect(saved?.replay?.beats).toEqual(["b2", "b1"]);
		expect(saved?.confirmation?.adopted).toBe(true);
		expect(saved?.confirmation?.beats).toEqual(["b3"]);
		expect(fs.readFileSync(skillFile(paths), "utf8")).toContain("Create done.txt.");
		expect(loadLibrary(paths).find((e) => e.id === "too-new")?.rung).toBe("lesson");
		expect(requests.some((r) => r.skills.some((s) => s.endsWith("SKILL.md")))).toBe(true);
		const [decision] = loadDecisions(paths);
		expect(decision).toMatchObject({
			class: "library-promotion",
			factoryChoice: "approve",
			meta: { entry: "lesson-one" },
			parks: [],
		});
		expect(decision?.options.map((o) => o.id)).toEqual(["approve", "reject"]);
		const events = readLedger(paths).flatMap((r) => (r.type === "library" ? [r.event] : []));
		expect(events).not.toContain("promoted");
		// Sample replay, held-out confirmation and the closing library-vs-empty replay row.
		expect(events.filter((e) => e === "replay")).toHaveLength(3);
		expect(git(paths.repo, "worktree", "list").split("\n")).toHaveLength(1);

		// Unanswered: nothing changes and the draft is not repeated.
		expect(applyLibraryDecisions(paths, clock)).toEqual([]);
		const again = await run(paths, fake(DRAFT, true, requests));
		expect(again.proposed).toEqual([]);
		expect(loadDecisions(paths)).toHaveLength(1);

		answerDecision(paths, (decision as { id: string }).id, {
			option: "approve",
			channel: "cli",
			at: "2026-03-10T00:00:00.000Z",
		});
		expect(applyLibraryDecisions(paths, clock)).toEqual(["lesson-one"]);
		expect(loadLibrary(paths).find((e) => e.id === "lesson-one")).toMatchObject({
			rung: "skill",
			artifact: path.join("skills", "lesson-one", "SKILL.md"),
		});
		expect(readLedger(paths).some((r) => r.type === "library" && r.event === "promoted")).toBe(true);
		expect(applyLibraryDecisions(paths, clock)).toEqual([]);
	});

	it("keeps the lesson and deletes the draft when the held-out confirmation fails", async () => {
		const paths = await setup();
		saveEntry(paths, lesson("lesson-one"));
		const res = await run(paths, fake(DRAFT, true, [], ["b3"]));
		expect(res).toMatchObject({
			promoted: [],
			proposed: [],
			rejected: ["lesson-one"],
			confirmed: { "lesson-one": false },
		});
		expect(fs.existsSync(path.join(paths.libraryDir, "skills", "lesson-one"))).toBe(false);
		const saved = loadLibrary(paths)[0];
		expect(saved).toMatchObject({ rung: "lesson" });
		expect(saved?.replay?.adopted).toBe(true);
		expect(saved?.confirmation?.adopted).toBe(false);
		expect(loadDecisions(paths)).toHaveLength(0);
	});

	it("applies an approved policy immediately, and a rejected decision deletes the draft", async () => {
		const paths = await setup();
		saveEntry(paths, lesson("lesson-one"));
		savePolicies(paths, {
			"library-promotion": { class: "library-promotion", level: "act", option: "approve", history: [] },
		});
		const res = await run(paths, fake(DRAFT, true));
		expect(res.promoted).toEqual(["lesson-one"]);
		expect(loadLibrary(paths).find((e) => e.id === "lesson-one")?.rung).toBe("skill");

		const other = await setup();
		saveEntry(other, lesson("lesson-one"));
		await run(other, fake(DRAFT, true));
		const [decision] = loadDecisions(other);
		answerDecision(other, (decision as { id: string }).id, {
			option: "reject",
			channel: "cli",
			at: "2026-03-10T00:00:00.000Z",
		});
		expect(applyLibraryDecisions(other, clock)).toEqual([]);
		expect(fs.existsSync(path.join(other.libraryDir, "skills", "lesson-one"))).toBe(false);
		expect(loadLibrary(other)[0]?.rung).toBe("lesson");
		const requests: ExecRequest[] = [];
		await run(other, fake(DRAFT, true, requests));
		expect(requests).toHaveLength(0);
	});

	it("returns an empty result without any session when the cycle lock is held", async () => {
		const paths = await setup();
		saveEntry(paths, lesson("lesson-one"));
		const release = acquireLock(paths);
		const requests: ExecRequest[] = [];
		try {
			const res = await run(paths, fake(DRAFT, true, requests));
			expect(res).toEqual({ retired: [], promoted: [], rejected: [], proposed: [], confirmed: {} });
			expect(requests).toHaveLength(0);
		} finally {
			release?.();
		}
		expect(acquireLock(paths)).not.toBeNull();
	});

	it("starts no draft session when the budget is capped", async () => {
		const paths = await setup();
		saveEntry(paths, lesson("lesson-one"));
		const cfg = parse(fs.readFileSync(paths.config, "utf8")) as FactoryConfig;
		fs.writeFileSync(paths.config, stringify({ ...cfg, maxSessionsPerDay: 1 }));
		appendLedger(paths, {
			type: "attempt",
			at: "2026-03-10T00:00:00.000Z",
			cycleId: "c",
			beat: "b1",
			phase: "green",
			attempt: 1,
			ok: true,
			usage: { costUsd: 0.001, complete: true },
			durationMs: 1,
			libraryLoaded: [],
		});
		const requests: ExecRequest[] = [];
		const res = await run(paths, fake(DRAFT, true, requests));
		expect(requests).toHaveLength(0);
		expect(res.proposed).toEqual([]);
	});

	it("retires the weakest always-loaded entries over the byte budget", async () => {
		const paths = await setup();
		const cfg = parse(fs.readFileSync(paths.config, "utf8")) as FactoryConfig;
		saveEntry(
			paths,
			lesson(
				"keep-me",
				{ loads: 0, passes: 0, failures: 0 },
				{ trigger: [], advice: "k".repeat(30), confidence: "high" },
			),
		);
		saveEntry(
			paths,
			lesson(
				"drop-me",
				{ loads: 0, passes: 0, failures: 0 },
				{ trigger: [], advice: "d".repeat(30), confidence: "low" },
			),
		);
		fs.writeFileSync(paths.config, stringify({ ...cfg, alwaysLoadedBudgetBytes: 200 }));
		const res = await run(paths, fake("x", true));
		expect(res.retired).toEqual(["drop-me"]);
		const saved = new Map(loadLibrary(paths).map((e) => [e.id, e]));
		expect(saved.get("drop-me")?.retiredAt).toBeDefined();
		expect(saved.get("keep-me")?.retiredAt).toBeUndefined();
	});

	it("replays the whole library against no library on held-out beats and records it", async () => {
		const paths = await setup();
		saveEntry(paths, lesson("b3-hint", { loads: 0, passes: 0, failures: 0 }, { trigger: ["b3"] }));
		await run(paths, fake("x", true));
		const row = readLedger(paths).find((r) => r.type === "library" && r.entry === "*library*");
		expect(row).toMatchObject({
			event: "replay",
			detail: expect.stringMatching(/^with=1\/1 without=0\/1 costWith=/),
		});
	});

	it("rejects and deletes the draft when replay does not show a benefit", async () => {
		const paths = await setup();
		saveEntry(paths, lesson("lesson-one"));
		const res = await run(paths, fake(`\`\`\`markdown\n${SKILL}\n\`\`\``, false));
		expect(res).toMatchObject({ promoted: [], proposed: [], rejected: ["lesson-one"], confirmed: {} });
		expect(fs.existsSync(path.join(paths.libraryDir, "skills", "lesson-one"))).toBe(false);
		const saved = loadLibrary(paths)[0];
		expect(saved).toMatchObject({ rung: "lesson" });
		expect(saved?.artifact).toBeUndefined();
		expect(saved?.replay?.adopted).toBe(false);
		expect(readLedger(paths).some((r) => r.type === "library" && r.event === "rejected")).toBe(true);
	});

	it("rejects when the response has no markdown block, without replaying", async () => {
		const paths = await setup();
		saveEntry(paths, lesson("lesson-one"));
		const requests: ExecRequest[] = [];
		const res = await run(paths, fake("sorry, no block", true, requests));
		expect(res.rejected).toEqual(["lesson-one"]);
		expect(requests).toHaveLength(1);
		expect(fs.existsSync(path.join(paths.libraryDir, "skills"))).toBe(false);
	});

	it("retires stale entries first and never promotes script or check rungs", async () => {
		const paths = await setup();
		saveEntry(paths, lesson("old", { loads: 5, passes: 0, failures: 5 }));
		saveEntry(paths, lesson("a-script", undefined, { rung: "script" }));
		saveEntry(paths, lesson("a-check", undefined, { rung: "check" }));
		const requests: ExecRequest[] = [];
		const res = await run(paths, fake("```markdown\nx\n```", true, requests));
		expect(res).toEqual({ retired: ["old"], promoted: [], rejected: [], proposed: [], confirmed: {} });
		expect(requests).toHaveLength(0);
	});
});

describe("improveLibrary guard, pause and eligibility", () => {
	it("restores state, pauses, files a tamper decision and alerts when a draft session edits state; no skill is kept", async () => {
		const paths = await setup();
		saveEntry(paths, lesson("lesson-one"));
		const markers = fs.readFileSync(paths.policies, "utf8");
		const alerts: string[] = [];
		const requests: ExecRequest[] = [];
		const inner = fake(DRAFT, true, requests);
		const executor: Executor = {
			async run(req) {
				fs.appendFileSync(paths.policies, "# weakened\n");
				return inner.run(req);
			},
		};
		const res = await improveLibrary({
			paths,
			executor,
			clock,
			timeoutMs: 5000,
			sample: 5,
			notify: async (m) => void alerts.push(m.title),
		});
		expect(res.proposed).toEqual([]);
		expect(fs.readFileSync(paths.policies, "utf8")).toBe(markers);
		expect(loadControl(paths)).toMatchObject({ paused: true, pausedBy: "tamper" });
		expect(loadDecisions(paths).map((d) => d.class)).toEqual(["tamper"]);
		expect(alerts).toEqual(["Factory paused: a session changed owner state"]);
		expect(requests).toHaveLength(1);
		expect(fs.existsSync(skillFile(paths))).toBe(false);
		expect(fs.existsSync(paths.lock)).toBe(false);
	});

	it("stops between sessions once a pause was queued, and applies the pause before releasing the lock", async () => {
		const paths = await setup();
		saveEntry(paths, lesson("lesson-one"));
		saveEntry(paths, lesson("lesson-two"));
		const requests: ExecRequest[] = [];
		const inner = fake(DRAFT, true, requests);
		const executor: Executor = {
			async run(req) {
				if (requests.length === 0) applyOrQueue(paths, clock, "owner", { type: "pause" });
				return inner.run(req);
			},
		};
		await improveLibrary({ paths, executor, clock, timeoutMs: 5000, sample: 5 });
		expect(requests.filter((r) => r.task.startsWith("Write a skill file"))).toHaveLength(1);
		expect(loadControl(paths)).toMatchObject({ paused: true, pausedBy: "owner" });
		expect(fs.existsSync(paths.lock)).toBe(false);
	});

	it("does not draft a skill without an eligible beat in both the sample set and the held-out set", async () => {
		const paths = await setup();
		saveEntry(paths, lesson("lesson-one"));
		const states = loadBeatStates(paths);
		const b3 = states.get("b3");
		if (!b3) throw new Error("missing");
		saveBeatState(paths, { ...b3, heldOut: false }); // no held-out beat left
		const requests: ExecRequest[] = [];
		const res = await run(paths, fake(DRAFT, true, requests));
		expect(requests).toHaveLength(0);
		expect(res).toMatchObject({ proposed: [], rejected: [] });
		expect(loadDecisions(paths)).toEqual([]);
	});

	it("refuses to run sessions when requireIsolation is set without a prefix", async () => {
		const paths = await setup();
		saveEntry(paths, lesson("lesson-one"));
		const cfg = parse(fs.readFileSync(paths.config, "utf8")) as FactoryConfig;
		fs.writeFileSync(
			paths.config,
			stringify({ ...cfg, executor: { command: ["draht"], timeoutMs: 1000, requireIsolation: true } }),
		);
		const requests: ExecRequest[] = [];
		await expect(run(paths, fake(DRAFT, true, requests))).rejects.toThrow(/isolationPrefix/);
		expect(requests).toHaveLength(0);
		expect(fs.existsSync(paths.lock)).toBe(false);
	});
});
