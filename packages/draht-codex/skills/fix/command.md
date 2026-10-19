---
description: Diagnose and fix a bug using a 4-phase systematic debugging protocol with TDD discipline
argument-hint: "<description of what's broken>"
allowed-tools: Bash, Read, Write, Edit, Task
---

# /fix

Diagnose and fix a bug using the **four-phase systematic debugging protocol**: root cause investigation → pattern analysis → ranked hypotheses & testing → implementation with a reproducing test.

Fix only after Phase 1 names the root cause; a symptom fix moves the bug elsewhere.

Issue: $ARGUMENTS

> **Tool note**: Invoke `draht-tools <subcommand>` as `node "${PLUGIN_ROOT:-${CLAUDE_PLUGIN_ROOT:-$HOME/.draht/codex-marketplace/plugins/draht}}/bin/draht-tools.cjs" <subcommand>`. For subagents, spawn Codex subagents using the `debugger` or `implementer` agent prompts.

## The Report Is a Symptom, Not a Diagnosis

**Procedure:** Restate the failure as observable behavior — "X happens when Y; expected Z" — before touching anything. If the user names a cause ("the cache is stale"), treat it as Hypothesis #0: it enters the Phase 3 ranking like any other hypothesis and does not skip Phase 1.

**Example:** "fix the stale cache bug" — Phase 1 traces the data flow and finds the cache is fine; the query behind it silently drops a filter. The fix lands in the query.

**Prevents:** shipping a correct fix to the wrong component.

Not every why is a bug: if the user is asking why the code is *shaped* the way it is — intent, history, design rationale — and nothing is misbehaving, route to `/why` instead. `/fix` answers defects; `/why` answers intent. When Phase 1 needs design intent (is this behaviour a decision or an accident?), consult `/why` and feed its Preserve/Avoid constraints into the hypothesis ranking. A `/triage` verdict ending in `[triage:bug]` or `[triage:performance]` is a ready entry here: take the linked tracker issue as the report and treat triage's cause-trace findings as ranked-hypothesis material — labeled hypotheses, not a diagnosis.

## After Three Failed Fixes

After three failed fix attempts, stop — reverted Phase 3 probes are not fix attempts. Three failures point to an architectural problem, not a hypothesis problem, so do not try a fourth fix; report back to the user. Before reporting, append one line to `.planning/STATE.md` under `## Lessons`: what was tried, why it failed, dated — so the next session doesn't repeat the same three attempts.

## Atomic Reasoning

Decompose the work into independently verifiable units before acting; the `atomic-reasoning` skill holds the full discipline — load it when the decomposition is not obvious.

## The Four Phases

### Phase 1 — Root Cause Investigation (before any fix)

Once the affected/buggy file is identified, run `draht-tools graph-context <buggy-file>` and `draht-tools graph-callers <buggy-file>` to orient (package, layer, who calls it) — paste the summary into the Codex subagent prompt to support its "trace upward" step.

Dispatch the `debugger` subagent with this prompt:

```
Investigate this issue using Phase 1 root-cause discipline. Do NOT fix anything — only diagnose.

Issue: $ARGUMENTS

Walk through these steps and report on each:
1. Build the red-capable reproduction loop first, per your reproduce-before-theorising protocol; show the command and its output, or end with STATUS: NEEDS_CONTEXT naming what you need.
2. Check recent changes to the affected files — `git log --oneline -20` and `git diff HEAD~5`.
3. For multi-component flows, trace the bad value upward through its callers to the source that produced it, not where the symptom surfaced.
4. State the root cause as one sentence: "X happens because Y at <file:line>."
5. Label every statement in your report: observed (you ran it and saw it), derived (follows necessarily from evidence), or assumed (unchecked — say what would check it). A root cause resting on an assumption is a hypothesis, not a diagnosis.

End your response with `STATUS: DONE | DONE_WITH_CONCERNS | NEEDS_CONTEXT | BLOCKED`. DONE here means the diagnosis is complete — no fix is expected.
```

If `BLOCKED`: stop and report the symptom chain to the user — the debugger uses BLOCKED for an architectural problem, not for missing input. If `NEEDS_CONTEXT`: supply what it names and re-dispatch; do not skip ahead.

### Phase 2 — Pattern Analysis

Run Phases 2 and 3 only when Phase 1's causal chain still has an assumed link; when no link is assumed, go straight to Phase 4.

Read the root cause from Phase 1. Then:

1. Find working examples in the codebase that do the same kind of thing correctly — use `draht-tools graph-query "<concept>"` to locate reference implementations instead of grepping
2. Read those reference implementations completely, not skimmed
3. List every difference between the working code and the broken code, however small
4. Note dependencies: what config, settings, environment, or call-order does the working version assume?

If Phase 2 reveals a different root cause than Phase 1, go back to Phase 1 and re-investigate. Do not paper over the disagreement.

### Phase 3 — Ranked Hypotheses

1. Generate several ranked falsifiable hypotheses before testing any of them. A single hypothesis anchors you to the first plausible idea — ranking forces the alternatives into view.
2. Each hypothesis must state its prediction: "If X is the cause, then changing Y will make the bug disappear / changing Z will make it worse." If you cannot state the prediction, it is a vibe — discard it or sharpen it.
3. If the user named a cause, it is **Hypothesis #0** and enters the ranking with the others — ranked on evidence, not privileged for being first.
4. Show the ranked list to the user before testing. Domain knowledge re-ranks instantly ("we just deployed a change to #3") and rules hypotheses out for free. Do not block waiting for a reply — proceed in ranked order if none comes.
5. Test in rank order, one hypothesis at a time. Design the **smallest possible change** that would prove or falsify the prediction — one variable, one line if possible — and re-run the Phase 1 reproduction command to read the verdict.
   - **Prediction confirmed** → proceed to Phase 4 with this cause.
   - **Falsified** → revert the probe, record which prediction failed, move to the next hypothesis. Do not pile changes on top.
6. When a probe needs logging, prefer one debugger/REPL inspection over ten log lines; if you must log, tag every line with one unique session prefix, e.g. `[DEBUG-a4f2]`, and never "log everything and grep".
7. If every ranked hypothesis is falsified, stop: question the architecture, not the ranking, and report to the user.

You may also say "I don't understand X" rather than pretend. That is the correct answer when it's true.

### Phase 4 — Implementation

Comments only for constraints the code cannot express; if the fix needs narration, rewrite the code.

1. **Write the reproducing test first.** Seed it from the Phase 1 reproduction command — the loop that already goes red is the test's skeleton; port its scenario and its symptom assertion to the right test seam. Smallest possible test that demonstrates the bug. Run it — confirm it fails for the right reason (not for a syntax error, not for a missing import).
   - Commit: `git add <test-files> && git commit -m "red: reproduce <bug>"`

2. **Apply the single fix** for the confirmed root cause. No other changes — no opportunistic refactor, no "while I'm here".
   - Run the failing test — confirm it now passes.
   - Run the tests the project designates for regressions (the full suite when it doesn't say) — confirm no regressions.
   - Commit: `git add <files> && git commit -m "green: fix <bug>"`

3. **Refactor (optional)** — only if there's clear improvement that doesn't change behaviour. Tests must stay green after every change.
   - Commit: `git add <files> && git commit -m "refactor: <description>"`

4. **Verify the fix solved the original symptom**, not just the unit test: run the user-level reproduction again and confirm the causal chain, since a passing fix can mask the cause.

5. **Sweep instrumentation** — grep your `[DEBUG-` prefix across the tree; the fix is not done until the grep returns nothing. Tagged probes die here; untagged probes survive to pollute production.

6. **Update state**: `draht-tools update-state`

## Rules
- If the fix is non-obvious, the commit body explains the chain
- Final report order: verdict first (fixed / not fixed, root cause in one sentence), then evidence (reproducing test red→green, suite results), then risk (what the fix could regress, what stays assumed)
