# @draht/durable-host

A draht agent on [Durable](../durable): the session lives in a store, not in a process. A process that dies in the middle of a run loses nothing that was committed; the next process to open the store continues the run.

Private package. It is what the factory's durable harness runs (`executor.harness: durable` in [@draht/factory](../factory)), and the base for a gateway session host.

## What the host sets up

- **Models and credentials:** draht's, through `ModelRuntime` from `@draht/coding-agent`.
- **Tools:** Durable's coding tools (`read`, `write`, `edit`, `bash`) on this machine's file system.
- **Permission gate:** draht's rules and modes, as a hook in front of every tool call. A call that needs a person is blocked (unattended runs) or parked until `answerPermission()` delivers an answer; a parked call holds no process and survives a restart.
- **Prompt:** an identity line, the project's context files (`AGENTS.md`), the working directory, and optionally more instructions and a list of skills.

## Command line

```sh
draht-durable run --store session.sqlite "Fix the failing test"   # answer one input
draht-durable run --store session.sqlite                          # finish what an earlier run left
draht-durable run --store s.sqlite --request-id beat-1 --json -   # input from stdin, one JSON result line
draht-durable stop --store session.sqlite                         # end the process holding the store
```

`run --help` lists the options. The ones a supervisor needs:

- `--request-id <id>` names the input. A rerun with the same id continues that input or returns the answer already given; the input is never placed twice.
- `--json` prints one line: `{"type":"result","status":"answered"|"unanswered"|"idle","text":…,"resumed":…,"usage":{…},"toolCalls":…}` or `{"type":"error","error":…}`.
- `--lock-wait-ms <n>` waits for another process that holds the store. One process writes a store at a time; the lock is a file next to the store (`<store>.lock`) naming the holder.

Exit codes: 0 answered or nothing left to do, 1 unanswered or failed, 2 usage, 3 the store is in use, 130 interrupted (SIGINT or SIGTERM close the session with its work kept).

## Library

```ts
import { openDurableHost, runSession } from "@draht/durable-host";
```

`runSession(options)` is the command line's `run` as a function. `openDurableHost(options, context)` returns the Durable `Harness` with the gate, tools and prompt installed, for a host that keeps sessions open.

## Limits

- A tool call that asks for approval is blocked in `runSession()`: nobody is there to answer. Parking needs a host that stays reachable (`openDurableHost` with `ask: { kind: "park", … }`).
- After a hard kill, a shell command the agent had started keeps running until it exits. The next run tells the model the call was interrupted.
- The lock names its holder by process id. If the holder died and the system gave its id to another process, the store looks held until that process ends.
- The host imports the whole coding agent to reach the permission gate and the model runtime.
