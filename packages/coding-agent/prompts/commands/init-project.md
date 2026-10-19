---
description: "Initialize planning for an existing project"
argument-hint: "[focus area]"
---

# /init-project

Initialize planning framework for an existing project: codebase mapping → questioning → domain model → requirements → roadmap.

Focus: $ARGUMENTS

Use this when you have an existing codebase and want to add structured planning.
For greenfield projects, use `/new-project` instead.

## Steps
1. Run `draht-tools init` to check preconditions (git repo, etc.)
2. Run `draht-tools map-codebase` to build a structural map of the existing code
3. Analyze the codebase map to understand architecture, tech stack, and conventions
4. If `.planning/specs/` holds a design spec for this work (from brainstorming), read it and ask only what it leaves open. Then run the deep questioning phase (Rules below), covering:
   - What is this project? Who uses it?
   - What are the current pain points or goals?
   - What is MVP vs aspirational scope?
   - What constraints exist (infra, team size, deadlines)?
5. Run `draht-tools create-project` with gathered info
6. Run `draht-tools create-domain-model` to define bounded contexts, entities, and ubiquitous language
7. Create `.planning/DOMAIN.md` with `## Bounded Contexts`, `## Ubiquitous Language` (glossary: term → definition), `## Context Map`, `## Aggregates`, and `## Domain Events`.
8. Create `.planning/TEST-STRATEGY.md` with `## Test Framework`, `## Directory Conventions`, `## Coverage Goals`, `## Testing Levels`, and `## Excluded`.
9. Run `draht-tools create-requirements` with v1/v2/out-of-scope (map requirements to bounded contexts)
10. Run `draht-tools create-roadmap` with phases
11. Run `draht-tools init-state`
12. Git commit via `draht-tools commit-docs "initialize project planning"`
13. Tell the user to start a new session (`/new`) and run `/discuss-phase 1`.

## Rules
- Ask the whole frontier per round — numbered, each with a recommended answer; the user replies by number, and accepted-by-number counts as decided
- Questions that depend on still-open answers wait for a later round
- Finding facts is your job, never the user's — dispatch a subagent for anything the environment can answer and keep asking the rest of the frontier while it runs
- When the focus names a solution ("migrate to X"), ask what problem it solves — the existing code may admit a smaller answer
- Respect what already exists — do not propose rewriting working code
- Stop when you have: current state, goals, MVP scope, constraints, success criteria
