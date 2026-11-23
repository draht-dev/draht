// Opens a Durable Harness set up as a draht agent: the permission gate, Durable's coding tools on this machine's file
// system, and draht's prompt, over the storage and models the caller brings.
import type { Models } from "@draht/ai/models";
import type { Context } from "@draht/chord/context";
import {
	createRegistry,
	type Extension,
	Harness,
	type HarnessSettings,
	type Registry,
	type Report,
	type Storage,
} from "@draht/durable";
import { NodeExecutionEnv } from "@draht/durable/env/node";
import { createCodingTools } from "@draht/durable/tools";
import { createPermissionExtension, type PermissionExtensionOptions } from "./permission.ts";
import { createPromptExtension } from "./prompt.ts";

export interface DurableHostOptions {
	/** Where the session lives; one process writes a storage at a time. */
	readonly storage: Storage;
	/** Model access, for example draht's `ModelRuntime`. */
	readonly models: Models | (() => Models);
	/** The directory conversations work in unless they are configured with their own. */
	readonly cwd: string;
	/** Mode, rules and what happens to a call that needs a person. */
	readonly permission: Omit<PermissionExtensionOptions, "cwd">;
	/** The project root that bounds the search for context files; see `PromptExtensionOptions.contextRoot`. */
	readonly contextRoot?: string;
	/** draht's agent directory; default `getAgentDir()`. */
	readonly agentDir?: string;
	/** More instructions for the system prompt; see `PromptExtensionOptions.instructions`. */
	readonly instructions?: string;
	/** Skill files or directories to offer; see `PromptExtensionOptions.skills`. */
	readonly skills?: readonly string[];
	/** More extensions, installed after the built-in ones. */
	readonly extensions?: readonly Extension[];
	readonly settings?: HarnessSettings | (() => HarnessSettings | undefined);
	/** Failures that fail no call: a faulted task, a throwing hook, the error that fails the session. */
	readonly onReport?: (report: Report) => void;
}

/** An open host: its Harness, and the registry to install or replace extensions in while it runs. */
export interface DurableHost {
	readonly harness: Harness;
	readonly registry: Registry;
	/** Closes the Harness and its storage; unfinished work stays pending for the next open. */
	close(context: Context): Promise<void>;
}

/**
 * Opens the storage as a draht agent session. Work a previous process left unfinished stays pending until
 * `harness.resume()`, a submission, or a wait starts the scheduler.
 */
export async function openDurableHost(options: DurableHostOptions, context: Context): Promise<DurableHost> {
	const registry = createRegistry();
	// The gate first: its hook runs before any other extension's, so nothing sees a call the gate would block.
	registry.install(createPermissionExtension({ ...options.permission, cwd: options.cwd }));
	registry.install(createCodingTools());
	registry.install(
		createPromptExtension({
			cwd: options.cwd,
			agentDir: options.agentDir,
			contextRoot: options.contextRoot,
			instructions: options.instructions,
			skills: options.skills,
		}),
	);
	for (const extension of options.extensions ?? []) registry.install(extension);
	const harness = await Harness.open(
		options.storage,
		{
			models: options.models,
			registry,
			settings: options.settings,
			env: ({ cwd }) => new NodeExecutionEnv({ cwd: cwd ?? options.cwd }),
			onReport: options.onReport,
		},
		context,
	);
	return { harness, registry, close: (closeContext) => harness.close(closeContext) };
}
