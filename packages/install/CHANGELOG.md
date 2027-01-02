# Changelog

## [2027.1.2-1] - 2027-01-02

### Fixed

- migrate to Zod 4 and update minimatch and node-forge

## [2026.12.4-2] - 2026-12-04

### Added

- add the hackathon skill, from the challenge page to a working demo, solo or as a team
- add /handoff and pr; red-first loops; /review takes a git ref (#59)

## [2026.11.24-1] - 2026-11-24

### Added

- add the /questionnaire command and the writing-for-agents skill

## [2026.11.14-1] - 2026-11-14

### Changed

- count the test-audit skill in the canonical skill inventory

## [2026.10.31-1] - 2026-10-31

### Added

- add opt-in per-file token budgets for draht and the Claude Code and Codex plugins

## [2026.10.23-1] - 2026-10-23

### Added

- streamline agent prompts and add deterministic verification

## [2026.10.8-1] - 2026-10-08

### Changed

- refresh model ids to Opus 5.5, Sonnet 5, Fable 5.1 and GPT-6
- stamp versions by UTC day and promote at 02:00 UTC

## [2026.10.4-1] - 2026-10-04

### Added

- add the explainers discipline skill

### Changed

- feat: build with TypeScript 7 and run sources with plain node

## [2026.9.5-1] - 2026-09-05

### Added

- ship the judge queue and the draht status line
- add /triage external issue-report triage command skill
- add blast-radius impact-analysis discipline skill
- add /create-verification-skill command skill
- add typescript-discipline skill
- mirror plain-skill extra files through the skills generator
- add epistemics discipline skill (confidence tiers for investigation findings)
- add unslop prose discipline skill
- /speak command + speaker subagent — ElevenLabs TTS voice output
- add versatile /grill frontier interrogation command
- add resolve-conflicts command skill and prompt
- pin the --json contracts and guard ~/.draht ownership
- complete production command package
- wire the skills artifact equality gate into root npm run check
- gate hand-mirrored plugin skills with byte-exact pair identity
- canonicalize saga-spawner as the 10th neutralized discipline

### Changed

- make the release gate deterministic on a loaded macOS machine
- skip redundant claude plugin enable/disable calls after install
- preserve unified-installer partial state before rebase

### Fixed

- validate scalars in the canonical committed crash tail
- require canonical commit crash tail
- close final recovery and release gaps
- harden crash artifact recovery
- preserve concurrent cache winners
- close final release blockers
- harden lock and cache races
- close production recovery gaps
- record external effects before calls
- report unrolled host effects
- close scanner and installer publishability blockers
