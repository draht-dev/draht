---
disable-model-invocation: true
description: Write a handoff document so a fresh session can continue the current work
argument-hint: "[what the next session will focus on]"
allowed-tools: Bash, Read, Write
---

# /handoff

Next session's focus: $ARGUMENTS

Write a handoff document from which a fresh session, on any host, or a colleague can continue the current work without this conversation. It needs no project state: no `.planning/`, no GSD.

## Steps
1. Run `git status`, `git diff --stat`, and `git log --oneline -5` so the document records the real working state: branch, last commit, uncommitted files.
2. Write the document to the OS temp directory (`$TMPDIR`, else `/tmp`; `%TEMP%` on Windows), not the workspace, unless the user names a path. Name it `handoff-<repo>-<YYYYMMDD-HHmmss>.md`; if that file already exists, add `-2`, `-3`, and so on. Never overwrite an existing handoff: parallel sessions in one repo each need their own.
3. Give it these sections:
   - `## Goal` — what the work is for and where it stands
   - `## Done` / `## In Progress` / `## Next` — specific: file paths with lines, failing test names, the exact commands to run next
   - `## Decisions` — what this session decided and why, and what is still open
   - `## References` — specs, plans, ADRs, issues, PRs, commits, and diffs by path or URL; point at them instead of restating their content
   - `## Suggested Skills` — the skills or commands the next session should load or run, by name
4. If a focus was given above, tailor the document to it: lead with what that focus needs and leave out what it does not.
5. Redact secrets and personal data: API keys, tokens, passwords, credentials inside URLs, email addresses.
6. Report the document's absolute path.

Done when the path is reported and the file stands on its own: a session with no other context could start the next step from it.

## Rules
- Be specific — "fix bug in auth" is useless; "null check in src/auth/session.ts:42, reproduced by test/auth-null.test.ts" is useful
- Do not commit the document
- Prose follows the `unslop` skill — plain words, no filler; commands, paths, and quoted output stay verbatim
