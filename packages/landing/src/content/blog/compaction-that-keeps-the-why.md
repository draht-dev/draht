---
title: "Compaction that keeps the why"
description: "With a fixed checklist in every compaction, the agent knew 8 to 13 points more of the facts after two compactions. It's now a package for draht and Claude Code."
date: "2026-12-18"
author: "Oskar Freye"
tags: ["compaction", "context", "claude-code", "packages"]
---

Long sessions get compacted, and the summary replaces the conversation. One compaction loses little. The second one, a summary of a summary, starts losing the *why*: the reason behind a decision, the option you rejected and why, the agent's own list of follow-ups. Asked afterwards, the agent says things like "The reason for choosing those names is unknown, since it isn't in my notes."

I measured this in Claude Code and found a fix that costs no extra model call: a fixed checklist that goes into the summarizer's instructions. It now ships as a package for draht and Claude Code, and draht extensions can add instructions to draht's own summaries.

## What I measured

My friend Oli's post [How to /compact like a neurodivergent 4D chess player](https://iosonntag.substack.com/p/how-to-compact-like-a-neurodivergent) proposes a `PreCompact` hook that forks the session so the fork writes instructions for the summarizer. I tested that hook, a typed checklist, and a sharper checklist against plain `/compact`:

- Real coding sessions of 140k to 260k tokens with Opus 5.5 on Claude Code 2.1.346.
- Facts about each session written down before any compaction.
- After each compaction, one question per fact. A judge model scored the answers without knowing the condition, and a second judge checked.

| Facts the agent knew after two compactions | Plain `/compact` | Checklist |
|---|---|---|
| 3 sessions the checklist was written from | 89.5% | 97.7% |
| 3 new sessions | 74.1% | 87.0% |

The gap is +8.2 points on the first sessions (95% interval +6.2 to +10.2) and +13.0 on the new ones (+8.1 to +17.8). On the new sessions, rejected options with their reasons went from 56% to 100%, and the agent's own follow-ups from 33% to 83%. The forking hook reached 94.1% on the first sessions, and its fork cost more than the compaction itself.

The full write-up, with method, costs and what it doesn't show: [I measured my friend Oli's 4D chess /compact hook](https://freye.tech/posts/20261218-compaction-checklist/).

## The checklist

```text
The summary must carry what is needed so that the current task, and every task planned or promised in this session, can be finished without asking again or redoing work:
- the goal of each task in the person's own words, and its state: done, in progress, next
- each decision with the reason given for it, and each option rejected with the reason it was rejected; a decision without its reason is incomplete
- the constraints, preferences, and corrections the person stated, as they stand now
- the files, symbols, commands, branches, pull requests, worktrees, and running agents in play
- the results of probes, tests, and checks that later steps rely on, with their exact figures
- the dead ends, so that nobody walks them again
- every follow-up, open question, and promise the assistant made, item by item; a pointer to a saved list does not replace its items
- the next concrete step, quoted word for word from the latest message that names it

If the conversation starts with the summary of an earlier compaction, carry its decisions, reasons, rejected options, and lists over in full: once dropped, they cannot be recovered.

Be specific: name the decisions, files, and facts themselves, not their categories, and keep verbatim what must stay exact.
```

Summaries get 10 to 26% longer, which leaves up to about 2,300 more tokens in context, and a compaction takes 12 to 26 seconds longer because the summarizer writes more. There is no extra model call.

## Install it

In draht 2026.12.19 or later:

```bash
draht install git:github.com/draht-dev/compaction-checklist
```

In Claude Code:

```text
/plugin marketplace add draht-dev/compaction-checklist
/plugin install compaction-checklist@compaction-checklist
```

In T3 Code, the [draht-dev fork](https://github.com/draht-dev/t3code) has it built in for Claude sessions.

The package is [draht-dev/compaction-checklist](https://github.com/draht-dev/compaction-checklist). In draht it adds the checklist to draht's own summary prompt and keeps the text you type after `/compact`. draht's default summary already has sections for decisions and next steps, and I measured the checklist in Claude Code only, so the gain in draht may be smaller.

## For extension authors

`session_before_compact` could cancel a compaction or replace its summary. Now it can also return `customInstructions` for draht's own summarizer, for `/compact` and for automatic compaction. You keep draht's summary prompt, model routing and retries, and change only what the summary is told to keep:

```typescript
draht.on("session_before_compact", async (event) => ({
  customInstructions: ["Keep every rejected option with its reason.", event.customInstructions]
    .filter(Boolean)
    .join("\n\n"),
}));
```

`event.customInstructions` holds the text after `/compact`, so include it to keep the user's request. See [Compaction](https://github.com/draht-dev/draht/blob/main/packages/coding-agent/docs/compaction.md#adding-instructions).
