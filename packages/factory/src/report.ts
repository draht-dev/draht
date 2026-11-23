import * as fs from "node:fs";
import * as path from "node:path";
import { levelFor } from "./autonomy.ts";
import { budgetStatus } from "./budget.ts";
import { loadLibrary, overBudget } from "./library.ts";
import type { CompoundingMetrics } from "./metrics.ts";
import { compoundingMetrics } from "./metrics.ts";
import type { FactoryPaths } from "./state.ts";
import {
	loadBeatStates,
	loadConfig,
	loadDecisions,
	loadGraph,
	loadMarkers,
	loadPolicies,
	readLedger,
} from "./state.ts";
import type { Clock, LedgerRow, LibraryEntry, OutboundMessage, ReplayResult } from "./types.ts";

const DAY_MS = 24 * 60 * 60 * 1000;
const LIBRARY_ENTRY = "*library*";
const MIN_LIBRARY_MEASUREMENTS = 3;
const REPLAY_DETAIL = /with=(\d+)\/(\d+) without=(\d+)\/(\d+)/;

/** Model-produced text must not carry terminal escapes or control characters into a report. */
function clean(text: string): string {
	return text.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/g, "");
}

function oneLine(text: string): string {
	return clean(text).replace(/\s+/g, " ").trim();
}

function indented(text: string): string[] {
	return clean(text)
		.split("\n")
		.map((l) => `    ${l}`);
}

function fmt(v: number | null | undefined, digits = 2): string {
	if (v === null || v === undefined) return "n/a";
	return String(Number(v.toFixed(digits)));
}

function usd(v: number | null | undefined): string {
	return v === null || v === undefined ? "n/a" : `$${v.toFixed(4)}`;
}

function pct(v: number | null | undefined): string {
	return v === null || v === undefined ? "n/a" : `${(v * 100).toFixed(0)}%`;
}

function metricLine(
	label: string,
	cur: number | null,
	prev: number | null | undefined,
	f: (v: number | null) => string,
): string {
	return `- ${label}: ${f(cur)} (previous period: ${f(prev ?? null)})`;
}

type AttemptRow = Extract<LedgerRow, { type: "attempt" }>;
type LibraryRow = Extract<LedgerRow, { type: "library" }>;
type HypothesisRow = Extract<LedgerRow, { type: "hypothesis" }>;

function spendOf(rows: AttemptRow[]): { costUsd: number | null; sessions: number } {
	const known = rows.filter((r) => typeof r.usage.costUsd === "number");
	return {
		costUsd: known.length === 0 ? null : known.reduce((acc, r) => acc + (r.usage.costUsd as number), 0),
		sessions: rows.length,
	};
}

function replayText(label: string, r: ReplayResult): string {
	const side = (t: ReplayResult["withEntry"]) => `${t.passes}/${t.runs} passes, ${usd(t.costUsd)}`;
	return `${label}: with entry ${side(r.withEntry)}; without ${side(r.without)}; ${r.adopted ? "adopted" : "not adopted"}`;
}

function entryReplayLines(e: LibraryEntry, sinceIso: string): string[] {
	const lines: string[] = [];
	if (e.replay && e.replay.at >= sinceIso) lines.push(`- ${e.id}: ${replayText("replay", e.replay)}`);
	if (e.confirmation && e.confirmation.at >= sinceIso)
		lines.push(`- ${e.id}: ${replayText("held-out confirmation", e.confirmation)}`);
	return lines;
}

/** Whole-library replay rows: held-out beats with the library against an empty library. */
function libraryMeasurements(ledger: LedgerRow[]): Array<{ at: string; withPasses: number; withoutPasses: number }> {
	const out: Array<{ at: string; withPasses: number; withoutPasses: number }> = [];
	for (const r of ledger) {
		if (r.type !== "library" || r.entry !== LIBRARY_ENTRY || r.event !== "replay") continue;
		// A run cut short by the budget cap measures nothing.
		if (r.detail.includes("incomplete=")) continue;
		const m = REPLAY_DETAIL.exec(r.detail);
		if (m) out.push({ at: r.at, withPasses: Number(m[1]), withoutPasses: Number(m[3]) });
	}
	return out;
}

/** Builds the board report for the period since `since`, writes it to reportsDir, and returns it. */
export function buildReport(paths: FactoryPaths, opts: { since: Date; clock: Clock }): OutboundMessage {
	const { since, clock } = opts;
	const now = clock.now();
	const sinceIso = since.toISOString();
	const config = loadConfig(paths);
	const ledger = readLedger(paths);
	const markers = loadMarkers(paths);
	const specs = loadGraph(paths);
	const states = loadBeatStates(paths);
	const decisions = loadDecisions(paths);
	const library = loadLibrary(paths);
	const out: string[] = [];

	out.push("## 1. Markers", "");
	if (markers.length === 0) out.push("No markers configured.");
	else {
		out.push(
			"| Marker | Kind | Latest | At period start | Delta | Detectable change | Target | Note |",
			"|---|---|---|---|---|---|---|---|",
		);
		for (const m of markers) {
			const rows = ledger.filter(
				(r): r is Extract<LedgerRow, { type: "marker" }> => r.type === "marker" && r.marker === m.id,
			);
			const latest = rows[rows.length - 1];
			const before = [...rows].reverse().find((r) => r.at <= sinceIso && r.value !== null);
			const cur = latest?.value ?? null;
			const prev = before?.value ?? null;
			const delta = cur !== null && prev !== null ? cur - prev : null;
			const notes: string[] = [];
			if (latest && latest.value === null) notes.push(`measure failed: ${oneLine(latest.error ?? "unknown")}`);
			if (delta !== null && m.noiseBand !== undefined && Math.abs(delta) < m.noiseBand)
				notes.push("within noise band");
			if (m.kind === "business") notes.push(`lag ${m.lagDays ?? 0}d`);
			const unit = m.unit ? ` ${m.unit}` : "";
			const deltaText = delta === null ? "n/a" : `${delta > 0 ? "+" : ""}${fmt(delta)}`;
			const detectable =
				m.kind !== "business" ? "-" : m.noiseBand === undefined ? "no noise band set" : `±${m.noiseBand}`;
			const target = m.target === undefined ? "-" : `${m.direction} to ${m.target}`;
			out.push(
				`| ${m.id} | ${m.kind} | ${cur === null ? "n/a" : fmt(cur) + unit} | ${prev === null ? "n/a" : fmt(prev) + unit} | ${deltaText} | ${detectable} | ${target} | ${notes.join("; ")} |`,
			);
		}
	}

	out.push("", "## 2. Shipped", "");
	const shipped = specs.filter((b) => {
		const s = states.get(b.id);
		return s?.status === "done" && s.completedAt !== undefined && s.completedAt >= sinceIso;
	});
	if (shipped.length === 0) out.push("Nothing shipped in this period.");
	for (const b of shipped) {
		const s = states.get(b.id);
		out.push(`- ${b.id}: ${oneLine(b.title)}${s?.mergedCommit ? ` (${s.mergedCommit.slice(0, 8)})` : ""}`);
	}

	out.push("", "## 3. Blocked", "");
	const parked = specs.filter((b) => states.get(b.id)?.status === "parked");
	if (parked.length === 0) out.push("No parked beats.");
	for (const b of parked) {
		const by = states.get(b.id)?.parkedBy;
		const d = decisions.find((x) => x.id === by);
		out.push(
			`- ${b.id}: ${oneLine(b.title)} - parked by ${by ?? "unknown"}${d ? `: ${oneLine(d.question.split("\n")[0] ?? "")}` : ""}`,
		);
	}

	out.push("", "## 4. Decisions needed", "");
	const open = decisions.filter((d) => !d.answer);
	if (open.length === 0) out.push("No open decisions.");
	for (const d of open) {
		out.push(
			`- ${d.id} [${oneLine(d.class)}]:`,
			...indented(d.question),
			`  - unblocks: ${d.parks.length === 0 ? "nothing parked" : d.parks.map(oneLine).join(", ")}`,
			`  - options: ${d.options.map((o) => oneLine(o.id)).join(", ")}`,
			`  - recommendation: ${d.recommendation ?? "none"}`,
			`  - reply: /decide ${d.id} ${d.recommendation ?? "<option>"}`,
		);
	}

	out.push("", "## 5. Decided under policy", "");
	const policies = loadPolicies(paths);
	const byPolicy = decisions
		.filter((d) => d.answer?.byPolicy === true && d.answer.at >= sinceIso)
		.map((d) => ({ d, level: levelFor(policies, d.class) }))
		.filter((x) => x.level !== "silent");
	if (byPolicy.length === 0) out.push("No decisions were applied under policy in this period.");
	for (const { d, level } of byPolicy) {
		out.push(
			`- ${d.id} [${oneLine(d.class)}] option ${oneLine(d.answer?.option ?? "")} applied at level ${level}: ${oneLine(d.question.split("\n")[0] ?? "")}`,
		);
	}

	out.push("", "## 6. What the factory learned", "");
	const lib = ledger.filter((r): r is LibraryRow => r.type === "library" && r.at >= sinceIso && r.event !== "replay");
	const replayLines = library.flatMap((e) => entryReplayLines(e, sinceIso));
	if (lib.length === 0 && replayLines.length === 0) out.push("No library changes in this period.");
	for (const r of lib) out.push(`- ${r.event} ${oneLine(r.entry)}: ${oneLine(r.detail)}`);
	out.push(...replayLines);

	out.push("", "## 7. Compounding", "");
	const periodDays = Math.max(1, Math.ceil((now.getTime() - since.getTime()) / DAY_MS));
	const m: CompoundingMetrics = compoundingMetrics(ledger, decisions, library, clock, periodDays);
	const p = m.previous;
	out.push(
		`Period: ${m.periodDays} day(s)`,
		metricLine("Beats shipped", m.beatsShipped, p?.beatsShipped, (v) => fmt(v)),
		metricLine("Cost per shipped beat", m.costPerShippedBeatUsd, p?.costPerShippedBeatUsd, usd),
		metricLine("Attempts per shipped beat", m.attemptsPerShippedBeat, p?.attemptsPerShippedBeat, (v) => fmt(v)),
		metricLine("First-attempt pass rate", m.firstAttemptPassRate, p?.firstAttemptPassRate, pct),
		metricLine("Decisions per shipped beat", m.decisionsPerShippedBeat, p?.decisionsPerShippedBeat, (v) => fmt(v)),
		metricLine("Reversal rate", m.reversalRate, p?.reversalRate, pct),
		metricLine("Choice agreement", m.choiceAgreement, p?.choiceAgreement, pct),
		metricLine("Hypothesis hit rate", m.hypothesisHitRate, p?.hypothesisHitRate, pct),
		`- Library: ${m.library.active} active, ${m.library.retired} retired, ${m.library.adoptedThisPeriod} adopted and ${m.library.rejectedThisPeriod} rejected this period`,
	);
	const measured = libraryMeasurements(ledger);
	const latestMeasured = measured[measured.length - 1];
	if (!latestMeasured) out.push("- Held-out library test (library vs empty library): not measured yet");
	else {
		out.push(
			`- Held-out library test (library vs empty library), latest ${latestMeasured.at}: ${latestMeasured.withPasses} passes with the library, ${latestMeasured.withoutPasses} without (${measured.length} measurement(s))`,
		);
		if (measured.length >= MIN_LIBRARY_MEASUREMENTS && latestMeasured.withPasses <= latestMeasured.withoutPasses)
			out.push("- The library is not improving held-out results.");
	}
	const over = overBudget(library, config.alwaysLoadedBudgetBytes);
	if (over.length > 0)
		out.push(
			`- Over the always-loaded budget of ${config.alwaysLoadedBudgetBytes} bytes: ${over.map(oneLine).join(", ")}`,
		);

	out.push("", "## 8. Hypotheses", "");
	const hyp = ledger.filter((r): r is HypothesisRow => r.type === "hypothesis" && r.at >= sinceIso);
	if (hyp.length === 0) out.push("No hypotheses scored in this period.");
	for (const r of hyp) {
		const caveats: string[] = [];
		if (r.outcome !== "inconclusive") caveats.push("no experiment: moved after the change, cause not established");
		const marker = markers.find((x) => x.id === r.marker);
		if (marker?.kind === "business") {
			caveats.push(
				marker.noiseBand === undefined
					? "no noise band set: any change may be noise"
					: `changes smaller than ±${marker.noiseBand} are not distinguishable from noise`,
			);
		}
		out.push(
			`- ${r.beat} on ${r.marker}: ${r.outcome} (${fmt(r.before)} -> ${fmt(r.after)})${caveats.length > 0 ? `; ${caveats.join("; ")}` : ""}`,
		);
	}

	out.push("", "## 9. Guard breaches", "");
	const guardIds = new Set(markers.flatMap((x) => x.guards ?? []));
	const breaches = hyp.filter((r) => guardIds.has(r.marker) && r.outcome === "miss");
	const openBreaches = open.filter((d) => d.class === "guard-breach");
	if (breaches.length === 0 && openBreaches.length === 0) out.push("No guard breaches.");
	for (const r of breaches) out.push(`- ${r.beat} on guard ${r.marker}: miss (${fmt(r.before)} -> ${fmt(r.after)})`);
	for (const d of openBreaches) out.push(`- open decision ${d.id}: ${oneLine(d.question.split("\n")[0] ?? "")}`);

	out.push("", "## 10. Spend", "");
	const attempts = ledger.filter((r): r is AttemptRow => r.type === "attempt");
	const today = now.toISOString().slice(0, 10);
	const todaySpend = spendOf(attempts.filter((r) => r.at.slice(0, 10) === today));
	const periodSpend = spendOf(attempts.filter((r) => r.at >= sinceIso));
	const budget = budgetStatus(paths, config, clock, ledger);
	out.push(
		`- Today: ${usd(todaySpend.costUsd)} over ${todaySpend.sessions} session(s)`,
		`- Period: ${usd(periodSpend.costUsd)} over ${periodSpend.sessions} session(s)`,
		`- Cap today (UTC ${budget.day}): ${usd(budget.chargedUsd)} charged of ${usd(config.spendCapUsdPerDay)} (${usd(budget.knownUsd)} reported, ${budget.unknownSessions} session(s) with unknown cost charged at an assumed rate)`,
		`- Sessions today: ${budget.sessions} of ${config.maxSessionsPerDay}`,
	);

	const title = `Factory report ${now.toISOString().slice(0, 10)}`;
	const body = `# ${title}\n\n${out.join("\n")}\n`;
	fs.mkdirSync(paths.reportsDir, { recursive: true });
	fs.writeFileSync(path.join(paths.reportsDir, `${now.toISOString().replace(/:/g, "-")}.md`), body);
	return { kind: "report", title, body };
}
