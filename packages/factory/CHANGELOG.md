# Changelog

## [Unreleased]

### Added

- Initial self-improving factory package: scheduled measure-plan-build cycles on a factory-owned integration branch with tamper detection, owner-set markers, test-first beats with frozen checks, an evidence-gated lesson library promoted only by replay, held-out confirmation and an owner decision, owner decisions with autonomy levels, and reports over file, command, Telegram (user allow-list), Slack webhook and MCP channels.
- Durable harness (`executor.harness: durable`): beat sessions run through `draht-durable` and live in a store, so an attempt cut off by a crash of the factory is continued by the next cycle in the same worktree and session instead of starting over.
