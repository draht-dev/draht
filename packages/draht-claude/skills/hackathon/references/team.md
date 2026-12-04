# Team mode

The team branch of [`hackathon`](../SKILL.md): several people, each with their own lead session and workers, building in one GitHub repository.

Two things replace the solo lead's single view. Tickets are GitHub issues, so everyone sees who holds what. The **board** is one pinned issue every agent posts to, so leads hand work to each other without a person carrying messages between terminals.

## Setup, once, by one lead

Needs `gh`, authenticated, in a repository with a GitHub remote.

1. Copy this skill's `templates/board` to `tools/board` and make it executable.
2. Run `tools/board init`. It opens the board issue, pins it, and writes its number to `.board-issue`.
3. Append this skill's `templates/AGENTS.team.md` to `AGENTS.md`. In the owner table, an owner is a person: their lead session and its workers act for them.
4. Open one GitHub issue per ticket with its area, dependencies, and check, assigned to the area's owner. Put the issue list's link in `HACKATHON.md`.
5. Commit `tools/board`, `.board-issue`, and `AGENTS.md`, and push. Everyone else pulls.

Done when `tools/board read` works from a teammate's clone.

## Running a wave

Each lead builds only the tickets assigned to its own person, and announces on the board which ones it takes.

- Run `tools/board unread` at every wave boundary and before every merge. It prints the posts since the last call from this checkout, and nothing when there are none.
- Post when a ticket merges, when a contract changes, and when you need something from another owner.
- Work moves between owners only when the people agree. A lead that wants another area changed asks on the board and waits.
- A ticket lands as a pull request with `Closes #N`, merged by its own lead once its check passes.

The rules the workers follow are in `AGENTS.md`; brief every worker with them.
