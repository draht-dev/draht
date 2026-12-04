# Changelog

## [Unreleased]

### Added

- add the /handoff command, which writes a handoff document a fresh session, another host, or a colleague can continue from, with no `.planning/` needed (adapted from mattpocock/skills handoff, MIT)
- add the pr skill for pull request bodies: Summary, before/after Evidence, and Merge Danger, under the repo's own PR template when it has one (adapted from mattpocock/skills pr, MIT)
- add the hackathon skill, which takes a hackathon project from the sponsor challenge page to a working demo, solo or as a team: scout the prize tracks, pick an idea, slice it into owned tickets, and build with parallel agents in worktrees; it carries a rules-file template, a GitHub-issue board script for teams, and a recipe for reading Notion and Devpost pages

### Changed

- /review accepts a git ref as its scope, stops before dispatching subagents when the ref does not resolve or the diff is empty, and finds a spec for spec-reviewer without GSD: a spec or issue named in the arguments, issue references in the reviewed commits, or a matching spec file (adapted from mattpocock/skills code-review, MIT)
- loop-workflow states a red-first rule (run the check once before the first iteration; a check that already passes stops the loop), and orchestrate-loop and saga-spawner apply it
- saga-spawner blocks a beat whose check already passes on main, counts stale leases as spent attempts, lands BLOCKED beats as draft PRs, and writes beat PR bodies per the pr skill
- the draht router sends default handoffs to handoff and keeps pause-work for GSD projects

## [2026.11.24-1] - 2026-11-24

### Added

- add the /questionnaire command and the writing-for-agents skill

### Changed

- separate sagas, orchestrate, and loops from GSD

### Fixed

- give /grill a done condition and route test-audit in the draht router

## [2026.11.21-1] - 2026-11-21

### Fixed

- build the graph engine with Go 1.26.11 (security release)

## [2026.11.19-1] - 2026-11-19

### Added

- run kg in the Go engine with output identical to the JavaScript engine
- align Go engine with CJS parity
- port graphify-parity graph fixes into the Go draht-graph engine
- kg engine — graphify-parity symbol-level knowledge graph
- graphify parity for the living map — barrel exports, query recall, Insights view
- kg engine — graphify-parity symbol-level knowledge graph
- graphify parity for the living map — barrel exports, query recall, Insights view

### Changed

- add kg build step 2b to map-codebase at the skill source of truth

### Fixed

- kg reads comparisons and pattern defaults in parameter lists correctly
- kg keeps calls in default values and reads parameter lists by binding
- kg no longer links shadowed names or type signatures as calls
- resolve kg workspace subpath imports through package exports
- keep star-barrel names whose re-export target stars them in
- keep kg declaration headers, type imports and wiki pages accurate
- resolve local export aliases before comparing star-export binding origins
- accept generic class headers, compare star origins by binding, bound wiki names
- address Greptile round-6 findings on kg parsing and star origins
- use lookbehind in kg call scans so nested calls are not consumed
- harden default-decl regex, retract stale star copies, isolate query test
- keep multiline function headers open and guard namespace-call receivers
- address Greptile review findings on kg engine and star expansion
- classify named default declarations as the default export
- address CodeRabbit re-review findings on export extraction
- address CodeRabbit review findings on knowledge-graph parity
- address Greptile P1 findings — expansion fixpoint, Go aliases, Rust impl methods

## [2026.11.14-1] - 2026-11-14

### Added

- ship test audit prompt and plugin skills

### Changed

- clarify skill distribution and update install instructions

## [2026.10.31-1] - 2026-10-31

### Added

- add opt-in per-file token budgets for draht and the Claude Code and Codex plugins

### Fixed

- generate the budget runtime bundle identically under hoisted and isolated installs
- pair moved files by shared content and leave deletions of ignored files uncharged
- keep allowances for files Git ignores temporarily and pair moves by content first
- harden checks for new worktrees, missing Git, named pipes, stale locks, moves, and ignored files
- run checks in the compiled binary without Node and preflight Codex apply_patch edits

## [2026.10.23-1] - 2026-10-23

### Added

- validate hybrid prompts with confined model comparisons
- streamline agent prompts and add deterministic verification

### Changed

- bump Node.js for Oct 2026 security releases

### Fixed

- enforce patched Node versions per release line
- avoid stale passes across input boundaries

## [2026.10.8-1] - 2026-10-08

### Changed

- refresh model ids to Opus 5.5, Sonnet 5, Fable 5.1 and GPT-6

## [2026.10.4-1] - 2026-10-04

### Added

- add the explainers discipline skill
- add an STE-lite controlled register to unslop

## [2026.9.5-1] - 2026-09-05

### Added

- judge the gates a session writes, not the decisions it made
- ship the judge queue and the draht status line
- add /triage external issue-report triage command skill
- add blast-radius impact-analysis discipline skill
- add /create-verification-skill command skill
- add typescript-discipline skill
- add epistemics discipline skill (confidence tiers for investigation findings)
- add unslop prose discipline skill
- /speak command + speaker subagent — ElevenLabs TTS voice output
- enforce comment discipline across code-writing and review surfaces
- question in whole-frontier rounds, not one at a time
- add versatile /grill frontier interrogation command
- hold fix-plan reproducing tests to the red-capable standard
- reproduction-first operating brief for the debugger agent
- reproduction-loop ladder and ranked hypotheses in debugging-workflow
- gate Phase 1 on a red-capable reproduction loop and rank Phase 3 hypotheses
- add resolve-conflicts command skill and prompt
- add Codex saga-spawner equivalent
- add saga-spawner skill — saga graph of beats, reconciliation loop for cloud routines
- add cinematic continuation skill
- record symbol signatures behind --symbol-signatures
- add java, ruby and shell import resolution
- resolve python/go/rust imports behind --experimental-lang-edges
- Phase 4 — cross-platform build, release CI, and the opt-in Go engine cutover
- Phase 3 — GRAPH_REPORT.md, MAP.html viewer, and the graph-* commands
- Phase 2 — clustering, hotspots, containers, symbols, call graph, flows
- add Go knowledge-graph engine (Phase 1: AST, concurrency, incremental cache)

### Changed

- changelog the auto-enable install fix
- fix roster drift across plugin READMEs and install banner
- route /triage in the draht router and the /fix entry path
- route blast-radius in the draht router
- route create-verification-skill in the draht router
- route typescript-discipline in the draht router
- route /why against /fix, debugging-workflow, and the draht router
- route unslop in the draht router and fix the stale discipline count
- skip redundant claude plugin enable/disable calls after install
- record this branch's unchangelogged user-visible changes
- fix agent and skill roster drift in plugin surfaces
- list orchestrate-loop and resolve-conflicts in plugin READMEs
- prune the Atomic Reasoning stamp from command skill sources
- correct the shipped skill, command and agent inventories
- preserve unified-installer partial state before rebase

### Fixed

- keep the release gate green under an npm banner and a slow sandbox start
- re-contend on lock identity churn instead of crashing
- correct the /review rung-4 rationale about subagent capabilities
- tolerate claude auto-enabling the plugin on install
- align implementer TDD commit prefixes with red:/green:
- close scanner and installer publishability blockers
- preserve marketplace registration rollback
- close transaction recovery gaps
- bound installer archive handling
- verify transactional updates
- bound consumers and validate provenance
- close runtime integrity and backpressure gaps
- make marketplace updates atomic
- harden graph engine coordination and provenance
- harden runtime installers
- support publication locks on Windows
- coordinate graph publication across processes
- make signatures private and defaults compatible
- make SSE client handling concurrent
- bound cache commits and scope arrow signatures
- bound cache reads during file growth
- gate npm publish on graph assets
- make symbol signatures safe and explicit
- harden map serving and cache loading
- make the regex-pinned cutover actually byte-clean; key the cache on the grammar set
- make every subcommand discoverable from `help`

## [2026.7.12] - 2026-07-12

### Changed

- migrate workspace checks to TypeScript 7

## [2026.7.11] - 2026-07-11

### Added

- add advisor agent, loop mode, and model-tiering guidance
- overhaul map-graph clustering, MAP.html viewer, map-serve
- pin reviewer and spec-reviewer to opus
- lessons accumulation and standing-spec digest per session
- enforce quality gates in the harness, not prose

### Changed

- reference advisor and model-tiering in stall guidance

### Fixed

- fix YAML parse error in advisor agent frontmatter
- force-refresh plugin copy on reinstall
- keep plugin manifests in lockstep with package version

## [2026.7.7-1] - 2026-07-07

### Added

- mirror operating-manual weave into agents, commands, skills

## [2026.6.11] - 2026-06-11

### Added

- add Concepts, Knowledge Graph, and Calls views to MAP.html
- wire knowledge-graph steps into GSD workflow commands and skills
- add graphify-style knowledge graph engine and query CLI
- introduce @draht/tools package with map-graph and map-serve commands

### Changed

- extend map-codebase prompt with map-graph and map-serve usage

### Fixed

- deepen flow extraction so entries stop dead-ending

## [2026.5.12] - 2026-05-12

### Added

- flag plan placeholders and empty sections in validate-plans
- refresh gsd-workflow skill with subagent roster and STATUS protocol
- add verification-gate, brainstorming, debugging-workflow, atomic-reasoning skills
- integrate spec-reviewer, STATUS protocol, and Red Flag gates across commands
- rewrite /fix as 4-phase systematic debugging protocol
- add spec-reviewer agent for per-task spec compliance
- add STATUS protocol footer to all subagents
- add configure subcommand and agent model defaults

## [2026.4.25] - 2026-04-25

### Changed

- bump workspace version to 2026.4.25

## [2026.4.23] - 2026-04-23

### Added

- expand security-auditor with CVE checks and zero-day patterns
- add draht-claude plugin package
