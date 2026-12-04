---
description: Analyze uncommitted changes and create atomic conventional commits (one logical change per commit)
allowed-tools: Bash, Read, Task
---

# /atomic-commit

Analyze changes and create atomic commits.

## Commit prerequisites

Resolve these conditions before committing:

- A single proposed commit mixes unrelated concerns (e.g., a feature + an unrelated refactor + a config tweak)
- The change set contains potential secrets (`.env`, credentials, API keys in source)
- Staged content includes files unrelated to the user's stated intent (stale build artifacts, IDE configs, scratch files)
- Pre-commit hooks fail — fix the cause, never use `--no-verify`
- You cannot articulate the "why" of a commit in one sentence — that's a sign it contains more than one logical change

Split unrelated changes and resolve check failures within scope. Report secrets or ownership questions that cannot be safely resolved.

## Strategy

Read the full staged and unstaged diff, then group the changes into commits that each hold one logical change, are complete on their own, and do not break the build when applied in order.

You may delegate this work to the `git-committer` subagent via the **Task tool** with `subagent_type: "git-committer"` if the change set is large or spans multiple areas. The git-committer will review diffs, group changes, and create commits with conventional commit messages.

Stage each group with `git add <specific-files>` and commit it with a conventional commit message, in dependency order.

Format each commit message as:
```
type(scope): brief description
```

Common types: feat, fix, refactor, docs, test, chore, style, perf. For strict TDD cycles, also use `red:`, `green:`, `refactor:`.

## Rules
- Never use `git add -A` or `git add .` — always stage specific files
- Never use `git commit --no-verify`
- Never force push
- Review diffs before committing to ensure nothing unexpected is staged
