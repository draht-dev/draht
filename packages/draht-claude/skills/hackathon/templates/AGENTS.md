# Rules for every agent in this repo

This is a hackathon repo. The goal is the demo path in `HACKATHON.md`, working on `main`, by the deadline.

## Areas and owners

Every folder has exactly one owner. Replace the example rows at kickoff.

| Area | Owner | Folders |
|---|---|---|
| Frontend | <owner> | `web/` |
| Backend and API | <owner> | `api/` |
| Data, seed, demo script | <owner> | `fixtures/`, `scripts/` |

- Edit only inside your own area's folders. A change you need elsewhere goes to that area's owner as a request.
- A **contract** is anything another area depends on: an API route, a schema, an env var name, a shared type. The owner of the area that provides it changes it, and announces the change before merging.
- The lead moves work between owners. An agent asked by another agent to take over its area sends the request to the lead.

## Workflow

1. Take one ticket. Work in your own git worktree, on a branch named `<ticket>-<slug>` cut from a fresh `main`.
2. Make small commits, staging your own files by path.
3. Before you say a ticket is done, run its check, and say what you ran and what it printed.
4. Rebase on `main`, then merge. Rewrite history only on your own unmerged branch.
5. After a merge, run the demo path. Main always demos: fix or revert a merge that breaks it before anything else.

## Scope

The cut list in `HACKATHON.md` is decided. Work on a cut item only after the lead moves it back in.

## Secrets

Keys live in `.env.local`, which is gitignored, and are read on the server. Model and sponsor APIs are called from a server route, so no key reaches client code, a log, a commit, or a message.
