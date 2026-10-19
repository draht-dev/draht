---
description: "Execute all plans in a phase with atomic commits + per-task two-stage review"
argument-hint: "<phase-number> [--gaps-only]"
---

# /execute-phase

Execute all plans in a phase with atomic commits, parallelizing independent plans via subagents. Each task is implemented, then **spec-reviewed**, then **quality-reviewed** before the next task begins.

Phase: $1
Arguments: $ARGUMENTS

## Stop conditions

Stop and report to the user instead of proceeding if any of these is true:

- `draht-tools validate-plans` exits non-zero (step 2)
- An implementer subagent returns `STATUS: BLOCKED` — never retry blindly; stop that plan (plans independent of it may finish), report what blocked it, and ask the user
- A task still fails review after its third implementer re-dispatch (the re-dispatch cap: 3 per task, counted across Stage 2 and Stage 3). A disagreement that three rounds have not settled needs the user's judgment, not another round.

These are not stops: a missing `.planning/DOMAIN.md` (say in your report that implementers will guess at naming) and uncommitted changes unrelated to this phase (keep them out of every commit — stage files by path).

## RLM Routing for Oversize Inputs (`rlm: true`)

When a plan's YAML frontmatter sets `rlm: true`, paste this rule into each implementer prompt for that plan (the orchestrator itself never reads task input files):
"For any input file the plan references (fixtures, datasets, logs, generated artifacts, client knowledge bases) at or above ~200KB (about 50k tokens), call the `rlm_query` tool — `{ input: "<path|glob|http(s) URL|knowledge:<client-slug>>", query: "..." }` — instead of reading it. Read smaller files, the plan, code you edit, and test output directly. If `rlm_query` is unavailable (the `@draht/rlm-agent` extension is not installed), read the file directly and note that in your STATUS report."

## Atomic Reasoning

Within each group of independent plans, dispatch the riskiest plan first (highest uncertainty × blast radius) — its failure invalidates the rest of the phase most cheaply, before effort has been sunk into work it would obsolete.

## Steps
1. Run `draht-tools discover-plans $1` to find and order plans
2. Run `draht-tools validate-plans $1` — if any plan has placeholders or missing sections, stop and fix the plan first
3. Read each plan file yourself (from `.planning/phases/`) and analyze dependencies to identify which plans can run in parallel vs sequential
4. **Per-plan execution loop.** For each plan (parallel where independent, sequential where dependent), iterate over its `<task>` elements with a **three-stage** dispatch. Spec compliance runs first so quality concerns cannot mask spec gaps. Maximum parallel subagents: follow the subagent tool limits (max 8 tasks, 4 concurrent). If a parallel subagent fails, report which plan failed and continue with independent plans.

   ### Stage 1 — Implementer
   Use the `subagent` tool in **single mode** with the `implementer` agent. Prompt names the task, includes the full plan content as context + the TDD cycle instructions (template below). Read the final `STATUS:` line:
   - `DONE` → **re-derive before trusting**: a `DONE` that does not quote its verification output (test counts, command output) is treated as `DONE_WITH_CONCERNS` — run the task's `<verify>` step yourself and read the result before Stage 2. Subagent claims are inputs, not verdicts.
   - `DONE_WITH_CONCERNS` → if concerns are correctness-related, re-dispatch with a fix instruction; otherwise note and proceed.
   - `NEEDS_CONTEXT` → provide the missing info and re-dispatch.
   - `BLOCKED` → STOP this plan (see Stop conditions) and report to the user.

   ### Stage 2 — Spec-reviewer
   Use the `subagent` tool with the `spec-reviewer` agent. It checks spec compliance only — does the diff cover exactly what the spec asked for. Prompt includes the task XML and the diff range.
   - `DONE` → go to Stage 3.
   - `DONE_WITH_CONCERNS` → note and proceed.
   - `BLOCKED` → re-dispatch implementer with the "Required Fixes" list; repeat Stage 1+2 until `DONE`. At the re-dispatch cap (see Stop conditions), record the task as failed and STOP; report the disagreement to the user.

   ### Stage 3 — Reviewer (code quality)
   Use the `subagent` tool with the `reviewer` agent for code-quality review. Spec compliance is already ✅.
   - `DONE` → task complete; move to next task.
   - `DONE_WITH_CONCERNS` → log `Should fix` items; if any are correctness-critical, re-dispatch implementer.
   - `BLOCKED` → `Must fix` issues exist; re-dispatch implementer with the issue list and repeat until `DONE`. At the re-dispatch cap, record the task as failed and STOP.

5. After all plans complete, run `draht-tools verify-phase $1` yourself (not the subagent)
6. Run `draht-tools update-state` yourself
7. Final commit: `draht-tools commit-docs "complete phase $1 execution"`
8. After execution, tell the user to start a new session and run `/verify-work $1`.

## Subagent Task Template (Stage 1: implementer)

Each implementer subagent receives a task like:

```
Implement task <task-name> from this plan. The other tasks are context only — each gets its own dispatch. Full plan:

<paste full plan XML here>

Follow this TDD cycle for the task:
1. RED — Write failing tests from <test>. Run the test runner, confirm they FAIL. Commit with: git add <test-files> && git commit -m "red: <description>"
2. GREEN — Write minimal implementation from <action> to make tests pass. Run tests, confirm PASS. Commit with: git add <files> && git commit -m "green: <task name>"
3. REFACTOR — Apply <refactor> improvements if any. Tests must stay green after each change. Commit with: git add <files> && git commit -m "refactor: <description>"
4. VERIFY — Run the <verify> step, confirm <done> criteria are met.

Domain rules: Use ubiquitous language from .planning/DOMAIN.md (read it). Do not import across bounded context boundaries. If the task needs a domain term DOMAIN.md lacks, add it there first.
Checkpoint handling: type="auto" → proceed without stopping for input. type="checkpoint:human-verify" → stop and report back what was built. type="checkpoint:decision" → stop and report the options.
[If the plan's frontmatter sets `rlm: true`, paste the RLM routing rule from above here.]

Evidence rule: quote the decisive output of every test run and <verify> step in your report (pass/fail counts, exit codes, error text). Unquoted claims will be re-run by the orchestrator. If a plan instruction contradicts what you find in the code, stop and report NEEDS_CONTEXT — do not silently obey either side.

End your response with `STATUS: DONE | DONE_WITH_CONCERNS | NEEDS_CONTEXT | BLOCKED` per the agent contract.
```

## Flags
- `--gaps-only` → only execute FIX-PLAN.md files from failed verification
