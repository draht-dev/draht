---
disable-model-invocation: true
name: handoff
description: Run the Draht handoff command when the user explicitly selects it to write a handoff document a fresh session, another host, or a colleague can continue from, with no project state required.
---

# Draht Command: handoff

This skill exposes the Draht prompt command template to Codex's `$draht` and `/skills` surfaces.

When invoked:
1. Read `./command.md` in this skill's directory.
2. Treat the user's text after the skill mention as `$ARGUMENTS`. If the template uses `$1`, use the first positional argument.
3. Follow that command template as the active workflow.
4. Use Draht support skills such as `unslop` when the command template calls for that discipline.
