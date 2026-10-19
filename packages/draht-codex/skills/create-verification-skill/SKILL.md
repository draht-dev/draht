---
name: create-verification-skill
description: Draht command prompt wrapper for create-verification-skill — generate a committed project-local verify-<app> skill that drives the real app and captures proof artifacts. Run when the user invokes it by name or explicitly asks for such a verification skill.
---

# Draht Command: create-verification-skill

This skill exposes the Draht prompt command template to Codex's `$draht` and `/skills` surfaces.

When invoked:
1. Read `./command.md` in this skill's directory.
2. Treat the user's text after the skill mention as `$ARGUMENTS`. If the template uses `$1`, use the first positional argument.
3. Follow that command template as the active workflow.
4. Use Draht support skills such as `atomic-reasoning` or `verification-gate` when the command template calls for that discipline.
