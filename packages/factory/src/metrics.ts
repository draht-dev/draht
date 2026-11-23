import type { Clock, Decision, LedgerRow, LibraryEntry } from "./types.ts";

export interface CompoundingMetrics {
	periodDays: number;
	beatsShipped: number;
	/** Null when any session in the window has unknown cost: a partial sum would understate the real figure. */
	costPerShippedBeatUsd: number | null;
	/** Sum of the costs sessions in the window reported. */
	knownCostUsd: number;
	/** Sessions in the window that reported no cost or an incomplete stream. */
	unknownCostSessions: number;
	attemptsPerShippedBeat: number | null;
	firstAttemptPassRate: number | null;
	decisionsPerShippedBeat: number | null;
	reversalRate: number | null;
	/** Agreement between factoryChoice and the owner's answer, over answered decisions with a factoryChoice. */
	choiceAgreement: number | null;
	hypothesisHitRate: number | null;
	library: { active: number; retired: number; adoptedThisPeriod: number; rejectedThisPeriod: number };
	/** Same numbers for the preceding period of equal length, for trend. */
	previous?: Omit<CompoundingMetrics, "previous" | "library">;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function ratio(num: number, den: number): number | null {
	return den === 0 ? null : num / den;
}

function windowMetrics(
	ledger: LedgerRow[],
	decisions: Decision[],
	startMs: number,
	endMs: number,
	periodDays: number,
): Omit<CompoundingMetrics, "previous" | "library"> {
	const inWindow = (iso: string | undefined): boolean => {
		if (!iso) return false;
		const t = Date.parse(iso);
		return t > startMs && t <= endMs;
	};
	const rows = ledger.filter((r) => inWindow(r.at));
	const shipped = rows.filter((r) => r.type === "beat-status" && r.to === "done").length;

	let cost = 0;
	let sessions = 0;
	let unknownCostSessions = 0;
	const loopAttempts = new Set<string>();
	const firstGreen = new Map<string, boolean>();
	let hits = 0;
	let misses = 0;
	for (const r of rows) {
		if (r.type === "attempt") {
			sessions++;
			const known = typeof r.usage.costUsd === "number" && Number.isFinite(r.usage.costUsd);
			if (known) cost += r.usage.costUsd as number;
			if (!known || r.usage.complete === false) unknownCostSessions++;
			if (r.phase === "green" || r.phase === "red")
				loopAttempts.add(`${r.beat}\u0000${r.cycleId}\u0000${r.attempt}`);
			if (r.phase === "green" && r.attempt === 1 && !firstGreen.has(r.beat)) firstGreen.set(r.beat, r.ok);
		} else if (r.type === "hypothesis") {
			if (r.outcome === "hit") hits++;
			else if (r.outcome === "miss") misses++;
		}
	}

	const created = decisions.filter((d) => inWindow(d.createdAt) && !d.answer?.byPolicy).length;
	const answered = decisions.filter((d) => d.answer && inWindow(d.answer.at));
	const reversed = answered.filter((d) => d.reversedAt).length;
	const ownerChosen = answered.filter((d) => !d.answer?.byPolicy && d.factoryChoice !== undefined);
	const agreed = ownerChosen.filter((d) => d.answer?.option === d.factoryChoice).length;

	return {
		periodDays,
		beatsShipped: shipped,
		costPerShippedBeatUsd: sessions > 0 && unknownCostSessions === 0 ? ratio(cost, shipped) : null,
		knownCostUsd: cost,
		unknownCostSessions,
		attemptsPerShippedBeat: ratio(loopAttempts.size, shipped),
		firstAttemptPassRate: ratio([...firstGreen.values()].filter(Boolean).length, firstGreen.size),
		decisionsPerShippedBeat: ratio(created, shipped),
		reversalRate: ratio(reversed, answered.length),
		choiceAgreement: ratio(agreed, ownerChosen.length),
		hypothesisHitRate: ratio(hits, hits + misses),
	};
}

export function compoundingMetrics(
	ledger: LedgerRow[],
	decisions: Decision[],
	library: LibraryEntry[],
	clock: Clock,
	periodDays: number,
): CompoundingMetrics {
	const end = clock.now().getTime();
	const start = end - periodDays * DAY_MS;
	const current = windowMetrics(ledger, decisions, start, end, periodDays);
	const previous = windowMetrics(ledger, decisions, start - periodDays * DAY_MS, start, periodDays);
	const libEvents = ledger.flatMap((r) =>
		r.type === "library" && Date.parse(r.at) > start && Date.parse(r.at) <= end ? [r.event] : [],
	);
	return {
		...current,
		library: {
			active: library.filter((e) => !e.retiredAt).length,
			retired: library.filter((e) => e.retiredAt).length,
			adoptedThisPeriod: libEvents.filter((e) => e === "promoted" || e === "adopted").length,
			rejectedThisPeriod: libEvents.filter((e) => e === "rejected").length,
		},
		previous,
	};
}
