import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import { applyDefaults, fileDecision, levelFor, onAnswered, onReversed } from "../src/autonomy.ts";
import { loadLibrary } from "../src/library.ts";
import {
	addProposedBeats,
	answerDecision,
	createDecision,
	type FactoryPaths,
	initFactory,
	loadDecisions,
	loadPolicies,
	readLedger,
	reverseDecision,
	savePolicies,
} from "../src/state.ts";
import type { Decision, Policy } from "../src/types.ts";

const clock = (iso = "2026-03-01T00:00:00.000Z") => ({ now: () => new Date(iso) });

async function setup(): Promise<FactoryPaths> {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), "factory-"));
	spawnSync("git", ["init", "-b", "main"], { cwd: dir });
	return initFactory(dir, { spec: "# s\n" });
}

const draft = (
	cls: string,
	extra: Partial<Omit<Decision, "id" | "createdAt">> = {},
): Omit<Decision, "id" | "createdAt"> => ({
	class: cls,
	question: "q",
	context: "",
	options: [
		{ id: "a", label: "A" },
		{ id: "b", label: "B" },
	],
	factoryChoice: "a",
	parks: [],
	...extra,
});

const policy = (cls: string, level: Policy["level"], option?: string): Policy => ({
	class: cls,
	level,
	option,
	history: [],
});

/** Files, owner-answers and notifies autonomy for one decision. */
function ownerAnswers(
	paths: FactoryPaths,
	cls: string,
	option: string,
	at: string,
	extra: Partial<Omit<Decision, "id" | "createdAt">> = {},
): Decision {
	const d = createDecision(paths, draft(cls, extra), clock(at));
	const answered = answerDecision(paths, d.id, { option, channel: "cli", at });
	onAnswered(paths, answered, clock(at));
	return answered;
}

const proposals = (paths: FactoryPaths) => loadDecisions(paths).filter((d) => d.class === "policy");

describe("levelFor", () => {
	it("never lifts never-promotable classes and defaults to ask", () => {
		const policies = { spend: policy("spend", "silent"), style: policy("style", "act") };
		expect(levelFor(policies, "spend")).toBe("ask");
		expect(levelFor(policies, "style")).toBe("act");
		expect(levelFor(policies, "other")).toBe("ask");
	});
});

describe("fileDecision", () => {
	it("asks by default and for never-promotable classes even with a policy", async () => {
		const p = await setup();
		savePolicies(p, { spend: policy("spend", "silent") });
		expect(fileDecision(p, draft("spend"), clock()).outcome).toBe("asked");
		expect(fileDecision(p, draft("style"), clock()).outcome).toBe("asked");
	});

	it("propose sets defaultAt 24h out, or asks without a factoryChoice", async () => {
		const p = await setup();
		savePolicies(p, { style: policy("style", "propose") });
		const r = fileDecision(p, draft("style"), clock());
		expect(r.outcome).toBe("proposed");
		expect(r.decision.defaultAt).toBe("2026-03-02T00:00:00.000Z");
		const r2 = fileDecision(p, draft("style", { factoryChoice: undefined }), clock());
		expect(r2.outcome).toBe("asked");
		expect(r2.decision.defaultAt).toBeUndefined();
	});

	it("act and silent apply immediately by policy, preferring the policy option", async () => {
		const p = await setup();
		savePolicies(p, { style: policy("style", "act"), naming: policy("naming", "silent", "b") });
		const r = fileDecision(p, draft("style"), clock());
		expect(r.outcome).toBe("applied");
		expect(r.decision.answer).toMatchObject({ option: "a", channel: "policy", byPolicy: true });
		expect(fileDecision(p, draft("naming", { factoryChoice: "b" }), clock()).decision.answer?.option).toBe("b");
	});

	it("asks when the factory's recommendation differs from the option the policy was approved for", async () => {
		const p = await setup();
		savePolicies(p, { naming: policy("naming", "silent", "b") });
		const r = fileDecision(p, draft("naming", { factoryChoice: "a" }), clock());
		expect(r.outcome).toBe("asked");
		expect(r.decision.answer).toBeUndefined();
	});

	it("escalates to ask when an earlier policy answer already parked the same beats", async () => {
		const p = await setup();
		savePolicies(p, { style: policy("style", "act", "a"), naming: policy("naming", "propose") });
		expect(fileDecision(p, draft("style", { parks: ["b1"] }), clock()).outcome).toBe("applied");
		expect(fileDecision(p, draft("style", { parks: ["b1", "b2"] }), clock()).outcome).toBe("asked");
		expect(fileDecision(p, draft("style", { parks: ["b3"] }), clock()).outcome).toBe("applied");
		expect(fileDecision(p, draft("style", { parks: [] }), clock()).outcome).toBe("applied");
		const first = fileDecision(p, draft("naming", { parks: ["b9"] }), clock());
		expect(first.outcome).toBe("proposed");
		applyDefaults(p, clock("2026-03-03T00:00:00.000Z"));
		const again = fileDecision(p, draft("naming", { parks: ["b9"] }), clock("2026-03-03T00:00:00.000Z"));
		expect(again.outcome).toBe("asked");
		expect(again.decision.defaultAt).toBeUndefined();
	});

	it("falls back to ask when no valid option is available", async () => {
		const p = await setup();
		savePolicies(p, { style: policy("style", "act", "zzz"), naming: policy("naming", "act") });
		expect(fileDecision(p, draft("style"), clock()).outcome).toBe("asked");
		expect(fileDecision(p, draft("naming", { factoryChoice: undefined }), clock()).outcome).toBe("asked");
	});
});

describe("applyDefaults", () => {
	it("answers only due, unanswered decisions that have a factoryChoice", async () => {
		const p = await setup();
		savePolicies(p, { style: policy("style", "propose") });
		const due = fileDecision(p, draft("style"), clock("2026-03-01T00:00:00.000Z")).decision;
		const later = fileDecision(p, draft("style"), clock("2026-03-01T12:00:00.000Z")).decision;
		expect(applyDefaults(p, clock("2026-03-02T00:00:00.000Z"))).toEqual([due.id]);
		const all = loadDecisions(p);
		expect(all.find((d) => d.id === due.id)?.answer).toMatchObject({
			channel: "policy-default",
			byPolicy: true,
			option: "a",
		});
		expect(all.find((d) => d.id === later.id)?.answer).toBeUndefined();
		expect(applyDefaults(p, clock("2026-03-02T00:00:00.000Z"))).toEqual([]);
	});

	it("leaves a due decision to the owner when its class was lowered to ask in the meantime", async () => {
		const p = await setup();
		savePolicies(p, { style: policy("style", "propose") });
		const d = fileDecision(p, draft("style"), clock()).decision;
		savePolicies(p, { style: policy("style", "ask") });
		expect(applyDefaults(p, clock("2026-03-05T00:00:00.000Z"))).toEqual([]);
		const saved = loadDecisions(p).find((x) => x.id === d.id);
		expect(saved?.answer).toBeUndefined();
		expect(saved?.defaultAt).toBeUndefined();
		expect(applyDefaults(p, clock("2026-03-06T00:00:00.000Z"))).toEqual([]);
	});
});

describe("policy proposals", () => {
	it("proposes after 3 matching answers, with the specified wording", async () => {
		const p = await setup();
		ownerAnswers(p, "style", "a", "2026-03-01T00:00:00.000Z");
		ownerAnswers(p, "style", "a", "2026-03-02T00:00:00.000Z");
		expect(proposals(p)).toHaveLength(0);
		ownerAnswers(p, "style", "a", "2026-03-03T00:00:00.000Z");
		const [prop] = proposals(p);
		expect(prop?.question).toBe(
			"For 'style' decisions you chose 'a' the last 3 times, matching my recommendation each time. Over all, you agreed with my recommendation in 3 of 3 answered 'style' decisions. Let me decide these myself (next level: propose)?",
		);
		expect(prop?.meta).toEqual({ targetClass: "style", option: "a" });
		expect(prop?.recommendation).toBe("approve");
		expect(prop?.options.map((o) => o.id)).toEqual(["approve", "reject"]);
	});

	it("states the class's overall agreement rate, counting disagreements", async () => {
		const p = await setup();
		ownerAnswers(p, "style", "b", "2026-03-01T00:00:00.000Z");
		for (const at of ["02", "03", "04"]) ownerAnswers(p, "style", "a", `2026-03-${at}T00:00:00.000Z`);
		expect(proposals(p)[0]?.question).toContain(
			"you agreed with my recommendation in 3 of 4 answered 'style' decisions",
		);
	});

	it("does not propose on a mismatch, a differing choice or a never-promotable class", async () => {
		const p = await setup();
		ownerAnswers(p, "style", "a", "2026-03-01T00:00:00.000Z");
		ownerAnswers(p, "style", "b", "2026-03-02T00:00:00.000Z");
		ownerAnswers(p, "style", "a", "2026-03-03T00:00:00.000Z");
		ownerAnswers(p, "naming", "b", "2026-03-01T00:00:00.000Z");
		ownerAnswers(p, "naming", "b", "2026-03-02T00:00:00.000Z");
		ownerAnswers(p, "naming", "b", "2026-03-03T00:00:00.000Z");
		for (const at of ["2026-03-01", "2026-03-02", "2026-03-03"]) ownerAnswers(p, "spend", "a", `${at}T00:00:00.000Z`);
		expect(proposals(p)).toHaveLength(0);
	});

	it("does not propose twice while one is open, and ignores reversed decisions", async () => {
		const p = await setup();
		for (const at of ["01", "02", "03", "04"]) ownerAnswers(p, "style", "a", `2026-03-${at}T00:00:00.000Z`);
		expect(proposals(p)).toHaveLength(1);
	});

	it("approving raises one level and records the option; the next proposal targets the next level", async () => {
		const p = await setup();
		for (const at of ["01", "02", "03"]) ownerAnswers(p, "style", "a", `2026-03-${at}T00:00:00.000Z`);
		const [prop] = proposals(p) as Decision[];
		const answered = answerDecision(p, prop.id, {
			option: "approve",
			channel: "cli",
			at: "2026-03-04T00:00:00.000Z",
		});
		onAnswered(p, answered, clock("2026-03-04T00:00:00.000Z"));
		const pol = loadPolicies(p).style;
		expect(pol).toMatchObject({ level: "propose", option: "a", approvedAt: "2026-03-04T00:00:00.000Z" });
		expect(pol?.history[0]).toMatchObject({ from: "ask", to: "propose" });
		expect(levelFor(loadPolicies(p), "style")).toBe("propose");
	});

	it("rejecting changes nothing and blocks an immediate re-proposal", async () => {
		const p = await setup();
		for (const at of ["01", "02", "03"]) ownerAnswers(p, "style", "a", `2026-03-${at}T00:00:00.000Z`);
		const [prop] = proposals(p) as Decision[];
		const answered = answerDecision(p, prop.id, { option: "reject", channel: "cli", at: "2026-03-04T00:00:00.000Z" });
		onAnswered(p, answered, clock("2026-03-04T00:00:00.000Z"));
		expect(loadPolicies(p).style).toBeUndefined();
		ownerAnswers(p, "style", "a", "2026-03-05T00:00:00.000Z");
		expect(proposals(p)).toHaveLength(1);
	});

	it("never raises a never-promotable class, even on a forged approval", async () => {
		const p = await setup();
		const d = createDecision(
			p,
			draft("policy", {
				options: [{ id: "approve", label: "y" }],
				factoryChoice: undefined,
				meta: { targetClass: "spend", option: "a" },
			}),
			clock(),
		);
		const answered = answerDecision(p, d.id, { option: "approve", channel: "cli", at: "2026-03-01T00:00:00.000Z" });
		onAnswered(p, answered, clock());
		expect(loadPolicies(p).spend).toBeUndefined();
	});

	it("never raises above silent", async () => {
		const p = await setup();
		savePolicies(p, { style: policy("style", "silent", "a") });
		const d = createDecision(
			p,
			draft("policy", {
				options: [{ id: "approve", label: "y" }],
				factoryChoice: undefined,
				meta: { targetClass: "style", option: "a" },
			}),
			clock(),
		);
		onAnswered(
			p,
			answerDecision(p, d.id, { option: "approve", channel: "cli", at: "2026-03-01T00:00:00.000Z" }),
			clock(),
		);
		expect(loadPolicies(p).style?.level).toBe("silent");
	});
});

describe("onReversed", () => {
	it("lowers one level with a reason and stops at ask", async () => {
		const p = await setup();
		savePolicies(p, { style: policy("style", "act", "a") });
		const d = createDecision(p, draft("style"), clock());
		onReversed(p, d, clock());
		expect(loadPolicies(p).style?.level).toBe("propose");
		expect(loadPolicies(p).style?.history[0]).toMatchObject({
			from: "act",
			to: "propose",
			reason: `owner reversed ${d.id}`,
		});
		onReversed(p, d, clock());
		onReversed(p, d, clock());
		expect(loadPolicies(p).style?.level).toBe("ask");
		expect(loadPolicies(p).style?.history).toHaveLength(2);
		onReversed(p, createDecision(p, draft("unknown"), clock()), clock());
		expect(loadPolicies(p).unknown).toBeUndefined();
	});

	describe("owner-correction lessons", () => {
		const reversed = (p: FactoryPaths, parks: string[]): Decision => {
			const d = createDecision(p, draft("style", { parks, question: "Q".repeat(500) }), clock());
			answerDecision(p, d.id, { option: "a", channel: "cli", at: "2026-03-01T00:00:00.000Z" });
			return reverseDecision(p, d.id, clock());
		};

		it("adds a triggered lesson built from the parked beats' titles", async () => {
			const p = await setup();
			addProposedBeats(p, [
				{
					id: "b1",
					title: "Refactor parser module, parser tests",
					task: "t",
					check: "true",
					checkFiles: [],
					deps: [],
				},
			]);
			const d = reversed(p, ["b1"]);
			onReversed(p, d, clock());
			const [entry] = loadLibrary(p);
			expect(entry).toMatchObject({
				id: `owner-correction-${d.id}`,
				rung: "lesson",
				trigger: ["refactor", "parser", "module", "tests"],
				evidence: [{ kind: "owner-correction", signature: d.id, beats: ["b1"] }],
			});
			expect(entry?.advice.startsWith("The owner reversed 'a' for a 'style' decision: QQQ")).toBe(true);
			expect(entry?.advice).toHaveLength("The owner reversed 'a' for a 'style' decision: ".length + 300);
		});

		it("never adds an always-loaded lesson and adds nothing without parked beats", async () => {
			const p = await setup();
			addProposedBeats(p, [{ id: "b1", title: "Fix it", task: "t", check: "true", checkFiles: [], deps: [] }]);
			onReversed(p, reversed(p, ["b1"]), clock());
			onReversed(p, reversed(p, []), clock());
			expect(loadLibrary(p)).toEqual([]);
			expect(readLedger(p).some((r) => r.type === "library" && r.event === "rejected")).toBe(true);
		});
	});
});
