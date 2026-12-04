---
name: model-tiering
description: Choose executor, advisor, and orchestrator models when configuring a workflow's quality, cost, and latency tradeoffs.
---

# Model Tiering

Choose the model and its effort level together, from the host's current catalog, and judge the choice by cost per accepted result, not price per token.

Start with one strong model at a lower effort level. A stronger model at low or medium effort often finishes the same work in fewer tokens than a cheaper model at high effort, so it can cost less and score higher. Raise effort only where a measured result improves; move work to a cheaper model only where that model passes the same checks. Add a second tier when one of the patterns below fits the workload.

- **Advisor tier** — a model with stronger performance on the task's difficult decisions
- **Executor tier** — a faster or cheaper model capable of the implementation work

Tiering does not guarantee savings or better results. Compare stronger-model-at-lower-effort, executor-only, and executor-with-advisor runs on representative tasks; measure accepted results, total billed tokens, latency, and retries. Re-evaluate when model versions or workflow prompts change. API behavior and current guidance: <https://platform.claude.com/docs/en/agents-and-tools/tool-use/advisor-tool>.

## Pattern 1 — Advisor: the executor pulls intelligence down

Run the session on the executor tier and dispatch the `advisor` agent (pinned to the strongest tier) when a concrete unresolved decision would benefit from a stronger model: before committing to an interpretation on a hard task, or when an approach is not converging. Give it the question and the evidence gathered so far.

Weigh the advice heavily; the user's instructions, empirical failure, and primary sources override it. If your evidence points one way and the advisor points another, surface the conflict in one reconcile consult ("I found X, you suggest Y — which constraint breaks the tie?") instead of silently switching.

## Pattern 2 — Orchestrator: the strong model pushes work down

An orchestrating session (`/orchestrate`, `/orchestrate-loop`, `/plan-phase`, `/execute-phase`) can run on a stronger model than its workers: it plans, decomposes, dispatches, and verifies, while bounded worker tasks go to models that pass the relevant checks. Keep one model when a cheaper worker has not demonstrated acceptable results.

Pin worker models per agent via the plugin's `configure` command (it writes `model:` into the agent frontmatter). Keep `spec-reviewer` and the final verification gate on a strong tier — verifier quality bounds loop quality.

## Choosing

| Workload | Pattern |
|---|---|
| Routine work that one model handles | No tiering — one strong model, effort lowered until results change |
| Mostly mechanical, occasional hard decisions | Advisor — one context, rare consults |
| Sustained planning and decomposition quality needed | Orchestrator — the strong model steers throughout |
| Long loops (`/orchestrate-loop`) | Orchestrator, with `advisor` consulted on stall |

The patterns compose: an orchestrating session on the executor tier can still pull `advisor` for its hardest decisions.

## API-level advisor (built harnesses)

For agents built directly on the Claude API (e.g. draht's own harness code), the advisor exists as a server-side tool: `{"type": "advisor_20260301", "name": "advisor", "model": "<advisor model id>"}` with beta header `advisor-tool-2026-03-01`. The executor calls `advisor()` with no input; the server forwards the full transcript to the advisor model and only the advice text returns. Cap cost with `max_uses` and `max_tokens` on the tool definition; trim advice length with an inline user-message request ("Advisor: please keep your guidance under 80 words").
