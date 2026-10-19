---
description: Analyze uncommitted changes and create atomic conventional commits (one logical change per commit)
allowed-tools: Bash, Read, Task
---

# /atomic-commit

Analyze changes and create atomic commits.

## Red Flags — STOP

Do NOT proceed with a commit if **any** of these is true:

- A single proposed commit mixes unrelated concerns (e.g., a feature + an unrelated refactor + a config tweak)
- The change set contains potential secrets (`.env`, credentials, API keys in source)
- Staged content includes files unrelated to the user's stated intent (stale build artifacts, IDE configs, scratch files)
- Pre-commit hooks fail — fix the cause, never use `--no-verify`
- You cannot articulate the "why" of a commit in one sentence — that's a sign it contains more than one logical change

Secrets or files unrelated to the user's intent: stop and ask the user. Mixed concerns or a commit you cannot explain in one sentence: split it yourself — that is this command's job. Failing pre-commit hooks: fix the cause.

## Atomic Reasoning

Decompose the work into independently verifiable units before acting; the `atomic-reasoning` skill holds the full discipline — load it when the decomposition is not obvious.

## Gathering Current State

First, gather the current state:

1. Run `git status` to see what changed
2. Run `git diff` to see unstaged changes
3. Run `git diff --cached` to see staged changes

## Strategy

Based on the changes, analyze and group them into logical, ATOMIC commits. Each commit should:

1. Contain ONE logical change only
2. Be self-contained and complete
3. Not break the build if applied independently

You may delegate this work to the `git-committer` subagent via the **Task tool** with `subagent_type: "git-committer"` if the change set is large or spans multiple areas. The git-committer will review diffs, group changes, and create commits with conventional commit messages.

For each group of changes you identify:
- List the specific files that belong together
- Generate a clear, descriptive commit message following conventional commits format
- Explain WHY these changes belong in one commit

Then execute the `git add <specific-files>` and `git commit` commands for each atomic commit in the order they should be applied.

Format each commit message as:
```
type(scope): brief description
```

Common types: feat, fix, refactor, docs, test, chore, style, perf. For strict TDD cycles, also use `red:`, `green:`, `refactor:`.

## Rules
- NEVER use `git add -A` or `git add .` — always stage specific files
- NEVER use `git commit --no-verify`
- NEVER force push
- Review diffs before committing to ensure nothing unexpected is staged
