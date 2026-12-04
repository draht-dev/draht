---
name: hackathon
description: Take a hackathon project from the sponsor challenge page to a working demo, solo or as a team — scout the prize tracks, pick an idea, slice it into owned tickets, build with parallel agents. Use when the user starts, joins, or is building a hackathon project.
---

# Hackathon

A hackathon is won in a few minutes of **demo**, judged against each sponsor **track**'s criteria, at a fixed deadline. Every choice here serves the **demo path**: the exact sequence a judge will watch. Work the demo path never shows waits or gets cut.

State lives in `HACKATHON.md` at the repo root, so a fresh session or a teammate continues from the file: deadline, mode, the track table, the chosen idea with its demo path, and the tickets or a link to them.

## Mode

- **solo** — one person, one lead session. The lead keeps the tickets in `HACKATHON.md` and dispatches the workers.
- **team** — several people, each running their own lead session against one shared GitHub repository. Tickets are GitHub issues and the leads coordinate over a pinned board issue. Read `./references/team.md` before step 4.

Ask once for whatever the user has not given: the challenge page link, the submission deadline, the team size, and what is already decided (idea, stack). One person means solo.

## Steps

### 1. Scout

Read the whole challenge page and record every track in `HACKATHON.md`: sponsor, prize, judging criteria, required tech, submission rules. Then read the winners of this event's earlier editions or of similar events, and note what won each one: the problem, the demo moment, the sponsor tech. Challenge pages are often rendered in JavaScript with content behind toggles; `./references/reading-pages.md` has the reading order and the recipes.

Done when every track on the page has a row with its criteria quoted, and any part you could not read is named as unread.

### 2. Pick

Propose three to five ideas, ranked by how many tracks one demo can hit and how strong its demo moment is for this team size and the hours left. The user picks. Stress-test the pick with the `grill` skill until the stack, the data source, and the riskiest integration are decided.

Done when `HACKATHON.md` states the idea, the tracks it targets, the demo path as numbered steps a judge sees, and the cut list: what is deliberately out.

### 3. Slice

Cut the demo path into tickets. A ticket is a vertical slice that changes what the demo shows. It lives in one **area** (a set of folders with one owner) and carries a check: a command or a screen that proves it. Ticket 1 is the walking skeleton: the whole demo path running end to end on fake data, on the machine or host it will be demoed from. Order the rest by dependency into **waves**; the tickets of one wave touch disjoint areas.

Done when every step of the demo path is covered by a ticket, and every ticket names one area, its dependencies, and its check.

### 4. Kickoff

Set the repository up before any worker writes code:

- `AGENTS.md` from `./templates/AGENTS.md`, with the owner table filled from the areas. A host that reads a different rules file gets that file as one line: `@AGENTS.md`.
- `.env.local` for keys, listed in `.gitignore`.
- A feature freeze time agreed with the user, written into `HACKATHON.md`. Default: two hours before the deadline.
- Solo: the tickets as a checklist in `HACKATHON.md`. Team: the setup in `./references/team.md`.

Done when a fresh clone holds the rules file, the owner table matches the tickets' areas, and the walking skeleton ticket is ready to start.

### 5. Build

Build the walking skeleton first, on the main branch. Then run the waves: one `implementer` worker per ticket, each in its own git worktree and branch, briefed with the ticket, its area, its check, and the `AGENTS.md` rules. Use the host's worktree isolation for subagents where it has one, otherwise `git worktree add`. Merge a ticket when its check passes, and run the demo path on main after every wave.

Main always demos: a merge that breaks the demo path is fixed or reverted before the next wave starts.

At each wave boundary, compare the hours left with the tickets left and cut from the bottom. Polish on what the demo shows beats a feature it does not show.

Done when every ticket is merged or on the cut list, and the demo path runs on main.

### 6. Ship

At the feature freeze, stop adding features. Then, in this order:

1. Write the demo script: who says and clicks what, in demo path order, sized to the slot the rules give.
2. Run it start to finish from a fresh clone with the real keys. Record that run as the fallback video when the rules allow one.
3. Write the README and the submission text. For each targeted track, answer its judging criteria in its own words and name where the sponsor's tech is used.

Done when the demo script has run clean once from a fresh clone, and every targeted track has its submission text.
