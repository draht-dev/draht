---
description: "Code review and security audit of recent changes (parallel reviewer + security-auditor + optional spec-reviewer)"
---

# /review

Code review and security audit of recent changes, using subagents for parallel analysis.

## Usage
```
/review [scope | git ref] [spec path or issue]
```

Scope: $ARGUMENTS

If no scope given, reviews all recent uncommitted changes.

## Atomic Reasoning

Decompose the work into independently verifiable units before acting; the `atomic-reasoning` skill holds the full discipline — load it when the decomposition is not obvious.

Check domain language compliance and bounded context boundaries.

## Steps
1. Identify the scope:
   - If the argument names a git ref (commit, branch, tag, `HEAD~3`): review `git diff <ref>...HEAD` and list `git log <ref>..HEAD --oneline`
   - If the argument names files, directories, or a description: use that as scope
   - If no argument: run `git diff --stat` and `git diff --cached --stat` to find changes
   - Before dispatching anything, confirm a ref resolves (`git rev-parse <ref>`) and the diff is non-empty. A bad ref or an empty diff stops the review here, not inside parallel subagents; with nothing uncommitted, suggest passing a ref such as the default branch.
2. Determine the list of changed files and produce a scope summary
3. **Find the spec.** Take the first source that applies:
   - a spec path, issue, or plan named in `$ARGUMENTS` (a GSD phase/task/plan number → that PLAN.md)
   - an in-progress phase in `.planning/STATE.md` → its plans whose tasks match the diff
   - issue references in the reviewed commits' messages (`#123`, `Closes #45`), fetched with `gh issue view` when available; paste the issue text into the spec-reviewer prompt, since subagents may not reach the tracker
   - a spec file under `docs/`, `specs/`, or `.planning/` whose name matches the branch or the feature
   - none found → spec-reviewer is skipped, and the report says no spec was available
4. **Delegate to subagents in parallel:**
   Use the `subagent` tool in **parallel mode** with these tasks:
   - `reviewer` agent: "Review the following code changes for correctness, type safety, conventions, and potential issues. Scope: <scope summary and file list>. Read each changed file. For each finding: cite the exact file and line, explain the issue, suggest the fix. Prioritize: Critical / Important / Minor. Treat comment-heavy new code as a design defect, not a style nit: comments exist only for constraints the code cannot express — if new code needed narration to be understood (step-by-step comments, diff restatements, 'removed X' / 'this handles Y' breadcrumbs), report the finding as 'code needed narration' at Important or higher; the fix is rewriting the code until the comments are unnecessary, not deleting the comments. End with `STATUS: DONE | DONE_WITH_CONCERNS | NEEDS_CONTEXT | BLOCKED`. Do NOT run draht, draht-tools, or pi commands."
   - `security-auditor` agent: "Audit the following code changes for security vulnerabilities. Scope: <scope summary and file list>. Check injection, auth bypass, secrets, unsafe deserialization, path traversal, prototype pollution. Report severity / file / line / fix. End with `STATUS: ...`. Do NOT run draht, draht-tools, or pi commands."
   - **(If step 3 found a spec)** `spec-reviewer` agent: "Review the diff against the spec at <spec path, issue URL, or pasted issue text>. ONLY spec compliance — does the diff implement exactly what the spec asked (for a GSD plan, its <test>/<action>/<done> sections)? Flag omissions and over-builds. End with `STATUS: ...`."

5. Read each subagent's final `STATUS:` line.
6. Collect and merge results.
7. **Refute before reporting.** For each Critical or Important finding, attempt to kill it yourself before it reaches the report: read the code path that would make it a false positive — an upstream guard clause, a type constraint, an existing test that covers the case. A finding that survives an honest refutation attempt is **confirmed** (you traced the failing path); one you couldn't confirm is downgraded and labeled **suspected**. Reporting unattacked findings trains readers to ignore the report. A Critical finding whose refutation hinges on library or runtime behavior gets a rung-4 script, not an argument: write and run a small script or test against the real code yourself — this proof stays with the orchestrator; the review subagents are scoped to reading the diff — per the `blast-radius` skill.
8. Produce a unified, prioritized findings report. Verdict first: one line — mergeable or not, and why. Then findings:
   - **Critical** — must fix before merge (security `BLOCKED`, spec gaps for required deliverables, correctness issues that cause data loss / crashes)
   - **Important** — should fix (bugs, type issues, spec over-builds, missing error handling)
   - **Minor** — style, naming, optional improvements

   Each finding carries its label (confirmed/suspected). End with residual risk: what the review did NOT cover (files skipped, paths not traced) — a review that claims total coverage it doesn't have is worse than a scoped one.

   When a finding spans a call path or several files, show that path as a Mermaid diagram per the `explainers` skill, built only from the files and lines the finding cites. Report prose follows the `unslop` skill.

## Reading STATUS
- Any `STATUS: BLOCKED` → its findings escalate to Critical in the merged report
- `STATUS: NEEDS_CONTEXT` → provide missing info and re-dispatch that one agent
- `STATUS: DONE` / `DONE_WITH_CONCERNS` are normal terminal states

## Rules
- Cite file paths and line numbers precisely
- Do not restate the diff — focus on findings
- If no issues found, state that explicitly
- spec-reviewer runs only when step 3 finds a spec; otherwise the report says no spec was available
