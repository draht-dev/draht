# Changelog

## [Unreleased]

## [2026.12.29-1] - 2026-12-29

### Changed

- test(durable,env): the exit time of a command that outran its timeout may be under its sleep
- fix(durable): a cancelled write or edit no longer leaves the file empty or cut short

## [2026.12.26-1] - 2026-12-26

### Changed

- feat(durable): give programs up to 1 MiB of bash output

## [2026.12.25-1] - 2026-12-25

### Changed

- fix(durable): remove the fixed output limit from compaction summary requests
- fix(coding-agent,durable,env): bash timeout after the shell exited: run time from spawn(), exit code in Durable (badlogic/pi-mono#13526)

### Fixed

- remove pi references leaked by upstream sync

## [2026.12.18-1] - 2026-12-18

### Changed

- fix(durable): read counts the text's UTF-8 size per chunk, not the whole text at every chunk (quadratic at large maxBytes)
- feat(durable,p4): a nested call's subject() also gets its outcome (structuredOutput, details) when it completed without error; the terminal tools keep the terminal they used as the subject, and their card is a row of its own also inside a script, linking to it
- feat(durable,mcp): name the source of image results (badlogic/pi-mono#13300)
- feat(p4): agent tools as things: the agent-tools interface groups them in Settings; code mode and context tools (search, read, handoff) as kinds; coding tools' output limits (WIP: tests to fix)

## [2026.12.16-1] - 2026-12-16

### Changed

- feat: append client token to User-Agent
- fix(agent,coding-agent,durable): tell the model to call script-only tools from codemode
- fix(durable): withdrawn inputs are copied only where the abort keeps them
- fix: update deps with npm audit advisories, deny dependency install scripts
- test(chord,durable): round 1: the stylesheet apps take a port the system picks; the split rule names a describe's slow cases; head comments say why
- test(durable): workerd cases get the 120 s hang guard of Durable's other configs
- test(durable): split the suite's slowest files: sqlite-commit's reference seeds over two files, tools-images' processor reads into their own
- feat(durable): Conversation.abort() answers the inputs it withdrew
- docs(durable): spec 8.8 names the older held run the fault case is about (ERNDL-1852)
- fix(durable): a held run's answer is decided in one place, summary first, and an observer's synchronous throw is always reported (ERNDL-1852)
- fix(durable): onRunEnd resolves every hook before calling any, keeps a held run's summary, and says exactly when it runs (ERNDL-1852)
- feat(durable): onRunEnd, an observe-only hook for every run's end (ERNDL-1852)
- docs(durable): pi.usage's comments name a host's own spend, recorded through recordUsage (a cache refresh)
- fix(durable): ConversationTranscript keeps what did not change and handles gaps as spec 9.3 says
- feat(p4): prompt cache settings on model providers, and cache warming on the worker
- fix(durable): a park stores the recorded intent; a dropped subject is its tool's extension_error
- docs(durable): unescape the last code span in spec 7.6's details paragraph
- fix(durable): say why subject() reads a copy: a first run's execute gets the live arguments, a checkpoint is read-only
- fix(durable): a nested call's subject: its recorded intent, once per settling attempt, reported when dropped
- feat(durable): a tool's summary of a nested call, kept whole where callers list their calls
- fix(durable,coding-agent): derive the form count from forms itself (ERNDL-1783)
- fix(durable): file URL forms round-trip, name by name (ERNDL-1783)
- fix(durable): vary a file URL's decoded path; APFS-proof lookup tests (ERNDL-1783)
- fix(durable): vary only the given spelling, place lazily, name the spelling found (ERNDL-1783)
- fix(durable): tool paths keep Unicode spaces; reads try the path as written first (ERNDL-1783)
- feat(coding-agent): turn off PowerShell 7 telemetry for powershell tool commands (badlogic/pi-mono#13102)
- fix(durable): a parked script's timeout keeps no failed call's whole output; nits (badlogic/pi-mono#12026)
- feat(durable): the sandbox-close test lets the closed run's result arrive late, so the park check sees the run finished (badlogic/pi-mono#12026)
- fix(durable): a parked script's timeout ends as its own failure, from calls read at one point; slots by task ID (badlogic/pi-mono#12026)
- fix(durable): the park rule drops the issued count its idle check implies (badlogic/pi-mono#12026)
- docs: code mode's park in the footguns, the harness guide and the design record's pointers (badlogic/pi-mono#12026)
- fix(durable): the park rule states only what it needs; Earlier is tagged; the deadline task ends with null (badlogic/pi-mono#12026)
- fix(durable): a slot moved by a removal is found by the last slot indexed alone; a test of it (badlogic/pi-mono#12026)
- feat(durable): a call seen parked that runs again keeps the script running: a test (badlogic/pi-mono#12026)
- docs(durable): parking by the slot, one read of the ended batch, the timeout's call list (badlogic/pi-mono#12026)
- feat(durable): tests of review round 1's park findings (badlogic/pi-mono#12026)
- fix(durable): code mode decides a park synchronously by the calls' slots (badlogic/pi-mono#12026)
- feat(durable): a park check reads the call that kept it from parking first: a cost test (badlogic/pi-mono#12026)
- feat(durable): the park tests' support keeps only what they use (badlogic/pi-mono#12026)
- docs(durable): the park check's cost in spec §7.6 (badlogic/pi-mono#12026)
- fix(durable): only a commit that may have parked a nested call starts code mode's park check (badlogic/pi-mono#12026)
- docs(durable): code mode's module comment says how a script parks (badlogic/pi-mono#12026)
- fix(durable): code mode's park relies on the stopped run alone; a park waits for the count's commit (badlogic/pi-mono#12026)
- feat(durable): stock characterization of gated parallel and sequential rounds beside code mode's park (badlogic/pi-mono#12026)
- docs(durable): code mode's park, its tie rule and its deadline task (badlogic/pi-mono#12026)
- feat(durable): the restart matrix drives by submission alone (badlogic/pi-mono#12026)
- feat(durable): a parked script survives SIGKILL of its process, also in its replay (badlogic/pi-mono#12026)
- feat(durable): restart matrix of a parked script, cut before and after every commit (badlogic/pi-mono#12026)
- feat(durable): tests of a parked script's deadline task (badlogic/pi-mono#12026)
- feat(durable): code mode parks while its script waits only on parked nested calls (badlogic/pi-mono#12026)
- fix(tui,coding-agent): insert @-completed files as plain paths, keep @ in tool paths (badlogic/pi-mono#13028)
- fix(durable): a faster image test and a thread test that holds on a loaded machine
- feat: run every package's vitest suite as one run
- feat(codemode,coding-agent): pending namespaces for tools that arrive late

### Fixed

- remove pi references leaked by upstream sync
- remove pi references leaked by upstream sync
- rebrand @earendil-works imports in codemode-park-deadline test

## [2026.12.11-1] - 2026-12-11

### Changed

- feat(durable): an untagged prompt section takes any non-empty key
- feat(env): file search marks the matched characters; p2's @ popover highlights them
- feat(env): fuzzy file search in the pi-env daemon, used by p2's @ completion
- fix(p4): an MCP server's row names its namespace, the kind's version 3 (ERNDL-1572)
- feat(durable): a tool may declare its own code-mode namespace
- docs(durable): spec §8.3: prepare appends the planned pi.system entry, if any, and estimates it (ERNDL-1609)
- docs(durable): review round 1 nits: spec §7.4 paragraph rewrapped, README names new tools too, planSystemEntry's undefined is 'nothing needs appending'; README and spec §12 tell a section change's cache effect from a tool change's (a top-level tool list can change even with positional system messages), the baseline after a compaction or reset written in full (ERNDL-1609)
- fix(durable): review round 1: planSystemEntry returns one entry or none; docs say a changed section keeps its place and qualify the prompt cache claims by provider; tests check the baseline's full order, a head keeping tool deltas, and read the context once (ERNDL-1609)
- fix(durable): a prompt section or tool out of the extensions' order is patched, not the whole prompt or tool set re-sent: planSections plans the minimal patch whatever the order, tool changes are pi-ai's getToolStateChanges as the coding agent declares them; a compaction's baseline restores the order (ERNDL-1609)
- feat(p4,durable): p4's names are pi's: pi.<plugin> kinds and pi__ tool names; pi. is reserved for pi core by convention

### Fixed

- remove pi references leaked by upstream sync

## [2026.12.8-1] - 2026-12-08

### Changed

- feat(durable): pi.live retry backoffs record their start, from (ERNDL-1581)

## [2026.12.7-1] - 2026-12-07

### Changed

- feat(codemode): say what offered tools resolve to in scripts, resolve names without case
- feat(durable): prime subagents with the APIs their task needs
- feat(durable): code mode presents namespaces and api()
- feat(codemode): shared tool discovery with api()
- docs(durable): spec §2.2's input draft takes an optional InputEntry, as §6, the README and the types say
- fix(durable): the live provider e2e cases run only with PI_LIVE_E2E=1, not because ~/.pi/agent/auth.json has credentials (ERNDL-1412, D773)
- fix(durable): the code-mode restart-timeout case moves the Harness's clock past the deadline instead of racing a 300 ms one (ERNDL-1412)
- fix(chord): the tests' waits for an assertion have no deadline of their own: vi.waitFor and expect.poll become waitFor (ERNDL-1412, D737)
- fix(durable): the declined-timer case runs its naps on a clock that stands still until a timer is armed (ERNDL-1412)
- fix(chord, durable): a case's hang guard is 120 s, as the node:test suites'; waits have no deadline of their own and a failed case names the waits it was stuck in (ERNDL-1412, D737)

### Fixed

- remove pi references leaked by upstream sync

## [2026.12.3-1] - 2026-12-03

### Changed

- fix(durable): store indexed strings as plain text (badlogic/pi-mono#12682)
- feat(chord): defineState becomes defineDocument, self.state becomes self.document (ERNDL-1374)
- docs: ERNDL-1340 docs pass: spec §7.3's onDropped sentence (the failure's frames unwound first) and its paragraph rewrapped; testing.md names the probe's probe.image and what the release's worker checks; target-api says the worker's image processor is pi-images on its own thread (ERNDL-1340; docs pass)
- fix(durable): pi-images closes the job an image failed on and calls onDropped in a task of its own, once the failure's frames no longer reach the instance (ERNDL-1340; review round 1)
- feat(durable): the pi-images processor's onDropped, called once each time it drops an instance, so a host can collect its memory at once (ERNDL-1340)
- chore(durable): depend on @earendil-works/pi-images 0.1.1 from the registry (ERNDL-1340)
- fix(durable): round 3 nits: one default idle constant, no redundant unref, a stray import out of a test script, spec §7.3 rewrapped (ERNDL-1340)
- fix(durable): one idle clock for an image thread (its pi-images instance lives as long as the thread), a new thread starts idle so a failed first send still lets it exit; the processor in processor.ts, the installed-wasm loader in installed.ts; docs on animated PNG and JPEG-LS (ERNDL-1340)
- test(durable): an unclonable request without a then property (lint) (ERNDL-1340)
- test(durable): a request that cannot be posted leaves none behind; the held-termination test touches only its own thread (ERNDL-1340)
- fix(durable): the image thread copies the caller's bytes and forgets only itself on exit, one fallback per host, the thread keeps pi-images' instance for its life; any error drops the burst's job; images go back unchanged only under the type their bytes are; ImageEncoder.shrink, the job as encoder; a 12 MP case in a Durable Object (ERNDL-1340)
- test(durable): the encoder starts at the fitted size; tests for idle restarts, non-trap errors, a trap while another image waits, process exit, and the thread fallback (ERNDL-1340)
- feat(durable): a second image processor on pi-images beside Photon, sharing one policy and one Node thread host (ERNDL-1340)
- fix(coding-agent): pass Windows bash commands in an environment variable (badlogic/pi-mono#12369)
- fix(durable, env): FileSystem.flushDir so renames and new files survive a power loss (badlogic/pi-mono#12683) (badlogic/pi-mono#12685)
- fix(durable): an absent conversation rejects as before: the record is taken before the window's read (ERNDL-1289)
- fix(durable): a reader that reused a conversation mount no longer puts it back stale; the first-revision cause corrected, #release kept for the context it drops (ERNDL-1289)
- feat(chord,durable): heap benches for what a followed source and a conversation observer keep (ERNDL-1289)
- fix(durable): conversation view and task graph observers keep no first revision (ERNDL-1289)
- test(durable): the scan guards read entries in ascending order too (the mutation check found it unguarded) (ERNDL-1297)
- fix(chord): statements that bind a limit write it as BOUND_LIMIT (LIMIT +?): SQLite compiled a bare LIMIT ? again at every run; Durable's SqliteStorage scans too; a test per read kind counts compiles (ERNDL-1297)
- fix(durable): report truncated nested text on codemode results
- feat(ai): report image output tokens in usage
- fix(mcp,ai,agent,coding-agent,tui): read large streamed lines and events in linear time (badlogic/pi-mono#12451)
- fix(coding-agent): find Git Bash of git on PATH on Windows (badlogic/pi-mono#12494)
- feat(chord): openStore and importStore resolve with ChordStore; clearStaleLock exported from workers/child; a plugin kind's first build runs in the component's context (ERNDL-1060, ERNDL-1061)

### Fixed

- rebrand the pi-durable import in the pi-images thread test script
- remove pi references leaked by upstream sync
- use @draht imports in observer-heap-bench (rebrand of upstream 17ca0c99b)

## [2026.11.23-1] - 2026-11-23

### Breaking Changes

- Chord v2 replaces Chord v1, and @draht/durable, the durable agent harness built on it, is added
