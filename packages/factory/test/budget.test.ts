import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import { budgetStatus } from "../src/budget.ts";
import { defaultConfig, resolvePaths } from "../src/state.ts";
import type { FactoryConfig, LedgerRow, Usage } from "../src/types.ts";

const paths = resolvePaths(fs.mkdtempSync(path.join(os.tmpdir(), "factory-")));
const clock = { now: () => new Date("2026-03-04T10:00:00.000Z") };

const session = (usage: Usage, at = "2026-03-04T01:00:00.000Z"): LedgerRow => ({
	type: "attempt",
	at,
	cycleId: "c",
	beat: "b",
	phase: "green",
	attempt: 1,
	ok: true,
	usage,
	durationMs: 1,
	libraryLoaded: [],
});

function config(extra: Partial<FactoryConfig> = {}, assumed?: number): FactoryConfig {
	const base = defaultConfig();
	return {
		...base,
		spendCapUsdPerDay: 100,
		maxSessionsPerDay: 100,
		...extra,
		executor: { ...base.executor, assumedSessionCostUsd: assumed },
	};
}

describe("budgetStatus", () => {
	it("sums known costs for today only", () => {
		const s = budgetStatus(paths, config(), clock, [
			session({ costUsd: 0.5 }),
			session({ costUsd: 0.25 }),
			session({ costUsd: 9 }, "2026-03-03T23:59:00.000Z"),
		]);
		expect(s).toMatchObject({
			day: "2026-03-04",
			knownUsd: 0.75,
			unknownSessions: 0,
			chargedUsd: 0.75,
			sessions: 2,
			stop: null,
		});
	});

	it("charges unknown cost at the assumed rate", () => {
		const s = budgetStatus(paths, config({}, 2), clock, [session({}), session({ costUsd: null })]);
		expect(s.unknownSessions).toBe(2);
		expect(s.chargedUsd).toBe(4);
	});

	it("defaults the assumed rate to 1.0", () => {
		expect(budgetStatus(paths, config(), clock, [session({})]).chargedUsd).toBe(1);
	});

	it("treats an incomplete stream as unknown but keeps its known part", () => {
		const s = budgetStatus(paths, config({}, 1), clock, [session({ costUsd: 0.5, complete: false })]);
		expect(s.knownUsd).toBe(0.5);
		expect(s.unknownSessions).toBe(1);
		expect(s.chargedUsd).toBe(1.5);
	});

	it("charges unknown sessions at the most expensive known session when that is higher", () => {
		const s = budgetStatus(paths, config({}, 1), clock, [session({ costUsd: 3 }), session({})]);
		expect(s.chargedUsd).toBe(6);
	});

	it("stops at the spend cap, including pessimistic charges", () => {
		expect(budgetStatus(paths, config({ spendCapUsdPerDay: 1 }), clock, [session({ costUsd: 1 })]).stop).toBe(
			"spend-cap",
		);
		expect(budgetStatus(paths, config({ spendCapUsdPerDay: 1 }), clock, [session({})]).stop).toBe("spend-cap");
		expect(budgetStatus(paths, config({ spendCapUsdPerDay: 1 }), clock, [session({ costUsd: 0.9 })]).stop).toBeNull();
	});

	it("stops at the session cap and reports the spend cap first when both hold", () => {
		const rows = [session({ costUsd: 0.1 }), session({ costUsd: 0.1 })];
		expect(budgetStatus(paths, config({ maxSessionsPerDay: 2 }), clock, rows).stop).toBe("session-cap");
		expect(budgetStatus(paths, config({ maxSessionsPerDay: 2, spendCapUsdPerDay: 0.2 }), clock, rows).stop).toBe(
			"spend-cap",
		);
	});
});
