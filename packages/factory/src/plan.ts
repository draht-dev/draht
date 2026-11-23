// Spec -> proposed beats.
import * as fs from "node:fs";
import * as path from "node:path";
import { budgetStatus } from "./budget.ts";
import { withGuard } from "./guard.ts";
import type { FactoryPaths } from "./state.ts";
import { appendLedger, loadBeatStates, loadConfig, loadGraph, loadMarkers, sanitizeTitle } from "./state.ts";
import type { BeatSpec, Clock, Direction, Executor, Hypothesis, OutboundMessage } from "./types.ts";

const ID_PATTERN = /^[a-z0-9][a-z0-9-]*$/;
const MAX_BEATS = 5;

function isObject(v: unknown): v is Record<string, unknown> {
	return typeof v === "object" && v !== null && !Array.isArray(v);
}

function isNonEmptyString(v: unknown): v is string {
	return typeof v === "string" && v.trim().length > 0;
}

function lastJsonBlock(text: string): unknown[] | null {
	const blocks = [...text.matchAll(/```json[^\S\n]*\n([\s\S]*?)```/g)];
	const last = blocks[blocks.length - 1];
	if (!last) return null;
	try {
		const parsed: unknown = JSON.parse(last[1]);
		return Array.isArray(parsed) ? parsed : null;
	} catch {
		return null;
	}
}

function safeRelative(p: unknown): p is string {
	return isNonEmptyString(p) && !p.startsWith("/") && !/^[A-Za-z]:/.test(p) && !p.split(/[\\/]/).includes("..");
}

function toBeat(raw: unknown, taken: Set<string>, markerIds: Set<string>): BeatSpec | null {
	if (!isObject(raw)) return null;
	const { id, title, task, check, checkFiles, deps, hypothesis } = raw;
	if (typeof id !== "string" || !ID_PATTERN.test(id) || taken.has(id)) return null;
	if (!isNonEmptyString(title) || !isNonEmptyString(task) || !isNonEmptyString(check)) return null;
	if (!Array.isArray(checkFiles) || checkFiles.length === 0 || !checkFiles.every(safeRelative)) return null;
	if (!Array.isArray(deps) || !deps.every((d): d is string => typeof d === "string" && taken.has(d))) return null;
	const beat: BeatSpec = {
		id,
		title: sanitizeTitle(title),
		task,
		check,
		checkFiles: checkFiles as string[],
		deps: deps as string[],
	};
	if (hypothesis !== undefined && hypothesis !== null) {
		if (!isObject(hypothesis)) return null;
		const { marker, direction, size } = hypothesis;
		if (typeof marker !== "string" || !markerIds.has(marker)) return null;
		if (direction !== "up" && direction !== "down") return null;
		const h: Hypothesis = { marker, direction: direction as Direction };
		if (typeof size === "number" && Number.isFinite(size)) h.size = size;
		beat.hypothesis = h;
	}
	return beat;
}

export async function planBeats(opts: {
	paths: FactoryPaths;
	executor: Executor;
	clock: Clock;
	workdir: string;
	timeoutMs: number;
	/** Delivers a tamper alert. */
	notify?: (msg: OutboundMessage) => Promise<void>;
}): Promise<BeatSpec[]> {
	const { paths, executor, clock, workdir, timeoutMs } = opts;
	const spec = fs.existsSync(paths.spec) ? fs.readFileSync(paths.spec, "utf8") : "";
	const beats = loadGraph(paths);
	const states = loadBeatStates(paths);
	const markers = loadMarkers(paths);
	const existing = beats.map((b) => `- ${b.id}: ${b.title} [${states.get(b.id)?.status ?? "pending"}]`).join("\n");
	const markerLines = markers
		.map((m) => `- ${m.id} (${m.kind}, ${m.direction}, target ${m.target ?? "none"})`)
		.join("\n");

	const task = [
		"Plan the next beats for this project. Do not edit any files.",
		"",
		"## Spec",
		spec,
		"",
		"## Existing beats",
		existing || "(none)",
		"",
		"## Markers",
		markerLines || "(none)",
		"",
		"## Instructions",
		`- Propose at most ${MAX_BEATS} next beats; each beat is the smallest shippable change.`,
		"- Each beat has a shell `check` that exits non-zero now and zero once the beat is done.",
		"- `checkFiles` lists the test files (relative paths) the check relies on; they are written in a separate red step.",
		"- For business markers, set `hypothesis` as {marker, direction} naming the marker the beat should move.",
		"- Do not edit any files.",
		"- Answer with one fenced ```json array of {id,title,task,check,checkFiles,deps,hypothesis?}.",
		"  ids match /^[a-z0-9][a-z0-9-]*$/; deps reference existing beat ids or earlier beats in your array.",
	].join("\n");

	// Spend and session caps apply to every session, including the planner.
	const config = loadConfig(paths);
	if (budgetStatus(paths, config, clock).stop) return [];
	const result = await withGuard(
		paths,
		config,
		"planning",
		(signal) => executor.run({ workdir, task, skills: [], appendSystemPrompt: "", timeoutMs, signal }),
		{ clock, notify: opts.notify, usageOf: (r) => r.usage, workdir },
	);
	appendLedger(paths, {
		type: "attempt",
		at: clock.now().toISOString(),
		cycleId: "plan",
		beat: "-",
		phase: "plan",
		attempt: 1,
		ok: !result.error,
		failure: result.error ? `plan:exec:${result.error.slice(0, 100)}` : undefined,
		usage: result.usage,
		toolCalls: result.toolCalls,
		durationMs: result.durationMs,
		libraryLoaded: [],
	});

	const raw = lastJsonBlock(result.finalText);
	if (!raw) return [];
	const taken = new Set(beats.map((b) => b.id));
	const markerIds = new Set(markers.map((m) => m.id));
	const claimed = new Set(beats.flatMap((b) => b.checkFiles.map((f) => path.posix.normalize(f))));
	const out: BeatSpec[] = [];
	for (const item of raw) {
		if (out.length >= MAX_BEATS) break;
		const beat = toBeat(item, taken, markerIds);
		if (!beat) continue;
		// Two beats sharing a check file would let one beat's red step rewrite the other's check.
		const files = beat.checkFiles.map((f) => path.posix.normalize(f));
		if (files.some((f) => claimed.has(f))) continue;
		for (const f of files) claimed.add(f);
		taken.add(beat.id);
		out.push(beat);
	}
	return out;
}
