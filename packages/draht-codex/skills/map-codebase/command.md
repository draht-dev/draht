---
description: Analyze existing codebase before planning — extract architecture, domain model, and test strategy
argument-hint: "[directory]"
allowed-tools: Bash, Read, Write, Edit, Task, Grep, Glob
---

# /map-codebase

Analyze existing codebase before planning, using subagents for parallel analysis.

Directory: $1

> **Tool note**: Invoke `draht-tools <subcommand>` as `node "${PLUGIN_ROOT:-${CLAUDE_PLUGIN_ROOT:-$HOME/.draht/codex-marketplace/plugins/draht}}/bin/draht-tools.cjs" <subcommand>`. For subagents, spawn Codex subagents using the matching Draht agent prompts (for example `architect` and `verifier`).

## Steps
1. Run `draht-tools map-codebase $1`
2. It writes the prose docs (STACK.md, ARCHITECTURE.md, CONVENTIONS.md, CONCERNS.md, DOMAIN-HINTS.md) and the whole-repo living map (MAP.json, MAP.html, GRAPH_REPORT.md) to `.planning/codebase/`; a directory argument scopes only the docs.
   Refresh only the map with `draht-tools map-graph`, on every commit with `draht-tools graph-hook install`, or live in the browser with `draht-tools map-serve`.
   Orient with GRAPH_REPORT.md and the `draht-tools graph-*` commands (`graph-context`, `graph-impact`, `graph-query`, `graph-callers`/`graph-callees`, `graph-path`, `graph-hotspots`, `graph-clusters`), not by reading MAP.json, which is too large to read whole.

3. **Run parallel deep analysis via Codex subagents**:
   Dispatch these two subagents in parallel (single assistant turn, two Codex subagent calls):

   - **Codex subagent** with ``architect` agent prompt` and prompt:
     "Analyze the codebase at $1. Identify bounded contexts from directory structure — look for top-level src/ subdirectories, packages, or modules that encapsulate coherent domain concepts. Note any cross-directory coupling suggesting blurred context boundaries. Extract domain language: collect PascalCase class/interface/type names, key function names, database table/collection names. Look for repeated nouns representing core domain concepts. Output a structured list of: bounded contexts (name + description), domain terms (glossary), aggregates per context, and context relationships (upstream/downstream, shared kernel, ACL).

     End with `STATUS: DONE | DONE_WITH_CONCERNS | NEEDS_CONTEXT | BLOCKED`."

   - **Codex subagent** with ``verifier` agent prompt` and prompt:
     "Analyze the test infrastructure at $1. Discover: test framework(s) in use (check package.json, config files), test directory conventions (co-located, __tests__/, test/), existing coverage configuration and goals, which layers have tests (unit, integration, e2e), gaps and recommendations. Output a structured test strategy report. This is analysis only — do not run the test suite; a project without tests is a finding, not a blocker.

     End with `STATUS: DONE | DONE_WITH_CONCERNS | NEEDS_CONTEXT | BLOCKED`."

4. Read each subagent's `STATUS:` line. `BLOCKED` → STOP rather than write DOMAIN.md or TEST-STRATEGY.md from partial results — `map-codebase` produces foundational artifacts and partial output here causes downstream confusion. `NEEDS_CONTEXT` → supply what it names and re-dispatch. Collect subagent results and merge with the draht-tools output.
5. Create `.planning/DOMAIN.md` (if it doesn't exist). Everything in it is **inferred from code, not confirmed by the user** — mark uncertain context boundaries and ambiguous terms as `(inferred)` so later commands know to confirm rather than build on them. With:
   - `## Bounded Contexts` — one entry per discovered context with a brief description
   - `## Ubiquitous Language` — glossary of extracted domain terms
   - `## Context Map` — how bounded contexts relate (upstream/downstream, shared kernel, ACL)
   - `## Aggregates` — aggregates and their root entities per context
   - `## Domain Events` — any existing event names or patterns discovered
6. Create `.planning/TEST-STRATEGY.md` with: Test Framework, Directory Conventions, Coverage Goals, Testing Levels, Excluded
7. Commit: `draht-tools commit-docs "map existing codebase"`
