<p align="center">
  <a href="https://draht.dev">
    <img src="https://draht.dev/draht-logo.png" alt="draht logo: link to draht.dev" width="128">
  </a>
</p>
<p align="center">
  <a href="https://www.npmjs.com/package/@draht/coding-agent"><img alt="npm version of @draht/coding-agent" src="https://img.shields.io/npm/v/@draht/coding-agent?style=flat-square" /></a>
  <a href="https://github.com/draht-dev/draht/actions/workflows/ci.yml"><img alt="CI build status" src="https://img.shields.io/github/actions/workflow/status/draht-dev/draht/ci.yml?style=flat-square&branch=main" /></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-blue?style=flat-square" /></a>
</p>
<p align="center">
  <a href="https://draht.dev">draht.dev</a> domain via <a href="https://draht.dev/domain">Spaceship</a>
</p>

# draht: TDD-first, DDD-native coding agent for the terminal

draht is an open source (MIT) AI coding agent for the terminal, published on npm as `@draht/coding-agent`. It ships test-driven and domain-driven workflows as skills, slash commands and subagent prompts. They are optional, not a requirement (see the [FAQ](#does-draht-require-tdd-ddd-or-gsd)). It is built on [pi](https://github.com/earendil-works/pi) by Mario Zechner and adds duet mode (two or more models in one session), Polyphase multi-agent workflows, and RLM for inputs larger than the context window.

<!-- Oskar: /rlm inside a session is not documented; only `draht rlm` is. Add it if it ships. -->

<!-- TODO(ops#66): Duet Mode GIF, 20 to 30 seconds, recorded from a real session after Board go. Do not add a fabricated or stock image. Suggested path: docs/images/duet-mode.gif. Alt text once the file exists: "draht duet mode in the terminal, two models in one session." -->

## Quickstart

Requires Node.js `^22.23.4`, `^24.22.1` or `^26.12.1` (from `engines` in [packages/coding-agent/package.json](packages/coding-agent/package.json)).

```bash
npm install -g @draht/coding-agent
draht
```

In the session, run `/login` to use an existing subscription (Claude Pro/Max, ChatGPT Plus/Pro (Codex), or GitHub Copilot).

Or set an API key before starting draht:

```bash
export ANTHROPIC_API_KEY=sk-ant-...
draht
```

To try it without installing, run `npx @draht/coding-agent`.

Then describe what you want. By default the model gets four tools: `read`, `write`, `edit` and `bash`.

To learn draht step by step, take the free course [Working with draht](https://uni.draht.dev/courses/draht/): nine modules, each with a lab in your own repository.

## What is draht

draht is a terminal coding agent plus the libraries it is built on. This repository is a monorepo. The coding agent lives in [packages/coding-agent](packages/coding-agent), which has the full user documentation.

The supported Draht product is a local agent stack for building and running AI agents, with selected public extensions and deployment tools. Private workspaces and examples in this monorepo are not hosted-service or release claims. See the [product and package support map](.planning/PRODUCT-MAP.md) for the authoritative scope and evidence gates.

## Features

- **Many providers and models:** log in with subscriptions (Anthropic Claude Pro/Max, OpenAI ChatGPT Plus/Pro (Codex), GitHub Copilot) or use API keys for Anthropic, OpenAI, Azure OpenAI, Google Gemini, Google Vertex, Amazon Bedrock, Mistral, Groq, Cerebras, xAI, OpenRouter, Vercel AI Gateway, ZAI, OpenCode Zen, OpenCode Go, Hugging Face, Kimi For Coding and MiniMax. See [providers](packages/coding-agent/docs/providers.md).
- **Duet mode:** use two or more models in one session, either alternating turns or with a lead model that delegates read-only investigations. See [duet mode](packages/coding-agent/docs/duet.md).
- **Polyphase:** live oversight of subagents and model-written multi-phase `workflow` scripts. See [Polyphase](packages/coding-agent/docs/polyphase.md).
- **Session tree:** sessions are stored as trees, so you can branch and continue from any earlier point. See [sessions](packages/coding-agent/docs/sessions.md).
- **MCP servers** over stdio or streamable HTTP (`draht mcp add`). See [MCP](packages/coding-agent/docs/mcp.md).
- **Compaction** of long sessions. See [compaction](packages/coding-agent/docs/compaction.md).
- **Extensible without forking:** TypeScript extensions, skills, prompt templates and themes, shareable as Draht Packages via npm or git. See [extensions](packages/coding-agent/docs/extensions.md), [skills](packages/coding-agent/docs/skills.md) and [packages](packages/coding-agent/docs/packages.md).
- **Four modes:** interactive, print or JSON, RPC for process integration, and an SDK for embedding. See [RPC](packages/coding-agent/docs/rpc.md) and [SDK](packages/coding-agent/docs/sdk.md).
- **RLM (Recursive Language Models):** `draht rlm --input <path|glob|url> --query "..."` answers a question about an input larger than the model's context window. The root model writes Python that inspects, chunks and searches the input inside a sandboxed REPL, optionally calling smaller sub-models, and returns a final answer. Runs are recorded under `.draht/rlm/` and can be replayed with `draht rlm replay <trajectory-id>`. Based on Zhang, Kraska, Khattab, *Recursive Language Models* (arXiv:2512.24601). See [packages/rlm](packages/rlm/README.md) and the [CLI docs](packages/coding-agent/docs/cli.md).
- **Codemode:** an optional `codemode` tool where the model writes a JavaScript script, run in a QuickJS sandbox, that calls draht's other tools; only the script's output reaches the model. Enable with `"defaultTools": ["+codemode"]`. See [codemode.md](packages/coding-agent/docs/codemode.md).
- **Specialist subagents:** bundled agent definitions in [packages/coding-agent/agents](packages/coding-agent/agents): advisor, architect, debugger, git-committer, implementer, investigator, reviewer, security-auditor, spec-reviewer, verifier.
- **Virtual models:** a selectable model, registered from an extension, that picks a physical model per request (for example by task or cost). See [virtual-models.md](packages/coding-agent/docs/virtual-models.md).
- **Attachable sessions.** See [attachable-sessions.md](packages/coding-agent/docs/attachable-sessions.md).
- **Drahtbank:** compares Draht prompt snapshots on small, repeatable tasks (ten cases in the first suite), grading baseline and candidate prompts independently. See [drahtbank.md](packages/coding-agent/docs/drahtbank.md).
- **Claude Code and Codex plugins:** the same workflows, commands and subagents for other agents via `npx draht-claude install` ([draht-claude](packages/draht-claude)) and `npx draht-codex install` ([draht-codex](packages/draht-codex)).
- **Workflow skills** in [skills/](skills), for example `tdd-workflow`, `ddd-workflow` and `debugging-workflow`. They ship with the Claude Code and Codex plugins and as an Agent Skills catalog, not inside the `@draht/coding-agent` npm package. See [Opinionated prompts for agentic engineering](#opinionated-prompts-for-agentic-engineering).

## Installation

```bash
npm install -g @draht/coding-agent
```

The package installs the `draht` command.

Without Node.js or Bun, install the standalone binary for Linux or macOS (x64 or arm64), or Windows x64 from Git Bash:

```bash
curl -fsSL https://draht.dev/install.sh | bash
```

The script ([install.sh](install.sh)) downloads a GitHub release, checks it against the release checksums and GitHub build provenance, unpacks it under `~/.draht/runtime` and links `draht` into `~/.local/bin`. It needs `curl`, `jq` and `tar`, plus a logged-in [GitHub CLI](https://cli.github.com) (`gh auth login`) for the provenance check; without `gh`, set `DRAHT_ALLOW_UNVERIFIED=1` to accept checksum-only verification. Pin a release with `DRAHT_VERSION=2026.12.3-2`.

Platform notes: [Windows](packages/coding-agent/docs/windows.md), [Termux (Android)](packages/coding-agent/docs/termux.md), [tmux](packages/coding-agent/docs/tmux.md), [terminal setup](packages/coding-agent/docs/terminal-setup.md).

## Usage

```bash
draht [options] [@files...] [messages...]
```

Examples from the [CLI reference](packages/coding-agent/README.md#cli-reference):

```bash
draht "List all .ts files in src/"   # interactive with an initial prompt
draht -p "Summarize this codebase"   # non-interactive
draht --thinking high "Solve this complex problem"
```

Inside a session, `/model` (or Ctrl+L) switches models and `/duet` starts duet mode. See the [coding agent README](packages/coding-agent/README.md) for commands, keyboard shortcuts and settings.

## Opinionated prompts for agentic engineering

draht ships prompt templates (slash commands), skills and subagent prompts that encode a specific way of working with coding agents. They are plain Markdown files, so you can read, copy or override them.

**Slash commands** ([packages/coding-agent/prompts/commands](packages/coding-agent/prompts/commands)), invoked as `/name` in a session:

- Project lifecycle (GSD, "Get Shit Done"): `/new-project`, `/init-project`, `/map-codebase`, `/discuss-phase`, `/plan-phase`, `/execute-phase`, `/verify-work`, `/next-milestone`, `/progress`, `/pause-work`, `/resume-work`
- Everyday work: `/handoff` (hand the current work to a fresh session or a colleague, no `.planning/` needed), `/quick`, `/fix` (4-phase debugging protocol with TDD discipline), `/review` (parallel reviewer and security-auditor), `/atomic-commit`, `/resolve-conflicts`, `/why` (cited investigation of why code is the way it is)
- Thinking and coordination: `/brainstorm`, `/grill`, `/orchestrate` (dispatch specialist subagents), `/orchestrate-loop` (fresh subagent iterations until a deterministic check passes), `/triage` (classify an external issue report), `/questionnaire` (send a decision you can't answer alone to someone else), `/create-verification-skill`

**Skills**, loaded by the model when a task matches, or forced with `/skill:name`. They come through two channels:

- [packages/coding-agent/skills](packages/coding-agent/skills) ships inside the `@draht/coding-agent` npm package: `atomic-reasoning`, `blast-radius`, `epistemics`, `explainers`, `typescript-discipline`, `unslop` and `writing-for-agents`, which the bundled commands and subagents refer to by name, plus two that carry their own assets: `hackathon` (a hackathon project from the challenge page to the demo, solo or as a team) and `hexagon-animation`.
- [skills/](skills) is the full catalog, including the workflow skills below. It ships with the `draht-claude` and `draht-codex` plugins. For the draht CLI, install it with `npx skills add draht-dev/draht -g` (into `~/.agents/skills/`; without `-g` it goes to the project's `.agents/skills/`, which draht loads once you trust the project), or copy the skill directories you want into `~/.draht/agent/skills/` or `.draht/skills/`. If `/skill:` does not list `tdd-workflow`, the catalog is not installed.

Catalog skills:

- `tdd-workflow`: write a behavior-focused test, confirm it fails for the right reason, make the smallest complete change, then refactor. Optional. Use TDD where a regression contract helps; do not manufacture tests for docs, config or mechanical changes.
- `ddd-workflow`: optional. Model concepts, invariants and context boundaries with the project's own language. Do not add aggregates, events, repositories or adapters without a concrete need.
- `gsd-workflow`: optional. The milestone, phase, plan, task hierarchy stored in `.planning/`. Only used when you explicitly choose it.
- Others include `debugging-workflow`, `verification-gate` and `atomic-commit`.

**Subagent prompts** ([packages/coding-agent/agents](packages/coding-agent/agents)): for example, the implementer prompt asks for the smallest complete change, reading code before editing, matching existing patterns, and never silencing failing checks.

TDD, DDD and GSD are all optional; draht does not require any of them for ordinary coding. Opinions these files encode, from the files themselves: tests and verification as evidence rather than ritual, small atomic changes and commits, explicit planning artifacts when you opt in, and parallel specialist review before work is called done. Drahtbank exists to measure changes to these prompts.

The slash commands and subagent prompts ship in the `@draht/coding-agent` npm package and in the draht-claude and draht-codex plugins. The catalog skills, including the workflow skills, ship with the plugins and through `npx skills add draht-dev/draht`, not in the npm package.

## Configuration, models and providers

- Config directory: `~/.draht/agent` (override with `DRAHT_CODING_AGENT_DIR`). Project config lives in `.draht/`.
- Custom providers and models: `~/.draht/agent/models.json` for providers that speak a supported API (OpenAI, Anthropic, Google). See [models](packages/coding-agent/docs/models.md) and [custom providers](packages/coding-agent/docs/custom-provider.md).
- Settings: [settings](packages/coding-agent/docs/settings.md). Environment variables: [environment variables](packages/coding-agent/docs/environment-variables.md).

## Packages

| Package | Description |
|---------|-------------|
| **[@draht/ai](packages/ai)** | Unified multi-provider LLM API (OpenAI, Anthropic, Google, etc.) |
| **[@draht/agent-core](packages/agent)** | Agent runtime with tool calling and state management |
| **[@draht/coding-agent](packages/coding-agent)** | Interactive coding agent CLI |
| **[@draht/knowledge](packages/knowledge)** | Persistent project knowledge extension |
| **[@draht/mom](packages/mom)** | Slack bot that delegates messages to the draht coding agent |
| **[@draht/tui](packages/tui)** | Terminal UI library with differential rendering |
| **[@draht/web-ui](packages/web-ui)** | Web components for AI chat interfaces |
| **[@draht/pods](packages/pods)** | CLI for managing vLLM deployments on GPU pods |
| **[@draht/router](packages/router)** | Role-based model routing with direct API calls, automatic fallback, and cost tracking |
| **[@draht/chord](packages/chord)** | Object runtime for apps across processes: contracts, documents, a store, links, plugins with hot reload, HTTP, workers, web and terminal clients |

The table lists supported public packages, not every workspace. In particular, `@draht/infra`, `@draht/invoice`, `@draht/compliance`, and `@draht/workflows` are examples; `@draht/ci`, `@draht/landing`, and `@draht/x-markdown` are internal tools. They are private and excluded from public package releases.

## Built on pi

draht is built on [pi](https://github.com/earendil-works/pi), the coding agent by Mario Zechner, and is periodically synced with it (see [.upstream-sync](.upstream-sync)). pi is MIT licensed; its copyright notice is kept in this repo's [LICENSE](LICENSE). The minimal core and the extension model come from pi.

The `@draht/router` and `@draht/chord` packages are also forks of pi code.

Differences documented in this repo:

- Renamed packages and CLI: `@draht/*` packages, the `draht` command, `~/.draht` config.
- Duet mode, Polyphase, RLM, codemode, built-in MCP support, documented in [duet.md](packages/coding-agent/docs/duet.md) and [polyphase.md](packages/coding-agent/docs/polyphase.md).
- Additional workflow skills, slash commands and subagent prompts (see [Opinionated prompts for agentic engineering](#opinionated-prompts-for-agentic-engineering)), plus Drahtbank and the Claude Code and Codex plugins.

<!-- Oskar: confirm which of these features are draht-only vs also in current pi. -->

## FAQ

### What is draht?
An open source AI coding agent for the terminal, installed from npm as `@draht/coding-agent`.

### How do I install draht?
Run `npx @draht/coding-agent`, or `npm install -g @draht/coding-agent` and then `draht`.

### Which models does draht support?
Models from the built-in providers listed under [Features](#features), plus custom providers through `~/.draht/agent/models.json`.

### Can I use my Claude or ChatGPT subscription instead of an API key?
Yes. Run `/login` and choose Anthropic Claude Pro/Max, OpenAI ChatGPT Plus/Pro (Codex) or GitHub Copilot.

### Is draht a fork of pi?
Yes. draht, including `@draht/router` and `@draht/chord`, is based on pi by Mario Zechner and keeps its MIT copyright notice.

### Does draht support MCP?
Yes. draht connects to MCP servers over stdio or streamable HTTP, for example `draht mcp add filesystem -- npx -y @modelcontextprotocol/server-filesystem .`. See [mcp.md](packages/coding-agent/docs/mcp.md).

### Can I use draht from my own program?
Yes, through the SDK or RPC mode. See [sdk.md](packages/coding-agent/docs/sdk.md) and [rpc.md](packages/coding-agent/docs/rpc.md).

### Why is the npm package not called `draht`?
The name `draht` was already taken on npm, so the package is `@draht/coding-agent`. The installed command is still `draht`.

### What is RLM in draht?
RLM (Recursive Language Models) is a `draht rlm` command for questions about inputs too large for a model's context window. The model writes Python that inspects the input in a sandboxed REPL instead of reading it all into the prompt. For inputs that fit in context, a normal read is faster and cheaper.

### Does draht require TDD, DDD or GSD?
No. All three are optional workflows. GSD is a planning workflow (`/new-project`, `/plan-phase`, `/execute-phase`, `/verify-work`) with files in `.planning/`. `tdd-workflow` and `ddd-workflow` are skills the model loads when a task calls for them, or you force them with `/skill:tdd-workflow` and `/skill:ddd-workflow`.

### Can I use draht's prompts in Claude Code or Codex?
Yes. `npx draht-claude install` and `npx draht-codex install` install the commands, subagents and workflows as plugins.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for contribution guidelines and [AGENTS.md](AGENTS.md) for project-specific rules (for both humans and agents).

Questions and discussion: [draht Discord](https://discord.gg/AU2QnN9Fsu).

## Development

```bash
bun install --frozen-lockfile --ignore-scripts --linker hoisted  # Reproducible canonical install
npm run build        # Build all packages
npm run check        # Lint, format, and type check
./test.sh            # Run tests (skips LLM-dependent tests without API keys)
./pi-test.sh         # Run draht from sources (can be run from any directory)
```

Use the exact Bun canary package and revision declared by `packageManager` and `drahtReleaseBunRevision` in the root `package.json`. Dependency lifecycle scripts stay disabled during installation; run required build, check, and test steps explicitly.

> **Note:** `npm run check` requires `npm run build` to be run first. The web-ui package uses `tsc` which needs compiled `.d.ts` files from dependencies.

## License

MIT. See [LICENSE](LICENSE). Copyright (c) 2026 Oskar Freye (Draht) and (c) 2025 Mario Zechner.
