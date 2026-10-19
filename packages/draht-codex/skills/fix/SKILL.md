---
name: fix
description: Draht command prompt wrapper for fix — systematic root-cause debugging that ends in a reproducing test and TDD commits. Run when the user invokes it by name or explicitly asks for the tracked draht fix workflow.
---

# Draht Command: fix

This skill exposes the Draht prompt command template to Codex's `$draht` and `/skills` surfaces.

When invoked:
1. Read `./command.md` in this skill's directory.
2. Treat the user's text after the skill mention as `$ARGUMENTS`. If the template uses `$1`, use the first positional argument.
3. Follow that command template as the active workflow.
4. If the user's request conflicts with this template, follow the user.
