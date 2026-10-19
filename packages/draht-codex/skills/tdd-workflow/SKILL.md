---
name: tdd-workflow
description: Draht's TDD conventions — `red:`/`green:`/`refactor:` commits, the cycle-violation hook, when to skip the cycle — for behaviour changes in draht-planned projects or when the user asks about TDD.
---

# TDD Workflow

Draht drives test-driven development through commit prefixes, a post-task hook, and the plan task format.

## The Cycle

| Step | Do | Commit |
|---|---|---|
| Red | Write a test for the behaviour you want, run it, and confirm it fails for the right reason (not a syntax error or a missing import). | `git add <test-files> && git commit -m "red: <what the test proves>"` |
| Green | Write the smallest implementation that passes it, run it, then run the tests the project designates for regressions (the full suite when it doesn't say) — confirm no regressions. | `git add <impl-files> && git commit -m "green: <task name>"` |
| Refactor (optional) | Improve structure with the tests green after every change. | `git add <files> && git commit -m "refactor: <what was improved>"` |

A test that passes on its first run is suspect: break the implementation on purpose and confirm the test fails, or it proves nothing.

Domain tests use domain language: class, test, and fixture names match `.planning/DOMAIN.md` when it exists, so the tests read like specs; refactors keep to the same glossary.

## TDD Cycle Violations

The post-task hook (`gsd-post-task.cjs`) checks commit history for cycle violations:

- A `green:` commit with no preceding `red:` commit for the same task → violation
- In `strict` mode: the hook aborts execution
- In `advisory` mode: the hook logs a warning to `.planning/execution-log.jsonl`

Set the mode in `.planning/config.json`:
```json
{ "hooks": { "tddMode": "strict" } }
```

## When to Skip the Cycle

Only skip TDD for:
- Pure configuration (tsconfig, biome, prettier)
- Documentation-only changes
- Generated code (auto-generated clients, schema bindings)
- Mechanical refactors with no behaviour change (e.g., rename)

Never skip for:
- Bug fixes
- New features
- Changes to domain logic
- Changes to APIs

## Plan Tasks

Plan tasks carry `<test>`, `<action>`, and `<refactor>` sections in cycle order; `/plan-phase` owns the format. When executing, the implementer subagent follows this order strictly and writes the `red:` / `green:` / `refactor:` prefixes itself; the post-task hook only checks them.

## Coverage Goals

`.planning/config.json` sets the threshold:
```json
{ "hooks": { "coverageThreshold": 80 } }
```

The `gsd-quality-gate.cjs` script enforces this at verification time. Coverage is a floor, not a target — aim for the meaningful paths.

Target coverage by layer, not by line count: run `draht-tools graph-hotspots` / `draht-tools graph-clusters` against `.planning/codebase/MAP.json` and cover the domain/application layers (and god nodes) first.
