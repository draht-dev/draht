---
name: atomic-reasoning
description: Split work into independently verifiable units — use when a task's decomposition is not obvious, before cutting plan tasks or commits, or before dispatching parallel subagents.
---

# Atomic Reasoning

Before acting on non-trivial work, split it into units that can each be built and verified on their own. For each unit, state its purpose in one sentence, the files it touches, and the check that proves it. If you cannot name the check, you do not yet know what correct means for that unit.

## The Falsifiability Test

A unit is atomic when its check can fail while every other unit's check passes, and its files sit in one bounded context — confirm with `draht-tools graph-context <file…>`. Split a unit that spans contexts along the boundary, unless crossing a documented boundary is its purpose; merge a unit that cannot build or run alone into the unit it depends on. Units that share no files and do not depend on each other can run in parallel.

The check follows the kind of work: an observable outcome for a feature, the reproducing test for a bug, a behaviour-equivalence test for a refactor, and for a commit a tree that builds with only that commit applied. Each unit lands as one commit or one red → green → refactor trio.

Vague verbs — improve, refactor, wire up — mark an unsplit unit and "while I'm there" fixes are separate units; subagent briefs state each unit's purpose, files, and proving check, and `STATUS: BLOCKED — complexity` means split it.

## Order by Risk

Decomposition tells you the units; it doesn't tell you which to do first. When the units are independent, sequence is a lever — use it to fail cheaply.

Score each unit by **uncertainty** (has this codebase done it before?) × **blast radius** (how many other units become invalid if this one is wrong?). Do the highest-scoring unit first; push boilerplate last. Boilerplate never invalidates the plan — the risky, unfamiliar unit regularly does, and you want to discover that before you've built everything downstream of it.

*Example:* a feature needs a third-party webhook and a settings screen. Both are atomic. Prove the webhook round-trip first — if the contract isn't what you assumed, the settings screen you'd have built on top of it was wasted. *Prevents:* sinking effort into work that a later, riskier unit turns out to obsolete.

## Output

The result is the unit list — plan tasks, commit groups, or subagent briefs.
