---
name: loop-workflow
description: Design check-gated agent loops (/orchestrate-loop, ralph-style) — use when work must iterate until a deterministic check passes, or when choosing between a loop and one-shot orchestration.
---

# Loop Workflow

A loop is an agent repeating cycles of work until a stop condition is met. The discipline: **the loop closes on a check, not on a feeling of doneness.** Without a check that produces pass/fail, "looks done" is the only signal available and the human becomes the verification loop.

## The Four Hand-offs

Every loop is defined by what gets handed off to it:

| Loop | Hand off | Draht surface |
|---|---|---|
| Turn-based | the check | TDD cycle inside one task (red → green → refactor → verify) |
| Goal-based | the stop condition | `/orchestrate-loop` (deterministic check + max iterations) |
| Phase-based | the spec | `/execute-phase` → `/verify-work` → `--gaps-only` cycle |
| Session-based | the process | GSD per-phase cycle (`/discuss-phase → /plan-phase → /execute-phase → /verify-work`), fresh context each step |

Pick the smallest loop that fits: a failing test needs the TDD loop, not a goal loop; a roadmap phase needs the phase cycle, not an ad-hoc goal loop.

## Anatomy of a Sound Loop

1. **Deterministic check** — a command whose exit code proves the goal. The loop is only as good as its check; a near-perfect verifier is the highest-leverage component of any loop.
2. **Explicit stop conditions** — criterion met, max iterations, stall. Every loop needs a bound; an unbounded loop is a bug, not persistence.
3. **Independent evaluation** — the agent doing the work never decides completion. Re-run the check outside the worker; route the final verdict to a fresh-context evaluator. Agents systematically overrate their own work.
4. **Recoverable state** — every iteration commits and appends a progress log, so any iteration can die without losing the loop. Fresh iterations run a startup ritual: read the progress log, run the check, observe before changing anything.
5. **One increment per cycle** — small verified steps beat one-shot attempts. Batching increments hides which change broke the check.

## Guardrails

- Tests and the check are immutable inside a loop; weakening either to make it pass means revert and stop.
- A stall — the same failure signature twice in a row — means change the inputs, consult the `advisor`, or stop.
- Keep checks fast and their output terse (failures only), so re-runs do not burn hours.

## Interaction With Other Disciplines

- `verification-gate` supplies the evidence rules for reading loop results: label them observed / derived / assumed
- `tdd-workflow` is the innermost loop; `/orchestrate-loop` wraps the same shape at goal level
- `atomic-reasoning` cuts the increments: an increment is well-cut only if its check can fail while all others pass
- `model-tiering` sets the economics: loops are volume work, so workers run on the executor tier while steering (the orchestrating context, `advisor`, `spec-reviewer`) stays on the strongest tier — most loop tokens bill at the worker rate

## Scope

This skill is the discipline reference behind `/orchestrate-loop` and the retry mechanics in `/execute-phase` and `/verify-work`.
