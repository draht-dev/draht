// draht's permission gate as a Durable `beforeTool` hook: rules and mode decide a call, and one that needs a person is
// either blocked or parked until someone answers.
import { createHash } from "node:crypto";
import type { Context } from "@draht/chord/context";
import { loadPermissionRules, PermissionGate, type PermissionMode, type PermissionRule } from "@draht/coding-agent";
import {
	AgentDoc,
	type ConversationId,
	defineExtension,
	defineSignal,
	type Extension,
	type Harness,
	hook,
	type SignalResult,
	type TaskId,
	type ToolHookCall,
	ToolTask,
} from "@draht/durable";
import { bool, obj } from "@draht/schema";

/** The name the permission extension is installed under. */
export const PERMISSION_EXTENSION = "draht-permissions";

/** A person's answer to a parked tool call, delivered with `answerPermission()`. */
export const PermissionAnswer = defineSignal({
	name: "draht.permission.answer",
	version: 1,
	schema: obj({ allow: bool() }),
});

/** A tool call waiting for a person: what to show, and the address its answer goes to. */
export interface PermissionQuestion {
	readonly taskId: TaskId;
	readonly conversationId: ConversationId;
	/** Names this question within its task; another call, or other arguments, is another key. */
	readonly key: string;
	readonly toolName: string;
	readonly arguments: ToolHookCall["arguments"];
	/** Why the gate did not decide the call by itself. */
	readonly reason: string;
	/** Harness clock time at which the call is blocked unanswered. */
	readonly until: number;
}

/** What happens to a call the gate cannot decide by itself. */
export type AskPolicy =
	/** Nobody can answer (an unattended run): the call is blocked with the gate's reason. */
	| { readonly kind: "block" }
	/**
	 * The call parks, holding no process, until `answerPermission()` or `timeoutMs`. `ask` shows the question. It runs
	 * again whenever the parked call is checked again (a reopened store, a registry change), so it must tolerate the
	 * same question twice.
	 */
	| { readonly kind: "park"; readonly timeoutMs: number; ask(question: PermissionQuestion): void };

export interface PermissionExtensionOptions {
	/** The directory of a conversation that has no `cwd` of its own. */
	readonly cwd: string;
	/** The current permission mode, read at every call. */
	readonly mode: () => PermissionMode;
	/**
	 * The rules for a working directory, read at every call. Default: draht's `permissions.yml` files, the project's own
	 * only when `projectTrusted`.
	 */
	readonly rules?: (cwd: string) => readonly PermissionRule[];
	/** Whether the project's own `permissions.yml` applies; default false, as for a project draht does not trust. */
	readonly projectTrusted?: boolean;
	readonly ask: AskPolicy;
}

/**
 * The extension that puts every tool call of the conversations selecting it through draht's permission gate, nested
 * calls included: a deny blocks, an allow passes, and an ask follows `options.ask`.
 */
export function createPermissionExtension(options: PermissionExtensionOptions): Extension {
	const rulesFor = options.rules ?? ((cwd: string) => loadPermissionRules(cwd, options.projectTrusted ?? false));
	const { ask } = options;
	return defineExtension({
		name: PERMISSION_EXTENSION,
		hooks: [
			hook(ToolTask, {
				beforeTool: async (call, api, context) => {
					const agent = await api.snapshot(AgentDoc, api.conversationId, context);
					const cwd = agent?.cwd ?? options.cwd;
					// Built per call, as the coding agent does: an edited rules file or a changed mode applies at once.
					const gate = new PermissionGate([...rulesFor(cwd)], { cwd, mode: options.mode() });
					const decision = gate.evaluate(call.name, call.arguments);
					if (decision.action === "allow") return undefined;
					if (decision.action === "deny") return { block: decision.reason };
					if (ask.kind === "block") return { block: `${decision.reason} (nobody is available to approve it)` };
					const key = questionKey(call.name, call.arguments);
					const state = await api.readSignal(PermissionAnswer, key, context);
					// One deadline per question: later passes keep the first one.
					const until = await api.memo(`draht.permission.until.${key}`, api.now() + ask.timeoutMs, context);
					if (state === undefined) {
						ask.ask({
							taskId: api.taskId,
							conversationId: api.conversationId,
							key,
							toolName: call.name,
							arguments: call.arguments,
							reason: decision.reason,
							until,
						});
						return { sleep: { signals: [PermissionAnswer.key(key)], until } };
					}
					if (state.kind === "expired") return { block: `${decision.reason} (nobody answered in time)` };
					return state.value.allow ? undefined : { block: `${decision.reason} (denied)` };
				},
			}),
		],
	});
}

/** Delivers a person's answer to a parked call; `duplicate` and `closed` are final for the sender. */
export function answerPermission(
	harness: Harness,
	question: Pick<PermissionQuestion, "taskId" | "key">,
	allow: boolean,
	context: Context,
): Promise<SignalResult> {
	return harness.signal(question.taskId, PermissionAnswer, question.key, { allow }, context);
}

/** A digest of the call a person is asked about, so an answer binds to the arguments it saw. */
function questionKey(toolName: string, args: ToolHookCall["arguments"]): string {
	return createHash("sha256")
		.update(JSON.stringify([toolName, sortedKeys(args)]))
		.digest("hex")
		.slice(0, 32);
}

/** The JSON value with every object's keys in sorted order, so equal arguments give equal JSON. */
function sortedKeys(value: unknown): unknown {
	if (Array.isArray(value)) return value.map(sortedKeys);
	if (value === null || typeof value !== "object") return value;
	return Object.fromEntries(
		Object.entries(value)
			.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
			.map(([key, member]) => [key, sortedKeys(member)]),
	);
}
