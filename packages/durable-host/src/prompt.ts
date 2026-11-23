// The system prompt of a hosted agent: who it is, the project's context files, and where it works.
import { formatSkillsForPrompt, getAgentDir, loadProjectContextFiles, loadSkills } from "@draht/coding-agent";
import { defineExtension, type Extension, section } from "@draht/durable";

/** The name the prompt extension is installed under. */
export const PROMPT_EXTENSION = "draht-prompt";

const IDENTITY = [
	"You are draht, a coding agent. You work in the project directory named below with the tools you are given.",
	"Read before you change, keep changes small and complete, and report what you did and what you did not verify.",
].join("\n");

export interface PromptExtensionOptions {
	/** The directory of a conversation that has no `cwd` of its own. */
	readonly cwd: string;
	/** draht's agent directory, for the global context file; default `getAgentDir()`. */
	readonly agentDir?: string;
	/**
	 * The project root: the walk for context files (`AGENTS.md`) stops there, and none outside it is read. Without it
	 * the walk runs to the file system root, as in a local draht session.
	 */
	readonly contextRoot?: string;
	/** More instructions for every conversation, placed after the project's context. */
	readonly instructions?: string;
	/** Skill files or directories to offer by name and description; the agent reads a skill's file when it applies. */
	readonly skills?: readonly string[];
}

/** The extension that renders the hosted agent's prompt: identity, context files, working directory. */
export function createPromptExtension(options: PromptExtensionOptions): Extension {
	// Read once per directory for the life of the host: a changed prompt costs every conversation its provider cache.
	const contextByCwd = new Map<string, string | undefined>();
	const contextFor = (cwd: string): string | undefined => {
		if (!contextByCwd.has(cwd)) {
			const files = loadProjectContextFiles({
				cwd,
				agentDir: options.agentDir ?? getAgentDir(),
				contextRoot: options.contextRoot,
			});
			contextByCwd.set(
				cwd,
				files.length === 0 ? undefined : files.map((file) => `## ${file.path}\n\n${file.content}`).join("\n\n"),
			);
		}
		return contextByCwd.get(cwd);
	};
	// Only the named skills: a host offers what its caller chose, not what happens to lie in the agent directory.
	const skills =
		options.skills === undefined || options.skills.length === 0
			? undefined
			: formatSkillsForPrompt(
					loadSkills({
						cwd: options.cwd,
						agentDir: options.agentDir ?? getAgentDir(),
						skillPaths: [...options.skills],
						includeDefaults: false,
					}).skills,
				).trim() || undefined;
	const instructions = options.instructions?.trim() || undefined;
	return defineExtension({
		name: PROMPT_EXTENSION,
		sections: [
			section("identity", () => IDENTITY, { tag: false }),
			section("project-context", (input) => contextFor(input.env?.cwd ?? options.cwd)),
			// Not "instructions": that key belongs to the instructions stored with the agent.
			section("host-instructions", () => instructions),
			section("skills", () => skills, { tag: false }),
			section("cwd", (input) => input.env?.cwd ?? options.cwd),
		],
	});
}
