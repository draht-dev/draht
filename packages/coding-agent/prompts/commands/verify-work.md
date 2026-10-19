---
description: "Acceptance testing of completed phase work (parallel verifier + security-auditor + reviewer + spec-reviewer)"
argument-hint: "<phase-number>"
---

# /verify-work

Walk through acceptance testing of completed phase work, using subagents for parallel verification — including a spec-compliance pass against the phase's plan files.

Phase: $1

## Steps
1. Run `draht-tools extract-deliverables $1` to get testable items
2. Discover the phase's plan files (`.planning/phases/<N>-*/<N>-NN-PLAN.md`). Each plan is the spec the spec-reviewer evaluates against.
3. **Run parallel verification via subagents:**
   Use the `subagent` tool in **parallel mode** with these tasks:
   - `verifier` agent: "Run this project's test suite — the command its own instructions (e.g. AGENTS.md) designate, else the package.json test script. Then run the available lint and typecheck commands, and report pass/fail counts with error details. If a project verification skill (`verify-<app>` under `.draht/skills/`) exists, drive one mapped feature with it (launching and driving the target app itself is in scope) and report where the evidence lives; if none exists, say so. End with `STATUS: DONE | DONE_WITH_CONCERNS | NEEDS_CONTEXT | BLOCKED`."
   - `security-auditor` agent: "Audit the recent code changes (use git log and git diff, scoped to this phase's commits). Report findings by severity. End with `STATUS: DONE | DONE_WITH_CONCERNS | NEEDS_CONTEXT | BLOCKED`."
   - `reviewer` agent: "Review the recent code changes for this phase. Check domain language compliance against `.planning/DOMAIN.md` if it exists — scan for identifiers not in the glossary and cross-context boundary violations. Report Must fix / Should fix / Consider. End with `STATUS: ...`."
   - `spec-reviewer` agent: "Phase-level spec compliance check for phase $1. The phase has these plan files (each is a spec): <list of .planning/phases/<N>-*/<N>-NN-PLAN.md paths>. For each plan, evaluate whether the phase's commits implement exactly what the plan's <task> elements asked — no missing tasks, no over-builds. Use git log and git diff against the phase commit range. Output a per-plan compliance verdict with omissions and over-builds. End with `STATUS: ...`."

4. **Spot-check before aggregating.** Subagent claims are inputs, not verdicts. Before accepting the verifier's `DONE`, re-run the test suite headline yourself and read the counts. Before accepting the spec-reviewer's compliance verdict, read one plan's diff yourself. A pass you only heard about is an "assumed pass" — and an assumed pass is not a pass. This costs two commands and catches the most expensive failure mode this command has: trust laundered into evidence.

5. **Read each subagent's `STATUS:` line.** Treat the phase as failed if any of these is `BLOCKED`:
   - `verifier` (tests / lint / typecheck failed)
   - `security-auditor` (Critical or High findings)
   - `spec-reviewer` (any plan non-compliant)
   - `reviewer` (Must-fix correctness issues)

6. Collect results and walk user through each deliverable, incorporating findings.
7. Record results (pass/fail/partially/skip). Label each: **observed** (you or a subagent ran it and quoted output), **derived** (follows necessarily from something observed), or **assumed** (unchecked). Verdicts inherit the weakest label they rest on.
8. For failures: diagnose and create fix plans via `draht-tools create-fix-plan $1 P`
   - Fix plans must include a reproducing test that demonstrates the failure before any implementation — held to the /fix Phase 1 red-capable standard: one named command, already run once, invocation and output shown, asserting the exact failing symptom (red now, green once fixed)
   - Spec-reviewer omissions become explicit fix-plan tasks (one task per omission)
9. Write UAT report: `draht-tools write-uat $1`
   - Order: **verdict first** (phase pass/fail, X/Y deliverables, in the first line), **evidence second** (test health summary with pass/fail/coverage, security audit results, spec compliance summary per plan, domain model status, deliverable results with labels), **risk last** (what was not tested and how it could bite). Never bury a failure under passes.
   - Report prose follows the `unslop` skill — plain words, active voice, no filler; quoted command output and the verdict-first ordering stay untouched.
   - When the user asks, also write an HTML explainer of the UAT report per the `explainers` skill, with the deliverable results and their observed/derived/assumed labels as its data block. The UAT report stays the source of truth.
10. If all passed: mark phase complete.
   - If more phases remain in the milestone: tell the user to start a new session and run `/discuss-phase N+1`.
   - If all phases in the milestone are complete: tell the user to start a new session and run `/next-milestone`.
11. If failures: route to `execute-phase $1 --gaps-only`

## Why a phase-level spec-reviewer

`/execute-phase` already spec-reviews each task; this phase-level pass catches what that loop cannot see — a plan that was skipped entirely, a task commit reverted or rebased away, or scope drift accumulated across tasks.
