# Changelog

## [Unreleased]

### Fixed

- Raised the `ws` peer and dev range to `^8.23.0`, fixing a memory-exhaustion DoS from unbounded automatic pong replies ([GHSA-37g9-w4hg-h9qr](https://github.com/advisories/GHSA-37g9-w4hg-h9qr), CVE-2026-140009).

## [2026.11.27-1] - 2026-11-27

### Changed

- fix(chord,p2): start a backup over when its remote copy was deleted
- refactor(chord,p2): remove sync writer epochs

## [2026.11.23-1] - 2026-11-23

### Breaking Changes

- Chord v2 replaces Chord v1, and @draht/durable, the durable agent harness built on it, is added
