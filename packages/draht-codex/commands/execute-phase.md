---
description: Execute all plans in a phase with atomic commits (parallel implementer subagents + per-task two-stage review + TDD cycle)
argument-hint: "<phase-number> [--gaps-only]"
allowed-tools: Bash, Read, Write, Edit, Task
---

# /execute-phase

Execute all plans in a phase with atomic commits, parallelizing independent plans via subagents. Each task is implemented, then **spec-reviewed**, then **quality-reviewed** before the next task begins.

Phase: $1
Arguments: $ARGUMENTS

> **Tool note**: Invoke `draht-tools <subcommand>` as `node "${PLUGIN_ROOT:-${CLAUDE_PLUGIN_ROOT:-$HOME/.draht/codex-marketplace/plugins/draht}}/bin/draht-tools.cjs" <subcommand>`. For subagent delegation, spawn Codex subagents using the `implementer`, `spec-reviewer`, or `reviewer` agent prompts. Dispatch multiple parallel tasks in a single assistant turn by making multiple Codex subagent calls at once.

## Stop conditions

Stop and report to the user instead of proceeding if any of these is true:

- `gsd-pre-execute.cjs` (step 0) or `validate-plans` (step 3) exits non-zero
- An implementer subagent returns `STATUS: BLOCKED` — never retry blindly; stop that plan (plans independent of it may finish), report what blocked it, and ask the user
- A task still fails review after its third implementer re-dispatch (the re-dispatch cap: 3 per task, counted across Stage 2 and Stage 3). A disagreement that three rounds have not settled needs the user's judgment, not another round.

The pre-execute warnings are not stops. A missing `.planning/DOMAIN.md` means implementers will guess at naming — say so in your report. Uncommitted changes unrelated to this phase stay out of every commit: stage files by path.

## Atomic Reasoning

Within each group of independent plans, dispatch the riskiest plan first (highest uncertainty × blast radius) — its failure invalidates the rest of the phase most cheaply, before effort has been sunk into work it would obsolete.

## Steps

0. Run the pre-execute check:
   ```bash
   node "${PLUGIN_ROOT:-${CLAUDE_PLUGIN_ROOT:-$HOME/.draht/codex-marketplace/plugins/draht}}/scripts/gsd-pre-execute.cjs" $1
   ```
   If it exits non-zero, stop and report the errors to the user.

1. Run `draht-tools discover-plans $1` to find and order plans
2. Read each plan file yourself (from `.planning/phases/`) and analyze dependencies to identify which plans can run in parallel vs sequential. **Graph-impact:** run `draht-tools graph-impact <each plan's files>` and parallelize only plans whose blast-radius/sink sets are disjoint; serialize any plans with overlapping reverse-dependents.
3. **Validate plans before dispatching:**
   ```bash
   node "${PLUGIN_ROOT:-${CLAUDE_PLUGIN_ROOT:-$HOME/.draht/codex-marketplace/plugins/draht}}/bin/draht-tools.cjs" validate-plans $1
   ```
   If any plan reports placeholders or missing sections, stop and fix the plan (or have the user re-run `/plan-phase`) before dispatching.

4. **Per-plan execution loop.** Run plans in parallel where independent and sequentially where dependent. If a parallel subagent fails, report which plan failed and continue with independent plans.

   For each `<task>` in the plan, run a **three-stage** dispatch — implementer → spec-reviewer → reviewer — before moving to the next task. Spec compliance runs first so quality concerns cannot mask spec gaps. Do not pause for user input between tasks; stop only where a stage below says STOP.

   ### Stage 1 — Implementer
   Dispatch a Codex subagent using the `implementer` agent prompt and the prompt from the template below. Read the final `STATUS:` line in the response.
   - `STATUS: DONE` → **re-derive before trusting**: a `DONE` that does not quote its verification output (test counts, command output) is treated as `DONE_WITH_CONCERNS` — run the task's `<verify>` step yourself and read the result before Stage 2. Subagent claims are inputs, not verdicts.
   - `STATUS: DONE_WITH_CONCERNS` → note the concerns; if any are correctness issues, instruct the implementer to fix and re-dispatch; otherwise go to Stage 2.
   - `STATUS: NEEDS_CONTEXT` → provide the missing context (paste the relevant file content or decision) and re-dispatch. Do not skip.
   - `STATUS: BLOCKED` → STOP this plan (see Stop conditions). Report the blocker to the user; do not move on to its next task.

   ### Stage 2 — Spec-reviewer
   Once the implementer is DONE, dispatch a Codex subagent using the `spec-reviewer` agent prompt and a prompt of the form:
   ```
   Review the diff for task <task-name> in plan <plan-file> against the spec below. Check spec compliance only — does the diff implement exactly what the spec asked for, no more, no less?

   Task spec:
   <paste the <task>...</task> XML>

   Diff to review:
   <run `git diff <range>` and paste, or instruct the agent to run it>
   ```
   - `STATUS: DONE` → go to Stage 3.
   - `STATUS: DONE_WITH_CONCERNS` → note, go to Stage 3.
   - `STATUS: BLOCKED` → re-dispatch the implementer with the "Required Fixes" list and repeat Stage 1+2 until `DONE`. At the re-dispatch cap (see Stop conditions), record the task as failed via the post-task hook and STOP; report the disagreement to the user.

   ### Stage 3 — Reviewer (code quality)
   Once spec compliance is ✅, dispatch a Codex subagent using the `reviewer` agent prompt and a prompt of the form:
   ```
   Code-quality review of the diff for task <task-name>. Focus on correctness, type safety, conventions, maintainability, and domain language compliance. The spec-reviewer has already checked spec compliance; if you still notice a spec mismatch, report it under Must fix.

   Diff to review:
   <run `git diff <range>` and paste, or instruct the agent to run it>
   ```
   - `STATUS: DONE` → task is complete, run the post-task hook (below), then move to the next task.
   - `STATUS: DONE_WITH_CONCERNS` → log the `Should fix` items; if any are correctness-critical, re-dispatch implementer; otherwise log and move on.
   - `STATUS: BLOCKED` → `Must fix` issues exist; re-dispatch the implementer with the issue list and repeat the three stages until `DONE`. At the re-dispatch cap, record the task as failed and STOP.

   ### Post-task hook
   After Stage 3 passes for a task — or when a task hits the re-dispatch cap — record the result:
   ```bash
   node "${PLUGIN_ROOT:-${CLAUDE_PLUGIN_ROOT:-$HOME/.draht/codex-marketplace/plugins/draht}}/scripts/gsd-post-task.cjs" <phase> <plan> <task-num> <status> <commit-hash>
   ```
   If the hook exits non-zero (3+ recorded failures for the task), that is a harness-enforced hard stop: do not dispatch any further implementer runs for this task; report to the user or create a fix plan.

5. After all plans complete, run `draht-tools verify-phase $1` yourself (not the subagent)
6. Run the post-phase hook to generate the phase report:
   ```bash
   node "${PLUGIN_ROOT:-${CLAUDE_PLUGIN_ROOT:-$HOME/.draht/codex-marketplace/plugins/draht}}/scripts/gsd-post-phase.cjs" $1
   ```
7. Run `draht-tools update-state` yourself
8. Final commit: `draht-tools commit-docs "complete phase $1 execution"`
9. Tell the user to start a fresh session (`/clear`) and run `/verify-work $1`

## Subagent Task Template (Stage 1: implementer)

```
Implement task <task-name> from this plan. The other tasks are context only — each gets its own dispatch. Full plan:

<paste full plan XML here>

[Optional — the orchestrator may paste a `draht-tools graph-context <task files>` slice here for orientation (pkg/layer/importers/imports/sinks). Codex subagents cannot run draht-tools.]

Follow this TDD cycle for the task:
1. RED — Write failing tests from <test>. Run the test runner, confirm they FAIL for the right reason. Commit with: git add <test-files> && git commit -m "red: <description>"
2. GREEN — Write minimal implementation from <action> to make tests pass. Run tests, confirm PASS. Commit with: git add <files> && git commit -m "green: <task name>"
3. REFACTOR — Apply <refactor> improvements if any. Tests must stay green after each change. Commit with: git add <files> && git commit -m "refactor: <description>"
4. VERIFY — Run the <verify> step, confirm <done> criteria are met.

Domain rules: Use ubiquitous language from .planning/DOMAIN.md (read it). Do not import across bounded context boundaries. If the task needs a domain term DOMAIN.md lacks, add it there first.

Checkpoint handling:
- type="auto" → proceed without stopping for input.
- type="checkpoint:human-verify" → stop and report back what was built.
- type="checkpoint:decision" → stop and report the options.

Unquoted claims will be re-run by the orchestrator.

End your response with `STATUS: DONE` / `DONE_WITH_CONCERNS` / `NEEDS_CONTEXT` / `BLOCKED` per the agent contract.
```

## Flags

- `--gaps-only` → only execute FIX-PLAN.md files from failed verification
