import { describe, expect, it } from "vitest";
import { compoundingMetrics } from "../src/metrics.ts";
import type { Decision, LedgerRow, LibraryEntry } from "../src/types.ts";

const now = { now: () => new Date("2026-03-15T00:00:00.000Z") };

const attempt = (
	at: string,
	beat: string,
	phase: "green" | "red" | "reflect" | "replay",
	ok: boolean,
	costUsd?: number | null,
	attemptNo = 1,
	complete?: boolean,
): LedgerRow => ({
	type: "attempt",
	at,
	cycleId: "c",
	beat,
	phase,
	attempt: attemptNo,
	ok,
	usage: costUsd === undefined ? {} : { costUsd, ...(complete === undefined ? {} : { complete }) },
	durationMs: 1,
	libraryLoaded: [],
});
const done = (at: string, beat: string): LedgerRow => ({
	type: "beat-status",
	at,
	cycleId: "c",
	beat,
	from: "leased",
	to: "done",
	reason: "",
});
const lib = (at: string, event: "promoted" | "adopted" | "rejected" | "added"): LedgerRow => ({
	type: "library",
	at,
	entry: "e",
	event,
	detail: "",
});
const hyp = (at: string, outcome: "hit" | "miss" | "inconclusive"): LedgerRow => ({
	type: "hypothesis",
	at,
	beat: "b",
	marker: "m",
	outcome,
	before: 1,
	after: 2,
});

const decision = (id: string, createdAt: string, extra: Partial<Decision> = {}): Decision => ({
	id,
	class: "style",
	question: "q",
	context: "",
	options: [
		{ id: "a", label: "A" },
		{ id: "b", label: "B" },
	],
	parks: [],
	createdAt,
	...extra,
});

describe("compoundingMetrics", () => {
	// Period (2026-03-08, 03-15]; previous (2026-03-01, 03-08].
	const ledger: LedgerRow[] = [
		attempt("2026-03-09T00:00:00Z", "b1", "green", true, 0.5),
		attempt("2026-03-09T01:00:00Z", "b1", "reflect", true, 0.25),
		done("2026-03-09T02:00:00Z", "b1"),
		attempt("2026-03-10T00:00:00Z", "b2", "red", true, 0.2, 1),
		attempt("2026-03-10T01:00:00Z", "b2", "green", false, 1, 1),
		attempt("2026-03-10T02:00:00Z", "b2", "green", true, 0.3, 2),
		done("2026-03-10T03:00:00Z", "b2"),
		attempt("2026-03-12T00:00:00Z", "b3", "green", false, 0.1),
		hyp("2026-03-11T00:00:00Z", "hit"),
		hyp("2026-03-11T01:00:00Z", "miss"),
		hyp("2026-03-11T02:00:00Z", "hit"),
		hyp("2026-03-11T03:00:00Z", "inconclusive"),
		lib("2026-03-12T00:00:00Z", "promoted"),
		lib("2026-03-12T01:00:00Z", "adopted"),
		lib("2026-03-12T02:00:00Z", "rejected"),
		lib("2026-03-12T03:00:00Z", "added"),
		// previous window
		attempt("2026-03-02T00:00:00Z", "p1", "green", false),
		attempt("2026-03-02T01:00:00Z", "p1", "green", true),
		done("2026-03-02T02:00:00Z", "p1"),
		// outside both windows
		done("2026-02-01T00:00:00Z", "old"),
	];
	const decisions: Decision[] = [
		decision("d1", "2026-03-09T00:00:00Z", {
			factoryChoice: "a",
			answer: { option: "a", channel: "cli", at: "2026-03-09T01:00:00Z" },
		}),
		decision("d2", "2026-03-10T00:00:00Z", {
			factoryChoice: "a",
			answer: { option: "b", channel: "cli", at: "2026-03-10T01:00:00Z" },
			reversedAt: "2026-03-11T00:00:00Z",
		}),
		decision("d3", "2026-03-11T00:00:00Z", {
			factoryChoice: "a",
			answer: { option: "a", channel: "policy", at: "2026-03-11T00:00:00Z", byPolicy: true },
		}),
		decision("d4", "2026-03-12T00:00:00Z"),
		decision("d5", "2026-03-02T00:00:00Z", { answer: { option: "a", channel: "cli", at: "2026-03-02T01:00:00Z" } }),
	];
	const entries = [
		{ id: "x", retiredAt: undefined },
		{ id: "y", retiredAt: "2026-03-01T00:00:00Z" },
		{ id: "z" },
	] as LibraryEntry[];

	it("computes the current window", () => {
		const m = compoundingMetrics(ledger, decisions, entries, now, 7);
		expect(m.beatsShipped).toBe(2);
		expect(m.costPerShippedBeatUsd).toBeCloseTo((0.5 + 0.25 + 0.2 + 1 + 0.3 + 0.1) / 2);
		expect(m.knownCostUsd).toBeCloseTo(2.35);
		expect(m.unknownCostSessions).toBe(0);
		// Distinct (beat, attempt) pairs: b1/1, b2/1, b2/2, b3/1; the red and first green of b2 share attempt 1.
		expect(m.attemptsPerShippedBeat).toBe(4 / 2);
		// Green rows with attempt 1: b1 pass, b2 fail, b3 fail.
		expect(m.firstAttemptPassRate).toBeCloseTo(1 / 3);
		expect(m.decisionsPerShippedBeat).toBe(3 / 2);
		expect(m.reversalRate).toBe(1 / 3);
		expect(m.choiceAgreement).toBe(1 / 2);
		expect(m.hypothesisHitRate).toBe(2 / 3);
		expect(m.library).toEqual({ active: 2, retired: 1, adoptedThisPeriod: 2, rejectedThisPeriod: 1 });
	});

	it("does not merge attempts of different cycles for the same beat", () => {
		const inCycle = (cycleId: string, at: string): LedgerRow =>
			({ ...(attempt(at, "r", "green", false) as object), cycleId }) as LedgerRow;
		const rows = [
			inCycle("c1", "2026-03-09T00:00:00Z"),
			inCycle("c2", "2026-03-10T00:00:00Z"),
			done("2026-03-10T01:00:00Z", "r"),
		];
		expect(compoundingMetrics(rows, [], [], now, 7).attemptsPerShippedBeat).toBe(2);
	});

	it("computes the previous window with nulls where there is no data", () => {
		const prev = compoundingMetrics(ledger, decisions, entries, now, 7).previous;
		expect(prev?.beatsShipped).toBe(1);
		expect(prev?.costPerShippedBeatUsd).toBeNull();
		expect(prev?.unknownCostSessions).toBe(2);
		expect(prev?.attemptsPerShippedBeat).toBe(1);
		expect(prev?.firstAttemptPassRate).toBe(0);
		expect(prev?.decisionsPerShippedBeat).toBe(1);
		expect(prev?.choiceAgreement).toBeNull();
		expect(prev?.hypothesisHitRate).toBeNull();
	});

	it("counts a retry that is logged twice for the same attempt once, and ignores later attempts for first-pass", () => {
		const rows = [
			attempt("2026-03-09T00:00:00Z", "x", "green", false, 0.1, 1),
			attempt("2026-03-09T00:01:00Z", "x", "green", false, 0.1, 1),
			attempt("2026-03-09T00:02:00Z", "x", "green", true, 0.1, 2),
			done("2026-03-09T00:03:00Z", "x"),
		];
		const m = compoundingMetrics(rows, [], [], now, 7);
		expect(m.attemptsPerShippedBeat).toBe(2);
		expect(m.firstAttemptPassRate).toBe(0);
	});

	it("does not treat unknown cost as zero", () => {
		const rows = [
			attempt("2026-03-09T00:00:00Z", "x", "green", true, 0.5),
			attempt("2026-03-09T00:01:00Z", "x", "reflect", true, null),
			attempt("2026-03-09T00:02:00Z", "x", "replay", true, 0.5, 1, false),
			attempt("2026-03-09T00:03:00Z", "x", "replay", true),
			done("2026-03-09T00:04:00Z", "x"),
		];
		const m = compoundingMetrics(rows, [], [], now, 7);
		expect(m.costPerShippedBeatUsd).toBeNull();
		expect(m.knownCostUsd).toBeCloseTo(1);
		expect(m.unknownCostSessions).toBe(3);
		const known = compoundingMetrics(rows.slice(0, 1).concat(rows.slice(4)), [], [], now, 7);
		expect(known.costPerShippedBeatUsd).toBeCloseTo(0.5);
		expect(known.unknownCostSessions).toBe(0);
	});

	it("returns nulls everywhere for an empty history", () => {
		const m = compoundingMetrics([], [], [], now, 7);
		expect(m).toMatchObject({
			beatsShipped: 0,
			costPerShippedBeatUsd: null,
			attemptsPerShippedBeat: null,
			firstAttemptPassRate: null,
			decisionsPerShippedBeat: null,
			reversalRate: null,
			choiceAgreement: null,
			hypothesisHitRate: null,
		});
	});
});
