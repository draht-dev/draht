---
description: "Code review and security audit of recent changes (parallel reviewer + security-auditor + optional spec-reviewer)"
argument-hint: "[scope]"
---

# /review

Code review and security audit of recent changes, using subagents for parallel analysis.

Scope: $ARGUMENTS

If no scope given, reviews all recent uncommitted changes.

## Atomic Reasoning

Decompose the work into independently verifiable units before acting; the `atomic-reasoning` skill holds the full discipline — load it when the decomposition is not obvious.

## Steps
1. Identify the scope:
   - If argument given: use those files/directories/description as scope
   - If no argument: run `git diff --stat` and `git diff --cached --stat` to find changes
2. Determine the list of changed files and produce a scope summary
3. **Detect spec context.** Look for a relevant plan:
   - If `$ARGUMENTS` mentions a phase/task/plan number → load that PLAN.md
   - If `.planning/STATE.md` references an in-progress phase → check its plans for tasks matching the diff
   - If no plan applies → spec-reviewer is skipped
4. **Delegate to subagents in parallel:**
   Use the `subagent` tool in **parallel mode** with these tasks:
   - `reviewer` agent: "Review the following code changes for correctness, type safety, conventions, and potential issues. Scope: <scope summary and file list>. Read each changed file. For each finding: cite the exact file and line, explain the issue, suggest the fix. Prioritize: Must fix / Should fix / Consider. Check domain language against `.planning/DOMAIN.md` if it exists. End with `STATUS: DONE | DONE_WITH_CONCERNS | NEEDS_CONTEXT | BLOCKED`."
   - `security-auditor` agent: "Audit the following code changes for security vulnerabilities. Scope: <scope summary and file list>. Report severity / file / line / fix. End with `STATUS: DONE | DONE_WITH_CONCERNS | NEEDS_CONTEXT | BLOCKED`."
   - **(If spec context exists)** `spec-reviewer` agent: "Review the diff against plan at <plan file path>. Spec compliance only — does the diff implement exactly what the <test>/<action>/<done> sections asked? Flag omissions and over-builds. End with `STATUS: ...`."

5. Read each subagent's final `STATUS:` line.
6. Collect and merge results.
7. **Refute before reporting.** For each Critical or Important finding, attempt to kill it yourself before it reaches the report: read the code path that would make it a false positive — an upstream guard clause, a type constraint, an existing test that covers the case. A finding that survives an honest refutation attempt is **confirmed** (you traced the failing path); one you couldn't confirm is downgraded and labeled **suspected**. Reporting unattacked findings trains readers to ignore the report. A Critical finding whose refutation hinges on library or runtime behavior gets a rung-4 script, not an argument: write and run a small script or test against the real code yourself — this proof stays with the orchestrator; the review subagents are scoped to reading the diff — per the `blast-radius` skill.
8. Produce a unified, prioritized findings report. Verdict first: one line — mergeable or not, and why. Then findings:
   - **Critical** — must fix before merge (security `BLOCKED`, spec gaps for required deliverables, correctness issues that cause data loss / crashes)
   - **Important** — should fix (bugs, type issues, spec over-builds, missing error handling)
   - **Minor** — style, naming, optional improvements

   Each finding carries its label (confirmed/suspected). End with residual risk: what the review did not cover (files skipped, paths not traced) — a review that claims total coverage it doesn't have is worse than a scoped one.

   When a finding spans a call path or several files, show that path as a Mermaid diagram per the `explainers` skill, built only from the files and lines the finding cites. Report prose follows the `unslop` skill.

## Reading STATUS
- Any `STATUS: BLOCKED` → its findings escalate to Critical in the merged report
- `STATUS: NEEDS_CONTEXT` → provide missing info and re-dispatch that one agent
- `STATUS: DONE` / `DONE_WITH_CONCERNS` are normal terminal states; map the reviewer's `Must fix` / `Should fix` / `Consider` to Critical / Important / Minor in the merged report

## Rules
- Do not restate the diff — focus on findings
- If no issues found, state that explicitly
