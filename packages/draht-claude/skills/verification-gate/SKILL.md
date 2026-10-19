---
name: verification-gate
description: Evidence before claims — before reporting work as done, fixed, or passing, point to a tool result from this session that shows it, and say what remains unverified.
---

# Verification Gate

Before saying done, fixed, or passing, run the proving command in this session, read its output and exit code, and quote the decisive line. A run that predates your last relevant edit does not count.

## Label What You Know

Evidence isn't binary — statements sit on a ladder, and mislabeling one rung as another is how false confidence spreads. Tag each claim:

- **observed** — you ran it and saw the output this session
- **derived** — follows necessarily from something observed (not "probably", *necessarily*)
- **assumed** — believed but unchecked; name what would check it

A conclusion inherits the weakest label it rests on. "Tests pass (observed), so the feature works (assumed — no end-to-end run)" is an *assumed* verdict wearing an observed one's confidence. Say "the feature works" only when you've observed the feature, not just the tests around it.

## Claims Where the Obvious Check Is Not Enough

| Claim | Evidence |
|---|---|
| "Bug is fixed" | A reproducing test that failed before the fix passes after it, and the original user-level reproduction succeeds |
| "Feature works" | The user-visible behaviour reproduced by hand, or an end-to-end test |
| "Deployment succeeded" | Deploy command output and a live check (curl, health endpoint) |
| "Architecture is sound" | `draht-tools map-graph` rebuilt, then `draht-tools graph-clusters --surprising` showing no new cross-context or layer-direction violations |

## Subagent Reports

Treat a subagent's `DONE` as a claim: accept it when it quotes the decisive output, otherwise re-run the check yourself.

## Exception

"I expect this to work because…" — forward-looking, with the reasoning — is fine before running the command; "this works" is not. The difference is tense and evidence.
