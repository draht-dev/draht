#!/usr/bin/env node
/**
 * Dialect substitution data for scripts/generate-skills-artifacts.mjs.
 *
 * The canonical skill tree at repo-root skills/ is provider-neutral: it never
 * names a host ("Claude"/"Codex") or a host-specific dispatch mechanism
 * ("Task tool"/"spawn_agent") and never hardcodes a plugin-root env var. This
 * file records, line-for-line, how each neutral canonical line renders for
 * each host. Every entry is derived from the historical hand-maintained diff
 * between packages/draht-claude and packages/draht-codex (see git history /
 * scripts/check-plugin-mirrors.mjs for the tolerance regexes that used to
 * gate that drift by hand).
 *
 * Matching is exact whole-line string equality — deliberately dumb so the
 * mapping stays auditable. A line that isn't listed renders unchanged
 * (modulo the PLUGIN_ROOT_TOKEN substitution, which is generic).
 */

// Canonical placeholder for the plugin install root. Canonical bodies must
// never contain a literal ${CLAUDE_PLUGIN_ROOT} / ${PLUGIN_ROOT...} token —
// portability.test.ts enforces this — so <PLUGIN_ROOT> stands in for it and
// is resolved per host at render time.
export const PLUGIN_ROOT_TOKEN = "<PLUGIN_ROOT>";

export const PLUGIN_ROOT_RENDER = {
	claude: "${CLAUDE_PLUGIN_ROOT}",
	codex: "${PLUGIN_ROOT:-${CLAUDE_PLUGIN_ROOT:-$HOME/.draht/codex-marketplace/plugins/draht}}",
};

// ── 20 discipline skills — line-scoped dialect spans ────────────────────────
// 6 of the 20 discipline skills have any host-specific span; the other 14
// (blast-radius, brainstorming, ddd-workflow, draht, epistemics, explainers,
// judge, loop-workflow, pr, tdd-workflow, test-audit, typescript-discipline,
// unslop, writing-for-agents)
// render identically for every host and have no entry here. saga-spawner
// carries an asymmetric pair: the canonical "strongest tier" line renders
// with a Claude model example on the claude side but a generic "strongest
// available Codex reasoning tier" on the codex side. model-tiering's
// canonical tier names are Claude model names (the skill's own defaults);
// codex-only entries rename them to GPT-6 so Codex users see a model that
// actually exists in that host — claude is left unset so the canonical line
// (already Claude wording) renders unchanged.
export const DISCIPLINE_DIALECT = {
	"gsd-workflow": [
		{
			canonical: "The plugin distributions ship workflow hooks under the plugin root's `scripts/` directory:",
			claude: "The plugin ships workflow hooks under `${CLAUDE_PLUGIN_ROOT}/scripts/`:",
			codex: "The plugin ships workflow hooks under `${PLUGIN_ROOT:-${CLAUDE_PLUGIN_ROOT}}/scripts/`:",
		},
	],
	"saga-spawner": [
		{
			canonical:
				"The **saga** is a repository's whole long-running arc of advancement — episodic, spanning many sessions, no author present. A **beat** is the smallest independently shippable quantum of that saga. The **saga graph** is a DAG of beats in `.planning/saga-graph.yaml`. The **spawner** is one reconciliation iteration over that graph, designed to run as a cloud routine: fresh session, fresh clone, no memory of the last run. It advances the saga one beat at a time.",
			claude:
				"The **saga** is a repository's whole long-running arc of advancement — episodic, spanning many sessions, no author present. A **beat** is the smallest independently shippable quantum of that saga. The **saga graph** is a DAG of beats in `.planning/saga-graph.yaml`. The **spawner** is one reconciliation iteration over that graph, designed to run as a Claude Code cloud routine: fresh session, fresh clone, no memory of the last run. It advances the saga one beat at a time.",
			codex: "The **saga** is a repository's whole long-running arc of advancement — episodic, spanning many sessions, no author present. A **beat** is the smallest independently shippable quantum of that saga. The **saga graph** is a DAG of beats in `.planning/saga-graph.yaml`. The **spawner** is one reconciliation iteration over that graph, designed to run as a Codex cloud routine: fresh session, fresh clone, no memory of the last run. It advances the saga one beat at a time.",
		},
		{
			canonical:
				"4. **Spawn** — per selected beat: acquire the lease, then drive the inner cycle on the branch with your host's subagent mechanism, `/orchestrate` discipline throughout:",
			claude:
				"4. **Spawn** — per selected beat: acquire the lease, then drive the inner cycle on the branch with the Task tool, `/orchestrate` discipline throughout:",
			codex: "4. **Spawn** — per selected beat: acquire the lease, then drive the inner cycle on the branch through Codex subagents with `spawn_agent`, `/orchestrate` discipline throughout:",
		},
	],
};

// ── 26 command templates — line-scoped dialect spans ────────────────────────
// Lines that differ only by the plugin-root token (e.g. every tool-note line
// in discuss-phase, init-project, next-milestone, pause-work, progress,
// resume-work) are not listed — PLUGIN_ROOT_TOKEN handles those generically.
export const COMMAND_DIALECT = {
	"atomic-commit": [
		{
			canonical:
				"You may delegate this work to the `git-committer` subagent if the change set is large or spans multiple areas — dispatch it the way your host runs subagents. The git-committer will review diffs, group changes, and create commits with conventional commit messages.",
			claude:
				'You may delegate this work to the `git-committer` subagent via the **Task tool** with `subagent_type: "git-committer"` if the change set is large or spans multiple areas. The git-committer will review diffs, group changes, and create commits with conventional commit messages.',
			codex: "You may delegate this work to the `git-committer` subagent via Codex subagents with ``git-committer` agent prompt` if the change set is large or spans multiple areas. The git-committer will review diffs, group changes, and create commits with conventional commit messages.",
		},
	],
	"execute-phase": [
		{
			canonical:
				'> **Tool note**: Invoke `draht-tools <subcommand>` as `node "<PLUGIN_ROOT>/bin/draht-tools.cjs" <subcommand>`. For subagent delegation, dispatch one subagent per role (`implementer`, `spec-reviewer`, `reviewer`). When your host supports concurrent subagent calls, dispatch multiple parallel roles in a single assistant turn.',
			claude:
				'> **Tool note**: Invoke `draht-tools <subcommand>` as `node "${CLAUDE_PLUGIN_ROOT}/bin/draht-tools.cjs" <subcommand>`. For subagent delegation, use the **Task tool** with `subagent_type: "implementer" | "spec-reviewer" | "reviewer"`. Dispatch multiple parallel tasks in a single assistant turn by making multiple Task tool calls at once.',
			codex: '> **Tool note**: Invoke `draht-tools <subcommand>` as `node "${PLUGIN_ROOT:-${CLAUDE_PLUGIN_ROOT:-$HOME/.draht/codex-marketplace/plugins/draht}}/bin/draht-tools.cjs" <subcommand>`. For subagent delegation, spawn Codex subagents using the `implementer`, `spec-reviewer`, or `reviewer` agent prompts. Dispatch multiple parallel tasks in a single assistant turn by making multiple Codex subagent calls at once.',
		},
		{
			canonical:
				"   Dispatch the `implementer` subagent with the prompt from the template below. Read the final `STATUS:` line in the response.",
			claude:
				'   Dispatch a Task with `subagent_type: "implementer"` and the prompt from the template below. Read the final `STATUS:` line in the response.',
			codex: "   Dispatch a Codex subagent using the `implementer` agent prompt and the prompt from the template below. Read the final `STATUS:` line in the response.",
		},
		{
			canonical: "   Once the implementer is DONE, dispatch the `spec-reviewer` subagent with a prompt of the form:",
			claude: '   Once the implementer is DONE, dispatch a Task with `subagent_type: "spec-reviewer"` and a prompt of the form:',
			codex: "   Once the implementer is DONE, dispatch a Codex subagent using the `spec-reviewer` agent prompt and a prompt of the form:",
		},
		{
			canonical: "   Once spec compliance is ✅, dispatch the `reviewer` subagent with a prompt of the form:",
			claude: '   Once spec compliance is ✅, dispatch a Task with `subagent_type: "reviewer"` and a prompt of the form:',
			codex: "   Once spec compliance is ✅, dispatch a Codex subagent using the `reviewer` agent prompt and a prompt of the form:",
		},
		{
			canonical:
				"[Optional — orchestrator MAY paste a `draht-tools graph-context <task files>` slice here for orientation (pkg/layer/importers/imports/sinks). Subagents typically cannot run draht-tools themselves.]",
			claude:
				"[Optional — orchestrator MAY paste a `draht-tools graph-context <task files>` slice here for orientation (pkg/layer/importers/imports/sinks). Subagents cannot run draht-tools.]",
			codex: "[Optional — orchestrator MAY paste a `draht-tools graph-context <task files>` slice here for orientation (pkg/layer/importers/imports/sinks). Codex subagents cannot run draht-tools.]",
		},
	],
	"map-codebase": [
		{
			canonical:
				'> **Tool note**: Invoke `draht-tools <subcommand>` as `node "<PLUGIN_ROOT>/bin/draht-tools.cjs" <subcommand>`. For subagents, dispatch the matching Draht agent role (for example `architect` and `verifier`).',
			claude:
				'> **Tool note**: Invoke `draht-tools <subcommand>` as `node "${CLAUDE_PLUGIN_ROOT}/bin/draht-tools.cjs" <subcommand>`. For subagents, use the **Task tool** with `subagent_type` matching the agent name (e.g. `architect`, `verifier`).',
			codex: '> **Tool note**: Invoke `draht-tools <subcommand>` as `node "${PLUGIN_ROOT:-${CLAUDE_PLUGIN_ROOT:-$HOME/.draht/codex-marketplace/plugins/draht}}/bin/draht-tools.cjs" <subcommand>`. For subagents, spawn Codex subagents using the matching Draht agent prompts (for example `architect` and `verifier`).',
		},
		{
			canonical: "3. **Run parallel deep analysis via subagents**:",
			claude: "3. **Run parallel deep analysis via the Task tool**:",
			codex: "3. **Run parallel deep analysis via Codex subagents**:",
		},
		{
			canonical: "   Dispatch these two subagents in parallel (single assistant turn, two subagent calls):",
			claude: "   Dispatch these two subagents in parallel (single assistant turn, two Task tool calls):",
			codex: "   Dispatch these two subagents in parallel (single assistant turn, two Codex subagent calls):",
		},
		{
			canonical: "   - **Subagent** — dispatch the `architect` role with prompt:",
			claude: '   - **Task tool** with `subagent_type: "architect"` and prompt:',
			codex: "   - **Codex subagent** with ``architect` agent prompt` and prompt:",
		},
		{
			canonical: "   - **Subagent** — dispatch the `verifier` role with prompt:",
			claude: '   - **Task tool** with `subagent_type: "verifier"` and prompt:',
			codex: "   - **Codex subagent** with ``verifier` agent prompt` and prompt:",
		},
	],
	"new-project": [
		{
			canonical:
				'> **Tool note**: When this command says `draht-tools <subcommand>`, invoke it as `node "<PLUGIN_ROOT>/bin/draht-tools.cjs" <subcommand>` via your host\'s shell-execution tool. `<PLUGIN_ROOT>` resolves to the plugin\'s install directory; the exact environment variable is host-specific.',
			claude:
				'> **Tool note**: When this command says `draht-tools <subcommand>`, invoke it as `node "${CLAUDE_PLUGIN_ROOT}/bin/draht-tools.cjs" <subcommand>` via the Bash tool. `CLAUDE_PLUGIN_ROOT` is set by Claude Code to the plugin\'s install directory.',
			codex: '> **Tool note**: When this command says `draht-tools <subcommand>`, invoke it as `node "${PLUGIN_ROOT:-${CLAUDE_PLUGIN_ROOT:-$HOME/.draht/codex-marketplace/plugins/draht}}/bin/draht-tools.cjs" <subcommand>` via the Bash tool. `PLUGIN_ROOT` is used when Codex exposes it; `CLAUDE_PLUGIN_ROOT` is a compatibility fallback.',
		},
	],
	orchestrate: [
		{
			canonical:
				"> **Tool note**: Dispatch subagents using the matching Draht agent role: `architect`, `implementer`, `spec-reviewer`, `reviewer`, `debugger`, `verifier`, `git-committer`, `security-auditor`, `advisor`. Dispatch multiple tasks in the same assistant turn for parallel execution.",
			claude:
				"> **Tool note**: Use the **Task tool** with `subagent_type` set to one of: `architect`, `implementer`, `spec-reviewer`, `reviewer`, `debugger`, `verifier`, `git-committer`, `security-auditor`, `advisor`. Dispatch multiple tasks in the same assistant turn for parallel execution.",
			codex: "> **Tool note**: Spawn Codex subagents using the matching Draht `architect` agent prompt, `implementer`, `spec-reviewer`, `reviewer`, `debugger`, `verifier`, `git-committer`, `security-auditor`, `advisor`. Dispatch multiple tasks in the same assistant turn for parallel execution.",
		},
		{
			canonical:
				"3. **Determine order** — What can run in parallel vs what must be sequential? For **code-touching** sub-tasks (skip for doc-only work), run `draht-tools graph-impact <files>` on each sub-task's targets: disjoint impact sets parallelize, overlapping ones sequence. The orchestrator runs it and pastes the summary into each subagent's prompt. Among independent sub-tasks, dispatch the riskiest first (highest uncertainty × blast radius): its failure invalidates the rest of the graph most cheaply, before effort is sunk into work it would obsolete.",
			claude:
				"3. **Determine order** — What can run in parallel vs what must be sequential? Among independent sub-tasks, dispatch the riskiest first (highest uncertainty × blast radius): its failure invalidates the rest of the graph most cheaply, before effort is sunk into work it would obsolete. For **code-touching** sub-tasks (skip for doc-only work), run `draht-tools graph-impact <files>` on each sub-task's targets: disjoint impact sets parallelize, overlapping ones sequence. The orchestrator runs it and pastes the summary into each Task subagent's prompt.",
			codex: "3. **Determine order** — What can run in parallel vs what must be sequential? For **code-touching** sub-tasks (skip for doc-only work), run `draht-tools graph-impact <files>` on each sub-task's targets: disjoint impact sets parallelize, overlapping ones sequence. The orchestrator runs it and pastes the summary into each Codex subagent's prompt. Among independent sub-tasks, dispatch the riskiest first (highest uncertainty × blast radius): its failure invalidates the rest of the graph most cheaply, before effort is sunk into work it would obsolete.",
		},
		{
			canonical:
				"Dispatch several subagent calls in a single assistant turn when the sub-tasks don't depend on each other. Example: review + security audit of the same change set.",
			claude:
				"Dispatch several Task tool calls in a single assistant turn when the sub-tasks don't depend on each other. Example: review + security audit of the same change set.",
			codex: "Dispatch several Codex subagent calls in a single assistant turn when the sub-tasks don't depend on each other. Example: review + security audit of the same change set.",
		},
		{
			canonical:
				"Dispatch subagent calls sequentially when later work depends on earlier output. Example: architect produces plan → implementer executes plan → verifier runs tests → reviewer audits the diff.",
			claude:
				"Dispatch Task tool calls sequentially when later work depends on earlier output. Example: architect produces plan → implementer executes plan → verifier runs tests → reviewer audits the diff.",
			codex: "Dispatch Codex subagent calls sequentially when later work depends on earlier output. Example: architect produces plan → implementer executes plan → verifier runs tests → reviewer audits the diff.",
		},
		{
			canonical: "4. Dispatch subagent calls accordingly",
			claude: "4. Dispatch Task tool calls accordingly",
			codex: "4. Dispatch Codex subagent calls accordingly",
		},
	],
	"plan-phase": [
		{
			canonical: "5. **Delegate plan creation to subagents:**",
			claude: "5. **Delegate plan creation to subagents via the Task tool:**",
			codex: "5. **Delegate plan creation to subagents via Codex subagents:**",
		},
		{
			canonical:
				"   - For **independent plans**: dispatch multiple subagent calls in parallel (single assistant turn), each using the `architect` role, one per plan.",
			claude:
				'   - For **independent plans**: dispatch multiple `Task` tool calls in parallel (single assistant turn), each with `subagent_type: "architect"`, one per plan.',
			codex: "   - For **independent plans**: dispatch multiple `spawn_agent` calls in parallel (single assistant turn), each using the `architect` agent prompt, one per plan.",
		},
		{
			canonical:
				"   - For **dependent plans**: dispatch sequentially — one subagent call per plan, feeding predecessor outputs as context into the next.",
			claude:
				"   - For **dependent plans**: dispatch sequentially — one `Task` call per plan, feeding predecessor outputs as context into the next.",
			codex: "   - For **dependent plans**: dispatch sequentially — one `spawn_agent` call per plan, feeding predecessor outputs as context into the next.",
		},
	],
	review: [
		{
			canonical:
				"> **Tool note**: For subagents, dispatch multiple in parallel when your host allows it (single assistant turn = multiple subagent calls).",
			claude:
				"> **Tool note**: For subagents, use the **Task tool** and dispatch multiple in parallel (single assistant turn = multiple Task tool calls).",
			codex: "> **Tool note**: For subagents, spawn Codex subagents and dispatch multiple in parallel (single assistant turn = multiple Codex subagent calls).",
		},
		{
			canonical:
				"   - Subagents cannot run draht-tools: paste the affected-contexts / boundary-violation summary into the reviewer and security-auditor prompts below.",
			claude:
				"   - Subagents cannot run draht-tools: paste the affected-contexts / boundary-violation summary into the reviewer and security-auditor prompts below.",
			codex: "   - Codex subagents cannot run draht-tools: paste the affected-contexts / boundary-violation summary into the reviewer and security-auditor prompts below.",
		},
		{
			canonical: "4. **Delegate to subagents in parallel** (dispatch all in the same assistant turn):",
			claude: "4. **Delegate to subagents in parallel via the Task tool** (dispatch all in the same assistant turn):",
			codex: "4. **Delegate to subagents in parallel via Codex subagents** (dispatch all in the same assistant turn):",
		},
		{
			canonical: "   - **Subagent** — dispatch the `reviewer` role with prompt:",
			claude: '   - **Task tool** with `subagent_type: "reviewer"` and prompt:',
			codex: "   - **Codex subagent** with ``reviewer` agent prompt` and prompt:",
		},
		{
			canonical: "   - **Subagent** — dispatch the `security-auditor` role with prompt:",
			claude: '   - **Task tool** with `subagent_type: "security-auditor"` and prompt:',
			codex: "   - **Codex subagent** with ``security-auditor` agent prompt` and prompt:",
		},
		{
			canonical: "   - **(If step 3 found a spec)** dispatch the `spec-reviewer` role with prompt:",
			claude: '   - **(If step 3 found a spec)** Task tool with `subagent_type: "spec-reviewer"` and prompt:',
			codex: "   - **(If step 3 found a spec)** Codex subagent using the `spec-reviewer` agent prompt and prompt:",
		},
	],
	triage: [
		{
			canonical:
				"> **Tool note**: For the bounded cause trace, dispatch the `debugger` agent the way your host runs subagents — findings-only diagnosis (no fixes, no writes); classification and every tracker write stay with the orchestrator.",
			claude:
				'> **Tool note**: For the bounded cause trace, use the **Task tool** with `subagent_type: "debugger"` — findings-only diagnosis (no fixes, no writes); classification and every tracker write stay with the orchestrator.',
			codex: "> **Tool note**: For the bounded cause trace, spawn a Codex subagent using the `debugger` agent prompt — findings-only diagnosis (no fixes, no writes); classification and every tracker write stay with the orchestrator.",
		},
	],
};

// ── 26 command-wrapper skills (codex-only) — one shared span ────────────────
// Claude never renders these files at all (no wrapper skills on the claude
// side), so there is no "claude" field: only "codex" is ever read.
export const WRAPPER_DIALECT = [
	{
		canonical: "This skill exposes the Draht prompt command template to the host's skill-invocation surface.",
		codex: "This skill exposes the Draht prompt command template to Codex's `$draht` and `/skills` surfaces.",
	},
];
