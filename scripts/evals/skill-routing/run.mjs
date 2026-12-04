#!/usr/bin/env node
// Skill-routing eval: for each prompt in cases.jsonl, start a fresh Claude Code
// session in a throwaway fixture repo with only this checkout's draht plugin
// loaded, and record which draht skills the session loads in its first turns.
// Grading is code-only: the loaded set must equal {expected} (or be empty).
//
//   node scripts/evals/skill-routing/run.mjs --model claude-sonnet-5-5 [--reps 3]
//   node scripts/evals/skill-routing/run.mjs --mock oracle     # no model calls
//
// Every non-mock run spends real tokens on the caller's Claude account.
import { spawn } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { writeFixture } from "./fixture.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "../../..");

function parseArgs(argv) {
	const args = { model: null, variant: "baseline", reps: 3, concurrency: 4, maxTurns: 4, timeoutS: 300, only: null, mock: null, out: null, pluginDir: join(ROOT, "packages/draht-claude") };
	for (let i = 0; i < argv.length; i++) {
		const a = argv[i];
		if (a === "--model") args.model = argv[++i];
		else if (a === "--variant") args.variant = argv[++i];
		else if (a === "--reps") args.reps = Number(argv[++i]);
		else if (a === "--concurrency") args.concurrency = Number(argv[++i]);
		else if (a === "--max-turns") args.maxTurns = Number(argv[++i]);
		else if (a === "--timeout-s") args.timeoutS = Number(argv[++i]);
		else if (a === "--only") args.only = new Set(argv[++i].split(","));
		else if (a === "--mock") args.mock = argv[++i];
		else if (a === "--out") args.out = resolve(argv[++i]);
		else if (a === "--plugin-dir") args.pluginDir = resolve(argv[++i]);
		else throw new Error(`unknown argument: ${a}`);
	}
	if (!args.mock && !args.model) throw new Error("--model <full model id> is required (or --mock oracle|null|all)");
	if (!/^(baseline|v\d+)$/.test(args.variant)) throw new Error("--variant must be baseline or v<N>");
	const flow = args.mock ? `skill-routing-mock-${args.mock}` : `skill-routing-${args.model}`;
	args.out ??= join(ROOT, ".claude/hillclimb", flow);
	return args;
}

/** Skills the model may load on its own: SKILL.md without disable-model-invocation. */
export function invocableSkills(pluginDir) {
	const dir = join(pluginDir, "skills");
	return readdirSync(dir)
		.filter((name) => existsSync(join(dir, name, "SKILL.md")))
		.filter((name) => !/^disable-model-invocation: true\s*$/m.test(readFileSync(join(dir, name, "SKILL.md"), "utf8").split("\n---")[0]))
		.sort();
}

export function loadCases() {
	return readFileSync(join(HERE, "cases.jsonl"), "utf8")
		.split("\n")
		.filter(Boolean)
		.map((line) => JSON.parse(line));
}

/** Grade one session from the set of draht skills it loaded. */
export function gradeCase(testCase, loaded) {
	const extra = loaded.filter((name) => name !== testCase.expected);
	const grade = { correct: 0, quiet: extra.length === 0 ? 1 : 0 };
	if (testCase.expected === null) {
		grade.correct = loaded.length === 0 ? 1 : 0;
	} else {
		grade.hit = loaded.includes(testCase.expected) ? 1 : 0;
		grade.correct = grade.hit === 1 && extra.length === 0 ? 1 : 0;
	}
	return grade;
}

function mockEvents(testCase, mode, skills) {
	const loaded = mode === "oracle" ? (testCase.expected ? [testCase.expected] : []) : mode === "all" ? skills : [];
	return {
		init: { model: `mock-${mode}`, plugins: [{ name: "draht", source: "draht@inline" }] },
		toolCalls: loaded.map((name) => ({ name: "Skill", input: { skill: `draht:${name}` } })),
		texts: [],
		result: { subtype: "success", num_turns: 1, total_cost_usd: 0, usage: { input_tokens: 0, output_tokens: 0 } },
	};
}

function runClaude(testCase, args) {
	return new Promise((resolveRun) => {
		const cwd = mkdtempSync(join(tmpdir(), "draht-routing-"));
		writeFixture(cwd);
		const started = Date.now();
		const child = spawn(
			"claude",
			["-p", "--model", args.model, "--plugin-dir", args.pluginDir, "--setting-sources", "project,local", "--strict-mcp-config", "--no-session-persistence", "--max-turns", String(args.maxTurns), "--output-format", "stream-json", "--verbose", testCase.prompt],
			{ cwd, stdio: ["ignore", "pipe", "pipe"] },
		);
		let out = "";
		let err = "";
		let timedOut = false;
		const timer = setTimeout(() => {
			timedOut = true;
			child.kill("SIGKILL");
		}, args.timeoutS * 1000);
		child.stdout.on("data", (chunk) => {
			out += chunk;
		});
		child.stderr.on("data", (chunk) => {
			err += chunk;
		});
		child.on("close", (code) => {
			clearTimeout(timer);
			rmSync(cwd, { recursive: true, force: true });
			const events = { init: null, toolCalls: [], texts: [], result: null };
			for (const line of out.split("\n")) {
				if (!line.startsWith("{")) continue;
				let row;
				try {
					row = JSON.parse(line);
				} catch {
					continue;
				}
				if (row.type === "system" && row.subtype === "init") events.init = row;
				if (row.type === "result") events.result = row;
				if (row.type === "assistant") {
					for (const block of row.message?.content ?? []) {
						if (block.type === "tool_use") events.toolCalls.push({ name: block.name, input: block.input });
						if (block.type === "text" && block.text.trim()) events.texts.push(block.text);
					}
				}
			}
			resolveRun({ events, code, timedOut, stderr: err.slice(-2000), latencyS: (Date.now() - started) / 1000 });
		});
	});
}

/** Classify a finished session; returns { error } for attempts that must not be scored. */
function classify(run, args) {
	if (run.timedOut) return { error: "timeout" };
	const { init, result } = run.events;
	if (!init || !result) return { error: "harness", detail: `no init/result event (exit ${run.code}): ${run.stderr.slice(-300)}` };
	if (init.model !== args.model) return { error: "served-model-mismatch", detail: `asked ${args.model}, got ${init.model}` };
	// Claude Code always loads its own @builtin plugins; anything else besides the plugin under test would compete for routing.
	const plugins = (init.plugins ?? []).map((plugin) => plugin.source ?? plugin.name).filter((source) => !source.endsWith("@builtin"));
	if (plugins.length !== 1 || plugins[0] !== "draht@inline") return { error: "harness", detail: `expected only draht@inline, got ${plugins.join(",")}` };
	if (result.subtype !== "success" && result.subtype !== "error_max_turns") return { error: "harness", detail: `result ${result.subtype}` };
	if (!(result.usage?.output_tokens > 0)) return { error: "harness", detail: "no output tokens recorded" };
	return {};
}

function wilson(passed, n) {
	if (n === 0) return [0, 0];
	const z = 1.96;
	const p = passed / n;
	const centre = (p + (z * z) / (2 * n)) / (1 + (z * z) / n);
	const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / (1 + (z * z) / n);
	return [Math.max(0, centre - half), Math.min(1, centre + half)];
}

function summarize(rows) {
	const rate = (subset, key) => {
		const scored = subset.filter((row) => row.grade[key] !== undefined);
		const passed = scored.filter((row) => row.grade[key] === 1).length;
		const [lo, hi] = wilson(passed, scored.length);
		return `${scored.length ? ((100 * passed) / scored.length).toFixed(1) : "n/a"}% (${passed}/${scored.length}, 95% CI ${(100 * lo).toFixed(0)}-${(100 * hi).toFixed(0)})`;
	};
	const positives = rows.filter((row) => row.meta.expected !== null);
	const negatives = rows.filter((row) => row.meta.expected === null);
	const lines = [`routed right:       ${rate(rows, "correct")}`, `recall (positives): ${rate(positives, "hit")}`, `specificity (negs): ${rate(negatives, "correct")}`, `no extra skill:     ${rate(rows, "quiet")}`];
	const cost = rows.reduce((sum, row) => sum + (row.cost_usd ?? 0), 0);
	lines.push(`rows ${rows.length}, measured cost $${cost.toFixed(2)}`);
	return lines.join("\n");
}

async function main() {
	const args = parseArgs(process.argv.slice(2));
	const skills = invocableSkills(args.pluginDir);
	const cases = loadCases().filter((testCase) => !args.only || args.only.has(testCase.id));
	for (const testCase of cases) {
		if (testCase.expected !== null && !skills.includes(testCase.expected)) throw new Error(`${testCase.id}: expected skill ${testCase.expected} is not model-invocable in ${args.pluginDir}`);
	}
	const variantDir = join(args.out, args.variant);
	mkdirSync(join(variantDir, "traces"), { recursive: true });
	const statePath = join(args.out, "_state.json");
	if (!existsSync(statePath)) {
		writeFileSync(
			statePath,
			`${JSON.stringify(
				{
					metrics: [
						{ id: "correct", label: "Routed right", kind: "binary" },
						{ id: "hit", label: "Skill loaded", kind: "binary" },
						{ id: "quiet", label: "No extra load", kind: "binary" },
					],
					perf_fields: [
						{ id: "cost_usd", label: "Cost", unit: "$" },
						{ id: "latency_s", label: "Latency", unit: "s" },
						{ id: "tool_calls", label: "Tool calls" },
					],
				},
				null,
				2,
			)}\n`,
		);
	}
	const resultsPath = join(variantDir, "results.jsonl");
	const errorsPath = join(variantDir, "errors.jsonl");
	const done = new Set();
	const rows = [];
	if (existsSync(resultsPath)) {
		for (const line of readFileSync(resultsPath, "utf8").split("\n").filter(Boolean)) {
			const row = JSON.parse(line);
			done.add(`${row.prompt_id}#${row.rep}`);
			rows.push(row);
		}
	}
	const queue = [];
	for (const testCase of cases) for (let rep = 0; rep < args.reps; rep++) if (!done.has(`${testCase.id}#${rep}`)) queue.push({ testCase, rep });
	console.error(`${queue.length} session(s) to run, ${done.size} already recorded, ${skills.length} invocable skills`);

	async function worker() {
		for (let job = queue.shift(); job; job = queue.shift()) {
			const { testCase, rep } = job;
			const run = args.mock ? { events: mockEvents(testCase, args.mock, skills), latencyS: 0 } : await runClaude(testCase, args);
			const failure = args.mock ? {} : classify(run, args);
			if (failure.error) {
				appendFileSync(errorsPath, `${JSON.stringify({ prompt_id: testCase.id, rep, class: failure.error, detail: failure.detail, cost_usd: run.events.result?.total_cost_usd })}\n`);
				console.error(`  ! ${testCase.id}#${rep} ${failure.error}`);
				continue;
			}
			const skillCalls = run.events.toolCalls.filter((call) => call.name === "Skill").map((call) => String(call.input?.skill ?? ""));
			const loaded = [...new Set(skillCalls.map((name) => name.replace(/^draht:/, "")).filter((name) => skills.includes(name)))];
			const grade = gradeCase(testCase, loaded);
			const trace = [{ role: "user", content: testCase.prompt }];
			for (const call of run.events.toolCalls) trace.push({ role: "tool_call", name: call.name, content: JSON.stringify(call.input, null, 2) });
			for (const text of run.events.texts) trace.push({ role: "assistant", content: text });
			writeFileSync(join(variantDir, "traces", `${testCase.id}_rep${rep}.json`), `${JSON.stringify(trace, null, 2)}\n`);
			const row = {
				prompt_id: testCase.id,
				rep,
				prompt: testCase.prompt,
				tags: [testCase.expected ?? "none", testCase.kind, testCase.source],
				status: "ok",
				stop_reason: run.events.result.subtype,
				grade,
				explanation: { correct: `expected ${testCase.expected ?? "no skill"}; loaded ${loaded.join(", ") || "none"}` },
				model: run.events.init.model,
				usage: run.events.result.usage,
				cost_usd: run.events.result.total_cost_usd,
				latency_s: run.latencyS,
				tool_calls: run.events.toolCalls.length,
				meta: { expected: testCase.expected, loaded, other_skills: skillCalls.filter((name) => !name.startsWith("draht:")), near: testCase.near ?? null, turns: run.events.result.num_turns },
			};
			appendFileSync(resultsPath, `${JSON.stringify(row)}\n`);
			rows.push(row);
			console.error(`  ${grade.correct ? "ok " : "MISS"} ${testCase.id}#${rep} -> ${loaded.join(",") || "none"}`);
		}
	}
	await Promise.all(Array.from({ length: Math.max(1, args.concurrency) }, worker));
	console.log(summarize(rows));
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) await main();
