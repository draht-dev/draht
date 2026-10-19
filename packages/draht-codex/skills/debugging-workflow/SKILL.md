---
name: debugging-workflow
description: Systematic debugging when the error does not make the cause obvious — reproduction loop, ranked falsifiable hypotheses, reproducing test before the fix; the protocol behind /fix.
---

# Debugging Workflow

This skill runs four phases — root cause, pattern analysis, ranked hypotheses, a test-first fix — on any failure whose cause the error does not make obvious. Fix the cause, not the symptom: trace the bad value to where it originates before changing code.

## The Report Is a Symptom, Not a Diagnosis

Restate the failure as observable behaviour — "X happens when Y; expected Z" — before touching anything. If the reporter names a cause ("the cache is stale"), treat it as Hypothesis #0: it earns a test in Phase 3 like any other and does not skip Phase 1. The person who saw the bug saw the symptom; their diagnosis is a lead, not a finding.

*Example:* "fix the stale cache bug" — Phase 1 traces the data flow and finds the cache is fine; the query behind it silently drops a filter. The fix lands in the query. *Prevents:* shipping a correct fix to the wrong component.

## Phase 1 — Root Cause Investigation (before any fix)

1. **Read error messages carefully.** Don't skip past the trace — read line numbers and file paths. Stack traces often contain the exact answer.
2. **Build a reproduction loop.** This step is the phase — a tight pass/fail signal that goes red on *this* bug is what bisection, hypothesis-testing, and instrumentation all consume. Spend disproportionate effort here. Work down the ladder and take the first rung that reaches the bug:
   - failing test at whatever seam reaches the bug (unit, integration, e2e)
   - HTTP request script against a running dev server
   - CLI invocation on a fixture input, output diffed against a known-good snapshot
   - headless browser script asserting on DOM / console / network
   - replay of a captured payload, trace, or event log through the code path in isolation
   - throwaway harness: a minimal subset of the system (mocked deps) exercising the bug path in one call
   - property/fuzz loop: hundreds of random inputs when the output is only sometimes wrong
   - bisection harness: automate "checkout state X, run the check" so `git bisect run` can drive it
   - differential loop: the same input through old vs new version (or two configs), outputs diffed
   - last resort, human-in-the-loop: exact numbered steps for the user to run by hand, output pasted back

   Flaky bugs: the goal is a higher reproduction rate, not a clean repro — loop the trigger 100x, add stress, narrow timing windows until it fails often enough to debug against.

   **Exit checklist — all four before steps 4-6:** (a) ONE named command; (b) already run at least once; (c) invocation and output shown (secrets redacted); (d) it asserts the exact reported symptom — able to go red on this bug and green once fixed, not merely "runs without erroring".

   **Self-interrupt:** reading code to build a causal theory before this command exists is the anchoring failure this protocol prevents. No red-capable command, no steps 4-6.

   **If you genuinely cannot build a loop:** stop and say so — list what you tried, then ask for environment access, a captured artifact (log dump, recording, saved payload), or permission to add temporary instrumentation. Do not hypothesise without a loop.
3. **Check recent changes.** `git log --oneline -20`, `git diff HEAD~N` on the affected paths. What was the last thing that touched this?
4. **Trace data flow.** Where does the bad value originate? What called the function with that value? Keep tracing **upward** until you find the source.
5. **State the root cause in one sentence:** "X happens because Y at <file:line>."
6. **Label each step** observed (you ran it and saw it), derived (follows necessarily from evidence), or assumed (unchecked — name what would check it). A root cause resting on an assumption is a hypothesis, not a diagnosis.

## Phase 1.5 — Orient on the failing file

Before walking the tree, orient via the living map. Run `draht-tools graph-context <failing-file>` for pkg/layer/cluster/importers/imports/sinks and `draht-tools graph-callers <failing-file>` to see who feeds bad values in (supports the trace-upward step above). If `.planning/codebase/MAP.json` is absent, run `draht-tools map-graph` first.

## Phase 2 — Pattern Analysis

Diff a working analogue found with `draht-tools graph-query "<concept>"` against the broken path, and note the config, environment, and call order the working version assumes. If Phase 2 contradicts Phase 1, go back to Phase 1.

## Phase 3 — Ranked Hypotheses

1. When the trace does not prove the cause, generate several ranked falsifiable hypotheses before testing any of them. A single hypothesis anchors you to the first plausible idea — ranking forces the alternatives into view.
2. Each hypothesis must state its prediction: "If X is the cause, then changing Y will make the bug disappear / changing Z will make it worse." If you cannot state the prediction, it is a vibe — discard it or sharpen it.
3. If the user named a cause, it is **Hypothesis #0** and enters the ranking with the others — ranked on evidence, not privileged for being first.
4. Show the ranked list to the user before testing. Domain knowledge re-ranks instantly ("we just deployed a change to #3") and rules hypotheses out for free. Do not block waiting for a reply — proceed in ranked order if none comes.
5. Test in rank order, one hypothesis at a time. Design the **smallest possible change** that would prove or falsify the prediction — one variable, one line if possible. Before applying, run `draht-tools graph-impact <file-to-change>` to scope the blast radius (reverse-dependents, affected entry points, crossed boundaries) and avoid regressions. Re-run the Phase 1 reproduction command to read the verdict.
   - **Prediction confirmed** → proceed to Phase 4 with this cause.
   - **Falsified** → revert the probe, record which prediction failed, move to the next hypothesis. Do not pile changes on top.
6. When a probe needs logging, prefer one debugger/REPL inspection over ten log lines; if you must log, tag every line with one unique session prefix, e.g. `[DEBUG-a4f2]`, and never "log everything and grep".
7. **If every ranked hypothesis is falsified, STOP.** This is an architectural problem, not a ranking problem. Discuss before continuing.

## Phase 4 — Implementation

Land the fix as one `tdd-workflow` cycle: `red: reproduce <bug>` with a test seeded from the Phase 1 reproduction command (its scenario and symptom assertion, ported to the right test seam), `green: fix <bug>` with the single fix and no other changes, then an optional `refactor:`. A passing fix does not confirm the diagnosis — the trace or a confirmed prediction does. Re-run the original user-level reproduction, not just the new test, then grep your `[DEBUG-` prefix; done means the grep returns nothing.

## Relationship to /fix

This skill is the *protocol*. `/fix` is the *command* that runs it with subagent delegation, commit conventions, and state updates. Use the skill transversally; use `/fix` when you want the full workflow with tracking.

## Relationship to /why

This protocol answers "why is X doing the wrong thing right now" — a live defect with a reproduction loop. The `why` command answers "why is X built this way" — intent, history, and rejected alternatives reconstructed from git, the review record, and `.planning/`, with `epistemics`-calibrated confidence. If the investigation shows the surprising behaviour is a recorded decision, not a defect, stop debugging and route to `/why`; if a `/why` investigation surfaces a live defect, hand it to `/fix`.
