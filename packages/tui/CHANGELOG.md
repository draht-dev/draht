# Changelog

## [Unreleased]

## [2026.12.26-1] - 2026-12-26

### Changed

- test(tui): the frame timing tests tell the median from the last cost and hold the minimum interval
- fix(tui): the frame timing tests run on a fake clock

## [2026.12.18-1] - 2026-12-18

### Changed

- fix(tui): simplify fuzzy alignment retries into one anchored pass
- fix(tui): rank a model word followed by its version at that word in fuzzy search (badlogic/pi-mono#13302)
- fix(tui): keep the scroll position when the terminal width changes in fullscreen (badlogic/pi-mono#13299)

## [2026.12.16-1] - 2026-12-16

### Changed

- fix(tui,coding-agent): larger visibleWidth cache, keep the session name between frames (badlogic/pi-mono#13078)
- fix(tui): join nested plain containers once, at the outermost container (badlogic/pi-mono#13064)
- fix(tui,coding-agent): stop Box sampling its background on every frame (badlogic/pi-mono#13061)
- fix(tui,coding-agent): stop unchanged components from costing work on every frame (badlogic/pi-mono#13060)
- fix(tui): keep at most 1,000 undo steps in Editor and Input (badlogic/pi-mono#13059)
- fix(tui): share one cached editor layout between cursor movement and rendering (badlogic/pi-mono#13054)
- fix(tui,coding-agent): only style Markdown links the terminal can open
- fix(tui): space out expensive content frames by their recent cost (badlogic/pi-mono#13053)
- fix(tui): forget a removed completion trigger on submit, replaced text, history and undo
- fix(tui,coding-agent): insert @-completed files as plain paths, keep @ in tool paths (badlogic/pi-mono#13028)

### Fixed

- remove pi references leaked by upstream sync

## [2026.12.11-1] - 2026-12-11

### Changed

- fix(tui): reuse unchanged rows above the screen in regular-mode frames (badlogic/pi-mono#12991)
- fix(tui): skip Intl.Segmenter for standalone characters in wrap, truncate and compositing (badlogic/pi-mono#12990)
- fix(tui): lex only changed blocks' inline text while Markdown streams (badlogic/pi-mono#12982)
- fix(tui): include box drawing in simple width fast path (badlogic/pi-mono#12883)
- feat(ai,tui,coding-agent): rank and label models; list llama.cpp presets above cache copies and drafts (badlogic/pi-mono#12926)

### Fixed

- remove pi references leaked by upstream sync

## [2026.12.3-1] - 2026-12-03

### Changed

- fix(tui,coding-agent): Shift+Backspace/Delete in Input and /tree, printable keys in p2 and examples (badlogic/pi-mono#12740)
- fix(tui): terminate fd options with -- before @ file autocomplete queries (badlogic/pi-mono#12720)
- fix(tui,coding-agent): decode shifted and CSI-u printable keys in Input and /tree search (badlogic/pi-mono#12728)
- fix(tui): Input.setValue is an undo step and ends the current edit
- fix(tui): prefilled input fields put the cursor after the text (badlogic/pi-mono#12677)
- fix(tui): keep the quote color after list bullets inside blockquotes (badlogic/pi-mono#12697)
- fix(tui): use 256 colors under GNU screen despite an inherited COLORTERM
- fix(tui): append Kitty images without a full redraw in regular mode (badlogic/pi-mono#12597)
- fix(tui): keep Kitty image IDs within signed 32-bit range (badlogic/pi-mono#12596)
- fix(tui,coding-agent): apply autocomplete on follow-up submit
- feat(tui,coding-agent): report session resume command via OSC 7577 (badlogic/pi-mono#12557)
- fix(coding-agent,tui): name the configured keys in key hints (badlogic/pi-mono#12541)
- fix(mcp,ai,agent,coding-agent,tui): read large streamed lines and events in linear time (badlogic/pi-mono#12451)
- fix(tui): do not emit OSC 8 hyperlinks for URLs over 8192 characters (badlogic/pi-mono#12475)
- fix(tui): skip synthetic right-click paste in Tabby on Windows (badlogic/pi-mono#12473)
- fix(tui): keep Markdown after an unclosed currency dollar sign (badlogic/pi-mono#12472)

### Fixed

- remove pi references leaked by upstream sync

## [2026.11.27-1] - 2026-11-27

### Changed

- fix(coding-agent): correct the fallbacks for unsaved bash output files (badlogic/pi-mono#12461)
- fix(coding-agent,tui): stop temp file write failures from crashing pi (badlogic/pi-mono#12452)

### Fixed

- remove pi references leaked by upstream sync

## [2026.11.21-1] - 2026-11-21

### Changed

- fix(tui): move repeated prompts to the front of editor history instead of duplicating them (badlogic/pi-mono#12370)
- fix(tui): keep the SIGTSTP listener tied to terminal ownership (badlogic/pi-mono#12339)
- fix(coding-agent): handle external SIGTSTP like Ctrl+Z (badlogic/pi-mono#12283)
- fix(coding-agent,tui): cursor keys in selector search keep the selection (badlogic/pi-mono#12334)
- fix(tui): Enter on a Tab menu for an absolute path no longer submits (badlogic/pi-mono#12312)
- fix(tui,coding-agent): make fullscreen scroll frames O(viewport) (badlogic/pi-mono#11968)

### Fixed

- remove pi references leaked by upstream sync

## [2026.11.14-1] - 2026-11-14

### Changed

- fix(tui): hide terminal images covered by overlays (badlogic/pi-mono#12109)
- fix(tui): keep Kitty images across fullscreen full redraws (badlogic/pi-mono#12047)
- fix(tui): keep hard breaks after inline Markdown images as separate rows (badlogic/pi-mono#12045)
- fix(tui): keep short paste markers intact when renumbering after backspace (badlogic/pi-mono#11947)
- fix(tui): draw fullscreen Kitty images after the rows they cover on every terminal (badlogic/pi-mono#11890)

## [2026.11.5-1] - 2026-11-05

### Changed

- fix(tui): prevent cursor marker leaks (badlogic/pi-mono#9441)
- fix(tui): detect Alacritty for OSC 8 hyperlinks without TERM_PROGRAM (badlogic/pi-mono#11777)
- fix(tui): hide HTML comments in Markdown rendering (badlogic/pi-mono#11755)
- fix(coding-agent,tui): reuse syntax highlighting and rendered Markdown blocks
- fix: remove vulnerable dependency chains
- fix(tui): detect Orca terminals as Kitty-image capable (badlogic/pi-mono#9329)
- fix(tui): drop space after styled word at wrap boundary, reset strikethrough at line end (badlogic/pi-mono#11591)
- fix(tui): treat ESC+Return with native Shift held as Shift+Enter
- fix(tui): stop writing OSC 133 prompt markers in regular mode (badlogic/pi-mono#11565)
- fix(tui,coding-agent): handle selection page keys in all scrolling lists
- fix(tui): stop bare URLs at CJK punctuation (badlogic/pi-mono#10934)
- fix(tui): fall back to raw LaTeX when display math is wider than the content width (badlogic/pi-mono#11487)
- fix(tui): recognize kitty F1-F12 sequences and ignore F13+ keys (badlogic/pi-mono#11468)
- fix: harden handling of untrusted URLs, terminal text, and streamed data
- fix(tui): bound image line search by tallest registered image
- fix(tui): crop boxed images scrolled above the fullscreen viewport
- fix(tui): use iterm2 word characters for fullscreen double-click selection (badlogic/pi-mono#11340)
- docs(tui): remove stale comment about Rex's Kitty images
- fix(tui): stop nested blockquote rendering from growing exponentially (badlogic/pi-mono#11321)
- fix(tui,coding-agent): rank contiguous fuzzy matches and search session fields separately

### Fixed

- rebrand pi references left by the 2026-11-01 upstream sync

## [2026.10.23-1] - 2026-10-23

### Changed

- fix(tui): escape regex metacharacters in single-segment fd queries (badlogic/pi-mono#11212)
- fix(tui): restore terminal modes when the process exits without stop()
- fix(tui): stop unclosed display math from swallowing Markdown tables
- feat(tui): enable Kitty images for Rex
- fix(tui): render CJK emphasis next to punctuation (badlogic/pi-mono#10730)
- feat(tui): detect Rex terminal for OSC 8 hyperlinks
- fix(tui): let unhandled wheel input scroll the transcript under a focused overlay
- fix(tui): keep delayed terminal replies out of keyboard input
- feat(coding-agent): publish configuration schemas (badlogic/pi-mono#9880)
- feat(tui,coding-agent): use only the terminal cursor when showHardwareCursor is enabled
- feat(tui,coding-agent): report program status via OSC 7501
- fix(tui): detect Herdr as supporting OSC 8 hyperlinks
- fix(coding-agent): apply outputPad to all transcript blocks (badlogic/pi-mono#10557)
- fix(tui): keep Home/End for the editor in fullscreen mode
- fix(tui,coding-agent): convert non-PNG images for Kitty in Image
- fix(tui): preserve WezTerm images while scrolling
- fix(tui): reduce memory retained per rendered message
- fix(tui): preserve ANSI order at slice boundaries
- bump Node.js for Oct 2026 security releases

### Fixed

- enable kitty images in herdr (badlogic/pi-mono#10774)
- support override colorFn options in CompactionStatusIndicator (badlogic/pi-mono#10810)
- clear fullscreen selection on transcript rebuild (badlogic/pi-mono#10567)
- complete slash commands after leading whitespace (badlogic/pi-mono#10218)
- enforce patched Node versions per release line

## [2026.10.19-1] - 2026-10-19

### Added

- reopen autocomplete after items that continue completion

## [2026.10.4-1] - 2026-10-04

### Added

- configurable fullscreen wheel scrolling with auto acceleration
- accelerate Alt-modified wheel scrolling (badlogic/pi-mono#9166)
- alt mode scrollbar but prettier (badlogic/pi-mono#8801)
- add clickable jump-to-end indicator to fullscreen transcript
- prettier Working... spinner (badlogic/pi-mono#8799)
- search improvements (badlogic/pi-mono#8800)
- add large transcript render benchmark
- add unbound single-line transcript scrolling actions (badlogic/pi-mono#7903)
- add fullscreen transcript search (badlogic/pi-mono#7913)
- add half-page transcript scrolling
- select words and lines with multi-click (closes badlogic/pi-mono#7725)
- render LaTeX math in Markdown
- add configurable prompt history actions
- add configurable fullscreen scrollbars
- add fullscreen transcript navigation
- add draggable transient scrollbars
- add stacked alt-screen flashes (badlogic/pi-mono#7361)
- add alternate-screen viewport layouts

### Changed

- changelog coverage for the v0.99.2 upstream sync
- fix(coding-agent,tui): paste Finder file paths instead of icons (badlogic/pi-mono#10136)
- feat(coding-agent,tui): System theme (badlogic/pi-mono#10067)
- feat: build with TypeScript 7 and run sources with plain node
- feat(tui,coding-agent): add color values and theme styling (badlogic/pi-mono#8398)
- fix(coding-agent): update runtime dependencies (badlogic/pi-mono#9341)
- feat(tui): Simplify clipboard handling (badlogic/pi-mono#9163)
- fix(coding-agent): selector save keybindings (badlogic/pi-mono#9149)
- fix(tui): remove coding-agent config reads from pi-tui
- feat(tui): render relational algebra join symbols & fix(coding-agent): type error in test (badlogic/pi-mono#9050)
- correct Unreleased CHANGELOG classification errors
- feat(tui): allow disable copy on fullscreen, ctrl + x copies selection (badlogic/pi-mono#8731)
- feat(tui): add terminal capability overrides closes badlogic/pi-mono#8665
- feat(coding-agent): bundle Node runtime (badlogic/pi-mono#8474)
- feat(settings-selector): ctrl + s persists /model
- fix(coding-agent): keep model and thinking level changes session scoped (badlogic/pi-mono#8356)
- feat(tui): add reusable mouse interaction support
- fix(tui): apply PI_TUI_ESC_TIMEOUT only to lone ESC
- fix(tui): prevent split Alt+Enter from interrupting (badlogic/pi-mono#7899)
- Clarify TUI test runner and remove stale Vitest  config (badlogic/pi-mono#7732)
- feat(coding-agent): rename UI mode to TUI mode
- fix(tui): detect Windows Shift+Enter
- fix(tui): include Darwin native rebuild sources
- feat(tui): add Darwin native build recipe
- feat(coding-agent): switch UI modes at runtime (badlogic/pi-mono#7555)
- Revert "feat(tui): add switchable terminal renderers (badlogic/pi-mono#7440)" (badlogic/pi-mono#7473)
- feat(tui): add switchable terminal renderers (badlogic/pi-mono#7440)
- fix(tui): align grapheme widths with terminal cells (badlogic/pi-mono#6987)
- feat(tui): add alternate-screen renderer

### Fixed

- use draht names for temp files and TUI logs
- reduce render cost of theme changes and streaming
- keep cursor visible when overlays close after stop
- choose Kitty image dimensions by aspect distortion (badlogic/pi-mono#9957)
- autocomplete paths after opening wrappers like ( and backticks
- restore skill prefix autocomplete, closes badlogic/pi-mono#9944
- prevent jump-to-end label from shifting when scrollbar hides (badlogic/pi-mono#9842)
- preserve fullscreen images in WezTerm
- rank skill autocomplete by bare name (badlogic/pi-mono#9120)
- improve LaTeX compatibility and layouts
- handle CJK punctuation in file autocomplete (badlogic/pi-mono#9746)
- reduce fuzzy search latency
- keep list selection unchanged on mouse hover
- make fullscreen transcript search scale linearly
- wrap SIGWINCH self-signal so restricted seccomp policies do not crash startup (badlogic/pi-mono#8898)
- detect Zed terminal capabilities (badlogic/pi-mono#8828)
- rename PI_* env vars to DRAHT_* and drop stale upstream refs
- confirm search-input submit without depending on the confirm keybinding
- widen the CSI-prefix replay test's real-timer margin
- make alt screen not segment on - and / (badlogic/pi-mono#8676)
- chunk large main-screen renders closes badlogic/pi-mono#8028
- autocomplete orders nested results (badlogic/pi-mono#8669)
- let drag select text over the editor
- prevent wrapped table link color leaks (badlogic/pi-mono#8363)
- nit spacing
- fit text padding to narrow widths, closes badlogic/pi-mono#8252
- avoid duplicate VS Code right-click paste
- route selection copy through the host clipboard (badlogic/pi-mono#8110)
- handle generic SGR mouse releases
- give focused fullscreen overlays wheel and viewport keys
- handle LaTeX control spaces across line endings
- parse multiline LaTeX arguments
- avoid repainting idle fullscreen sessions on focus loss (badlogic/pi-mono#7892)
- stop recompositing full-width rows in the alt-screen painter
- small correctness leftovers from the sync
- correct multi-click text selection (badlogic/pi-mono#7733)
- reduce mouse tracking in terminal multiplexers
- correct LaTeX whitespace and matrix layouts
- skip OSC 8 scan for plain prefixes (badlogic/pi-mono#7665)
- include Windows native rebuild sources
- avoid throttling keyboard input
- close truncated OSC 8 links (badlogic/pi-mono#7657)
- add iterm payload size for xterm.js image addon (badlogic/pi-mono#7612)
- add editor viewport key aliases (closes badlogic/pi-mono#7574)
- honor nested stack minimum sizes
- correct terminal progress clear sequence (badlogic/pi-mono#7581)
- detect truecolor for Windows consoles
- handle batched color scheme reports (badlogic/pi-mono#7550)
- cache recently offscreen Kitty images
- skip clipped rows during layout painting
- optimize alternate-screen image and layout redraws
- normalize source filenames
- clip Kitty images to layout boundaries
- preserve spaces in settings searches
- prevent phantom alt-screen selections
- reduce default mouse wheel scroll speed

## [2026.9.5-1] - 2026-09-05

### Changed

- fix(tui): wrap SIGWINCH self-signal so restricted seccomp policies do not crash startup (#8898)
- fix(tui): detect Zed terminal capabilities (#8828)
- fix(tui): chunk large main-screen renders closes #8028
- fix(tui): autocomplete orders nested results (#8669)
- fix(tui): prevent wrapped table link color leaks (#8363)
- fix(tui): fit text padding to narrow widths, closes #8252
- fix(tui): apply PI_TUI_ESC_TIMEOUT only to lone ESC
- fix(tui): prevent split Alt+Enter from interrupting (#7899)
- fix(tui): skip OSC 8 scan for plain prefixes (#7665)
- fix(tui): close truncated OSC 8 links (#7657)
- fix(tui): add iterm payload size for xterm.js image addon (#7612)
- fix(tui): correct terminal progress clear sequence (#7581)
- fix(tui): detect truecolor for Windows consoles
- fix(tui): handle batched color scheme reports (#7550)
- fix(tui): preserve spaces in settings searches

## [2026.7.30] - 2026-07-30

### Changed

- use draht config dir in image fallback fixtures
- fix(tui): truncate narrow editor scroll indicators (#7015)
- write tui debug/crash logs into the configured agent dir (#6958)
- fix(tui): keep paste registry in sync when deleting paste markers

### Fixed

- format image fallback changes
- shorten image fallback paths and clamp width (#7262)
- clear inverted cursor on exit to avoid dual cursor appearance (#6790)
- handle CRLF and CR line endings (#6764)
- post-sync review fixes for pi v0.80.10 incorporation
- incorporate upstream tui changes

## [2026.7.12] - 2026-07-12

### Changed

- migrate workspace checks to TypeScript 7

## [2026.7.11] - 2026-07-11

### Fixed

- make terminal timer tests Bun-compatible
- incorporate upstream tui changes

## [2026.7.7] - 2026-07-06

### Fixed

- incorporate upstream tui changes
- incorporate upstream tui changes

## [2026.6.11] - 2026-06-11

### Fixed

- incorporate upstream tui changes
- incorporate upstream tui fixes

## [2026.4.25] - 2026-04-25

### Changed

- bump workspace version to 2026.4.25

## [2026.4.23] - 2026-04-23

### Added

- make select list column sizing configurable (#2154)
- treat paste markers as atomic segments in editor (#2111)
- support digit keybindings closes #1905
- add non-capturing overlays with focus control (#1916)

### Changed

- rebrand and fix after upstream sync
- remove stale slash autocomplete chaining case
- apply import ordering in terminal
- feat(tui): DRAHT_TUI_WRITE_LOG now accepts a directory path (#2508)
- Pr 1724 - feat(coding-agent): add fold/unfold to tree branch navigation (#1939)

### Fixed

- replace spread-into-push in Container.render() to prevent stack overflow, closes #2651
- throttle render scheduling under streaming load
- avoid overlay scrollback inflation on widen
- stop heading underline leaking into padding
- await async slash command completions closes #2719
- normalize keypad functional keys closes #2650
- stop swallowing escape during cell size detection closes #2661
- align attachment debounce test
- keep @ autocomplete responsive in large trees closes #1278
- reset viewport state after shrink
- stop chaining slash arg autocomplete after Tab closes #2577
- preserve heading styling after inline code spans
- skip Termux height redraws closes #2467
- stop evicting unrelated default keybindings closes #2455
- migrate to namespaced ids closes #2391
- resolve raw backspace ambiguity closes #2293
- clear stale scrollback on session switch (#2155)
- preserve literal paste content closes #2064
- distinguish ctrl+backspace from backspace on Windows Terminal
- handle narrow terminal width in editor scroll indicator (#2103)
- normalize tabs in editor setText and input paths (#2027)
- wordWrapLine overflow with wide chars at wrap boundary (#2082)
- restore shift+tab in xterm modifyOtherKeys mode (#2081)
- stop wide input slice overflow closes #1982 (#2006)
- handle wide unicode input scrolling closes #1982
- normalize tab characters in Input paste to spaces (#1975)
- chain slash arg autocomplete after Tab completion
- handle tmux xterm extended keys and warn on tmux setup fixes #1872
- autocomplete highlight follows first prefix match as user types (#1931)
- add modifyOtherKeys fallback for modified enter keys in tmux
- add Kitty CSI-u printable decoding to Input component, closes #1857
- full redraw on terminal width/height resize\n\ncloses #1844

## [2026.4.5] - 2026-04-05

### Added

- PI_TUI_WRITE_LOG now accepts a directory path (#2508)
- make select list column sizing configurable (#2154)
- treat paste markers as atomic segments in editor (#2111)
- support digit keybindings closes #1905
- add non-capturing overlays with focus control (#1916)

### Changed

- fix(tui): avoid overlay scrollback inflation on widen
- fix(tui): stop heading underline leaking into padding
- fix(tui): await async slash command completions closes #2719
- apply import ordering in terminal

### Fixed

- resolve type errors and branding from upstream sync
- restore blockquote styling after inline links
- preserve heading styling after inline code spans
- stream truncateToWidth for large strings closes #2447
- skip Termux height redraws closes #2467
- stop evicting unrelated default keybindings closes #2455
- migrate to namespaced ids closes #2391
- resolve raw backspace ambiguity closes #2293
- clear stale scrollback on session switch (#2155)
- remove trailing markdown block spacing (#2152)
- stabilize windows shell/path handling
- preserve literal paste content closes #2064
- preserve ./ prefix in tab completion, closes #2087
- distinguish ctrl+backspace from backspace on Windows Terminal
- handle narrow terminal width in editor scroll indicator (#2103)
- restore shift+tab in xterm modifyOtherKeys mode (#2081)
- stop wide input slice overflow closes #1982 (#2006)
- handle wide unicode input scrolling closes #1982
- handle tmux xterm extended keys and warn on tmux setup fixes #1872
- autocomplete highlight follows first prefix match as user types (#1931)

## [2026.3.14] - 2026-03-14

### Changed

- fix(tui): normalize tabs in editor setText and input paths (#2027)
- fix(tui): wordWrapLine overflow with wide chars at wrap boundary (#2082)
- fix(tui): restore shift+tab in xterm modifyOtherKeys mode (#2081)

### Fixed

- restore phase 21 verification baseline

## [2026.3.11] - 2026-03-11

### Added

- support digit keybindings closes #1905
- add non-capturing overlays with focus control (#1916)

### Fixed

- stop wide input slice overflow closes #1982 (#2006)
- handle wide unicode input scrolling closes #1982
- normalize tab characters in Input paste to spaces (#1975)
- chain slash arg autocomplete after Tab completion
- handle tmux xterm extended keys and warn on tmux setup fixes #1872
- autocomplete highlight follows first prefix match as user types (#1931)
- add modifyOtherKeys fallback for modified enter keys in tmux
- add Kitty CSI-u printable decoding to Input component, closes #1857
- full redraw on terminal width/height resize\n\ncloses #1844

## [2026.3.5] - 2026-03-05

### Changed

- update author field across all packages

## [2026.3.4] - 2026-03-04

### Added

- rebrand to @draht/ namespace

### Changed

- update repo URLs from draht-dev/draht to draht-dev/draht
- rebrand all READMEs to draht naming and conventions
- add publishConfig for public npm access
- switch from npm to bun, replace tsx with bun runtime, add tsgo

### Fixed

- align package versions to daily versioning and use workspace:* for internal deps
- isolate blockquote rendering from default text style

## [2026.3.2-9] - 2026-03-02

### Changed

- update repo URLs from draht-dev/draht to draht-dev/draht

## [2026.3.2-8] - 2026-03-02

### Changed

- rebrand all READMEs to draht naming and conventions

## [2026.3.2-4] - 2026-03-02

### Added

- rebrand to @draht/ namespace

## [0.56.0] - 2026-03-04

### Fixed

- Fixed TUI width calculation for regional indicator symbols (e.g. partial flag sequences like `🇨` during streaming) to prevent wrap drift and stale character artifacts in differential rendering.
- Fixed Kitty CSI-u handling to ignore unsupported modifiers so modifier-only events do not insert stray printable characters ([#1807](https://github.com/draht-dev/draht/issues/1807))
- Fixed single-line paste performance by inserting pasted text atomically instead of character-by-character, preventing repeated `@` autocomplete scans during paste ([#1812](https://github.com/draht-dev/draht/issues/1812))
- Fixed `visibleWidth()` to ignore generic OSC escape sequences (including OSC 133 semantic prompt markers), preventing width drift when terminals emit semantic zone markers ([#1805](https://github.com/draht-dev/draht/issues/1805))
- Fixed markdown blockquotes dropping nested list content by rendering blockquote children as block-level tokens ([#1787](https://github.com/draht-dev/draht/issues/1787))

## [0.55.3] - 2026-02-27

- add publishConfig for public npm access
- switch from npm to bun, replace tsx with bun runtime, add tsgo

## [0.55.1] - 2026-02-26

### Fixed

- Fixed Windows VT input initialization in ESM by loading `koffi` via `createRequire`, restoring VT input mode while keeping `koffi` externalized from compiled binaries ([#1627](https://github.com/draht-dev/draht/pull/1627) by [@kaste](https://github.com/kaste))

## [0.54.1] - 2026-02-22

### Fixed

- Changed koffi import from top-level to dynamic require in `enableWindowsVTInput()` to prevent bun from embedding all 18 platform `.node` files (~74MB) into every compiled binary. Koffi is only needed on Windows.

## [0.52.10] - 2026-02-12

### Added

- Added terminal input listeners in `TUI` (`addInputListener` and `removeInputListener`) to let callers intercept, transform, or consume raw input before component handling.

### Fixed

- Fixed `@` autocomplete fuzzy matching to score against path segments and prefixes, reducing irrelevant matches for nested paths ([#1423](https://github.com/draht-dev/draht/issues/1423))

## [0.52.8] - 2026-02-07

### Added

- Added `pasteToEditor` to `EditorComponent` API for programmatic paste support ([#1351](https://github.com/draht-dev/draht/pull/1351) by [@kaofelix](https://github.com/kaofelix))
- Added kill ring (ctrl+k/ctrl+y/alt+y) and undo (ctrl+z) support to the Input component ([#1373](https://github.com/draht-dev/draht/pull/1373) by [@Perlence](https://github.com/Perlence))

## [0.51.6] - 2026-02-04

### Changed

- Slash command menu now triggers on the first line even when other lines have content, allowing commands to be prepended to existing text ([#1227](https://github.com/draht-dev/draht/pull/1227) by [@aliou](https://github.com/aliou))

### Fixed

- Fixed `/settings` crashing in narrow terminals by handling small widths in the settings list ([#1246](https://github.com/draht-dev/draht/pull/1246) by [@haoqixu](https://github.com/haoqixu))

## [0.51.4] - 2026-02-03

### Fixed

- Fixed input scrolling to avoid splitting emoji sequences ([#1228](https://github.com/draht-dev/draht/pull/1228) by [@haoqixu](https://github.com/haoqixu))

## [0.51.2] - 2026-02-03

### Added

- Added `Terminal.drainInput()` to drain stdin before exit (prevents Kitty key release events leaking over slow SSH)

### Fixed

- Fixed Kitty key release events leaking to parent shell over slow SSH connections by draining stdin for up to 1s ([#1204](https://github.com/draht-dev/draht/issues/1204))
- Fixed legacy newline handling in the editor to preserve previous newline behavior
- Fixed @ autocomplete to include hidden paths
- Fixed submit fallback to honor configured keybindings

## [0.51.1] - 2026-02-02

### Added

- Added `PI_DEBUG_REDRAW=1` env var for debugging full redraws (logs triggers to `~/.pi/agent/pi-debug.log`)

### Changed

- Terminal height changes no longer trigger full redraws, reducing flicker on resize
- `clearOnShrink` now defaults to `false` (use `PI_CLEAR_ON_SHRINK=1` or `setClearOnShrink(true)` to enable)

### Fixed

- Fixed emoji cursor positioning in Input component ([#1183](https://github.com/draht-dev/draht/pull/1183) by [@haoqixu](https://github.com/haoqixu))

- Fixed unnecessary full redraws when appending many lines after content had previously shrunk (viewport check now uses actual previous content size instead of stale maximum)
- Fixed Ctrl+D exit closing the parent SSH session due to stdin buffer race condition ([#1185](https://github.com/draht-dev/draht/issues/1185))

## [0.50.8] - 2026-02-01

### Added

- Added sticky column tracking for vertical cursor navigation so the editor restores the preferred column when moving across short lines. ([#1120](https://github.com/draht-dev/draht/pull/1120) by [@Perlence](https://github.com/Perlence))

### Fixed

- Fixed Kitty keyboard protocol base layout fallback so non-QWERTY layouts do not trigger wrong shortcuts ([#1096](https://github.com/draht-dev/draht/pull/1096) by [@rytswd](https://github.com/rytswd))

## [0.50.6] - 2026-01-30

### Changed

- Optimized `isImageLine()` with `startsWith` short-circuit for faster image line detection

### Fixed

- Fixed empty rows appearing below footer when content shrinks (e.g., closing `/tree`, clearing multi-line editor) ([#1095](https://github.com/draht-dev/draht/pull/1095) by [@marckrenn](https://github.com/marckrenn))
- Fixed terminal cursor remaining hidden after exiting TUI via `stop()` when a render was pending ([#1099](https://github.com/draht-dev/draht/pull/1099) by [@haoqixu](https://github.com/haoqixu))

## [0.50.5] - 2026-01-30

### Fixed

- Fixed `isImageLine()` to check for image escape sequences anywhere in a line, not just at the start. This prevents TUI crashes when rendering lines containing image data. ([#1091](https://github.com/draht-dev/draht/pull/1091) by [@zedrdave](https://github.com/zedrdave))

## [0.50.4] - 2026-01-30

### Added

- Added Ctrl+B and Ctrl+F as alternative keybindings for cursor word left/right navigation ([#1053](https://github.com/draht-dev/draht/pull/1053) by [@ninlds](https://github.com/ninlds))
- Added character jump navigation: Ctrl+] jumps forward to next character, Ctrl+Alt+] jumps backward ([#1074](https://github.com/draht-dev/draht/pull/1074) by [@Perlence](https://github.com/Perlence))
- Editor now jumps to line start when pressing Up at first visual line, and line end when pressing Down at last visual line ([#1050](https://github.com/draht-dev/draht/pull/1050) by [@4h9fbZ](https://github.com/4h9fbZ))

### Changed

- Optimized image line detection and box rendering cache for better performance ([#1084](https://github.com/draht-dev/draht/pull/1084) by [@can1357](https://github.com/can1357))

### Fixed

- Fixed autocomplete for paths with spaces by supporting quoted path tokens ([#1077](https://github.com/draht-dev/draht/issues/1077))
- Fixed quoted path completions to avoid duplicating closing quotes during autocomplete ([#1077](https://github.com/draht-dev/draht/issues/1077))

## [0.50.2] - 2026-01-29

### Added

- Added `autocompleteMaxVisible` option to `EditorOptions` with getter/setter methods for configurable autocomplete dropdown height ([#972](https://github.com/draht-dev/draht/pull/972) by [@masonc15](https://github.com/masonc15))
- Added `alt+b` and `alt+f` as alternative keybindings for word navigation (`cursorWordLeft`, `cursorWordRight`) and `ctrl+d` for `deleteCharForward` ([#1043](https://github.com/draht-dev/draht/issues/1043) by [@jasonish](https://github.com/jasonish))
- Editor auto-applies single suggestion when force file autocomplete triggers with exactly one match ([#993](https://github.com/draht-dev/draht/pull/993) by [@Perlence](https://github.com/Perlence))

### Changed

- Improved `extractCursorPosition` performance: scans lines in reverse order, early-outs when cursor is above viewport, and limits scan to bottom terminal height ([#1004](https://github.com/draht-dev/draht/pull/1004) by [@can1357](https://github.com/can1357))
- Autocomplete improvements: better handling of partial matches and edge cases ([#1024](https://github.com/draht-dev/draht/pull/1024) by [@Perlence](https://github.com/Perlence))

### Fixed

- Fixed backslash input buffering causing delayed character display in editor and input components ([#1037](https://github.com/draht-dev/draht/pull/1037) by [@Perlence](https://github.com/Perlence))
- Fixed markdown table rendering with proper row dividers and minimum column width ([#997](https://github.com/draht-dev/draht/pull/997) by [@tmustier](https://github.com/tmustier))

## [0.50.0] - 2026-01-26

### Added

- Added `fullRedraws` readonly property to TUI class for tracking full screen redraws
- Added `PI_TUI_WRITE_LOG` environment variable to capture raw ANSI output for debugging

### Fixed

- Fixed appended lines not being committed to scrollback, causing earlier content to be overwritten when viewport fills ([#954](https://github.com/draht-dev/draht/issues/954))
- Slash command menu now only triggers when the editor input is otherwise empty ([#904](https://github.com/draht-dev/draht/issues/904))
- Center-anchored overlays now stay vertically centered when resizing the terminal taller after a shrink ([#950](https://github.com/draht-dev/draht/pull/950) by [@nicobailon](https://github.com/nicobailon))
- Fixed editor multi-line insertion handling and lastAction tracking ([#945](https://github.com/draht-dev/draht/pull/945) by [@Perlence](https://github.com/Perlence))
- Fixed editor word wrapping to reserve a cursor column ([#934](https://github.com/draht-dev/draht/pull/934) by [@Perlence](https://github.com/Perlence))
- Fixed editor word wrapping to use single-pass backtracking for whitespace handling ([#924](https://github.com/draht-dev/draht/pull/924) by [@Perlence](https://github.com/Perlence))
- Fixed Kitty image ID allocation and cleanup to prevent image ID collisions between modules

## [0.49.3] - 2026-01-22

### Added

- `codeBlockIndent` property on `MarkdownTheme` to customize code block content indentation (default: 2 spaces) ([#855](https://github.com/draht-dev/draht/pull/855) by [@terrorobe](https://github.com/terrorobe))
- Added Alt+Delete as hotkey for delete word forwards ([#878](https://github.com/draht-dev/draht/pull/878) by [@Perlence](https://github.com/Perlence))

### Changed

- Fuzzy matching now scores consecutive matches higher and penalizes gaps more heavily for better relevance ([#860](https://github.com/draht-dev/draht/pull/860) by [@mitsuhiko](https://github.com/mitsuhiko))

### Fixed

- Autolinked emails no longer display redundant `(mailto:...)` suffix in markdown output ([#888](https://github.com/draht-dev/draht/pull/888) by [@terrorobe](https://github.com/terrorobe))
- Fixed viewport tracking and cursor positioning for overlays and content shrink scenarios
- Autocomplete now allows searches with `/` characters (e.g., `folder1/folder2`) ([#882](https://github.com/draht-dev/draht/pull/882) by [@richardgill](https://github.com/richardgill))
- Directory completions for `@` file attachments no longer add trailing space, allowing continued autocomplete into subdirectories

## [0.49.1] - 2026-01-18

### Added

- Added undo support to Editor with Ctrl+- hotkey. Undo coalesces consecutive word characters into one unit (fish-style). ([#831](https://github.com/draht-dev/draht/pull/831) by [@Perlence](https://github.com/Perlence))
- Added legacy terminal support for Ctrl+symbol keys (Ctrl+\, Ctrl+], Ctrl+-) and their Ctrl+Alt variants. ([#831](https://github.com/draht-dev/draht/pull/831) by [@Perlence](https://github.com/Perlence))

## [0.49.0] - 2026-01-17

### Added

- Added `showHardwareCursor` getter and setter to control cursor visibility while keeping IME positioning active. ([#800](https://github.com/draht-dev/draht/pull/800) by [@ghoulr](https://github.com/ghoulr))
- Added Emacs-style kill ring editing with yank and yank-pop keybindings. ([#810](https://github.com/draht-dev/draht/pull/810) by [@Perlence](https://github.com/Perlence))
- Added legacy Alt+letter handling and Alt+D delete word forward support in the editor keymap. ([#810](https://github.com/draht-dev/draht/pull/810) by [@Perlence](https://github.com/Perlence))

## [0.48.0] - 2026-01-16

### Added

- `EditorOptions` with optional `paddingX` for horizontal content padding, plus `getPaddingX()`/`setPaddingX()` methods ([#791](https://github.com/draht-dev/draht/pull/791) by [@ferologics](https://github.com/ferologics))

### Changed

- Hardware cursor is now disabled by default for better terminal compatibility. Set `PI_HARDWARE_CURSOR=1` to enable (replaces `PI_NO_HARDWARE_CURSOR=1` which disabled it).

### Fixed

- Decode Kitty CSI-u printable sequences in the editor so shifted symbol keys (e.g., `@`, `?`) work in terminals that enable Kitty keyboard protocol ([#779](https://github.com/draht-dev/draht/pull/779) by [@iamd3vil](https://github.com/iamd3vil))

## [0.47.0] - 2026-01-16

### Breaking Changes

- `Editor` constructor now requires `TUI` as first parameter: `new Editor(tui, theme)`. This enables automatic vertical scrolling when content exceeds terminal height. ([#732](https://github.com/draht-dev/draht/issues/732))

### Added

- Hardware cursor positioning for IME support in `Editor` and `Input` components. The terminal cursor now follows the text cursor position, enabling proper IME candidate window placement for CJK input. ([#719](https://github.com/draht-dev/draht/pull/719))
- `Focusable` interface for components that need hardware cursor positioning. Implement `focused: boolean` and emit `CURSOR_MARKER` in render output when focused.
- `CURSOR_MARKER` constant and `isFocusable()` type guard exported from the package
- Editor now supports Page Up/Down keys (Fn+Up/Down on MacBook) for scrolling through large content ([#732](https://github.com/draht-dev/draht/issues/732))
- Expanded keymap coverage for terminal compatibility: added support for Home/End keys in tmux, additional modifier combinations, and improved key sequence parsing ([#752](https://github.com/draht-dev/draht/pull/752) by [@richardgill](https://github.com/richardgill))

### Fixed

- Editor no longer corrupts terminal display when text exceeds screen height. Content now scrolls vertically with indicators showing lines above/below the viewport. Max height is 30% of terminal (minimum 5 lines). ([#732](https://github.com/draht-dev/draht/issues/732))
- `visibleWidth()` and `extractAnsiCode()` now handle APC escape sequences (`ESC _ ... BEL`), fixing width calculation and string slicing for strings containing cursor markers
- SelectList now handles multi-line descriptions by replacing newlines with spaces ([#728](https://github.com/draht-dev/draht/pull/728) by [@richardgill](https://github.com/richardgill))

## [0.46.0] - 2026-01-15

### Fixed

- Keyboard shortcuts (Ctrl+C, Ctrl+D, etc.) now work on non-Latin keyboard layouts (Russian, Ukrainian, Bulgarian, etc.) in terminals supporting Kitty keyboard protocol with alternate key reporting ([#718](https://github.com/draht-dev/draht/pull/718) by [@dannote](https://github.com/dannote))

## [0.45.6] - 2026-01-13

### Added

- `OverlayOptions` API for overlay positioning and sizing with CSS-like values: `width`, `maxHeight`, `row`, `col` accept numbers (absolute) or percentage strings (e.g., `"50%"`). Also supports `minWidth`, `anchor`, `offsetX`, `offsetY`, `margin`. ([#667](https://github.com/draht-dev/draht/pull/667) by [@nicobailon](https://github.com/nicobailon))
- `OverlayOptions.visible` callback for responsive overlays - receives terminal dimensions, return false to hide ([#667](https://github.com/draht-dev/draht/pull/667) by [@nicobailon](https://github.com/nicobailon))
- `showOverlay()` now returns `OverlayHandle` with `hide()`, `setHidden(boolean)`, `isHidden()` for programmatic visibility control ([#667](https://github.com/draht-dev/draht/pull/667) by [@nicobailon](https://github.com/nicobailon))
- New exported types: `OverlayAnchor`, `OverlayHandle`, `OverlayMargin`, `OverlayOptions`, `SizeValue` ([#667](https://github.com/draht-dev/draht/pull/667) by [@nicobailon](https://github.com/nicobailon))
- `truncateToWidth()` now accepts optional `pad` parameter to pad result with spaces to exactly `maxWidth` ([#667](https://github.com/draht-dev/draht/pull/667) by [@nicobailon](https://github.com/nicobailon))

### Fixed

- Overlay compositing crash when rendered lines exceed terminal width due to complex ANSI/OSC sequences (e.g., hyperlinks in subagent output) ([#667](https://github.com/draht-dev/draht/pull/667) by [@nicobailon](https://github.com/nicobailon))

## [0.44.0] - 2026-01-12

### Added

- `SettingsListOptions` with `enableSearch` for fuzzy filtering in `SettingsList` ([#643](https://github.com/draht-dev/draht/pull/643) by [@ninlds](https://github.com/ninlds))
- `pageUp` and `pageDown` key support with `selectPageUp`/`selectPageDown` editor actions ([#662](https://github.com/draht-dev/draht/pull/662) by [@aliou](https://github.com/aliou))

### Fixed

- Numbered list items showing "1." for all items when code blocks break list continuity ([#660](https://github.com/draht-dev/draht/pull/660) by [@ogulcancelik](https://github.com/ogulcancelik))

## [0.43.0] - 2026-01-11

### Added

- `fuzzyFilter()` and `fuzzyMatch()` utilities for fuzzy text matching
- Slash command autocomplete now uses fuzzy matching instead of prefix matching

### Fixed

- Cursor now moves to end of content on exit, preventing status line from being overwritten ([#629](https://github.com/draht-dev/draht/pull/629) by [@tallshort](https://github.com/tallshort))
- Reset ANSI styles after each rendered line to prevent style leakage

## [0.42.5] - 2026-01-11

### Fixed

- Reduced flicker by only re-rendering changed lines ([#617](https://github.com/draht-dev/draht/pull/617) by [@ogulcancelik](https://github.com/ogulcancelik))
- Cursor position tracking when content shrinks with unchanged remaining lines
- TUI renders with wrong dimensions after suspend/resume if terminal was resized while suspended ([#599](https://github.com/draht-dev/draht/issues/599))
- Pasted content containing Kitty key release patterns (e.g., `:3F` in MAC addresses) was incorrectly filtered out ([#623](https://github.com/draht-dev/draht/pull/623) by [@ogulcancelik](https://github.com/ogulcancelik))

## [0.39.0] - 2026-01-08

### Added

- **Experimental:** Overlay compositing for `ctx.ui.custom()` with `{ overlay: true }` option ([#558](https://github.com/draht-dev/draht/pull/558) by [@nicobailon](https://github.com/nicobailon))

## [0.38.0] - 2026-01-08

### Added

- `EditorComponent` interface for custom editor implementations
- `StdinBuffer` class to split batched stdin into individual sequences (adapted from [OpenTUI](https://github.com/anomalyco/opentui), MIT license)

### Fixed

- Key presses no longer dropped when batched with other events over SSH ([#538](https://github.com/draht-dev/draht/pull/538))

## [0.37.8] - 2026-01-07

### Added

- `Component.wantsKeyRelease` property to opt-in to key release events (default false)

### Fixed

- TUI now filters out key release events by default, preventing double-processing of keys in editors and other components

## [0.37.7] - 2026-01-07

### Fixed

- `matchesKey()` now correctly matches Kitty protocol sequences for unmodified letter keys (needed for key release events)

## [0.37.6] - 2026-01-06

### Added

- Kitty keyboard protocol flag 2 support for key release events. New exports: `isKeyRelease(data)`, `isKeyRepeat(data)`, `KeyEventType` type. Terminals supporting Kitty protocol (Kitty, Ghostty, WezTerm) now send proper key-up events.

## [0.37.0] - 2026-01-05

### Fixed

- Crash when pasting text with trailing whitespace exceeding terminal width through Markdown rendering ([#457](https://github.com/draht-dev/draht/pull/457) by [@robinwander](https://github.com/robinwander))

## [0.34.1] - 2026-01-04

### Added

- Symbol key support in keybinding system: `SymbolKey` type with 32 symbol keys, `Key` constants (e.g., `Key.backtick`, `Key.comma`), updated `matchesKey()` and `parseKey()` to handle symbol input ([#450](https://github.com/draht-dev/draht/pull/450) by [@kaofelix](https://github.com/kaofelix))

## [0.34.0] - 2026-01-04

### Added

- `Editor.getExpandedText()` method that returns text with paste markers expanded to their actual content ([#444](https://github.com/draht-dev/draht/pull/444) by [@aliou](https://github.com/aliou))

## [0.33.0] - 2026-01-04

### Breaking Changes

- **Key detection functions removed**: All `isXxx()` key detection functions (`isEnter()`, `isEscape()`, `isCtrlC()`, etc.) have been removed. Use `matchesKey(data, keyId)` instead (e.g., `matchesKey(data, "enter")`, `matchesKey(data, "ctrl+c")`). This affects hooks and custom tools that use `ctx.ui.custom()` with keyboard input handling. ([#405](https://github.com/draht-dev/draht/pull/405))

### Added

- `Editor.insertTextAtCursor(text)` method for programmatic text insertion ([#419](https://github.com/draht-dev/draht/issues/419))
- `EditorKeybindingsManager` for configurable editor keybindings. Components now use `matchesKey()` and keybindings manager instead of individual `isXxx()` functions. ([#405](https://github.com/draht-dev/draht/pull/405) by [@hjanuschka](https://github.com/hjanuschka))

### Changed

- Key detection refactored: consolidated `is*()` functions into generic `matchesKey(data, keyId)` function that accepts key identifiers like `"ctrl+c"`, `"shift+enter"`, `"alt+left"`, etc.

## [0.32.2] - 2026-01-03

### Fixed

- Slash command autocomplete now triggers for commands starting with `.`, `-`, or `_` (e.g., `/.land`, `/-foo`) ([#422](https://github.com/draht-dev/draht/issues/422))

## [0.32.0] - 2026-01-03

### Changed

- Editor component now uses word wrapping instead of character-level wrapping for better readability ([#382](https://github.com/draht-dev/draht/pull/382) by [@nickseelert](https://github.com/nickseelert))

### Fixed

- Shift+Space, Shift+Backspace, and Shift+Delete now work correctly in Kitty-protocol terminals (Kitty, WezTerm, etc.) instead of being silently ignored ([#411](https://github.com/draht-dev/draht/pull/411) by [@nathyong](https://github.com/nathyong))

## [0.31.1] - 2026-01-02

### Fixed

- `visibleWidth()` now strips OSC 8 hyperlink sequences, fixing text wrapping for clickable links ([#396](https://github.com/draht-dev/draht/pull/396) by [@Cursivez](https://github.com/Cursivez))

## [0.31.0] - 2026-01-02

### Added

- `isShiftCtrlO()` key detection function for Shift+Ctrl+O (Kitty protocol)
- `isShiftCtrlD()` key detection function for Shift+Ctrl+D (Kitty protocol)
- `TUI.onDebug` callback for global debug key handling (Shift+Ctrl+D)
- `wrapTextWithAnsi()` utility now exported (wraps text to width, preserving ANSI codes)

### Changed

- README.md completely rewritten with accurate component documentation, theme interfaces, and examples
- `visibleWidth()` reimplemented with grapheme-based width calculation, 10x faster on Bun and ~15% faster on Node ([#369](https://github.com/draht-dev/draht/pull/369) by [@nathyong](https://github.com/nathyong))

### Fixed

- Markdown component now renders HTML tags as plain text instead of silently dropping them ([#359](https://github.com/draht-dev/draht/issues/359))
- Crash in `visibleWidth()` and grapheme iteration when encountering undefined code points ([#372](https://github.com/draht-dev/draht/pull/372) by [@HACKE-RC](https://github.com/HACKE-RC))
- ZWJ emoji sequences (rainbow flag, family, etc.) now render with correct width instead of being split into multiple characters ([#369](https://github.com/draht-dev/draht/pull/369) by [@nathyong](https://github.com/nathyong))

## [0.29.0] - 2025-12-25

### Added

- **Auto-space before pasted file paths**: When pasting a file path (starting with `/`, `~`, or `.`) and the cursor is after a word character, a space is automatically prepended for better readability. Useful when dragging screenshots from macOS. ([#307](https://github.com/draht-dev/draht/pull/307) by [@mitsuhiko](https://github.com/mitsuhiko))
- **Word navigation for Input component**: Added Ctrl+Left/Right and Alt+Left/Right support for word-by-word cursor movement. ([#306](https://github.com/draht-dev/draht/pull/306) by [@kim0](https://github.com/kim0))
- **Full Unicode input**: Input component now accepts Unicode characters beyond ASCII. ([#306](https://github.com/draht-dev/draht/pull/306) by [@kim0](https://github.com/kim0))

### Fixed

- **Readline-style Ctrl+W**: Now skips trailing whitespace before deleting the preceding word, matching standard readline behavior. ([#306](https://github.com/draht-dev/draht/pull/306) by [@kim0](https://github.com/kim0))
