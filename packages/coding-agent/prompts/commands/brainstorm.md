---
description: "Refine a fuzzy idea into a written design spec before planning or coding"
argument-hint: "[idea or topic]"
---

# /brainstorm

The pre-planning gate. Before draht's GSD cycle runs, before code is scaffolded, before `/new-project` or `/init-project`, converge on the idea through dialogue and write it to `.planning/specs/`. This command enforces design-first discipline.

For subject-agnostic interrogation that does not presume a project — a spec, raw tickets, an architecture decision, an open discussion — use `/grill`; `/brainstorm` stays the project-creation entry and questions with the same whole-frontier protocol.

Topic: $ARGUMENTS

## Hear the Problem Beneath the Ask

The user's words describe an artifact; the design must serve a need. They are rarely the same thing.

**Procedure:**
1. Separate the stated artifact ("a dashboard") from the underlying need — what decision, pain, or moment does it serve?
2. When the user names a solution, ask what it solves before refining it. Solutions stay candidates until the need is confirmed.
3. State the need back in one sentence ("so the real problem is X — right?") and get an explicit yes before proposing any approach.

**Example:** "I want an admin dashboard" → questioning reveals they check one number, once a week → a scheduled email beats the dashboard by a month of build time.

**Prevents:** a polished spec for the wrong artifact.

## The Hard Gate

> Do NOT invoke any planning command, write any code, scaffold any project, or take any implementation action until you have:
>   1. Worked the question frontier in rounds until it was empty
>   2. Proposed 2–3 approaches with trade-offs
>   3. Presented a structured design and the user has approved it
>   4. Written the design to `.planning/specs/YYYY-MM-DD-<slug>-design.md`

If the user asks to skip ahead ("just build it"), say in one line what skipping risks — usually throwing out the first version — then do what they asked: it is their call. Record the skipped steps as open assumptions in the spec if one gets written.

## The Process

### 1. Explore Context

Before asking anything, read what is on disk — recent git history, the project root, `.planning/`, the README and manifest — and for an existing codebase run `draht-tools map-codebase` and `draht-tools graph-hotspots`, so questions build on what is already known and ideas fit the real architecture.

### 2. Question in Rounds — Ask the Whole Frontier

Most failed projects come from rushing past ambiguity. Map the open decisions as a design tree — every decision branches into the decisions that hang off it. The **frontier** is every question whose prerequisites are already settled. Each round, ask the WHOLE frontier in one message: numbered, foundational → detailed, each question with a *Recommended:* answer line so the user can accept by number ("1 yes, 2: B, 3 later"). A question accepted by number or answered explicitly is **decided**; a recommendation acted on without confirmation is **assumed** and stays flagged. Questions that depend on still-open answers wait for a later round. Environment facts (files, git history, code structure) are your job, never the user's — dispatch a subagent non-blockingly; only the questions downstream of it wait.

Cover, from foundational to detailed: goal and audience, constraints (deadline, budget, team, stack), v1 scope and what is out of it, success criteria and the demoable outcome, the domain's key nouns and verbs, and the risks.

If the project is obviously oversized for one cycle (e.g., "I want to build a social network"), flag it explicitly and propose decomposition into a v1 / v2 / out-of-scope split.

### 3. Propose 2–3 Approaches With Trade-offs

Once you have enough context, propose multiple approaches:
- Approach A: the simplest path. What it sacrifices.
- Approach B: the most flexible. What it costs.
- (Optional) Approach C: the most ambitious. Why it's tempting and why it might be too much.

For each: list trade-offs in plain language (time, complexity, future flexibility, lock-in). Recommend one and say why; the user decides.

### 4. Present the Design

Once an approach is chosen, present the whole design in one message, sections numbered:
1. Goal & non-goals
2. User stories / observable truths
3. Domain model (bounded contexts, key nouns)
4. Architecture sketch (components, data flow)
5. v1 scope (what ships) vs v2/out-of-scope (what doesn't)
6. Open questions / risks

The user approves or adjusts by section number; revise the adjusted sections and present them again until every section is approved.

### 5. Write the Spec to `.planning/specs/`

Once all sections are approved:

```
.planning/specs/YYYY-MM-DD-<topic-slug>-design.md
```

Write spec prose through the `unslop` skill — name mechanisms, not feelings; the spec structure below stays as specified.

The file should include:
- Header with date and approver
- All approved sections
- Open questions section (the things you flagged but didn't resolve)
- Open Questions include the strongest case the design is wrong and why it survives
- Next step: which command picks this up (`/new-project` or `/init-project`)

### 6. Hand Off

Direct the user to the next command:
- Greenfield with no codebase → `/new-project`
- Existing codebase → `/init-project`

Point the user at the spec: `/new-project` and `/init-project` read `.planning/specs/` before they start questioning.

## Workflow

Each later step runs in its own session (`/new` between steps): `/new-project` or `/init-project`, then `/discuss-phase 1`, then `/plan-phase 1`.

## Output

Brainstorming ends with a written spec file in `.planning/specs/`. That file is the artifact, unless the user chose to skip ahead.
