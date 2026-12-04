---
name: loop-workflow
description: Design bounded agent loops with explicit stopping conditions, deterministic checks, and recoverable progress.
---

# Loop Workflow

Use a loop when repeated work has an observable stopping condition. A small task can finish in one pass; fresh sessions are an optional coordination choice.

Define the check, iteration/time budget, and stall condition before starting. Completion depends on the check's actual outcome, not the worker's status text. A check proves only the property it tests; review its adequacy for the goal.

Red-first: run the check once on the starting state before the first iteration. It must fail, and the failure must show the goal not yet holding, not a broken environment. A check that already passes cannot tell finished work from no work, so do not start the loop: report the passing output and ask for a check that fails until the goal holds. This is one gate before the loop, not a step every iteration repeats.

Track commands, outcomes, and the input state they verified. Reuse current evidence when unchanged; invalidate it after relevant changes. Run completion checks outside the worker when the loop runtime supports it. Use a fresh-context review for long or high-risk work.

Make each iteration a coherent increment and record enough progress to resume. Commits require authorization; a progress log or checkpoint can preserve state without committing. At startup inspect the current state and existing evidence before deciding what to rerun.

Do not weaken the agreed check to declare success. If the check itself is wrong, report the defect and resolve its contract explicitly. Stop at the configured budget or when repeated attempts yield no new evidence; summarize the failures and missing input instead of retrying unchanged.

When the check is a score over a set of cases rather than one pass/fail result, guard against fitting the cases instead of the goal. Hold out part of the set that the worker never reads, show it failures only from the rest, and score both parts every iteration: a rising score on the visible cases with a flat held-out score means the changes fit the cases. When the score stalls, read the remaining failures before retrying. Ambiguous cases, wrong expected answers, or a faulty grader cap the score whatever the worker changes; resolve those through the check's contract, not inside an iteration.

Choose models from the available catalog according to task difficulty and measured results. The `model-tiering` skill describes the options.
