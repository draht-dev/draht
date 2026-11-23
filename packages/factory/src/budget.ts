import type { FactoryPaths } from "./state.ts";
import { readLedger } from "./state.ts";
import type { Clock, FactoryConfig, LedgerRow } from "./types.ts";

export interface BudgetStatus {
	/** UTC day the numbers cover, YYYY-MM-DD. */
	day: string;
	/** Reported cost of today's sessions. */
	knownUsd: number;
	/** Sessions today that reported no cost or an incomplete stream. */
	unknownSessions: number;
	/** knownUsd plus unknownSessions charged at max(assumedSessionCostUsd, most expensive known session today). */
	chargedUsd: number;
	sessions: number;
	stop: null | "spend-cap" | "session-cap";
}

type AttemptRow = Extract<LedgerRow, { type: "attempt" }>;

/**
 * Spend and session accounting shared by every caller that starts a session (cycle, plan, reflect, replay, improve).
 * Unknown cost is charged pessimistically: a session that hides its cost must not be free against the cap.
 */
export function budgetStatus(
	paths: FactoryPaths,
	config: FactoryConfig,
	clock: Clock,
	ledger: LedgerRow[] = readLedger(paths),
): BudgetStatus {
	const day = clock.now().toISOString().slice(0, 10);
	const today = ledger.filter((r): r is AttemptRow => r.type === "attempt" && r.at.slice(0, 10) === day);
	let knownUsd = 0;
	let maxKnown = 0;
	let unknownSessions = 0;
	for (const row of today) {
		const cost = row.usage.costUsd;
		if (typeof cost === "number" && Number.isFinite(cost)) {
			knownUsd += cost;
			maxKnown = Math.max(maxKnown, cost);
			if (row.usage.complete === false) unknownSessions++;
		} else {
			unknownSessions++;
		}
	}
	const assumed = Math.max(config.executor.assumedSessionCostUsd ?? 1, maxKnown);
	const chargedUsd = knownUsd + unknownSessions * assumed;
	const sessions = today.length;
	let stop: BudgetStatus["stop"] = null;
	if (chargedUsd >= config.spendCapUsdPerDay) stop = "spend-cap";
	else if (sessions >= config.maxSessionsPerDay) stop = "session-cap";
	return { day, knownUsd, unknownSessions, chargedUsd, sessions, stop };
}
