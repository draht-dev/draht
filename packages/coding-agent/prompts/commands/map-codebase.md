---
description: "Analyze existing codebase before planning"
argument-hint: "[directory]"
---

# /map-codebase

Analyze existing codebase before planning, using subagents for parallel analysis.

Directory: $1

## Steps
1. Run `draht-tools map-codebase $1`
2. It writes the prose docs (STACK.md, ARCHITECTURE.md, CONVENTIONS.md, CONCERNS.md, DOMAIN-HINTS.md) and the whole-repo living map (MAP.json, MAP.html, GRAPH_REPORT.md) to `.planning/codebase/`; a directory argument scopes only the docs.
   Refresh only the map with `draht-tools map-graph`, on every commit with `draht-tools graph-hook install`, or live in the browser with `draht-tools map-serve`.
   Orient with GRAPH_REPORT.md and the `draht-tools graph-*` commands (the orchestrator runs them and pastes the output into subagent prompts), not by reading MAP.json, which is too large to read whole.
3. **Run parallel deep analysis via subagents:**
   Use the `subagent` tool in **parallel mode** with these tasks:
   - `architect` agent: "Analyze the codebase at $1. Identify bounded contexts from directory structure — look for top-level src/ subdirectories, packages, or modules that encapsulate coherent domain concepts. Note any cross-directory coupling suggesting blurred context boundaries. Extract domain language: collect PascalCase class/interface/type names, key function names, database table/collection names. Look for repeated nouns representing core domain concepts. Output a structured list of: bounded contexts (name + description), domain terms (glossary), aggregates per context, and context relationships (upstream/downstream, shared kernel, ACL). End with `STATUS: DONE | DONE_WITH_CONCERNS | NEEDS_CONTEXT | BLOCKED`."
   - `verifier` agent: "Analyze the test infrastructure at $1. Discover: test framework(s) in use, test directory conventions, existing coverage configuration and goals, which layers have tests (unit, integration, e2e), gaps and recommendations. Output a structured test strategy report. This is analysis only — do not run the test suite; a project without tests is a finding, not a blocker. End with `STATUS: ...`."

4. Read each subagent's `STATUS:` line. `BLOCKED` → STOP rather than write DOMAIN.md or TEST-STRATEGY.md from partial results — partial output here corrupts downstream phases. `NEEDS_CONTEXT` → supply what it names and re-dispatch. Collect subagent results and merge with the draht-tools output.
5. Create `.planning/DOMAIN.md` (if it doesn't exist). Everything in it is **inferred from code, not confirmed by the user** — mark uncertain context boundaries and ambiguous terms as `(inferred)` so later commands know to confirm rather than build on them. With:
   - `## Bounded Contexts` — one entry per discovered context with a brief description
   - `## Ubiquitous Language` — glossary of extracted domain terms
   - `## Context Map` — how bounded contexts relate (upstream/downstream, shared kernel, ACL)
   - `## Aggregates` — aggregates and their root entities per context
   - `## Domain Events` — any existing event names or patterns discovered
6. Create `.planning/TEST-STRATEGY.md` with:
   - `## Test Framework` — chosen framework and rationale
   - `## Directory Conventions` — where test files live relative to source
   - `## Coverage Goals` — target coverage percentage and which paths are critical
   - `## Testing Levels` — what is tested at unit level vs integration vs e2e, with examples
   - `## Excluded` — what is explicitly not tested and why
7. Commit: `draht-tools commit-docs "map existing codebase"`
