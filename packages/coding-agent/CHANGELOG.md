# Changelog

## [2027.1.2-1] - 2027-01-02

### Fixed

- migrate to Zod 4 and update minimatch and node-forge

## [2027.1.1-1] - 2027-01-01

### Changed

- fix(coding-agent): replace delisted Moonshot default and test references
- feat(ai): add Grok 5 Beta support

### Fixed

- remove pi references leaked by upstream sync

## [2026.12.30-1] - 2026-12-30

### Changed

- replace Pi screenshots with Draht terminal captures

## [2026.12.26-1] - 2026-12-26

### Changed

- fix(coding-agent): update semver to 7.8.6 and vite to 8.3.7 for security advisories
- bump undici
- bump node-forge

## [2026.12.25-1] - 2026-12-25

### Changed

- feat(chord): remove the app kit and the workers component
- fix(coding-agent,durable,env): bash timeout after the shell exited: run time from spawn(), exit code in Durable (badlogic/pi-mono#13526)
- feat(coding-agent): clarify Radius MCP offer
- feat(ai): expose preferred provider ordering

### Fixed

- remove pi references leaked by upstream sync

## [2026.12.22-1] - 2026-12-22

### Changed

- fix(ai,coding-agent): send the User-Agent client token to first-party services only
- feat(agent): honor the Radius model default

## [2026.12.21-1] - 2026-12-21

### Changed

- feat(agent): support provider model defaults
- fix(agent): drop stale models on scoped refresh
- fix(coding-agent): mark the top of the chat after a live compaction (badlogic/pi-mono#13381)
- fix(agent): preserve scoped model availability
- fix(coding-agent): drop token counts from thinking level descriptions (badlogic/pi-mono#13372)
- fix(ai,coding-agent): fix main CI (removed OpenRouter model, flaky MCP OAuth port test) (badlogic/pi-mono#13359)
- fix(ai,coding-agent): set Gemini API flags in the catalog, not from the model ID
- feat(ai,coding-agent): add Gemini Helium to Google AI Ultra and make it the default
- feat(agent): warn on Radius PAYG overflow
- docs(agent): clarify Radius billing label semantics
- feat(agent): show Radius membership or PAYG label
- refactor(agent): extract billing label

### Fixed

- the scoped-timeout remote catalog test names a catalog URL

## [2026.12.19-1] - 2026-12-19

### Added

- session_before_compact can return customInstructions

## [2026.12.18-1] - 2026-12-18

### Changed

- fix(mcp): revert the URI label before embedded image resources
- feat(durable,mcp): name the source of image results (badlogic/pi-mono#13300)
- feat(coding-agent): name the file in read's image results (badlogic/pi-mono#13298)

## [2026.12.17-1] - 2026-12-17

### Changed

- fix(coding-agent): show the full transcript while Ctrl+G opens an external editor in fullscreen mode

## [2026.12.16-1] - 2026-12-16

### Changed

- feat: append client token to User-Agent
- fix(agent,coding-agent,durable): tell the model to call script-only tools from codemode
- fix(coding-agent): auth-storage's test runs isolated; a bash truncation test checks for line-4001, not 4001
- feat(coding-agent): decision and image models in models.json (badlogic/pi-mono#13224)
- feat(ai): add Cloudflare's Clef 2 decision model to Workers AI (badlogic/pi-mono#13222)
- fix: update deps with npm audit advisories, deny dependency install scripts
- fix(durable,coding-agent): derive the form count from forms itself (ERNDL-1783)
- fix(coding-agent): file URL forms round-trip; findFile stops on abort (ERNDL-1783)
- fix(coding-agent): one lookup rule for every file tool (ERNDL-1783)
- fix(coding-agent): tool path lookup by existence, in queue order, abortable (ERNDL-1783)
- fix(coding-agent): tool paths keep Unicode spaces; reads try the path as written first (ERNDL-1783)
- fix(ai,coding-agent): drop the unreachable Radius legacy catalog import and update its tests (main CI red since a777bd5ff)
- fix(coding-agent): keep the shell found on Windows while its file exists (badlogic/pi-mono#13103)
- feat(coding-agent): turn off PowerShell 7 telemetry for powershell tool commands (badlogic/pi-mono#13102)
- houskape@gmail.com
- fix(coding-agent): keep OAuth refreshes of a replaced session's model runtime at exit (badlogic/pi-mono#13085)
- fix(coding-agent): stop ssh prompting over the TUI in the package update check (badlogic/pi-mono#13081)
- fix(tui,coding-agent): larger visibleWidth cache, keep the session name between frames (badlogic/pi-mono#13078)
- fix(tui,coding-agent): stop Box sampling its background on every frame (badlogic/pi-mono#13061)
- fix(tui,coding-agent): stop unchanged components from costing work on every frame (badlogic/pi-mono#13060)
- fix(ai,coding-agent): fix CI after upstream catalog and settings changes (badlogic/pi-mono#13058)
- fix(tui,coding-agent): only style Markdown links the terminal can open
- fix(coding-agent): skip the Mermaid lex for text without a Mermaid block (badlogic/pi-mono#13056)
- fix(tui,coding-agent): insert @-completed files as plain paths, keep @ in tool paths (badlogic/pi-mono#13028)
- feat: run every package's vitest suite as one run
- fix(coding-agent): dedupe paths by real path and platform casing (badlogic/pi-mono#13027)
- fix(coding-agent): compare served model IDs in cache miss detection (badlogic/pi-mono#13024)
- fix(env,ai,coding-agent): four tests that failed CI at random, one of them a daemon bug
- fix(coding-agent): name the current model in the prompt extensions see after a model switch
- feat(codemode,coding-agent): pending namespaces for tools that arrive late

### Fixed

- remove pi references leaked by upstream sync
- the permission gate tests follow the tools in keeping a leading @
- give the permission dialog test's fake editor invalidate()
- remove pi references leaked by upstream sync
- build the graph engine with Go 1.26.12 (security release)

## [2026.12.11-1] - 2026-12-11

### Changed

- fix(coding-agent): send llama.cpp effort levels with enable_thinking in chat_template_kwargs (badlogic/pi-mono#12994)
- fix(coding-agent): offer llama.cpp template effort levels and keep thinking for sleeping and unloaded models (badlogic/pi-mono#12992)
- fix(coding-agent): the #11613 regression test writes its ticks from one process
- fix(coding-agent): wait for the held refresh lock before the cancelled sign-in test starts
- fix(coding-agent): keep a Bun launcher shebang across bun self-updates
- chore(radius): default to deepseek-v4.1-flash
- feat(coding-agent): name the model in the system prompt (badlogic/pi-mono#12969)
- fix(coding-agent): exported session header counts all usage (badlogic/pi-mono#12763)
- Google AI Ultra plan (badlogic/pi-mono#12614)
- Revert "feat(ai): enforce supportsTemperature across chat APIs and gateways"
- fix(coding-agent): follow-ups to model rank and label (badlogic/pi-mono#12926)
- feat(ai,tui,coding-agent): rank and label models; list llama.cpp presets above cache copies and drafts (badlogic/pi-mono#12926)

### Fixed

- remove pi references leaked by upstream sync
- remove pi references leaked by upstream sync
- codemode tools.read returns the whole selected text instead of truncating at 2000 lines or 50KB
- run codemode scripts without asking in auto mode, so headless runs can use codemode
- remove pi references leaked by upstream sync

## [2026.12.8-1] - 2026-12-08

### Changed

- fix(coding-agent): refresh the llama.cpp catalog from LLAMA_BASE_URL without a stored credential (badlogic/pi-mono#12903)
- feat(ai): enforce supportsTemperature across chat APIs and gateways

### Fixed

- remove pi references leaked by upstream sync

## [2026.12.7-1] - 2026-12-07

### Changed

- feat(codemode): say what offered tools resolve to in scripts, resolve names without case
- feat(coding-agent): codemode lists namespaces and points to api()
- feat(mcp): declarability check, titled content blocks, better summaries
- feat(codemode): shared tool discovery with api()
- feat(ai,coding-agent): add Baseten decision models
- feat(ai,coding-agent): add OpenCode Zen and Go decision models
- fix(coding-agent): warn when keybindings.json cannot be parsed (badlogic/pi-mono#12818)
- fix(coding-agent): don't install or update-check project autoload:false deltas over global packages (badlogic/pi-mono#12817)
- fix(coding-agent): update minimatch to 11.0.9
- fix(coding-agent): compare resolved paths in the clone-in-another-cwd test so it passes on macOS
- feat(coding-agent): let extensions record usage with pi.appendUsage()

### Fixed

- remove pi references leaked by upstream sync

## [2026.12.6-1] - 2026-12-06

### Changed

- docs(coding-agent): note that Pi ignores skill allowed-tools (badlogic/pi-mono#12784)
- fix(coding-agent): resolve auth print --model for env and models.json keys (badlogic/pi-mono#12783)
- fix(coding-agent): copy skill name and description so SKILL.md is not retained (badlogic/pi-mono#12781)

## [2026.12.5-1] - 2026-12-05

### Added

- send an attached client the conversation so far and each tool call as its own frame
- export the attach socket server for hosts other than an AgentSession
- export the permission gate for hosts that run tools outside an AgentSession

## [2026.12.4-2] - 2026-12-04

### Added

- add the hackathon skill, from the challenge page to a working demo, solo or as a team
- add /handoff and pr; red-first loops; /review takes a git ref (#59)
- Matrix coding-agent gateway + RPC model allowlist (#56)

### Changed

- trim agent, command and skill prompts for frontier models + skill-routing eval (#57)
- document the standalone install.sh and correct skill and MCP claims (#55)

### Fixed

- read a loaded skill's own files without a permission prompt
- run rlm sandbox suites in CI; subagents inherit session-only project trust (#58)
- allow release payloads beyond 2 MiB beside the binary (#61)

## [2026.12.4-1] - 2026-12-04

### Fixed

- keep resolver commands out of failure messages

## [2026.12.3-2] - 2026-12-03

### Fixed

- bump cross-spawn to 7.1.2, fixing a Windows command injection through npm.cmd and npx.cmd shims

## [2026.12.3-1] - 2026-12-03

### Changed

- fix(tui,coding-agent): Shift+Backspace/Delete in Input and /tree, printable keys in p2 and examples (badlogic/pi-mono#12740)
- fix(tui,coding-agent): decode shifted and CSI-u printable keys in Input and /tree search (badlogic/pi-mono#12728)
- fix(coding-agent): use llama.cpp context_length for unloaded models (badlogic/pi-mono#12736)
- show unloaded llama.cpp models in `/model` when autoload is enabled (badlogic/pi-mono#12730)
- simplify llama.cpp setup guide (badlogic/pi-mono#12005)
- feat(mcp,coding-agent): publish a JSON schema for mcp.json (badlogic/pi-mono#12706)
- the attachable-session fake session manager has getCustomSessionDir
- the pre-rename remote catalog migration test names its catalog URL
- fix(coding-agent): migrate saved OpenRouter image models
- feat(ai): rename chat image API to openrouter-chat-images
- fix(coding-agent): queue a prompt into a run another prompt started meanwhile (badlogic/pi-mono#12708)
- fix(coding-agent): pass Windows bash commands in an environment variable (badlogic/pi-mono#12369)
- fix(coding-agent): fix flaky subagent SIGTERM-to-SIGKILL test (badlogic/pi-mono#12705)
- fix(coding-agent): clean up and explain the exit when the terminal is lost (badlogic/pi-mono#12701)
- fix(coding-agent): keep the custom session directory instead of guessing it from paths (badlogic/pi-mono#12702)
- fix(coding-agent): summarize the selected prompt when navigating the tree (badlogic/pi-mono#12577)
- fix(ai): detect OpenCode Go body size limit as context overflow (badlogic/pi-mono#12700)
- fix(tui): prefilled input fields put the cursor after the text (badlogic/pi-mono#12677)
- docs(coding-agent): add Subscriptions page
- fix(codemode): pass sessionId to classifier and image model calls
- fix(tui): use 256 colors under GNU screen despite an inherited COLORTERM
- feat(mcp): Mcp 2026 07 28 Support (badlogic/pi-mono#12652)
- fix(coding-agent): keep $ in exported HTML (badlogic/pi-mono#12609)
- fix(coding-agent): detect WSL without the WSL environment variables (badlogic/pi-mono#12634)
- fix(ai): preserve the deprecated Ant Ling thinking format
- fix(ai): price image output tokens at the image rate
- feat(ai): report image output tokens in usage
- fix(coding-agent): reword /bug hint
- feat(ai): add image model support to Radius provider
- feat(coding-agent): repeat restriction and resource flags in the OSC 7577 resume command (badlogic/pi-mono#12602)
- feat(coding-agent): add --agent-dir and carry it in the resume command (badlogic/pi-mono#12595)
- docs(coding-agent): reset the terminal after Pi was killed (badlogic/pi-mono#12601)
- fix(coding-agent): do not count !! output in context token estimate (badlogic/pi-mono#12592)
- feat(ai,coding-agent): add image generation options
- feat(coding-agent): remove telemetry
- fix(tui,coding-agent): apply autocomplete on follow-up submit
- use claude-sonnet-4-6 where tests named the removed claude-sonnet-4-5
- fix(ai,coding-agent): update tests and defaults for removed catalog models
- feat(tui,coding-agent): report session resume command via OSC 7577 (badlogic/pi-mono#12557)
- fix(ai): stop sending earlier reasoning to Bedrock Kimi K3 models (badlogic/pi-mono#12555)
- docs(coding-agent): explain how to recover the terminal after Pi was killed (badlogic/pi-mono#12554)
- fix(coding-agent): shut down gracefully on Ctrl+Break on Windows (badlogic/pi-mono#12553)
- feat(ai,coding-agent): load Ant Ling models from models.dev
- fix(ai,coding-agent): replace models removed from the upstream catalog (badlogic/pi-mono#12552)
- fix(coding-agent): report models.json errors in every mode (badlogic/pi-mono#12523)
- fix(coding-agent,tui): name the configured keys in key hints (badlogic/pi-mono#12541)
- fix(coding-agent): name the interrupt key in the ! command cancel hint (badlogic/pi-mono#12518)
- fix(coding-agent): confirm the highlighted /llama search result after the selection moved (badlogic/pi-mono#12537)
- fix(coding-agent): make output file failure test independent of temp dir path length
- docs(ai,coding-agent): use decision models in prose and changelogs
- feat(coding-agent): add one setting per transcript notice
- fix(mcp,ai,agent,coding-agent,tui): read large streamed lines and events in linear time (badlogic/pi-mono#12451)
- docs(coding-agent): describe WebSocket connection failures for after_provider_response (badlogic/pi-mono#12503)
- fix(ai,coding-agent): report HTTP error responses to onResponse (badlogic/pi-mono#12502)
- fix(ai,coding-agent): add Copilot gpt-6-luna-decisions and filter classifiers by account (badlogic/pi-mono#12495)
- fix(coding-agent): find Git Bash of git on PATH on Windows (badlogic/pi-mono#12494)
- fix(coding-agent): report project trust and first-time setup as permission requests (badlogic/pi-mono#12490)
- fix(coding-agent): report blocked program status for startup dialogs (badlogic/pi-mono#12487)
- docs(coding-agent): document classifier responseId in codemode
- fix(coding-agent): rebuilt ! output follows ctrl+o (badlogic/pi-mono#12427)
- feat(coding-agent): simplify first-time setup with colored logo and default system theme

### Fixed

- Polyphase reports the right column for a script error on body line 1
- remove pi references leaked by upstream sync
- remove pi references leaked by upstream sync
- use .draht project settings dir in notices settings test

## [2026.11.27-1] - 2026-11-27

### Changed

- link the draht Discord and simplify the issue gate
- fix(coding-agent): correct the fallbacks for unsaved bash output files (badlogic/pi-mono#12461)
- fix(coding-agent,tui): stop temp file write failures from crashing pi (badlogic/pi-mono#12452)
- fix(coding-agent): show stored keys that did not resolve in /login and retry failed key commands
- fix(coding-agent): refuse pi update of the Windows install run from WSL (badlogic/pi-mono#12457)
- fix(coding-agent): report unresolved stored credentials as not configured (badlogic/pi-mono#12454)
- fix(coding-agent): explain why oversized Mermaid diagrams show source (badlogic/pi-mono#12442)
- fix(ai,coding-agent): replace retired Mistral models devstral-medium-latest and pixtral-12b (badlogic/pi-mono#12449)
- fix(coding-agent): pass explicit text/plain MIME type to wl-copy (badlogic/pi-mono#12446)
- docs(coding-agent): clarify xhigh and max in thinkingLevelMap (badlogic/pi-mono#12435)
- test(coding-agent): make coalesced auth reload test independent of timestamp resolution (badlogic/pi-mono#12425)

### Fixed

- remove pi references leaked by upstream sync

## [2026.11.24-1] - 2026-11-24

### Added

- add the /questionnaire command and the writing-for-agents skill

### Changed

- wait for the partial message before aborting in the subagent SIGKILL test
- separate sagas, orchestrate, and loops from GSD

### Fixed

- give /grill a done condition and route test-audit in the draht router
## [2026.11.23-1] - 2026-11-23

### Changed

- map the Chord v2 and Durable entry points for the example extensions' type check
- fix(p2): MCP results reach scripts as pi's whole CallToolResult, model content as pi's
- fix(coding-agent): run shutdown cleanup when the Windows console closes (badlogic/pi-mono#11889)

### Fixed

- remove pi references leaked by upstream sync

## [2026.11.21-1] - 2026-11-21

### Changed

- fix(ai): Gemini 3+ detection for prefixed Google model IDs, add compat.supportsStrictMode (badlogic/pi-mono#12371)
- fix(coding-agent): load sessions with very many entries after the last compaction (badlogic/pi-mono#12360)
- fix(coding-agent): show the end of an over-long line followed by a blank line in bash output (badlogic/pi-mono#12355)
- fix(coding-agent): repaint editor after extension pasteToEditor and setEditorText (badlogic/pi-mono#12349)
- fix(coding-agent): keep tool preview text readable across terminal themes (badlogic/pi-mono#12347)
- feat(ai,coding-agent): report reasoning items OpenAI drops from requests
- fix(ai,coding-agent): make system the default instruction role in openai-completions (badlogic/pi-mono#12134)
- fix(ai,coding-agent): keep Codex prompt cache across thinking level changes
- fix(coding-agent): handle external SIGTSTP like Ctrl+Z (badlogic/pi-mono#12283)
- fix(coding-agent): flush stdout before exiting after stopping a TUI (badlogic/pi-mono#12336)
- fix(coding-agent): send images to llama.cpp decision classifiers (badlogic/pi-mono#12335)
- fix(coding-agent,tui): cursor keys in selector search keep the selection (badlogic/pi-mono#12334)
- fix(coding-agent): /login and /logout search selects the best match (badlogic/pi-mono#12246)
- feat(coding-agent): print resume command on its own line on exit
- feat(ai,coding-agent): add GPT-6.2 Astra and GPT-6.2 Sol
- fix(coding-agent): capture git and npm output while the interactive TUI runs (badlogic/pi-mono#12236)
- fix(tui,coding-agent): make fullscreen scroll frames O(viewport) (badlogic/pi-mono#11968)
- fix(coding-agent): report pi.events handler errors like other extension errors (badlogic/pi-mono#12233)
- fix(coding-agent): report model fallback after /resume and in every mode (badlogic/pi-mono#12234)
- fix(ai): recover from the Codex websocket 60-minute connection limit (badlogic/pi-mono#12229)
- fix(coding-agent): emit session_start on reload after bindExtensions({}) (badlogic/pi-mono#12231)
- fix(coding-agent): stream session_start events in JSON print mode (badlogic/pi-mono#12232)
- fix(coding-agent): emit session_start once on RPC session replacement (badlogic/pi-mono#12230)
- fix(coding-agent): report diagnostics that appear on session replacement (badlogic/pi-mono#12115)
- fix(coding-agent): remove two remaining direct terminal writes (badlogic/pi-mono#12117)
- docs(coding-agent): regenerate models configuration reference

### Fixed

- spawn the CLI through tsx in two synced RPC tests
- remove pi references leaked by upstream sync
- build the graph engine with Go 1.26.11 (security release)
- remove pi references leaked by upstream sync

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

- wait for the whole permission ask in attach-mode e2e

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

## [2026.11.18-1] - 2026-11-18

### Changed

- refactor(mcp): share the MCP server summary helper as mcpServerSummary()

## [2026.11.14-1] - 2026-11-14

### Added

- clearer phase states, dock run lines and inspector layout
- ship test audit prompt and plugin skills

### Changed

- repair release-blocking tests after upstream sync
- fix(coding-agent): don't crash when rendering very large self-rendered tool results (badlogic/pi-mono#12145)
- fix(coding-agent,durable): keep read's non-vision image warning out of what the model gets (badlogic/pi-mono#12139)
- fix(coding-agent): /copy skips turns that ended without an answer (badlogic/pi-mono#12121)
- fix(coding-agent): anchor find path patterns at the search path (badlogic/pi-mono#12116)
- fix(coding-agent): report model scope warnings as startup diagnostics (badlogic/pi-mono#11973)
- fix(ai): move Qwen Token Plan to current gateways and model lists (badlogic/pi-mono#12112)
- fix(coding-agent): keep /resume selection while the session list reloads progressively (badlogic/pi-mono#12111)
- fix(coding-agent): report signal-terminated pi.exec commands as failed (badlogic/pi-mono#12089)
- fix(coding-agent): keep bash output when the tail is one over-long line (badlogic/pi-mono#12092)
- fix(coding-agent): keep restored MCP tools when an extension hides only its own tool (badlogic/pi-mono#12054)
- fix(coding-agent): convert OSC 8 hyperlinks in HTML export tool output (badlogic/pi-mono#12052)
- fix(coding-agent): verify managed updates with the Node.js running pi (badlogic/pi-mono#12051)
- Fix standalone binary not resolving extension dependencies via package.json main/exports (badlogic/pi-mono#12046)
- fix(coding-agent): ignore a leading ./ in find patterns (badlogic/pi-mono#12044)
- use llama serve in the NVIDIA RTX guide (badlogic/pi-mono#12004)
- fix llama.cpp default port (badlogic/pi-mono#12001)
- fix(ai): default Anthropic message threads by endpoint, not provider id
- fix(coding-agent): do not crash when an aborted signal destroys an unwatched file stream (badlogic/pi-mono#12025)
- clarify skill distribution and update install instructions
- docs(coding-agent): use the unified llama entry point (badlogic/pi-mono#11958)
- fix(coding-agent): offer fork when a session cwd no longer exists (badlogic/pi-mono#11975)
- fix(coding-agent): do not start fd after find was aborted (badlogic/pi-mono#11974)
- fix(coding-agent): match Windows find path patterns with every fd version (badlogic/pi-mono#11972)
- fix(coding-agent): restore deprecated grep readFile hook
- fix(coding-agent): report native exit codes in the powershell tool on Windows PowerShell 5.1 (badlogic/pi-mono#11964)
- fix(ai,coding-agent): warn instead of failing when a provider is signed out during model refresh
- feat(coding-agent): default cacheWarming to idle
- feat(coding-agent): list preferred partner providers first in /login and /logout
- feat: prompt cache warming in p2 (badlogic/pi-mono#11857)
- fix(coding-agent): match grep globs relative to path (badlogic/pi-mono#11895)
- fix(coding-agent): await image resize worker termination
- fix(coding-agent): edit keeps line endings of untouched lines, diffs only around changes (badlogic/pi-mono#11751)
- fix(ai): omit empty tools array for tool history on openai-completions (badlogic/pi-mono#11891)
- fix(coding-agent): record the live thinking level on the branch before each prompt (badlogic/pi-mono#11888)
- fix(coding-agent): apply ctrl+o to user bash output shown while the agent is working (badlogic/pi-mono#11886)
- subagent example: ignore the Windows Bun virtual entry path when spawning pi (badlogic/pi-mono#11874)
- fix(coding-agent): keep apostrophes in prompt template arguments (badlogic/pi-mono#11873)
- fix(coding-agent): follow local schema refs in tool search and codemode summaries (badlogic/pi-mono#11850)
- fix(coding-agent): remove all extension overlays on /reload and session switch (badlogic/pi-mono#11853)
- feat(coding-agent): let ctx.ui.custom() overlays report blocked program status (badlogic/pi-mono#11851)
- feat(coding-agent): add pi auth login and logout
- fix(coding-agent): cycle to the only model in scope when the active model is outside it (badlogic/pi-mono#11832)
- feat(coding-agent): merge consecutive cache warming notices into one line
- fix(coding-agent): wait for a started OAuth refresh to be saved before exit (badlogic/pi-mono#11812)
- fix(coding-agent): report the shell exit code when bash times out after the shell exited (badlogic/pi-mono#11813)
- fix(coding-agent): stream the read tool instead of loading whole files (badlogic/pi-mono#11750)
- fix(coding-agent): keep model selector selection when the catalog refresh lands (badlogic/pi-mono#11810)
- fix(coding-agent): do not split surrogate pairs when truncating text (badlogic/pi-mono#11757)
- feat(coding-agent): move provider defaults to newer models at the same or a lower price
- feat(coding-agent): default Anthropic model is Claude Opus 5.5

### Fixed

- remove pi references leaked by upstream sync
- remove pi references leaked by upstream sync

## [2026.11.5-1] - 2026-11-05

### Changed

- remove three timing races that failed the scheduled releases
- fix(mcp): refresh with the app's redirect URI, cancel sign-in during the lock wait
- feat(mcp): shared tool naming, schema, output limit and config helpers
- feat(mcp): MCP OAuth sign-in in two halves, moved from coding-agent
- regenerate models-configuration reference with draht wording
- feat(agent): pi-schema's Static types TypeBox-built schemas too, without depending on TypeBox
- feat(ai,agent,coding-agent): validate tool arguments with pi-schema, drop TypeBox
- llama.cpp default URL matches DEFAULT_LLAMA_SERVER_URL (8080)
- fix(coding-agent): send provider tokens in pi mcp list
- fix(ai): allow prompt cache keys for compatible proxies (badlogic/pi-mono#9442)
- fix(coding-agent): fix CI type check and image-only steering test
- feat(ai): add Qwen Token Plan Individual CN provider (badlogic/pi-mono#7989)
- feat(ai): add requiresNonNullAssistantContent compat flag (badlogic/pi-mono#8118)
- fix(coding-agent): make subagent progress and failures reliable (badlogic/pi-mono#8250)
- fix(coding-agent): preserve pasted text during editor restoration (badlogic/pi-mono#10146)
- fix(coding-agent): prevent prompt and tree navigation overlap (badlogic/pi-mono#9155)
- docs(coding-agent): llama.cpp tweaks (badlogic/pi-mono#11624)
- feat(coding-agent): upgrade Mermaid terminal rendering (badlogic/pi-mono#8158)
- fix(coding-agent): realpath extension entries before jiti import (badlogic/pi-mono#8112)
- fix(plan-mode): make progress tracking robust and tolerant (badlogic/pi-mono#7950)
- Highlight .dart, .nix, and .groovy files in read/write views (badlogic/pi-mono#11790)
- fix(ai): send session-id instead of session_id on OpenAI Responses (badlogic/pi-mono#11793)
- fix(coding-agent): clear delivered image-only queue entries (badlogic/pi-mono#8612)
- fix(ai): preserve aborted stop reason during lazy setup (badlogic/pi-mono#8635)
- fix(coding-agent): settle tool results before disposal (badlogic/pi-mono#9126)
- fix(coding-agent): render session tree search cursor (badlogic/pi-mono#9157)
- fix(coding-agent): reject reload while running or compacting (badlogic/pi-mono#9222)
- fix(coding-agent): preserve indentation in rendered diffs (badlogic/pi-mono#9274)
- fix(coding-agent): track discarded user bash output (badlogic/pi-mono#10165)
- fix: limit selector window height (badlogic/pi-mono#11072)
- fix(coding-agent): load user keybindings in pi config (badlogic/pi-mono#11788)
- fix(coding-agent): share the auth.json lock across symlinked paths (badlogic/pi-mono#11787)
- fix(coding-agent): resize images in queued steering and follow-up messages (badlogic/pi-mono#11782)
- fix(coding-agent): keep ctrl+v as a paste key on Windows and WSL (badlogic/pi-mono#11780)
- fix(coding-agent): name the llama.cpp server and cause when it cannot be reached (badlogic/pi-mono#11779)
- fix(coding-agent): find and ls limit edge cases (badlogic/pi-mono#11747)
- fix(coding-agent): take grep context lines from ripgrep instead of reading matched files (badlogic/pi-mono#11705)
- feat(coding-agent): let Markdown transformers opt into more surfaces (badlogic/pi-mono#11756)
- fix(coding-agent): let a started RPC or print shutdown finish; only a repeated signal forces exit (badlogic/pi-mono#11752)
- fix(coding-agent): dispose session runtime after startup benchmark (badlogic/pi-mono#11736)
- fix(coding-agent): ignore prerelease suffix of last seen changelog version (badlogic/pi-mono#11753)
- fix(coding-agent): process idle ctx.shutdown() requests in RPC mode (badlogic/pi-mono#11746)
- feat(mcp): shared tool naming, schema, output limit and config helpers
- Anthropic message threads (badlogic/pi-mono#11545)
- fix(coding-agent): only report packages as up to date when pi update checked them (badlogic/pi-mono#11711)
- feat(coding-agent): list updated packages with version changes in pi update (badlogic/pi-mono#11707)
- feat(ai): add Microsoft-Decision-1 classifier to GitHub Copilot (badlogic/pi-mono#11679)
- fix(coding-agent): apply context edits to branch summary input (badlogic/pi-mono#11680)
- fix(coding-agent,tui): reuse syntax highlighting and rendered Markdown blocks
- fix(coding-agent): keep updating git packages when git clean fails (badlogic/pi-mono#11648)
- docs(coding-agent): list external limitations as known issues with remedies (badlogic/pi-mono#11647)
- fix: remove vulnerable dependency chains
- docs(coding-agent): note tmux 3.6 color reply leak in tmux guide (badlogic/pi-mono#11645)
- docs(coding-agent): document Windows terminal and conhost limitations (badlogic/pi-mono#11644)
- fix(coding-agent): tighten system prompt
- fix(durable,coding-agent): support Unicode word segmentation in tool search (badlogic/pi-mono#11037)
- fix(coding-agent): rank tools matching more query terms first in tool search (badlogic/pi-mono#11632)
- fix(coding-agent): pass host keybinding hints to extension renderers (badlogic/pi-mono#11630)
- feat(coding-agent): add PI_SELF_UPDATE_COMMAND and selfUpdateCommand for pi update (badlogic/pi-mono#11629)
- fix(coding-agent): weigh tool names above descriptions in tool search (badlogic/pi-mono#11625)
- fix(coding-agent): start WSL interop helpers from / and report external editor failures (badlogic/pi-mono#11627)
- fix(coding-agent): name the package manager in pi update only when it owns the install (badlogic/pi-mono#11628)
- docs(coding-agent): document which working directory resumed sessions use (badlogic/pi-mono#11617)
- fix(coding-agent): accept -l in pi mcp login and logout
- fix(coding-agent): compare paths case-insensitively on Windows (badlogic/pi-mono#11588)
- docs(coding-agent): document how -e packages are cached and refreshed
- fix(coding-agent): refresh temporary git sources pinned to a branch ref
- fix(coding-agent): refresh unpinned temporary npm extensions when a newer version exists
- fix(coding-agent): honor saved project trust for projects without trust-requiring resources
- fix(tui): treat ESC+Return with native Shift held as Shift+Enter
- fix(coding-agent): pick the smaller of PNG and JPEG when resizing images (badlogic/pi-mono#11577)
- fix(coding-agent): warn when an npm package update leaves the installed version unchanged (badlogic/pi-mono#11571)
- fix(coding-agent): label skill diagnostics as [Skill warnings] (badlogic/pi-mono#11566)
- fix(coding-agent): let the SDK stream resolve auth for summaries (badlogic/pi-mono#11556)
- fix(coding-agent): cap pi.exec output at 256 MiB (badlogic/pi-mono#11546)
- fix(coding-agent): strip private-parameter CSI sequences in stripAnsi
- fix(tui,coding-agent): handle selection page keys in all scrolling lists
- feat(coding-agent): extensions changelog (badlogic/pi-mono#8790)
- fix(coding-agent): keep active tool order when the same tools are set again (badlogic/pi-mono#11514)
- fix(coding-agent): summarize union and multi-line codemode output types in tool descriptions (badlogic/pi-mono#11513)
- fix(coding-agent): show model scope in the fullscreen header instead of the shell (badlogic/pi-mono#11512)
- fix(coding-agent): report a deleted working directory instead of crashing on startup (badlogic/pi-mono#11511)
- docs(coding-agent): restore the full extensions guide, corrected against current source (badlogic/pi-mono#11498)
- docs(coding-agent): update llama.cpp setup for llama.app (badlogic/pi-mono#10179)
- fix(coding-agent): keep session memory in line with the file when a write fails (badlogic/pi-mono#11486)
- fix(coding-agent): pass thinking level to branch summarization (badlogic/pi-mono#11482)
- feat(coding-agent): let inline ctx.ui.custom() components report blocked program status (badlogic/pi-mono#11471)
- fix(coding-agent): hidden thinking with an empty label renders no rows (badlogic/pi-mono#11470)
- fix(coding-agent): skip npm audit and fund output when installing pi packages (badlogic/pi-mono#11469)
- fix(coding-agent): keep open extension dialog visible when the editor component is replaced (badlogic/pi-mono#11466)
- fix(coding-agent): keep grep context lines aligned with ripgrep when a file has a lone CR (badlogic/pi-mono#11465)
- fix: harden handling of untrusted URLs, terminal text, and streamed data
- fix(coding-agent): rank tools first when the search query is their name
- fix(coding-agent): resolve provider/id references when the provider id contains a slash (badlogic/pi-mono#11397)
- fix(coding-agent): pass real path as npm prefix when agent dir is a symlink (badlogic/pi-mono#11396)
- fix(ai,chord,durable,coding-agent): parse streamed tool-call arguments incrementally (fixes badlogic/pi-mono#9265)
- fix(coding-agent): test forkFrom copied content instead of fs calls
- fix(coding-agent): write forked session through one fd
- feat(coding-agent): show model names in model selectors when they add information
- fix(examples): todo renderResult returns undefined on validation errors
- fix(coding-agent): skip fd/rg downloads on unsupported architectures
- docs: fix provider checklist, MCP anchors, and missing commands/settings (badlogic/pi-mono#11338)
- fix(coding-agent): decode pi.exec output across UTF-8 chunk boundaries (badlogic/pi-mono#11326)
- fix(coding-agent): start when a configured package fails to install (badlogic/pi-mono#11304)
- feat(ai): carry responseModel on pi-messages terminal events (badlogic/pi-mono#11265)
- fix(tui,coding-agent): rank contiguous fuzzy matches and search session fields separately
- docs(coding-agent): shorten device-code login guidance
- expect the provider-reported flag on combined child usage
- feat(coding-agent): confirm device-code browser and clipboard actions
- fix(coding-agent): preserve pi.exec spawn errors
- fix(coding-agent): render HTML export for sessions deeper than the call stack
- feat(coding-agent): add messageId and timestamp to markdown transformer context
- fix(coding-agent): render system messages in HTML export
- fix(coding-agent): stop macOS shell groups before killing them
- fix(coding-agent): drop min-release-age override from managed npm ci (badlogic/pi-mono#11270)
- fix: update deps for security advisories
- fix(ai): use OpenRouter-reported total cost (badlogic/pi-mono#10286)
- feat(ai): add totalFromProvider flag to usage cost (badlogic/pi-mono#11178)
- feat(ai,coding-agent): image input for System One classifiers

### Fixed

- rebrand pi references left by the pi-schema and MCP OAuth ports
- bump @anthropic-ai/sandbox-runtime to 0.0.81
- rebrand pi references left by the 2026-11-01 upstream sync
- rebrand pi references left by the 2026-10-31 upstream sync

## [2026.10.31-1] - 2026-10-31

### Added

- add opt-in per-file token budgets for draht and the Claude Code and Codex plugins
- trust read-only tools from outside the project, match rule tools with globs, add supervised mode

### Changed

- show the nested runtime-check failures when the evidence test fails
- list the supervised permission mode in environment variables and keybindings

### Fixed

- run the runtime-checks suite without blocking the caller's event loop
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

- feat(coding-agent): default NVIDIA to Nemotron 3.5 Super VL (badlogic/pi-mono#10910)
- fix(coding-agent): recovery omits tool results with the truncated tool call
- fix(coding-agent): grep tool ignores ripgrep config via --no-config
- fix(coding-agent): activate extension tools registered after the branch recorded its loadout
- fix(ai,agent,coding-agent,durable): client identity follow-ups
- feat(ai,agent,coding-agent): move client identity and provider attribution into pi-ai
- fix(coding-agent): apply /compact instructions to split-turn prefix summary
- fix(coding-agent): accept mcp.json files with a UTF-8 BOM
- fix(coding-agent): expose @earendil-works/pi-ai/models in the extension loader
- fix(coding-agent): queue codemode scripts at the worker limit
- fix(coding-agent): keep clipboard helpers out of pi's process group so Ctrl+Z does not stop them
- fix(ai): drop Codex models rejected for ChatGPT accounts (badlogic/pi-mono#11173)
- fix(coding-agent): render CJK emphasis in HTML export (badlogic/pi-mono#11168)
- Break single Mermaid diagram into two
- fix(coding-agent): accept managed install markers with a UTF-8 BOM
- fix(ai): recover from Copilot request-size overflow
- fix(coding-agent): resolve Windows shells from installation directories
- fix(coding-agent): accept Windows Store shell aliases
- docs(coding-agent): restore extension guide details (badlogic/pi-mono#11039)
- docs(ai,coding-agent): generate models.json reference from schemas (badlogic/pi-mono#11038)
- fix(coding-agent): remove fixed output limits from summary requests (badlogic/pi-mono#11036)
- fix(coding-agent): keep empty quoted prompt template arguments
- fix(coding-agent): normalize read line-range labels (badlogic/pi-mono#10938)
- fix(coding-agent): resolve model references through one provider selection policy (badlogic/pi-mono#10913)
- feat(ai): keep the prompt cache when changing thinking level on OpenAI GPT-6 (badlogic/pi-mono#10930)
- fix(coding-agent): keep codemode cancellation prompt and bounded
- docs(coding-agent): restructure NVIDIA RTX llama.cpp prerequisites
- fix(coding-agent): restore active tools on session resume (badlogic/pi-mono#10887)
- docs(coding-agent): add NVIDIA RTX llama.cpp setup
- feat(coding-agent): add PI_CLIPBOARD_OSC52 to force OSC 52 copies
- fix(codemode): reject // @options: lines that are not the first line
- fix(coding-agent): retry transient Windows EPERM when acquiring auth lock
- fix(coding-agent): warn and exit non-zero in print mode on truncated response
- feat(coding-agent): show elapsed and total time on codemode rows
- fix(mcp,coding-agent): accept any JSON value as tool structuredContent
- fix(coding-agent): stop listing MCP resources when connecting
- fix(coding-agent): expand ~ in resource setting patterns
- feat(coding-agent): remove the experimental server stack and the client, protocol, and server packages
- fix(coding-agent): describe pi mcp login --timeout as a limit on the whole sign-in
- feat(ai,coding-agent): list only the OpenRouter models a key may use (badlogic/pi-mono#10672)
- fix(coding-agent): make codemode output joining linear
- fix(coding-agent): emit before_agent_start for runs started by custom messages (badlogic/pi-mono#10739)
- refactor(codemode,coding-agent): decouple MCP from codemode
- fix(coding-agent): code mode description says schema tools resolve with their value on failure
- fix(coding-agent,durable): omit thinking from compaction summaries
- feat(coding-agent): use pi.dev configuration schemas (badlogic/pi-mono#10751)
- fix(coding-agent): load symlinked AGENTS.md in nested git worktrees
- feat(coding-agent): publish configuration schemas (badlogic/pi-mono#9880)
- feat(tui,coding-agent): use only the terminal cursor when showHardwareCursor is enabled
- wait for streaming and watcher events instead of fixed sleeps
- fix: address actionable npm audit findings
- feat(tui,coding-agent): report program status via OSC 7501
- fix(coding-agent): cancel MCP OAuth sign-ins and stop refreshing on close
- fix(coding-agent): strip ANSI sequences split across user bash output chunks
- fix(coding-agent): read Termux clipboard on Android platform
- docs(coding-agent): document azure provider id, Foundry models, and deployment mapping
- fix(coding-agent): ignore Node's own worker messages in image resize
- fix(coding-agent): keep MCP manager responsive (closes badlogic/pi-mono#10562)
- feat(ai,coding-agent): add OpenAI Decisions classifier and classifier images
- fix(codemode,coding-agent): separate codemode output items
- feat: record response, tool execution, and durable task times
- fix(coding-agent): mark codemode lookup helpers as async in description
- fix(coding-agent): apply outputPad to all transcript blocks (badlogic/pi-mono#10557)
- align documented message types (badlogic/pi-mono#10566)
- feat(coding-agent): accept +name/-name entries in --tools
- fix(coding-agent): disable .env autoload in standalone binary
- feat(coding-agent): use llama.cpp classifier models natively (badlogic/pi-mono#10382)
- Prune managed installs (badlogic/pi-mono#10511)
- fix(coding-agent): keep hidden tools out of prompt rules and skills hint
- fix(coding-agent): close MCP connections that are still connecting on shutdown
- fix(coding-agent): keep MCP tools with --tools, add tool patterns and --no-mcp
- fix(mcp): send application_type in OAuth dynamic client registration
- fix(coding-agent): resolve codemode read calls on images to image blocks
- fix(coding-agent): keep syntax colors on multiline tokens (badlogic/pi-mono#10356)
- fix(tui): keep Home/End for the editor in fullscreen mode
- feat(ai): support Azure Foundry Chat Completions deployments (badlogic/pi-mono#9714)
- fix(coding-agent): do not report dead terminal stdin errors as crashes
- fix(coding-agent,durable): fix CI test stub and macOS watch startup race
- feat(coding-agent): save codemode image() output to temp files
- fix(coding-agent): keep codemode working after the install is updated or removed
- fix(ai,coding-agent): persist rotated OAuth tokens when a refresh is cancelled
- feat(ai): add per-thinking-level sampling parameters (badlogic/pi-mono#9776)
- fix(coding-agent): default NVIDIA to Nemotron 3 Ultra
- fix(coding-agent): render MCP tool calls before their server connects
- fix(tui,coding-agent): convert non-PNG images for Kitty in Image
- feat(coding-agent): allow project mcp.json to override enabled and exposure of global servers
- fix(codemode): cap script output so print loops cannot exhaust host memory
- docs(ai,coding-agent): document Cloudflare Clef classifiers
- feat(coding-agent): opt-in MCP OAuth client ID metadata documents
- fix(coding-agent): ignore empty entries in --models
- fix(coding-agent): pin brace-expansion 5.0.12
- feat(coding-agent): copy OAuth sign-in URLs with app.message.copy
- feat(coding-agent): shrink codemode prompt and guide scripts back from errors
- feat(coding-agent): make fullscreen the default TUI mode
- docs(coding-agent): add Radius to providers page, rename provider docs sections
- feat(coding-agent): add models.generateImages() to codemode
- feat(agent): remove the experimental harness from pi-agent-core
- feat(coding-agent): offer Radius sign-in and MCP setup in /login
- feat(coding-agent): add header-only quietStartup mode
- fix(coding-agent): keep pastel palettes pastel in the system theme (badlogic/pi-mono#10293)
- fix(coding-agent): restore MCP tools loaded by tool_search on resume and reload
- fix(coding-agent): rename unconfigured to not configured
- fix(coding-agent): keep one copy of each rendered user message line
- fix(coding-agent): store MCP OAuth credentials per server name and URL
- test(coding-agent): run the official MCP client conformance suite in CI
- fix(mcp): keep granted scopes on step-up authorization
- fix(coding-agent): require --model when --provider is given
- fix(coding-agent): make /mcp login sign-in URL clickable in the TUI
- feat(coding-agent): add MCP oauth.authServerMetadataUrl and check RFC 9207 iss
- bump Node.js for Oct 2026 security releases

### Fixed

- update tests and keybindings schema left stale by the upstream sync
- stack concurrent extension dialogs, settling each fail-closed on teardown
- copy complete login URLs with configurable shortcut
- use mimo-v2.6-pro as Xiaomi default model
- close own custom ui overlay (badlogic/pi-mono#10999)
- use claude-sonnet-4.5 in model registry tests
- strip fake cursor markers in OAuth prompt regression test
- apply workflow determinism bans before codemode lockdown
- clear fullscreen selection on transcript rebuild (badlogic/pi-mono#10567)
- enforce patched Node versions per release line
- resolve workspace test dependencies
- avoid stale passes across input boundaries
- include verification hooks in binary archives
- support isolated Node runtimes in CI
- prevent continuation after session disposal

## [2026.10.20-1] - 2026-10-20

### Fixed

- also switch the permission mode with ctrl+q

## [2026.10.19-1] - 2026-10-19

### Breaking Changes

- rename the default permission mode to ask
- start sessions in the auto permission mode

### Added

- autocomplete /duet strategy, provider and models
- pass DRAHT_PERMISSION_MODE on to the sessions it starts
- cycle the permission mode with alt+m
- start workflows and duet batches unasked in auto mode
- take a workflow's budget and time limit from the prompt
- count command-run usage in the session totals

### Changed

- drop the escaped-quote changelog entry
- drop the scan-budget claim, note the escaped-quote fix
- bring the changelog in line with the permission changes

### Fixed

- match deny rules and the danger filter on what the shell runs
- reserve the permission-mode key, finish the ask rename
- keep main's deny-scan budget and allow matching exactly
- ask when a code runner reads a descriptor in auto mode
- bound the run checks' reader, read heredoc bodies whole
- give the run checks their own reader, keep main's splitChain
- close the lexer gaps and keep main's scan budget
- keep a daemon's yolo out of the sessions it starts unless declared
- switch alt+m between auto and ask, once per press
- read executed code the way the shell does, and keep the scan budget
- ask before auto mode runs code the danger filter cannot read
- judge the file a tool will open in the permission gate
- ask the parent session instead of blocking subagent tool calls
- pass the session's permission mode to polyphase children

## [2026.10.8-1] - 2026-10-08

### Added

- add the workflow tool, saved workflows and the polyphase keyword
- show live per-agent oversight for subagent calls
- add the polyphase child stream, run store and workflow runtime

### Changed

- document polyphase
- refresh model ids to Opus 5.5, Sonnet 5, Fable 5.1 and GPT-6

## [2026.10.4-3] - 2026-10-04

### Fixed

- offer extended context windows for the GPT-6 models

## [2026.10.4-1] - 2026-10-04

### Breaking Changes

- remove the `draht update pi` self-update alias

### Added

- add the explainers discipline skill
- add an STE-lite controlled register to unslop
- /bug uploads go to draht's own radius.draht.dev
- let MCP servers authenticate with a provider login
- enable tools newly added to defaultTools on reload
- return up to 1 MiB of bash output to codemode scripts
- add alternative sign in for the openai provider
- configurable fullscreen wheel scrolling with auto acceleration
- remove themes section from startup banner
- add hidden-message toggle to HTML exports (badlogic/pi-mono#10020)
- add image input limits (closes badlogic/pi-mono#9631)
- cache compiled Node CLI modules
- load session picker progressively
- format bash tool durations to support hours, minutes, seconds (badlogic/pi-mono#9742)
- add experimental micro agent
- add TUI context footer eval (badlogic/pi-mono#9705)
- allow configuring Anthropic fallback models
- support per-model compaction token budgets
- add implementation-backed documentation evals (badlogic/pi-mono#9280)
- ingest external entries in in-memory sessions (badlogic/pi-mono#8980)
- adjust TUI selections in thinking-mode, models and scoped models (badlogic/pi-mono#8900)
- replace lane RPC with Chord service
- disable pi.dev-only endpoints, rebrand attribution
- preserve handles across facet reloads
- expose RPC queue clearing
- export image MIME detector (badlogic/pi-mono#8600)
- show llama presets if autoload enabled (badlogic/pi-mono#8558)
- include context in Radius session shares
- defer jiti until extension loading
- defer uncommon syntax grammars
- share via radius artifacts under experimental (badlogic/pi-mono#8443)
- make default model and thinking level searchable
- include paths in settings errors
- add cache-friendly compaction primitives
- show compaction usage notices
- support compaction routing sessions
- separate remote plugin app fixture
- simplify remote plugin services
- prototype remote plugin app
- host sessions in child processes
- add configurable default tools
- configure fullscreen exit output
- add configurable Harness factory (badlogic/pi-mono#7686)
- compose experimental CLI commands
- add scrollbar thumb theme color
- add comparative Pi eval harness

### Changed

- build the emitted binary once per vitest run
- expect APP_NAME in the invalid-session-file error
- make both scoped models available in the thinking-switch test
- borrow disposeActiveSelector in the permission dialog host
- describe virtual models as extension-registered routers
- changelog coverage for the v0.99.2 upstream sync
- correct CHANGELOG entry for the keybinding replaced by app.models.save/app.thinking.save
- remove upstream's experimental CLI orphans
- convert inline type-position import() to top-level import type
- rebrand remaining pi prose and TUI env wording
- delete tree.md, already redirected in docs.json
- account for draht's built-in prompts and subagent tool
- use draht's .draht dir and name in picked tests
- put the badlogic/pi-mono#9863 physical dependency under @draht
- expect draht commands in the extension crash hint
- feat(coding-agent): stop waiting for MCP servers on the first prompt
- feat(coding-agent): allow a custom OAuth client name for MCP servers
- feat(coding-agent): list MCP servers instead of their tools in codemode
- fix(coding-agent): load codemode worker in Windows binary
- docs(coding-agent): improve MCP server guide (badlogic/pi-mono#10220)
- feat(ai,coding-agent): add GPT-6.1 Sol and make it the Codex default
- feat(coding-agent): report codemode classifier and nested tool usage in session cost
- feat(ai): expose Jev on Vercel AI Gateway and OpenCode Zen
- feat(coding-agent): show tool call arguments for MCP and fallback-rendered tools
- feat(coding-agent): support +name/-name in defaultTools
- feat(ai,coding-agent): share OAuth callback server and sign-in page
- refactor(coding-agent): resolve built-in extensions as builtin:<name> paths (badlogic/pi-mono#10159)
- feat(coding-agent): codemode and MCP
- feat(coding-agent): Virtual models (badlogic/pi-mono#10035)
- fix(coding-agent,tui): paste Finder file paths instead of icons (badlogic/pi-mono#10136)
- feat(coding-agent,tui): System theme (badlogic/pi-mono#10067)
- fix(ai): upgrade openai SDK to 7.19.0 (badlogic/pi-mono#10044)
- feat(coding-agent): report prompt disposition in RPC responses
- feat: build with TypeScript 7 and run sources with plain node
- feat(tui,coding-agent): add color values and theme styling (badlogic/pi-mono#8398)
- brand the provider_stream_event extension docs
- feat(ai,coding-agent): unify image and classifier model infrastructure (badlogic/pi-mono#9948)
- feat: expose provider stream events to extensions (badlogic/pi-mono#9901)
- fix(coding-agent): prevent duplicate extension runtimes (closes badlogic/pi-mono#9863)
- docs(coding-agent): refresh documentation (badlogic/pi-mono#9898)
- feat(ai,coding-agent): add Grok 4.7 support
- fix(coding-agent): keep prompt and tool state across context handlers (badlogic/pi-mono#9846)
- feat: add canonical session context boundaries
- feat: add transactional replicated state
- fix(coding-agent): report invalid prompt frontmatter (badlogic/pi-mono#9830)
- feat(coding-agent): identify extensions in crash stacks
- feat(ai,coding-agent): add Meta provider with Muse subscription OAuth (badlogic/pi-mono#9096)
- fix(coding-agent): preserve multiline bug descriptions
- feat(coding-agent): defer extension loader dependencies
- feat(coding-agent): add prompt cache warming (badlogic/pi-mono#9668)
- feat(ai): ship Radius model catalog
- feat(coding-agent): add bug reporting
- feat(agent): add Pico storage foundation
- feat(coding-agent): add event handler unsubscribe (badlogic/pi-mono#9630)
- fix(coding-agent): toggle summary entries on click
- Mid conversation system messages (badlogic/pi-mono#9548)
- fix(coding-agent): avoid transcript scans for exact session IDs (badlogic/pi-mono#9601)
- fix(coding-agent): export extension event hook types (badlogic/pi-mono#9642)
- feat(ai): enable Fireworks Messages deferred tool loading
- fix(ai): preserve Fireworks thinking and native effort levels
- docs: validate documentation navigation and reachability (badlogic/pi-mono#9380)
- fix: cap agent retry backoff
- fix(coding-agent): update runtime dependencies (badlogic/pi-mono#9341)
- feat(coding-agent): prefer strict sampling for built-in tools by default
- feat(tui): Simplify clipboard handling (badlogic/pi-mono#9163)
- fix(coding-agent): make footer debounce tests deterministic
- fix(coding-agent): keep remote harness dependencies development-only
- feat(ai): add GPT-6 Astra support
- fix(coding-agent): selector save keybindings (badlogic/pi-mono#9149)
- docs(coding-agent): document running pi in Docker Sandboxes (badlogic/pi-mono#9077)
- fix(coding-agent): use current Copilot model in registry test
- docs(tui): clarify standalone renderer configuration
- fix(tui): remove coding-agent config reads from pi-tui
- fix(coding-agent): isolate concurrent session shares (badlogic/pi-mono#8613)
- fix(coding-agent): resolve fd/rg release versions without the GitHub API (badlogic/pi-mono#8708)
- fix(coding-agent): avoid overwriting imported sessions (badlogic/pi-mono#8985)
- feat(ai): preserve Anthropic per-turn thinking effort
- fix: remove misleading write byte counts
- docs(coding-agent): clarify session-scoped model/thinking-level changes (badlogic/pi-mono#9009)
- feat(ai): add vllmPriority compat flag for vLLM scheduler priority (badlogic/pi-mono#9004)
- fix(coding-agent): use ctx.cwd for cwd-sensitive tools when available (badlogic/pi-mono#8627)
- feat: add delta-backed replicated state
- feat(coding-agent): simplify experimental services and CLI
- feat: add package-based facet plugins
- feat: add bundled facet distribution and reload
- feat: move facet services into Chord
- state the powershell approval rule per mode accurately
- correct Unreleased CHANGELOG classification errors
- fix stale pi/SECURITY.md references in user-facing docs
- align registerEntryRenderer comment with its actual test and CHANGELOG
- rebrand Pi->draht prose, fix stale upstream links
- fix PI_OFFLINE/.pi drift in branded tests
- fix persistDefault->persist docs, add confirmAsDefault row, restore getPackageDir JSDoc
- drop unused openai devDependency
- prune orphaned experimental service scaffolding
- feat(coding-agent): add mini, a three-process coding agent on the durable harness
- bump Node floor to 22.19 and cover the full build chain in the profiler
- feat(coding-agent): add facet-based slash commands
- feat(agent,coding-agent): unify process-local service lifecycle
- feat(coding-agent): share fullscreen TUI with experimental client
- feat(tui): allow disable copy on fullscreen, ctrl + x copies selection (badlogic/pi-mono#8731)
- fix(coding-agent): remove unnecessary local service tokens
- feat(extensions): ui prompt events (badlogic/pi-mono#8355)
- feat(agent): remove remote service events
- feat(coding-agent): expose experimental TUI service
- feat(coding-agent): derive facet service routing
- feat(coding-agent): replace facet attributes with services
- feat(coding-agent): split tool renderers and theme validation from their implementations
- feat(agent): expose durable lane operations
- feat(tui): add terminal capability overrides closes badlogic/pi-mono#8665
- default model and thinking
- fix(coding-agent): prevent Windows taskkill spawn crashes
- feat(agent): separate sessions, branches, and lanes
- feat(coding-agent): add setup-driven facet generations
- update provider links to api
- feat(coding-agent): add optional PowerShell tool (badlogic/pi-mono#8512)
- feat(coding-agent): update managed installations in place
- clarify custom footer usage APIs (badlogic/pi-mono#8482)
- fix(coding-agent): discard failed extension factory state (badlogic/pi-mono#8424)
- fix: reduce workspace dependency tree
- fix(coding-agent): remove redundant development dependencies
- feat(coding-agent): reduce bundled startup work
- docs(coding-agent): document -- end-of-options delimiter
- feat(coding-agent): bundle Node runtime (badlogic/pi-mono#8474)
- feat(agent): simplify plugin service names
- get rid of theme, only share via radius if logged in
- fix(slash-commands): order tree above thinking
- feat(settings-selector): show default, make default searchable for model and thinking (badlogic/pi-mono#8399)
- get rid of default thinking in settings, ctrl + S is enough
- get rid of --default and global model
- feat(agent): implement remote events and client TUI
- feat(coding-agent): scaffold built-in service surfaces
- feat(agent): extract session worker services
- feat(agent): add routed plugin service runtime
- feat(coding-agent): /thinking command
- feat(settings-selector): ctrl + s persists /model
- fix(settings-selector): remove token estimates
- fix(coding-agent): keep model and thinking level changes session scoped (badlogic/pi-mono#8356)
- fix(coding-agent): normalize UTF-8 BOMs in text inputs
- fix(coding-agent): show startup diagnostics in TUI
- fix(coding-agent): load extensions in Node SEA hosts, closes badlogic/pi-mono#8237
- feat(ai): generalize openai-completions thinking token budget fields (badlogic/pi-mono#8275)
- feat(coding-agent): centralize compaction summary requests
- fix(coding-agent): reduce redundant slow tests
- feat(agent): thread invocation context through harness APIs
- fix(ai): update cloudflare gateway sonnet test id (badlogic/pi-mono#8260)
- fix: register flag type mismatch (badlogic/pi-mono#8123)
- clarify compaction paths
- feat(ai): route xAI models through Responses and default to Grok 4.6 (badlogic/pi-mono#8124)
- read worker metadata in fixture
- feat(tui): add reusable mouse interaction support
- fix(coding-agent): collapse fallback tool output
- clarify Windows paths in settings
- document model catalog refresh
- feat(coding-agent): add per-run theme selection (badlogic/pi-mono#7722)
- fix ascii alignment in compaction docs
- feat(agent): establish durable harness type contracts
- document terminal-specific fullscreen mouse behavior (badlogic/pi-mono#7965)
- fix(tui): apply PI_TUI_ESC_TIMEOUT only to lone ESC
- fix(tui): prevent split Alt+Enter from interrupting (badlogic/pi-mono#7899)
- docs(coding-agent): document AI_AGENT process marker
- change a bullet point in compaction docs
- change 'reloads' phrasing in compaction docs
- fix ascii alignment in compaction docs
- fix(ai): replace Mistral SDK with native transport
- feat(ai): use additional_tools for deferred tools
- reconcile keybinding behavior (badlogic/pi-mono#7729)
- fix(coding-agent): soften PI environment guideline
- feat(coding-agent): add auth preflight
- feat(ai): add Qwen Token Plan Individual provider (badlogic/pi-mono#7659)
- feat(coding-agent): expose tool prompt contributions (badlogic/pi-mono#7671)
- fix(coding-agent): disable bunfig autoload in compiled binaries (badlogic/pi-mono#7685)
- feat: extract telemetry package
- feat(coding-agent): rename UI mode to TUI mode
- event bus leak fix (badlogic/pi-mono#7656)
- feat(coding-agent): support AGENTS.override.md (badlogic/pi-mono#7681)
- feat(coding-agent): render Mermaid diagrams (badlogic/pi-mono#7624)
- fix: retry transient management HTTP requests (badlogic/pi-mono#7632)
- fix(ai): separate deferred request options
- add openai background mode responses (badlogic/pi-mono#7339)
- fix(coding-agent): update undici to 8.9.0 and brace-expansion to 5.0.9 for npm audit advisories
- document streamSimple hook contract (badlogic/pi-mono#7576)
- fix(coding-agent): make model refresh cancellation caller-owned
- fix(coding-agent): make JSON streaming output linear (badlogic/pi-mono#7394)
- feat(coding-agent): switch UI modes at runtime (badlogic/pi-mono#7555)
- feat(ai): add Baseten provider
- fix(coding-agent): preserve auth header deletion markers (badlogic/pi-mono#7539)
- feat(coding-agent): set AI_AGENT environment variable (badlogic/pi-mono#7493)
- fix branch summary diagram (badlogic/pi-mono#7526)
- Revert "feat(tui): add switchable terminal renderers (badlogic/pi-mono#7440)" (badlogic/pi-mono#7473)
- feat(tui): add switchable terminal renderers (badlogic/pi-mono#7440)
- simplify experimental command names
- model experimental CLI commands
- refactor(coding-agent): limit experimental parser to transport options
- refactor(coding-agent): keep thinking validation parser-local
- rename transport endpoint to address
- refactor(coding-agent): generalize experimental endpoints
- feat(coding-agent): add experimental CLI option parser
- feat(coding-agent): add ui mode setting
- fix(coding-agent): validate package manifests
- fix(ai): support streams without finish reasons
- feat(tui): add alternate-screen renderer

### Fixed

- make a superseded model availability refresh wait for its successor
- batch checkpoint restore writes, decide Phase 42
- find shell -c after long and + options
- never attach a credential to /bug uploads
- consume wrapper flags that take a separate argument
- normalize the command head before shell/interpreter lookup
- close bash -c unwrapping gaps with a quote-aware tokenizer
- match rm-shaped deny patterns by flag set, not sorted-cluster prefix glob
- deny bash/powershell calls when a truncated deny scan can't rule out a match
- build:binary now compiles the bun entry so codemode works in the binary
- close three bash-tool auto-mode permission gate bypasses
- never leak the Radius credential to a different bug-report gateway origin
- fail closed when the permission gate's deny scan is truncated
- restore detected dark/light as the default theme
- use draht names for temp files and TUI logs
- name draht in the self-update help and target
- name the draht config command in the builtin-replaced warning
- align MCP tool names with codemode identifiers
- do not list codemode-hidden tools in the system prompt
- limit codemode and MCP result previews to wrapped lines
- validate extension command registration
- merge remote catalog models in linear time
- resolve branch model selection with one catalog lookup
- validate codemode image() base64 and detect image type
- make /mcp sign-in URL clickable like /login
- preserve renderer example prompt guidance (badlogic/pi-mono#10193)
- mark native providers with stored credentials as configured on registration (badlogic/pi-mono#10190)
- show warning when replaceable builtin replaced (badlogic/pi-mono#10174)
- serialize MCP OAuth refreshes across processes
- cached context on reload (badlogic/pi-mono#10158)
- rebrand PI_TRUE_COLOR and Pi left by clean upstream picks
- reduce render cost of theme changes and streaming
- replace removed Together Kimi K2.6 with Kimi K3
- default OpenCode Go to Kimi K3 after Kimi K2.6 removal
- save new session file at the first user message
- honor truecolor in custom themes (fixes badlogic/pi-mono#9973) (badlogic/pi-mono#10039)
- hide line range for full-file read calls with null offset/limit
- stop RpcClient skipping listeners on unsubscribe
- use per-ref cache folders for pinned temporary git extensions
- require advertised X11 clipboard images
- avoid Fable split-turn summary refusals (badlogic/pi-mono#9908)
- reject invalid --mode values
- update stale test expectations
- read DRAHT_OFFLINE in the /bug upload guard
- allow offline bug report exports (badlogic/pi-mono#9841)
- reject bug reports offline
- require complete GIF image signatures
- skip late cache warming refreshes
- restore OSC 52 clipboard fallback for headless sessions
- suppress bug hints for expected failures
- speed up recent session discovery
- ignore stale tool image conversions (badlogic/pi-mono#8743)
- close compaction cancellation races
- clarify copy shortcut description (badlogic/pi-mono#9745)
- detect llama.cpp chat-template thinking
- compact oversized trailing tool results
- suppress repeated Anthropic thinking drop notices
- send forced system prompts without recording them
- fail signal-terminated shell commands
- shorten Anthropic thinking drop notices
- replace the system prompt when a handler forces it
- fail closed on user bash hook errors (badlogic/pi-mono#9662)
- surface clipboard backend failures
- reject unverified local clipboard writes
- validate extension tool parameter schemas
- await queue operations in concurrent tests
- run input handlers for queued messages
- collapse empty fullscreen footers
- embed all session status spinners in the editor border
- preserve active operation UI during tree navigation
- allow extensions to stream from custom providers (badlogic/pi-mono#9272)
- reject tree navigation during compaction (badlogic/pi-mono#9179)
- select Radius models after catalog discovery
- download statically linked musl builds of fd and ripgrep on Linux (badlogic/pi-mono#9070)
- raise branch summary output cap
- keep skills available with bash-only tools (badlogic/pi-mono#8552)
- scan past non-EXIF APP1 segments (badlogic/pi-mono#8616)
- preserve compaction boundary when forking (badlogic/pi-mono#8990)
- update interactive mode test fixture
- cancel compaction on session abort
- remove duplicate auto retry event type
- tunnel proxied HTTP requests
- recover mini operations and forward aborts
- keep theme markers visible (badlogic/pi-mono#8950)
- settle active turn before in-memory fork (badlogic/pi-mono#8937)
- allow Chord delta bundle import
- remove obsolete plugin app fixture
- correct stale install-telemetry text and drop the dead update note
- keep powershell behind approval in auto mode and apply bash deny rules to it
- restore registerEntryRenderer and route powershell through the permission gate
- externalize @draht/rlm and adapt jiti deferral for the Node bundle
- compact before post-tool model requests (badlogic/pi-mono#8782)
- expose https-proxy-agent named export (badlogic/pi-mono#8723)
- preserve partial Bash output when toggling thinking
- repair unterminated session files
- remove explicit tool choice from compaction calls
- persist default to scoped if non-empty
- append run-time custom messages after the turn's tool results
- reject truncated compaction summaries closes badlogic/pi-mono#7048
- expose finish reason compatibility override (badlogic/pi-mono#8487)
- use Windows-friendly keybinding defaults
- update end-of-options CLI test
- support -- end-of-options, closes badlogic/pi-mono#7269
- preserve managed state file permissions
- simplify session sharing links
- nit ordering in default t.l. per model
- nit spacing
- revert token estimate removal
- show modelid [provider] like /model
- compact without provider usage
- report settings diagnostic paths
- expose tool metadata at stream start (badlogic/pi-mono#7953)
- preserve branch summary source leaf
- skip trusted subagent prompts
- disable tools during summarization
- reduce redundant git update tests
- anthropic refusal error and fallbacks (badlogic/pi-mono#8258)
- load nested markdown skills (badlogic/pi-mono#8255)
- launch source internal processes natively
- use agent_settled instead of end (badlogic/pi-mono#8242)
- emit compaction failed for extensions (badlogic/pi-mono#8241)
- retry hung model catalog requests
- use semver.gt for version comparison (badlogic/pi-mono#8239)
- llama.cpp allow network for model discovery (badlogic/pi-mono#8238)
- llama.cpp guidance as no default (badlogic/pi-mono#8236)
- expose sleeping llama.cpp models (badlogic/pi-mono#8235)
- clarify truncated recovery failure
- dont load root mds as skills in settings (badlogic/pi-mono#8012)
- single edit input (badlogic/pi-mono#8011)
- update Z.AI Coding Plan defaults
- use APP_NAME in user-facing messages (badlogic/pi-mono#8067)
- accept array-form `tools` in the subagent example (badlogic/pi-mono#7598)
- update Cloudflare compat test model
- show managed-tool startup status in TUI
- share concurrent model catalog refreshes
- preserve usage in streaming events (badlogic/pi-mono#7982)
- preserve extension tools with defaults
- trigger turn false should not start turn (badlogic/pi-mono#8022)
- inherit subagent session config (badlogic/pi-mono#7897)
- small correctness leftovers from the sync
- preserve TUI wrapper routing (closes badlogic/pi-mono#7731)
- reduce automatic theme detection delay
- support Windows fullscreen right-click paste
- only label known subscriptions in footer
- support path globs on Windows
- send prompts queued during compaction
- normalize Windows shell drive paths
- keep unit model stores in memory
- shorten file lock retry delays
- avoid custom store lock convoys
- avoid model store read lock contention
- build error on request info (badlogic/pi-mono#7645)
- honor output padding for errors
- recursively merge nested settings, closes badlogic/pi-mono#7572
- preserve extension auth endpoints
- test composite OAuth cancellation signal
- retain heterogeneous auth model types
- preserve Copilot summary endpoint
- prevent flaky RPC prompt tests
- repair tests after model refresh cancellation changes
- normalize find root results (badlogic/pi-mono#7569)
- reinstall dependencies if `git clean` fails (badlogic/pi-mono#7570)
- avoid terminal query leak on fullscreen exit
- remove obsolete --alt shortcut
- discover sessions through symlinked directories (badlogic/pi-mono#7552)
- resume after context-limited length stops (badlogic/pi-mono#7540)
- prevent auto-compaction race during manual compaction (badlogic/pi-mono#7370)
- resize images returned by tools (badlogic/pi-mono#7330)
- --model collects authed providers (badlogic/pi-mono#7366)
- flash fullscreen copy confirmation
- bound post-login catalog refresh
- identify failed model catalogs
- increase connection attempt timeout (badlogic/pi-mono#7435)
- preserve existing CLI option values
- validate Unix transport URLs
- synchronize model reload regression
- make model reload test deterministic
- make child output test deterministic
- recover stalled availability refreshes
- read clipboard text on Wayland
- reject prompts during manual compaction
- avoid auth read lock contention
- forward autocompleteMaxVisible to custom editors (badlogic/pi-mono#7369)
- decouple auth lock error tests
- custom-compaction through provider via new model runtime complete (badlogic/pi-mono#7325)
- reload credentials before reads
- update Doom WAD download source
- replace deprecated getModel in SDK example (badlogic/pi-mono#7306)
- redundancy in setToolsExpanded (badlogic/pi-mono#7313)

## [2026.9.5-1] - 2026-09-05

### Added

- geist/0.5 — session_spawn, registry_resync, and the corpus
- --context-root confines the AGENTS.md ancestor walk
- session_resume, behind the only spawn left on this daemon
- the soak log records from the day the default flips
- Oskar stops typing --attachable
- the rotating soak log Phase 39 will read
- same-owner attach, reap-on-start, and a bound on sockets
- geist/0.4 — and Phase 34's unpaid debt, collected
- the ask reaches the phone, and the record says what happened
- the TUI renders a permission ask as rows, not one flattened string
- permission frames on the attach wire — geist/0.3
- the permission gate asks with canonical detail, not a sentence
- relay a permission ask without letting anything infer the answer
- record a permission resolution in the session's own JSONL
- neutralize a permission ask instead of deleting from it
- the stub provider can issue a real tool call
- add the native /triage command prompt
- escalate library/runtime refutations in /review to a blast-radius rung-4 script
- wire verify-work's verifier to drive a project verification skill
- add the native create-verification-skill command prompt
- point the reviewer's Type Safety criteria at typescript-discipline
- add /why code-archaeology command with investigator agent
- ship unslop builtin and point prose-producing surfaces at it
- enforce comment discipline across code-writing and review surfaces
- question in whole-frontier rounds, not one at a time
- add versatile /grill frontier interrogation command
- hold fix-plan reproducing tests to the red-capable standard
- reproduction-first operating brief for the debugger agent
- gate Phase 1 on a red-capable reproduction loop and rank Phase 3 hypotheses
- add resolve-conflicts command skill and prompt
- ship atomic-reasoning as a builtin skill
- ship spec-reviewer in the builtin agent roster
- remote control works — fleet, attach bridge, and one served surface
- add sandbox executor core, dormant and not yet shippable
- add /rewind restoring conversation and files together
- wire attachable socket sessions into the CLI
- add shipped builtin skills with hexagon-animation
- capture working-tree checkpoints (Phase 41)
- add duet mode for multi-model shared sessions
- record symbol signatures behind --symbol-signatures
- add java, ruby and shell import resolution
- resolve python/go/rust imports behind --experimental-lang-edges
- Phase 4 — cross-platform build, release CI, and the opt-in Go engine cutover
- Phase 3 — GRAPH_REPORT.md, MAP.html viewer, and the graph-* commands
- Phase 2 — clustering, hotspots, containers, symbols, call graph, flows
- add Go knowledge-graph engine (Phase 1: AST, concurrency, incremental cache)

### Changed

- make the release gate deterministic on a loaded macOS machine
- give the local release gate fewer workers and more timeout headroom
- restore a worker's cwd after a test file deletes it
- rename the two remaining Pi nav titles in docs.json
- rebrand upstream package names and pi product references
- read the manifest-key fixtures through pi-manifest.ts
- biome formatting for the signal exit-code ports
- disable bunfig autoload in the package build:binary script
- expose terminate on extension tool-call blocks and add regression tests
- fix(coding-agent): download statically linked musl builds of fd and ripgrep on Linux (#9070)
- fix(coding-agent): scan past non-EXIF APP1 segments (#8616)
- fix(coding-agent): keep skills available with bash-only tools (#8552)
- fix(coding-agent): support -- end-of-options, closes #7269
- fix: expose sleeping llama.cpp models (#8235)
- fix(coding-agent): collapse fallback tool output closes #7979
- fix(coding-agent): support path globs on Windows
- fix(coding-agent): normalize Windows shell drive paths
- fix(coding-agent): recursively merge nested settings, closes #7572
- fix(coding-agent): normalize find root results (#7569)
- fix(coding-agent): read clipboard text on Wayland
- fix: forward autocompleteMaxVisible to custom editors (#7369)
- adapt Copilot summary endpoint regression to draht refresh options
- fix(coding-agent): raise branch summary output cap (#8845)
- fix(coding-agent): avoid overwriting imported sessions (#8985)
- fix(coding-agent): preserve compaction boundary when forking (#8990)
- fix(coding-agent): settle active turn before in-memory fork (#8937)
- fix(coding-agent): repair unterminated session files (#8345)
- fix(coding-agent): append run-time custom messages after the turn's tool results (#8537)
- fix(coding-agent): reject truncated compaction summaries (#7048)
- fix(coding-agent): compact without provider usage
- fix(coding-agent): preserve branch summary source leaf
- fix(coding-agent): disable tools during summarization
- fix: trigger turn false should not start turn (#8022)
- fix(coding-agent): send prompts queued during compaction
- fix(coding-agent): retain heterogeneous auth model types
- fix(coding-agent): preserve Copilot summary endpoint
- fix(coding-agent): discover sessions through symlinked directories (#7552)
- fix(coding-agent): prevent auto-compaction race during manual compaction (#7370)
- fix(coding-agent): reject prompts during manual compaction
- fix(coding-agent): tunnel proxied HTTP requests
- fix(coding-agent): preserve managed state file permissions
- fix(package-manager): use semver.gt for version comparison (#8239)
- event bus leak fix (#7656)
- fix(coding-agent): preserve extension auth endpoints
- fix(coding-agent): preserve auth header deletion markers (#7539)
- fix: --model collects authed providers (#7366)
- fix(coding-agent): bound post-login catalog refresh
- fix(coding-agent): increase connection attempt timeout (#7435)
- fix(coding-agent): recover stalled availability refreshes
- fix(coding-agent): avoid auth read lock contention
- fix(coding-agent): reload credentials before reads
- fix(coding-agent): validate package manifests
- fix(coding-agent): prevent Windows taskkill spawn crashes
- fix: single edit input (#8011)
- complete rewind session fixture
- use portable context fixture root
- sync model catalog overrides and test references
- the class-3 closures, and what breaking them on purpose found
- record the checkpoint stale-snapshot fix
- preserve the real index's mtime on the snapshot seed copy
- reproduce stale-stat snapshot of a same-second same-size rewrite
- route /triage in the draht router and the /fix entry path
- route /why against /fix, debugging-workflow, and the draht router
- record this branch's unchangelogged user-visible changes
- prune the Atomic Reasoning stamp from command prompts
- retire legacy build/plan/verify agent prompts

### Fixed

- keep the release gate green under an npm banner and a slow sandbox start
- use the app name in the trust prompt, auth help, and update help
- map signal-killed bash processes to non-zero exit codes
- bind trust to project config path
- preserve physical cwd resource chain
- the cwd spelling now reaches production, and cut the primitive's comments
- one canonical-path primitive, and delete the fail-open one
- gate the project when the real cwd cannot be resolved
- witness the context-root gate that actually refuses
- a rewind is one session's business, not the process's
- a consent dialog you cannot read is not consent
- an RPC answer is validated against the options it was offered
- bound wire text by what the producer actually produces
- skip rlm e2e when unprivileged userns is unavailable
- correct the /review rung-4 rationale about subagent capabilities
- keep a silent /attach alive, and correct the ceiling I recorded
- surface worktree merge-back failures in subagent results
- commit /fix TDD cycle with plain git, not commit-docs
- close runtime integrity and backpressure gaps
- harden graph engine coordination and provenance
- harden runtime installers
- support publication locks on Windows
- coordinate graph publication across processes
- make signatures private and defaults compatible
- make SSE client handling concurrent
- bound cache commits and scope arrow signatures
- bound cache reads during file growth
- make symbol signatures safe and explicit
- harden map serving and cache loading
- make the regex-pinned cutover actually byte-clean; key the cache on the grammar set
- make every subcommand discoverable from `help`

## [2026.7.30] - 2026-07-30

### Added

- auth print (#7168)
- expose ctx.scopedModels to extensions (#7191)
- emit bash_execution_update events (#6971)
- get_available_thinking_levels rpc (#6865)
- add configurable context window cycling
- incorporate upstream coding-agent changes

### Changed

- skip the rlm e2e test when python3 is unavailable
- resolve a POSIX shell instead of hardcoding /bin/bash
- strip ANSI before asserting on edit-tool renders
- rebrand stale upstream package import in extensions docs
- fix(coding-agent): show system prompt files in startup context (#7266)
- fix(ai): update TypeBox nullable array validation (#7243)
- accept the codex catalog's own context window
- rebrand pi references in newly synced docs
- fix(coding-agent): show tool expansion status
- feat(ai): expose pending stop reason while streaming (#7151)
- feat(coding-agent): revalidate remote model catalogs with ETag
- feat(coding-agent): expose output padding to custom renderers (#7045)
- fix(coding-agent): expose unavailable scoped models (#7032)
- fix(ai): support Anthropic bearer token env (#6148)
- feat(ai): support constrained sampling (#6341)
- fix(coding-agent): require protobufjs 7.6.5, closes #7005
- fix(agent,ai): don't cache write compaction or branch summaries (#6618)
- fix(ai): make provider retries abortable (#6980)
- fix(coding-agent): isolate summarization requests
- fix(coding-agent): let manual updates bypass skip check
- feat(coding-agent): expose session metadata to bash tools (#6967)
- fix(coding-agent): speed up external editor launch (#6903)
- feat(ai): add OpenRouter OAuth support (#6927)
- write tui debug/crash logs into the configured agent dir (#6958)
- fix(ai): enable cache control for OpenRouter aliases
- fix(agent): restore streamFn extension compatibility
- fix(coding-agent): defer catalog refresh until after TUI startup
- fix(coding-agent): show llama download progress
- feat: sqlite session storage (#6594)
- fix(agent): decouple agent streams from compat
- fix(coding-agent): defer startup model catalog refresh
- fix: complete extension usage accounting
- feat(ai): add Qwen Token Plan as built-in provider (#6858)
- feat(ai): add shared contentText utility (#6840)
- fix(ai,agent,coding-agent): share UUIDv7 and use for Codex (#6834)
- fix(coding-agent): avoid duplicate session reads
- feat(coding-agent): add Hugging Face llama search
- feat(coding-agent): add llama.cpp router integration
- fix(coding-agent): support all-argument prompt defaults closes #6695
- feat(coding-agent): accept native extension providers
- fix(ai): show implied Kimi Coding subscription costs
- docs(coding-agent): fix obsolete extension UI examples closes #6735

### Fixed

- read the draht extension manifest key, not just pi
- rename pi-extension-* packages to draht-extension-*
- stop loading AGENTS.md twice in nested git worktrees (#7221)
- enable streaming usage for llama.cpp provider (#7258)
- drop upstream's PoC teardown abort, keep the navigation guard
- guard tree navigation during responses (#7022)
- isolate autoload-disabled package test from real home directory (#7167)
- support concurrent user bash cancellation (#7103)
- prevent duplicate messages on startup session switch (#7110)
- run coding-agent tests offline by default (#7031)
- exclude directories from resource loader (#7106)
- clean up failed git installs (#7210)
- reset model selector selection to top row when filtering (#7211)
- rpc bash no longer bypass user_bash (#7214)
- preserve resource metadata after extension resource reloads (#7218)
- include scoped models in TUI extension context (#7215)
- cache llama.cpp model catalog (#7072)
- reload model config in picker (#7036)
- await wl-copy exit code and fall through to xclip on failure (#7009)
- use llama context for output limit (#7034)
- resolve bracketed scoped model ids as literals
- display path of sibling dependent extensions (#6964)
- flaky test (#6905)
- prefer newer generated model catalogs
- preserve compaction queue behavior (#6730)
- do not highlight read errors (#6731)
- restore BeforeProviderHeadersEvent public export
- post-sync review fixes for pi v0.80.10 incorporation

## [2026.7.13] - 2026-07-12

### Changed

- trigger reftable refresh deterministically

## [2026.7.12] - 2026-07-12

### Added

- allow safe multi-agent read-only operations
- flag inline interpreter eval and unwrap xargs in the danger filter
- session permission modes — /yolo and auto-approve with danger filter
- add draht rlm replay CLI mode
- add draht rlm CLI subcommand
- wire FSM/mailbox/task-board/worktree/permission-gate into subagent builtin
- add YAML-rule-based permission gate (deny/allow/approve)
- add git worktree isolator for per-task isolation
- add autonomous task board with atomic self-assign
- add teammate mailbox pub/sub messaging system
- add FSM protocol for agent lifecycle coordination

### Changed

- migrate workspace checks to TypeScript 7
- commit companion package.json/index.ts changes from Phase 29
- route rlm:true GSD plans through rlm_query in execute-phase

### Fixed

- send terminal-ready notifications reliably
- give @draht/router, @draht/knowledge, @draht/rlm real dist builds
- actually load core/builtins/subagent.ts into real sessions

## [2026.7.11] - 2026-07-11

### Added

- incorporate upstream coding-agent changes
- add advisor agent, loop mode, and model-tiering guidance
- overhaul map-graph clustering, MAP.html viewer, map-serve
- lessons accumulation and standing-spec digest per session
- enforce quality gates in the harness, not prose

### Changed

- fix assertions left out of sync with current source behavior
- update stale PI_* and .pi references to DRAHT_* and .draht

### Fixed

- spawn CLI integration tests through the tsx import hook
- resolve typebox subpath imports and guard stale extension API calls
- map-codebase always maps the whole repo

## [2026.7.7-1] - 2026-07-07

### Added

- weave senior-operator reasoning discipline into prompts

## [2026.7.7] - 2026-07-06

### Added

- incorporate upstream coding-agent changes
- add /brainstorm pre-planning design gate
- incorporate upstream coding-agent changes

### Fixed

- rebrand hardcoded "pi" refs in system prompt to draht
- stop referencing removed claude-3-5-haiku-latest model in test
- replace fake discord badge and domain credit with Spaceship referral
- copy interactive assets to dist in copy-assets

## [2026.6.11] - 2026-06-11

### Added

- incorporate upstream coding-agent changes
- add Concepts, Knowledge Graph, and Calls views to MAP.html
- add graphify-style knowledge graph engine and query CLI
- load shipped built-in prompt templates on startup
- introduce @draht/tools package with map-graph and map-serve commands
- incorporate upstream coding-agent changes

### Changed

- extend map-codebase prompt with map-graph and map-serve usage
- update documentation from upstream

### Fixed

- declare highlight.js and typebox as direct deps
- deepen flow extraction so entries stop dead-ending
- when dev linked show vdev as version in coding-agent
- bind assertActive and invalidate in extension runner bindCore
- restore draht copper thinking colors, ASCII logo, and visual brand features
- fix piConfig/drahtConfig and PI_ env var leaks from upstream merge
- restore supportsMax and max thinking level, harden branding guard

## [2026.5.12] - 2026-05-12

### Added

- flag plan placeholders and empty sections in validate-plans
- integrate spec-reviewer, STATUS protocol, and Red Flag gates across commands
- rewrite /fix as 4-phase systematic debugging protocol
- add commit-level branding hooks to rebase guard

### Changed

- ignore local .dev scratch file

### Fixed

- add missing @sinclair/typebox dependency

## [2026.4.25] - 2026-04-25

### Added

- add GSD workflow shipped prompts and API exports
- add "max" thinking level, copper theme, and error retry

### Changed

- bump workspace version to 2026.4.25
- rebrand all package READMEs from pi to draht
- rebrand pi to draht in README
- add ASCII art logo and dev changelog skip

## [2026.4.23] - 2026-04-23

### Added

- add label timestamps to the session tree (#2691)
- add hidden thinking label api closes #2673
- add faux provider and ModelRegistry factories
- add prepareArguments hook for pre-validation argument preparation
- support multi-edit in edit tool
- Add sessionDir support in settings.json (#2598)
- add startup profiling scripts for tui/rpc (#2497)
- add JSONL export/import for sessions (#2356)
- add --fork session flag closes #2290
- expose local bash operations closes #2299
- refine session_directory hook closes #1729
- add session_directory extension event
- add provider payload hook
- preserve custom editor onEscape/onCtrlD handlers
- add subagent-based rebase-upstream workflow
- add atomic reasoning sections to all command prompts

### Changed

- rebrand and fix after upstream sync
- feat(coding-agent): set DRAHT_CODING_AGENT=true env var at startup
- Update sandbox extension configuration instructions (#2915)
- fix(coding-agent): hide Earendil startup notice
- fix(coding-agent): warn on Anthropic subscription auth
- fix(coding-agent): add earendil startup announcement
- remove dead main-package-command.ts (replaced by package-manager-cli.ts)
- replace AgentSessionRuntimeHost with closure-based AgentSessionRuntime
- add switchSession to ExtensionCommandContext in extensions.md
- add defineTool helper closes #2746
- add session lifecycle characterization suite
- add queue characterization coverage
- add runtime host for session switching closes #2024
- clarify /tree active branch ordering (#2695)
- clarify repeated compaction boundary behavior (#2662)
- clarify sandbox example alternative to bash override (#2663)
- remove unused compaction import
- chore(coding-agent): add startup onboarding hint (#2620)
- make pi-test.sh runnable from any directory
- emit startup benchmark metrics
- refine startup profiling tooling
- add startup phase timings
- use valid PNG fixture for read tool
- fix showLoadedResources mocks
- stabilize git update branch setup
- add AgentSession test harness with faux provider
- fix(subagent): reuse current draht invocation for child agents closes #2464 (#2465)
- document xfce4-terminal and terminator keyboard protocol limitations (#2166)
- clarify compat flags for openai-compatible local servers closes #2177
- fix(coding-agent): support DRAHT_CODING_AGENT_DIR env var in example extensions (#2009)
- explain Windows Terminal Alt+Enter remap (#1967)
- Pr 1724 - feat(coding-agent): add fold/unfold to tree branch navigation (#1939)
- add codex tool-loop cache probe
- clarify that tool errors must be thrown, not returned
- clarify models.json name behavior (fixes #1840)
- document built-in sub-agent system
- add Phase 23 multi-agent layer to roadmap and plan

### Fixed

- restore draht-specific package.json fields and scripts lost in upstream sync
- bump antigravity User-Agent header version (#2901)
- update google provider to handle gemma 4 thinking levels and route between MINIMAL and HIGH (#2903)
- retry ended-without stream errors closes #2892
- use node:readline import prefix for Deno compatibility
- persist bash output on line truncation closes #2852
- remove stale /exit docs closes #2850
- handle missing session cwd
- preserve json mode for piped stdin (#2848)
- handle git/npm extension paths in CLI resolution (#2845)
- quote $RESX and $RESY in doom build script (SC2086) (#2817)
- resource collision precedence, user/project skills override package skills
- handle async fs.watch error events in theme watcher
- forward RpcClient subprocess stderr to parent in real-time
- reuse initial resource loader on startup closes #2766
- wait for retried runs to settle
- restore extension input source semantics
- properly queue extension messages (#2674)
- avoid full redraw on large edit results closes #2664
- expose abort signal to extensions closes #2660
- simplify edit tool input closes #2639
- document mutable tool_call input closes #2611
- restore compaction summary and dedupe edit errors
- tighten skill discovery and edit diffs closes #2603
- preserve kept messages across repeated compaction closes #2608
- unify compaction UI events closes #2617
- honor custom renderers for built-in tool overrides closes #2595
- resolve models.json auth per request closes #1835
- add follow-up docs, changelog, and precedence tests closes #2429
- restore main syntax and apply biome formatting
- preserve file mutation queue ordering
- add missing ajv direct dependency, fixes #2252
- emit session_shutdown in print mode closes #2576
- respect export theme backgrounds closes #2565
- recompute interactive bash preview width closes #2569
- reduce git update fetch noise closes #2548
- expose rpc context usage closes #2550
- disambiguate duplicate slash commands, fixes #1061
- unify source provenance, closes #1734
- attach source info to resources and commands, fixes #1734
- enforce safe auto-resized image limits closes #2055
- reserve stdout in print and json mode closes #2482
- skip no-op git package reinstalls
- built-in tools work like extension tools
- update project npm packages
- export ToolCallEventResult closes #2458
- respect agentDir for sdk session paths closes #2457
- keep suspend resume alive on fg closes #2454
- align minimax and zai defaults (#2445)
- migrate to namespaced ids closes #2391
- queue file mutations across edit and write
- protect rpc stdout fixes #2388
- resolve waitForRetry() race when auto-retry produces tool calls (#2440)
- suppress process warnings in CLI closes #2404
- show bash tool elapsed time at bottom closes #2406
- avoid blocking footer branch refresh and isolate invalid extension provider registrations closes #2418 closes #2431
- fix windows hanging when descendants inherit stdout/stderr handles (#2389)
- use native clipboard text copy on desktop closes #2347
- make tests keybinding-agnostic
- use `setBedrockProviderModule` in Bun entrypoint closes #2349 (#2350)
- stop updating packages on startup closes #1963
- refresh active model after provider updates closes #2291
- reload keybindings on /reload closes #2309
- restore Bun binary lazy provider loading closes #2314
- handle z.ai network_error closes #2313
- merge piped stdin into initial prompt closes #2315
- skip tmux extended-keys warning when tmux is unreachable (#2311)
- handle empty session titles and session info metadata (#2304)
- handle reftable footer branch detection (#2300)
- make prompt snippets opt in closes #2285
- retry provider returned error closes #2264
- handle slash-delimited /model refs closes #2174
- start UI before session_start closes #2035
- add uninstall alias
- stabilize windows shell/path handling
- silence headless clipboard fallback errors closes #2056
- honor provider compat in models.json closes #2062
- normalize prompt cwd for bash-safe windows paths closes #2080
- support configurable npm wrapper command closes #2072
- expand paste markers in ctx.ui.getEditorText(), closes #2084
- sync tool hooks with agent event processing closes #2113
- keep only ISO date in system prompt closes #2131
- match server_error and internal_error in retry regex (#2117)
- Fix EXIF orientation for JPEG and WebP images (#2105)
- use shell for external editor on windows closes #1925
- prefer explicit -e extensions closes #1896
- ignore stale pre-compaction assistant usage in threshold compaction checks, fixes #1860
- handle tmux xterm extended keys and warn on tmux setup fixes #1872
- custom tool collapsed/expanded rendering in HTML export (#1934)
- use strict JSONL framing fixes #1911
- keep ~/.agents skills user-scoped\n\ncloses #1915
- guard against stale kept pre-compaction usage in error-path threshold check
- truncate tool results in compaction summarization to prevent overflow, fixes #1796
- allow threshold compaction for error messages using last successful usage, fixes #1834
- retry sync lockfile acquisition to prevent false auth errors during parallel startup
- preserve thinking defaults across model switches closes #1864
- clear header on /new closes #1880
- prefer workspace dist files for extension aliases
- normalize CRLF in write preview rendering (fixes #1854)
- make footer truncation width-aware
- use ESM resolution for extension alias fallback (#1821)

## [2026.4.5] - 2026-04-05

### Added

- add startup profiling scripts for tui/rpc (#2497)
- add resizable share sidebar (#2435)
- add JSONL export/import for sessions (#2356)
- add --fork session flag closes #2290
- expose local bash operations closes #2299
- allow supplying custom session ID in newSession() (#2130)
- refine session_directory hook closes #1729
- add session_directory extension event

### Changed

- reproduce missing subagent builtin extension registration
- fix(coding-agent): reuse initial resource loader on startup closes #2766
- feat(coding-agent): add defineTool helper closes #2746
- test(coding-agent): add session lifecycle characterization suite
- test(coding-agent): add queue characterization coverage
- fix(coding-agent): resolve theme export variables closes #2707
- refactor(coding-agent): add runtime host for session switching closes #2024
- fix(coding-agent): resolve models.json auth per request closes #1835
- feat(ai,coding-agent): add faux provider and ModelRegistry factories
- docs: add switchSession to ExtensionCommandContext in extensions.md
- fix(tui): await async slash command completions closes #2719
- expand branding sweep rules in rebase-upstream prompt
- rename pi to draht in process title and system prompt
- add AgentSession test harness with faux provider
- extend OSS weekend to 2026-03-30
- document xfce4-terminal and terminator keyboard protocol limitations (#2166)
- clarify compat flags for openai-compatible local servers closes #2177

### Fixed

- register subagent builtin extension in DefaultResourceLoader
- resolve type errors and branding from upstream sync
- branding sweep for upstream cherry-picks
- emit session_shutdown in print mode closes #2576
- replace π with draht in terminal title
- update changelog URL from draht-mono to draht
- resolve upstream sync conflicts and fix branding
- respect export theme backgrounds closes #2565
- recompute interactive bash preview width closes #2569
- reduce git update fetch noise closes #2548
- expose rpc context usage closes #2550
- disambiguate duplicate slash commands, fixes #1061
- unify source provenance, closes #1734
- attach source info to resources and commands, fixes #1734
- enforce safe auto-resized image limits closes #2055
- reserve stdout in print and json mode closes #2482
- skip no-op git package reinstalls
- built-in tools work like extension tools
- disable cli-highlight auto-detection for languageless code blocks
- update project npm packages
- reuse current pi invocation for child agents closes #2464 (#2465)
- export ToolCallEventResult closes #2458
- respect agentDir for sdk session paths closes #2457
- keep suspend resume alive on fg closes #2454
- align minimax and zai defaults (#2445)
- migrate to namespaced ids closes #2391
- queue file mutations across edit and write
- protect rpc stdout fixes #2388
- resolve waitForRetry() race when auto-retry produces tool calls (#2440)
- /model shows stale scoped models (#2408)
- suppress process warnings in CLI closes #2404
- show bash tool elapsed time at bottom closes #2406
- reload custom themes from disk watcher\n\ncloses #2417\ncloses #2003
- avoid blocking footer branch refresh and isolate invalid extension provider registrations closes #2418 closes #2431
- fix windows hanging when descendants inherit stdout/stderr handles (#2389)
- use native clipboard text copy on desktop closes #2347
- make tests keybinding-agnostic
- use `setBedrockProviderModule` in Bun entrypoint closes #2349 (#2350)
- stop updating packages on startup closes #1963
- refresh active model after provider updates closes #2291
- reload keybindings on /reload closes #2309
- restore Bun binary lazy provider loading closes #2314
- handle z.ai network_error closes #2313
- merge piped stdin into initial prompt closes #2315
- skip tmux extended-keys warning when tmux is unreachable (#2311)
- handle empty session titles and session info metadata (#2304)
- handle reftable footer branch detection (#2300)
- emit OSC 133 command-executed marker closes #2242
- make prompt snippets opt in closes #2285
- retry provider returned error closes #2264
- normalize fuzzy edit matching and run touched tests closes #2044
- handle slash-delimited /model refs closes #2174
- handle WSL clipboard image fallback\n\nCloses #1722
- start UI before session_start closes #2035
- add uninstall alias
- stabilize windows shell/path handling
- silence headless clipboard fallback errors closes #2056
- honor provider compat in models.json closes #2062
- normalize prompt cwd for bash-safe windows paths closes #2080
- support configurable npm wrapper command closes #2072
- stop skill recursion at root closes #2075
- expand paste markers in ctx.ui.getEditorText(), closes #2084
- fix startup crash when downloading fd/ripgrep on first run
- sync tool hooks with agent event processing closes #2113
- keep only ISO date in system prompt closes #2131
- match server_error and internal_error in retry regex (#2117)
- Fix EXIF orientation for JPEG and WebP images (#2105)
- support PI_CODING_AGENT_DIR env var in example extensions (#2009)
- use strict JSONL framing fixes #1911
- allow threshold compaction for error messages using last successful usage, fixes #1834
- retry sync lockfile acquisition to prevent false auth errors during parallel startup

## [2026.3.14] - 2026-03-14

### Added

- built-in terminal notification on agent turn end

### Changed

- fix(coding-agent): use getAgentDir() in example extensions (#2009)
- Export the structured mapping contract through the public GSD entrypoint
- Add typed extraction results to GSD domain mapping
- consolidate quality gate fixture helpers
- Cover strict-mode TypeScript error detection
- add TypeScript-error quality gate scenario
- Cover passing and failing test-suite outcomes
- add failing test-suite quality gate scenario
- Create a real-hook quality gate test harness
- add real quality gate hook harness test
- verify phase 21 lifecycle execution logs
- add failing phase 21 execution log verification test
- exercise phase 21 lifecycle task commit flow
- add failing phase 21 lifecycle commit flow test
- define mapCodebase structured extraction contract
- build phase 21 lifecycle workspace fixture
- add failing phase 21 lifecycle fixture test
- reduce duplicated domain fixture assertions
- Create a stable domain fixture codebase
- replace gsd structure checks with runtime loading coverage
- specify stable GSD domain fixture exports
- add gsd extension runtime loading spec
- extract reusable temp git repo setup steps
- Implement the shared git repo helper
- specify isolated temp git repo helper behavior

### Fixed

- add stdin support to all draht-tools write commands
- add cmux support to notify example extension
- add stdin support to create-quick-plan and fix plan prompts to pipe actual content
- use conventional commit prefixes instead of TDD annotations in prompt templates
- restore phase 21 verification baseline
- The draht-tools create-plan command now reads stdin content when piped
- handle date-based version suffixes in changelog parsing
- change default update instruction to bun add -g

## [2026.3.11] - 2026-03-11

### Added

- add fold/unfold to tree branch navigation
- refine session_directory hook closes #1729
- add session_directory extension event
- add provider payload hook
- preserve custom editor onEscape/onCtrlD handlers
- add treeFilterMode setting for /tree default filter (#1852)
- add experimental attachable sessions

### Changed

- fix upstream branding in cherry-picked files
- explain Windows Terminal Alt+Enter remap (#1967)
- add codex tool-loop cache probe
- document tool result truncation in compaction serialization
- clarify that tool errors must be thrown, not returned
- clarify models.json name behavior (fixes #1840)
- update session path from ~/.pi/ to ~/.draht/

### Fixed

- add missing @sinclair/typebox and ajv dependencies
- update Anthropic compaction model and HTTPS package test (#1960)
- use shell for external editor on windows closes #1925
- prefer explicit -e extensions closes #1896
- handle tmux xterm extended keys and warn on tmux setup fixes #1872
- custom tool collapsed/expanded rendering in HTML export (#1934)
- use strict JSONL framing fixes #1911
- keep ~/.agents skills user-scoped\n\ncloses #1915
- guard against stale kept pre-compaction usage in error-path threshold check
- truncate tool results in compaction summarization to prevent overflow, fixes #1796
- allow threshold compaction for error messages using last successful usage, fixes #1834
- retry sync lockfile acquisition to prevent false auth errors during parallel startup
- preserve thinking defaults across model switches closes #1864
- clear header on /new closes #1880
- prefer workspace dist files for extension aliases
- normalize CRLF in write preview rendering (fixes #1854)
- make footer truncation width-aware
- use ESM resolution for extension alias fallback (#1821)

## [2026.3.6] - 2026-03-06

### Added

- add legacy .pi config directory fallback

### Fixed

- clarify workflow between phases, restrict /next-milestone to milestone transitions
- prevent subagents from running draht/pi commands
- use subagents for parallel execution in builtin commands

## [2026.3.5] - 2026-03-05

### Added

- green: domain-validator exported from gsd/index, quality gate uses DOMAIN-MODEL.md
- green: domain glossary extraction and validation with vitest tests
- green: toolchain auto-detection and configurable hook thresholds
- green: detectToolchain and readHookConfig with vitest tests

### Changed

- update terminal title icon from pi to D
- test gsd-commands extension registers create-plan, commit-task, create-domain-model, map-codebase
- add gsd-index test file
- create gsd/index.ts and wire GSD exports into @draht/coding-agent
- implement gsd git module — hasTestFiles, commitTask, commitDocs
- test gsd git module — hasTestFiles, commitTask, commitDocs
- implement gsd domain module — createDomainModel, mapCodebase
- test gsd domain module — createDomainModel, mapCodebase
- implement gsd planning module — createPlan, discoverPlans, readPlan, writeSummary, verifyPhase, updateState
- test gsd planning module — createPlan, discoverPlans, readPlan, writeSummary, verifyPhase, updateState
- add frontmatter metadata and parameter placeholders to prompt templates
- update author field across all packages

## [2026.3.4] - 2026-03-04

### Added

- show 'dev' version when running from source
- stream subagent activity to tool output for ctrl+o
- add /agent command for routing prompts through agents
- add shipped debugger agent
- ship built-in GSD agents with the package
- show agent name and progress in subagent tool UI
- add /next-milestone command for planning after milestone completion
- ship GSD commands + subagent runner as built-in extensions
- post-phase report includes TDD commit metrics and domain model health
- quality-gate adds domain glossary compliance, cross-context boundary, and TDD ratio checks
- post-task checks TDD cycle compliance (green: requires preceding red: per task)
- pre-execute validates DOMAIN.md, TEST-STRATEGY.md, and non-empty <test> sections
- enforce TDD cycle in quick tasks with config/docs exception
- add automated test suite and domain health checks to verify-work
- rewrite execute-phase with mandatory Red→Green→Refactor TDD cycle and domain rules
- enrich plan-phase with DDD context/domain tags, full TDD task format, and domain rules
- add testability and domain boundaries gray areas to discuss-phase
- add DOMAIN.md and TEST-STRATEGY.md scaffolding to new-project and map-codebase
- integrate GSD methodology as battery-included resources
- add draht login command
- rename pi CLI to draht, update env vars, scaffold landing page
- add SST v4 infrastructure, resource manager, and AGENTS.md templates
- rebrand to @draht/ namespace

### Changed

- bake subagent into core, remove shipped extensions
- remove duplicate GSD extension, consolidate into built-in prompts
- update repo URLs from draht-dev/draht to draht-dev/draht
- rebrand all READMEs to draht naming and conventions
- rebrand package references from @draht/coding-agent-* to @draht/*
- add publishConfig for public npm access
- comprehensive READMEs, CONTRIBUTING.md, and phase summaries
- add vitest config, integration tests, and draht manifest test
- switch from npm to bun, replace tsx with bun runtime, add tsgo

### Fixed

- resolve post-rebase import and dependency issues
- rebrand .pi to .draht and pi: to draht: in tests, add verify script
- rebrand remaining @draht/coding-agent-* imports from upstream to @draht/*
- use draht-tools binary name in GSD prompts and CLI
- fix subagent spawn in source/dev mode
- load shipped extensions and rename /resume to /continue
- add coding-agent bin alias so npx @draht/coding-agent works
- rm -rf dist/prompts and dist/hooks before copy to avoid stale permission issues
- build packages individually to avoid workspace recursion, fix copy-assets mkdir
- load shipped prompts unconditionally (not gated by includeDefaults)
- remove gsd- prefix from shipped prompts and agents
- pre-commit hooks
- address code review findings and fix router stream types

## [2026.3.3] - 2026-03-03

### Added

- show 'dev' version when running from source
- stream subagent activity to tool output for ctrl+o
- add /agent command for routing prompts through agents
- add shipped debugger agent
- ship built-in GSD agents with the package
- show agent name and progress in subagent tool UI
- add /next-milestone command for planning after milestone completion

### Fixed

- use draht-tools binary name in GSD prompts and CLI
- fix subagent spawn in source/dev mode
- load shipped extensions and rename /resume to /continue

## [2026.3.2-9] - 2026-03-02

### Changed

- update repo URLs from draht-dev/draht to draht-dev/draht

## [2026.3.2-8] - 2026-03-02

### Changed

- rebrand all READMEs to draht naming and conventions

## [2026.3.2-7] - 2026-03-02

### Fixed

- add coding-agent bin alias so npx @draht/coding-agent works

## [2026.3.2-4] - 2026-03-02

### Added

- ship GSD commands + subagent runner as built-in extensions
- post-phase report includes TDD commit metrics and domain model health
- quality-gate adds domain glossary compliance, cross-context boundary, and TDD ratio checks
- post-task checks TDD cycle compliance (green: requires preceding red: per task)
- pre-execute validates DOMAIN.md, TEST-STRATEGY.md, and non-empty <test> sections
- enforce TDD cycle in quick tasks with config/docs exception
- add automated test suite and domain health checks to verify-work
- rewrite execute-phase with mandatory Red→Green→Refactor TDD cycle and domain rules
- enrich plan-phase with DDD context/domain tags, full TDD task format, and domain rules
- add testability and domain boundaries gray areas to discuss-phase
- add DOMAIN.md and TEST-STRATEGY.md scaffolding to new-project and map-codebase
- integrate GSD methodology as battery-included resources
- add draht login command
- rename pi CLI to draht, update env vars, scaffold landing page
- add SST v4 infrastructure, resource manager, and AGENTS.md templates
- rebrand to @draht/ namespace

### Changed

- rebrand package references from @draht/coding-agent-* to @draht/*
- add publishConfig for public npm access
- comprehensive READMEs, CONTRIBUTING.md, and phase summaries
- add vitest config, integration tests, and draht manifest test
- switch from npm to bun, replace tsx with bun runtime, add tsgo

### Fixed

- rm -rf dist/prompts and dist/hooks before copy to avoid stale permission issues
- build packages individually to avoid workspace recursion, fix copy-assets mkdir
- load shipped prompts unconditionally (not gated by includeDefaults)
- remove gsd- prefix from shipped prompts and agents
- use workspace:* for all inter-package dependencies
- pre-commit hooks
- address code review findings and fix router stream types

## [0.56.0] - 2026-03-04

### New Features

- Added OpenCode Go provider support with `opencode-go` model defaults and `OPENCODE_API_KEY` environment variable support ([docs/providers.md](docs/providers.md), [#1757](https://github.com/draht-dev/draht/issues/1757)).
- Added `branchSummary.skipPrompt` setting to skip branch summarization prompts during tree navigation ([docs/settings.md](docs/settings.md), [#1792](https://github.com/draht-dev/draht/issues/1792)).
- Added `gemini-3.1-flash-lite-preview` fallback model availability for Google provider catalogs when upstream model metadata lags ([README.md](README.md), [#1785](https://github.com/draht-dev/draht/issues/1785)).

### Breaking Changes

- Changed scoped model thinking semantics. Scoped entries without an explicit `:<thinking>` suffix now inherit the current session thinking level when selected, instead of applying a startup-captured default.
- Moved Node OAuth runtime exports off the top-level `@draht/ai` entry. OAuth login and refresh must be imported from `@draht/ai/oauth` ([#1814](https://github.com/draht-dev/draht/issues/1814)).

### Added

- Added `branchSummary.skipPrompt` setting to skip the summary prompt when navigating branches ([#1792](https://github.com/draht-dev/draht/issues/1792)).
- Added OpenCode Go provider support with `opencode-go` model defaults and `OPENCODE_API_KEY` environment variable support ([#1757](https://github.com/draht-dev/draht/issues/1757)).
- Added `gemini-3.1-flash-lite-preview` fallback model availability in provider catalogs when upstream catalogs lag ([#1785](https://github.com/draht-dev/draht/issues/1785)).

### Changed

- Updated Antigravity Gemini 3.1 model metadata and request headers to match upstream behavior.

### Fixed

- Fixed IME hardware cursor positioning in the custom extension editor (`ctx.ui.editor()` / extension editor dialog) by propagating focus to the internal `Editor`, preventing the terminal cursor from getting stuck at the bottom-right during composition.
- Added OSC 133 semantic zone markers around rendered user messages to support terminal navigation between prompts in iTerm2, WezTerm, Kitty, Ghostty, and other compatible terminals ([#1805](https://github.com/draht-dev/draht/issues/1805)).
- Fixed markdown blockquotes dropping nested list content in the TUI renderer ([#1787](https://github.com/draht-dev/draht/issues/1787)).
- Fixed TUI width handling for regional indicator symbols to prevent wrap drift and stale characters during streaming ([#1783](https://github.com/draht-dev/draht/issues/1783)).
- Fixed Kitty CSI-u handling to ignore unsupported modifiers so modifier-only events do not insert printable characters ([#1807](https://github.com/draht-dev/draht/issues/1807)).
- Fixed single-line paste handling to insert text atomically and avoid repeated `@` autocomplete scans on large pastes ([#1812](https://github.com/draht-dev/draht/issues/1812)).
- Fixed extension loading with the new `@draht/ai/oauth` export path by aliasing the oauth subpath in the extension loader and development path mapping ([#1814](https://github.com/draht-dev/draht/issues/1814)).
- Fixed browser-safe provider loading regressions by preloading the Bedrock provider module in compiled Bun binaries and rebuilding binaries against fresh workspace dependencies ([#1814](https://github.com/draht-dev/draht/issues/1814)).
- Fixed GNU screen terminal detection by downgrading theme output to 256-color mode for `screen*` TERM values ([#1809](https://github.com/draht-dev/draht/issues/1809)).
- Fixed branch summarization queue handling so messages typed while summaries are generated are processed correctly ([#1803](https://github.com/draht-dev/draht/issues/1803)).
- Fixed compaction summary requests to avoid reasoning output for non-reasoning models ([#1793](https://github.com/draht-dev/draht/issues/1793)).
- Fixed overflow auto-compaction cascades so a single overflow does not trigger repeated compaction loops.
- Fixed `models.json` to allow provider-scoped custom model ids and model-level `baseUrl` overrides ([#1759](https://github.com/draht-dev/draht/issues/1759), [#1777](https://github.com/draht-dev/draht/issues/1777)).
- Fixed session selector display sanitization by stripping control characters from session display text ([#1747](https://github.com/draht-dev/draht/issues/1747)).
- Fixed Groq Qwen3 reasoning effort mapping for OpenAI-compatible models ([#1745](https://github.com/draht-dev/draht/issues/1745)).
- Fixed Bedrock `AWS_PROFILE` region resolution by honoring profile `region` values ([#1800](https://github.com/draht-dev/draht/issues/1800)).
- Fixed Gemini 3.1 thinking-level detection for `google` and `google-vertex` providers ([#1785](https://github.com/draht-dev/draht/issues/1785)).
- Fixed browser bundling compatibility for `@draht/ai` by removing Node-only side effects from default browser import paths ([#1814](https://github.com/draht-dev/draht/issues/1814)).

## [0.55.4] - 2026-03-02

### New Features

- Runtime tool registration now applies immediately in active sessions. Tools registered via `pi.registerTool()` after startup are available to `pi.getAllTools()` and the LLM without `/reload` ([docs/extensions.md](docs/extensions.md), [examples/extensions/dynamic-tools.ts](examples/extensions/dynamic-tools.ts), [#1720](https://github.com/draht-dev/draht/issues/1720)).
- Tool definitions can customize the default system prompt with `promptSnippet` (`Available tools`) and `promptGuidelines` (`Guidelines`) while the tool is active ([docs/extensions.md](docs/extensions.md), [#1720](https://github.com/draht-dev/draht/issues/1720)).
- Custom tool renderers can suppress transcript output without leaving extra spacing or empty transcript footprint in interactive rendering ([docs/extensions.md](docs/extensions.md), [#1719](https://github.com/draht-dev/draht/pull/1719)).

### Added

- Added optional `promptSnippet` to `ToolDefinition` for one-line entries in the default system prompt's `Available tools` section. Active extension tools appear there when registered and active ([#1237](https://github.com/draht-dev/draht/pull/1237) by [@semtexzv](https://github.com/semtexzv)).
- Added optional `promptGuidelines` to `ToolDefinition` so active tools can append tool-specific bullets to the default system prompt `Guidelines` section ([#1720](https://github.com/draht-dev/draht/issues/1720)).

### Fixed

- Fixed `pi.registerTool()` dynamic registration after session initialization. Tools registered in `session_start` and later handlers now refresh immediately, become active, and are visible to the LLM without `/reload` ([#1720](https://github.com/draht-dev/draht/issues/1720))
- Fixed session message persistence ordering by serializing `AgentSession` event processing, preventing `toolResult` entries from being written before their corresponding assistant tool-call messages when extension handlers are asynchronous ([#1717](https://github.com/draht-dev/draht/issues/1717))
- Fixed spacing artifacts when custom tool renderers intentionally suppress per-call transcript output, including extra blank rows in interactive streaming and non-zero transcript footprint for empty custom renders ([#1719](https://github.com/draht-dev/draht/pull/1719) by [@alasano](https://github.com/alasano))
- Fixed `session.prompt()` returning before retry completion by creating the retry promise synchronously at `agent_end` dispatch, which closes a race when earlier queued event handlers are async ([#1726](https://github.com/draht-dev/draht/pull/1726) by [@pasky](https://github.com/pasky))

## [0.55.3] - 2026-02-27

### Fixed

- Changed the default image paste keybinding on Windows to `alt+v` to avoid `ctrl+v` conflicts with terminal paste behavior ([#1682](https://github.com/draht-dev/draht/pull/1682) by [@mrexodia](https://github.com/mrexodia)).

## [0.55.2] - 2026-02-27

### New Features

- Extensions can dynamically remove custom providers via `pi.unregisterProvider(name)`, restoring any built-in models that were overridden, without requiring `/reload` ([docs](https://github.com/draht-dev/draht/blob/main/packages/coding-agent/docs/custom-provider.md)).
- `pi.registerProvider()` now takes effect immediately when called outside the initial extension load phase (e.g. from a command handler), removing the need for `/reload` after late registrations.

### Added

- `pi.unregisterProvider(name)` removes a dynamically registered provider and its models from the registry without requiring `/reload`. Built-in models that were overridden by the provider are restored ([#1669](https://github.com/draht-dev/draht/pull/1669) by [@aliou](https://github.com/aliou)).

### Fixed

- `pi.registerProvider()` now takes effect immediately when called after the initial extension load phase (e.g. from a command handler). Previously the registration sat in a pending queue that was never flushed until the next `/reload` ([#1669](https://github.com/draht-dev/draht/pull/1669) by [@aliou](https://github.com/aliou)).
- Fixed duplicate session headers when forking from a point before any assistant message. `createBranchedSession` now defers file creation to `_persist()` when the branched path has no assistant message, matching the `newSession()` contract ([#1672](https://github.com/draht-dev/draht/pull/1672) by [@w-winter](https://github.com/w-winter)).
- Fixed SIGINT being delivered to pi while the process is suspended (e.g. via `ctrl+z`), which could corrupt terminal state on resume ([#1668](https://github.com/draht-dev/draht/pull/1668) by [@aliou](https://github.com/aliou)).
- Fixed Z.ai thinking control using wrong parameter name, causing thinking to always be enabled and wasting tokens/latency ([#1674](https://github.com/draht-dev/draht/pull/1674) by [@okuyam2y](https://github.com/okuyam2y))
- Fixed `redacted_thinking` blocks being silently dropped during Anthropic streaming, and related issues with interleaved-thinking beta headers and temperature being sent alongside extended thinking ([#1665](https://github.com/draht-dev/draht/pull/1665) by [@tctev](https://github.com/tctev))
- Fixed `(external, cli)` user-agent flag causing 401 errors on Anthropic setup-token endpoint ([#1677](https://github.com/draht-dev/draht/pull/1677) by [@LazerLance777](https://github.com/LazerLance777))
- Fixed crash when OpenAI-compatible provider returns a chunk with no `choices` array ([#1671](https://github.com/draht-dev/draht/issues/1671))

## [0.55.1] - 2026-02-26

### New Features

- Added offline startup mode via `--offline` (or `PI_OFFLINE`) to disable startup network operations, with startup network timeouts to avoid hangs in restricted or offline environments.
- Added `gemini-3.1-pro-preview` model support to the `google-gemini-cli` provider ([#1599](https://github.com/draht-dev/draht/pull/1599) by [@audichuang](https://github.com/audichuang)).

### Fixed

- Fixed offline startup hangs by adding offline startup behavior and network timeouts during managed tool setup ([#1631](https://github.com/draht-dev/draht/pull/1631) by [@mcollina](https://github.com/mcollina))
- Fixed Windows VT input initialization in ESM by loading koffi via createRequire, avoiding runtime and bundling issues in end-user environments ([#1627](https://github.com/draht-dev/draht/pull/1627) by [@kaste](https://github.com/kaste))
- Fixed managed `fd`/`rg` bootstrap on Windows in Git Bash by using `extract-zip` for `.zip` archives, searching extracted layouts more robustly, and isolating extraction temp directories to avoid concurrent download races ([#1348](https://github.com/draht-dev/draht/issues/1348))
- Fixed extension loading on Windows when resolving `@sinclair/typebox` aliases so subpath imports like `@sinclair/typebox/compiler` resolve correctly.
- Fixed adaptive thinking for Claude Sonnet 4.6 in Anthropic and Bedrock providers, and clamped unsupported `xhigh` effort values to supported levels ([#1548](https://github.com/draht-dev/draht/pull/1548) by [@tctev](https://github.com/tctev))
- Fixed Vertex ADC credential detection race by avoiding caching a false negative during async import initialization ([#1550](https://github.com/draht-dev/draht/pull/1550) by [@jeremiahgaylord-web](https://github.com/jeremiahgaylord-web))
- Fixed subagent extension example to resolve user agents from the configured agent directory instead of hardcoded paths ([#1559](https://github.com/draht-dev/draht/pull/1559) by [@tianshuwang](https://github.com/tianshuwang))

## [0.55.0] - 2026-02-24

### Breaking Changes

- Resource precedence for extensions, skills, prompts, themes, and slash-command name collisions is now project-first (`cwd/.pi`) before user-global (`~/.pi/agent`). If you relied on global resources overriding project resources with the same names, rename or reorder your resources.
- Extension registration conflicts no longer unload the entire later extension. All extensions stay loaded, and conflicting command/tool/flag names are resolved by first registration in load order.

## [0.54.2] - 2026-02-23

### Fixed

- Fixed `.pi` folder being created unnecessarily when only reading settings. The folder is now only created when writing project-specific settings.
- Fixed extension-driven runtime theme changes to persist in settings so `/settings` reflects the active `currentTheme` after `ctx.ui.setTheme(...)` ([#1483](https://github.com/draht-dev/draht/pull/1483) by [@ferologics](https://github.com/ferologics))
- Fixed interactive mode freezes during large streaming `write` tool calls by using incremental syntax highlighting while partial arguments stream, with a final full re-highlight after tool-call arguments complete.

## [0.54.1] - 2026-02-22

### Fixed

- Externalized koffi from bun binary builds, reducing archive sizes by ~15MB per platform (e.g. darwin-arm64: 43MB -> 28MB). Koffi's Windows-only `.node` file is now shipped alongside the Windows binary only.

## [0.54.0] - 2026-02-19

### Added

- Added default skill auto-discovery for `.agents/skills` locations. Pi now discovers project skills from `.agents/skills` in `cwd` and ancestor directories (up to git repo root, or filesystem root when not in a repo), and global skills from `~/.agents/skills`, in addition to existing `.pi` skill paths.

## [0.53.1] - 2026-02-19

### Changed

- Added Gemini 3.1 model catalog entries for all built-in providers that currently expose it: `google`, `google-vertex`, `opencode`, `openrouter`, and `vercel-ai-gateway`.
- Added Claude Opus 4.6 Thinking to the `google-antigravity` model catalog.

## [0.53.0] - 2026-02-17

### Breaking Changes

- `SettingsManager` persistence semantics changed for SDK consumers. Setters now update in-memory state immediately and queue disk writes. Code that requires durable on-disk settings must call `await settingsManager.flush()`.
- `AuthStorage` constructor is no longer public. Use static factories (`AuthStorage.create(...)`, `AuthStorage.fromStorage(...)`, `AuthStorage.inMemory(...)`). This breaks code that used `new AuthStorage(...)` directly.

### Added

- Added `SettingsManager.drainErrors()` for caller-controlled settings I/O error handling without manager-side console output.
- Added auth storage backends (`FileAuthStorageBackend`, `InMemoryAuthStorageBackend`) and `AuthStorage.fromStorage(...)` for storage-first auth persistence wiring.
- Added Anthropic `claude-sonnet-4-6` model fallback entry to generated model definitions.

### Changed

- `SettingsManager` now uses scoped storage abstraction with per-scope locked read/merge/write persistence for global and project settings.

### Fixed

- Fixed project settings persistence to preserve unrelated external edits via merge-on-write, while still applying in-memory changes for modified keys.
- Fixed auth credential persistence to preserve unrelated external edits to `auth.json` via locked read/merge/write updates.
- Fixed auth load/persist error surfacing by buffering errors and exposing them via `AuthStorage.drainErrors()`.

## [0.52.12] - 2026-02-13

### Added

- Added `transport` setting (`"sse"`, `"websocket"`, `"auto"`) to `/settings` and `settings.json` for providers that support multiple transports (currently `openai-codex` via OpenAI Codex Responses).

### Changed

- Interactive mode now applies transport changes immediately to the active agent session.
- Settings migration now maps legacy `websockets: boolean` to the new `transport` setting.

## [0.52.11] - 2026-02-13

### Added

- Added MiniMax M2.5 model entries for `minimax`, `minimax-cn`, `openrouter`, and `vercel-ai-gateway` providers, plus `minimax-m2.5-free` for `opencode`.

## [0.52.10] - 2026-02-12

### New Features

- Extension terminal input interception via `terminal_input`, allowing extensions to consume or transform raw input before normal TUI handling. See [docs/extensions.md](docs/extensions.md).
- Expanded CLI model selection: `--model` now supports `provider/id`, fuzzy matching, and `:<thinking>` suffixes. See [README.md](README.md) and [docs/models.md](docs/models.md).
- Safer package source handling with stricter git source parsing and improved local path normalization. See [docs/packages.md](docs/packages.md).
- New built-in model definition `gpt-5.3-codex-spark` for OpenAI and OpenAI Codex providers.
- Improved OpenAI stream robustness for malformed trailing tool-call JSON in partial chunks.
- Added built-in GLM-5 model support via z.ai and OpenRouter provider catalogs.

### Breaking Changes

- `ContextUsage.tokens` and `ContextUsage.percent` are now `number | null`. After compaction, context token count is unknown until the next LLM response, so these fields return `null`. Extensions that read `ContextUsage` must handle the `null` case. Removed `usageTokens`, `trailingTokens`, and `lastUsageIndex` fields from `ContextUsage` (implementation details that should not have been public) ([#1382](https://github.com/draht-dev/draht/pull/1382) by [@ferologics](https://github.com/ferologics))
- Git source parsing is now strict without `git:` prefix: only protocol URLs are treated as git (`https://`, `http://`, `ssh://`, `git://`). Shorthand sources like `github.com/org/repo` and `git@github.com:org/repo` now require the `git:` prefix. ([#1426](https://github.com/draht-dev/draht/issues/1426))

### Added

- Added extension event forwarding for message and tool execution lifecycles (`message_start`, `message_update`, `message_end`, `tool_execution_start`, `tool_execution_update`, `tool_execution_end`) ([#1375](https://github.com/draht-dev/draht/pull/1375) by [@sumeet](https://github.com/sumeet))
- Added `terminal_input` extension event to intercept, consume, or transform raw terminal input before normal TUI handling.
- Added `gpt-5.3-codex-spark` model definition for OpenAI and OpenAI Codex providers (research preview).

### Changed

- Routed GitHub Copilot Claude 4.x models through Anthropic Messages API, with updated Copilot header handling for Claude model requests.

### Fixed

- Fixed context usage percentage in footer showing stale pre-compaction values. After compaction the footer now shows `?/200k` until the next LLM response provides accurate usage ([#1382](https://github.com/draht-dev/draht/pull/1382) by [@ferologics](https://github.com/ferologics))
- Fixed `_checkCompaction()` using the first compaction entry instead of the latest, which could cause incorrect overflow detection with multiple compactions ([#1382](https://github.com/draht-dev/draht/pull/1382) by [@ferologics](https://github.com/ferologics))
- `--model` now works without `--provider`, supports `provider/id` syntax, fuzzy matching, and `:<thinking>` suffix (e.g., `--model sonnet:high`, `--model openai/gpt-4o`) ([#1350](https://github.com/draht-dev/draht/pull/1350) by [@mitsuhiko](https://github.com/mitsuhiko))
- Fixed local package path normalization for extension sources while tightening git source parsing rules ([#1426](https://github.com/draht-dev/draht/issues/1426))
- Fixed extension terminal input listeners not being cleared during session resets, which could leave stale handlers active.
- Fixed Termux bootstrap package name for `fd` installation ([#1433](https://github.com/draht-dev/draht/pull/1433))
- Fixed `@` file autocomplete fuzzy matching to prioritize path-prefix and segment matches for nested paths ([#1423](https://github.com/draht-dev/draht/issues/1423))
- Fixed OpenAI streaming tool-call parsing to tolerate malformed trailing JSON in partial chunks ([#1424](https://github.com/draht-dev/draht/issues/1424))

## [0.52.9] - 2026-02-08

### New Features

- Extensions can trigger a full runtime reload via `ctx.reload()`, useful for hot-reloading configuration or restarting the agent. See [docs/extensions.md](docs/extensions.md) and the [`reload-runtime` example](examples/extensions/reload-runtime.ts) ([#1371](https://github.com/draht-dev/draht/issues/1371))
- Short CLI disable aliases: `-ne` (`--no-extensions`), `-ns` (`--no-skills`), and `-np` (`--no-prompt-templates`) for faster interactive usage and scripting.
- `/export` HTML now includes collapsible tool input schemas (parameter names, types, and descriptions), improving session review and sharing workflows ([#1416](https://github.com/draht-dev/draht/pull/1416) by [@marchellodev](https://github.com/marchellodev)).
- `pi.getAllTools()` now exposes tool parameters in addition to name and description, enabling richer extension integrations ([#1416](https://github.com/draht-dev/draht/pull/1416) by [@marchellodev](https://github.com/marchellodev)).

### Added

- Added `ctx.reload()` to the extension API for programmatic runtime reload ([#1371](https://github.com/draht-dev/draht/issues/1371))
- Added short aliases for disable flags: `-ne` for `--no-extensions`, `-ns` for `--no-skills`, `-np` for `--no-prompt-templates`
- `/export` HTML now includes tool input schema (parameter names, types, descriptions) in a collapsible section under each tool ([#1416](https://github.com/draht-dev/draht/pull/1416) by [@marchellodev](https://github.com/marchellodev))
- `pi.getAllTools()` now returns tool parameters in addition to name and description ([#1416](https://github.com/draht-dev/draht/pull/1416) by [@marchellodev](https://github.com/marchellodev))

### Fixed

- Fixed extension source parsing so dot-prefixed local paths (for example `.pi/extensions/foo.ts`) are treated as local paths instead of git URLs
- Fixed fd/rg download failing on Windows due to `unzip` not being available; now uses `tar` for both `.tar.gz` and `.zip` extraction, with proper error reporting ([#1348](https://github.com/draht-dev/draht/issues/1348))
- Fixed RPC mode documentation incorrectly stating `ctx.hasUI` is `false`; it is `true` because dialog and fire-and-forget UI methods work via the RPC sub-protocol. Also documented missing unsupported/degraded methods (`pasteToEditor`, `getAllThemes`, `getTheme`, `setTheme`) ([#1411](https://github.com/draht-dev/draht/pull/1411) by [@aliou](https://github.com/aliou))
- Fixed `rg` not available in bash tool by downloading it at startup alongside `fd` ([#1348](https://github.com/draht-dev/draht/issues/1348))
- Fixed `custom-compaction` example to use `ModelRegistry` ([#1387](https://github.com/draht-dev/draht/issues/1387))
- Google providers now support full JSON Schema in tool declarations (anyOf, oneOf, const, etc.) ([#1398](https://github.com/draht-dev/draht/issues/1398) by [@jarib](https://github.com/jarib))
- Reverted incorrect Antigravity model change: `claude-opus-4-6-thinking` back to `claude-opus-4-5-thinking` (model does not exist on Antigravity endpoint)
- Updated the Antigravity system instruction to a more compact version for Google Gemini CLI compatibility
- Corrected opencode context windows for Claude Sonnet 4 and 4.5 ([#1383](https://github.com/draht-dev/draht/issues/1383))
- Fixed subagent example unknown-agent errors to include available agent names ([#1414](https://github.com/draht-dev/draht/pull/1414) by [@dnouri](https://github.com/dnouri))

## [0.52.8] - 2026-02-07

### New Features

- Emacs-style kill ring (`ctrl+k`/`ctrl+y`/`alt+y`) and undo (`ctrl+z`) in the editor input ([#1373](https://github.com/draht-dev/draht/pull/1373) by [@Perlence](https://github.com/Perlence))
- OpenRouter `auto` model alias (`openrouter:auto`) for automatic model routing ([#1361](https://github.com/draht-dev/draht/pull/1361) by [@yogasanas](https://github.com/yogasanas))
- Extensions can programmatically paste content into the editor via `pasteToEditor` in the extension UI context. See [docs/extensions.md](docs/extensions.md) ([#1351](https://github.com/draht-dev/draht/pull/1351) by [@kaofelix](https://github.com/kaofelix))
- `pi <package> --help` and invalid subcommands now show helpful output instead of failing silently ([#1347](https://github.com/draht-dev/draht/pull/1347) by [@ferologics](https://github.com/ferologics))

### Added

- Added `pasteToEditor` to extension UI context for programmatic editor paste ([#1351](https://github.com/draht-dev/draht/pull/1351) by [@kaofelix](https://github.com/kaofelix))
- Added package subcommand help and friendly error messages for invalid commands ([#1347](https://github.com/draht-dev/draht/pull/1347) by [@ferologics](https://github.com/ferologics))
- Added OpenRouter `auto` model alias for automatic model routing ([#1361](https://github.com/draht-dev/draht/pull/1361) by [@yogasanas](https://github.com/yogasanas))
- Added kill ring (ctrl+k/ctrl+y/alt+y) and undo (ctrl+z) support to the editor input ([#1373](https://github.com/draht-dev/draht/pull/1373) by [@Perlence](https://github.com/Perlence))

### Changed

- Replaced Claude Opus 4.5 with Opus 4.6 as default model ([#1345](https://github.com/draht-dev/draht/pull/1345) by [@calvin-hpnet](https://github.com/calvin-hpnet))

### Fixed

- Fixed temporary git package caches (`-e <git-url>`) to refresh on cache hits for unpinned sources, including detached/no-upstream checkouts
- Fixed aborting retries when an extension customizes the editor ([#1364](https://github.com/draht-dev/draht/pull/1364) by [@Perlence](https://github.com/Perlence))
- Fixed autocomplete not propagating to custom editors created by extensions ([#1372](https://github.com/draht-dev/draht/pull/1372) by [@Perlence](https://github.com/Perlence))
- Fixed extension shutdown to use clean TUI shutdown path, preventing orphaned processes

## [0.52.7] - 2026-02-06

### New Features

- Per-model overrides in `models.json` via `modelOverrides`, allowing customization of built-in provider models without replacing provider model lists. See [docs/models.md#per-model-overrides](docs/models.md#per-model-overrides).
- `models.json` provider `models` now merge with built-in models by `id`, so custom models can be added or replace matching built-ins without full provider replacement. See [docs/models.md#overriding-built-in-providers](docs/models.md#overriding-built-in-providers).
- Bedrock proxy support for unauthenticated endpoints via `AWS_BEDROCK_SKIP_AUTH` and `AWS_BEDROCK_FORCE_HTTP1`. See [docs/providers.md](docs/providers.md).

### Breaking Changes

- Changed `models.json` provider `models` behavior from full replacement to merge-by-id with built-in models. Built-in models are now kept by default, and custom models upsert by `id`.

### Added

- Added `modelOverrides` in `models.json` to customize individual built-in models per provider without full provider replacement ([#1332](https://github.com/draht-dev/draht/pull/1332) by [@charles-cooper](https://github.com/charles-cooper))
- Added `AWS_BEDROCK_SKIP_AUTH` and `AWS_BEDROCK_FORCE_HTTP1` environment variables for connecting to unauthenticated Bedrock proxies ([#1320](https://github.com/draht-dev/draht/pull/1320) by [@virtuald](https://github.com/virtuald))

### Fixed

- Fixed extra spacing between thinking-only assistant content and subsequent tool execution blocks when assistant messages contain no text
- Fixed queued steering/follow-up/custom messages remaining stuck after threshold auto-compaction by resuming the agent loop when Agent-level queues still contain pending messages ([#1312](https://github.com/draht-dev/draht/pull/1312) by [@ferologics](https://github.com/ferologics))
- Fixed `tool_result` extension handlers to chain result patches across handlers instead of last-handler-wins behavior ([#1280](https://github.com/draht-dev/draht/issues/1280))
- Fixed compromised auth lock files being handled gracefully instead of crashing auth storage initialization ([#1322](https://github.com/draht-dev/draht/issues/1322))
- Fixed Bedrock adaptive thinking handling for Claude Opus 4.6 with interleaved thinking beta responses ([#1323](https://github.com/draht-dev/draht/pull/1323) by [@markusylisiurunen](https://github.com/markusylisiurunen))
- Fixed OpenAI Responses API requests to use `store: false` by default to avoid server-side history logging ([#1308](https://github.com/draht-dev/draht/issues/1308))
- Fixed interactive mode startup by initializing autocomplete after resources are loaded ([#1328](https://github.com/draht-dev/draht/issues/1328))
- Fixed `modelOverrides` merge behavior for nested objects and documented usage details ([#1062](https://github.com/draht-dev/draht/issues/1062))

## [0.52.6] - 2026-02-05

### Breaking Changes

- Removed `/exit` command handling. Use `/quit` to exit ([#1303](https://github.com/draht-dev/draht/issues/1303))

### Fixed

- Fixed `/quit` being shadowed by fuzzy slash command autocomplete matches from skills by adding `/quit` to built-in command autocomplete ([#1303](https://github.com/draht-dev/draht/issues/1303))
- Fixed local package source parsing and settings normalization regression that misclassified relative paths as git URLs and prevented globally installed local packages from loading after restart ([#1304](https://github.com/draht-dev/draht/issues/1304))

## [0.52.5] - 2026-02-05

### Fixed

- Fixed thinking level capability detection so Anthropic Opus 4.6 models expose `xhigh` in selectors and cycling

## [0.52.4] - 2026-02-05

### Fixed

- Fixed extensions setting not respecting `package.json` `pi.extensions` manifest when directory is specified directly ([#1302](https://github.com/draht-dev/draht/pull/1302) by [@hjanuschka](https://github.com/hjanuschka))

## [0.52.3] - 2026-02-05

### Fixed

- Fixed git package parsing fallback for unknown hosts so enterprise git sources like `git:github.tools.sap/org/repo` are treated as git packages instead of local paths
- Fixed git package `@ref` parsing for shorthand, HTTPS, and SSH source formats, including branch refs with slashes
- Fixed Bedrock default model ID from `us.anthropic.claude-opus-4-6-v1:0` to `us.anthropic.claude-opus-4-6-v1`
- Fixed Bedrock Opus 4.6 model metadata (IDs, cache pricing) and added missing EU profile
- Fixed Claude Opus 4.6 context window metadata to 200000 for Anthropic and OpenCode providers

## [0.52.2] - 2026-02-05

### Changed

- Updated default model for `anthropic` provider to `claude-opus-4-6`
- Updated default model for `openai-codex` provider to `gpt-5.3-codex`
- Updated default model for `amazon-bedrock` provider to `us.anthropic.claude-opus-4-6-v1:0`
- Updated default model for `vercel-ai-gateway` provider to `anthropic/claude-opus-4-6`
- Updated default model for `opencode` provider to `claude-opus-4-6`

## [0.52.0] - 2026-02-05

### New Features

- Claude Opus 4.6 model support.
- GPT-5.3 Codex model support (OpenAI Codex provider only).
- SSH URL support for git packages. See [docs/packages.md](docs/packages.md).
- `auth.json` API keys now support shell command resolution (`!command`) and environment variable lookup. See [docs/providers.md](docs/providers.md).
- Model selectors now display the selected model name.

### Added

- API keys in `auth.json` now support shell command resolution (`!command`) and environment variable lookup, matching the behavior in `models.json`
- Added `minimal-mode.ts` example extension demonstrating how to override built-in tool rendering for a minimal display mode
- Added Claude Opus 4.6 model to the model catalog
- Added GPT-5.3 Codex model to the model catalog (OpenAI Codex provider only)
- Added SSH URL support for git packages ([#1287](https://github.com/draht-dev/draht/pull/1287) by [@markusn](https://github.com/markusn))
- Model selectors now display the selected model name ([#1275](https://github.com/draht-dev/draht/pull/1275) by [@haoqixu](https://github.com/haoqixu))

### Fixed

- Fixed HTML export losing indentation in ANSI-rendered tool output (e.g. JSON code blocks in custom tool results) ([#1269](https://github.com/draht-dev/draht/pull/1269) by [@aliou](https://github.com/aliou))
- Fixed images being silently dropped when `prompt()` is called with both `images` and `streamingBehavior` during streaming. `steer()`, `followUp()`, and the corresponding RPC commands now accept optional images. ([#1271](https://github.com/draht-dev/draht/pull/1271) by [@aliou](https://github.com/aliou))
- CLI `--help`, `--version`, `--list-models`, and `--export` now exit even if extensions keep the event loop alive ([#1285](https://github.com/draht-dev/draht/pull/1285) by [@ferologics](https://github.com/ferologics))
- Fixed crash when models send malformed tool arguments (objects instead of strings) ([#1259](https://github.com/draht-dev/draht/issues/1259))
- Fixed custom message expand state not being respected ([#1258](https://github.com/draht-dev/draht/pull/1258) by [@Gurpartap](https://github.com/Gurpartap))
- Fixed skill loader to respect .gitignore, .ignore, and .fdignore when scanning directories

## [0.51.6] - 2026-02-04

### New Features

- Configurable resume keybinding action for opening the session resume selector. See [docs/keybindings.md](docs/keybindings.md). ([#1249](https://github.com/draht-dev/draht/pull/1249) by [@juanibiapina](https://github.com/juanibiapina))

### Added

- Added `resume` as a configurable keybinding action, allowing users to bind a key to open the session resume selector (like `newSession`, `tree`, and `fork`) ([#1249](https://github.com/draht-dev/draht/pull/1249) by [@juanibiapina](https://github.com/juanibiapina))

### Changed

- Slash command menu now triggers on the first line even when other lines have content, allowing commands to be prepended to existing text ([#1227](https://github.com/draht-dev/draht/pull/1227) by [@aliou](https://github.com/aliou))

### Fixed

- Ignored unknown skill frontmatter fields when loading skills
- Fixed `/reload` not picking up changes in global settings.json ([#1241](https://github.com/draht-dev/draht/issues/1241))
- Fixed forked sessions to persist the user message after forking
- Fixed forked sessions to write to new session files instead of the parent ([#1242](https://github.com/draht-dev/draht/issues/1242))
- Fixed local package removal to normalize paths before comparison ([#1243](https://github.com/draht-dev/draht/issues/1243))
- Fixed OpenAI Codex Responses provider to respect configured baseUrl ([#1244](https://github.com/draht-dev/draht/issues/1244))
- Fixed `/settings` crashing in narrow terminals by handling small widths in the settings list ([#1246](https://github.com/draht-dev/draht/pull/1246) by [@haoqixu](https://github.com/haoqixu))
- Fixed Unix bash detection to fall back to PATH lookup when `/bin/bash` is unavailable, including Termux setups ([#1230](https://github.com/draht-dev/draht/pull/1230) by [@VaclavSynacek](https://github.com/VaclavSynacek))

## [0.51.5] - 2026-02-04

### Changed

- Changed Bedrock model generation to drop legacy workarounds now handled upstream ([#1239](https://github.com/draht-dev/draht/pull/1239) by [@unexge](https://github.com/unexge))

### Fixed

- Fixed Windows package installs regression by using shell execution instead of `.cmd` resolution ([#1220](https://github.com/draht-dev/draht/issues/1220))

## [0.51.4] - 2026-02-03

### New Features

- Share URLs now default to pi.dev, graciously donated by exe.dev.

### Changed

- Share URLs now use pi.dev by default while shittycodingagent.ai and buildwithpi.ai continue to work.

### Fixed

- Fixed input scrolling to avoid splitting emoji sequences ([#1228](https://github.com/draht-dev/draht/pull/1228) by [@haoqixu](https://github.com/haoqixu))

## [0.51.3] - 2026-02-03

### New Features

- Command discovery for extensions via `ExtensionAPI.getCommands()`, with `commands.ts` example for invocation patterns. See [docs/extensions.md#pigetcommands](docs/extensions.md#pigetcommands) and [examples/extensions/commands.ts](examples/extensions/commands.ts).
- Local path support for `pi install` and `pi remove`, with relative path resolution against the settings file. See [docs/packages.md#local-paths](docs/packages.md#local-paths).

### Breaking Changes

- RPC `get_commands` response and `SlashCommandSource` type: renamed `"template"` to `"prompt"` for consistency with the rest of the codebase

### Added

- Added `ExtensionAPI.getCommands()` to let extensions list available slash commands (extensions, prompt templates, skills) for invocation via `prompt` ([#1210](https://github.com/draht-dev/draht/pull/1210) by [@w-winter](https://github.com/w-winter))
- Added `commands.ts` example extension and exported `SlashCommandInfo` types for command discovery integrations ([#1210](https://github.com/draht-dev/draht/pull/1210) by [@w-winter](https://github.com/w-winter))
- Added local path support for `pi install` and `pi remove` with relative paths stored against the target settings file ([#1216](https://github.com/draht-dev/draht/issues/1216))

### Fixed

- Fixed default thinking level persistence so settings-derived defaults are saved and restored correctly
- Fixed Windows package installs by resolving `npm.cmd` when `npm` is not directly executable ([#1220](https://github.com/draht-dev/draht/issues/1220))
- Fixed xhigh thinking level support check to accept gpt-5.2 model IDs ([#1209](https://github.com/draht-dev/draht/issues/1209))

## [0.51.2] - 2026-02-03

### New Features

- Extension tool output expansion controls via ExtensionUIContext getToolsExpanded and setToolsExpanded. See [docs/extensions.md](docs/extensions.md) and [docs/rpc.md](docs/rpc.md).

### Added

- Added ExtensionUIContext getToolsExpanded and setToolsExpanded for controlling tool output expansion ([#1199](https://github.com/draht-dev/draht/pull/1199) by [@academo](https://github.com/academo))
- Added install method detection to show package manager specific update instructions ([#1203](https://github.com/draht-dev/draht/pull/1203) by [@Itsnotaka](https://github.com/Itsnotaka))

### Fixed

- Fixed Kitty key release events leaking to parent shell over slow SSH connections by draining stdin for up to 1s on exit ([#1204](https://github.com/draht-dev/draht/issues/1204))
- Fixed legacy newline handling in the editor to preserve previous newline behavior
- Fixed @ autocomplete to include hidden paths
- Fixed submit fallback to honor configured keybindings
- Fixed extension commands conflicting with built-in commands by skipping them ([#1196](https://github.com/draht-dev/draht/pull/1196) by [@haoqixu](https://github.com/haoqixu))
- Fixed @-prefixed tool paths failing to resolve by stripping the prefix ([#1206](https://github.com/draht-dev/draht/issues/1206))
- Fixed install method detection to avoid stale cached results

## [0.51.1] - 2026-02-02

### New Features

- **Extension API switchSession**: Extensions can now programmatically switch sessions via `ctx.switchSession(sessionPath)`. See [docs/extensions.md](docs/extensions.md). ([#1187](https://github.com/draht-dev/draht/issues/1187))
- **Clear on shrink setting**: New `terminal.clearOnShrink` setting keeps the editor and footer pinned to the bottom of the terminal when content shrinks. May cause some flicker due to redraws. Disabled by default. Enable via `/settings` or `PI_CLEAR_ON_SHRINK=1` env var.

### Fixed

- Fixed scoped models not finding valid credentials after logout ([#1194](https://github.com/draht-dev/draht/pull/1194) by [@terrorobe](https://github.com/terrorobe))
- Fixed Ctrl+D exit closing the parent SSH session due to stdin buffer race condition ([#1185](https://github.com/draht-dev/draht/issues/1185))
- Fixed emoji cursor positioning in editor input ([#1183](https://github.com/draht-dev/draht/pull/1183) by [@haoqixu](https://github.com/haoqixu))

## [0.51.0] - 2026-02-01

### Breaking Changes

- **Extension tool signature change**: `ToolDefinition.execute` now uses `(toolCallId, params, signal, onUpdate, ctx)` parameter order to match `AgentTool.execute`. Previously it was `(toolCallId, params, onUpdate, ctx, signal)`. This makes wrapping built-in tools trivial since the first four parameters now align. Update your extensions by swapping the `signal` and `onUpdate` parameters:
  ```ts
  // Before
  async execute(toolCallId, params, onUpdate, ctx, signal) { ... }

  // After
  async execute(toolCallId, params, signal, onUpdate, ctx) { ... }
  ```

### New Features

- **Android/Termux support**: Pi now runs on Android via Termux. Install with:
  ```bash
  pkg install nodejs termux-api git
  npm install -g @draht/coding-agent
  mkdir -p ~/.pi/agent
  echo "You are running on Android in Termux." > ~/.pi/agent/AGENTS.md
  ```
  Clipboard operations fall back gracefully when `termux-api` is unavailable. ([#1164](https://github.com/draht-dev/draht/issues/1164))
- **Bash spawn hook**: Extensions can now intercept and modify bash commands before execution via `pi.setBashSpawnHook()`. Adjust the command string, working directory, or environment variables. See [docs/extensions.md](docs/extensions.md). ([#1160](https://github.com/draht-dev/draht/pull/1160) by [@mitsuhiko](https://github.com/mitsuhiko))
- **Linux ARM64 musl support**: Pi now runs on Alpine Linux ARM64 (linux-arm64-musl) via updated clipboard dependency.
- **Nix/Guix support**: `PI_PACKAGE_DIR` environment variable overrides the package path for content-addressed package managers where store paths tokenize poorly. See [README.md#environment-variables](README.md#environment-variables). ([#1153](https://github.com/draht-dev/draht/pull/1153) by [@odysseus0](https://github.com/odysseus0))
- **Named session filter**: `/resume` picker now supports filtering to show only named sessions via Ctrl+N. Configurable via `toggleSessionNamedFilter` keybinding. See [docs/keybindings.md](docs/keybindings.md). ([#1128](https://github.com/draht-dev/draht/pull/1128) by [@w-winter](https://github.com/w-winter))
- **Typed tool call events**: Extension developers can narrow `ToolCallEvent` types using `isToolCallEventType()` for better TypeScript support. See [docs/extensions.md#tool-call-events](docs/extensions.md#tool-call-events). ([#1147](https://github.com/draht-dev/draht/pull/1147) by [@giuseppeg](https://github.com/giuseppeg))
- **Extension UI Protocol**: Full RPC documentation and examples for extension dialogs and notifications, enabling headless clients to support interactive extensions. See [docs/rpc.md#extension-ui-protocol](docs/rpc.md#extension-ui-protocol). ([#1144](https://github.com/draht-dev/draht/pull/1144) by [@aliou](https://github.com/aliou))

### Added

- Added Linux ARM64 musl (Alpine Linux) support via clipboard dependency update
- Added Android/Termux support with graceful clipboard fallback ([#1164](https://github.com/draht-dev/draht/issues/1164))
- Added bash tool spawn hook support for adjusting command, cwd, and env before execution ([#1160](https://github.com/draht-dev/draht/pull/1160) by [@mitsuhiko](https://github.com/mitsuhiko))
- Added typed `ToolCallEvent.input` per tool with `isToolCallEventType()` type guard for narrowing built-in tool events ([#1147](https://github.com/draht-dev/draht/pull/1147) by [@giuseppeg](https://github.com/giuseppeg))
- Exported `discoverAndLoadExtensions` from package to enable extension testing without a local repo clone ([#1148](https://github.com/draht-dev/draht/issues/1148))
- Added Extension UI Protocol documentation to RPC docs covering all request/response types for extension dialogs and notifications ([#1144](https://github.com/draht-dev/draht/pull/1144) by [@aliou](https://github.com/aliou))
- Added `rpc-demo.ts` example extension exercising all RPC-supported extension UI methods ([#1144](https://github.com/draht-dev/draht/pull/1144) by [@aliou](https://github.com/aliou))
- Added `rpc-extension-ui.ts` TUI example client demonstrating the extension UI protocol with interactive dialogs ([#1144](https://github.com/draht-dev/draht/pull/1144) by [@aliou](https://github.com/aliou))
- Added `PI_PACKAGE_DIR` environment variable to override package path for content-addressed package managers (Nix, Guix) where store paths tokenize poorly ([#1153](https://github.com/draht-dev/draht/pull/1153) by [@odysseus0](https://github.com/odysseus0))
- `/resume` session picker now supports named-only filter toggle (default Ctrl+N, configurable via `toggleSessionNamedFilter`) to show only named sessions ([#1128](https://github.com/draht-dev/draht/pull/1128) by [@w-winter](https://github.com/w-winter))

### Fixed

- Fixed `pi update` not updating npm/git packages when called without arguments ([#1151](https://github.com/draht-dev/draht/issues/1151))
- Fixed `models.json` validation requiring fields documented as optional. Model definitions now only require `id`; all other fields (`name`, `reasoning`, `input`, `cost`, `contextWindow`, `maxTokens`) have sensible defaults. ([#1146](https://github.com/draht-dev/draht/issues/1146))
- Fixed models resolving relative paths in skill files from cwd instead of skill directory by adding explicit guidance to skills preamble ([#1136](https://github.com/draht-dev/draht/issues/1136))
- Fixed tree selector losing focus state when navigating entries ([#1142](https://github.com/draht-dev/draht/pull/1142) by [@Perlence](https://github.com/Perlence))
- Fixed `cacheRetention` option not being passed through in `buildBaseOptions` ([#1154](https://github.com/draht-dev/draht/issues/1154))
- Fixed OAuth login/refresh not using HTTP proxy settings (`HTTP_PROXY`, `HTTPS_PROXY` env vars) ([#1132](https://github.com/draht-dev/draht/issues/1132))
- Fixed `pi update <source>` installing packages locally when the source is only registered globally ([#1163](https://github.com/draht-dev/draht/pull/1163) by [@aliou](https://github.com/aliou))
- Fixed tree navigation with summarization overwriting editor content typed during the summarization wait ([#1169](https://github.com/draht-dev/draht/pull/1169) by [@aliou](https://github.com/aliou))

## [0.50.9] - 2026-02-01

### Added

- Added `titlebar-spinner.ts` example extension that shows a braille spinner animation in the terminal title while the agent is working.
- Added `PI_AI_ANTIGRAVITY_VERSION` environment variable documentation to help text ([#1129](https://github.com/draht-dev/draht/issues/1129))
- Added `cacheRetention` stream option with provider-specific mappings for prompt cache controls, defaulting to short retention ([#1134](https://github.com/draht-dev/draht/issues/1134))

## [0.50.8] - 2026-02-01

### Added

- Added `newSession`, `tree`, and `fork` keybinding actions for `/new`, `/tree`, and `/fork` commands. All unbound by default. ([#1114](https://github.com/draht-dev/draht/pull/1114) by [@juanibiapina](https://github.com/juanibiapina))
- Added `retry.maxDelayMs` setting to cap maximum server-requested retry delay. When a provider requests a longer delay (e.g., Google's "quota will reset after 5h"), the request fails immediately with an informative error instead of waiting silently. Default: 60000ms (60 seconds). ([#1123](https://github.com/draht-dev/draht/issues/1123))
- `/resume` session picker: new "Threaded" sort mode (now default) displays sessions in a tree structure based on fork relationships. Compact one-line format with message count and age on the right. ([#1124](https://github.com/draht-dev/draht/pull/1124) by [@pasky](https://github.com/pasky))
- Added Qwen CLI OAuth provider extension example. ([#940](https://github.com/draht-dev/draht/pull/940) by [@4h9fbZ](https://github.com/4h9fbZ))
- Added OAuth `modifyModels` hook support for extension-registered providers at registration time. ([#940](https://github.com/draht-dev/draht/pull/940) by [@4h9fbZ](https://github.com/4h9fbZ))
- Added Qwen thinking format support for OpenAI-compatible completions via `enable_thinking`. ([#940](https://github.com/draht-dev/draht/pull/940) by [@4h9fbZ](https://github.com/4h9fbZ))
- Added sticky column tracking for vertical cursor navigation so the editor restores the preferred column when moving across short lines. ([#1120](https://github.com/draht-dev/draht/pull/1120) by [@Perlence](https://github.com/Perlence))
- Added `resources_discover` extension hook to supply additional skills, prompts, and themes on startup and reload.

### Fixed

- Fixed `switchSession()` appending spurious `thinking_level_change` entry to session log on resume. `setThinkingLevel()` is now idempotent. ([#1118](https://github.com/draht-dev/draht/issues/1118))
- Fixed clipboard image paste on WSL2/WSLg writing invalid PNG files when clipboard provides `image/bmp` format. BMP images are now converted to PNG before saving. ([#1112](https://github.com/draht-dev/draht/pull/1112) by [@lightningRalf](https://github.com/lightningRalf))
- Fixed Kitty keyboard protocol base layout fallback so non-QWERTY layouts do not trigger wrong shortcuts ([#1096](https://github.com/draht-dev/draht/pull/1096) by [@rytswd](https://github.com/rytswd))

## [0.50.7] - 2026-01-31

### Fixed

- Multi-file extensions in packages now work correctly. Package resolution now uses the same discovery logic as local extensions: only `index.ts` (or manifest-declared entries) are loaded from subdirectories, not helper modules. ([#1102](https://github.com/draht-dev/draht/issues/1102))

## [0.50.6] - 2026-01-30

### Added

- Added `ctx.getSystemPrompt()` to extension context for accessing the current effective system prompt ([#1098](https://github.com/draht-dev/draht/pull/1098) by [@kaofelix](https://github.com/kaofelix))

### Fixed

- Fixed empty rows appearing below footer when content shrinks (e.g., closing `/tree`, clearing multi-line editor) ([#1095](https://github.com/draht-dev/draht/pull/1095) by [@marckrenn](https://github.com/marckrenn))
- Fixed terminal cursor remaining hidden after exiting TUI via `stop()` when a render was pending ([#1099](https://github.com/draht-dev/draht/pull/1099) by [@haoqixu](https://github.com/haoqixu))

## [0.50.4] - 2026-01-30

### New Features

- **OSC 52 clipboard support for SSH/mosh** - The `/copy` command now works over remote connections using the OSC 52 terminal escape sequence. No more clipboard frustration when using pi over SSH. ([#1069](https://github.com/draht-dev/draht/issues/1069) by [@gturkoglu](https://github.com/gturkoglu))
- **Vercel AI Gateway routing** - Route requests through Vercel's AI Gateway with provider failover and load balancing. Configure via `vercelGatewayRouting` in models.json. ([#1051](https://github.com/draht-dev/draht/pull/1051) by [@ben-vargas](https://github.com/ben-vargas))
- **Character jump navigation** - Bash/Readline-style character search: Ctrl+] jumps forward to the next occurrence of a character, Ctrl+Alt+] jumps backward. ([#1074](https://github.com/draht-dev/draht/pull/1074) by [@Perlence](https://github.com/Perlence))
- **Emacs-style Ctrl+B/Ctrl+F navigation** - Alternative keybindings for word navigation (cursor word left/right) in the editor. ([#1053](https://github.com/draht-dev/draht/pull/1053) by [@ninlds](https://github.com/ninlds))
- **Line boundary navigation** - Editor jumps to line start when pressing Up at first visual line, and line end when pressing Down at last visual line. ([#1050](https://github.com/draht-dev/draht/pull/1050) by [@4h9fbZ](https://github.com/4h9fbZ))
- **Performance improvements** - Optimized image line detection and box rendering cache in the TUI for better rendering performance. ([#1084](https://github.com/draht-dev/draht/pull/1084) by [@can1357](https://github.com/can1357))
- **`set_session_name` RPC command** - Headless clients can now set the session display name programmatically. ([#1075](https://github.com/draht-dev/draht/pull/1075) by [@dnouri](https://github.com/dnouri))
- **Disable double-escape behavior** - New `"none"` option for `doubleEscapeAction` setting completely disables the double-escape shortcut. ([#973](https://github.com/draht-dev/draht/issues/973) by [@juanibiapina](https://github.com/juanibiapina))

### Added

- Added "none" option to `doubleEscapeAction` setting to disable double-escape behavior entirely ([#973](https://github.com/draht-dev/draht/issues/973) by [@juanibiapina](https://github.com/juanibiapina))
- Added OSC 52 clipboard support for SSH/mosh sessions. `/copy` now works over remote connections. ([#1069](https://github.com/draht-dev/draht/issues/1069) by [@gturkoglu](https://github.com/gturkoglu))
- Added Vercel AI Gateway routing support via `vercelGatewayRouting` in models.json ([#1051](https://github.com/draht-dev/draht/pull/1051) by [@ben-vargas](https://github.com/ben-vargas))
- Added Ctrl+B and Ctrl+F keybindings for cursor word left/right navigation in the editor ([#1053](https://github.com/draht-dev/draht/pull/1053) by [@ninlds](https://github.com/ninlds))
- Added character jump navigation: Ctrl+] jumps forward to next character, Ctrl+Alt+] jumps backward ([#1074](https://github.com/draht-dev/draht/pull/1074) by [@Perlence](https://github.com/Perlence))
- Editor now jumps to line start when pressing Up at first visual line, and line end when pressing Down at last visual line ([#1050](https://github.com/draht-dev/draht/pull/1050) by [@4h9fbZ](https://github.com/4h9fbZ))
- Optimized image line detection and box rendering cache for better TUI performance ([#1084](https://github.com/draht-dev/draht/pull/1084) by [@can1357](https://github.com/can1357))
- Added `set_session_name` RPC command for headless clients to set session display name ([#1075](https://github.com/draht-dev/draht/pull/1075) by [@dnouri](https://github.com/dnouri))

### Fixed

- Read tool now handles macOS filenames with curly quotes (U+2019) and NFD Unicode normalization ([#1078](https://github.com/draht-dev/draht/issues/1078))
- Respect .gitignore, .ignore, and .fdignore files when scanning package resources for skills, prompts, themes, and extensions ([#1072](https://github.com/draht-dev/draht/issues/1072))
- Fixed tool call argument defaults when providers omit inputs ([#1065](https://github.com/draht-dev/draht/issues/1065))
- Invalid JSON in settings.json no longer causes the file to be overwritten with empty settings ([#1054](https://github.com/draht-dev/draht/issues/1054))
- Config selector now shows folder name for extensions with duplicate display names ([#1064](https://github.com/draht-dev/draht/pull/1064) by [@Graffioh](https://github.com/Graffioh))

## [0.50.3] - 2026-01-29

### New Features

- **Kimi For Coding provider**: Access Moonshot AI's Anthropic-compatible coding API. Set `KIMI_API_KEY` environment variable. See [README.md#kimi-for-coding](README.md#kimi-for-coding).

### Added

- Added Kimi For Coding provider support (Moonshot AI's Anthropic-compatible coding API). Set `KIMI_API_KEY` environment variable. See [README.md#kimi-for-coding](README.md#kimi-for-coding).

### Fixed

- Resources now appear before messages when resuming a session, preventing loaded context from appearing at the bottom of the chat.

## [0.50.2] - 2026-01-29

### New Features

- **Hugging Face provider**: Access Hugging Face models via OpenAI-compatible Inference Router. Set `HF_TOKEN` environment variable. See [README.md#hugging-face](README.md#hugging-face).
- **Extended prompt caching**: `PI_CACHE_RETENTION=long` enables 1-hour caching for Anthropic (vs 5min default) and 24-hour for OpenAI (vs in-memory default). Only applies to direct API calls. See [README.md#prompt-caching](README.md#prompt-caching).
- **Configurable autocomplete height**: `autocompleteMaxVisible` setting (3-20 items, default 5) controls dropdown size. Adjust via `/settings` or `settings.json`.
- **Shell-style keybindings**: `alt+b`/`alt+f` for word navigation, `ctrl+d` for delete character forward. See [docs/keybindings.md](docs/keybindings.md).
- **RPC `get_commands`**: Headless clients can now list available commands programmatically. See [docs/rpc.md](docs/rpc.md).

### Added

- Added Hugging Face provider support via OpenAI-compatible Inference Router ([#994](https://github.com/draht-dev/draht/issues/994))
- Added `PI_CACHE_RETENTION` environment variable to control cache TTL for Anthropic (5m vs 1h) and OpenAI (in-memory vs 24h). Set to `long` for extended retention. ([#967](https://github.com/draht-dev/draht/issues/967))
- Added `autocompleteMaxVisible` setting for configurable autocomplete dropdown height (3-20 items, default 5) ([#972](https://github.com/draht-dev/draht/pull/972) by [@masonc15](https://github.com/masonc15))
- Added `/files` command to list all file operations (read, write, edit) in the current session
- Added shell-style keybindings: `alt+b`/`alt+f` for word navigation, `ctrl+d` for delete character forward (when editor has text) ([#1043](https://github.com/draht-dev/draht/issues/1043) by [@jasonish](https://github.com/jasonish))
- Added `get_commands` RPC method for headless clients to list available commands ([#995](https://github.com/draht-dev/draht/pull/995) by [@dnouri](https://github.com/dnouri))

### Changed

- Improved `extractCursorPosition` performance in TUI: scans lines in reverse order, early-outs when cursor is above viewport ([#1004](https://github.com/draht-dev/draht/pull/1004) by [@can1357](https://github.com/can1357))
- Autocomplete improvements: better handling of partial matches and edge cases ([#1024](https://github.com/draht-dev/draht/pull/1024) by [@Perlence](https://github.com/Perlence))

### Fixed

- External edits to `settings.json` are now preserved when pi reloads or saves unrelated settings. Previously, editing settings.json directly (e.g., removing a package from `packages` array) would be silently reverted on next pi startup when automatic setters like `setLastChangelogVersion()` triggered a save.
- Fixed custom header not displaying correctly with `quietStartup` enabled ([#1039](https://github.com/draht-dev/draht/pull/1039) by [@tudoroancea](https://github.com/tudoroancea))
- Empty array in package filter now disables all resources instead of falling back to manifest defaults ([#1044](https://github.com/draht-dev/draht/issues/1044))
- Auto-retry counter now resets after each successful LLM response instead of accumulating across tool-use turns ([#1019](https://github.com/draht-dev/draht/issues/1019))
- Fixed incorrect `.md` file names in warning messages ([#1041](https://github.com/draht-dev/draht/issues/1041) by [@llimllib](https://github.com/llimllib))
- Fixed provider name hidden in footer when terminal is narrow ([#981](https://github.com/draht-dev/draht/pull/981) by [@Perlence](https://github.com/Perlence))
- Fixed backslash input buffering causing delayed character display in editor ([#1037](https://github.com/draht-dev/draht/pull/1037) by [@Perlence](https://github.com/Perlence))
- Fixed markdown table rendering with proper row dividers and minimum column width ([#997](https://github.com/draht-dev/draht/pull/997) by [@tmustier](https://github.com/tmustier))
- Fixed OpenAI completions `toolChoice` handling ([#998](https://github.com/draht-dev/draht/pull/998) by [@williamtwomey](https://github.com/williamtwomey))
- Fixed cross-provider handoff failing when switching from OpenAI Responses API providers due to pipe-separated tool call IDs ([#1022](https://github.com/draht-dev/draht/issues/1022))
- Fixed 429 rate limit errors incorrectly triggering auto-compaction instead of retry with backoff ([#1038](https://github.com/draht-dev/draht/issues/1038))
- Fixed Anthropic provider to handle `sensitive` stop_reason returned by API ([#978](https://github.com/draht-dev/draht/issues/978))
- Fixed DeepSeek API compatibility by detecting `deepseek.com` URLs and disabling unsupported `developer` role ([#1048](https://github.com/draht-dev/draht/issues/1048))
- Fixed Anthropic provider to preserve input token counts when proxies omit them in `message_delta` events ([#1045](https://github.com/draht-dev/draht/issues/1045))
- Fixed `autocompleteMaxVisible` setting not persisting to `settings.json`

## [0.50.1] - 2026-01-26

### Fixed

- Git extension updates now handle force-pushed remotes gracefully instead of failing ([#961](https://github.com/draht-dev/draht/pull/961) by [@aliou](https://github.com/aliou))
- Extension `ctx.newSession({ setup })` now properly syncs agent state and renders messages after setup callback runs ([#968](https://github.com/draht-dev/draht/issues/968))
- Fixed extension UI bindings not initializing when starting with no extensions, which broke UI methods after `/reload`
- Fixed `/hotkeys` output to title-case extension hotkeys ([#969](https://github.com/draht-dev/draht/pull/969) by [@Perlence](https://github.com/Perlence))
- Fixed model catalog generation to exclude deprecated OpenCode Zen models ([#970](https://github.com/draht-dev/draht/pull/970) by [@DanielTatarkin](https://github.com/DanielTatarkin))
- Fixed git extension removal to prune empty directories

## [0.50.0] - 2026-01-26

### New Features

- Pi packages for bundling and installing extensions, skills, prompts, and themes. See [docs/packages.md](docs/packages.md).
- Hot reload (`/reload`) of resources including AGENTS.md, SYSTEM.md, APPEND_SYSTEM.md, prompt templates, skills, themes, and extensions. See [README.md#commands](README.md#commands) and [README.md#context-files](README.md#context-files).
- Custom providers via `pi.registerProvider()` for proxies, custom endpoints, OAuth or SSO flows, and non-standard streaming APIs. See [docs/custom-provider.md](docs/custom-provider.md).
- Azure OpenAI Responses provider support with deployment-aware model mapping. See [docs/providers.md#azure-openai](docs/providers.md#azure-openai).
- OpenRouter routing support for custom models via `openRouterRouting`. See [docs/providers.md#api-keys](docs/providers.md#api-keys) and [docs/models.md](docs/models.md).
- Skill invocation messages are now collapsible and skills can opt out of model invocation via `disable-model-invocation`. See [docs/skills.md#frontmatter](docs/skills.md#frontmatter).
- Session selector renaming and configurable keybindings. See [README.md#commands](README.md#commands) and [docs/keybindings.md](docs/keybindings.md).
- `models.json` headers can resolve environment variables and shell commands. See [docs/models.md#value-resolution](docs/models.md#value-resolution).
- `--verbose` CLI flag to override quiet startup. See [README.md#cli-reference](README.md#cli-reference).

Read the fully revamped docs in `README.md`, or have your clanker read them for you.

### SDK Migration Guide

There are multiple SDK breaking changes since v0.49.3. For the quickest migration, point your agent at `packages/coding-agent/docs/sdk.md`, the SDK examples in `packages/coding-agent/examples/sdk`, and the SDK source in `packages/coding-agent/src/core/sdk.ts` and related modules.

### Breaking Changes

- Header values in `models.json` now resolve environment variables (if a header value matches an env var name, the env var value is used). This may change behavior if a literal header value accidentally matches an env var name. ([#909](https://github.com/draht-dev/draht/issues/909))
- External packages (npm/git) are now configured via `packages` array in settings.json instead of `extensions`. Existing npm:/git: entries in `extensions` are auto-migrated. ([#645](https://github.com/draht-dev/draht/issues/645))
- Resource loading now uses `ResourceLoader` only and settings.json uses arrays for extensions, skills, prompts, and themes ([#645](https://github.com/draht-dev/draht/issues/645))
- Removed `discoverAuthStorage` and `discoverModels` from the SDK. `AuthStorage` and `ModelRegistry` now default to `~/.pi/agent` paths unless you pass an `agentDir` ([#645](https://github.com/draht-dev/draht/issues/645))

### Added

- Session renaming in `/resume` picker via `Ctrl+R` without opening the session ([#863](https://github.com/draht-dev/draht/pull/863) by [@svkozak](https://github.com/svkozak))
- Session selector keybindings are now configurable ([#948](https://github.com/draht-dev/draht/pull/948) by [@aos](https://github.com/aos))
- `disable-model-invocation` frontmatter field for skills to prevent agentic invocation while still allowing explicit `/skill:name` commands ([#927](https://github.com/draht-dev/draht/issues/927))
- Exposed `copyToClipboard` utility for extensions ([#926](https://github.com/draht-dev/draht/issues/926) by [@mitsuhiko](https://github.com/mitsuhiko))
- Skill invocation messages are now collapsible in chat output, showing collapsed by default with skill name and expand hint ([#894](https://github.com/draht-dev/draht/issues/894))
- Header values in `models.json` now support environment variables and shell commands, matching `apiKey` resolution ([#909](https://github.com/draht-dev/draht/issues/909))
- Added HTTP proxy environment variable support for API requests ([#942](https://github.com/draht-dev/draht/pull/942) by [@haoqixu](https://github.com/haoqixu))
- Added OpenRouter provider routing support for custom models via `openRouterRouting` compat field ([#859](https://github.com/draht-dev/draht/pull/859) by [@v01dpr1mr0s3](https://github.com/v01dpr1mr0s3))
- Added `azure-openai-responses` provider support for Azure OpenAI Responses API. ([#890](https://github.com/draht-dev/draht/pull/890) by [@markusylisiurunen](https://github.com/markusylisiurunen))
- Added changelog link to update notifications ([#925](https://github.com/draht-dev/draht/pull/925) by [@dannote](https://github.com/dannote))
- Added `--verbose` CLI flag to override quietStartup setting ([#906](https://github.com/draht-dev/draht/pull/906) by [@Perlence](https://github.com/Perlence))
- `markdown.codeBlockIndent` setting to customize code block indentation in rendered output
- Extension package management with `pi install`, `pi remove`, `pi update`, and `pi list` commands ([#645](https://github.com/draht-dev/draht/issues/645))
- Package filtering: selectively load resources from packages using object form in `packages` array ([#645](https://github.com/draht-dev/draht/issues/645))
- Glob pattern support with minimatch in package filters, top-level settings arrays, and pi manifest (e.g., `"!funky.json"`, `"*.ts"`) ([#645](https://github.com/draht-dev/draht/issues/645))
- `/reload` command to reload extensions, skills, prompts, and themes ([#645](https://github.com/draht-dev/draht/issues/645))
- `pi config` command with TUI to enable/disable package and top-level resources via patterns ([#938](https://github.com/draht-dev/draht/issues/938))
- CLI flags for `--skill`, `--prompt-template`, `--theme`, `--no-prompt-templates`, and `--no-themes` ([#645](https://github.com/draht-dev/draht/issues/645))
- Package deduplication: if same package appears in global and project settings, project wins ([#645](https://github.com/draht-dev/draht/issues/645))
- Unified collision reporting with `ResourceDiagnostic` type for all resource types ([#645](https://github.com/draht-dev/draht/issues/645))
- Show provider alongside the model in the footer if multiple providers are available
- Custom provider support via `pi.registerProvider()` with `streamSimple` for custom API implementations
- Added `custom-provider.ts` example extension demonstrating custom Anthropic provider with OAuth

### Changed

- `/resume` picker sort toggle moved to `Ctrl+S` to free `Ctrl+R` for rename ([#863](https://github.com/draht-dev/draht/pull/863) by [@svkozak](https://github.com/svkozak))
- HTML export: clicking a sidebar message now navigates to its newest leaf and scrolls to it, instead of truncating the branch ([#853](https://github.com/draht-dev/draht/pull/853) by [@mitsuhiko](https://github.com/mitsuhiko))
- HTML export: active path is now visually highlighted with dimmed off-path nodes ([#929](https://github.com/draht-dev/draht/pull/929) by [@hewliyang](https://github.com/hewliyang))
- Azure OpenAI Responses provider now uses base URL configuration with deployment-aware model mapping and no longer includes service tier handling
- `/reload` now re-renders the entire scrollback so updated extension components are visible immediately ([#928](https://github.com/draht-dev/draht/pull/928) by [@ferologics](https://github.com/ferologics))
- Skill, prompt template, and theme discovery now use settings and CLI path arrays instead of legacy filters ([#645](https://github.com/draht-dev/draht/issues/645))

### Fixed

- Extension `setWorkingMessage()` calls in `agent_start` handlers now work correctly; previously the message was silently ignored because the loading animation didn't exist yet ([#935](https://github.com/draht-dev/draht/issues/935))
- Fixed package auto-discovery to respect loader rules, config overrides, and force-exclude patterns
- Fixed /reload restoring the correct editor after reload ([#949](https://github.com/draht-dev/draht/pull/949) by [@Perlence](https://github.com/Perlence))
- Fixed distributed themes breaking `/export` ([#946](https://github.com/draht-dev/draht/pull/946) by [@mitsuhiko](https://github.com/mitsuhiko))
- Fixed startup hints to clarify thinking level selection and expanded thinking guidance
- Fixed SDK initial model resolution to use `findInitialModel` and default to Claude Opus 4.5 for Anthropic models
- Fixed no-models warning to include the `/model` instruction
- Fixed authentication error messages to point to the authentication documentation
- Fixed bash output hint lines to truncate to terminal width
- Fixed custom editors to honor the `paddingX` setting ([#936](https://github.com/draht-dev/draht/pull/936) by [@Perlence](https://github.com/Perlence))
- Fixed system prompt tool list to show only built-in tools
- Fixed package manager to check npm package versions before using cached copies
- Fixed package manager to run `npm install` after cloning git repositories with a package.json
- Fixed extension provider registrations to apply before model resolution
- Fixed editor multi-line insertion handling and lastAction tracking ([#945](https://github.com/draht-dev/draht/pull/945) by [@Perlence](https://github.com/Perlence))
- Fixed editor word wrapping to reserve a cursor column ([#934](https://github.com/draht-dev/draht/pull/934) by [@Perlence](https://github.com/Perlence))
- Fixed editor word wrapping to use single-pass backtracking for whitespace handling ([#924](https://github.com/draht-dev/draht/pull/924) by [@Perlence](https://github.com/Perlence))
- Fixed Kitty image ID allocation and cleanup to prevent image ID collisions
- Fixed overlays staying centered after terminal resizes ([#950](https://github.com/draht-dev/draht/pull/950) by [@nicobailon](https://github.com/nicobailon))
- Fixed streaming dispatch to use the model api type instead of hardcoded API defaults
- Fixed Google providers to default tool call arguments to an empty object when omitted
- Fixed OpenAI Responses streaming to handle `arguments.done` events on OpenAI-compatible endpoints ([#917](https://github.com/draht-dev/draht/pull/917) by [@williballenthin](https://github.com/williballenthin))
- Fixed OpenAI Codex Responses tool strictness handling after the shared responses refactor
- Fixed Azure OpenAI Responses streaming to guard deltas before content parts and correct metadata and handoff gating
- Fixed OpenAI completions tool-result image batching after consecutive tool results ([#902](https://github.com/draht-dev/draht/pull/902) by [@terrorobe](https://github.com/terrorobe))
- Off-by-one error in bash output "earlier lines" count caused by counting spacing newline as hidden content ([#921](https://github.com/draht-dev/draht/issues/921))
- User package filters now layer on top of manifest filters instead of replacing them ([#645](https://github.com/draht-dev/draht/issues/645))
- Auto-retry now handles "terminated" errors from Codex API mid-stream failures
- Follow-up queue (Alt+Enter) now sends full paste content instead of `[paste #N ...]` markers ([#912](https://github.com/draht-dev/draht/issues/912))
- Fixed Alt-Up not restoring messages queued during compaction ([#923](https://github.com/draht-dev/draht/pull/923) by [@aliou](https://github.com/aliou))
- Fixed session corruption when loading empty or invalid session files via `--session` flag ([#932](https://github.com/draht-dev/draht/issues/932) by [@armanddp](https://github.com/armanddp))
- Fixed extension shortcuts not firing when extension also uses `setEditorComponent()` ([#947](https://github.com/draht-dev/draht/pull/947) by [@Perlence](https://github.com/Perlence))
- Session "modified" time now uses last message timestamp instead of file mtime, so renaming doesn't reorder the recent list ([#863](https://github.com/draht-dev/draht/pull/863) by [@svkozak](https://github.com/svkozak))

## [0.49.3] - 2026-01-22

### Added

- `markdown.codeBlockIndent` setting to customize code block indentation in rendered output ([#855](https://github.com/draht-dev/draht/pull/855) by [@terrorobe](https://github.com/terrorobe))
- Added `inline-bash.ts` example extension for expanding `!{command}` patterns in prompts ([#881](https://github.com/draht-dev/draht/pull/881) by [@scutifer](https://github.com/scutifer))
- Added `antigravity-image-gen.ts` example extension for AI image generation via Google Antigravity ([#893](https://github.com/draht-dev/draht/pull/893) by [@ben-vargas](https://github.com/ben-vargas))
- Added `PI_SHARE_VIEWER_URL` environment variable for custom share viewer URLs ([#889](https://github.com/draht-dev/draht/pull/889) by [@andresaraujo](https://github.com/andresaraujo))
- Added Alt+Delete as hotkey for delete word forwards ([#878](https://github.com/draht-dev/draht/pull/878) by [@Perlence](https://github.com/Perlence))

### Changed

- Tree selector: changed label filter shortcut from `l` to `Shift+L` so users can search for entries containing "l" ([#861](https://github.com/draht-dev/draht/pull/861) by [@mitsuhiko](https://github.com/mitsuhiko))
- Fuzzy matching now scores consecutive matches higher for better search relevance ([#860](https://github.com/draht-dev/draht/pull/860) by [@mitsuhiko](https://github.com/mitsuhiko))

### Fixed

- Fixed error messages showing hardcoded `~/.pi/agent/` paths instead of respecting `PI_CODING_AGENT_DIR` ([#887](https://github.com/draht-dev/draht/pull/887) by [@aliou](https://github.com/aliou))
- Fixed `write` tool not displaying errors in the UI when execution fails ([#856](https://github.com/draht-dev/draht/issues/856))
- Fixed HTML export using default theme instead of user's active theme ([#870](https://github.com/draht-dev/draht/pull/870) by [@scutifer](https://github.com/scutifer))
- Show session name in the footer and terminal / tab title ([#876](https://github.com/draht-dev/draht/pull/876) by [@scutifer](https://github.com/scutifer))
- Fixed 256color fallback in Terminal.app to prevent color rendering issues ([#869](https://github.com/draht-dev/draht/pull/869) by [@Perlence](https://github.com/Perlence))
- Fixed viewport tracking and cursor positioning for overlays and content shrink scenarios
- Fixed autocomplete to allow searches with `/` characters (e.g., `folder1/folder2`) ([#882](https://github.com/draht-dev/draht/pull/882) by [@richardgill](https://github.com/richardgill))
- Fixed autolinked emails displaying redundant `(mailto:...)` suffix ([#888](https://github.com/draht-dev/draht/pull/888) by [@terrorobe](https://github.com/terrorobe))
- Fixed `@` file autocomplete adding space after directories, breaking continued autocomplete into subdirectories

## [0.49.2] - 2026-01-19

### Added

- Added widget placement option for extension widgets via `widgetPlacement` in `pi.addWidget()` ([#850](https://github.com/draht-dev/draht/pull/850) by [@marckrenn](https://github.com/marckrenn))
- Added AWS credential detection for ECS/Kubernetes environments: `AWS_CONTAINER_CREDENTIALS_RELATIVE_URI`, `AWS_CONTAINER_CREDENTIALS_FULL_URI`, `AWS_WEB_IDENTITY_TOKEN_FILE` ([#848](https://github.com/draht-dev/draht/issues/848))
- Add "quiet startup" setting to `/settings` ([#847](https://github.com/draht-dev/draht/pull/847) by [@unexge](https://github.com/unexge))

### Changed

- HTML export now includes JSONL download button, jump-to-last-message on click, and fixed missing labels ([#853](https://github.com/draht-dev/draht/pull/853) by [@mitsuhiko](https://github.com/mitsuhiko))
- Improved error message for OAuth authentication failures (expired credentials, offline) instead of generic 'No API key found' ([#849](https://github.com/draht-dev/draht/pull/849) by [@zedrdave](https://github.com/zedrdave))

### Fixed
- Fixed `/model` selector scope toggle so you can switch between all and scoped models when scoped models are saved ([#844](https://github.com/draht-dev/draht/issues/844))
- Fixed OpenAI Responses 400 error "reasoning without following item" when replaying aborted turns ([#838](https://github.com/draht-dev/draht/pull/838))
- Fixed pi exiting with code 0 when cancelling resume session selection

### Removed

- Removed `strictResponsesPairing` compat option from models.json schema (no longer needed)

## [0.49.1] - 2026-01-18

### Added

- Added `strictResponsesPairing` compat option for custom OpenAI Responses models on Azure ([#768](https://github.com/draht-dev/draht/pull/768) by [@prateekmedia](https://github.com/prateekmedia))
- Session selector (`/resume`) now supports path display toggle (`Ctrl+P`) and session deletion (`Ctrl+D`) with inline confirmation ([#816](https://github.com/draht-dev/draht/pull/816) by [@w-winter](https://github.com/w-winter))
- Added undo support in interactive mode with Ctrl+- hotkey. ([#831](https://github.com/draht-dev/draht/pull/831) by [@Perlence](https://github.com/Perlence))

### Changed

- Share URLs now use hash fragments (`#`) instead of query strings (`?`) to prevent session IDs from being sent to buildwithpi.ai ([#829](https://github.com/draht-dev/draht/pull/829) by [@terrorobe](https://github.com/terrorobe))
- API keys in `models.json` can now be retrieved via shell command using `!` prefix (e.g., `"apiKey": "!security find-generic-password -ws 'anthropic'"` for macOS Keychain) ([#762](https://github.com/draht-dev/draht/pull/762) by [@cv](https://github.com/cv))

### Fixed

- Fixed IME candidate window appearing in wrong position when filtering menus with Input Method Editor (e.g., Chinese IME). Components with search inputs now properly propagate focus state for cursor positioning. ([#827](https://github.com/draht-dev/draht/issues/827))
- Fixed extension shortcut conflicts to respect user keybindings when built-in actions are remapped. ([#826](https://github.com/draht-dev/draht/pull/826) by [@richardgill](https://github.com/richardgill))
- Fixed photon WASM loading in standalone compiled binaries.
- Fixed tool call ID normalization for cross-provider handoffs (e.g., Codex to Antigravity Claude) ([#821](https://github.com/draht-dev/draht/issues/821))

## [0.49.0] - 2026-01-17

### Added

- `pi.setLabel(entryId, label)` in ExtensionAPI for setting per-entry labels from extensions ([#806](https://github.com/draht-dev/draht/issues/806))
- Export `keyHint`, `appKeyHint`, `editorKey`, `appKey`, `rawKeyHint` for extensions to format keybinding hints consistently ([#802](https://github.com/draht-dev/draht/pull/802) by [@dannote](https://github.com/dannote))
- Exported `VERSION` from the package index and updated the custom-header example. ([#798](https://github.com/draht-dev/draht/pull/798) by [@tallshort](https://github.com/tallshort))
- Added `showHardwareCursor` setting to control cursor visibility while still positioning it for IME support. ([#800](https://github.com/draht-dev/draht/pull/800) by [@ghoulr](https://github.com/ghoulr))
- Added Emacs-style kill ring editing with yank and yank-pop keybindings, plus legacy Alt+letter handling and Alt+D delete word forward support in the interactive editor. ([#810](https://github.com/draht-dev/draht/pull/810) by [@Perlence](https://github.com/Perlence))
- Added `ctx.compact()` and `ctx.getContextUsage()` to extension contexts for programmatic compaction and context usage checks.
- Added documentation for delete word forward and kill ring keybindings in interactive mode. ([#810](https://github.com/draht-dev/draht/pull/810) by [@Perlence](https://github.com/Perlence))

### Changed

- Updated the default system prompt wording to clarify the pi harness and documentation scope.
- Simplified Codex system prompt handling to use the default system prompt directly for Codex instructions.

### Fixed

- Fixed photon module failing to load in ESM context with "require is not defined" error ([#795](https://github.com/draht-dev/draht/pull/795) by [@dannote](https://github.com/dannote))
- Fixed compaction UI not showing when extensions trigger compaction.
- Fixed orphaned tool results after errored assistant messages causing Codex API errors. When an assistant message has `stopReason: "error"`, its tool calls are now excluded from pending tool tracking, preventing synthetic tool results from being generated for calls that will be dropped by provider-specific converters. ([#812](https://github.com/draht-dev/draht/issues/812))
- Fixed Bedrock Claude max_tokens handling to always exceed thinking budget tokens, preventing compaction failures. ([#797](https://github.com/draht-dev/draht/pull/797) by [@pjtf93](https://github.com/pjtf93))
- Fixed Claude Code tool name normalization to match the Claude Code tool list case-insensitively and remove invalid mappings.

### Removed

- Removed `pi-internal://` path resolution from the read tool.

## [0.48.0] - 2026-01-16

### Added

- Added `quietStartup` setting to silence startup output (version header, loaded context info, model scope line). Changelog notifications are still shown. ([#777](https://github.com/draht-dev/draht/pull/777) by [@ribelo](https://github.com/ribelo))
- Added `editorPaddingX` setting for horizontal padding in input editor (0-3, default: 0)
- Added `shellCommandPrefix` setting to prepend commands to every bash execution, enabling alias expansion in non-interactive shells (e.g., `"shellCommandPrefix": "shopt -s expand_aliases"`) ([#790](https://github.com/draht-dev/draht/pull/790) by [@richardgill](https://github.com/richardgill))
- Added bash-style argument slicing for prompt templates ([#770](https://github.com/draht-dev/draht/pull/770) by [@airtonix](https://github.com/airtonix))
- Extension commands can provide argument auto-completions via `getArgumentCompletions` in `pi.registerCommand()` ([#775](https://github.com/draht-dev/draht/pull/775) by [@ribelo](https://github.com/ribelo))
- Bash tool now displays the timeout value in the UI when a timeout is set ([#780](https://github.com/draht-dev/draht/pull/780) by [@dannote](https://github.com/dannote))
- Export `getShellConfig` for extensions to detect user's shell environment ([#766](https://github.com/draht-dev/draht/pull/766) by [@dannote](https://github.com/dannote))
- Added `thinkingText` and `selectedBg` to theme schema ([#763](https://github.com/draht-dev/draht/pull/763) by [@scutifer](https://github.com/scutifer))
- `navigateTree()` now supports `replaceInstructions` option to replace the default summarization prompt entirely, and `label` option to attach a label to the branch summary entry ([#787](https://github.com/draht-dev/draht/pull/787) by [@mitsuhiko](https://github.com/mitsuhiko))

### Fixed

- Fixed crash during auto-compaction when summarization fails (e.g., quota exceeded). Now displays error message instead of crashing ([#792](https://github.com/draht-dev/draht/issues/792))
- Fixed `--session <UUID>` to search globally across projects if not found locally, with option to fork sessions from other projects ([#785](https://github.com/draht-dev/draht/pull/785) by [@ribelo](https://github.com/ribelo))
- Fixed standalone binary WASM loading on Linux ([#784](https://github.com/draht-dev/draht/issues/784))
- Fixed string numbers in tool arguments not being coerced to numbers during validation ([#786](https://github.com/draht-dev/draht/pull/786) by [@dannote](https://github.com/dannote))
- Fixed `--no-extensions` flag not preventing extension discovery ([#776](https://github.com/draht-dev/draht/issues/776))
- Fixed extension messages rendering twice on startup when `pi.sendMessage({ display: true })` is called during `session_start` ([#765](https://github.com/draht-dev/draht/pull/765) by [@dannote](https://github.com/dannote))
- Fixed `PI_CODING_AGENT_DIR` env var not expanding tilde (`~`) to home directory ([#778](https://github.com/draht-dev/draht/pull/778) by [@aliou](https://github.com/aliou))
- Fixed session picker hint text overflow ([#764](https://github.com/draht-dev/draht/issues/764))
- Fixed Kitty keyboard protocol shifted symbol keys (e.g., `@`, `?`) not working in editor ([#779](https://github.com/draht-dev/draht/pull/779) by [@iamd3vil](https://github.com/iamd3vil))
- Fixed Bedrock tool call IDs causing API errors from invalid characters ([#781](https://github.com/draht-dev/draht/pull/781) by [@pjtf93](https://github.com/pjtf93))

### Changed

- Hardware cursor is now disabled by default for better terminal compatibility. Set `PI_HARDWARE_CURSOR=1` to enable (replaces `PI_NO_HARDWARE_CURSOR=1` which disabled it).

## [0.47.0] - 2026-01-16

### Breaking Changes

- Extensions using `Editor` directly must now pass `TUI` as the first constructor argument: `new Editor(tui, theme)`. The `tui` parameter is available in extension factory functions. ([#732](https://github.com/draht-dev/draht/issues/732))

### Added

- **OpenAI Codex official support**: Full compatibility with OpenAI's Codex CLI models (`gpt-5.1`, `gpt-5.2`, `gpt-5.1-codex-mini`, `gpt-5.2-codex`). Features include static system prompt for OpenAI allowlisting, prompt caching via session ID, and reasoning signature retention across turns. Set `OPENAI_API_KEY` and use `--provider openai-codex` or select a Codex model. ([#737](https://github.com/draht-dev/draht/pull/737))
- `pi-internal://` URL scheme in read tool for accessing internal documentation. The model can read files from the coding-agent package (README, docs, examples) to learn about extending pi.
- New `input` event in extension system for intercepting, transforming, or handling user input before the agent processes it. Supports three result types: `continue` (pass through), `transform` (modify text/images), `handled` (respond without LLM). Handlers chain transforms and short-circuit on handled. ([#761](https://github.com/draht-dev/draht/pull/761) by [@nicobailon](https://github.com/nicobailon))
- Extension example: `input-transform.ts` demonstrating input interception patterns (quick mode, instant commands, source routing) ([#761](https://github.com/draht-dev/draht/pull/761) by [@nicobailon](https://github.com/nicobailon))
- Custom tool HTML export: extensions with `renderCall`/`renderResult` now render in `/share` and `/export` output with ANSI-to-HTML color conversion ([#702](https://github.com/draht-dev/draht/pull/702) by [@aliou](https://github.com/aliou))
- Direct filter shortcuts in Tree mode: Ctrl+D (default), Ctrl+T (no-tools), Ctrl+U (user-only), Ctrl+L (labeled-only), Ctrl+A (all) ([#747](https://github.com/draht-dev/draht/pull/747) by [@kaofelix](https://github.com/kaofelix))

### Changed

- Skill commands (`/skill:name`) are now expanded in AgentSession instead of interactive mode. This enables skill commands in RPC and print modes, and allows the `input` event to intercept `/skill:name` before expansion.

### Fixed

- Editor no longer corrupts terminal display when loading large prompts via `setEditorText`. Content now scrolls vertically with indicators showing lines above/below the viewport. ([#732](https://github.com/draht-dev/draht/issues/732))
- Piped stdin now works correctly: `echo foo | pi` is equivalent to `pi -p foo`. When stdin is piped, print mode is automatically enabled since interactive mode requires a TTY ([#708](https://github.com/draht-dev/draht/issues/708))
- Session tree now preserves branch connectors and indentation when filters hide intermediate entries so descendants attach to the nearest visible ancestor and sibling branches align. Fixed in both TUI and HTML export ([#739](https://github.com/draht-dev/draht/pull/739) by [@w-winter](https://github.com/w-winter))
- Added `upstream connect`, `connection refused`, and `reset before headers` patterns to auto-retry error detection ([#733](https://github.com/draht-dev/draht/issues/733))
- Multi-line YAML frontmatter in skills and prompt templates now parses correctly. Centralized frontmatter parsing using the `yaml` library. ([#728](https://github.com/draht-dev/draht/pull/728) by [@richardgill](https://github.com/richardgill))
- `ctx.shutdown()` now waits for pending UI renders to complete before exiting, ensuring notifications and final output are visible ([#756](https://github.com/draht-dev/draht/issues/756))
- OpenAI Codex provider now retries on transient errors (429, 5xx, connection failures) with exponential backoff ([#733](https://github.com/draht-dev/draht/issues/733))

## [0.46.0] - 2026-01-15

### Fixed

- Scoped models (`--models` or `enabledModels`) now remember the last selected model across sessions instead of always starting with the first model in the scope ([#736](https://github.com/draht-dev/draht/pull/736) by [@ogulcancelik](https://github.com/ogulcancelik))
- Show `bun install` instead of `npm install` in update notification when running under Bun ([#714](https://github.com/draht-dev/draht/pull/714) by [@dannote](https://github.com/dannote))
- `/skill` prompts now include the skill path ([#711](https://github.com/draht-dev/draht/pull/711) by [@jblwilliams](https://github.com/jblwilliams))
- Use configurable `expandTools` keybinding instead of hardcoded Ctrl+O ([#717](https://github.com/draht-dev/draht/pull/717) by [@dannote](https://github.com/dannote))
- Compaction turn prefix summaries now merge correctly ([#738](https://github.com/draht-dev/draht/pull/738) by [@vsabavat](https://github.com/vsabavat))
- Avoid unsigned Gemini 3 tool calls ([#741](https://github.com/draht-dev/draht/pull/741) by [@roshanasingh4](https://github.com/roshanasingh4))
- Fixed signature support for non-Anthropic models in Amazon Bedrock provider ([#727](https://github.com/draht-dev/draht/pull/727) by [@unexge](https://github.com/unexge))
- Keyboard shortcuts (Ctrl+C, Ctrl+D, etc.) now work on non-Latin keyboard layouts (Russian, Ukrainian, Bulgarian, etc.) in terminals supporting Kitty keyboard protocol with alternate key reporting ([#718](https://github.com/draht-dev/draht/pull/718) by [@dannote](https://github.com/dannote))

### Added

- Edit tool now uses fuzzy matching as fallback when exact match fails, tolerating trailing whitespace, smart quotes, Unicode dashes, and special spaces ([#713](https://github.com/draht-dev/draht/pull/713) by [@dannote](https://github.com/dannote))
- Support `APPEND_SYSTEM.md` to append instructions to the system prompt ([#716](https://github.com/draht-dev/draht/pull/716) by [@tallshort](https://github.com/tallshort))
- Session picker search: Ctrl+R toggles sorting between fuzzy match (default) and most recent; supports quoted phrase matching and `re:` regex mode ([#731](https://github.com/draht-dev/draht/pull/731) by [@ogulcancelik](https://github.com/ogulcancelik))
- Export `getAgentDir` for extensions ([#749](https://github.com/draht-dev/draht/pull/749) by [@dannote](https://github.com/dannote))
- Show loaded prompt templates on startup ([#743](https://github.com/draht-dev/draht/pull/743) by [@tallshort](https://github.com/tallshort))
- MiniMax China (`minimax-cn`) provider support ([#725](https://github.com/draht-dev/draht/pull/725) by [@tallshort](https://github.com/tallshort))
- `gpt-5.2-codex` models for GitHub Copilot and OpenCode Zen providers ([#734](https://github.com/draht-dev/draht/pull/734) by [@aadishv](https://github.com/aadishv))

### Changed

- Replaced `wasm-vips` with `@silvia-odwyer/photon-node` for image processing ([#710](https://github.com/draht-dev/draht/pull/710) by [@can1357](https://github.com/can1357))
- Extension example: `plan-mode/` shortcut changed from Shift+P to Ctrl+Alt+P to avoid conflict with typing capital P ([#746](https://github.com/draht-dev/draht/pull/746) by [@ferologics](https://github.com/ferologics))
- UI keybinding hints now respect configured keybindings across components ([#724](https://github.com/draht-dev/draht/pull/724) by [@dannote](https://github.com/dannote))
- CLI process title is now set to `pi` for easier process identification ([#742](https://github.com/draht-dev/draht/pull/742) by [@richardgill](https://github.com/richardgill))

## [0.45.7] - 2026-01-13

### Added

- Exported `highlightCode` and `getLanguageFromPath` for extensions ([#703](https://github.com/draht-dev/draht/pull/703) by [@dannote](https://github.com/dannote))

## [0.45.6] - 2026-01-13

### Added

- `ctx.ui.custom()` now accepts `overlayOptions` for overlay positioning and sizing (anchor, margins, offsets, percentages, absolute positioning) ([#667](https://github.com/draht-dev/draht/pull/667) by [@nicobailon](https://github.com/nicobailon))
- `ctx.ui.custom()` now accepts `onHandle` callback to receive the `OverlayHandle` for controlling overlay visibility ([#667](https://github.com/draht-dev/draht/pull/667) by [@nicobailon](https://github.com/nicobailon))
- Extension example: `overlay-qa-tests.ts` with 10 commands for testing overlay positioning, animation, and toggle scenarios ([#667](https://github.com/draht-dev/draht/pull/667) by [@nicobailon](https://github.com/nicobailon))
- Extension example: `doom-overlay/` - DOOM game running as an overlay at 35 FPS (auto-downloads WAD on first run) ([#667](https://github.com/draht-dev/draht/pull/667) by [@nicobailon](https://github.com/nicobailon))

## [0.45.5] - 2026-01-13

### Fixed

- Skip changelog display on fresh install (only show on upgrades)

## [0.45.4] - 2026-01-13

### Changed

- Light theme colors adjusted for WCAG AA compliance (4.5:1 contrast ratio against white backgrounds)
- Replaced `sharp` with `wasm-vips` for image processing (resize, PNG conversion). Eliminates native build requirements that caused installation failures on some systems. ([#696](https://github.com/draht-dev/draht/issues/696))

### Added

- Extension example: `summarize.ts` for summarizing conversations using custom UI and an external model ([#684](https://github.com/draht-dev/draht/pull/684) by [@scutifer](https://github.com/scutifer))
- Extension example: `question.ts` enhanced with custom UI for asking user questions ([#693](https://github.com/draht-dev/draht/pull/693) by [@ferologics](https://github.com/ferologics))
- Extension example: `plan-mode/` enhanced with explicit step tracking and progress widget ([#694](https://github.com/draht-dev/draht/pull/694) by [@ferologics](https://github.com/ferologics))
- Extension example: `questionnaire.ts` for multi-question input with tab bar navigation ([#695](https://github.com/draht-dev/draht/pull/695) by [@ferologics](https://github.com/ferologics))
- Experimental Vercel AI Gateway provider support: set `AI_GATEWAY_API_KEY` and use `--provider vercel-ai-gateway`. Token usage is currently reported incorrectly by Anthropic Messages compatible endpoint. ([#689](https://github.com/draht-dev/draht/pull/689) by [@timolins](https://github.com/timolins))

### Fixed

- Fix API key resolution after model switches by using provider argument ([#691](https://github.com/draht-dev/draht/pull/691) by [@joshp123](https://github.com/joshp123))
- Fixed z.ai thinking/reasoning: thinking toggle now correctly enables/disables thinking for z.ai models ([#688](https://github.com/draht-dev/draht/issues/688))
- Fixed extension loading in compiled Bun binary: extensions with local file imports now work correctly. Updated `@mariozechner/jiti` to v2.6.5 which bundles babel for Bun binary compatibility. ([#681](https://github.com/draht-dev/draht/issues/681))
- Fixed theme loading when installed via mise: use wrapper directory in release tarballs for compatibility with mise's `strip_components=1` extraction. ([#681](https://github.com/draht-dev/draht/issues/681))

## [0.45.2] - 2026-01-13

### Fixed

- Extensions now load correctly in compiled Bun binary using `@mariozechner/jiti` fork with `virtualModules` support. Bundled packages (`@sinclair/typebox`, `@draht/tui`, `@draht/ai`, `@draht/coding-agent`) are accessible to extensions without filesystem node_modules.

## [0.45.1] - 2026-01-13

### Changed

- `/share` now outputs `buildwithpi.ai` session preview URLs instead of `shittycodingagent.ai`

## [0.45.0] - 2026-01-13

### Added

- MiniMax provider support: set `MINIMAX_API_KEY` and use `minimax/MiniMax-M2.1` ([#656](https://github.com/draht-dev/draht/pull/656) by [@dannote](https://github.com/dannote))
- `/scoped-models`: Alt+Up/Down to reorder enabled models. Order is preserved when saving with Ctrl+S and determines Ctrl+P cycling order. ([#676](https://github.com/draht-dev/draht/pull/676) by [@thomasmhr](https://github.com/thomasmhr))
- Amazon Bedrock provider support (experimental, tested with Anthropic Claude models only) ([#494](https://github.com/draht-dev/draht/pull/494) by [@unexge](https://github.com/unexge))
- Extension example: `sandbox/` for OS-level bash sandboxing using `@anthropic-ai/sandbox-runtime` with per-project config ([#673](https://github.com/draht-dev/draht/pull/673) by [@dannote](https://github.com/dannote))
- Print mode JSON output now emits the session header as the first line.

## [0.44.0] - 2026-01-12

### Breaking Changes

- `pi.getAllTools()` now returns `ToolInfo[]` (with `name` and `description`) instead of `string[]`. Extensions that only need names can use `.map(t => t.name)`. ([#648](https://github.com/draht-dev/draht/pull/648) by [@carsonfarmer](https://github.com/carsonfarmer))

### Added

- Session naming: `/name <name>` command sets a display name shown in the session selector instead of the first message. Useful for distinguishing forked sessions. Extensions can use `pi.setSessionName()` and `pi.getSessionName()`. ([#650](https://github.com/draht-dev/draht/pull/650) by [@scutifer](https://github.com/scutifer))
- Extension example: `notify.ts` for desktop notifications via OSC 777 escape sequence ([#658](https://github.com/draht-dev/draht/pull/658) by [@ferologics](https://github.com/ferologics))
- Inline hint for queued messages showing the `Alt+Up` restore shortcut ([#657](https://github.com/draht-dev/draht/pull/657) by [@tmustier](https://github.com/tmustier))
- Page-up/down navigation in `/resume` session selector to jump by 5 items ([#662](https://github.com/draht-dev/draht/pull/662) by [@aliou](https://github.com/aliou))
- Fuzzy search in `/settings` menu: type to filter settings by label ([#643](https://github.com/draht-dev/draht/pull/643) by [@ninlds](https://github.com/ninlds))

### Fixed

- Session selector now stays open when current folder has no sessions, allowing Tab to switch to "all" scope ([#661](https://github.com/draht-dev/draht/pull/661) by [@aliou](https://github.com/aliou))
- Extensions using theme utilities like `getSettingsListTheme()` now work in dev mode with tsx

## [0.43.0] - 2026-01-11

### Breaking Changes

- Extension editor (`ctx.ui.editor()`) now uses Enter to submit and Shift+Enter for newlines, matching the main editor. Previously used Ctrl+Enter to submit. Extensions with hardcoded "ctrl+enter" hints need updating. ([#642](https://github.com/draht-dev/draht/pull/642) by [@mitsuhiko](https://github.com/mitsuhiko))
- Renamed `/branch` command to `/fork` ([#641](https://github.com/draht-dev/draht/issues/641))
  - RPC: `branch` → `fork`, `get_branch_messages` → `get_fork_messages`
  - SDK: `branch()` → `fork()`, `getBranchMessages()` → `getForkMessages()`
  - AgentSession: `branch()` → `fork()`, `getUserMessagesForBranching()` → `getUserMessagesForForking()`
  - Extension events: `session_before_branch` → `session_before_fork`, `session_branch` → `session_fork`
  - Settings: `doubleEscapeAction: "branch" | "tree"` → `"fork" | "tree"`
- `SessionManager.list()` and `SessionManager.listAll()` are now async, returning `Promise<SessionInfo[]>`. Callers must await them. ([#620](https://github.com/draht-dev/draht/pull/620) by [@tmustier](https://github.com/tmustier))

### Added
- `/resume` selector now toggles between current-folder and all sessions with Tab, showing the session cwd in the All view and loading progress. ([#620](https://github.com/draht-dev/draht/pull/620) by [@tmustier](https://github.com/tmustier))
- `SessionManager.list()` and `SessionManager.listAll()` accept optional `onProgress` callback for progress updates
- `SessionInfo.cwd` field containing the session's working directory (empty string for old sessions)
- `SessionListProgress` type export for progress callbacks
- `/scoped-models` command to enable/disable models for Ctrl+P cycling. Changes are session-only by default; press Ctrl+S to persist to settings.json. ([#626](https://github.com/draht-dev/draht/pull/626) by [@CarlosGtrz](https://github.com/CarlosGtrz))
- `model_select` extension hook fires when model changes via `/model`, model cycling, or session restore with `source` field and `previousModel` ([#628](https://github.com/draht-dev/draht/pull/628) by [@marckrenn](https://github.com/marckrenn))
- `ctx.ui.setWorkingMessage()` extension API to customize the "Working..." message during streaming ([#625](https://github.com/draht-dev/draht/pull/625) by [@nicobailon](https://github.com/nicobailon))
- Skill slash commands: loaded skills are registered as `/skill:name` commands for quick access. Toggle via `/settings` or `skills.enableSkillCommands` in settings.json. ([#630](https://github.com/draht-dev/draht/pull/630) by [@Dwsy](https://github.com/Dwsy))
- Slash command autocomplete now uses fuzzy matching (type `/skbra` to match `/skill:brave-search`)
- `/tree` branch summarization now offers three options: "No summary", "Summarize", and "Summarize with custom prompt". Custom prompts are appended as additional focus to the default summarization instructions. ([#642](https://github.com/draht-dev/draht/pull/642) by [@mitsuhiko](https://github.com/mitsuhiko))

### Fixed

- Missing spacer between assistant message and text editor ([#655](https://github.com/draht-dev/draht/issues/655))
- Session picker respects custom keybindings when using `--resume` ([#633](https://github.com/draht-dev/draht/pull/633) by [@aos](https://github.com/aos))
- Custom footer extensions now see model changes: `ctx.model` is now a getter that returns the current model instead of a snapshot from when the context was created ([#634](https://github.com/draht-dev/draht/pull/634) by [@ogulcancelik](https://github.com/ogulcancelik))
- Footer git branch not updating after external branch switches. Git uses atomic writes (temp file + rename), which changes the inode and breaks `fs.watch` on the file. Now watches the directory instead.
- Extension loading errors are now displayed to the user instead of being silently ignored ([#639](https://github.com/draht-dev/draht/pull/639) by [@aliou](https://github.com/aliou))

## [0.42.5] - 2026-01-11

### Fixed

- Reduced flicker by only re-rendering changed lines ([#617](https://github.com/draht-dev/draht/pull/617) by [@ogulcancelik](https://github.com/ogulcancelik)). No worries tho, there's still a little flicker in the VS Code Terminal. Praise the flicker.
- Cursor position tracking when content shrinks with unchanged remaining lines
- TUI renders with wrong dimensions after suspend/resume if terminal was resized while suspended ([#599](https://github.com/draht-dev/draht/issues/599))
- Pasted content containing Kitty key release patterns (e.g., `:3F` in MAC addresses) was incorrectly filtered out ([#623](https://github.com/draht-dev/draht/pull/623) by [@ogulcancelik](https://github.com/ogulcancelik))

## [0.42.4] - 2026-01-10

### Fixed

- Bash output expanded hint now says "(ctrl+o to collapse)" ([#610](https://github.com/draht-dev/draht/pull/610) by [@tallshort](https://github.com/tallshort))
- Fixed UTF-8 text corruption in remote bash execution (SSH, containers) by using streaming TextDecoder ([#608](https://github.com/draht-dev/draht/issues/608))

## [0.42.3] - 2026-01-10

### Changed

- OpenAI Codex: updated to use bundled system prompt from upstream

## [0.42.2] - 2026-01-10

### Added

- `/model <search>` now pre-filters the model selector or auto-selects on exact match. Use `provider/model` syntax to disambiguate (e.g., `/model openai/gpt-4`). ([#587](https://github.com/draht-dev/draht/pull/587) by [@zedrdave](https://github.com/zedrdave))
- `FooterDataProvider` for custom footers: `ctx.ui.setFooter()` now receives a third `footerData` parameter providing `getGitBranch()`, `getExtensionStatuses()`, and `onBranchChange()` for reactive updates ([#600](https://github.com/draht-dev/draht/pull/600) by [@nicobailon](https://github.com/nicobailon))
- `Alt+Up` hotkey to restore queued steering/follow-up messages back into the editor without aborting the current run ([#604](https://github.com/draht-dev/draht/pull/604) by [@tmustier](https://github.com/tmustier))

### Fixed

- Fixed LM Studio compatibility for OpenAI Responses tool strict mapping in the ai provider ([#598](https://github.com/draht-dev/draht/pull/598) by [@gnattu](https://github.com/gnattu))

## [0.42.1] - 2026-01-09

### Fixed

- Symlinked directories in `prompts/` folders are now followed when loading prompt templates ([#601](https://github.com/draht-dev/draht/pull/601) by [@aliou](https://github.com/aliou))

## [0.42.0] - 2026-01-09

### Added

- Added OpenCode Zen provider support. Set `OPENCODE_API_KEY` env var and use `opencode/<model-id>` (e.g., `opencode/claude-opus-4-5`).

## [0.41.0] - 2026-01-09

### Added

- Anthropic OAuth support is back! Use `/login` to authenticate with your Claude Pro/Max subscription.

## [0.40.1] - 2026-01-09

### Removed

- Anthropic OAuth support (`/login`). Use API keys instead.

## [0.40.0] - 2026-01-08

### Added

- Documentation on component invalidation and theme changes in `docs/tui.md`

### Fixed

- Components now properly rebuild their content on theme change (tool executions, assistant messages, bash executions, custom messages, branch/compaction summaries)

## [0.39.1] - 2026-01-08

### Fixed

- `setTheme()` now triggers a full rerender so previously rendered components update with the new theme colors
- `mac-system-theme.ts` example now polls every 2 seconds and uses `osascript` for real-time macOS appearance detection

## [0.39.0] - 2026-01-08

### Breaking Changes

- `before_agent_start` event now receives `systemPrompt` in the event object and returns `systemPrompt` (full replacement) instead of `systemPromptAppend`. Extensions that were appending must now use `event.systemPrompt + extra` pattern. ([#575](https://github.com/draht-dev/draht/issues/575))
- `discoverSkills()` now returns `{ skills: Skill[], warnings: SkillWarning[] }` instead of `Skill[]`. This allows callers to handle skill loading warnings. ([#577](https://github.com/draht-dev/draht/pull/577) by [@cv](https://github.com/cv))

### Added

- `ctx.ui.getAllThemes()`, `ctx.ui.getTheme(name)`, and `ctx.ui.setTheme(name | Theme)` methods for extensions to list, load, and switch themes at runtime ([#576](https://github.com/draht-dev/draht/pull/576))
- `--no-tools` flag to disable all built-in tools, allowing extension-only tool setups ([#557](https://github.com/draht-dev/draht/pull/557) by [@cv](https://github.com/cv))
- Pluggable operations for built-in tools enabling remote execution via SSH or other transports ([#564](https://github.com/draht-dev/draht/issues/564)). Interfaces: `ReadOperations`, `WriteOperations`, `EditOperations`, `BashOperations`, `LsOperations`, `GrepOperations`, `FindOperations`
- `user_bash` event for intercepting user `!`/`!!` commands, allowing extensions to redirect to remote systems ([#528](https://github.com/draht-dev/draht/issues/528))
- `setActiveTools()` in ExtensionAPI for dynamic tool management
- Built-in renderers used automatically for tool overrides without custom `renderCall`/`renderResult`
- `ssh.ts` example: remote tool execution via `--ssh user@host:/path`
- `interactive-shell.ts` example: run interactive commands (vim, git rebase, htop) with full terminal access via `!i` prefix or auto-detection
- Wayland clipboard support for `/copy` command using wl-copy with xclip/xsel fallback ([#570](https://github.com/draht-dev/draht/pull/570) by [@OgulcanCelik](https://github.com/OgulcanCelik))
- **Experimental:** `ctx.ui.custom()` now accepts `{ overlay: true }` option for floating modal components that composite over existing content without clearing the screen ([#558](https://github.com/draht-dev/draht/pull/558) by [@nicobailon](https://github.com/nicobailon))
- `AgentSession.skills` and `AgentSession.skillWarnings` properties to access loaded skills without rediscovery ([#577](https://github.com/draht-dev/draht/pull/577) by [@cv](https://github.com/cv))

### Fixed

- String `systemPrompt` in `createAgentSession()` now works as a full replacement instead of having context files and skills appended, matching documented behavior ([#543](https://github.com/draht-dev/draht/issues/543))
- Update notification for bun binary installs now shows release download URL instead of npm command ([#567](https://github.com/draht-dev/draht/pull/567) by [@ferologics](https://github.com/ferologics))
- ESC key now works during "Working..." state after auto-retry ([#568](https://github.com/draht-dev/draht/pull/568) by [@tmustier](https://github.com/tmustier))
- Abort messages now show correct retry attempt count (e.g., "Aborted after 2 retry attempts") ([#568](https://github.com/draht-dev/draht/pull/568) by [@tmustier](https://github.com/tmustier))
- Fixed Antigravity provider returning 429 errors despite available quota ([#571](https://github.com/draht-dev/draht/pull/571) by [@ben-vargas](https://github.com/ben-vargas))
- Fixed malformed thinking text in Gemini/Antigravity responses where thinking content appeared as regular text or vice versa. Cross-model conversations now properly convert thinking blocks to plain text. ([#561](https://github.com/draht-dev/draht/issues/561))
- `--no-skills` flag now correctly prevents skills from loading in interactive mode ([#577](https://github.com/draht-dev/draht/pull/577) by [@cv](https://github.com/cv))

## [0.38.0] - 2026-01-08

### Breaking Changes

- `ctx.ui.custom()` factory signature changed from `(tui, theme, done)` to `(tui, theme, keybindings, done)` for keybinding access in custom components
- `LoadedExtension` type renamed to `Extension`
- `LoadExtensionsResult.setUIContext()` removed, replaced with `runtime: ExtensionRuntime`
- `ExtensionRunner` constructor now requires `runtime: ExtensionRuntime` as second parameter
- `ExtensionRunner.initialize()` signature changed from options object to positional params `(actions, contextActions, commandContextActions?, uiContext?)`
- `ExtensionRunner.getHasUI()` renamed to `hasUI()`
- OpenAI Codex model aliases removed (`gpt-5`, `gpt-5-mini`, `gpt-5-nano`, `codex-mini-latest`). Use canonical IDs: `gpt-5.1`, `gpt-5.1-codex-mini`, `gpt-5.2`, `gpt-5.2-codex`. ([#536](https://github.com/draht-dev/draht/pull/536) by [@ghoulr](https://github.com/ghoulr))

### Added

- `--no-extensions` flag to disable extension discovery while still allowing explicit `-e` paths ([#524](https://github.com/draht-dev/draht/pull/524) by [@cv](https://github.com/cv))
- SDK: `InteractiveMode`, `runPrintMode()`, `runRpcMode()` exported for building custom run modes. See `docs/sdk.md`.
- `PI_SKIP_VERSION_CHECK` environment variable to disable new version notifications at startup ([#549](https://github.com/draht-dev/draht/pull/549) by [@aos](https://github.com/aos))
- `thinkingBudgets` setting to customize token budgets per thinking level for token-based providers ([#529](https://github.com/draht-dev/draht/pull/529) by [@melihmucuk](https://github.com/melihmucuk))
- Extension UI dialogs (`ctx.ui.select()`, `ctx.ui.confirm()`, `ctx.ui.input()`) now support a `timeout` option with live countdown display ([#522](https://github.com/draht-dev/draht/pull/522) by [@nicobailon](https://github.com/nicobailon))
- Extensions can now provide custom editor components via `ctx.ui.setEditorComponent()`. See `examples/extensions/modal-editor.ts` and `docs/tui.md` Pattern 7.
- Extension factories can now be async, enabling dynamic imports and lazy-loaded dependencies ([#513](https://github.com/draht-dev/draht/pull/513) by [@austinm911](https://github.com/austinm911))
- `ctx.shutdown()` is now available in extension contexts for requesting a graceful shutdown. In interactive mode, shutdown is deferred until the agent becomes idle (after processing all queued steering and follow-up messages). In RPC mode, shutdown is deferred until after completing the current command response. In print mode, shutdown is a no-op as the process exits automatically when prompts complete. ([#542](https://github.com/draht-dev/draht/pull/542) by [@kaofelix](https://github.com/kaofelix))

### Fixed

- Default thinking level from settings now applies correctly when `enabledModels` is configured ([#540](https://github.com/draht-dev/draht/pull/540) by [@ferologics](https://github.com/ferologics))
- External edits to `settings.json` while pi is running are now preserved when pi saves settings ([#527](https://github.com/draht-dev/draht/pull/527) by [@ferologics](https://github.com/ferologics))
- Overflow-based compaction now skips if error came from a different model or was already handled by a previous compaction ([#535](https://github.com/draht-dev/draht/pull/535) by [@mitsuhiko](https://github.com/mitsuhiko))
- OpenAI Codex context window reduced from 400k to 272k tokens to match Codex CLI defaults and prevent 400 errors ([#536](https://github.com/draht-dev/draht/pull/536) by [@ghoulr](https://github.com/ghoulr))
- Context overflow detection now recognizes `context_length_exceeded` errors.
- Key presses no longer dropped when input is batched over SSH ([#538](https://github.com/draht-dev/draht/issues/538))
- Clipboard image support now works on Alpine Linux and other musl-based distros ([#533](https://github.com/draht-dev/draht/issues/533))

## [0.37.6] - 2026-01-06

### Added

- Extension UI dialogs (`ctx.ui.select()`, `ctx.ui.confirm()`, `ctx.ui.input()`) now accept an optional `AbortSignal` to programmatically dismiss dialogs. Useful for implementing timeouts. See `examples/extensions/timed-confirm.ts`. ([#474](https://github.com/draht-dev/draht/issues/474))
- HTML export now shows bridge prompts in model change messages for Codex sessions ([#510](https://github.com/draht-dev/draht/pull/510) by [@mitsuhiko](https://github.com/mitsuhiko))

## [0.37.5] - 2026-01-06

### Added

- ExtensionAPI: `setModel()`, `getThinkingLevel()`, `setThinkingLevel()` methods for extensions to change model and thinking level at runtime ([#509](https://github.com/draht-dev/draht/issues/509))
- Exported truncation utilities for custom tools: `truncateHead`, `truncateTail`, `truncateLine`, `formatSize`, `DEFAULT_MAX_BYTES`, `DEFAULT_MAX_LINES`, `TruncationOptions`, `TruncationResult`
- New example `truncated-tool.ts` demonstrating proper output truncation with custom rendering for extensions
- New example `preset.ts` demonstrating preset configurations with model/thinking/tools switching ([#347](https://github.com/draht-dev/draht/issues/347))
- Documentation for output truncation best practices in `docs/extensions.md`
- Exported all UI components for extensions: `ArminComponent`, `AssistantMessageComponent`, `BashExecutionComponent`, `BorderedLoader`, `BranchSummaryMessageComponent`, `CompactionSummaryMessageComponent`, `CustomEditor`, `CustomMessageComponent`, `DynamicBorder`, `ExtensionEditorComponent`, `ExtensionInputComponent`, `ExtensionSelectorComponent`, `FooterComponent`, `LoginDialogComponent`, `ModelSelectorComponent`, `OAuthSelectorComponent`, `SessionSelectorComponent`, `SettingsSelectorComponent`, `ShowImagesSelectorComponent`, `ThemeSelectorComponent`, `ThinkingSelectorComponent`, `ToolExecutionComponent`, `TreeSelectorComponent`, `UserMessageComponent`, `UserMessageSelectorComponent`, plus utilities `renderDiff`, `truncateToVisualLines`
- `docs/tui.md`: Common Patterns section with copy-paste code for SelectList, BorderedLoader, SettingsList, setStatus, setWidget, setFooter
- `docs/tui.md`: Key Rules section documenting critical patterns for extension UI development
- `docs/extensions.md`: Exhaustive example links for all ExtensionAPI methods and events
- System prompt now references `docs/tui.md` for TUI component development

## [0.37.4] - 2026-01-06

### Added

- Session picker (`pi -r`) and `--session` flag now support searching/resuming by session ID (UUID prefix) ([#495](https://github.com/draht-dev/draht/issues/495) by [@arunsathiya](https://github.com/arunsathiya))
- Extensions can now replace the startup header with `ctx.ui.setHeader()`, see `examples/extensions/custom-header.ts` ([#500](https://github.com/draht-dev/draht/pull/500) by [@tudoroancea](https://github.com/tudoroancea))

### Changed

- Startup help text: fixed misleading "ctrl+k to delete line" to "ctrl+k to delete to end"
- Startup help text and `/hotkeys`: added `!!` shortcut for running bash without adding output to context

### Fixed

- Queued steering/follow-up messages no longer wipe unsent editor input ([#503](https://github.com/draht-dev/draht/pull/503) by [@tmustier](https://github.com/tmustier))
- OAuth token refresh failure no longer crashes app at startup, allowing user to `/login` to re-authenticate ([#498](https://github.com/draht-dev/draht/issues/498))

## [0.37.3] - 2026-01-06

### Added

- Extensions can now replace the footer with `ctx.ui.setFooter()`, see `examples/extensions/custom-footer.ts` ([#481](https://github.com/draht-dev/draht/issues/481))
- Session ID is now forwarded to LLM providers for session-based caching (used by OpenAI Codex for prompt caching).
- Added `blockImages` setting to prevent images from being sent to LLM providers ([#492](https://github.com/draht-dev/draht/pull/492) by [@jsinge97](https://github.com/jsinge97))
- Extensions can now send user messages via `pi.sendUserMessage()` ([#483](https://github.com/draht-dev/draht/issues/483))

### Fixed

- Add `minimatch` as a direct dependency for explicit imports.
- Status bar now shows correct git branch when running in a git worktree ([#490](https://github.com/draht-dev/draht/pull/490) by [@kcosr](https://github.com/kcosr))
- Interactive mode: Ctrl+V clipboard image paste now works on Wayland sessions by using `wl-paste` with `xclip` fallback ([#488](https://github.com/draht-dev/draht/pull/488) by [@ghoulr](https://github.com/ghoulr))

## [0.37.2] - 2026-01-05

### Fixed

- Extension directories in `settings.json` now respect `package.json` manifests, matching global extension behavior ([#480](https://github.com/draht-dev/draht/pull/480) by [@prateekmedia](https://github.com/prateekmedia))
- Share viewer: deep links now scroll to the target message when opened via `/share`
- Bash tool now handles spawn errors gracefully instead of crashing the agent (missing cwd, invalid shell path) ([#479](https://github.com/draht-dev/draht/pull/479) by [@robinwander](https://github.com/robinwander))

## [0.37.1] - 2026-01-05

### Fixed

- Share viewer: copy-link buttons now generate correct URLs when session is viewed via `/share` (iframe context)

## [0.37.0] - 2026-01-05

### Added

- Share viewer: copy-link button on messages to share URLs that navigate directly to a specific message ([#477](https://github.com/draht-dev/draht/pull/477) by [@lockmeister](https://github.com/lockmeister))
- Extension example: add `claude-rules` to load `.claude/rules/` entries into the system prompt ([#461](https://github.com/draht-dev/draht/pull/461) by [@vaayne](https://github.com/vaayne))
- Headless OAuth login: all providers now show paste input for manual URL/code entry, works over SSH without DISPLAY ([#428](https://github.com/draht-dev/draht/pull/428) by [@ben-vargas](https://github.com/ben-vargas), [#468](https://github.com/draht-dev/draht/pull/468) by [@crcatala](https://github.com/crcatala))

### Changed

- OAuth login UI now uses dedicated dialog component with consistent borders
- Assume truecolor support for all terminals except `dumb`, empty, or `linux` (fixes colors over SSH)
- OpenAI Codex clean-up: removed per-thinking-level model variants, thinking level is now set separately and the provider clamps to what each model supports internally (initial implementation in [#472](https://github.com/draht-dev/draht/pull/472) by [@ben-vargas](https://github.com/ben-vargas))

### Fixed

- Messages submitted during compaction are queued and delivered after compaction completes, preserving steering and follow-up behavior. Extension commands execute immediately during compaction. ([#476](https://github.com/draht-dev/draht/pull/476) by [@tmustier](https://github.com/tmustier))
- Managed binaries (`fd`, `rg`) now stored in `~/.pi/agent/bin/` instead of `tools/`, eliminating false deprecation warnings ([#470](https://github.com/draht-dev/draht/pull/470) by [@mcinteerj](https://github.com/mcinteerj))
- Extensions defined in `settings.json` were not loaded ([#463](https://github.com/draht-dev/draht/pull/463) by [@melihmucuk](https://github.com/melihmucuk))
- OAuth refresh no longer logs users out when multiple pi instances are running ([#466](https://github.com/draht-dev/draht/pull/466) by [@Cursivez](https://github.com/Cursivez))
- Migration warnings now ignore `fd.exe` and `rg.exe` in `tools/` on Windows ([#458](https://github.com/draht-dev/draht/pull/458) by [@carlosgtrz](https://github.com/carlosgtrz))
- CI: add `examples/extensions/with-deps` to workspaces to fix typecheck ([#467](https://github.com/draht-dev/draht/pull/467) by [@aliou](https://github.com/aliou))
- SDK: passing `extensions: []` now disables extension discovery as documented ([#465](https://github.com/draht-dev/draht/pull/465) by [@aliou](https://github.com/aliou))

## [0.36.0] - 2026-01-05

### Added

- Experimental: OpenAI Codex OAuth provider support: access Codex models via ChatGPT Plus/Pro subscription using `/login openai-codex` ([#451](https://github.com/draht-dev/draht/pull/451) by [@kim0](https://github.com/kim0))

## [0.35.0] - 2026-01-05

This release unifies hooks and custom tools into a single "extensions" system and renames "slash commands" to "prompt templates". ([#454](https://github.com/draht-dev/draht/issues/454))

**Before migrating, read:**

- [docs/extensions.md](docs/extensions.md) - Full API reference
- [README.md](README.md) - Extensions section with examples
- [examples/extensions/](examples/extensions/) - Working examples

### Extensions Migration

Hooks and custom tools are now unified as **extensions**. Both were TypeScript modules exporting a factory function that receives an API object. Now there's one concept, one discovery location, one CLI flag, one settings.json entry.

**Automatic migration:**

- `commands/` directories are automatically renamed to `prompts/` on startup (both `~/.pi/agent/commands/` and `.pi/commands/`)

**Manual migration required:**

1. Move files from `hooks/` and `tools/` directories to `extensions/` (deprecation warnings shown on startup)
2. Update imports and type names in your extension code
3. Update `settings.json` if you have explicit hook and custom tool paths configured

**Directory changes:**

```
# Before
~/.pi/agent/hooks/*.ts       →  ~/.pi/agent/extensions/*.ts
~/.pi/agent/tools/*.ts       →  ~/.pi/agent/extensions/*.ts
.pi/hooks/*.ts               →  .pi/extensions/*.ts
.pi/tools/*.ts               →  .pi/extensions/*.ts
```

**Extension discovery rules** (in `extensions/` directories):

1. **Direct files:** `extensions/*.ts` or `*.js` → loaded directly
2. **Subdirectory with index:** `extensions/myext/index.ts` → loaded as single extension
3. **Subdirectory with package.json:** `extensions/myext/package.json` with `"draht"` field → loads declared paths

```json
// extensions/my-package/package.json
{
  "name": "my-extension-package",
  "dependencies": { "zod": "^3.0.0" },
  "draht": {
    "extensions": ["./src/main.ts", "./src/tools.ts"]
  }
}
```

No recursion beyond one level. Complex packages must use the `package.json` manifest. Dependencies are resolved via jiti, and extensions can be published to and installed from npm.

**Type renames:**

- `HookAPI` → `ExtensionAPI`
- `HookContext` → `ExtensionContext`
- `HookCommandContext` → `ExtensionCommandContext`
- `HookUIContext` → `ExtensionUIContext`
- `CustomToolAPI` → `ExtensionAPI` (merged)
- `CustomToolContext` → `ExtensionContext` (merged)
- `CustomToolUIContext` → `ExtensionUIContext`
- `CustomTool` → `ToolDefinition`
- `CustomToolFactory` → `ExtensionFactory`
- `HookMessage` → `CustomMessage`

**Import changes:**

```typescript
// Before (hook)
import type { HookAPI, HookContext } from "@draht/coding-agent";
export default function (pi: HookAPI) { ... }

// Before (custom tool)
import type { CustomToolFactory } from "@draht/coding-agent";
const factory: CustomToolFactory = (pi) => ({ name: "my_tool", ... });
export default factory;

// After (both are now extensions)
import type { ExtensionAPI } from "@draht/coding-agent";
export default function (pi: ExtensionAPI) {
  pi.on("tool_call", async (event, ctx) => { ... });
  pi.registerTool({ name: "my_tool", ... });
}
```

**Custom tools now have full context access.** Tools registered via `pi.registerTool()` now receive the same `ctx` object that event handlers receive. Previously, custom tools had limited context. Now all extension code shares the same capabilities:

- `pi.registerTool()` - Register tools the LLM can call
- `pi.registerCommand()` - Register commands like `/mycommand`
- `pi.registerShortcut()` - Register keyboard shortcuts (shown in `/hotkeys`)
- `pi.registerFlag()` - Register CLI flags (shown in `--help`)
- `pi.registerMessageRenderer()` - Custom TUI rendering for message types
- `pi.on()` - Subscribe to lifecycle events (tool_call, session_start, etc.)
- `pi.sendMessage()` - Inject messages into the conversation
- `pi.appendEntry()` - Persist custom data in session (survives restart/branch)
- `pi.exec()` - Run shell commands
- `pi.getActiveTools()` / `pi.setActiveTools()` - Dynamic tool enable/disable
- `pi.getAllTools()` - List all available tools
- `pi.events` - Event bus for cross-extension communication
- `ctx.ui.confirm()` / `select()` / `input()` - User prompts
- `ctx.ui.notify()` - Toast notifications
- `ctx.ui.setStatus()` - Persistent status in footer (multiple extensions can set their own)
- `ctx.ui.setWidget()` - Widget display above editor
- `ctx.ui.setTitle()` - Set terminal window title
- `ctx.ui.custom()` - Full TUI component with keyboard handling
- `ctx.ui.editor()` - Multi-line text editor with external editor support
- `ctx.sessionManager` - Read session entries, get branch history

**Settings changes:**

```json
// Before
{
  "hooks": ["./my-hook.ts"],
  "customTools": ["./my-tool.ts"]
}

// After
{
  "extensions": ["./my-extension.ts"]
}
```

**CLI changes:**

```bash
# Before
pi --hook ./safety.ts --tool ./todo.ts

# After
pi --extension ./safety.ts -e ./todo.ts
```

### Prompt Templates Migration

"Slash commands" (markdown files defining reusable prompts invoked via `/name`) are renamed to "prompt templates" to avoid confusion with extension-registered commands.

**Automatic migration:** The `commands/` directory is automatically renamed to `prompts/` on startup (if `prompts/` doesn't exist). Works for both regular directories and symlinks.

**Directory changes:**

```
~/.pi/agent/commands/*.md    →  ~/.pi/agent/prompts/*.md
.pi/commands/*.md            →  .pi/prompts/*.md
```

**SDK type renames:**

- `FileSlashCommand` → `PromptTemplate`
- `LoadSlashCommandsOptions` → `LoadPromptTemplatesOptions`

**SDK function renames:**

- `discoverSlashCommands()` → `discoverPromptTemplates()`
- `loadSlashCommands()` → `loadPromptTemplates()`
- `expandSlashCommand()` → `expandPromptTemplate()`
- `getCommandsDir()` → `getPromptsDir()`

**SDK option renames:**

- `CreateAgentSessionOptions.slashCommands` → `.promptTemplates`
- `AgentSession.fileCommands` → `.promptTemplates`
- `PromptOptions.expandSlashCommands` → `.expandPromptTemplates`

### SDK Migration

**Discovery functions:**

- `discoverAndLoadHooks()` → `discoverAndLoadExtensions()`
- `discoverAndLoadCustomTools()` → merged into `discoverAndLoadExtensions()`
- `loadHooks()` → `loadExtensions()`
- `loadCustomTools()` → merged into `loadExtensions()`

**Runner and wrapper:**

- `HookRunner` → `ExtensionRunner`
- `wrapToolsWithHooks()` → `wrapToolsWithExtensions()`
- `wrapToolWithHooks()` → `wrapToolWithExtensions()`

**CreateAgentSessionOptions:**

- `.hooks` → removed (use `.additionalExtensionPaths` for paths)
- `.additionalHookPaths` → `.additionalExtensionPaths`
- `.preloadedHooks` → `.preloadedExtensions`
- `.customTools` type changed: `Array<{ path?; tool: CustomTool }>` → `ToolDefinition[]`
- `.additionalCustomToolPaths` → merged into `.additionalExtensionPaths`
- `.slashCommands` → `.promptTemplates`

**AgentSession:**

- `.hookRunner` → `.extensionRunner`
- `.fileCommands` → `.promptTemplates`
- `.sendHookMessage()` → `.sendCustomMessage()`

### Session Migration

**Automatic.** Session version bumped from 2 to 3. Existing sessions are migrated on first load:

- Message role `"hookMessage"` → `"custom"`

### Breaking Changes

- **Settings:** `hooks` and `customTools` arrays replaced with single `extensions` array
- **CLI:** `--hook` and `--tool` flags replaced with `--extension` / `-e`
- **Directories:** `hooks/`, `tools/` → `extensions/`; `commands/` → `prompts/`
- **Types:** See type renames above
- **SDK:** See SDK migration above

### Changed

- Extensions can have their own `package.json` with dependencies (resolved via jiti)
- Documentation: `docs/hooks.md` and `docs/custom-tools.md` merged into `docs/extensions.md`
- Examples: `examples/hooks/` and `examples/custom-tools/` merged into `examples/extensions/`
- README: Extensions section expanded with custom tools, commands, events, state persistence, shortcuts, flags, and UI examples
- SDK: `customTools` option now accepts `ToolDefinition[]` directly (simplified from `Array<{ path?, tool }>`)
- SDK: `extensions` option accepts `ExtensionFactory[]` for inline extensions
- SDK: `additionalExtensionPaths` replaces both `additionalHookPaths` and `additionalCustomToolPaths`

## [0.34.1] - 2026-01-04

### Added

- Hook API: `ctx.ui.setTitle(title)` allows hooks to set the terminal window/tab title ([#446](https://github.com/draht-dev/draht/pull/446) by [@aliou](https://github.com/aliou))

### Changed

- Expanded keybinding documentation to list all 32 supported symbol keys with notes on ctrl+symbol behavior ([#450](https://github.com/draht-dev/draht/pull/450) by [@kaofelix](https://github.com/kaofelix))

## [0.34.0] - 2026-01-04

### Added

- Hook API: `pi.getActiveTools()` and `pi.setActiveTools(toolNames)` for dynamically enabling/disabling tools from hooks
- Hook API: `pi.getAllTools()` to enumerate all configured tools (built-in via --tools or default, plus custom tools)
- Hook API: `pi.registerFlag(name, options)` and `pi.getFlag(name)` for hooks to register custom CLI flags (parsed automatically)
- Hook API: `pi.registerShortcut(shortcut, options)` for hooks to register custom keyboard shortcuts using `KeyId` (e.g., `Key.shift("p")`). Conflicts with built-in shortcuts are skipped, conflicts between hooks logged as warnings.
- Hook API: `ctx.ui.setWidget(key, content)` for status displays above the editor. Accepts either a string array or a component factory function.
- Hook API: `theme.strikethrough(text)` for strikethrough text styling
- Hook API: `before_agent_start` handlers can now return `systemPromptAppend` to dynamically append text to the system prompt for that turn. Multiple hooks' appends are concatenated.
- Hook API: `before_agent_start` handlers can now return multiple messages (all are injected, not just the first)
- `/hotkeys` command now shows hook-registered shortcuts in a separate "Hooks" section
- New example hook: `plan-mode.ts` - Claude Code-style read-only exploration mode:
  - Toggle via `/plan` command, `Shift+P` shortcut, or `--plan` CLI flag
  - Read-only tools: `read`, `bash`, `grep`, `find`, `ls` (no `edit`/`write`)
  - Bash commands restricted to non-destructive operations (blocks `rm`, `mv`, `git commit`, `npm install`, etc.)
  - Interactive prompt after each response: execute plan, stay in plan mode, or refine
  - Todo list widget showing progress with checkboxes and strikethrough for completed items
  - Each todo has a unique ID; agent marks items done by outputting `[DONE:id]`
  - Progress updates via `agent_end` hook (parses completed items from final message)
  - `/todos` command to view current plan progress
  - Shows `⏸ plan` indicator in footer when in plan mode, `📋 2/5` when executing
  - State persists across sessions (including todo progress)
- New example hook: `tools.ts` - Interactive `/tools` command to enable/disable tools with session persistence
- New example hook: `pirate.ts` - Demonstrates `systemPromptAppend` to make the agent speak like a pirate
- Tool registry now contains all built-in tools (read, bash, edit, write, grep, find, ls) even when `--tools` limits the initially active set. Hooks can enable any tool from the registry via `pi.setActiveTools()`.
- System prompt now automatically rebuilds when tools change via `setActiveTools()`, updating tool descriptions and guidelines to match the new tool set
- Hook errors now display full stack traces for easier debugging
- Event bus (`pi.events`) for tool/hook communication: shared pub/sub between custom tools and hooks
- Custom tools now have `pi.sendMessage()` to send messages directly to the agent session without needing the event bus
- `sendMessage()` supports `deliverAs: "nextTurn"` to queue messages for the next user prompt

### Changed

- Removed image placeholders after copy & paste, replaced with inserting image file paths directly. ([#442](https://github.com/draht-dev/draht/pull/442) by [@mitsuhiko](https://github.com/mitsuhiko))

### Fixed

- Fixed potential text decoding issues in bash executor by using streaming TextDecoder instead of Buffer.toString()
- External editor (Ctrl-G) now shows full pasted content instead of `[paste #N ...]` placeholders ([#444](https://github.com/draht-dev/draht/pull/444) by [@aliou](https://github.com/aliou))

## [0.33.0] - 2026-01-04

### Breaking Changes

- **Key detection functions removed from `@draht/tui`**: All `isXxx()` key detection functions (`isEnter()`, `isEscape()`, `isCtrlC()`, etc.) have been removed. Use `matchesKey(data, keyId)` instead (e.g., `matchesKey(data, "enter")`, `matchesKey(data, "ctrl+c")`). This affects hooks and custom tools that use `ctx.ui.custom()` with keyboard input handling. ([#405](https://github.com/draht-dev/draht/pull/405))

### Added

- Clipboard image paste support via `Ctrl+V`. Images are saved to a temp file and attached to the message. Works on macOS, Windows, and Linux (X11). ([#419](https://github.com/draht-dev/draht/issues/419))
- Configurable keybindings via `~/.pi/agent/keybindings.json`. All keyboard shortcuts (editor navigation, deletion, app actions like model cycling, etc.) can now be customized. Supports multiple bindings per action. ([#405](https://github.com/draht-dev/draht/pull/405) by [@hjanuschka](https://github.com/hjanuschka))
- `/quit` and `/exit` slash commands to gracefully exit the application. Unlike double Ctrl+C, these properly await hook and custom tool cleanup handlers before exiting. ([#426](https://github.com/draht-dev/draht/pull/426) by [@ben-vargas](https://github.com/ben-vargas))

### Fixed

- Subagent example README referenced incorrect filename `subagent.ts` instead of `index.ts` ([#427](https://github.com/draht-dev/draht/pull/427) by [@Whamp](https://github.com/Whamp))

## [0.32.3] - 2026-01-03

### Fixed

- `--list-models` no longer shows Google Vertex AI models without explicit authentication configured
- JPEG/GIF/WebP images not displaying in terminals using Kitty graphics protocol (Kitty, Ghostty, WezTerm). The protocol requires PNG format, so non-PNG images are now converted before display.
- Version check URL typo preventing update notifications from working ([#423](https://github.com/draht-dev/draht/pull/423) by [@skuridin](https://github.com/skuridin))
- Large images exceeding Anthropic's 5MB limit now retry with progressive quality/size reduction ([#424](https://github.com/draht-dev/draht/pull/424) by [@mitsuhiko](https://github.com/mitsuhiko))

## [0.32.2] - 2026-01-03

### Added

- `$ARGUMENTS` syntax for custom slash commands as alternative to `$@` for all arguments joined. Aligns with patterns used by Claude, Codex, and OpenCode. Both syntaxes remain fully supported. ([#418](https://github.com/draht-dev/draht/pull/418) by [@skuridin](https://github.com/skuridin))

### Changed

- **Slash commands and hook commands now work during streaming**: Previously, using a slash command or hook command while the agent was streaming would crash with "Agent is already processing". Now:
  - Hook commands execute immediately (they manage their own LLM interaction via `pi.sendMessage()`)
  - File-based slash commands are expanded and queued via steer/followUp
  - `steer()` and `followUp()` now expand file-based slash commands and error on hook commands (hook commands cannot be queued)
  - `prompt()` accepts new `streamingBehavior` option (`"steer"` or `"followUp"`) to specify queueing behavior during streaming
  - RPC `prompt` command now accepts optional `streamingBehavior` field
    ([#420](https://github.com/draht-dev/draht/issues/420))

### Fixed

- Slash command argument substitution now processes positional arguments (`$1`, `$2`, etc.) before all-arguments (`$@`, `$ARGUMENTS`) to prevent recursive substitution when argument values contain dollar-digit patterns like `$100`. ([#418](https://github.com/draht-dev/draht/pull/418) by [@skuridin](https://github.com/skuridin))

## [0.32.1] - 2026-01-03

### Added

- Shell commands without context contribution: use `!!command` to execute a bash command that is shown in the TUI and saved to session history but excluded from LLM context. Useful for running commands you don't want the AI to see. ([#414](https://github.com/draht-dev/draht/issues/414))

### Fixed

- Edit tool diff not displaying in TUI due to race condition between async preview computation and tool execution

## [0.32.0] - 2026-01-03

### Breaking Changes

- **Queue API replaced with steer/followUp**: The `queueMessage()` method has been split into two methods with different delivery semantics ([#403](https://github.com/draht-dev/draht/issues/403)):
  - `steer(text)`: Interrupts the agent mid-run (Enter while streaming). Delivered after current tool execution.
  - `followUp(text)`: Waits until the agent finishes (Alt+Enter while streaming). Delivered only when agent stops.
- **Settings renamed**: `queueMode` setting renamed to `steeringMode`. Added new `followUpMode` setting. Old settings.json files are migrated automatically.
- **AgentSession methods renamed**:
  - `queueMessage()` → `steer()` and `followUp()`
  - `queueMode` getter → `steeringMode` and `followUpMode` getters
  - `setQueueMode()` → `setSteeringMode()` and `setFollowUpMode()`
  - `queuedMessageCount` → `pendingMessageCount`
  - `getQueuedMessages()` → `getSteeringMessages()` and `getFollowUpMessages()`
  - `clearQueue()` now returns `{ steering: string[], followUp: string[] }`
  - `hasQueuedMessages()` → `hasPendingMessages()`
- **Hook API signature changed**: `pi.sendMessage()` second parameter changed from `triggerTurn?: boolean` to `options?: { triggerTurn?, deliverAs? }`. Use `deliverAs: "followUp"` for follow-up delivery. Affects both hooks and internal `sendHookMessage()` method.
- **RPC API changes**:
  - `queue_message` command → `steer` and `follow_up` commands
  - `set_queue_mode` command → `set_steering_mode` and `set_follow_up_mode` commands
  - `RpcSessionState.queueMode` → `steeringMode` and `followUpMode`
- **Settings UI**: "Queue mode" setting split into "Steering mode" and "Follow-up mode"

### Added

- Configurable double-escape action: choose whether double-escape with empty editor opens `/tree` (default) or `/branch`. Configure via `/settings` or `doubleEscapeAction` in settings.json ([#404](https://github.com/draht-dev/draht/issues/404))
- Vertex AI provider (`google-vertex`): access Gemini models via Google Cloud Vertex AI using Application Default Credentials ([#300](https://github.com/draht-dev/draht/pull/300) by [@default-anton](https://github.com/default-anton))
- Built-in provider overrides in `models.json`: override just `baseUrl` to route a built-in provider through a proxy while keeping all its models, or define `models` to fully replace the provider ([#406](https://github.com/draht-dev/draht/pull/406) by [@yevhen](https://github.com/yevhen))
- Automatic image resizing: images larger than 2000x2000 are resized for better model compatibility. Original dimensions are injected into the prompt. Controlled via `/settings` or `images.autoResize` in settings.json. ([#402](https://github.com/draht-dev/draht/pull/402) by [@mitsuhiko](https://github.com/mitsuhiko))
- Alt+Enter keybind to queue follow-up messages while agent is streaming
- `Theme` and `ThemeColor` types now exported for hooks using `ctx.ui.custom()`
- Terminal window title now displays "pi - dirname" to identify which project session you're in ([#407](https://github.com/draht-dev/draht/pull/407) by [@kaofelix](https://github.com/kaofelix))

### Changed

- Editor component now uses word wrapping instead of character-level wrapping for better readability ([#382](https://github.com/draht-dev/draht/pull/382) by [@nickseelert](https://github.com/nickseelert))

### Fixed

- `/model` selector now opens instantly instead of waiting for OAuth token refresh. Token refresh is deferred until a model is actually used.
- Shift+Space, Shift+Backspace, and Shift+Delete now work correctly in Kitty-protocol terminals (Kitty, WezTerm, etc.) instead of being silently ignored ([#411](https://github.com/draht-dev/draht/pull/411) by [@nathyong](https://github.com/nathyong))
- `AgentSession.prompt()` now throws if called while the agent is already streaming, preventing race conditions. Use `steer()` or `followUp()` to queue messages during streaming.
- Ctrl+C now works like Escape in selector components, so mashing Ctrl+C will eventually close the program ([#400](https://github.com/draht-dev/draht/pull/400) by [@mitsuhiko](https://github.com/mitsuhiko))

## [0.31.1] - 2026-01-02

### Fixed

- Model selector no longer allows negative index when pressing arrow keys before models finish loading ([#398](https://github.com/draht-dev/draht/pull/398) by [@mitsuhiko](https://github.com/mitsuhiko))
- Type guard functions (`isBashToolResult`, etc.) now exported at runtime, not just in type declarations ([#397](https://github.com/draht-dev/draht/issues/397))

## [0.31.0] - 2026-01-02

This release introduces session trees for in-place branching, major API changes to hooks and custom tools, and structured compaction with file tracking.

### Session Tree

Sessions now use a tree structure with `id`/`parentId` fields. This enables in-place branching: navigate to any previous point with `/tree`, continue from there, and switch between branches while preserving all history in a single file.

**Existing sessions are automatically migrated** (v1 → v2) on first load. No manual action required.

New entry types: `BranchSummaryEntry` (context from abandoned branches), `CustomEntry` (hook state), `CustomMessageEntry` (hook-injected messages), `LabelEntry` (bookmarks).

See [docs/session.md](docs/session.md) for the file format and `SessionManager` API.

### Hooks Migration

The hooks API has been restructured with more granular events and better session access.

**Type renames:**

- `HookEventContext` → `HookContext`
- `HookCommandContext` is now a new interface extending `HookContext` with session control methods

**Event changes:**

- The monolithic `session` event is now split into granular events: `session_start`, `session_before_switch`, `session_switch`, `session_before_branch`, `session_branch`, `session_before_compact`, `session_compact`, `session_shutdown`
- `session_before_switch` and `session_switch` events now include `reason: "new" | "resume"` to distinguish between `/new` and `/resume`
- New `session_before_tree` and `session_tree` events for `/tree` navigation (hook can provide custom branch summary)
- New `before_agent_start` event: inject messages before the agent loop starts
- New `context` event: modify messages non-destructively before each LLM call
- Session entries are no longer passed in events. Use `ctx.sessionManager.getEntries()` or `ctx.sessionManager.getBranch()` instead

**API changes:**

- `pi.send(text, attachments?)` → `pi.sendMessage(message, triggerTurn?)` (creates `CustomMessageEntry`)
- New `pi.appendEntry(customType, data?)` for hook state persistence (not in LLM context)
- New `pi.registerCommand(name, options)` for custom slash commands (handler receives `HookCommandContext`)
- New `pi.registerMessageRenderer(customType, renderer)` for custom TUI rendering
- New `ctx.isIdle()`, `ctx.abort()`, `ctx.hasQueuedMessages()` for agent state (available in all events)
- New `ctx.ui.editor(title, prefill?)` for multi-line text editing with Ctrl+G external editor support
- New `ctx.ui.custom(component)` for full TUI component rendering with keyboard focus
- New `ctx.ui.setStatus(key, text)` for persistent status text in footer (multiple hooks can set their own)
- New `ctx.ui.theme` getter for styling text with theme colors
- `ctx.exec()` moved to `pi.exec()`
- `ctx.sessionFile` → `ctx.sessionManager.getSessionFile()`
- New `ctx.modelRegistry` and `ctx.model` for API key resolution

**HookCommandContext (slash commands only):**

- `ctx.waitForIdle()` - wait for agent to finish streaming
- `ctx.newSession(options?)` - create new sessions with optional setup callback
- `ctx.fork(entryId) - fork from a specific entry, creating a new session file
- `ctx.navigateTree(targetId, options?)` - navigate the session tree

These methods are only on `HookCommandContext` (not `HookContext`) because they can deadlock if called from event handlers that run inside the agent loop.

**Removed:**

- `hookTimeout` setting (hooks no longer have timeouts; use Ctrl+C to abort)
- `resolveApiKey` parameter (use `ctx.modelRegistry.getApiKey(model)`)

See [docs/hooks.md](docs/hooks.md) and [examples/hooks/](examples/hooks/) for the current API.

### Custom Tools Migration

The custom tools API has been restructured to mirror the hooks pattern with a context object.

**Type renames:**

- `CustomAgentTool` → `CustomTool`
- `ToolAPI` → `CustomToolAPI`
- `ToolContext` → `CustomToolContext`
- `ToolSessionEvent` → `CustomToolSessionEvent`

**Execute signature changed:**

```typescript
// Before (v0.30.2)
execute(toolCallId, params, signal, onUpdate)

// After
execute(toolCallId, params, onUpdate, ctx, signal?)
```

The new `ctx: CustomToolContext` provides `sessionManager`, `modelRegistry`, `model`, and agent state methods:

- `ctx.isIdle()` - check if agent is streaming
- `ctx.hasQueuedMessages()` - check if user has queued messages (skip interactive prompts)
- `ctx.abort()` - abort current operation (fire-and-forget)

**Session event changes:**

- `CustomToolSessionEvent` now only has `reason` and `previousSessionFile`
- Session entries are no longer in the event. Use `ctx.sessionManager.getBranch()` or `ctx.sessionManager.getEntries()` to reconstruct state
- Reasons: `"start" | "switch" | "branch" | "tree" | "shutdown"` (no separate `"new"` reason; `/new` triggers `"switch"`)
- `dispose()` method removed. Use `onSession` with `reason: "shutdown"` for cleanup

See [docs/custom-tools.md](docs/custom-tools.md) and [examples/custom-tools/](examples/custom-tools/) for the current API.

### SDK Migration

**Type changes:**

- `CustomAgentTool` → `CustomTool`
- `AppMessage` → `AgentMessage`
- `sessionFile` returns `string | undefined` (was `string | null`)
- `model` returns `Model | undefined` (was `Model | null`)
- `Attachment` type removed. Use `ImageContent` from `@draht/ai` instead. Add images directly to message content arrays.

**AgentSession API:**

- `branch(entryIndex: number)` → `branch(entryId: string)`
- `getUserMessagesForBranching()` returns `{ entryId, text }` instead of `{ entryIndex, text }`
- `reset()` → `newSession(options?)` where options has optional `parentSession` for lineage tracking
- `newSession()` and `switchSession()` now return `Promise<boolean>` (false if cancelled by hook)
- New `navigateTree(targetId, options?)` for in-place tree navigation

**Hook integration:**

- New `sendHookMessage(message, triggerTurn?)` for hook message injection

**SessionManager API:**

- Method renames: `saveXXX()` → `appendXXX()` (e.g., `appendMessage`, `appendCompaction`)
- `branchInPlace()` → `branch()`
- `reset()` → `newSession(options?)` with optional `parentSession` for lineage tracking
- `createBranchedSessionFromEntries(entries, index)` → `createBranchedSession(leafId)`
- `SessionHeader.branchedFrom` → `SessionHeader.parentSession`
- `saveCompaction(entry)` → `appendCompaction(summary, firstKeptEntryId, tokensBefore, details?)`
- `getEntries()` now excludes the session header (use `getHeader()` separately)
- `getSessionFile()` returns `string | undefined` (undefined for in-memory sessions)
- New tree methods: `getTree()`, `getBranch()`, `getLeafId()`, `getLeafEntry()`, `getEntry()`, `getChildren()`, `getLabel()`
- New append methods: `appendCustomEntry()`, `appendCustomMessageEntry()`, `appendLabelChange()`
- New branch methods: `branch(entryId)`, `branchWithSummary()`

**ModelRegistry (new):**

`ModelRegistry` is a new class that manages model discovery and API key resolution. It combines built-in models with custom models from `models.json` and resolves API keys via `AuthStorage`.

```typescript
import {
  discoverAuthStorage,
  discoverModels,
} from "@draht/coding-agent";

const authStorage = discoverAuthStorage(); // ~/.pi/agent/auth.json
const modelRegistry = discoverModels(authStorage); // + ~/.pi/agent/models.json

// Get all models (built-in + custom)
const allModels = modelRegistry.getAll();

// Get only models with valid API keys
const available = await modelRegistry.getAvailable();

// Find specific model
const model = modelRegistry.find("anthropic", "claude-sonnet-4-20250514");

// Get API key for a model
const apiKey = await modelRegistry.getApiKey(model);
```

This replaces the old `resolveApiKey` callback pattern. Hooks and custom tools access it via `ctx.modelRegistry`.

**Renamed exports:**

- `messageTransformer` → `convertToLlm`
- `SessionContext` alias `LoadedSession` removed

See [docs/sdk.md](docs/sdk.md) and [examples/sdk/](examples/sdk/) for the current API.

### RPC Migration

**Session commands:**

- `reset` command → `new_session` command with optional `parentSession` field

**Branching commands:**

- `branch` command: `entryIndex` → `entryId`
- `get_branch_messages` response: `entryIndex` → `entryId`

**Type changes:**

- Messages are now `AgentMessage` (was `AppMessage`)
- `prompt` command: `attachments` field replaced with `images` field using `ImageContent` format

**Compaction events:**

- `auto_compaction_start` now includes `reason` field (`"threshold"` or `"overflow"`)
- `auto_compaction_end` now includes `willRetry` field
- `compact` response includes full `CompactionResult` (`summary`, `firstKeptEntryId`, `tokensBefore`, `details`)

See [docs/rpc.md](docs/rpc.md) for the current protocol.

### Structured Compaction

Compaction and branch summarization now use a structured output format:

- Clear sections: Goal, Progress, Key Information, File Operations
- File tracking: `readFiles` and `modifiedFiles` arrays in `details`, accumulated across compactions
- Conversations are serialized to text before summarization to prevent the model from "continuing" them

The `before_compact` and `before_tree` hook events allow custom compaction implementations. See [docs/compaction.md](docs/compaction.md).

### Interactive Mode

**`/tree` command:**

- Navigate the full session tree in-place
- Search by typing, page with ←/→
- Filter modes (Ctrl+O): default → no-tools → user-only → labeled-only → all
- Press `l` to label entries as bookmarks
- Selecting a branch switches context and optionally injects a summary of the abandoned branch

**Entry labels:**

- Bookmark any entry via `/tree` → select → `l`
- Labels appear in tree view and persist as `LabelEntry`

**Theme changes (breaking for custom themes):**

Custom themes must add these new color tokens or they will fail to load:

- `selectedBg`: background for selected/highlighted items in tree selector and other components
- `customMessageBg`: background for hook-injected messages (`CustomMessageEntry`)
- `customMessageText`: text color for hook messages
- `customMessageLabel`: label color for hook messages (the `[customType]` prefix)

Total color count increased from 46 to 50. See [docs/themes.md](docs/themes.md) for the full color list and copy values from the built-in dark/light themes.

**Settings:**

- `enabledModels`: allowlist models in `settings.json` (same format as `--models` CLI)

### Added

- `ctx.ui.setStatus(key, text)` for hooks to display persistent status text in the footer ([#385](https://github.com/draht-dev/draht/pull/385) by [@prateekmedia](https://github.com/prateekmedia))
- `ctx.ui.theme` getter for styling status text and other output with theme colors
- `/share` command to upload session as a secret GitHub gist and get a shareable URL via shittycodingagent.ai ([#380](https://github.com/draht-dev/draht/issues/380))
- HTML export now includes a tree visualization sidebar for navigating session branches ([#375](https://github.com/draht-dev/draht/issues/375))
- HTML export supports keyboard shortcuts: Ctrl+T to toggle thinking blocks, Ctrl+O to toggle tool outputs
- HTML export supports theme-configurable background colors via optional `export` section in theme JSON ([#387](https://github.com/draht-dev/draht/pull/387) by [@mitsuhiko](https://github.com/mitsuhiko))
- HTML export syntax highlighting now uses theme colors and matches TUI rendering
- **Snake game example hook**: Demonstrates `ui.custom()`, `registerCommand()`, and session persistence. See [examples/hooks/snake.ts](examples/hooks/snake.ts).
- **`thinkingText` theme token**: Configurable color for thinking block text. ([#366](https://github.com/draht-dev/draht/pull/366) by [@paulbettner](https://github.com/paulbettner))

### Changed

- **Entry IDs**: Session entries now use short 8-character hex IDs instead of full UUIDs
- **API key priority**: `ANTHROPIC_OAUTH_TOKEN` now takes precedence over `ANTHROPIC_API_KEY`
- HTML export template split into separate files (template.html, template.css, template.js) for easier maintenance

### Fixed

- HTML export now properly sanitizes user messages containing HTML tags like `<style>` that could break DOM rendering
- Crash when displaying bash output containing Unicode format characters like U+0600-U+0604 ([#372](https://github.com/draht-dev/draht/pull/372) by [@HACKE-RC](https://github.com/HACKE-RC))
- **Footer shows full session stats**: Token usage and cost now include all messages, not just those after compaction. ([#322](https://github.com/draht-dev/draht/issues/322))
- **Status messages spam chat log**: Rapidly changing settings (e.g., thinking level via Shift+Tab) would add multiple status lines. Sequential status updates now coalesce into a single line. ([#365](https://github.com/draht-dev/draht/pull/365) by [@paulbettner](https://github.com/paulbettner))
- **Toggling thinking blocks during streaming shows nothing**: Pressing Ctrl+T while streaming would hide the current message until streaming completed.
- **Resuming session resets thinking level to off**: Initial model and thinking level were not saved to session file, causing `--resume`/`--continue` to default to `off`. ([#342](https://github.com/draht-dev/draht/issues/342) by [@aliou](https://github.com/aliou))
- **Hook `tool_result` event ignores errors from custom tools**: The `tool_result` hook event was never emitted when tools threw errors, and always had `isError: false` for successful executions. Now emits the event with correct `isError` value in both success and error cases. ([#374](https://github.com/draht-dev/draht/issues/374) by [@nicobailon](https://github.com/nicobailon))
- **Edit tool fails on Windows due to CRLF line endings**: Files with CRLF line endings now match correctly when LLMs send LF-only text. Line endings are normalized before matching and restored to original style on write. ([#355](https://github.com/draht-dev/draht/issues/355) by [@Pratham-Dubey](https://github.com/Pratham-Dubey))
- **Edit tool fails on files with UTF-8 BOM**: Files with UTF-8 BOM marker could cause "text not found" errors since the LLM doesn't include the invisible BOM character. BOM is now stripped before matching and restored on write. ([#394](https://github.com/draht-dev/draht/pull/394) by [@prathamdby](https://github.com/prathamdby))
- **Use bash instead of sh on Unix**: Fixed shell commands using `/bin/sh` instead of `/bin/bash` on Unix systems. ([#328](https://github.com/draht-dev/draht/pull/328) by [@dnouri](https://github.com/dnouri))
- **OAuth login URL clickable**: Made OAuth login URLs clickable in terminal. ([#349](https://github.com/draht-dev/draht/pull/349) by [@Cursivez](https://github.com/Cursivez))
- **Improved error messages**: Better error messages when `apiKey` or `model` are missing. ([#346](https://github.com/draht-dev/draht/pull/346) by [@ronyrus](https://github.com/ronyrus))
- **Session file validation**: `findMostRecentSession()` now validates session headers before returning, preventing non-session JSONL files from being loaded
- **Compaction error handling**: `generateSummary()` and `generateTurnPrefixSummary()` now throw on LLM errors instead of returning empty strings
- **Compaction with branched sessions**: Fixed compaction incorrectly including entries from abandoned branches, causing token overflow errors. Compaction now uses `sessionManager.getPath()` to work only on the current branch path, eliminating 80+ lines of duplicate entry collection logic between `prepareCompaction()` and `compact()`
- **enabledModels glob patterns**: `--models` and `enabledModels` now support glob patterns like `github-copilot/*` or `*sonnet*`. Previously, patterns were only matched literally or via substring search. ([#337](https://github.com/draht-dev/draht/issues/337))

## [0.30.2] - 2025-12-26

### Changed

- **Consolidated migrations**: Moved auth migration from `AuthStorage.migrateLegacy()` to new `migrations.ts` module.

## [0.30.1] - 2025-12-26

### Fixed

- **Sessions saved to wrong directory**: In v0.30.0, sessions were being saved to `~/.pi/agent/` instead of `~/.pi/agent/sessions/<encoded-cwd>/`, breaking `--resume` and `/resume`. Misplaced sessions are automatically migrated on startup. ([#320](https://github.com/draht-dev/draht/issues/320) by [@aliou](https://github.com/aliou))
- **Custom system prompts missing context**: When using a custom system prompt string, project context files (AGENTS.md), skills, date/time, and working directory were not appended. ([#321](https://github.com/draht-dev/draht/issues/321))

## [0.30.0] - 2025-12-25

### Breaking Changes

- **SessionManager API**: The second parameter of `create()`, `continueRecent()`, and `list()` changed from `agentDir` to `sessionDir`. When provided, it specifies the session directory directly (no cwd encoding). When omitted, uses default (`~/.pi/agent/sessions/<encoded-cwd>/`). `open()` no longer takes `agentDir`. ([#313](https://github.com/draht-dev/draht/pull/313))

### Added

- **`--session-dir` flag**: Use a custom directory for sessions instead of the default `~/.pi/agent/sessions/<encoded-cwd>/`. Works with `-c` (continue) and `-r` (resume) flags. ([#313](https://github.com/draht-dev/draht/pull/313) by [@scutifer](https://github.com/scutifer))
- **Reverse model cycling and model selector**: Shift+Ctrl+P cycles models backward, Ctrl+L opens model selector (retaining text in editor). ([#315](https://github.com/draht-dev/draht/pull/315) by [@mitsuhiko](https://github.com/mitsuhiko))

## [0.29.1] - 2025-12-25

### Added

- **Automatic custom system prompt loading**: Pi now auto-loads `SYSTEM.md` files to replace the default system prompt. Project-local `.pi/SYSTEM.md` takes precedence over global `~/.pi/agent/SYSTEM.md`. CLI `--system-prompt` flag overrides both. ([#309](https://github.com/draht-dev/draht/issues/309))
- **Unified `/settings` command**: New settings menu consolidating thinking level, theme, queue mode, auto-compact, show images, hide thinking, and collapse changelog. Replaces individual `/thinking`, `/queue`, `/theme`, `/autocompact`, and `/show-images` commands. ([#310](https://github.com/draht-dev/draht/issues/310))

### Fixed

- **Custom tools/hooks with typebox subpath imports**: Fixed jiti alias for `@sinclair/typebox` to point to package root instead of entry file, allowing imports like `@sinclair/typebox/compiler` to resolve correctly. ([#311](https://github.com/draht-dev/draht/issues/311) by [@kim0](https://github.com/kim0))

## [0.29.0] - 2025-12-25

### Breaking Changes

- **Renamed `/clear` to `/new`**: The command to start a fresh session is now `/new`. Hook event reasons `before_clear`/`clear` are now `before_new`/`new`. Merry Christmas [@mitsuhiko](https://github.com/mitsuhiko)! ([#305](https://github.com/draht-dev/draht/pull/305))

### Added

- **Auto-space before pasted file paths**: When pasting a file path (starting with `/`, `~`, or `.`) after a word character, a space is automatically prepended. ([#307](https://github.com/draht-dev/draht/pull/307) by [@mitsuhiko](https://github.com/mitsuhiko))
- **Word navigation in input fields**: Added Ctrl+Left/Right and Alt+Left/Right for word-by-word cursor movement. ([#306](https://github.com/draht-dev/draht/pull/306) by [@kim0](https://github.com/kim0))
- **Full Unicode input**: Input fields now accept Unicode characters beyond ASCII. ([#306](https://github.com/draht-dev/draht/pull/306) by [@kim0](https://github.com/kim0))

### Fixed

- **Readline-style Ctrl+W**: Now skips trailing whitespace before deleting the preceding word, matching standard readline behavior. ([#306](https://github.com/draht-dev/draht/pull/306) by [@kim0](https://github.com/kim0))

## [0.28.0] - 2025-12-25

### Changed

- **Credential storage refactored**: API keys and OAuth tokens are now stored in `~/.pi/agent/auth.json` instead of `oauth.json` and `settings.json`. Existing credentials are automatically migrated on first run. ([#296](https://github.com/draht-dev/draht/issues/296))

- **SDK API changes** ([#296](https://github.com/draht-dev/draht/issues/296)):

  - Added `AuthStorage` class for credential management (API keys and OAuth tokens)
  - Added `ModelRegistry` class for model discovery and API key resolution
  - Added `discoverAuthStorage()` and `discoverModels()` discovery functions
  - `createAgentSession()` now accepts `authStorage` and `modelRegistry` options
  - Removed `configureOAuthStorage()`, `defaultGetApiKey()`, `findModel()`, `discoverAvailableModels()`
  - Removed `getApiKey` callback option (use `AuthStorage.setRuntimeApiKey()` for runtime overrides)
  - Use `getModel()` from `@draht/ai` for built-in models, `modelRegistry.find()` for custom models + built-in models
  - See updated [SDK documentation](docs/sdk.md) and [README](README.md)

- **Settings changes**: Removed `apiKeys` from `settings.json`. Use `auth.json` instead. ([#296](https://github.com/draht-dev/draht/issues/296))

### Fixed

- **Duplicate skill warnings for symlinks**: Skills loaded via symlinks pointing to the same file are now silently deduplicated instead of showing name collision warnings. ([#304](https://github.com/draht-dev/draht/pull/304) by [@mitsuhiko](https://github.com/mitsuhiko))

## [0.27.9] - 2025-12-24

### Fixed

- **Model selector and --list-models with settings.json API keys**: Models with API keys configured in settings.json (but not in environment variables) now properly appear in the /model selector and `--list-models` output. ([#295](https://github.com/draht-dev/draht/issues/295))

## [0.27.8] - 2025-12-24

### Fixed

- **API key priority**: OAuth tokens now take priority over settings.json API keys. Previously, an API key in settings.json would trump OAuth, causing users logged in with a plan (unlimited tokens) to be billed via PAYG instead.

## [0.27.7] - 2025-12-24

### Fixed

- **Thinking tag leakage**: Fixed Claude mimicking literal `</thinking>` tags in responses. Unsigned thinking blocks (from aborted streams) are now converted to plain text without `<thinking>` tags. The TUI still displays them as thinking blocks. ([#302](https://github.com/draht-dev/draht/pull/302) by [@nicobailon](https://github.com/nicobailon))

## [0.27.6] - 2025-12-24

### Added

- **Compaction hook improvements**: The `before_compact` session event now includes:

  - `previousSummary`: Summary from the last compaction (if any), so hooks can preserve accumulated context
  - `messagesToKeep`: Messages that will be kept after the summary (recent turns), in addition to `messagesToSummarize`
  - `resolveApiKey`: Function to resolve API keys for any model (checks settings, OAuth, env vars)
  - Removed `apiKey` string in favor of `resolveApiKey` for more flexibility

- **SessionManager API cleanup**:
  - Renamed `loadSessionFromEntries()` to `buildSessionContext()` (builds LLM context from entries, handling compaction)
  - Renamed `loadEntries()` to `getEntries()` (returns defensive copy of all session entries)
  - Added `buildSessionContext()` method to SessionManager

## [0.27.5] - 2025-12-24

### Added

- **HTML export syntax highlighting**: Code blocks in markdown and tool outputs (read, write) now have syntax highlighting using highlight.js with theme-aware colors matching the TUI.
- **HTML export improvements**: Render markdown server-side using marked (tables, headings, code blocks, etc.), honor user's chosen theme (light/dark), add image rendering for user messages, and style code blocks with TUI-like language markers. ([@scutifer](https://github.com/scutifer))

### Fixed

- **Ghostty inline images in tmux**: Fixed terminal detection for Ghostty when running inside tmux by checking `GHOSTTY_RESOURCES_DIR` env var. ([#299](https://github.com/draht-dev/draht/pull/299) by [@nicobailon](https://github.com/nicobailon))

## [0.27.4] - 2025-12-24

### Fixed

- **Symlinked skill directories**: Skills in symlinked directories (e.g., `~/.pi/agent/skills/my-skills -> /path/to/skills`) are now correctly discovered and loaded.

## [0.27.3] - 2025-12-24

### Added

- **API keys in settings.json**: Store API keys in `~/.pi/agent/settings.json` under the `apiKeys` field (e.g., `{ "apiKeys": { "anthropic": "sk-..." } }`). Settings keys take priority over environment variables. ([#295](https://github.com/draht-dev/draht/issues/295))

### Fixed

- **Allow startup without API keys**: Interactive mode no longer throws when no API keys are configured. Users can now start the agent and use `/login` to authenticate. ([#288](https://github.com/draht-dev/draht/issues/288))
- **`--system-prompt` file path support**: The `--system-prompt` argument now correctly resolves file paths (like `--append-system-prompt` already did). ([#287](https://github.com/draht-dev/draht/pull/287) by [@scutifer](https://github.com/scutifer))

## [0.27.2] - 2025-12-23

### Added

- **Skip conversation restore on branch**: Hooks can return `{ skipConversationRestore: true }` from `before_branch` to create the branched session file without restoring conversation messages. Useful for checkpoint hooks that restore files separately. ([#286](https://github.com/draht-dev/draht/pull/286) by [@nicobarray](https://github.com/nicobarray))

## [0.27.1] - 2025-12-22

### Fixed

- **Skill discovery performance**: Skip `node_modules` directories when recursively scanning for skills. Fixes ~60ms startup delay when skill directories contain npm dependencies.

### Added

- **Startup timing instrumentation**: Set `PI_TIMING=1` to see startup performance breakdown (interactive mode only).

## [0.27.0] - 2025-12-22

### Breaking

- **Session hooks API redesign**: Merged `branch` event into `session` event. `BranchEvent`, `BranchEventResult` types and `pi.on("branch", ...)` removed. Use `pi.on("session", ...)` with `reason: "before_branch" | "branch"` instead. `AgentSession.branch()` returns `{ cancelled }` instead of `{ skipped }`. `AgentSession.reset()` and `switchSession()` now return `boolean` (false if cancelled by hook). RPC commands `reset`, `switch_session`, and `branch` now include `cancelled` in response data. ([#278](https://github.com/draht-dev/draht/issues/278))

### Added

- **Session lifecycle hooks**: Added `before_*` variants (`before_switch`, `before_clear`, `before_branch`) that fire before actions and can be cancelled with `{ cancel: true }`. Added `shutdown` reason for graceful exit handling. ([#278](https://github.com/draht-dev/draht/issues/278))

### Fixed

- **File tab completion display**: File paths no longer get cut off early. Folders now show trailing `/` and removed redundant "directory"/"file" labels to maximize horizontal space. ([#280](https://github.com/draht-dev/draht/issues/280))

- **Bash tool visual line truncation**: Fixed bash tool output in collapsed mode to use visual line counting (accounting for line wrapping) instead of logical line counting. Now consistent with bash-execution.ts behavior. Extracted shared `truncateToVisualLines` utility. ([#275](https://github.com/draht-dev/draht/issues/275))

## [0.26.1] - 2025-12-22

### Fixed

- **SDK tools respect cwd**: Core tools (bash, read, edit, write, grep, find, ls) now properly use the `cwd` option from `createAgentSession()`. Added tool factory functions (`createBashTool`, `createReadTool`, etc.) for SDK users who specify custom `cwd` with explicit tools. ([#279](https://github.com/draht-dev/draht/issues/279))

## [0.26.0] - 2025-12-22

### Added

- **SDK for programmatic usage**: New `createAgentSession()` factory with full control over model, tools, hooks, skills, session persistence, and settings. Philosophy: "omit to discover, provide to override". Includes 12 examples and comprehensive documentation. ([#272](https://github.com/draht-dev/draht/issues/272))

- **Project-specific settings**: Settings now load from both `~/.pi/agent/settings.json` (global) and `<cwd>/.pi/settings.json` (project). Project settings override global with deep merge for nested objects. Project settings are read-only (for version control). ([#276](https://github.com/draht-dev/draht/pull/276))

- **SettingsManager static factories**: `SettingsManager.create(cwd?, agentDir?)` for file-based settings, `SettingsManager.inMemory(settings?)` for testing. Added `applyOverrides()` for programmatic overrides.

- **SessionManager static factories**: `SessionManager.create()`, `SessionManager.open()`, `SessionManager.continueRecent()`, `SessionManager.inMemory()`, `SessionManager.list()` for flexible session management.

## [0.25.4] - 2025-12-22

### Fixed

- **Syntax highlighting stderr spam**: Fixed cli-highlight logging errors to stderr when markdown contains malformed code fences (e.g., missing newlines around closing backticks). Now validates language identifiers before highlighting and falls back silently to plain text. ([#274](https://github.com/draht-dev/draht/issues/274))

## [0.25.3] - 2025-12-21

### Added

- **Gemini 3 preview models**: Added `gemini-3-pro-preview` and `gemini-3-flash-preview` to the google-gemini-cli provider. ([#264](https://github.com/draht-dev/draht/pull/264) by [@LukeFost](https://github.com/LukeFost))

- **External editor support**: Press `Ctrl+G` to edit your message in an external editor. Uses `$VISUAL` or `$EDITOR` environment variable. On successful save, the message is replaced; on cancel, the original is kept. ([#266](https://github.com/draht-dev/draht/pull/266) by [@aliou](https://github.com/aliou))

- **Process suspension**: Press `Ctrl+Z` to suspend pi and return to the shell. Resume with `fg` as usual. ([#267](https://github.com/draht-dev/draht/pull/267) by [@aliou](https://github.com/aliou))

- **Configurable skills directories**: Added granular control over skill sources with `enableCodexUser`, `enableClaudeUser`, `enableClaudeProject`, `enablePiUser`, `enablePiProject` toggles, plus `customDirectories` and `ignoredSkills` settings. ([#269](https://github.com/draht-dev/draht/pull/269) by [@nicobailon](https://github.com/nicobailon))

- **Skills CLI filtering**: Added `--skills <patterns>` flag for filtering skills with glob patterns. Also added `includeSkills` setting and glob pattern support for `ignoredSkills`. ([#268](https://github.com/draht-dev/draht/issues/268))

## [0.25.2] - 2025-12-21

### Fixed

- **Image shifting in tool output**: Fixed an issue where images in tool output would shift down (due to accumulating spacers) each time the tool output was expanded or collapsed via Ctrl+O.

## [0.25.1] - 2025-12-21

### Fixed

- **Gemini image reading broken**: Fixed the `read` tool returning images causing flaky/broken responses with Gemini models. Images in tool results are now properly formatted per the Gemini API spec.

- **Tab completion for absolute paths**: Fixed tab completion producing `//tmp` instead of `/tmp/`. Also fixed symlinks to directories (like `/tmp`) not getting a trailing slash, which prevented continuing to tab through subdirectories.

## [0.25.0] - 2025-12-20

### Added

- **Interruptible tool execution**: Queuing a message while tools are executing now interrupts the current tool batch. Remaining tools are skipped with an error result, and your queued message is processed immediately. Useful for redirecting the agent mid-task. ([#259](https://github.com/draht-dev/draht/pull/259) by [@steipete](https://github.com/steipete))

- **Google Gemini CLI OAuth provider**: Access Gemini 2.0/2.5 models for free via Google Cloud Code Assist. Login with `/login` and select "Google Gemini CLI". Uses your Google account with rate limits.

- **Google Antigravity OAuth provider**: Access Gemini 3, Claude (sonnet/opus thinking models), and GPT-OSS models for free via Google's Antigravity sandbox. Login with `/login` and select "Antigravity". Uses your Google account with rate limits.

### Changed

- **Model selector respects --models scope**: The `/model` command now only shows models specified via `--models` flag when that flag is used, instead of showing all available models. This prevents accidentally selecting models from unintended providers. ([#255](https://github.com/draht-dev/draht/issues/255))

### Fixed

- **Connection errors not retried**: Added "connection error" to the list of retryable errors so Anthropic connection drops trigger auto-retry instead of silently failing. ([#252](https://github.com/draht-dev/draht/issues/252))

- **Thinking level not clamped on model switch**: Fixed TUI showing xhigh thinking level after switching to a model that doesn't support it. Thinking level is now automatically clamped to model capabilities. ([#253](https://github.com/draht-dev/draht/issues/253))

- **Cross-model thinking handoff**: Fixed error when switching between models with different thinking signature formats (e.g., GPT-OSS to Claude thinking models via Antigravity). Thinking blocks without signatures are now converted to text with `<thinking>` delimiters.

## [0.24.5] - 2025-12-20

### Fixed

- **Input buffering in iTerm2**: Fixed Ctrl+C, Ctrl+D, and other keys requiring multiple presses in iTerm2. The cell size query response parser was incorrectly holding back keyboard input.

## [0.24.4] - 2025-12-20

### Fixed

- **Arrow keys and Enter in selector components**: Fixed arrow keys and Enter not working in model selector, session selector, OAuth selector, and other selector components when Caps Lock or Num Lock is enabled. ([#243](https://github.com/draht-dev/draht/issues/243))

## [0.24.3] - 2025-12-19

### Fixed

- **Footer overflow on narrow terminals**: Fixed footer path display exceeding terminal width when resizing to very narrow widths, causing rendering crashes. /arminsayshi

## [0.24.2] - 2025-12-20

### Fixed

- **More Kitty keyboard protocol fixes**: Fixed Backspace, Enter, Home, End, and Delete keys not working with Caps Lock enabled. The initial fix in 0.24.1 missed several key handlers that were still using raw byte detection. Now all key handlers use the helper functions that properly mask out lock key bits. ([#243](https://github.com/draht-dev/draht/issues/243))

## [0.24.1] - 2025-12-19

### Added

- **OAuth and model config exports**: Scripts using `AgentSession` directly can now import `getAvailableModels`, `getApiKeyForModel`, `findModel`, `login`, `logout`, and `getOAuthProviders` from `@draht/coding-agent` to reuse OAuth token storage and model resolution. ([#245](https://github.com/draht-dev/draht/issues/245))

- **xhigh thinking level for gpt-5.2 models**: The thinking level selector and shift+tab cycling now show xhigh option for gpt-5.2 and gpt-5.2-codex models (in addition to gpt-5.1-codex-max). ([#236](https://github.com/draht-dev/draht/pull/236) by [@theBucky](https://github.com/theBucky))

### Fixed

- **Hooks wrap custom tools**: Custom tools are now executed through the hook wrapper, so `tool_call`/`tool_result` hooks can observe, block, and modify custom tool executions (consistent with hook type docs). ([#248](https://github.com/draht-dev/draht/pull/248) by [@nicobailon](https://github.com/nicobailon))

- **Hook onUpdate callback forwarding**: The `onUpdate` callback is now correctly forwarded through the hook wrapper, fixing custom tool progress updates. ([#238](https://github.com/draht-dev/draht/pull/238) by [@nicobailon](https://github.com/nicobailon))

- **Terminal cleanup on Ctrl+C in session selector**: Fixed terminal not being properly restored when pressing Ctrl+C in the session selector. ([#247](https://github.com/draht-dev/draht/pull/247) by [@aliou](https://github.com/aliou))

- **OpenRouter models with colons in IDs**: Fixed parsing of OpenRouter model IDs that contain colons (e.g., `openrouter:meta-llama/llama-4-scout:free`). ([#242](https://github.com/draht-dev/draht/pull/242) by [@aliou](https://github.com/aliou))

- **Global AGENTS.md loaded twice**: Fixed global AGENTS.md being loaded twice when present in both `~/.pi/agent/` and the current directory. ([#239](https://github.com/draht-dev/draht/pull/239) by [@aliou](https://github.com/aliou))

- **Kitty keyboard protocol on Linux**: Fixed keyboard input not working in Ghostty on Linux when Num Lock is enabled. The Kitty protocol includes Caps Lock and Num Lock state in modifier values, which broke key detection. Now correctly masks out lock key bits when matching keyboard shortcuts. ([#243](https://github.com/draht-dev/draht/issues/243))

- **Emoji deletion and cursor movement**: Backspace, Delete, and arrow keys now correctly handle multi-codepoint characters like emojis. Previously, deleting an emoji would leave partial bytes, corrupting the editor state. ([#240](https://github.com/draht-dev/draht/issues/240))

## [0.24.0] - 2025-12-19

### Added

- **Subagent orchestration example**: Added comprehensive custom tool example for spawning and orchestrating sub-agents with isolated context windows. Includes scout/planner/reviewer/worker agents and workflow commands for multi-agent pipelines. ([#215](https://github.com/draht-dev/draht/pull/215) by [@nicobailon](https://github.com/nicobailon))

- **`getMarkdownTheme()` export**: Custom tools can now import `getMarkdownTheme()` from `@draht/coding-agent` to use the same markdown styling as the main UI.

- **`pi.exec()` signal and timeout support**: Custom tools and hooks can now pass `{ signal, timeout }` options to `pi.exec()` for cancellation and timeout handling. The result includes a `killed` flag when the process was terminated.

- **Kitty keyboard protocol support**: Shift+Enter, Alt+Enter, Shift+Tab, Ctrl+D, and all Ctrl+key combinations now work in Ghostty, Kitty, WezTerm, and other modern terminals. ([#225](https://github.com/draht-dev/draht/pull/225) by [@kim0](https://github.com/kim0))

- **Dynamic API key refresh**: OAuth tokens (GitHub Copilot, Anthropic OAuth) are now refreshed before each LLM call, preventing failures in long-running agent loops where tokens expire mid-session. ([#223](https://github.com/draht-dev/draht/pull/223) by [@kim0](https://github.com/kim0))

- **`/hotkeys` command**: Shows all keyboard shortcuts in a formatted table.

- **Markdown table borders**: Tables now render with proper top and bottom borders.

### Changed

- **Subagent example improvements**: Parallel mode now streams updates from all tasks. Chain mode shows all completed steps during streaming. Expanded view uses proper markdown rendering with syntax highlighting. Usage footer shows turn count.

- **Skills standard compliance**: Skills now adhere to the [Agent Skills standard](https://agentskills.io/specification). Validates name (must match parent directory, lowercase, max 64 chars), description (required, max 1024 chars), and frontmatter fields. Warns on violations but remains lenient. Prompt format changed to XML structure. Removed `{baseDir}` placeholder in favor of relative paths. ([#231](https://github.com/draht-dev/draht/issues/231))

### Fixed

- **JSON mode stdout flush**: Fixed race condition where `pi --mode json` could exit before all output was written to stdout, causing consumers to miss final events.

- **Symlinked tools, hooks, and slash commands**: Discovery now correctly follows symlinks when scanning for custom tools, hooks, and slash commands. ([#219](https://github.com/draht-dev/draht/pull/219), [#232](https://github.com/draht-dev/draht/pull/232) by [@aliou](https://github.com/aliou))

### Breaking Changes

- **Custom tools now require `index.ts` entry point**: Auto-discovered custom tools must be in a subdirectory with an `index.ts` file. The old pattern `~/.pi/agent/tools/mytool.ts` must become `~/.pi/agent/tools/mytool/index.ts`. This allows multi-file tools to import helper modules. Explicit paths via `--tool` or `settings.json` still work with any `.ts` file.

- **Hook `tool_result` event restructured**: The `ToolResultEvent` now exposes full tool result data instead of just text. ([#233](https://github.com/draht-dev/draht/pull/233))
  - Removed: `result: string` field
  - Added: `content: (TextContent | ImageContent)[]` - full content array
  - Added: `details: unknown` - tool-specific details (typed per tool via discriminated union on `toolName`)
  - `ToolResultEventResult.result` renamed to `ToolResultEventResult.text` (removed), use `content` instead
  - Hook handlers returning `{ result: "..." }` must change to `{ content: [{ type: "text", text: "..." }] }`
  - Built-in tool details types exported: `BashToolDetails`, `ReadToolDetails`, `GrepToolDetails`, `FindToolDetails`, `LsToolDetails`, `TruncationResult`
  - Type guards exported for narrowing: `isBashToolResult`, `isReadToolResult`, `isEditToolResult`, `isWriteToolResult`, `isGrepToolResult`, `isFindToolResult`, `isLsToolResult`

## [0.23.4] - 2025-12-18

### Added

- **Syntax highlighting**: Added syntax highlighting for markdown code blocks, read tool output, and write tool content. Uses cli-highlight with theme-aware color mapping and VS Code-style syntax colors. ([#214](https://github.com/draht-dev/draht/pull/214) by [@svkozak](https://github.com/svkozak))

- **Intra-line diff highlighting**: Edit tool now shows word-level changes with inverse highlighting when a single line is modified. Multi-line changes show all removed lines first, then all added lines.

### Fixed

- **Gemini tool result format**: Fixed tool result format for Gemini 3 Flash Preview which strictly requires `{ output: value }` for success and `{ error: value }` for errors. Previous format using `{ result, isError }` was rejected by newer Gemini models. ([#213](https://github.com/draht-dev/draht/issues/213), [#220](https://github.com/draht-dev/draht/pull/220))

- **Google baseUrl configuration**: Google provider now respects `baseUrl` configuration for custom endpoints or API proxies. ([#216](https://github.com/draht-dev/draht/issues/216), [#221](https://github.com/draht-dev/draht/pull/221) by [@theBucky](https://github.com/theBucky))

- **Google provider FinishReason**: Added handling for new `IMAGE_RECITATION` and `IMAGE_OTHER` finish reasons. Upgraded @google/genai to 1.34.0.

## [0.23.3] - 2025-12-17

### Fixed

- Check for compaction before submitting user prompt, not just after agent turn ends. This catches cases where user aborts mid-response and context is already near the limit.

### Changed

- Improved system prompt documentation section with clearer pointers to specific doc files for custom models, themes, skills, hooks, custom tools, and RPC.

- Cleaned up documentation:

  - `theme.md`: Added missing color tokens (`thinkingXhigh`, `bashMode`)
  - `skills.md`: Rewrote with better framing and examples
  - `hooks.md`: Fixed timeout/error handling docs, added import aliases section
  - `custom-tools.md`: Added intro with use cases and comparison table
  - `rpc.md`: Added missing `hook_error` event documentation
  - `README.md`: Complete settings table, condensed philosophy section, standardized OAuth docs

- Hooks loader now supports same import aliases as custom tools (`@sinclair/typebox`, `@draht/ai`, `@draht/tui`, `@draht/coding-agent`).

### Breaking Changes

- **Hooks**: `turn_end` event's `toolResults` type changed from `AppMessage[]` to `ToolResultMessage[]`. If you have hooks that handle `turn_end` events and explicitly type the results, update your type annotations.

## [0.23.2] - 2025-12-17

### Fixed

- Fixed Claude models via GitHub Copilot re-answering all previous prompts in multi-turn conversations. The issue was that assistant message content was sent as an array instead of a string, which Copilot's Claude adapter misinterpreted. Also added missing `Openai-Intent: conversation-edits` header and fixed `X-Initiator` logic to check for any assistant/tool message in history. ([#209](https://github.com/draht-dev/draht/issues/209))

- Detect image MIME type via file magic (read tool and `@file` attachments), not filename extension.

- Fixed markdown tables overflowing terminal width. Tables now wrap cell contents to fit available width instead of breaking borders mid-row. ([#206](https://github.com/draht-dev/draht/pull/206) by [@kim0](https://github.com/kim0))

## [0.23.1] - 2025-12-17

### Fixed

- Fixed TUI performance regression caused by Box component lacking render caching. Built-in tools now use Text directly (like v0.22.5), and Box has proper caching for custom tool rendering.

- Fixed custom tools failing to load from `~/.pi/agent/tools/` when pi is installed globally. Module imports (`@sinclair/typebox`, `@draht/tui`, `@draht/ai`) are now resolved via aliases.

## [0.23.0] - 2025-12-17

### Added

- **Custom tools**: Extend pi with custom tools written in TypeScript. Tools can provide custom TUI rendering, interact with users via `pi.ui` (select, confirm, input, notify), and maintain state across sessions via `onSession` callback. See [docs/custom-tools.md](docs/custom-tools.md) and [examples/custom-tools/](examples/custom-tools/). ([#190](https://github.com/draht-dev/draht/issues/190))

- **Hook and tool examples**: Added `examples/hooks/` and `examples/custom-tools/` with working examples. Examples are now bundled in npm and binary releases.

### Breaking Changes

- **Hooks**: Replaced `session_start` and `session_switch` events with unified `session` event. Use `event.reason` (`"start" | "switch" | "clear"`) to distinguish. Event now includes `entries` array for state reconstruction.

## [0.22.5] - 2025-12-17

### Fixed

- Fixed `--session` flag not saving sessions in print mode (`-p`). The session manager was never receiving events because no subscriber was attached.

## [0.22.4] - 2025-12-17

### Added

- `--list-models [search]` CLI flag to list available models with optional fuzzy search. Shows provider, model ID, context window, max output, thinking support, and image support. Only lists models with configured API keys. ([#203](https://github.com/draht-dev/draht/issues/203))

### Fixed

- Fixed tool execution showing green (success) background while still running. Now correctly shows gray (pending) background until the tool completes.

## [0.22.3] - 2025-12-16

### Added

- **Streaming bash output**: Bash tool now streams output in real-time during execution. The TUI displays live progress with the last 5 lines visible (expandable with ctrl+o). ([#44](https://github.com/draht-dev/draht/issues/44))

### Changed

- **Tool output display**: When collapsed, tool output now shows the last N lines instead of the first N lines, making streaming output more useful.

- Updated `@draht/ai` with X-Initiator header support for GitHub Copilot, ensuring agent calls are not deducted from quota. ([#200](https://github.com/draht-dev/draht/pull/200) by [@kim0](https://github.com/kim0))

### Fixed

- Fixed editor text being cleared during compaction. Text typed while compaction is running is now preserved. ([#179](https://github.com/draht-dev/draht/issues/179))
- Improved RGB to 256-color mapping for terminals without truecolor support. Now correctly uses grayscale ramp for neutral colors and preserves semantic tints (green for success, red for error, blue for pending) instead of mapping everything to wrong cube colors.
- `/think off` now actually disables thinking for all providers. Previously, providers like Gemini with "dynamic thinking" enabled by default would still use thinking even when turned off. ([#180](https://github.com/draht-dev/draht/pull/180) by [@markusylisiurunen](https://github.com/markusylisiurunen))

## [0.22.2] - 2025-12-15

### Changed

- Updated `@draht/ai` with interleaved thinking enabled by default for Anthropic Claude 4 models.

## [0.22.1] - 2025-12-15

_Dedicated to Peter's shoulder ([@steipete](https://twitter.com/steipete))_

### Changed

- Updated `@draht/ai` with interleaved thinking support for Anthropic models.

## [0.22.0] - 2025-12-15

### Added

- **GitHub Copilot support**: Use GitHub Copilot models via OAuth login (`/login` -> "GitHub Copilot"). Supports both github.com and GitHub Enterprise. Models are sourced from models.dev and include Claude, GPT, Gemini, Grok, and more. All models are automatically enabled after login. ([#191](https://github.com/draht-dev/draht/pull/191) by [@cau1k](https://github.com/cau1k))

### Fixed

- Model selector fuzzy search now matches against provider name (not just model ID) and supports space-separated tokens where all tokens must match

## [0.21.0] - 2025-12-14

### Added

- **Inline image rendering**: Terminals supporting Kitty graphics protocol (Kitty, Ghostty, WezTerm) or iTerm2 inline images now render images inline in tool output. Aspect ratio is preserved by querying terminal cell dimensions on startup. Toggle with `/show-images` command or `terminal.showImages` setting. Falls back to text placeholder on unsupported terminals or when disabled. ([#177](https://github.com/draht-dev/draht/pull/177) by [@nicobailon](https://github.com/nicobailon))

- **Gemini 3 Pro thinking levels**: Thinking level selector now works with Gemini 3 Pro models. Minimal/low map to Google's LOW, medium/high map to Google's HIGH. ([#176](https://github.com/draht-dev/draht/pull/176) by [@markusylisiurunen](https://github.com/markusylisiurunen))

### Fixed

- Fixed read tool failing on macOS screenshot filenames due to Unicode Narrow No-Break Space (U+202F) in timestamp. Added fallback to try macOS variant paths and consolidated duplicate expandPath functions into shared path-utils.ts. ([#181](https://github.com/draht-dev/draht/pull/181) by [@nicobailon](https://github.com/nicobailon))

- Fixed double blank lines rendering after markdown code blocks ([#173](https://github.com/draht-dev/draht/pull/173) by [@markusylisiurunen](https://github.com/markusylisiurunen))

## [0.20.1] - 2025-12-13

### Added

- **Exported skills API**: `loadSkillsFromDir`, `formatSkillsForPrompt`, and related types are now exported for use by other packages (e.g., mom).

## [0.20.0] - 2025-12-13

### Breaking Changes

- **Pi skills now use `SKILL.md` convention**: Pi skills must now be named `SKILL.md` inside a directory, matching Codex CLI format. Previously any `*.md` file was treated as a skill. Migrate by renaming `~/.pi/agent/skills/foo.md` to `~/.pi/agent/skills/foo/SKILL.md`.

### Added

- Display loaded skills on startup in interactive mode

## [0.19.1] - 2025-12-12

### Fixed

- Documentation: Added skills system documentation to README (setup, usage, CLI flags, settings)

## [0.19.0] - 2025-12-12

### Added

- **Skills system**: Auto-discover and load instruction files on-demand. Supports Claude Code (`~/.claude/skills/*/SKILL.md`), Codex CLI (`~/.codex/skills/`), and Pi-native formats (`~/.pi/agent/skills/`, `.pi/skills/`). Skills are listed in system prompt with descriptions, agent loads them via read tool when needed. Supports `{baseDir}` placeholder. Disable with `--no-skills` or `skills.enabled: false` in settings. ([#169](https://github.com/draht-dev/draht/issues/169))

- **Version flag**: Added `--version` / `-v` flag to display the current version and exit. ([#170](https://github.com/draht-dev/draht/pull/170))

## [0.18.2] - 2025-12-11

### Added

- **Auto-retry on transient errors**: Automatically retries requests when providers return overloaded, rate limit, or server errors (429, 500, 502, 503, 504). Uses exponential backoff (2s, 4s, 8s). Shows retry status in TUI with option to cancel via Escape. Configurable in `settings.json` via `retry.enabled`, `retry.maxRetries`, `retry.baseDelayMs`. RPC mode emits `auto_retry_start` and `auto_retry_end` events. ([#157](https://github.com/draht-dev/draht/issues/157))

- **HTML export line numbers**: Read tool calls in HTML exports now display line number ranges (e.g., `file.txt:10-20`) when offset/limit parameters are used, matching the TUI display format. Line numbers appear in yellow color for better visibility. ([#166](https://github.com/draht-dev/draht/issues/166))

### Fixed

- **Branch selector now works with single message**: Previously the branch selector would not open when there was only one user message. Now it correctly allows branching from any message, including the first one. This is needed for checkpoint hooks to restore state from before the first message. ([#163](https://github.com/draht-dev/draht/issues/163))

- **In-memory branching for `--no-session` mode**: Branching now works correctly in `--no-session` mode without creating any session files. The conversation is truncated in memory.

- **Git branch indicator now works in subdirectories**: The footer's git branch detection now walks up the directory hierarchy to find the git root, so it works when running pi from a subdirectory of a repository. ([#156](https://github.com/draht-dev/draht/issues/156))

## [0.18.1] - 2025-12-10

### Added

- **Mistral provider**: Added support for Mistral AI models. Set `MISTRAL_API_KEY` environment variable to use.

### Fixed

- Fixed print mode (`-p`) not exiting after output when custom themes are present (theme watcher now properly stops in print mode) ([#161](https://github.com/draht-dev/draht/issues/161))

## [0.18.0] - 2025-12-10

### Added

- **Hooks system**: TypeScript modules that extend agent behavior by subscribing to lifecycle events. Hooks can intercept tool calls, prompt for confirmation, modify results, and inject messages from external sources. Auto-discovered from `~/.pi/agent/hooks/*.ts` and `.pi/hooks/*.ts`. Thanks to [@nicobailon](https://github.com/nicobailon) for the collaboration on the design and implementation. ([#145](https://github.com/draht-dev/draht/issues/145), supersedes [#158](https://github.com/draht-dev/draht/pull/158))

- **`pi.send()` API**: Hooks can inject messages into the agent session from external sources (file watchers, webhooks, CI systems). If streaming, messages are queued; otherwise a new agent loop starts immediately.

- **`--hook <path>` CLI flag**: Load hook files directly for testing without modifying settings.

- **Hook events**: `session_start`, `session_switch`, `agent_start`, `agent_end`, `turn_start`, `turn_end`, `tool_call` (can block), `tool_result` (can modify), `branch`.

- **Hook UI primitives**: `ctx.ui.select()`, `ctx.ui.confirm()`, `ctx.ui.input()`, `ctx.ui.notify()` for interactive prompts from hooks.

- **Hooks documentation**: Full API reference at `docs/hooks.md`, shipped with npm package.

## [0.17.0] - 2025-12-09

### Changed

- **Simplified compaction flow**: Removed proactive compaction (aborting mid-turn when threshold approached). Compaction now triggers in two cases only: (1) overflow error from LLM, which compacts and auto-retries, or (2) threshold crossed after a successful turn, which compacts without retry.

- **Compaction retry uses `Agent.continue()`**: Auto-retry after overflow now uses the new `continue()` API instead of re-sending the user message, preserving exact context state.

- **Merged turn prefix summary**: When a turn is split during compaction, the turn prefix summary is now merged into the main history summary instead of being stored separately.

### Added

- **`isCompacting` property on AgentSession**: Check if auto-compaction is currently running.

- **Session compaction indicator**: When resuming a compacted session, displays "Session compacted N times" status message.

### Fixed

- **Block input during compaction**: User input is now blocked while auto-compaction is running to prevent race conditions.

- **Skip error messages in usage calculation**: Context size estimation now skips both aborted and error messages, as neither have valid usage data.

## [0.16.0] - 2025-12-09

### Breaking Changes

- **New RPC protocol**: The RPC mode (`--mode rpc`) has been completely redesigned with a new JSON protocol. The old protocol is no longer supported. See [`docs/rpc.md`](docs/rpc.md) for the new protocol documentation and [`test/rpc-example.ts`](test/rpc-example.ts) for a working example. Includes `RpcClient` TypeScript class for easy integration. ([#91](https://github.com/draht-dev/draht/issues/91))

### Changed

- **README restructured**: Reorganized documentation from 30+ flat sections into 10 logical groups. Converted verbose subsections to scannable tables. Consolidated philosophy sections. Reduced size by ~60% while preserving all information.

## [0.15.0] - 2025-12-09

### Changed

- **Major code refactoring**: Restructured codebase for better maintainability and separation of concerns. Moved files into organized directories (`core/`, `modes/`, `utils/`, `cli/`). Extracted `AgentSession` class as central session management abstraction. Split `main.ts` and `tui-renderer.ts` into focused modules. See `DEVELOPMENT.md` for the new code map. ([#153](https://github.com/draht-dev/draht/issues/153))

## [0.14.2] - 2025-12-08

### Added

- `/debug` command now includes agent messages as JSONL in the output

### Fixed

- Fix crash when bash command outputs binary data (e.g., `curl` downloading a video file)

## [0.14.1] - 2025-12-08

### Fixed

- Fix build errors with tsgo 7.0.0-dev.20251208.1 by properly importing `ReasoningEffort` type

## [0.14.0] - 2025-12-08

### Breaking Changes

- **Custom themes require new color tokens**: Themes must now include `thinkingXhigh` and `bashMode` color tokens. The theme loader provides helpful error messages listing missing tokens. See built-in themes (dark.json, light.json) for reference values.

### Added

- **OpenAI compatibility overrides in models.json**: Custom models using `openai-completions` API can now specify a `compat` object to override provider quirks (`supportsStore`, `supportsDeveloperRole`, `supportsReasoningEffort`, `maxTokensField`). Useful for LiteLLM, custom proxies, and other non-standard endpoints. ([#133](https://github.com/draht-dev/draht/issues/133), thanks @fink-andreas for the initial idea and PR)

- **xhigh thinking level**: Added `xhigh` thinking level for OpenAI codex-max models. Cycle through thinking levels with Shift+Tab; `xhigh` appears only when using a codex-max model. ([#143](https://github.com/draht-dev/draht/issues/143))

- **Collapse changelog setting**: Add `"collapseChangelog": true` to `~/.pi/agent/settings.json` to show a condensed "Updated to vX.Y.Z" message instead of the full changelog after updates. Use `/changelog` to view the full changelog. ([#148](https://github.com/draht-dev/draht/issues/148))

- **Bash mode**: Execute shell commands directly from the editor by prefixing with `!` (e.g., `!ls -la`). Output streams in real-time, is added to the LLM context, and persists in session history. Supports multiline commands, cancellation (Escape), truncation for large outputs, and preview/expand toggle (Ctrl+O). Also available in RPC mode via `{"type":"bash","command":"..."}`. ([#112](https://github.com/draht-dev/draht/pull/112), original implementation by [@markusylisiurunen](https://github.com/markusylisiurunen))

## [0.13.2] - 2025-12-07

### Changed

- **Tool output truncation**: All tools now enforce consistent truncation limits with actionable notices for the LLM. ([#134](https://github.com/draht-dev/draht/issues/134))
  - **Limits**: 2000 lines OR 50KB (whichever hits first), never partial lines
  - **read**: Shows `[Showing lines X-Y of Z. Use offset=N to continue]`. If first line exceeds 50KB, suggests bash command
  - **bash**: Tail truncation with temp file. Shows `[Showing lines X-Y of Z. Full output: /tmp/...]`
  - **grep**: Pre-truncates match lines to 500 chars. Shows match limit and line truncation notices
  - **find/ls**: Shows result/entry limit notices
  - TUI displays truncation warnings in yellow at bottom of tool output (visible even when collapsed)

## [0.13.1] - 2025-12-06

### Added

- **Flexible Windows shell configuration**: The bash tool now supports multiple shell sources beyond Git Bash. Resolution order: (1) custom `shellPath` in settings.json, (2) Git Bash in standard locations, (3) any bash.exe on PATH. This enables Cygwin, MSYS2, and other bash environments. Configure with `~/.pi/agent/settings.json`: `{"shellPath": "C:\\cygwin64\\bin\\bash.exe"}`.

### Fixed

- **Windows binary detection**: Fixed Bun compiled binary detection on Windows by checking for URL-encoded `%7EBUN` in addition to `$bunfs` and `~BUN` in `import.meta.url`. This ensures the binary correctly locates supporting files (package.json, themes, etc.) next to the executable.

## [0.12.15] - 2025-12-06

### Fixed

- **Editor crash with emojis/CJK characters**: Fixed crash when pasting or typing text containing wide characters (emojis like ✅, CJK characters) that caused line width to exceed terminal width. The editor now uses grapheme-aware text wrapping with proper visible width calculation.

## [0.12.14] - 2025-12-06

### Added

- **Double-Escape Branch Shortcut**: Press Escape twice with an empty editor to quickly open the `/branch` selector for conversation branching.

## [0.12.13] - 2025-12-05

### Changed

- **Faster startup**: Version check now runs in parallel with TUI initialization instead of blocking startup for up to 1 second. Update notifications appear in chat when the check completes.

## [0.12.12] - 2025-12-05

### Changed

- **Footer display**: Token counts now use M suffix for millions (e.g., `10.2M` instead of `10184k`). Context display shortened from `61.3% of 200k` to `61.3%/200k`.

### Fixed

- **Multi-key sequences in inputs**: Inputs like model search now handle multi-key sequences identically to the main prompt editor. ([#122](https://github.com/draht-dev/draht/pull/122) by [@markusylisiurunen](https://github.com/markusylisiurunen))
- **Line wrapping escape codes**: Fixed underline style bleeding into padding when wrapping long URLs. ANSI codes now attach to the correct content, and line-end resets only turn off underline (preserving background colors). ([#109](https://github.com/draht-dev/draht/issues/109))

### Added

- **Fuzzy search models and sessions**: Implemented a simple fuzzy search for models and sessions (e.g., `codexmax` now finds `gpt-5.1-codex-max`). ([#122](https://github.com/draht-dev/draht/pull/122) by [@markusylisiurunen](https://github.com/markusylisiurunen))
- **Prompt History Navigation**: Browse previously submitted prompts using Up/Down arrow keys when the editor is empty. Press Up to cycle through older prompts, Down to return to newer ones or clear the editor. Similar to shell history and Claude Code's prompt history feature. History is session-scoped and stores up to 100 entries. ([#121](https://github.com/draht-dev/draht/pull/121) by [@nicobailon](https://github.com/nicobailon))
- **`/resume` Command**: Switch to a different session mid-conversation. Opens an interactive selector showing all available sessions. Equivalent to the `--resume` CLI flag but can be used without restarting the agent. ([#117](https://github.com/draht-dev/draht/pull/117) by [@hewliyang](https://github.com/hewliyang))

## [0.12.11] - 2025-12-05

### Changed

- **Compaction UI**: Simplified collapsed compaction indicator to show warning-colored text with token count instead of styled banner. Removed redundant success message after compaction. ([#108](https://github.com/draht-dev/draht/issues/108))

### Fixed

- **Print mode error handling**: `-p` flag now outputs error messages and exits with code 1 when requests fail, instead of silently producing no output.
- **Branch selector crash**: Fixed TUI crash when user messages contained Unicode characters (like `✔` or `›`) that caused line width to exceed terminal width. Now uses proper `truncateToWidth` instead of `substring`.
- **Bash output escape sequences**: Fixed incomplete stripping of terminal escape sequences in bash tool output. `stripAnsi` misses some sequences like standalone String Terminator (`ESC \`), which could cause rendering issues when displaying captured TUI output.
- **Footer overflow crash**: Fixed TUI crash when terminal width is too narrow for the footer stats line. The footer now truncates gracefully instead of overflowing.

### Added

- **`authHeader` option in models.json**: Custom providers can set `"authHeader": true` to automatically add `Authorization: Bearer <apiKey>` header. Useful for providers that require explicit auth headers. ([#81](https://github.com/draht-dev/draht/issues/81))
- **`--append-system-prompt` Flag**: Append additional text or file contents to the system prompt. Supports both inline text and file paths. Complements `--system-prompt` for layering custom instructions without replacing the base system prompt. ([#114](https://github.com/draht-dev/draht/pull/114) by [@markusylisiurunen](https://github.com/markusylisiurunen))
- **Thinking Block Toggle**: Added `Ctrl+T` shortcut to toggle visibility of LLM thinking blocks. When toggled off, shows a static "Thinking..." label instead of full content. Useful for reducing visual clutter during long conversations. ([#113](https://github.com/draht-dev/draht/pull/113) by [@markusylisiurunen](https://github.com/markusylisiurunen))

## [0.12.10] - 2025-12-04

### Added

- Added `gpt-5.1-codex-max` model support

## [0.12.9] - 2025-12-04

### Added

- **`/copy` Command**: Copy the last agent message to clipboard. Works cross-platform (macOS, Windows, Linux). Useful for extracting text from rendered Markdown output. ([#105](https://github.com/draht-dev/draht/pull/105) by [@markusylisiurunen](https://github.com/markusylisiurunen))

## [0.12.8] - 2025-12-04

- Fix: Use CTRL+O consistently for compaction expand shortcut (not CMD+O on Mac)

## [0.12.7] - 2025-12-04

### Added

- **Context Compaction**: Long sessions can now be compacted to reduce context usage while preserving recent conversation history. ([#92](https://github.com/draht-dev/draht/issues/92), [docs](https://github.com/draht-dev/draht/blob/main/packages/coding-agent/README.md#context-compaction))
  - `/compact [instructions]`: Manually compact context with optional custom instructions for the summary
  - `/autocompact`: Toggle automatic compaction when context exceeds threshold
  - Compaction summarizes older messages while keeping recent messages (default 20k tokens) verbatim
  - Auto-compaction triggers when context reaches `contextWindow - reserveTokens` (default 16k reserve)
  - Compacted sessions show a collapsible summary in the TUI (toggle with `o` key)
  - HTML exports include compaction summaries as collapsible sections
  - RPC mode supports `{"type":"compact"}` command and auto-compaction (emits compaction events)
- **Branch Source Tracking**: Branched sessions now store `branchedFrom` in the session header, containing the path to the original session file. Useful for tracing session lineage.

## [0.12.5] - 2025-12-03

### Added

- **Forking/Rebranding Support**: All branding (app name, config directory, environment variable names) is now configurable via `piConfig` in `package.json`. Forks can change `piConfig.name` and `piConfig.configDir` to rebrand the CLI without code changes. Affects CLI banner, help text, config paths, and error messages. ([#95](https://github.com/draht-dev/draht/pull/95))

### Fixed

- **Bun Binary Detection**: Fixed Bun compiled binary failing to start after Bun updated its virtual filesystem path format from `%7EBUN` to `$bunfs`. ([#95](https://github.com/draht-dev/draht/pull/95))

## [0.12.4] - 2025-12-02

### Added

- **RPC Termination Safeguard**: When running as an RPC worker (stdin pipe detected), the CLI now exits immediately if the parent process terminates unexpectedly. Prevents orphaned RPC workers from persisting indefinitely and consuming system resources.

## [0.12.3] - 2025-12-02

### Fixed

- **Rate limit handling**: Anthropic rate limit errors now trigger automatic retry with exponential backoff (base 10s, max 5 retries). Previously these errors would abort the request immediately.
- **Usage tracking during retries**: Retried requests now correctly accumulate token usage from all attempts, not just the final successful one. Fixes artificially low token counts when requests were retried.

## [0.12.2] - 2025-12-02

### Changed

- Removed support for gpt-4.5-preview and o3 models (not yet available)

## [0.12.1] - 2025-12-02

### Added

- **Models**: Added support for OpenAI's new models:
  - `gpt-4.1` (128K context)
  - `gpt-4.1-mini` (128K context)
  - `gpt-4.1-nano` (128K context)
  - `o3` (200K context, reasoning model)
  - `o4-mini` (200K context, reasoning model)

## [0.12.0] - 2025-12-02

### Added

- **`-p, --print` Flag**: Run in non-interactive batch mode. Processes input message or piped stdin without TUI, prints agent response directly to stdout. Ideal for scripting, piping, and CI/CD integration. Exits after first response.
- **`-P, --print-streaming` Flag**: Like `-p`, but streams response tokens as they arrive. Use `--print-streaming --no-markdown` for raw unformatted output.
- **`--print-turn` Flag**: Continue processing tool calls and agent turns until the agent naturally finishes or requires user input. Combine with `-p` for complete multi-turn conversations.
- **`--no-markdown` Flag**: Output raw text without Markdown formatting. Useful when piping output to tools that expect plain text.
- **Streaming Print Mode**: Added internal `printStreaming` option for streaming output in non-TUI mode.
- **RPC Mode `print` Command**: Send `{"type":"print","content":"text"}` to get formatted print output via `print_output` events.
- **Auto-Save in Print Mode**: Print mode conversations are automatically saved to the session directory, allowing later resumption with `--continue`.
- **Thinking level options**: Added `--thinking-off`, `--thinking-minimal`, `--thinking-low`, `--thinking-medium`, `--thinking-high` flags for directly specifying thinking level without the selector UI.

### Changed

- **Simplified RPC Protocol**: Replaced the `prompt` wrapper command with direct message objects. Send `{"role":"user","content":"text"}` instead of `{"type":"prompt","message":"text"}`. Better aligns with message format throughout the codebase.
- **RPC Message Handling**: Agent now processes raw message objects directly, with `timestamp` auto-populated if missing.

## [0.11.9] - 2025-12-02

### Changed

- Change Ctrl+I to Ctrl+P for model cycling shortcut to avoid collision with Tab key in some terminals

## [0.11.8] - 2025-12-01

### Fixed

- Absolute glob patterns (e.g., `/Users/foo/**/*.ts`) are now handled correctly. Previously the leading `/` was being stripped, causing the pattern to be interpreted relative to the current directory.

## [0.11.7] - 2025-12-01

### Fixed

- Fix read path traversal vulnerability. Paths are now validated to prevent reading outside the working directory or its parents. The `read` tool can read from `cwd`, its ancestors (for config files), and all descendants. Symlinks are resolved before validation.

## [0.11.6] - 2025-12-01

### Fixed

- Fix `--system-prompt <path>` allowing the path argument to be captured by the message collection, causing "file not found" errors.

## [0.11.5] - 2025-11-30

### Fixed

- Fixed fatal error "Cannot set properties of undefined (setting '0')" when editing empty files in the `edit` tool.
- Simplified `edit` tool output: Shows only "Edited file.txt" for successful edits instead of verbose search/replace details.
- Fixed fatal error in footer rendering when token counts contain NaN values due to missing usage data.

## [0.11.4] - 2025-11-30

### Fixed

- Fixed chat rendering crash when messages contain preformatted/styled text (e.g., thinking traces with gray italic styling). The markdown renderer now preserves existing ANSI escape codes when they appear before inline elements.

## [0.11.3] - 2025-11-29

### Fixed

- Fix file drop functionality for absolute paths

## [0.11.2] - 2025-11-29

### Fixed

- Fixed TUI crash when pasting content containing tab characters. Tabs are now converted to 4 spaces before insertion.
- Fixed terminal corruption after exit when shell integration sequences (OSC 133) appeared in bash output. These sequences are now stripped along with other ANSI codes.

## [0.11.1] - 2025-11-29

### Added

- Added `fd` integration for file path autocompletion. Now uses `fd` for faster fuzzy file search

### Fixed

- Fixed keyboard shortcuts Ctrl+A, Ctrl+E, Ctrl+K, Ctrl+U, Ctrl+W, and word navigation (Option+Arrow) not working in VS Code integrated terminal and some other terminal emulators

## [0.11.0] - 2025-11-29

### Added

- **File-based Slash Commands**: Create custom reusable prompts as `.txt` files in `~/.pi/slash-commands/`. Files become `/filename` commands with first-line descriptions. Supports `{{selection}}` placeholder for referencing selected/attached content.
- **`/branch` Command**: Create conversation branches from any previous user message. Opens a selector to pick a message, then creates a new session file starting from that point. Original message text is placed in the editor for modification.
- **Unified Content References**: Both `@path` in messages and `--file path` CLI arguments now use the same attachment system with consistent MIME type detection.
- **Drag & Drop Files**: Drop files onto the terminal to attach them to your message. Supports multiple files and both text and image content.

### Changed

- **Model Selector with Search**: The `/model` command now opens a searchable list. Type to filter models by name, use arrows to navigate, Enter to select.
- **Improved File Autocomplete**: File path completion after `@` now supports fuzzy matching and shows file/directory indicators.
- **Session Selector with Search**: The `--resume` and `--session` flags now open a searchable session list with fuzzy filtering.
- **Attachment Display**: Files added via `@path` are now shown as "Attached: filename" in the user message, separate from the prompt text.
- **Tab Completion**: Tab key now triggers file path autocompletion anywhere in the editor, not just after `@` symbol.

### Fixed

- Fixed autocomplete z-order issue where dropdown could appear behind chat messages
- Fixed cursor position when navigating through wrapped lines in the editor
- Fixed attachment handling for continued sessions to preserve file references

## [0.10.6] - 2025-11-28

### Changed

- Show base64-truncated indicator for large images in tool output

### Fixed

- Fixed image dimensions not being read correctly from PNG/JPEG/GIF files
- Fixed PDF images being incorrectly base64-truncated in display
- Allow reading files from ancestor directories (needed for monorepo configs)

## [0.10.5] - 2025-11-28

### Added

- Full multimodal support: attach images (PNG, JPEG, GIF, WebP) and PDFs to prompts using `@path` syntax or `--file` flag

### Fixed

- `@`-references now handle special characters in file names (spaces, quotes, unicode)
- Fixed cursor positioning issues with multi-byte unicode characters in editor

## [0.10.4] - 2025-11-28

### Fixed

- Removed padding on first user message in TUI to improve visual consistency.

## [0.10.3] - 2025-11-28

### Added

- Added RPC mode (`--rpc`) for programmatic integration. Accepts JSON commands on stdin, emits JSON events on stdout. See [RPC mode documentation](https://github.com/nicobailon/draht-mono/blob/main/packages/coding-agent/README.md#rpc-mode) for protocol details.

### Changed

- Refactored internal architecture to support multiple frontends (TUI, RPC) with shared agent logic.

## [0.10.2] - 2025-11-26

### Added

- Added thinking level persistence. Default level stored in `~/.pi/settings.json`, restored on startup. Per-session overrides saved in session files.
- Added model cycling shortcut: `Ctrl+I` cycles through available models (or scoped models with `-m` flag).
- Added automatic retry with exponential backoff for transient API errors (network issues, 500s, overload).
- Cumulative token usage now shown in footer (total tokens used across all messages in session).
- Added `--system-prompt` flag to override default system prompt with custom text or file contents.
- Footer now shows estimated total cost in USD based on model pricing.

### Changed

- Replaced `--models` flag with `-m/--model` supporting multiple values. Specify models as `provider/model@thinking` (e.g., `anthropic/claude-sonnet-4-20250514@high`). Multiple `-m` flags scope available models for the session.
- Thinking level border now persists visually after selector closes.
- Improved tool result display with collapsible output (default collapsed, expand with `Ctrl+O`).

## [0.10.1] - 2025-11-25

### Added

- Add custom model configuration via `~/.pi/models.json`

## [0.10.0] - 2025-11-25

Initial public release.

### Added

- Interactive TUI with streaming responses
- Conversation session management with `--continue`, `--resume`, and `--session` flags
- Multi-line input support (Shift+Enter or Option+Enter for new lines)
- Tool execution: `read`, `write`, `edit`, `bash`, `glob`, `grep`, `think`
- Thinking mode support for Claude with visual indicator and `/thinking` selector
- File path autocompletion with `@` prefix
- Slash command autocompletion
- `/export` command for HTML session export
- `/model` command for runtime model switching
- `/session` command for session statistics
- Model provider support: Anthropic (Claude), OpenAI, Google (Gemini)
- Git branch display in footer
- Message queueing during streaming responses
- OAuth integration for Gmail and Google Calendar access
- HTML export with syntax highlighting and collapsible sections
