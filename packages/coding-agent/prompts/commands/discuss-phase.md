---
description: "Capture implementation decisions before planning a phase"
argument-hint: "<phase-number>"
---

# /discuss-phase

Capture implementation decisions before planning a phase.

Phase: $1

## Steps
1. Run `draht-tools phase-info $1` to load phase context
2. Identify gray areas based on what's being built; always include testability (what needs tests, at which level) and domain boundaries (bounded contexts in play, existing domain terms to respect, aggregates touched).
3. Present the whole frontier of open decisions in one numbered round — every question whose prerequisites are settled, each with a recommended answer the user can accept by number; defer questions that depend on still-open answers to the next round. Environment facts are your job, never the user's — dispatch a subagent and only hold back the questions downstream of it.
4. If `.planning/DOMAIN.md` exists, load it and validate discovered terms against the glossary. Add any new domain terms found during discussion.
5. Record decisions with `draht-tools save-context $1` — label each entry **decided** (the user explicitly chose) or **assumed** (you inferred from context). An answer accepted by number counts as decided. Assumed entries are flagged for confirmation; a plan built on an unlabeled assumption fails silently later.
6. Commit: `draht-tools commit-docs "capture phase $1 context"`
7. Tell the user to start a new session (`/new`) and run `/plan-phase $1`.
