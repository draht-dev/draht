# Changelog

## [Unreleased]

### Changed

- skill and agent descriptions are one sentence on what the skill or agent is for and when to use it, instead of trigger-phrase lists that over-fire on current models
- commands, skills, and agents drop scaffolding written for weaker models: Iron Laws, red-flag and rationalization tables, "Before You Send" self-checks, all-caps emphasis, rules restated within a file or across command, agent, and skill, textbook TDD/DDD/review/debugging/writing content, and magic numbers
- command-wrapper skills tell the model that the user's request wins over the template
- the per-prompt status reminder is capped at one short sentence instead of the whole STATE.md status paragraph, and the session-start summary drops "Last activity" and dates the CONTINUE-HERE handoff
- the lesson the post-phase hook writes to STATE.md is a description of what failed, not an instruction

### Fixed

- command, agent, and skill prompts no longer contradict each other: `/orchestrate`, `/execute-phase`, and the GSD workflow send a reviewer's `BLOCKED` back to the implementer instead of stopping, the implementer template implements one task per dispatch, the debugger fixes only when the caller asks, the architect follows the caller's output format, the TDD skip lists agree, `/fix` and the debugging protocol stop once every ranked hypothesis is falsified, and regression runs use the tests the project designates
- prompts and hooks no longer point at commands or files that do not exist or are too large to read: `draht-tools verify-milestone`, `draht-tools research`, reading the multi-megabyte `MAP.json`, `draht create-fix-plan` (now `draht-tools create-fix-plan`), and `gsd-*` command names
- the security-auditor labels unconfirmed findings `suspected` instead of dropping them, and the spec-reviewer lists every failure instead of stopping at the first
- the brainstorming skill no longer fires on everyday phrases or makes the user confirm before skipping ahead, and the triage, why, fix, quick, review, and create-verification-skill wrappers describe themselves for explicit use
- the judge hook no longer attributes an automatic rejection to the human, keeps the implementation on a green-stage rejection, and no longer overrides a newly typed prompt; the post-edit and Stop hooks ask to fix only what the change introduced and relay only gate errors
- model-tiering and `/orchestrate` follow Anthropic's current cost and quality measurements (tune one model before adding a second; delegate only work larger than one context or routine work with a long cost tail)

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
