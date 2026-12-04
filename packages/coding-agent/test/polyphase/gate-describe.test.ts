import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	createPermissionGateToolCallHandler,
	createSubagentExtension,
	PERMISSION_MODE_ENV,
} from "../../src/core/builtins/subagent.ts";
import type {
	ExtensionAPI,
	ExtensionContext,
	ExtensionUIDialogOptions,
	ToolCallEvent,
} from "../../src/core/extensions/types.ts";
import { PermissionGate } from "../../src/core/multi-agent/index.ts";
import type { SlashCommandInfo } from "../../src/core/slash-commands.ts";
import type { SourceScope } from "../../src/core/source-info.ts";

const VALID_WORKFLOW_SCRIPT = [
	"export const meta = {",
	'  name: "review-pr",',
	'  description: "Review a change in parallel",',
	'  phases: [{ title: "Scan" }, { title: "Review" }],',
	"};",
	"",
	'agent("reviewer", "look at the diff");',
	"",
].join("\n");

function fakeCtx(overrides: Partial<ExtensionContext> = {}): ExtensionContext {
	return {
		cwd: "/fake/cwd",
		hasUI: true,
		isProjectTrusted: () => true,
		sessionManager: {} as ExtensionContext["sessionManager"],
		signal: undefined,
		mode: "tui",
		ui: { confirm: vi.fn(async () => true) } as unknown as ExtensionContext["ui"],
		...overrides,
	} as unknown as ExtensionContext;
}

function workflowEvent(input: Record<string, unknown> = { script: VALID_WORKFLOW_SCRIPT }): ToolCallEvent {
	return { type: "tool_call", toolCallId: "1", toolName: "workflow", input } as unknown as ToolCallEvent;
}

function bashEvent(): ToolCallEvent {
	return {
		type: "tool_call",
		toolCallId: "2",
		toolName: "bash",
		input: { command: "ls" },
	} as unknown as ToolCallEvent;
}

describe("createPermissionGateToolCallHandler", () => {
	it("passes the describe title/message/operation to confirm and calls beforePrompt first", async () => {
		const order: string[] = [];
		const confirm = vi.fn(async (_title: string, _message: string, _opts?: ExtensionUIDialogOptions) => {
			order.push("confirm");
			return true;
		});
		const ctx = fakeCtx({ ui: { confirm } as unknown as ExtensionContext["ui"] });
		const gate = new PermissionGate([], { cwd: ctx.cwd, mode: "ask" });

		const handler = createPermissionGateToolCallHandler(gate, {
			describe: () => ({
				title: "Run workflow?",
				message: "Does things\nPhases: 1 Scan · 2 Check",
				operation: "workflow x: A -> B",
			}),
			beforePrompt: () => {
				order.push("beforePrompt");
			},
		});

		const result = await handler(workflowEvent(), ctx);
		expect(result).toBeUndefined();
		expect(order).toEqual(["beforePrompt", "confirm"]);
		expect(confirm).toHaveBeenCalledTimes(1);
		const [title, message, options] = confirm.mock.calls[0];
		expect(title).toBe("Run workflow?");
		expect(message).toContain("Does things");
		expect(message).toContain("no rule matched");
		expect(options?.detail?.operation).toBe("workflow x: A -> B");
		// `description.message` must also reach the typed detail, not just the positional `message`
		// string the TUI's confirm path drops whenever a `detail` is present.
		expect(options?.detail?.summary).toEqual(["Does things", "Phases: 1 Scan · 2 Check"]);
	});

	it("blocks with the no-UI suffix when there is no answering surface", async () => {
		const ctx = fakeCtx({ hasUI: false });
		const gate = new PermissionGate([], { cwd: ctx.cwd, mode: "ask" });
		const handler = createPermissionGateToolCallHandler(gate);

		const result = await handler(workflowEvent(), ctx);
		expect(result?.block).toBe(true);
		expect(result?.reason).toMatch(/\(no UI available to request approval\)$/);
	});

	it("allows yolo-mode approvals without prompting", async () => {
		const confirm = vi.fn(async () => true);
		const ctx = fakeCtx({ ui: { confirm } as unknown as ExtensionContext["ui"] });
		const gate = new PermissionGate([], { cwd: ctx.cwd, mode: "yolo" });
		const handler = createPermissionGateToolCallHandler(gate, { describe: () => undefined });

		const result = await handler(workflowEvent(), ctx);
		expect(result).toBeUndefined();
		expect(confirm).not.toHaveBeenCalled();
	});
});

describe("subagent factory tool_call wiring", () => {
	// The mode that asks before a workflow starts; a session otherwise starts in auto, and a
	// developer's shell may export any mode.
	beforeEach(() => {
		vi.stubEnv(PERMISSION_MODE_ENV, "ask");
	});

	afterEach(() => {
		vi.unstubAllEnvs();
	});

	function captureToolCallHandler(getSettings: ReturnType<typeof vi.fn>, commands: SlashCommandInfo[] = []) {
		let handler: ((event: ToolCallEvent, ctx: ExtensionContext) => Promise<unknown>) | undefined;
		const fakePi = {
			registerTool: () => {},
			registerCommand: () => {},
			getAllTools: () => [],
			getCommands: () => commands,
			getSettings,
			on: (event: string, fn: unknown) => {
				if (event === "tool_call") handler = fn as typeof handler;
			},
		} as unknown as ExtensionAPI;
		createSubagentExtension()(fakePi);
		if (!handler) throw new Error("subagent registered no tool_call handler");
		return handler;
	}

	it("describes a workflow call with inline meta", async () => {
		const getSettings = vi.fn(() => ({}));
		const handler = captureToolCallHandler(getSettings);
		const confirm = vi.fn(async (_title: string, _message: string, _opts?: ExtensionUIDialogOptions) => true);
		const ctx = fakeCtx({ ui: { confirm } as unknown as ExtensionContext["ui"] });

		await handler(workflowEvent(), ctx);

		expect(getSettings).toHaveBeenCalled();
		expect(confirm).toHaveBeenCalledTimes(1);
		const [title] = confirm.mock.calls[0];
		expect(title).toBe('Run workflow "review-pr"?');
	});

	it("never calls pi.getSettings for a bash call", async () => {
		const getSettings = vi.fn(() => ({}));
		const handler = captureToolCallHandler(getSettings);
		const confirm = vi.fn(async () => true);
		const ctx = fakeCtx({ ui: { confirm } as unknown as ExtensionContext["ui"] });

		await handler(bashEvent(), ctx);

		expect(getSettings).not.toHaveBeenCalled();
	});

	it("lets a session without a UI read the files of a skill it loaded, unless the project named the skill", async () => {
		const root = realpathSync(mkdtempSync(join(tmpdir(), "gate-skill-wiring-")));
		try {
			const skillCommand = (name: string, scope: SourceScope): SlashCommandInfo => {
				const dir = join(root, name);
				mkdirSync(join(dir, "references"), { recursive: true });
				writeFileSync(join(dir, "SKILL.md"), "skill");
				writeFileSync(join(dir, "references", "notes.md"), "notes");
				return {
					name: `skill:${name}`,
					source: "skill",
					sourceInfo: { path: join(dir, "SKILL.md"), source: "local", scope, origin: "top-level" },
				};
			};
			const commands: SlashCommandInfo[] = [
				skillCommand("user-skill", "user"),
				skillCommand("project-skill", "project"),
				// A prompt template beside a file is not a skill, whatever its file is called.
				{ ...skillCommand("prompt-dir", "user"), source: "prompt" },
			];
			const handler = captureToolCallHandler(
				vi.fn(() => ({})),
				commands,
			);
			const ctx = fakeCtx({ cwd: join(root, "project"), hasUI: false });
			const read = (path: string) =>
				handler(
					{ type: "tool_call", toolCallId: "call-1", toolName: "read", input: { path } } as ToolCallEvent,
					ctx,
				);

			await expect(read(join(root, "user-skill", "SKILL.md"))).resolves.toBeUndefined();
			await expect(read(join(root, "user-skill", "references", "notes.md"))).resolves.toBeUndefined();
			await expect(read(join(root, "project-skill", "references", "notes.md"))).resolves.toMatchObject({
				block: true,
			});
			await expect(read(join(root, "prompt-dir", "SKILL.md"))).resolves.toMatchObject({ block: true });
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});
});
