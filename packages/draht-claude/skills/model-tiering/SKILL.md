---
name: model-tiering
description: Choose which model runs a draht session versus its subagents, and when an advisor or cheaper workers actually pay off. Use when picking models for a workflow or weighing cost against quality on long agentic work.
---

# Model Tiering

Tune one model before you add a second. Anthropic's current measurements ([Optimizing for cost and intelligence](https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence)) favour one strong model at a lower effort over most two-model setups: start on the default model at its default effort (e.g. Claude Opus 5.5 at `medium`), turn on prompt caching, sweep effort, and add a second model only where a measurement on your own tasks says it pays.

- **Strongest tier** — for demanding long-horizon work the default model cannot finish (Claude Fable 5.1)
- **Executor tier** — a fast, capable model for delegated volume work (Claude Sonnet 5.5)

## Pattern 1 — Advisor: the executor pulls intelligence down

Run the session on the executor tier; dispatch the `advisor` agent (pinned to the strongest tier) rarely and deliberately. Measured gains are small and model-dependent — a Claude Opus 5.5 executor with a Claude Fable 5.1 advisor gained 1.7 points, within run-to-run noise, at about 2.1× the cost — so use it for a cheaper executor that meets occasional decisions above its level, and check the consult rate on your own tasks.

- **Once early** — after orientation (finding files, reading what's there) but BEFORE substantive work: writing, committing to an interpretation, building on an assumption
- **When stuck** — recurring errors, an approach that is not converging, results that don't fit
- **Once before declaring done** on hard tasks — after writes and test output exist; make the deliverable durable (written to disk) before the consult

Weigh the advice heavily; the user's instructions, empirical failure, and primary sources override it. If your evidence points one way and the advisor points another, don't silently switch — surface the conflict in one reconcile consult ("I found X, you suggest Y — which constraint breaks the tie?").

Target ~1–3 consults per task. On short reactive tasks where the next action is dictated by output just read, skip the advisor — its value is highest before the approach crystallizes.

## Pattern 2 — Orchestrator: the strong model pushes work down

Delegation paid off in two measured cases only: work larger than one context window, and routine work with a long cost tail. When the work is one dependent chain or fits in a single context, the orchestrator's model alone at lower effort came out ahead in every case measured. When you do delegate, the orchestrator plans, decomposes, dispatches, and verifies; workers burn the volume tokens at the lower rate.

Pin worker models per agent via the plugin's `configure` command (it writes `model:` into the agent frontmatter). Keep `spec-reviewer` and the final verification gate on a strong tier — verifier quality bounds loop quality.

## Choosing

| Workload | Pattern |
|---|---|
| Fits in one context, or one dependent chain | One model — tune effort, no tiering |
| Mostly mechanical on a cheaper model, occasional hard decisions | Advisor — one context, rare consults |
| Larger than one context window, or routine work with a long cost tail | Orchestrator — the strong model plans, workers execute |
| Long loops (`/orchestrate-loop`) | Orchestrator, with `advisor` consulted on stall |

The patterns compose: an orchestrating session on the executor tier can still pull `advisor` for its hardest decisions.

## API-level advisor (built harnesses)

For agents built directly on the Claude API (e.g. draht's own harness code), the advisor exists as a server-side tool: `{"type": "advisor_20260301", "name": "advisor", "model": "<advisor model id>"}` with beta header `advisor-tool-2026-03-01`. The executor calls `advisor()` with no input; the server forwards the full transcript to the advisor model and only the advice text returns. Cap cost with `max_uses` and `max_tokens` on the tool definition; trim advice length with an inline user-message request ("Advisor: please keep your guidance under 80 words").
