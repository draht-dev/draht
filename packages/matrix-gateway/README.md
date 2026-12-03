# @draht/matrix-gateway

Lets allowed Matrix users run the Draht coding agent by mentioning it in allowed rooms. Each Matrix thread maps to its own coding-agent session, and the reply is posted back into that thread.

```sh
draht-matrix-gateway
```

When the gateway starts it records the current sync position. Mentions sent before that point are never executed.

## Configuration

| Variable | Required | Meaning |
| --- | --- | --- |
| `DRAHT_MATRIX_HOMESERVER` | yes | Homeserver base URL |
| `DRAHT_MATRIX_ACCESS_TOKEN` | yes | Bot account token. It is never passed to the coding agent. |
| `DRAHT_MATRIX_ALLOWED_ROOMS` | yes | Comma-separated room IDs |
| `DRAHT_MATRIX_ALLOWED_USERS` | yes | Comma-separated user IDs |
| `DRAHT_CODING_AGENT_WORKSPACE` | yes | Directory the agent works in |
| `DRAHT_CODING_AGENT_PROVIDER`, `DRAHT_CODING_AGENT_MODEL` | no | Model to start the agent with |
| `DRAHT_PERMISSION_MODE` | no | `supervised` (default), `ask`, `auto` or `yolo` |
| `DRAHT_MATRIX_MENTION` | no | Mention that triggers the bot (default `@draht`) |
| `DRAHT_MATRIX_SESSION_DIR` | no | Where sessions are stored (default `.draht-matrix/sessions`) |

The coding agent receives only `PATH`, `HOME`, `LANG`, `TERM`, the permission mode, and variables that start with `DRAHT_CODING_AGENT_`, `OPENAI_` or `ANTHROPIC_`.

## Permissions

Matrix has no approval UI yet, so the gateway denies every request that would need approval. When that happens, the reply says how many requests were denied.

- `supervised` (default): the agent can read and answer, but shell commands and file writes are denied.
- `ask`: file writes inside the workspace are allowed, and shell commands are denied.
- `auto`: shell commands are allowed unless they trip the coding agent's danger filter.
- `yolo`: nothing is denied except explicit `deny` rules in `permissions.yml`.

Choose anything broader than `supervised` only for rooms where every allowed user may change the workspace. Rules in `permissions.yml` still apply in every mode.
