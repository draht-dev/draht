# @draht/factory

An unattended service that builds software from a spec on a schedule. Each cycle it measures the markers the owner cares about, picks ready beats (small units of work with a deterministic check), runs a headless draht agent session per beat on its own git branch, verifies the result, merges it into a factory-owned integration branch, records what it learned, and reports to the owner through channels. Anything that needs a human becomes a decision.

## Security model

Read this before running the factory unattended.

- Without `executor.isolationPrefix`, agent sessions run as the daemon's OS user. A session can read the daemon's environment (for example through `/proc`), so channel secrets named in `secretEnv` are exposed to it. It can start background processes that outlive the session and write anywhere that user can write. Removing secrets from the session environment (see Limits) does not change this.
- The tamper guard is detection of naive edits, not a security boundary. Around every session, check and marker measure the factory compares only what it reads:
  - state files: `spec.md`, `markers.yaml`, `graph.yaml`, `config.yaml`, `policies.yaml`, `control.json`, `git-config-baseline.json`, `beats/*.json`, `decisions/*.json` and everything under `library/`. Other files (editor swap and backup files, reports) are ignored. The ledger is checked separately: rows a session appended are truncated and altered history is restored;
  - the risky subset of `.git/config` (entries that make git run a program or include more config: `filter.*.clean|smudge|process`, `core.sshCommand`, `core.fsmonitor`, `diff.*.textconv`, `include.path`, `includeIf.*.path`, `merge.*.driver`, plus `core.hooksPath`). Other keys, such as remotes and branch tracking, may change freely;
  - `.git/hooks/` and `.git/info/attributes`, `grafts`, `sparse-checkout` (other files under `info/` are ignored);
  - the factory's refs (`refs/factory/`, `refs/heads/factory/`, the integration branch), and the protected branches.
- What happens on a difference: factory-written state (`policies.yaml`, `control.json`, beats, decisions, library, the git-config baseline), hooks and the watched `info` files are copied to a quarantine directory and restored; factory refs are put back by compare-and-swap. **Owner-edited files** (`spec.md`, `markers.yaml`, `graph.yaml`, `config.yaml`) and the watched `.git/config` entries are never reverted: the change is flagged with a short diff summary (or the key name for git config), the factory pauses, a `tamper` decision is filed and an alert says "if this was you, answer resume". Protected branches are never rewritten; a move of one is written to the ledger for every guarded call, and at most one alert per cycle is sent (library passes and replays alert per guarded call). A session that acts outside what is listed above, or after the session ends, is not covered.
- Factory git calls run with `core.hooksPath=/dev/null`, `core.fsmonitor=false`, no signing, `gc.auto=0` and `maintenance.auto=false`.
- Real isolation is `executor.isolationPrefix`: an argv prefix that runs sessions, checks and measures as another OS user. Set `executor.requireIsolation: true` to make the factory refuse to run without it. Keep the daemon, which holds the channel secrets, on a different user than the sessions.
- Owner commands (decide, reverse, pause, resume, run) that arrive while a cycle is running are queued and applied at safe points. Pause also aborts the running session. A queued command is applied at most once: it is renamed to `.applying` first, and one found that way after a crash is moved to `.failed` and reported, not re-applied. A queued `resume` written before the current tamper pause is skipped and reported. A run-now request is cleared by the cycle that takes the lock, so a cycle that loses the lock to another process does not lose the request. Answered library-promotion decisions are applied inside the cycle lock.
- File channels with `mayAnswer: true` are reachable by sessions that run without isolation, because the inbox is a directory the session's user can write to. Use `mayAnswer: false` for file channels unless sessions are isolated.

Recommended setup: a dedicated user for sessions, for example `factory-run`, and a rule that lets the daemon user start commands as that user without a password prompt. The `-n` flag makes sudo fail instead of prompting, so an unattended daemon cannot hang.

```yaml
# config.yaml
executor:
  requireIsolation: true
  isolationPrefix: ["sudo", "-n", "-u", "factory-run", "--"]
```

```
# /etc/sudoers.d/factory (edit with visudo)
factory-daemon ALL=(factory-run) NOPASSWD: ALL
```

A resource-limited variant uses a transient systemd scope under the session user:

```yaml
executor:
  requireIsolation: true
  isolationPrefix:
    ["sudo", "-n", "-u", "factory-run", "--", "systemd-run", "--scope", "--quiet", "-p", "MemoryMax=4G", "-p", "TasksMax=512", "--"]
```

### What isolation does exactly

- **Environment.** A prefix such as `sudo` resets the environment, so what is needed is passed explicitly after the prefix. Sessions run as `<prefix> env DRAHT_FACTORY_SESSION=1 DRAHT_CODING_AGENT_DIR=<dir> DRAHT_PERMISSION_MODE=auto <command> ...`. Checks and marker measures run as `<prefix> env <assignments> bash -c <command>`, where the assignments are the variables named in the optional `executor.passEnv` list (for example `[PATH, LANG]`) that are set in the daemon and are not channel secrets or in `envDeny`. Nothing else crosses over. The values appear in the argv of the prefix process and so in `ps`: list only variables that may be visible there.
- **Shared directory.** The per-session agent directory (copies of `auth.json`, `models.json` and a `settings.json` stripped of `packages`, `extensions`, `skills` and `prompts`) and the append-prompt file are created under the worktrees directory (`<worktreesDir>/draht-factory-<key>/`) with mode 0750 for directories and 0640 for files, so the session user can read them. That directory therefore must be created by you, owned by the daemon user, with a group shared by the daemon user and the session user and group read and traverse permission (for example `chgrp factory-share`, `chmod 2750`). The daemon and the session user both need to reach the worktrees themselves too. The copied `auth.json` is group-readable there: anyone in that group can read the provider credentials. Without isolation the same files are created under the factory home with 0700/0600.
- **Prompt file check.** Before a session starts, the factory runs `<prefix> test -r <prompt file>`. If the session user cannot read it, the session fails with an error naming the file, instead of draht treating the path as prompt text.
- **Stale files.** Leftover `agent-*` and `prompt-*` directories are removed under the cycle lock at the start of every cycle and library pass. A leftover worktree the daemon cannot remove (files owned by the session user) is reported in the ledger and as an alert, and the cycle continues.
- **Stopping.** On timeout or pause the factory sends SIGTERM to the process group, waits 3 seconds, then SIGKILL; it returns the result after 5 seconds even if output keeps arriving. With `sudo`, SIGTERM is relayed to the command, but a process of the session user that ignores it can survive the SIGKILL sent to `sudo` itself, because the daemon cannot signal another user's processes. Where available, prefer `systemd-run --scope` as the isolation (a transient scope kills the whole scope on stop) over a bare `sudo`.
- **Not yet exercised with a real second OS user in tests.** The argv assembly, the readability check, the modes and the cleanup are tested with stand-ins (`env` as the prefix); a run against an actual second user with sudo has not been done. The session user must be able to write the agent directory, which is 0750 and owned by the daemon user: if draht needs to write there, the session will fail until the group permissions are adjusted by hand.

## Quick start

```sh
cd your-repo
draht-factory init --spec spec.md      # creates .draht/factory/ (untracked via .git/info/exclude)
$EDITOR .draht/factory/markers.yaml    # what to measure
$EDITOR .draht/factory/graph.yaml      # beats, or let the factory plan and propose them
draht-factory cycle                    # one cycle, prints the result as JSON
draht-factory serve                    # daemon: cron cycles, reports and library maintenance, channel listeners
```

Global options: `--repo <dir>` (default: current directory) and `--state-dir <dir>` (default `.draht/factory`).

Other commands: `report [--since-hours N]`, `mcp`, `decide <id> <option> [--note text]`, `reverse <id>`, `pause`, `resume`, `status`, `decisions`, `improve [--sample N]`, `trust-git-config` (refuses while the cycle lock is held).

## State directory

Everything lives in `<repo>/.draht/factory/`. The directory is untracked on purpose (listed in `.git/info/exclude`): agent sessions work in git worktrees of the integration branch, which therefore never contain it, so a session does not see or edit it through git. The ledger is the audit trail of what the factory did.

The state directory is not confined against a session running as the same OS user; it is covered by the detection described in the Security model.

| Path | Owner | Content |
| --- | --- | --- |
| `spec.md` | owner | What to build |
| `markers.yaml` | owner | Markers measured every cycle |
| `graph.yaml` | owner / factory proposals | Beats |
| `config.yaml` | owner | Schedules, caps, branches, executor, channels |
| `policies.yaml` | factory, owner-approved | Autonomy level per decision class |
| `control.json` | hub | Paused flag, run-now request |
| `beats/`, `decisions/` | factory | One JSON file per beat state and decision |
| `ledger.jsonl` | factory | Append-only record of cycles, attempts, checks, decisions, library events |
| `library/` | factory | Lessons, skills, scripts, checks |
| `reports/` | factory | Generated reports |
| `cycle.lock` | factory | Prevents overlapping cycles across processes |
| `reports/.last-scheduled` | daemon | Time of the last scheduled report; the next one covers the period since then |

Per-beat git worktrees live outside the repository and outside the state directory: in `worktreesDir` from `config.yaml`, by default `$XDG_STATE_HOME/draht-factory/<repo hash>/worktrees` (`~/.local/state` when unset).

Malformed owner files make the factory stop with an error naming the file; nothing is silently defaulted.

## Markers

A marker is a shell command whose last non-empty stdout line is a finite number.

- `kind: engineering` measures the code (test pass rate, build time). `kind: business` measures the product (signups, revenue). Business markers must use read-only credentials, for example a read-only database URL; the factory does not enforce this, so provision it that way.
- `direction` is `up` or `down`; `target` is optional.
- `noiseBand`: typical period-to-period movement. A change smaller than it is reported as noise, not as a result.
- `lagDays`: days before a change can show in the number. Hypotheses on the marker are not scored earlier.
- `guards`: marker ids that must not get worse while this one is pursued.

## Beats

A beat has a `task`, a `check` (shell command, exit 0 = pass), `checkFiles`, `deps` and an optional `hypothesis` (`marker`, `direction`, `size`).

1. Red step: if the check files are absent, they are written first, and the check must fail on the base commit. A check that already passes is vacuous: the beat is parked with a `beat-vacuous` decision.
2. Green step: the agent implements the task. The check files are frozen; a green step that touches them fails.
3. After the check passes, the checks of earlier completed beats run again as regression checks, and the check files of all done beats are frozen, not only the current beat's. Verification runs on the committed merge result, then the beat merges into the integration branch.

Beats proposed by the factory carry `proposed: true` and do not run until the owner approves them.

## Decisions

When the factory needs the owner (a stuck beat, a vacuous check, a policy change) it files a decision with a class, a question, options and a recommendation, and parks the affected beats. Answer through any channel that allows it:

```
/decide d3 retry optional note
/reverse d3 optional note
/pause   /resume   /run   /status   /decisions
```

A Telegram `@botname` suffix on the command word is accepted. Reversing an answered decision lowers its class one autonomy level.

## Channels

Configured in `config.yaml`. Each has an `id`, a `type`, `receives` (any of `report`, `decision`, `alert`) and `mayAnswer`. The ids `cli` and `mcp` are reserved for the built-in local channels.

- `file`: writes one Markdown file per message into `path` (relative to the state directory). When listening it polls `<path>/inbox/` every 2 seconds for `*.txt` files and parses the first line as a command; the file becomes `.done` or `.rejected`. Only regular files owned by the daemon's user and not writable by group or others are accepted; symlinks, FIFOs and other files are renamed `.rejected` without being read. The directories are created with mode 0700. This lets a T3 Code thread or any local agent talk to the factory without a network.
- `command`: runs `argv` per message and writes the message as JSON on stdin; a non-zero exit is a delivery failure.
- `telegram`: `secretEnv` names the environment variable holding the bot token, `chatId` is the only chat accepted for sending and receiving; updates from other chats are dropped. `allowedUserIds` lists the Telegram user ids whose commands and button presses are accepted; it is required when `chatId` is a group. Forwarded messages are ignored. A `/command@botname` suffix is accepted only when it matches the bot's own username (read with `getMe` at start). Decision buttons carry the decision's creation time, so a button from an old message cannot answer a later decision that reuses the id. The update offset is persisted in a file outside the state directory (`offsetFile` in `src/queue.ts`), so a restart does not replay commands. Decisions carry inline buttons. The token never appears in logs or errors.
- `slack-webhook`: send-only; `secretEnv` names the variable holding the webhook URL. `&`, `<` and `>` are escaped so message text cannot form links or mentions.
- MCP: `draht-factory mcp` serves stdio tools `factory_status`, `factory_decisions`, `factory_answer`, `factory_reverse`, `factory_pause`, `factory_resume`, `factory_run_now`, `factory_latest_report`. Commands run as channel `mcp`. There is deliberately no tool to set markers: markers stay owner-edited files, because a marker defines what counts as progress and an agent that could change it could redefine success. The MCP server can answer decisions, so it must not be registered in the global draht configuration that factory sessions load, or a session could answer its own decisions. `draht-factory mcp` refuses to start when `DRAHT_FACTORY_SESSION=1` is set in its environment, which the executor sets for sessions.

File channels with `mayAnswer: true` can be written by a session that runs without isolation (see Security model). Only channels with `mayAnswer: true` (and the local `cli` and `mcp`) may answer, reverse, pause, resume or request a run. Status and decision listings work from any configured channel.

## Compounding

The factory keeps a library of entries on a ladder: lesson, skill, script, check.

- Evidence rule: an entry needs evidence, one of a check that flipped from failing to passing, a failure signature that repeated across beats, or an owner correction. Entries without evidence are rejected.
- Promotion from lesson to skill needs three things: replay adoption (replaying past beats with the entry is not worse than without, at comparable cost), confirmation on held-out beats, and an owner decision (class `library-promotion`). Unproven entries stay lessons.
- Retirement: entries that stop helping, go stale, or do not fit the always-loaded byte budget are retired.
- Held-out beats: when a beat first starts, its position in the planned order decides: every `heldOutEvery`-th beat is held out. Held-out beats are excluded from reflection and used only for confirmation and for the whole-library test.
- The report shows the latest whole-library replay (held-out beats with the library against an empty library) and says so when the library is not improving held-out results after at least three measurements.

The daemon runs the library maintenance pass on `improveSchedule` (weekly by default), never concurrently with a cycle, and `draht-factory improve` runs it on demand. Both take the cycle lock.

## Autonomy

Each decision class has a level: `ask`, `propose` (apply the factory's choice after `defaultAt` if unanswered), `act`, `silent`. A policy proposal is itself a decision, so the owner approves every promotion. These classes can never rise above `ask`: beat-approval, guard-breach, tamper, spend, merge-protected, deploy, publish, markers, checks, limits, permissions, policy, pricing, legal, outbound. The report lists decisions the factory applied under policy at a level above `silent`.

## Resumable sessions

By default a beat's agent session is a `draht` process, and a session cut off by a crash of the factory is lost: the next cycle removes its worktree and starts the attempt again. With the durable harness the session lives in a store file, and the next cycle continues it.

```yaml
# config.yaml
executor:
  harness: durable
  command: ["draht-durable"]   # from @draht/durable-host; or ["node", "/abs/packages/durable-host/src/main.ts"]
```

- While an attempt runs, the beat's state file records its worktree, the integration head it started from, the attempt number and the step (`red` or `green`). The session stores sit next to the worktree, in `<worktree>.session/`, so no commit in the worktree sees them. The session's agent directory (the copies of `auth.json`, `models.json` and `settings.json`) is kept there too, not in a per-run directory, so a session that outlived the factory still finds its credentials.
- After a crash, the next cycle keeps that worktree and continues the attempt at the recorded step. A cut-off red step runs again; a cut-off green step skips the red step and the base check, which were done. The session is asked for the same task under the same request id, so it continues where it stopped or returns the answer it had already given. The attempt row in the ledger carries `resumed: true`, and a `resume-attempt` row says which step was continued.
- The attempt starts over, in a new worktree, when the integration branch moved since it began, when the attempt number differs, or when the executor is not the durable one. Work from before the crash is then discarded.
- A resume record is used only for a worktree that is a direct child of the worktrees directory.
- If only the factory died, the session process keeps running. The next cycle waits for it and takes its answer. On a timeout or a pause the factory runs `draht-durable stop` for the store, which ends that process too.
- An attempt that ends while the factory is alive (success, failure, pause, spend cap) leaves nothing to resume: the worktree and its stores are removed, as before.
- Sessions outside a beat attempt (planning, reflection, replay) use a throwaway store.
- A shell command the session had started before a hard kill is not ended by the resume: it keeps running until it exits.
- With `executor.isolationPrefix` the store directory is created group-writable (0770) for the session user. Like the rest of isolation, this has not been run against a real second OS user.

## Limits and safety

- Merges go to the integration branch only; `protectedBranches` are never written.
- `spendCapUsdPerDay` and `maxSessionsPerDay` bound each UTC day. Reaching a cap stops new sessions and sends an alert; no decision is filed. A session that reports no cost (or an incomplete stream) is charged at `executor.assumedSessionCostUsd` (default 1.0) or the most expensive known session of the day, whichever is higher.
- Secrets named in any channel's `secretEnv` and the names in `executor.envDeny` are removed from the environment of agent sessions, checks and marker measures.
- Three consecutive cycles that find the cycle lock held raise an alert.
- `maxBeatsPerCycle` and `maxAttemptsPerBeat` bound a cycle and a beat.
- Without `executor.isolationPrefix` the factory runs agent sessions and owner-supplied shell commands with the permissions of its OS user; see the Security model. Run it under a dedicated OS user or in a VM, with no credentials beyond what the markers and the repository need.

## Not built

- Script and check rungs of the library: entries on those rungs are never promoted automatically and no mechanism creates them.
- Research intake, media output and any Harness2 step.
- Experiments or feature flags for attribution. Hypothesis results are reported as "moved after the change, cause not established"; the report does not claim a change caused a movement. Business markers are further limited by lag and noise.
- A built-in sandbox for agent sessions: isolation is delegated to `executor.isolationPrefix` and the operating system.
