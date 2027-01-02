# Changelog

## [2027.1.2-1] - 2027-01-02

### Changed

- feat(chord): a package written for an earlier release of the app gets its published names as they were
- feat(chord): some paths of the HTTP component can answer under a second prefix too (mirror)

### Fixed

- Raised the optional `ws` peer range to `^8.23.4`, the first release with fixes for four High remote denial-of-service advisories (GHSA-w7p6-25gg-jppr, GHSA-rx28-c24h-x234, GHSA-8862-65x6-997w, GHSA-25qv-j4h4-x525)

## [2026.12.26-1] - 2026-12-26

### Changed

- refactor(chord): updatePrincipal compares principal keys as everything else does
- feat(chord): a principal can be updated while its links are open
- fix(chord): a plugin in another plugin's node_modules lies inside none

## [2026.12.25-1] - 2026-12-25

### Changed

- test(chord): a reload test's call waits until the page tracks its reference
- fix(chord): what the review of the removal found
- feat(chord): remove the app kit and the workers component
- fix(chord,pi-roam): a plugin nobody edited no longer says "files changed"
- fix(pi-roam): show a held list’s first failure while its watch waits for recovery
- fix(chord): a contract's params make their refusal only when one is refused
- feat(chord): acceptInstall honours cancellation; packageHashOf and buildFailure exported
- feat(chord): plugins.installed(name) becomes acceptInstall(accept, ctx): one discovery, a judge per install top
- feat(chord): plugins.installed(name) accepts an install made outside Chord

## [2026.12.22-1] - 2026-12-22

### Changed

- feat(pi-roam): stores start clean at version 1, and pi-roam migrate converts a pre-reset Pi (ERNDL-1192)
- fix(chord): give each stack test its own script so a source map's entry is not shared across cases
- docs(pi-roam): p4 in comments, docs, test names and messages is Pi Roam; test plugin names roam-* (ERNDL-1192)
- refactor(pi-roam): apps/p4 is apps/roam, its package @earendil-works/pi-roam (ERNDL-1192)

### Fixed

- remove pi references leaked by upstream sync

## [2026.12.21-1] - 2026-12-21

### Changed

- feat(chord): a locale matches another region of its language only in its script; dates and numbers in the device's own tag
- feat(chord): the web surface answers where a page's position is in its plugins' sources (ERNDL-1889)
- fix(chord): a schema snapshot holds the app's schema object itself (never copied) and walks it at its first read, not at its declaration: a facet declares every contract of the files it imports and binds few (a p4 server start made 5,203 snapshots and read 2,784, a worker made 2,551 and read about 915)
- fix(chord,p4): a Node host package the app's process loaded answers its own names (HostExports' loaded): p4's server reads /v1 and /v1/server from its own modules instead of bundling them (1,405 files, about 260 ms its server facet builds waited for at every start); from source the server listens after about 1,100 ms instead of 1,510 ms
- feat(chord,p4): a facet compiles from its compiled code kept on disk (CodeCache, vm.Script's cachedData), written after its first run; p4's server and workers keep it in the cache directory's v8/: compiling a server's 41 facets took 50-54 ms, 13-18 ms from kept code, a worker's 30 34-51 ms, 9-19 ms; nothing of it stays in the process (V8's compilation cache stays off), with GC tests
- fix(chord): a facet's imports are checked after its build, from esbuild's metafile; a build they can't vouch for (a rule broken, a link on an import's way, esbuild's own failure) is made again checked during it: a server start's 41 facet builds asked esbuild to resolve 2,350 imports again, three messages each on the server's one thread (about 650 ms where esbuild alone takes about 210 ms)
- feat(chord): serve surface files Brotli-compressed to clients that accept it
- fix(chord): a contract version's fingerprint is computed at its first read, a schema object is walked once per rule, hash64 loops by index: a p4 worker declared 2,185 versions and hashed 2,748 normal forms at its start (about 550 ms), binding a few dozen
- docs(chord): host package names' measurements and the testPlugin bullet (ERNDL-1887)
- fix(chord): host package names come from where the app's hosts load them; a require stays plain (ERNDL-1887)
- feat(chord): a plugin's import of a name its host package lacks fails the build (ERNDL-1887)

### Fixed

- remove pi references leaked by upstream sync

## [2026.12.17-1] - 2026-12-17

### Changed

- fix(chord): a kept copy of a thrown object with no prototype has none, so it reads as unprintable as the original (hot swap)
- test(chord): a required plugin's unprintable thrown value reads as its kept copy in PluginError (hot swap)
- docs(chord): rewrap the kept-error sentences to the files' width (hot swap)
- fix(chord): an aggregate's entries read as data in both walks; an errors field is data; revocation ends copy nothing (hot swap, round 3)
- fix(chord): watches and later reads get the kept copy; copying reads own data and never throws; routes, rejections, one copy per end (hot swap, round 2)
- fix(chord): registries, abort reasons and every probe as a suite case; docs (hot swap, round 1)
- fix(chord): kept failures are inert copies; a parked attempt keeps no dependency's error (hot swap, round 1)
- test(chord): a failed private retry keeps no frames of what its placement threw, its cause's included (hot swap)
- fix(chord): a kept error and an object's creator keep no retired code (hot swap)
- fix(chord): name a registry table's inputs (hot swap, review nit)
- fix(chord): a stop or abort between a source's end and the last notification cancels it (hot swap, round 2)
- fix(chord): retire by what each kept value was derived from; closed values and value-free follows keep nothing (hot swap, round 1)
- fix(chord): registries drop what a reload retired; a lost value is told once (hot swap)
- docs(chord): decisions.md: reflow the reload-state rule; p4 named as an example only (hot swap)
- fix(chord): reloadState is read-only for apps, applying in chord/surfaces; useSettled runs on changes only; tests by act (hot swap)
- docs(chord): the late successor's sibling: references taken by old UI after the apply linger, bounded (hot swap)
- fix(chord): useSettled compares snapshots with Object.is: a stable NaN settles no loop during an apply (hot swap)
- fix(chord): the terminal's sandbox keeps no registered script between runs (hot swap)
- fix(chord): the page consumes its bootstrap once; the client's reloads move around each apply; readers settle (hot swap)
- jsdom and @types/jsdom as dev dependencies for the reload-state hooks tests
- fix(chord): React readers settle after a client reload; t reads the host's language at each call (hot swap)
- fix(chord): a client host's reloads as page state, reloadState(host) (hot swap)
- feat(chord): fetchPlugin refuses an npm package over maxUnpackedBytes with FetchRefused (reason unpacked_too_large, max), not a plain Error (ERNDL-1737)
- fix(chord): export lock test judges a worker running before the archive is in place, not before exportData's cleanup resolves
- fix(chord): fetchPlugin's size bound holds on Node 22: past the bound is told by a flag, not by the pipeline's rejection
- feat(chord): evolve's member editor adds a group of members at once: addMembers (ERNDL-1868)
- test(chord): the app's serialized applyChanges, seen where an apply's build starts (ERNDL-1839)
- fix(chord): applyOnly, review round 2: what a host reports it took, a load took, or a step that threw was given counts as running (ERNDL-1839)
- fix(chord): applyOnly, review round 1: a facet a made kind holds but the plugin lost is dirty; scripts a host took beyond a build count as running (ERNDL-1839)
- feat(chord): applyOnly, a scoped apply: only the plugins a predicate takes are built or removed (ERNDL-1839)
- fix(chord): a listing's nesting check ignores case on Windows, as its paths do (ERNDL-1839)
- fix(chord): a selection of plugins and roots with only, recheck: another copy's facet in a first set, one-repository roots (ERNDL-1839)
- fix(chord): a selection of plugins, final recheck: a build also compares with first sets made while it waited (ERNDL-1839)
- fix(chord): roots in a stack with only, final recheck: a repository broken as a whole claims its selected names (ERNDL-1839)
- fix(chord): a selection of plugins, review round 1: first sets follow the latest discovery, made kinds' membership dirties (ERNDL-1839)
- fix(chord): roots in a stack with only: a broken repository claims only the selected names it covers (ERNDL-1839)
- fix(chord): roots in a stack, review round 2: every install takes its own count, held npm bounded (ERNDL-1839)
- feat(chord): the app chooses which discovered plugins load; required per plugin; discoveries in order (ERNDL-1839)
- fix(chord): roots in a stack, review round 1: a build's baseline from its start, one owner per file, installs refused over shadows (ERNDL-1839)
- feat(chord): roots in a stack: a Pi's own plugins shadow the shared ones, problems attributed by listing, installs kept per physical plugin (ERNDL-1839)

### Fixed

- rebrand @earendil-works/chord to @draht/chord in the reloads.ts comment
- rebrand @earendil-works/chord to @draht/chord in plugins.test.ts

## [2026.12.16-1] - 2026-12-16

### Changed

- fix(chord): fetchPlugin round 3: the guide calls the standalone export; pipeline alone owns the file's close and takes the signal as is; docs rewrapped (ERNDL-1737)
- fix(chord): fetchPlugin round 2: a package bounded by its archive's bytes decompressed (no tar header parsing), read through one owned pipeline that closes the file; a cancelled spawn failure rejects with the context's reason (ERNDL-1737)
- fix(chord): fetchPlugin review: claims its folder first and removes only that; output kept as a 64 KiB byte tail, npm's never parsed (the unpacked size summed from the tarball's headers); Windows' taskkill joined, the command killed alone when it fails; relative folders; aborts reject with the context's reason (ERNDL-1737)
- feat(chord): fetchPlugin, installPlugin's fetch alone (no discovery, naming or dependencies; an npm package bounded by its unpacked size before extraction); install commands in a process group killed and awaited on abort (ERNDL-1737)
- fix(chord): crossed never throws: a revoked proxy or a ChordError with throwing getters crosses by its safe message, its code and reason only when they read as strings (ERNDL-1842)
- fix(chord): a thrown value no string conversion reads is named by its type in PluginError and crossed (ERNDL-1842)
- feat(chord): select plugin folders with PluginRoot.only without changing their root
- docs: run instructions no longer name a machine-local wrapper script
- feat(chord): export the file watcher as @earendil-works/chord/files (ERNDL-1840)
- test(chord): the relative page entry's memo test compares with the page path the child expects, not a POSIX pattern
- fix(chord): worker bases round 3: the memo admits an entry synchronously and only when it is absolute and normalized (a .. after a link is another file to esbuild than to the kernel), so a close before the owner's build settles is seen and a bypassed build starts at once; tests without the wait counters
- fix(chord): worker bases round 2: the memo keeps only an absolute entry naming a file whose real path lies under its directories, page bases as worker bases (a relative entry, a link out, a directory: built every time); the closed-joiner tests own the build first and see the joiners waiting
- fix(chord): worker bases round 1: esbuild gets the worker entry as given, with a memo or without; the memo keeps only an entry naming a file whose real path lies under its directories, keyed as spelled with the working directory; slices and decisions name worker bases
- feat(chord): BuildMemo keeps worker bases: createWorkers({ memo }) forks from the bundle another component of the process built for the same entry and conditions, each writing it into its own directory; Chord's workers tests pass one memo per file over the checkout
- fix: update deps with npm audit advisories, deny dependency install scripts
- test(chord,durable): round 1: the stylesheet apps take a port the system picks; the split rule names a describe's slow cases; head comments say why
- test(chord): the stylesheet cases that wait out the 10 s bound in their own file, styles-timeouts.test.ts
- test(chord): split the suite's slowest files by describe: workers.test.ts into workers, -failures, -stop, -rollout; app.test.ts into app, -base-code, -export
- fix(chord): test a nested retry during a private retry's placement (hot swap)
- fix(chord): a private retry is placed before it holds (hot swap, review round 1)
- fix(chord): a remote object keeps its failure with its stack as text (hot swap)
- fix(chord): a shared remote object keeps no consumer's contract (hot swap)
- fix(chord): ERNDL-1854 round 2 nits: a reference's queries members made with its other members; INERT's comment and the CHANGELOG reworded (ERNDL-1854)
- fix(chord): ERNDL-1854 round 1: staging's readers take only a named query the object or a reference declares (ERNDL-1854)
- fix(chord): staging takes a list over a named query of a reference whose contract has an ordered or followed member; sign-in's server facet reloads while a person holds their sign-ins (ERNDL-1854)
- fix(chord): the skipped-directory watcher test counts only the scans it asks for (badlogic/pi-mono#13193)
- fix(p4): html-widgets: the review rounds' fixes (ERNDL-1642) (badlogic/pi-mono#13186)
- docs(chord): ERNDL-1851 review nits: a blank line, a rewrapped rule, the fan test's comment (ERNDL-1851)
- docs(chord): an on routine's follow before its wait is for cost; a fan-in count guards it (ERNDL-1851)
- fix(chord): an on routine takes its watch in openWhenValued's callback, in the turn its first value appeared (ERNDL-1851)
- fix(chord): an on routine waits with openWhenValued, opens in the turn its follow gave a value, ends quietly on an ended source (ERNDL-1851)
- fix(chord): an on routine holds its source followed until its watch opens, and asks it right after it subscribed (ERNDL-1851)
- docs(chord): a build started while another unskips its test folder is made again, in the decision; the watcher's header rewrapped
- docs(chord): the watcher paragraphs and the test-folder bullet rewrapped
- fix(chord): a build reading from a test folder another build unskipped just before it started, its listing missing at the start and there at the end, is made again
- test(chord): FacetCache's own read and write failures injected at the named calls (EACCES), so the case holds as root and on Windows
- fix(chord): a skipped test folder skips only its contents and stays its parent's name, so watching it for an importer changes no other listing; every rescan part not held, a subtree too, joins the listings
- fix(chord): a test folder is never part of a folder view; its importers compare it through listings, a build made again when it read from a folder skipped at its start (the folder itself a link too)
- fix(chord): a held directory a tree covers, scanned alone, joins the listings as a rescan's part does; a skipped directory never joins its parent's listing
- fix(chord): FacetCache's own file system failures are misses on a read and keep nothing on a write: a lookup answers what the build answers
- fix(chord): FacetCache never makes a removed run directory again: a stopped run's jobs write nothing
- docs(chord): the facet build cache's measured savings on p4's heaviest test files
- feat(p4): the test runner owns the run's facet build cache (P4_FACET_CACHE: a folder made for the run and removed at its end, one the caller names kept); the wrapper script goes
- fix(chord): a rescan's part keeps its directory's listing true, node_modules and .git are no names of any listing, and a test folder a build reads from is watched and the build made again; docs for the cache's checkout contract
- fix(chord): FacetCache keeps and takes only the facets of plugins in the run's unchanging checkout, by absolute paths, with a tripwire of real, unlinked input files; copies build every time; cache I/O never turns a build into a throw
- fix(chord): a scoped CSS module's imports resolve from its file's absolute path again (a declared dependency's @import), its source map name staying relative
- feat(chord): the plugins' file watcher scans a tree once at a start: directories watched before their listing, rescans of the parts asked for, plugins' test folders not watched
- feat(chord): a facet build cache for test harnesses (FacetCache): a test run's facets kept on disk, taken while the watcher's record of their build holds, also in a copy of the root at the same depth
- fix(chord): a facet's stylesheet names its CSS modules in its source map relative to the plugin, so the same files build the same stylesheet and name in any checkout
- docs(chord): one file watcher, the marks compared with what runs (ERNDL-1781)
- feat(chord): the plugins' marks compared with what runs, on the file watcher (ERNDL-1781)
- feat(chord): a file watcher: trees and directories, stat-first rescans on events, sweeps, verifies and rereads (ERNDL-1781)
- feat(chord,p4): routes read the request's framer; Files' page route names it in frame-ancestors (ERNDL-1820)
- fix(chord): export AcceptOptions; slices.md row for ctx.admittedOrigin; host-link's head says relay origin
- feat(chord): a call reads the origin its link was admitted from (ctx.admittedOrigin)
- fix(chord): a waiting watch rechecks only on a last value gained or a move onto an ended chain (ERNDL-1797)
- fix(chord): watch waits wake on a failure gaining a last value; ends and reentrancy checked (ERNDL-1797)
- fix(chord): watch() waits through a failure before the first value instead of rejecting (ERNDL-1797)
- fix(chord): a second lost worker link within a minute fails the address also when its last holder left in between (ERNDL-1786)
- fix(chord): a running worker that closed its own link and exited 0 is a lost link, not a crash (ERNDL-1786)
- fix(chord): run ssh in batch mode for plugin installs (badlogic/pi-mono#13082)
- docs(chord): uuid.ts's header names Chord's own new ids (ERNDL-1745)
- feat(chord): Chord's own random ids are UUIDv7: folder ids, telemetry scopes, the import aside (ERNDL-1745)
- feat(p4, chord): restore tells backups apart by when each last backed up (ERNDL-1748)
- feat(chord): followedNames(contract), the followed state members of a contract's current version; the page's holds follow the followed members they read (ERNDL-1744)
- docs(chord): host.usableRegistry and the first-render registry reads in design §3, §17, §23, the READMEs and the changelog (ERNDL-1744)
- feat(chord): useRegistry and TuiScope.registry read a usable registry in the first render (ERNDL-1744)
- feat(chord): host.usableRegistry, a synchronous registry read for code outside objects (ERNDL-1744)
- docs(p4): the id rule in the guides, without overstating scope or order (ERNDL-1745)
- feat(chord): export uuidv7 from the root for apps' own ids (ERNDL-1745)
- fix(chord): Node tests wait for file events and timers, not fixed sleeps
- feat: run every package's vitest suite as one run
- docs(chord): rewrap the 1721 reload-drain decision (ERNDL-1721)
- docs(chord): every guide and summary states the denial exception; a reload's retirement as one tagged state (ERNDL-1721)
- fix(chord): a call spared by a readmission inside a reload's fate is retired as it is spared; the reload's waits stated as they are (ERNDL-1721)
- fix(chord): a call that committed answers through a denial too; a reload ends a spared call once its attempt's drain is over (ERNDL-1721)
- fix(chord): a removal's throw never replaces a first attempt's fault; an ended request's wait leaves the clock (ERNDL-1726)
- fix(chord): what a contained step after a reload's commit leaves (ERNDL-1726)
- docs(chord): the owner approved the reload_step_failed onError kind (ERNDL-1726)
- docs(chord): the 1725 entry's deferral points at ERNDL-1726's containment (ERNDL-1726)
- fix(chord): a reload never rejects halfway after its commit: the steps after it are contained per item (ERNDL-1726)
- docs(chord): the owner approved the reload fate decisions; restart needed after a post-commit throw deferred (ERNDL-1725)
- docs(chord): rewrap §21's handover paragraph; #retryActivating's closing as a const (ERNDL-1725)
- fix(chord): the holds kept for a successor go when its factory bound, it was denied or it failed (ERNDL-1725)
- fix(chord): a replaced parked attempt's close is its ending, its references the handover's; no ending waits for a successor (ERNDL-1725)
- test(chord): a spared call and a routine's abort listener that ends its object during a reload's restart (ERNDL-1725)
- fix(chord): one owner per teardown across a reload fate; holds handed over to the current successor (ERNDL-1725)
- fix(chord): a fate's start re-reads the object after app code; old teardown owned before holders are told (ERNDL-1725)
- fix(chord): a reload fate is decided when it starts; one fate's throw never stops another (ERNDL-1725)
- docs(chord): rewrap ProviderSide.#run's doc (ERNDL-1721)
- fix(chord): a served call is its handler's context and its own chain node, with no allocation per call; the call chain in its own file (ERNDL-1721)
- fix(chord): over a link a committed call answers through a failure of the object's next instance (ERNDL-1721)
- docs(chord): a reload cuts a spared call even mid-drain; the committed-call bullet in sub-bullets (ERNDL-1721)
- fix(chord): spared calls end at the transitions every path passes: a denial shown, a reload's commit, the object's end (ERNDL-1721)
- fix(chord): a spared call stays reachable and cancellable until its answer settles; an abort's first cause is final (ERNDL-1721)
- fix(chord): a call that committed answers through a change of its admission (ERNDL-1721)
- fix(chord): GC tests wait for V8's background compiles; one more FSEvents settle in plugins.test.ts
- docs(p4,chord): the last comment lines over 120 columns wrapped (ERNDL-1704)
- fix(chord): an API's published file resolves as Node resolves the package's exports: the most specific pattern, every * of the target replaced; its own test file (ERNDL-1704)
- fix(chord): an API's published files resolve under its conditions alone; other imports as without them; the single-file exemption is for copied files only (ERNDL-1704)
- fix(chord): a single-file plugin may import an API's published files, whose own relative imports are the API's (ERNDL-1704)
- feat(chord): refuse a host package's other paths instead of bundling a second copy (ERNDL-1704)
- feat(chord): files an app's API publishes are copied and tracked (ERNDL-1704)

### Fixed

- fetchPlugin names an oversized npm package on Node 22 too
- rebrand fetchPlugin guide import path to @draht/chord
- restore chord src READMEs after upstream sync
- restore packages/chord/src/host/README.md to main

## [2026.12.11-1] - 2026-12-11

### Changed

- fix(chord): plugin watcher tests wait for macOS FSEvents between fixture writes, watch starts and applies
- fix(chord): the base's entry resolver answers only its own specifier, chord:base-entry (one call per build)
- fix(chord): lazy page modules, review round 1
- feat(chord): lazy page modules: a literal import() in a page's base code is a chunk loaded at the first call
- fix(chord,env): two tests that failed under test.sh on macOS
- fix(chord): ERNDL-1588 round 1: the directory itself by the relative path, not by spelling (within(): a trailing separator, a case Windows ignores); the redundant equalities beside inside() gone; tests of a ..x folder's package and install top, Windows path rules and a directory entry in the build memo (ERNDL-1588)
- fix(chord): a file or folder whose name starts with .. lies inside its directory: one inside() helper (discover.ts) replaces the five checks that read every relative path starting with .. as leaving (build, watcher, discovery, pluginFile, the build memo) (ERNDL-1588)
- fix(chord): sameJson compares values nested any depth: past 256 levels it walks a list of pending pairs instead of recursing, so 5,000-deep values no longer overflow the stack

### Fixed

- rename @earendil-works/chord to @draht/chord in the picked chord pluginFile tests

## [2026.12.8-1] - 2026-12-08

### Changed

- fix(chord,p4): process locks on macOS and the BSDs are kernel locks that end with their holder (badlogic/pi-mono#12635)
- docs(chord): the build memo's decision names the owner's approval of the contract form, 2026-12-08 (ERNDL-1586)
- docs(chord): the keeper's should and nit: slices.md's What exists and feature map name the build memo and the build.ts input rule; base.md's testing.ts ranges (ERNDL-1586)
- fix(chord): Astra's round 4: BuildMemo.base takes and returns a BaseBundle (a kept base is no later caller's type); an entry under a directory named ..x is under the memo's (a .. component, not a prefix); the guard's docs say it detects changed recorded inputs only (ERNDL-1586)
- docs(chord): Opus's S11: a developer's edit during a run also fails the test processes then running whose kept base read the file (at their exit); rerun them (ERNDL-1586)
- fix(chord): round 4 of the build memo: a page base kept for the test process's life by its request, under the harness's contract that the checkout does not change, no validation (the walk, the closed world and BaseBundle.lookups gone); changedInputs() for the contract's guard, p4's harness failing a test process at its exit when a kept input changed (ERNDL-1586)
- fix(chord): round 3 of the build memo: a link or a lookup leaving the memo's directories keeps nothing (the base records its lookups), the resolution paths above probed not listed, overlapping directories walked once (ERNDL-1586)
- fix(chord): Opus's round-2 should: a base that read a file in a directory above the memo's is not kept; the walk's dead break gone (ERNDL-1586)
- docs(chord): Opus's recheck nits: the memo's request is BundleRequest (base-process.ts has BaseRequest), comments wrapped at 120 columns, no stray blank line in Fixed (ERNDL-1586)
- fix(chord): round 2 of the build memo: the page base only, checked against the closed world its resolution could consult (no facet memo, measured); p4's roots of links per server again; NODE_OPTIONS and cleanup tests (ERNDL-1586)
- fix(chord): round 1 of the build memo: kept builds compared by the region their resolution could consult, one per slot, waits bounded by the waiter's context, one build per slot after a rejection; p4 roots of links shared only for the checkout, no memo in a release (ERNDL-1586)
- fix(chord): a build reads and records every own or copied file, one of an extension with no loader of its own (.txt) with esbuild's default: an edit of it reaches the sweep (ERNDL-1586)
- feat(chord): a build memo for test harnesses; p4's test servers share one per process (ERNDL-1586)

## [2026.12.7-1] - 2026-12-07

### Changed

- docs(chord): what a worker runs cites no private decision numbers; the feature map names the directory (ERNDL-1548)
- fix(chord): round 1 of the facet's directory: p4's /v1 exports LoadedScript, the comments and changelog name the directory, a page keeps an unchanged facet (ERNDL-1548)
- fix(chord): a facet is bound to its plugin's directory: the same script from another directory is evaluated again and shipped to workers (ERNDL-1548)
- docs(chord): slices.md's entry on a plugin as a folder of a repository with round 1's parts and a §21 row in the feature map; the §21 text and discovery's and the watcher's comments touched here say their reasons in plain words (ERNDL-1542)
- fix(chord): a build walks the import path the resolution selected (its extension or a directory's index) for the links it went through, so an extensionless import of a linked file is rebuilt when the link is retargeted (ERNDL-1542)
- fix(chord): a build records the links its relative imports went through and a link pointing elsewhere rebuilds the reader (no byte comparison of aliases); workspace membership by npm's own rule, ported from @npmcli/map-workspaces; an install's completion compares the installed bytes with the latest a discovery found, an event no discovery saw keeping its mark; one Owner per package.json in a build (ERNDL-1542)
- fix(chord): a link change where a resolution led rebuilds its readers (the path through links to a linked directory's index or a file a forwarder re-exports is an input); workspaces matched in npm's order with a trailing slash; every install top a package file was admitted from is recorded, and a package's own imports are checked against every package.json admitting it; an explicit install clears the mark its discovery made for the bytes it installed; review nits (ERNDL-1542)
- docs: round 1: pluginTitle takes the declared name in target §5, §19 and recipes; VIEW_ID_PATTERN a plugin name's characters; Chord's design §21, decisions, plugin-authoring and README on a linked repository counting as the root's, installPlugin refusing a one-repository root and taking the kinds, a root package.json that can't be read, globs through links, install marks from what is installed, npm workspace matching, testPlugin's root and kinds; testHarness takes a repository; lines rewrapped (ERNDL-1542)
- fix(chord): example 102 waits for the watcher with a deadline; build's and install's comments say what the code does (ERNDL-1542)
- fix(chord): install marks compare what is installed (a package's bytes with its install top's; an install counts the bytes its discovery read, a later edit asks again, a first package.json asks); an install rebuilds every facet that bundled a package from its top; a bare import is checked against its own file's package.json only; a link a source file was reached through is an input; workspace tops matched as npm does (braces, ! exclusions); the watcher looks up package.json events by path; installPlugin takes the app's kinds (ERNDL-1542)
- fix(chord): discovery reports a root whose package.json can't be read and takes none of its folders; one rule for whether a package.json lists plugins (discovery, installPlugin, testPlugin); globs follow in-repository links and read only folders a remaining segment may match; an install checks a repository with discovery's own overlap rules; testPlugin finds a scoped plugin's root above its scope folder (ERNDL-1542)
- docs: plain plugin names and Chord's plugin layout: Chord's design §21, plugin-authoring, decisions, slices, CHANGELOG; p4's target §2/§3/§19/§21/§23/§26, names, plugins §1 layouts and the copy rule, page, data, apps, testing, base, things, things-decisions 224, recipes, README (ERNDL-1542)
- feat(chord): a build counts a repository linked into its root as the root's (main's placement by the discovered plugins, kept for repositories); the plugin examples on repositories and the layout example 102 (ERNDL-1542)
- feat(chord): a plugin is a folder of a repository: discovery by repositories (one plugin, its facets at the top or in src/, or chord.plugins folders), named by its folder's path; dependencies from the nearest package.json, installed once per install top; builds copy any file of the root and check bare imports against the importing file's package.json; the host-kind import check removed; p2's built-ins one repository (ERNDL-1542)
- docs(p4): the registration check's wiring, sign-in's paths and package names marked (ERNDL-1542, planned); route() built in names.md; the base's host kinds as the exception to p4.; slices.md records Chord's names losing ~ (ERNDL-1539)
- feat(chord): a restricted name is [a-z0-9@/._-]: ~ is no name character, so an app may delimit names with it (ERNDL-1539)
- docs: slices.md's Brands entry and feature-map row cover the store half (KeyOf via ValueOf, comparisons by the column's type, replacePrefix<T>, branded defaults, the widening, their tests); the CHANGELOG names the stricter store types under Breaking Changes; target §2's /v1/web names PaneId and PaneGroupId; README's notes ranges; prose lines within 120 columns (ERNDL-1537)
- feat(chord): a table's key keeps each key column's own type, and typed comparisons infer from the column alone (NoInfer): swapped, parent-branded or plain values in keys and conditions are type errors (ERNDL-1537)
- feat(chord): str<T>, int<T>, num<T> take any string or number subtype: another library's brand (Durable's ids) fits, a literal union is the author's promise (ERNDL-1537)
- feat(chord): brands take a default; replacePrefix<T> keeps a branded column's type (ERNDL-1537)
- feat(chord): brands: Brand<B, N> and str<T>(), int<T>(), num<T>(), types only (ERNDL-1537)
- docs(chord): slices.md records a reference that goes away keeps its last state (ERNDL-1536)
- docs(chord,p4): docs pass for a reference that goes away (ERNDL-1536)
- fix(chord): the not-granted failure kept at a reference's end keeps no host (ERNDL-1536)
- fix(chord): review round 1 part C recheck (ERNDL-1536)
- fix(chord,p4): review round 1 part C (ERNDL-1536)
- fix(chord): review round 1 part B (ERNDL-1536)
- fix(chord,p4): review round 1 (ERNDL-1536)
- feat(chord): a reference that goes away keeps its last state for sync reads (ERNDL-1536)
- test(chord): the node web and reload suites' waits have no deadline of their own; a case that times out names the wait it stopped in
- feat(chord): a hold declares the followed members its holder reads (host.hold/host.get { follow }, HoldOptions, FollowedName<C>): the reference follows them for its life and the hold names them; when it binds the live instance at the object's own version and fingerprint its first answer waits for them (the bound carries the rows), elsewhere they come by their own start; followMembers adds names later; a hold on a draining instance sends its version's mapping, a follow's indexes are read off the version it binds, a pending hold doesn't resend a told failure (ERNDL-1476)
- fix(chord): an archive or batch with a bool index column imports (ERNDL-1269)
- docs(chord): benchmarks names perf-open's measurement in words, not a private path (ERNDL-1477, keeper nit)
- docs(chord): docs pass for answers past the window: slices entry, relay forwarding, protocol 5 wording, Path.releasedOn, reflows (ERNDL-1477)
- fix(chord): only a bound from the link a relayed hold is held on, or a denial released it on, spends its answer; a stale one marks no replacement (ERNDL-1477 round 9)
- docs(chord): a relayed hold's first bound forwarded, even empty, marks its re-holds rebind; the test checks delivery after the ack; changelog titles (ERNDL-1477 round 8)
- fix(chord): a first bound forwarded empty still spends the hold's answer: later re-holds carry rebind (ERNDL-1477 round 8, code and test; docs follow)
- fix(chord): a relay forwards a filtered bound or state empty, as a filtered event, so acks credit in order (ERNDL-1477 round 7)
- fix(chord): a relay forwards a first bound after its waiting state; an ack passes once over pending calls; one answer microtask per turn (ERNDL-1477 round 6)
- fix(chord): cut back to a hold's first bound past the window, the rest the window as it was; invariants in design §3 (ERNDL-1477)
- fix(chord): a follow during a pending rebinding is answered; an ack doesn't split a turn's rebindings (ERNDL-1477 round 4)
- fix(chord): a rebinding's fresh start is a push; rebindings of one turn share one bound (ERNDL-1477 round 3)
- fix(chord): a relay's re-hold carries hold.rebind and binds as a push; no relay-side pacing (ERNDL-1477 round 2)
- fix(chord): answers after the waiting state, a relay's readmission paced as a rebinding, one fresh start per member (ERNDL-1477 round 1)
- docs(chord): answers past the window in design §3/§11/§22, decisions, slices, benchmarks, changelog (ERNDL-1477)
- feat(chord): answers go past the flow-control window, pushes stay under it (ERNDL-1477)
- test(chord): a missed collection says whether the object went later (pending work) or stays retained, and the GC cases of remote references assert the hosts reported nothing (ERNDL-1412)
- fix(chord): the tests' waits for an assertion have no deadline of their own: vi.waitFor and expect.poll become waitFor (ERNDL-1412, D737)
- fix(chord): the reload drain case shows the drain bound by a lower bound on the time, not an upper one (ERNDL-1412)
- fix(chord): the TUI tests' waitFor and the flood's poll have no deadline of their own (ERNDL-1412, D737)
- fix(chord): the launcher's three-Ctrl-C case paces its keys by what the launcher read, not the test's clock (ERNDL-1412)
- fix(chord, durable): a case's hang guard is 120 s, as the node:test suites'; waits have no deadline of their own and a failed case names the waits it was stuck in (ERNDL-1412, D737)
- fix(chord): the worker's SIGTERM and disconnect case starts its two workers at once (ERNDL-1412)
- fix(chord): the failed-stylesheet case waits for the old stylesheet's removal, a frame after the reload (ERNDL-1412)
- fix(chord): the stall cases end the stall on an event and keep the heartbeat above a loaded machine's pauses (ERNDL-1412)
- fix(chord): retry-on's GC case takes its weak references while the object is held (ERNDL-1412)
- fix(chord): routines' tests wait for the calls they expect, not a 5 ms timer (ERNDL-1412)
- fix(chord): http's close case ends its quick route on an event, not a 30 ms sleep (ERNDL-1412)
- fix(chord): bindings' one-member case counts the sets made instead of reading the heap (ERNDL-1412)
- fix(chord): admission's three timing ratios become counted assertions (ERNDL-1412)
- fix(chord): telemetry-sqlite's same-millisecond case stops the monotonic clock too (ERNDL-1412)
- fix(chord): the medium-string codec guard counts encodes instead of timing them (ERNDL-1412)
- fix(chord): read-plan's probe-text guard counts comparisons instead of timing them (ERNDL-1412)
- fix(chord): run the watcher's /proc/self/fd tests on Linux only

### Fixed

- make bun run check pass after upstream sync

## [2026.12.6-1] - 2026-12-06

### Changed

- docs(chord): ERNDL-1411: list-lifecycle.ts' comments say the shared lifecycle in words (ERNDL-1411)
- docs(chord): ERNDL-1411 docs pass: the whole list's no-end rule from its declaration, the follow's threshold, rewraps (ERNDL-1411)
- fix(chord): ERNDL-1411 round 2: a whole list forgets the kept end at its declaration (ERNDL-1411)
- fix(chord): ERNDL-1411 round 1: staging's list handle, overload order, no kept end (ERNDL-1411)
- feat(chord): a list read whole, self.list without options (ERNDL-1411)
- refactor(chord): a document's fingerprint is schemaFingerprint, pinned equal by a test; fingerprint.ts's head names a schema's fingerprint (ERNDL-1379)
- feat(chord): schemaFingerprint(schema, name), the fingerprint of a schema's normal form as documents keep it, exported for an app's own stored shapes (a schema built anew with the same shape has the same fingerprint; optional and required differ; a schema outside the vocabulary throws naming it) (ERNDL-1379)
- fix(chord): ERNDL-1406: BoundsLayout's local lead term named leadTerm (ERNDL-1406)
- fix(chord): ERNDL-1406 keeper follow-ups: a list's text in updateWhere and deleteWhere named in the CHANGELOG and design §10, with a write test; comment lines rewrapped; p4's plan recorder reads WITH statements too (a list's arms) (ERNDL-1406)
- docs(chord): ERNDL-1406 docs pass: benchmarks.md's two-list count says one CTE per list term (ERNDL-1406)
- fix(chord): ERNDL-1406 round 4: the list-encoding map only for a plan with a listed lead (ERNDL-1406)
- fix(chord): ERNDL-1406 round 3: the lead's list known from the render (ConditionSql.list takes the term; each term's JSON kept for the arms, no second walk of the condition), the bounds layout in BoundsLayout; counted test over 128 chained filters, a term standing twice (ERNDL-1406)
- fix(chord): ERNDL-1406 round 2: a plan shape is shared only where it renders alike: one list CTE per inArray term in render order (no array identity), counts' bounds layout apart from row plans', sameAs comparing the bounds layout, lead, arms' rest and lists; counts and unarmed plans render lists plainly; the probes as named tests (ERNDL-1406)
- fix(chord): ERNDL-1406 round 1: every list of the condition in a materialized CTE the arms read once (ERNDL-1403's count holds with two lists); a bound written as its length and a mask of its first 30 positions, past them whole (an order of any width pages right); a list's text as stored (a lone surrogate U+FFFD in its JSON and its arms); one encoding a plan, no arms for counts; the probes as named tests; design and benchmarks figures from the tests' setups (ERNDL-1406)
- fix(chord): a paged read seeks to its cursor within a fixed key: bounds leave the order columns the condition fixes to their value, come before the condition, and a page continuing within a listed lead column reads in arms of one statement; counted through a visit-counting SQLite facade (one key of 3,000 rows: 3,029 rows visited, was 49,500); bench case, example 98, design §10, benchmarks (ERNDL-1406)
- docs(chord): ERNDL-1403 keeper nits: lines of 121 columns rewrapped in design §10's bullet, example 97's header and listCounting's comment (ERNDL-1403)
- docs(chord): ERNDL-1403 docs pass: slices.md names pagedRows, the prefetch and the facade's test; benchmarks.md counts json_each(?) placeholders; example 97 states the prefetch (ERNDL-1403)
- fix(chord): ERNDL-1403 round 2: the split-key case reads its first page once; the list-counting facade's test in its own file (ERNDL-1403)
- fix(chord): ERNDL-1403 round 1: the bound is on values bound, not a page's time (the prefetch stated); the list counter counts only json_each(?) slots; the split-key case splits a key; one pagedRows generator for both rows(); docs and example nits (ERNDL-1403)
- fix(chord): rows() pages by at least the values its condition's lists bind, so a read naming n keys binds its list at most once per n rows, not on every page of 100 (n + rows values at most, was n × p); counted through a SQLite facade; bench case, example 97, design §10, rule 17, benchmarks (ERNDL-1403)
- test(chord): the ordered member over a changing input of the owner's values restarts at a first page of projected rows; docs: the touched paragraphs say their old decision numbers in plain words, two comment lines reflowed (ERNDL-1399)
- feat(chord): an ordered member over a changing input: self.ordered(over, attach) over a writable lets go of the attachment at each new value (a token per input in the lists' reads; a stale call, end, settlement or attach throw counts nothing) and starts every list's window again at a first page of the new input within the same list object; a more reconciles the input first; a paused list keeps no read (ERNDL-1399)
- fix(chord,p3): sync reads each batch once and few large commits at a time; backup's bench (ERNDL-1156)

## [2026.12.3-2] - 2026-12-03

### Fixed

- raise chord's ws range to ^8.23.0, fixing a memory-exhaustion DoS from unbounded pong replies

## [2026.12.3-1] - 2026-12-03

### Changed

- docs(chord): the docs pass: rows() in design §10's example, the records bullet reflowed, plugin-authoring's entry reads named, slices.md's allocation test as built (ERNDL-1395)
- docs(chord): rows()'s cost through an overlay as O(adopted keys + overlay keys), the two entry reads told apart from rows(), residency's stale mentions, the canceled items marked (ERNDL-1395)
- fix(chord): rows() through an overlay counted for every key it walks (sparse, every row updated, every row deleted); example 95 the directory alone; the oracle's copy and comments (ERNDL-1395)
- docs(chord): a cached member's read handle is read only by a step check's read; the canceled queries served from memory no longer named as a reader (ERNDL-1395)
- docs(chord): rows() in design §5 and §10, plugin-authoring, the store README, the changelog and slices.md; the canceled carry-over entries marked superseded by the World (ERNDL-1395)
- feat(chord): a cached table's rows iterable, CachedRead.rows(), on the owner's handle and through a step check's overlay (ERNDL-1395)
- docs(chord): a comment in cache.ts within 120 columns (ERNDL-1390, keeper)
- docs(chord): an index's where in stored form, in design §10 and the changelog's fixes (ERNDL-1390)
- fix(chord): a where with a host(...) column refused by the types beside others; an index's own where in stored form (ERNDL-1390)
- docs(chord): the archive bench's figures in benchmarks.md (ERNDL-1390)
- docs(chord): a cache's where as built: stored form, key columns, host refused, narrowed bulk selections, the index reads' + terms, Memory (ERNDL-1390)
- fix(chord): the load's unused definition binding dropped (ERNDL-1390)
- bench(chord): the archive section's workspaces with the World's ordered index recent, distinct times, the splices counted (ERNDL-1390)
- fix(chord): a cache's where in stored form, on key columns, interned only as a record keeps it; bulk writes select only kept rows (ERNDL-1390)
- docs(chord): a cache's where in design §10, plugin-authoring, the store README, slices, the changelog; example 94 (ERNDL-1390)
- test(chord): the where tests' commits through one helper, no comma operator (ERNDL-1390)
- bench(chord): the archive section: the proof's largest project out of a cache's where in one commit, the queue's pause, the memory released (ERNDL-1390)
- feat(chord): a cache keeps only the rows its where holds; a row leaving it leaves the cache (ERNDL-1390)
- docs(chord): the commit feed as built: either declaration order, ended without a cache, a quiet commit allocating nothing (ERNDL-1389)
- test(chord): the commit feed's cost guard samples the quiet dispatch's allocations, not its bytecode (ERNDL-1389)
- docs(chord): the commit feed in the host README; design §10's feeds are above the commit step (ERNDL-1389)
- docs(chord): example 93 removes a member's ticks in that workspace only (ERNDL-1389)
- fix(chord): the commit feed dispatched in one pass, a Set of listeners, ended by its attempt (ERNDL-1389)
- docs(chord): the commit feed of an object's caches in design §10, plugin-authoring, slices and the changelog (ERNDL-1389)
- feat(chord): self.subscribeCommit, one call per commit with every changed cache of an object (ERNDL-1389)
- fix(chord): useRegistry takes R | undefined and never shows another registry's value after R changes; p4's hand-made copy (useAppRegistry) goes, and an app address takes its opened workspace with its hold as one value (ERNDL-1254)
- docs(chord): the cached tables' bench runs name the commits they landed as (ERNDL-1382)
- docs(chord): cached tables' docs rewrapped at 120, the Durable Object's refusal as measured, the per-key read-back cost's profile logs named (ERNDL-1382)
- docs(chord): cached tables' figures from the JSON-array read-back's run, the costs named for what they measure (ERNDL-1382)
- docs(chord): the ordered index's move comment without the prototype's share (ERNDL-1382)
- bench(chord): the cache bench's costs named for what they measure, refusing a workload of uneven or too few workspaces (ERNDL-1382)
- test(chord): a change's row key guarded: made once for a key of several columns, the row's interned value for one (ERNDL-1382)
- fix(chord): a cache reads a commit's changed keys back by one statement, the keys bound as one JSON array (ERNDL-1382)
- docs(chord): the load of 2,000,000 cached rows measured, with its heap (ERNDL-1382)
- docs(chord): cached tables' targets re-stated per part, with the fixes' bench run against main (ERNDL-1382)
- revert(chord): an interned value is an Interned again, held once or more (ERNDL-1382)
- bench(chord): the cache bench names its commit and measures the row's parts and an update's costs (ERNDL-1382)
- perf(chord): a change's row key computed once for a key of several columns (ERNDL-1382)
- perf(chord): a cache reads its changed keys back READ_BACK_KEYS a statement, prepared once (ERNDL-1382)
- perf(chord): an interned value held once is its number alone; a value held more than once is two strings (ERNDL-1382)
- perf(chord): an ordered index moves its slots by a loop, not copyWithin (ERNDL-1382)
- docs(chord): §11's ordered-source text without private decision numbers, lines within 120 columns, in §11, ordered-source.ts and the host README (ERNDL-1381)
- docs(chord): example 91 of ordered records becomes 92 (main's 91 is cached records) (ERNDL-1381)
- docs(chord): ordered sources over the owner's values as built: §11 reflowed and complete (failures, the list's), plugin-authoring by rule, the CHANGELOG entry in order, slices, the host README, example 91's header (ERNDL-1381)
- fix(chord): a detach that throws is reported on a microtask, after the failure that ended its attachment; the ordered list's report keeps the member's label at its failure (ERNDL-1381)
- docs(chord): ordered sources' and lists' failures reported once the failing call is applied, and why (ERNDL-1381)
- fix(chord): no trampoline: an ordered source's follow_failed and an ordered list's query_failed reach onError on a microtask, once the failing call is applied, so a report's correction is an ordinary call; seven repros as tests (ERNDL-1381)
- docs(chord): calls made while a source tells its windows, the typed attachment's annotation, the move rule on the call types; example 91 lets go of its attachment's view (ERNDL-1381)
- fix(chord): an ordered source's calls checked against its values (an inline attachment annotates its return type or project's parameter); a call made while a source tells its windows applies right after, those made meanwhile as one; a throwing first page heals to a first page (ERNDL-1381)
- docs(chord): one rule per ordered source, decided at declaration: over the owner's values every call at once; the typed calls, the move rule, slices; example 91 closes a view with its last observer and projects through it (ERNDL-1381)
- fix(chord): a source over the owner's values applies every call at once, read against its array and projections then; its observer's calls typed by the values; projections counted as made; the window clips every splice alike; no factory check of the options (ERNDL-1381)
- docs(chord): a value moving up is told in at its place first, then out behind; out-then-in reads the array whole (ERNDL-1381)
- test(chord): the projected source's fixture tells moves as ascending splices; counted: a record moving up into a window projects one, moving out none, a move up told out first reads the window whole (ERNDL-1381)
- fix(chord): a project that throws fails the lists whose windows it fills, keeping their rows, reported query_failed once per episode as a list's mapping; a more it fails rejects, the next value heals; a source's failure stays the source's (ERNDL-1381)
- docs(chord): example 91: a sidebar over cached records spliced in place, projected at the window's edge, a pin moving a row (ERNDL-1381)
- docs(chord): ordered sources over the owner's values: project, the order of the projections, splices in place, the counted projections (ERNDL-1381)
- feat(chord): ordered sources over the owner's values: self.ordered(attach, { project }), each window projecting only what it shows and compares with its end; an array spliced in place applied at once, never queued (ERNDL-1381)
- docs(chord): benchmarks.md names the cached-tables run's commit as landed (ERNDL-1380)
- test(chord): explicit 30 s timeouts on the three heavy cache tests that passed 5 s under the gates' load (ERNDL-1380)
- docs(chord): benchmarks.md's cached-tables run paragraph rewrapped (ERNDL-1380, keeper nit)
- docs(chord): cached records and one-row entries read through as built (ERNDL-1380, docs pass)
- fix(chord): FitsExactly takes any value for unknown() and refuses a required field held only as undefined (ERNDL-1380, review round 3)
- test(chord): the cache's absent opt column test writes its rows through put (ERNDL-1380)
- fix(chord): put reads a row's own fields, an absent column named like an Object.prototype member absent (ERNDL-1380)
- fix(chord): a cached record's schema is exact at every depth, opt columns read by own presence, the oracles check entry keys (ERNDL-1380, review round 2)
- docs(chord): cached tables' bench figures from one heavy.sh bench run on main and rw-1380 (ERNDL-1380)
- fix(chord): cached records compared as JSON and checked against the stored values, interning unwound, schema exact, the oracle against a fresh load (ERNDL-1380, review round 1)
- feat(chord): cached tables keep the owner's records (map, intern) and one-row index entries as a one-row map (ERNDL-1380)
- fix(durable): store indexed strings as plain text (badlogic/pi-mono#12682)
- feat(chord): defineState becomes defineDocument, self.state becomes self.document (ERNDL-1374)
- feat(chord): the change feed of a cached table is public (ERNDL-1354)
- docs(chord): cached tables' indexes keep their name, decided (ERNDL-1354)
- fix(chord): a cached member's ordered index declares its direction in the facts' types, as the runtime takes it (ERNDL-1354)
- docs(chord): an index entry read is the entry's live map, as an ordered read is its live array: read it now, call get again (ERNDL-1354)
- docs(chord): the cached tables example is 90 (89 is ERNDL-1358's) (ERNDL-1354)
- docs(chord): cached tables' comment and doc lines wrapped at 120 (ERNDL-1354)
- fix(chord): an ordered row whose order is unchanged is found by one search (ERNDL-1354)
- docs(chord): cached tables r2 nits: plugin-authoring's example and its target, the prefix-within-eq example on members, order columns' reason, no cache refresh staged (ERNDL-1354)
- fix(chord): tx.check's result one non-generic union (void helpers, Map and arrays pass; promises and thenables refused), a bump left in its slot moves and counts nothing (ERNDL-1354)
- docs(chord): cached tables r1 in design §5/§6/§10, decisions, slices, READMEs, CHANGELOG, plugin-authoring, p4 chord-practices (ERNDL-1354)
- fix(chord): cached tables r1: one interner per owner, the load fenced by its attempt and ordered entries built in bulk, byPrefix within eq columns, synchronous step checks, cachedFacts declaring key and forms, rows replaced in place, the feed after every cache adopted, a failed read-back released (ERNDL-1354)
- fix(chord): the cached row type test names an empty spec without {} (ERNDL-1354)
- fix(chord): a cache's group overlay goes with the group's first adoption, no per-step tags; refusals in the step's tests fail in the step (ERNDL-1354)
- docs(chord): cached tables, step checks and cached members in design §2/§5/§6/§10/§11/§27/§29/§30, slices, decisions, benchmarks, READMEs, CHANGELOG, plugin-authoring, p4 chord-practices; the cache bench (ERNDL-1354)
- docs(chord): example 89, cached tables: indexes, a bulk move refiled by the step, a step check over a cached member (ERNDL-1354)
- feat(chord): cached tables: self.cache with byEq/byPrefix indexes and ordered indexes, kept by the commit step's read-back and group overlay, step checks, cached members (ERNDL-1354)
- docs(chord): the grant model names design §7's Ticks across versions (ERNDL-1358)
- docs(chord): who may call a replacement, the projection's prototype, the host README (ERNDL-1358)
- fix(chord): one rule for an older holder's grant (ERNDL-1358)
- fix(chord): a replacement's current methods take its own context; absent members absent (ERNDL-1358)
- feat(chord): a removed method's replacement gets the object's current members (ERNDL-1358)
- fix(chord,p2): FileSystemSyncRemote never makes its root, so a backup never lands on the wrong disk (ERNDL-1155)
- fix(chord): http close and reload tests wait for their handlers, not a fixed sleep
- fix(chord): sync flushes the directory after each rename, so a slot answered created survives a power loss (ERNDL-1155)
- docs(chord): design §5's ticks paragraph says in plain words what it cited by private decision numbers (ERNDL-1244; review round 7)
- feat(chord): the type CurrentTicks<C> from the root, a contract's current ticks with what each gives, for a helper narrowing a reference by ticks; design §5 and the CHANGELOG (ERNDL-1244)
- fix(chord): retained.test.ts counts objects instead of weighing the heap (badlogic/pi-mono#12691)
- fix(durable, env): FileSystem.flushDir so renames and new files survive a power loss (badlogic/pi-mono#12683) (badlogic/pi-mono#12685)
- fix(chord): review round 1: the flood test awaits the eight held GETs, the proxy ends a cut-short answer (ERNDL-1319)
- fix(chord): the launcher's flood test holds the base requests at a proxy, so the cap decides every outcome whatever the load (ERNDL-1319)
- docs(chord): decisions.md's ERNDL-1320 entry within 120 columns (ERNDL-1320)
- fix(chord): review round 2: every preference pick stored under ~ and the host's key, the translation entry's declaration named so (ERNDL-1320)
- docs(chord): review round 2 bench of messages in a language (ERNDL-1320)
- test(chord): the messages bench composes the index too (ERNDL-1320)
- fix(chord): review round 1: renderMessage renders the declaration defineMessages puts on its first entry, picks stored under keys that are never array indexes (ERNDL-1320)
- feat(chord): render any plugin's message in a language, formatters kept per options, preferences keyed by the host's principal key (ERNDL-1320)
- perf(chord): a sync upload encodes each commit once per read, and sends a small batch from the lines it read (ERNDL-1155)
- docs(chord): sync's files say what they are for; the pull's unreachable throws go; the outbox test checks the table (ERNDL-1155)
- fix(chord): setOutbox does not switch for a caller that gave up before its turn (ERNDL-1155)
- fix(chord): an outbox switched off since it was handed out trims nothing (ERNDL-1155)
- fix(chord): FlushScheduler keeps backing off while commits keep coming (ERNDL-1155)
- fix(chord): a sync upload answers behind when the copy lost uploaded commits and committed again past its bookmark (ERNDL-1155)
- fix(chord/sync): a sync pull refuses a body that does not end at its slot's end (ERNDL-1155)
- docs(chord): review round 3: a close after changedBase's sweep answers what the comparisons that finished before the close found (ERNDL-1315)
- docs(chord): design §21: changedBase's three cases at the close (ERNDL-1315)
- fix(chord): review round 2: the follower's no-read check compares with the sweep's stated cost; changedBase's three close cases stated and pinned (ERNDL-1315)
- docs(chord): review round 1: one array until a file enters or leaves the list, identity on the watcher's host only; lines within 120 columns (ERNDL-1315)
- fix(chord): review round 1: the base list changes only when a file enters or leaves it; the no-read guard covers publications and synchronous listings (ERNDL-1315)
- docs(chord): the plugins state names the changed base files (design §21, §23, decisions, slices.md, CHANGELOG, READMEs; ERNDL-1315)
- feat(chord): the plugins state names the changed base files, kept from the comparisons, not only a flag (ERNDL-1315)
- docs(chord): a change outside an ordered window costs at most two splice visits, not one (ERNDL-1317)
- docs(chord): lists over an ordered source after review round 4: the source's cost names its slices and a change outside a window (ERNDL-1317)
- fix(chord): an ordered source's token holds nothing of its host; a run's rows are sliced once the change read as splices; one state setter cuts the token (ERNDL-1317)
- docs(chord): benchmarks of lists over an ordered source after review round 3, against the SQL list and origin/main (ERNDL-1317)
- docs(chord): lists over an ordered source after review round 3: design §11 (splices read as one, the attachment's token), decisions (ERNDL-1317)
- fix(chord): staging compares with this recording's own self.ordered handle, no module set; the list-level tests of review round 3 (ERNDL-1317)
- fix(chord): an ordered source reads touching splices as one and drops no-op ones; a pending attachment keeps no source (ERNDL-1317)
- docs(chord): benchmarks of lists over an ordered source after review round 2, against the SQL list and origin/main (ERNDL-1317)
- docs(chord): lists over an ordered source after review round 2: design §11, the facade's gap, §30, decisions (ERNDL-1317)
- fix(chord): staging tells this factory's own self.ordered from another's; the list-level tests of review round 2 (ERNDL-1317)
- fix(chord): an ordered window walks a change's splices as far as the sorted rows can still reach it; an ordered source's skipped attach leaves it idle, lets go of a pending attachment's calls, fails an attach that throws (ERNDL-1317)
- refactor(chord): every list's lifecycle in its own file, host/list-lifecycle.ts (ERNDL-1317)
- docs(chord): benchmarks of lists over an ordered source after review round 1, against the SQL list and origin/main (ERNDL-1317)
- docs(chord): lists over an ordered source after review round 1: design §3, §5, §11, §27, decisions, host errors, links (ERNDL-1317)
- test(chord): a paused ordered list's more, a wanted ordered list's activation, bool refused in orderBy (ERNDL-1317)
- fix(chord): lists over an ordered source: review round 1's source, window and list fixes; one lifecycle for both lists (ERNDL-1317)
- fix(chord): staging refuses an ordered member that is not the factory's own self.ordered, as the member check does (ERNDL-1317)
- docs(chord): benchmarks of lists over an ordered source against the SQL list; list-heap watches a list before reading it (ERNDL-1317)
- docs(chord): lists over an ordered source and bool index columns in design §2, §5, §11, §27, §30, slices, decisions, CHANGELOG (ERNDL-1317)
- feat(chord): lists over an ordered in-memory source: ordered members, self.ordered, self.list over a reference's ordered member, sortedSplices (ERNDL-1317)
- feat(chord): bool columns in table and column-set indexes (ERNDL-1317)
- fix(chord): FileSystemSyncRemote writes a session's files one write at a time (ERNDL-1155)
- fix(chord): a sync pull that fails while applying a body clears pulling, so the copy's own commits are uploaded (ERNDL-1155)
- docs(chord): design §23, the link and workers READMEs and the CHANGELOG name TellingLink and the run comparisons an app's own runner uses (ERNDL-1309)
- feat(chord): export TellingLink from the root and the rollout's run comparisons (startSetOf, sameStart, runsAll) from workers/child, for an app's own runner; TellingLink in its own file, the comparisons in runs.ts, each tested on its own (ERNDL-1309)
- fix(chord): review round 10: a discovery that kept a root's last listing (no descriptor) keeps the set mark until a discovery reads every root (Astra); its test, design §21, decisions, plugins README, CHANGELOG (ERNDL-1294)
- test(chord): the restart-needed example renumbered 86 (ERNDL-1304 landed 85-tick-versions) (ERNDL-1294)
- docs(chord): benchmarks.md: round 10's run (discovery's calls through the watcher's limiter cost nothing measurable, D207) (ERNDL-1294)
- docs(chord): discovery follows the sweep's rules (D207), installed is the app's flag (D210; the packaged app passes it, ERNDL-732): design §21, decisions, slices.md, plugins and app READMEs, CHANGELOG (ERNDL-1294)
- test(chord): review round 9's repros as named tests (Astra T114, T356, T158 with two source roots, T99, T256, T374, T297, T403), the per-root unread report counted once, perform, discoverPlugins rejecting with Node's error, samePlugin, a gone facet file, the kit's installed root; installed roots by flag, not path (D210) (ERNDL-1294)
- fix(chord): review round 9: discovery follows the sweep's rules (D207): a call without a descriptor keeps its root's last complete listing (reported once; none yet fails the discovery), every discovery call through the watcher's limiter until the close, samePlugin rebuilds a plugin another root wins and its holds follow its root, no install mark for a single-file plugin, one first discovery for first uses at once, the watcher keyed by name; a root is installed only by the app's flag (D210), the kit's built-in root and p3's release pass it (ERNDL-1294)
- docs(chord): benchmarks.md: round 9's run (applies with discovery again at every build, D191); the cost in design §21, decisions, CHANGELOG, app README (ERNDL-1294)
- test(chord): the kit's sweep test with its event silenced, the late-discovery test with a linked plugin's tree (both caught nothing once every build discovered again) (ERNDL-1294)
- docs(chord): every build discovers again in full (D191, superseding D185's union), link identity by target, its cost (design §21, decisions, slices.md, plugins README, CHANGELOG, benchmarks.md) (ERNDL-1294)
- fix(chord): every build discovers again in full but over installed roots (D191); a link entry's identity is its target (ERNDL-1294)
- fix(chord): review round 8: a child known gone leaves an unlisted parent's last listing too, a small file that grew is read on in steps, a file's read starts no step after its context ended; listedWithout returns at once without omissions; benchmarks.md's round-7 wording (ERNDL-1294)
- docs(chord): review round 7: a partial read is no end, option (b) for tracked children, ManifestRead read | missing (D185), the earlier root's manifest, no step after admission once ended (design §21, decisions, plugins README, CHANGELOG) (ERNDL-1294)
- fix(chord): review round 7: a partial read reads on, option (b) for a tracked child too, a linked plugin's missing package.json held as absent (D185: ManifestRead read | missing), a path two roots reach is the earlier root's, a read admitted after its context ended starts nothing (ERNDL-1294)
- test(chord): the closed listing's check waits long past the identity read's end (ERNDL-1294)
- docs(chord): benchmarks.md: round 7's run (about 21 µs per tracked file with a short read as the end) (ERNDL-1294)
- docs(chord): further structural cases of the sweep: entry kinds, no listing through links, vanished children, linked packages' manifests, a short read is the end (design §21, decisions, plugins README, CHANGELOG) (ERNDL-1294)
- fix(chord): review round 6: a listing's entries carry their kind, a directory is never listed through a link, a directory gone before it could be listed is left out of its parent's listing, a held package.json a root links to asks for discovery, a listing starts no step after its context ended (ERNDL-1294)
- test(chord): a large file hashed in steps of 64 KiB (each step's size recorded), a directory's identity told by its birth time (ERNDL-1294)
- docs(chord): benchmarks.md: round 6's run (about 24 µs per tracked file, a large file about 0.7 ms per MiB in turns of at most 0.06 ms; D179) (ERNDL-1294)
- docs(chord): what a sweep tracks: new directories with the listing that named their files, every package.json discovery read, nothing under node_modules or .git, files hashed in steps (design §21, decisions, slices.md, plugins README, CHANGELOG; D179) (ERNDL-1294)
- fix(chord): review round 5: new directories tracked with the listing that named their files (observe, then commit with the marks; D179), every package.json discovery read held, additions rechecked, nothing under node_modules or .git read, no discovery after close, one read per path for new base files a plugin reads, files hashed in 64 KiB steps (ERNDL-1294)
- docs(chord): benchmarks.md: the read-all run (about 23 µs per tracked file, about 100 B kept per tracked file of a build; D172) (ERNDL-1294)
- test(chord): the restart-needed example is 85 (ERNDL-1242 took 84) (ERNDL-1294)
- docs(chord): every save before an apply counts without timestamps: each apply reads every tracked file (design §21, decisions, slices.md, READMEs, CHANGELOG; D172) (ERNDL-1294)
- fix(chord): no timestamps: each apply reads and hashes every tracked file and lists every tracked directory (D172); review round 4 (ERNDL-1294)
- docs(chord): benchmarks.md: the final head's run (the sweep about 3.8 µs per path, about 234 B kept per path) (ERNDL-1294)
- docs(chord): a base change answers restart needed; every save before an apply counts (design §21, §23, slices.md, decisions, READMEs, CHANGELOG, benchmarks, tutorial quote; the building-state carry-over closed) (ERNDL-1294)
- feat(chord): a base change answers restart needed with the files; every save before an apply counts; the scripts objects follow a tagged building state (ERNDL-1294)
- fix(chord): a union of tick tables prints D183's guidance: AmbiguousTicks takes the hint as a type parameter (ERNDL-1304)
- docs(chord): the ticks bench, branch against main (ERNDL-1304)
- docs(chord,p2,p3): ticks in remote contracts: design, decisions, slices, guides, tutorial, CHANGELOG (ERNDL-1304)
- feat(chord): ticks in remote contracts replace grantable members and flags; evolve tick edits, tickMapping, ticksOf (ERNDL-1304)
- fix(chord): review round 4: the workers' resolve of a failed address throws its failure synchronously, so no rejection unwinds for a rollout's recovery to land in (D176); Routed.resolving goes; the route's handling of a synchronous throw tested against a rejection (ERNDL-1296)
- fix(chord): review round 3: a rollout recovers a failed address once the route's resolve of it settled, also a new hold's resolve the failed address rejected at once; a starting child keeps only its start set's digests and failed builds, not the builds; the CHANGELOG drops the in-branch unwinding fix (ERNDL-1296)
- fix(chord): review round 2: each address's rollouts take turns in the order they arrived, a recovered start or a child whose start set is not recorded yet decided once it started; a failure whose start still unwinds recovered once that start settled; before ready an unchanged start set with a failed build ships nothing (D164); the start timer ends the start's waits through one signal; the CHANGELOG no longer lists main's link-loss behaviour as fixed (ERNDL-1296)
- docs(chord): review round 1: the turn's wording without readyOrEnded; a later rollout ships to a recovered start once it started (ERNDL-1296)
- docs(chord): review round 1: benchmarks measured from the bench's own scripts (ready 365 -> 1,926 B, reloaded 140 -> 1,701 B, the reload request 38,125 B), timings to the microsecond, the heap by construction; the workers README names the recovered start's set (ERNDL-1296)
- fix(chord): review round 1: a rollout decides a starting worker from its start message, never waiting for ready (D144); a start a rollout recovers loads that rollout's set and later rollouts ship after its fork (D150); the start timer covers the app's start hook (D151); a retried start's lost link keeps 'worker failed to start'; ready lists what loaded; runs(host) is the last settled load or reload (D145); the waiter's own reply type; measured message sizes in the bench (ERNDL-1296)
- docs(chord): benchmarks: what a worker runs decides a rollout, A/B against main (ERNDL-1296)
- feat(chord): a worker says what it runs (PluginRuntime.runs, sent with ready, reloaded and reload_failed) and the workers' rollout ships only a set a worker does not run, decided at its turn after ready or its link's loss (readyOrEnded); shipped and its key go (closes ERNDL-1196); the crossing of reports and errors exported from workers/child; rejectReload fixture; bench workers-rollout (ERNDL-1296)
- docs(chord): the resolve span's error attribute describes every refused rejection, also one after a lifted suspension (ERNDL-1293)
- fix(chord): followed members review round 5: an opening reader whose arguments fail is decided by where the failure comes from, followed back through the derives that passed it on, never by its class: a dependency's failure (a reference's followed member whose first outcome failed) is waited for and heals with it, the arguments' own derive and a followed source read before it attached break it (ERNDL-1242)
- fix(chord): followed members review round 4: a reader heals when its arguments come back the same after a failure, a reader check is given up on at the holders' drop itself, a reader opening at activation or in an admission waits for arguments that read a reference's followed member with no value yet (a source's start is total), one getsFollowed helper (ERNDL-1242)
- docs(chord): benchmarks: followed members, review round 4's hold and release against main: no remainder (ERNDL-1242, D134)
- fix(chord): followed members review round 3: a superseded reader check opens no further reader, an activation's reader decided by where it stops, a hydrated older reference taps its events, a hold's waiting failures by member, an abandoned own load reports its failure, an admission follows its decision only over followed members, #ownSteps' frame back to main's (ERNDL-1242)
- docs(chord): benchmarks: followed members, review round 3's hold and release against main (ERNDL-1242, D134)
- fix(chord): followed members review round 2: a restart waits on no read its holders let go of (own query, reader arguments), an older-version reference is loading until hydrated and its wait follows nothing, a reader fails or waits by its path's resolution, fresh starts indexed once per entry, no nested scans, a none start builds no error, a bound after no follow set carries no number (ERNDL-1242)
- docs(chord): benchmarks: followed members, round 2 against main (an object without followed members pays nothing; the unread list) (ERNDL-1242, D134)
- perf(chord): an object without followed members allocates nothing for them: one follows field per hold and remote object, readers' states a tag, a derive's start its state, armed demand made when armed, attempts' follows in their extras, no iterators over empty lists (ERNDL-1242, D134)
- test(chord): the facade tests' list members are listOf, followed by their readers; the followed-members example is 84 (82 and 83 landed) (ERNDL-1242)
- docs(chord): followed members: design §5, §6, §7, §11, §22, §27, decisions, slices, CHANGELOG (ERNDL-1242, D134, D135)
- feat(chord): listOf and whileFollowed: followed state members run and cross the link only while followed (ERNDL-1242)
- docs(chord): review round 2: the plugins README's build bullet indented again and its discovery check for the plugin directories that went; code spans kept whole in the buildFacet and testPlugin bullets; tests call showsOf directly (ERNDL-1305)
- docs(chord): review round 1: slices.md's facade row (ERNDL-1290) restored verbatim; the builds row names build.test and the retry mark's #rollout/#retryLeft; design §21's Builds staying current without the history clause, its discovery check for plugin directories that went; decisions.md entry reflowed (ERNDL-1305)
- fix(chord): review round 1: markReaders skips a plugin one of its facets already marked (Astra's comparison count as a test); directoryOf takes a Plugin; the reader tests over one root, the tests without readers on component() with one showsOf and recordingSteps; the plugins README reflowed (ERNDL-1305)
- docs(chord): shared entries removed from design §21, plugin authoring, the plugins README, slices and the CHANGELOG; builds staying current and the no-identity rule stated generally; 1292's decision reversed in part; a note in benchmarks (ERNDL-1305, D149, D152)
- feat(chord): shared entries removed: createPlugins' and testPlugin's shared, the resolution of <package>/<entry> to a loaded plugin, probed and resolved, the package readers, example 81 and the bench's shared cases go; 1292's general build fixes stay, their tests rewritten with relative copies (ERNDL-1305, D149, D152)
- feat(chord): review round 5 nits: Unserved named once (ResolvedQuery, Serving, Bound built from it); a restart's old attempt kept as its Serving record, so #live() makes nothing per call while it drains; OwnQuery.provided()'s redundant override goes (ERNDL-1290)
- docs(chord): the facade example is 83 (82 is ERNDL-1293's); CHANGELOG after the rebase (ERNDL-1290)
- fix(chord): review round 4: a named query's path resolves by state (declaration, loading or failed), so a provider failed with Chord's own not_ready fails a re-read (ERNDL-1290, D125)
- docs(chord): the facade example is 82 (81 is ERNDL-1292's); CHANGELOG and slices tidied after the rebase (ERNDL-1290)
- feat(chord): test that a failed provider on a facade path fails a re-read (no gap) (ERNDL-1290, D125)
- docs(chord): review round 3: design §11's gap rule names the resolution and a failure ending the gap; decisions; CHANGELOG line for direct readers (D125); re-wraps (ERNDL-1290)
- feat(chord): review round 3: only the path's resolution makes a gap (a builder's not_ready fails the reader); a failure after a gap ends it (ERNDL-1290, D125)
- feat(chord): a facade's changes go to its holders as they come; the instance guard goes (D125 covers a successor not yet live, an ended attempt follows nothing) (ERNDL-1290)
- docs(chord): review round 2: design §11 and decisions say a retired list lets go of its windows and a gap in the path is no failure (D125); benchmarks' heap after a restart as a total (ERNDL-1290)
- feat(chord): review round 2: a retired list lets go of its windows, a gap in a facade path is no failure, an attempt abandoned before its member check follows nothing (ERNDL-1290, D125)
- docs(chord): review round 1: design §11 and decisions say how facade readers are told (instance / moved / gone, D115) and what a facade's restart costs; README, slices, benchmarks round 2, CHANGELOG (ERNDL-1290)
- feat(chord): review round 1: facade readers are told tagged changes per member; a facade's end tells gone and releases its follows (ERNDL-1290, D115)
- feat(chord): test that a facade re-exposing two members of one reference tells its readers once per owner restart (ERNDL-1290)
- docs(chord): benchmarks for the facade over named queries (ERNDL-1290)
- docs(chord): the facade over named queries in design §5/§11, decisions, slices, CHANGELOG (ERNDL-1290)
- feat(chord): a facade re-exposes a reference's named queries as its own queries member (ERNDL-1290)
- docs(chord): the route refusal example is example 82 (ERNDL-1292 landed example 81) (ERNDL-1293)
- fix(chord): review round 4 (Astra): a route forgets an address's record only while the map still holds that record (a hold made in refused or a link's close listener after the last release keeps its own), one #forgetIfUnused for every forget; the workers' dropped stop no longer writes a mark nothing reads (Fable) (ERNDL-1293)
- fix(chord): review round 3 (D131): the route refuses the link of a resolve that ran under a suspension the last release lifted when nobody holds the address at completion; the workers keep no stop state the route did not decide (only a stop the route suspended marks the start, each queued stop knows its own, a dropped stop clears its mark); Starting.linked goes; design §23's pointer (ERNDL-1293)
- test(chord): review round 2: the comment of the order the refused-link case pins sits on that case (ERNDL-1293)
- fix(chord): review round 2 (D120): a rejection of a resolve that ran under a suspension lifted since serves nobody and the address resolves again (the route alone decides; the workers' retry no longer clears the stop); RouteHandle.suspend says whether it suspended; the workers drop the stop queued behind a start whose link the route took after the lift; the route settles a rejected resolve before it reports it; tests for each, the forked retry and the grace case's host errors (ERNDL-1293)
- fix(chord): review round 1 (D112): a resolve that completes while its address is still suspended serves nobody, its rejection no failure (no resolve_failed, span refused with its message); RouteHandle.recover is retry unless suspended; workers.retry lifts the stop of the start under way; the grace reads the stop when it ends; tests assert host errors and span outcomes (ERNDL-1293)
- fix(chord): a route refuses a link its resolve returns while the address is still suspended (refused() then the close; also at host close), RouteHandle.recover clears a failure without ending a suspension; the workers' stop asked during a start is that start's stop, a child closing its link before started is reaped after the grace, the rollout recovers (ERNDL-1293)
- fix(chord): shared entries: a rollout a step stops still gives the facets it left out as superseded their retry mark (ERNDL-1292)
- fix(chord): shared entries review round 4: a discovered plugin whose facets an apply left out as superseded gets a retry mark if it had none; facetKey beside facetKeys; the rollout comment's ordering claim dropped (ERNDL-1292)
- fix(chord): app kit test observes applyChanges' rollouts through the server step's reload (apply rolls out through the component's own path since round 3) (ERNDL-1292)
- docs(chord): shared entries review round 3: a failed plugin stays dirty until an apply ships a successful build; apply skips superseded facets; facets retired per key (ERNDL-1292)
- fix(chord): shared entries review round 3: an apply never ships a facet of its build that a newer build replaced, its plugin kept dirty; builds, tokens and watcher records are retired per facet; the rollout's failed-build clause dropped (the watcher's retry mark is the one rule) (ERNDL-1292, D122)
- docs(chord): shared entries review round 2: a plugin whose build fails stays dirty until a build succeeds, the latest build publishes, replaced directories, discoveries during builds; long lines reflowed (ERNDL-1292, D122)
- fix(chord): shared entries review round 2: only the latest build started of a facet publishes what it used; a build made while discovery changed is checked against the new one; a failed build holds a retry mark; a directory replaced in place dirties what was used beneath it; tests for the watcher's since and forget rules (ERNDL-1292, D122)
- docs(chord): shared entries review round 1: chains of kinds, what keeps importers current, failed builds, overlapping plugins, the chord.external fallback, testPlugin's root; a stray benchmarks line from the rebase removed (ERNDL-1292, D113)
- fix(chord): shared entries review round 1: a shared entry imports other plugins' shared entries; builds record probed entry candidates and resolved packages, and a discovery marks the readers it made stale; changes during a build are kept until it says what it read; a failed build stays dirty whatever the hosts reported; overlapping plugins are a discovery problem; entry files take facet extensions (ERNDL-1292, D113)
- docs(chord): benchmarks of shared entries: a build with a kind by package name, an npm bare import, an apply rebuilding two importers, against main (ERNDL-1292, D72)
- docs(chord): shared entries across plugin roots and the no-identity rule for their copies: design §21, decision, plugin authoring, plugins README, slices, CHANGELOG (ERNDL-1292, D5, D60 Q-13, D98)
- feat(chord): shared entries: <package>/kind resolves to the loaded plugin in any root, inlined as a copy; a removed plugin's readers are built again and marked dirty; testPlugin takes shared (ERNDL-1292)
- docs(chord): the decision names the corrected Durable cause (D118) and every arrow implementer; review round 1 nits (ERNDL-1289)
- docs(chord): benchmarks: what a followed source and a conversation observer keep, A/B against main (ERNDL-1289)
- feat(chord,durable): heap benches for what a followed source and a conversation observer keep (ERNDL-1289)
- fix(chord): GC guard: a regrant releases the sealed attempt, its decision and its admission's reference (ERNDL-1289)
- fix(chord): a followed source keeps only its attachment's detach, called on its own, not its first value (ERNDL-1289)
- docs(chord): review round 2 nits: the saved range is 5 to 18 µs a run (about 15 for a first page with an exists); the no-query commit runs no read; bound-limit.ts' header lists its 1,000-row run and keyed lookup (ERNDL-1297)
- docs(chord): review round 1: benchmarks.md's section from this round's A/B (store.ts pages and migration, an unshown touch, a keyed lookup against a run), the plan ledger's totals (317 statements, 2,509 pairs) stated as D83's comparison; design §11's lookup ratio without the compile (ERNDL-1297)
- docs(chord): review round 1: the README lists BOUND_LIMIT; design §10 states the plan check as D83's condition and the compile's measured cost, §30's team page (ERNDL-1297)
- test(chord): review round 1: a named live query's compile guard and the probe's literal LIMIT 1; bound-limit.ts times a keyed lookup and a 1,000-row run, slice-14 prints an unshown touch's median; BOUND_LIMIT after the facade's types; archiveStore's options documented (ERNDL-1297)
- docs(chord): benchmarks.md: a bound limit, compiled once: 8 to 14 µs a run, plans unchanged (ERNDL-1297)
- docs(chord): a bound limit is LIMIT +? (design §10, decisions, the slices.md carry-over closed, CHANGELOGs) (ERNDL-1297)
- fix(chord): statements that bind a limit write it as BOUND_LIMIT (LIMIT +?): SQLite compiled a bare LIMIT ? again at every run; Durable's SqliteStorage scans too; a test per read kind counts compiles (ERNDL-1297)
- docs(chord): design §11 says when a request may join a suspended load (a request during the suspension gets its own; after a heal the load queued last takes the next again) (ERNDL-1177)
- fix(chord): review round 11 must (Astra): a suspended load keeps its place as the one queued last; a request joins it once a heal resumed it (one load, one frame), never while suspended (ERNDL-1177)
- docs(chord): review round 11 nit (Fable): OpenRead's #suspended says what sets and clears it (ERNDL-1177)
- fix(chord): review round 10 must (D89, amends D86): a failure suspends the loads queued for the calls it rejected (they keep covering their requests) and a commit's run that heals the list resumes them at their place, so a failure and its healing commit give the same list in one group or two; comments state the rule (ERNDL-1177)
- fix(chord): review round 10 nit (Astra): inLine writes its work as the last one once (#queued takes the final value) (ERNDL-1177)
- test(chord): a displayed window registered anew while another target waits keeps the queued page out of a commit's run (Astra's survivor, on a public list) (ERNDL-1177)
- test(chord): a window's read registered anew keeps the rows its predecessor loaded and the requests it was asked; red without either carry (round 10 S2) (ERNDL-1177)
- test(chord): a window's read registered anew keeps a request with a queued load for that load (Opus's repro, round 10 S1) (ERNDL-1177)
- fix(chord): review round 10 nits (Fable): Read.refresh's doc names Refreshed; one UNCHANGED and RUN in read.ts; how many requests a whole run takes is a switch on RunAt (ERNDL-1177)
- docs(chord): a request carried into a new window is read at its first run, wherever it falls (D88) (ERNDL-1177)
- test(chord): after a rebind, a request carried into the new window is read at its first run, wherever it falls (D88) (ERNDL-1177)
- test(chord): a new registration's window carries the first request a queued load takes (Fable's repro; the keeper's survivor) (ERNDL-1177)
- test(chord): a commit's whole run after a first load took a queued load's request reads no further; no second load queued for requests a queued load takes (ERNDL-1177)
- fix(chord): review round 9 (D86): a commit's step takes only the requests no queued load takes; a failure of the list voids the loads queued for the calls it rejected; a keeper's refresh is one async frame; loadAsked asks the newest queued load; ranged.test.ts; one #queued() at every enqueue; Read.fetch takes where it reads; design §11's more bullet split (ERNDL-1177)
- fix(chord): a load overtaken by a registration is not queued again: the list's new window takes its requests (the mutation check found the requeue unreachable) (ERNDL-1177)
- fix(chord): host data releases its runs once, when its change is refused or rolled back; a re-applied step's runs replace the rolled-back ones (ERNDL-1177)
- docs(chord): the list benches' headers say how a reading settles (ERNDL-1177)
- fix(chord): review round 8 shoulds and nits: an edit in place makes its ops without the alignment, adoption lists the keys taken out without a set and a group step lists none; Ranged in store/ranged.ts, a kept run carries its range (no cast in the probe); one outcomeOf; framed ops pushed in a loop; the thresholds' comment points at benchmarks.md (ERNDL-1177)
- fix(chord): review round 8 M1, M2 (D77): a more's place among the writes is its call; a load in the commit queue takes the requests asked while it was queued last and its turn had not come, a later one queues its own (ChordStore.inLine says whether its work is still last); a more from a failure call is loaded; a failed list releases its decoded rows, tested (ERNDL-1177)
- fix(chord): review round 8 M3: a refused or rolled-back host data change lets go of the runs its step made; no list keeps the rows it would have imported filed (ERNDL-1177)
- test(chord): examples 71 and 80 and the restart model test wait for the frame or the successor, no fixed sleeps; the things test world takes { at, recording } instead of a positional undefined (ERNDL-1177)
- docs(chord): decisions record review round 7's fixes; CHANGELOG names the host data and retention fixes (ERNDL-1177)
- perf(chord): window-rows keeps its array-destructured declarations: the plain ones measured 1.95 ms against 1.75 ms a message at 35 lists of 10,000 rows (heavy.sh bench, B alone, three runs each) (ERNDL-1177)
- perf(chord): a read's refresh allocates no closure (its keeper says unchanged, run or its run, and the read runs itself); a splice of rows only gone or only new makes one op without the alignment; no array destructuring on the follow and frame paths (ERNDL-1177)
- fix(chord): review round 7 M4: within a splice the most rows that keep their order stay where they stand (a longest increasing run), so a row moved past rows written again unchanged sends no op for them (ERNDL-1177)
- docs(chord): read.ts and window.ts headers name the keeper (ERNDL-1177)
- fix(chord): review round 7 shoulds and nits: one Keeper interface behind Read (Ranged, Window), tagged follow results and view kinds, the thresholds' reason measured, design §11 split, decisions name whileFollowed and ERNDL-1242, Recording, framed ops pushed, one NO_ROWS, CHANGELOG split (ERNDL-1177)
- fix(chord): review round 7 M5: a list lets go of what its value was made from when that window closes or is replaced, also when the list failed (ERNDL-1177)
- fix(chord): review round 7 M4, M6: rows replaced where they stand in one splice send their own diffs (none when unchanged), another key's row a splice; the model replays frames from the acquired value and checks the replica once settled; decoded rows let go of rows taken out, tested; opAt in delta (ERNDL-1177)
- fix(chord): review round 7 M3: a more's request is asked of the window it is called on, as it is called; two calls on A stay A's through a switch or a refusal (ERNDL-1177)
- fix(chord): review round 7 M2: a host data change chooses the reads it runs inside its step, after its writes; a list switched to the key while it waited is run too (ERNDL-1177)
- fix(chord): review round 7 M1: an adopted splice unfiles the keys it took out that no view keeps; a group's later whole run no longer leaves them filed under a closed read (ERNDL-1177)
- docs(chord): the bound LIMIT ? carry-over names ERNDL-1297 and D74 (ERNDL-1177)
- docs(chord): example 80, a long list's frames as splices; the feature map and the last pages wording follow the window (ERNDL-1177, D61, D70)
- docs(chord): the lists benchmarks as measured on the final code (ERNDL-1177, D61, D70)
- fix(chord): a list window files only the keys its splices put in; a key taken out goes with the group's view that kept it; the framed-ops test uses ops a diff would not make (ERNDL-1177, D61)
- docs(chord): the lists example prints a frame's splices: a move is two, a new row one (ERNDL-1177, D61)
- docs(chord): lists touch only the rows a commit changed: design §11 and §30 (the one O(n) term, D70), slices carry-over, decisions, benchmarks, CHANGELOG under Unreleased (ERNDL-1177, D61, D70)
- fix(chord): a list window's splices carry their composite keys' identities, made once; a window hands its change on instead of keeping the rows before it (ERNDL-1177, D61)
- fix(chord): a followed commit touches only the rows it changed: splices by key and binary search, the frame their ops (ERNDL-1177, D61, D70)
- fix(chord): list review round 6: a more request belongs to the read it was asked of (ERNDL-1177)
- fix(chord): list review round 5: a query known by its reader's path, end and requests one checkpoint, a pending window's more is its own (ERNDL-1177)
- fix(chord): list review round 4: a list opens while an export holds the queue, a turn in line seals the group, identity by member (ERNDL-1177)
- fix(chord): list review round 3: a window's loads run between commits, group progress survives a failed step (ERNDL-1177)
- fix(chord): list review round 2: more waits for its page, warm more reads only the rows behind, failures heal at the last good end (ERNDL-1177)
- fix(chord): a list is its query's rows through one end: one window, followed by key (ERNDL-1177)
- fix(chord): a later pick that keeps the theme still calls changed, tested; the start flag named atStart (ERNDL-1291 round 3)
- fix(chord): followValue internal in state/follow.ts, stops its watch when the first apply throws; the theme dedupes only the start's pick (ERNDL-1291 round 2)
- fix(chord): followers follow through followValue: no write or start after stop, the theme written only when it changes (ERNDL-1291 round 1)
- fix(chord): followActiveTheme applies the pick made before it starts; both followers read their registry from its watch (ERNDL-1291)
- fix(chord): followActiveLanguage applies the pick made before it starts (ERNDL-1291)
- feat(chord): follow over a changing source, round 7 fix (ERNDL-1191)
- feat(chord): follow over a changing source, round 6 fixes (ERNDL-1191)
- feat(chord): follow over a changing source, round 5 fixes (ERNDL-1191)
- fix(chord): a registry served at another version keeps no last good composition of the one before (ERNDL-1191)
- feat(chord): follow over a changing source, round 4 fixes (ERNDL-1191)
- fix(chord): FileSystemSyncRemote creates a slot once, flushes to disk, and reads a cheap head (ERNDL-1155)
- feat(chord): follow over a changing source, round 3 fixes (ERNDL-1191)
- feat(chord): follow over a changing source, round 2 fixes (ERNDL-1191)
- feat(chord): self.follow(over, attach) as its own attach, round 1 fixes (ERNDL-1191)
- feat(chord): self.follow(over, attach) re-attaches over a changing source (ERNDL-1191)
- docs(chord): decision (e)'s change confirmed by the owner: the narrow rule (ERNDL-1190)
- fix(chord): a transaction counts as its own object's end only when that end aborted it and the failure is the cancellation (ERNDL-1190)
- fix(chord): a transaction its own object's end cancelled is not reported as transaction_cancelled (ERNDL-1190)
- fix(chord): no shift taken from a rotation's wrong end; reads keep a key in the order they came to keep it (ERNDL-1176)
- feat(chord): the commit index files only keys that came or went; a window shift is diffed by identity (ERNDL-1176)
- docs(chord): carry-over: a tagged building state for the scripts object instead of base "" (review of f86677f79) (ERNDL-1064)
- fix(chord): a client reconnecting before the restarted server's surface built skips the set with no base, never reloads (ERNDL-1064)
- fix(chord): a query's argument key follows isJsonValue's strict JSON rules (ERNDL-1176)
- fix(chord): an overtaken or closed shared read's loads are aborted; waiting readers go on at its first outcome (ERNDL-1176)
- docs(chord): identical live reads before and after (ERNDL-1176)
- fix(chord): a shared read keeps nothing of its maker or first run; JSON-only query arguments (ERNDL-1176)
- feat(chord): identical live reads share one source (ERNDL-1176)
- fix(chord,p3): one serialized apply on Plugins, used by the app kit and p3; a queued caller may leave (ERNDL-1060)
- fix(chord,p2): esbuildBuild by name; a failed first push leaves the web build standing (ERNDL-1064)
- fix(chord): a message as data is no list or bytes, its parameters own slots (ERNDL-1130)
- fix(chord): a regression test: a flag-only regrant tells ref.state watchers loading then live, granted the new set (ERNDL-1131)
- fix(chord,p2): every esbuild build of the process is counted; a failed push of the web set is retried (ERNDL-1064)
- fix(chord): esbuild's service stops when idle; an apply that changes no web facet publishes no new set (ERNDL-1064)
- fix(chord): one message check for flag labels and denials, shape first (ERNDL-1130)
- fix(chord): a flag's label is JSON data: no NaN, infinite number or hole among its parameters (ERNDL-1130)
- feat(chord): flag labels are messages (ERNDL-1130)
- feat(chord,p3): switch a store's outbox at runtime; drop p3's backup marker (badlogic/pi-mono#12579)
- fix(chord): remove finalizer timing from the grant-cache test
- chore(chord/sync): small cleanup
- feat(chord/sync): refused ty[e
- fix(chord): keep stall test socket path under the macOS length limit
- docs(chord): values handed to Chord are never changed afterwards
- docs(chord): the hot-path table is of five runs
- docs(chord): the hot-path pass: the final tree's numbers and the encoder's measured exceptions
- docs(chord): the hot-path pass: the encoder's estimate and its rows above the earlier code
- fix(chord): a failure's error is not read by the estimate: a flat 72 B per failure
- fix(chord): once a message is sized, a shortfall doubles; failures are estimated by their texts
- docs(chord): the hot-path pass: several long texts in one frame, final line count
- fix(chord): a message's buffer grows at most once for text: the first shortfall sizes the whole message
- docs(chord): the hot-path pass: frames past the encoder's kept buffer
- fix(chord): a long text falls short at most once: the rest reserved at its exact UTF-8 or at three bytes a unit
- test(chord): the medium-string cost guard measures the warmed-up encoder
- fix(chord): a frame's estimate counts the fields around its parts; a buffer of its own is handed off within an eighth
- docs(chord): the hot-path pass: the differences and carry-over after the last review fixes
- fix(chord): a frame of large parts starts in a buffer sized by its parts, not by the frame before it
- fix(chord): a list joins its loaded pages by index, never a page spread into push
- fix(chord): an older consumer's grant projection tests each name once
- docs(chord): the hot-path pass: final numbers, the encoder's kept buffer, what the last fixes left
- fix(chord): a decision makes its version's grant index only when a read lists a name
- fix(chord): a text part within a third of a limit is checked by its length, not walked
- fix(chord): a frame past the kept buffer gets one buffer of its own, sized from the last such frame
- test(chord): the whole-host retained test asserts the smallest of its last three rounds
- docs(chord): the hot-path pass: benchmarks, feature map, carry-over, changelog
- test(chord): the same decision object read 1,000 times is the same verdict and counts no walk
- test(chord): a short-lived wide value leaves no storage per decision (the first reviewer's heap guard)
- test(chord): the whole-host retained test watches a released combination's member orders and maps too
- fix(chord): the member check and a reference's grant projection make no lists for nothing
- test(chord): a read made while a decision's walk is counted leaves the outer read's verdict kept
- fix(chord): a decision's last allow is a record, a denial's message compared by sameJson itself (fewer lines)
- fix(chord): a decision finds its names' grants by one index per version, and compares names as bits of them
- test(chord): the whole-host retained-memory test passes: grantedMembers no longer keeps every combination (58e2f40d5)
- fix(chord): grantedSet hashes every index of the names, not an OR of bits modulo 31
- fix(chord): the activation's steps are the base's async functions again (owner: too brittle)
- fix(chord): a plan finds its statement texts in a map past the first few
- fix(chord): a read leaving the commit index keeps its bucket identities again
- fix(chord): uuidv7 calls the random source once per id again, into one reused buffer (owner: no random pool)
- fix(chord): grantedMembers holds a combination's members weakly by its names; they go with the last thing using them
- fix(chord): a remote object makes its hold request from its params per hold again (reverts 8575175b1)
- fix(chord): a wide state entry finds a member listed twice by a set, a frame of a few by a scan
- fix(chord): the memory link delivers by a closure per message again (reverts b82d506ea)
- fix(chord): a decision keeps the value it was read from; the same object read again is that decision at once (owner: no read-time copies)
- test(chord): what a host retains after work came and went
- fix(chord): the steps that left async functions use the plain Promise; turns.ts goes (owner's rule: no hacked inputs)
- fix(chord): the binary codec encodes with one writer, no guard for an encode inside an encode (owner's rule, 03:05)
- fix(chord): uuidv7's test of a random source minting ids during a refill goes (owner's rule: no hacked inputs)
- fix(chord): a state entry is prepared for plain data again; the read-count tests go (owner's rule, 03:05)
- fix(chord): joinKey joins without a copy again (owner's rule: no hacked inputs)
- fix(chord): a bound entry's grants are walked by index again, no list of names unless a set is made (owner's rule, 03:05)
- fix(chord): a decision's re-read compares plain JSON with Chord's copy, nothing more (owner's rule: no hacked inputs)
- fix(chord): the abort listeners of calls share one options record again (owner's rule, 03:05)
- fix(chord): a remote object keeps its params' JSON from its construction; every hold names those params
- fix(chord): decoded rows take a statement's columns once, from its first row
- fix(chord): the skip test makes no list of the written key's values unless it probes
- fix(chord): a read leaving the commit index makes its bucket's identities again, not kept
- fix(chord): a plan compares and copies probe columns with the array methods again
- fix(chord): an object asks whether a version is still held without a generator
- fix(chord): a reader site is a class that is its own read site
- fix(chord): a list's only loaded page hands its rows as they are
- fix(chord): a state entry's member indexes are kept without reading its list's length; a guard pins every read of a decoded message
- fix(chord): a reference keeps its one reader of named queries without a Set
- fix(chord): a composite key's identity is made once per fetched row for the read and its decoding
- fix(chord): an object's rarely used fields live in one record made by the first
- fix(chord): composite keys are the base's text identity again
- fix(chord): an attempt's rarely used fields live in one record made by the first
- fix(chord): joinKey reads each part once
- fix(chord): a decision's copies define their keys, never assign through the prototype
- fix(chord): a list's decoded rows skip comparing a stored row with itself
- test(chord): the list bench measures a message's commit with its lists open
- fix(chord): each abort listener of a call gets options of its own
- fix(chord): a state entry's retirement looks up its updates by index, no method of the codec's list class
- fix(chord): a checked implementation's positions are those of the order it iterated
- fix(chord): a uuidv7 takes its random bytes before any state of its own, as pi-ai's did
- fix(chord): a remote object makes its hold request for each hold, keeping only its address
- fix(chord): a list's decoded rows keep its stored rows again, as its pages do
- test(chord): a bench of what a list keeps (20 pages of 50 rows)
- fix(chord): a version's granted sets, their table and registrations die with the version
- fix(chord): grantIndexes hands each bind a list of its own
- fix(chord): decoded rows keep a run of one row without a map
- fix(chord): a consumer builds a message's adoptions and bound holders from the shared empty list
- fix(chord): a read of one row keeps its key without a set
- fix(chord): steps that left async functions use the realm's own promises, reject what they throw, read a pin's label once
- fix(chord): a re-read counts its walk where it was counted, after its names and top-level fields were taken
- fix(chord): a decoded hold and state entry are read as the base read them
- test(chord): the reload case of 0f9e053ab runs with both codecs
- fix(chord): a bound entry's grants are read with one map again; a version's slots and registrations die with it
- fix(chord): a memory link delivers through one function per end, no closure per message
- fix(chord): the skip test makes no closure and no list per change it rules out
- fix(chord): a hold's and a remote object's constant properties are getters of their class
- fix(chord): a cursor's order columns are compared name by name, not by their JSON
- test(chord): hold-heap measures a remote object with three followed derived members
- fix(chord): an object's holders keep one holder without a Set
- fix(chord): a followed member is its source's subscriber, its encoder and queue made by first use
- fix(chord): a read's bucket is made without copies for one term of one value
- fix(chord): a consumer side acknowledges events with one function, no closure per inbound turn
- fix(chord): a provider side's batch and event lists start from the shared empty list, its flush is one function
- fix(chord): a named query's live target is a class that is its own spec
- fix(chord): a live query's reading is a class that takes its runs, and reads by its shape
- fix(chord): a registered read hands its runs to its open read, not to a closure per registration
- fix(chord): joinKey joins parts without mapping a list when none needs escaping
- fix(chord): a read leaving the commit index computes no bucket again
- fix(chord): a plan calls no method of a caller's list in a commit
- fix(chord): a uuidv7 is made with numbers, pooled random bytes and one list of char codes
- fix(chord): a state entry is prepared without a set of its changed members or a lookup closure
- fix(chord): a checked implementation's methods and state members keep only the object's values
- fix(chord): the store's reads compare keys as tuples of values, not as their JSON
- fix(chord): an outgoing call is its caller's abort listener, its call message set in place
- fix(chord): a granted set's registration holds its version's table weakly
- fix(chord): a served hold takes its contract's type name and fingerprint only where they are the same text
- fix(chord): what a decision keeps is one record, its names the shared set's, an empty copy shared
- fix(chord): a plan's statement texts are pushed without an assignment in an expression
- docs(chord): data README and Decision's field name what a decision keeps now (copyPlainJson)
- fix(chord): a decision compares every read with its own copy of the last decision, made when it changed
- fix(chord): a hold's bound entry walks its members by index, no entries iterator
- fix(chord): a bound entry's grants are checked and compared without a list of names
- fix(chord): a rebinding and a forgotten hold make their error only for a call that needs it
- fix(chord): the commit index's lookup statement is found by a change count, not a text key
- fix(chord): a consumer's collected granted set leaves no slot behind
- fix(chord): a plan finds its statement texts field by field, not by a text key
- fix(chord): a read run again is filed by its kept keys without filing it anew
- fix(chord): a served hold keeps its served contract's type name and fingerprint
- fix(chord): a remote object's label is one flat string
- fix(chord): a remote object keeps its hold's side and id as two fields, no record per hold
- fix(chord): a remote object keeps its one binding without a set
- fix(chord): reporting a teardown's close failures makes no async frame
- docs(chord): the binary writer's comment names the buffer it keeps since 625b86cf1
- fix(chord): the turns test expects 51 turns for the host's close (its six objects; measured on the base, 94140d5a7 said 65)
- fix(chord): an object's run of an attempt and an empty drain make no async frame
- fix(chord): the commit index files a value's one read without a set
- test(chord): the commit-index bench measures the heap of an open read
- fix(chord): the binary codec writes only short ASCII unit by unit, medium text with encodeInto in place
- fix(chord): a state entry's failed list stays mutable in the public Message type
- fix(chord): an attempt's own steps, its admission's start and each check of it make no async frame
- fix(chord): a given query keeps its follows' releases as fields, not a closure
- fix(chord): a reader's owner is a class, not an object with a closure
- fix(chord): a bound entry is prepared into a list by member index, its replicas moved without entry pairs
- fix(chord): pinKeys and a decision's settle make no async frame when no key loads and no live query opens
- fix(chord): the binary codec reads hex in place and makes short lists as literals
- fix(chord): an open query keeps its one read without a set, and no empty watch list
- docs(chord): a store backend's rows of one statement enumerate the same columns
- docs(chord): what a store backend's rows are: plain data, read perhaps more than once
- fix(chord): an admission's re-read compares directly only plain JSON; anything else by its text made at read time
- fix(chord): remote objects of a version granted the same share one granted set
- fix(chord): a read plan's equalities are made once, with the plan
- fix(chord): PROTOCOL_VERSION 2: a variant-era host is refused at its hello (ERNDL-1131)
- fix(chord): decoded rows keep their column list at its length
- fix(chord): the holds of a child or route link share one caller record
- fix(chord): a hold's pending failures start as the shared empty list, its decoding is one record
- fix(chord): a served hold keeps its params as their JSON text, its request built field by field
- fix(chord): decoded rows compare every column a stored row enumerates
- fix(chord): an attempt's detach and a decision's release make their released error only for what takes it
- fix(chord): a replica makes its Delta decoder with its first change, not up front
- fix(chord): the reads of one named query share their plan's shape
- fix(chord): type the colliding-hash test's 40 flags (tsc refused the plain record of c1b6c372b)
- fix(chord): attachDerives makes no reverse map without derives or state members
- test(chord): hold-heap measures the client's heap per held reference too
- fix(chord): the binary codec decodes lists, optional fields and hex without iterators, spreads or arrays
- fix(chord): a granted set is found by a hash of its names' indexes, compared name by name
- fix(chord): an admission's re-read compares with the last decision field by field, no canonical text
- fix(chord): a live query keeps no stored row of its runs
- fix(chord): the binary codec encodes into one kept buffer, ASCII and hex without views or arrays
- fix(chord): granted members and grant indexes found by the shared granted set, no key per bind
- test(chord): a bench of the hot paths of admitted objects held over a link (hold, re-read, rebuild)
- fix(chord): errors made where something ends carry no stack
- fix(chord): a decision keeps a follow's end before the reference's first telling
- fix(chord): a decision's follows of its references end at the same place of an abort's dispatch as before
- feat(chord): a held object keeps about half the memory on its host
- test(chord): the grantable model lets an ungranted call made during a reload be refused or met by the new provider
- fix(chord): named queries and failed activations follow static refusals; a refusal is found once per instance and version (ERNDL-1131)
- test(chord): the grantable model drops undeclared keyed documents, refuses ungranted calls at the reload gate, compares filtered decisions
- test(chord): the grantable model expects G1 fixed (ERNDL-1131)
- fix(chord): refusals hold wherever they are decided: denials, fresh holds, a restart's drain (ERNDL-1131)
- test(chord): the grantable model covers calls at the reload gate, keyed members, live failures and the state invariants
- fix(chord): refusals are static per provider and version again (ERNDL-1131)
- fix(chord): refused holders wait unbound again; their object keeps them and places them again at each decision (ERNDL-1131)
- fix(chord): a refused reference's refusal is the instance it sees, across reloads (ERNDL-1131)
- test(chord): the grantable model's cases fixed by 3dd0e9f9a pass plainly; three new findings expected to fail
- fix(chord): refusals follow the grant, denials unbind versions no longer served (ERNDL-1131)
- test(chord): model-based randomized test of grantable members across versions and lifecycles
- refactor(chord): simpler grant types, one members field in evolve's draft, plan equalities (ERNDL-1130)
- fix(chord): a reference's own grant, at its version; denials keyed by structure; mappings typed by what is granted (ERNDL-1131, ERNDL-1133)
- fix(chord): an older consumer's grant is checked by its own version's marks, removed members included (ERNDL-1130)
- fix(chord): the named-query class cache's GC test observes the cache's key (ERNDL-1136)
- fix(chord): grants hold for older versions, across a removal and a re-add, and while a reference waits (ERNDL-1130, ERNDL-1131)
- fix(chord): the commit index files no bucket for an empty in(), and a data condition's strings as bound (ERNDL-1134)
- docs(chord): the guides speak of grantable members and admissions, not variants (ERNDL-1132)
- docs(chord): slice 15 benchmarks and decisions; the tutorial's p2 chapter without variants
- feat(chord): a reference makes its named queries on first use (ERNDL-1136)
- feat(chord): report links the heartbeat closes; a stall leaves no holder live and old (ERNDL-1135)
- feat(chord): the commit index: a commit skip-tests only the reads its writes can concern (ERNDL-1134)
- feat(chord): deny with a message for the person (ERNDL-1133)
- feat(chord): grantable members and flags replace variants
- docs(chord): slice 15 spec: grantable members and flags, denials with a message, the commit index, stale holders, lazy queries
- fix(chord): wait for macOS file events to start in two plugins tests
- fix(mcp,ai,agent,coding-agent,tui): read large streamed lines and events in linear time (badlogic/pi-mono#12451)
- fix(p3): built-in plugins import each other's web contracts by path (a new token through /v1/web was undefined after an apply); the machine's user and host name come from ServerRuntime; Durable and pi-ai types through /v1; chord/react: a watch made after its component unsubscribed is not started (ERNDL-954)
- feat(chord): build a page's base bundle in a short-lived child process, so its garbage leaves the server with it (ERNDL-954)
- fix(chord): a close aborts a first build already under way and publishes no set (ERNDL-1061)
- feat(chord): openStore and importStore resolve with ChordStore; clearStaleLock exported from workers/child; a plugin kind's first build runs in the component's context (ERNDL-1060, ERNDL-1061)
- fix(chord): first uses of a plugin kind share one build of its set; testPlugin's hostStubs test checks the store (ERNDL-1061)
- feat(chord): testPlugin's hostStubs, for app registries that hand out the host or its store

### Fixed

- restore chord src READMEs after upstream sync
- restore draht customizations after upstream sync
- restore draht customizations after upstream sync
- restore draht customizations after upstream sync
- remove pi references leaked by upstream sync
- restore draht customizations after upstream sync
- admission.test.ts imports the telemetry noops from @draht/telemetry
- holders.forEach callbacks in host/object.ts return nothing
- name @draht/ai in the uuidv7 comments and test title picked from upstream
- ignore the sparse-array lint where a hole is the case under test
- resolve the surfaces entry through the @draht/chord package name

## [2026.11.27-1] - 2026-11-27

### Changed

- fix(chord,p2): start a backup over when its remote copy was deleted
- refactor(chord,p2): remove sync writer epochs

## [2026.11.23-1] - 2026-11-23

### Breaking Changes

- Chord v2 replaces Chord v1, and @draht/durable, the durable agent harness built on it, is added
