---
description: Show current GSD project status (milestone, phase, task, blockers)
allowed-tools: Bash, Read
---

# /progress

Show current project status.

> **Tool note**: Invoke `draht-tools <subcommand>` as `node "${PLUGIN_ROOT:-${CLAUDE_PLUGIN_ROOT:-$HOME/.draht/codex-marketplace/plugins/draht}}/bin/draht-tools.cjs" <subcommand>` via the Bash tool.

## Steps
Run `draht-tools progress`; add the CONTINUE-HERE status (`.planning/CONTINUE-HERE.md`), recent results from `.planning/execution-log.jsonl`, and the next command (e.g. `/resume-work`, `/discuss-phase N+1`).
