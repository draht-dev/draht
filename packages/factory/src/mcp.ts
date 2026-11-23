import * as fs from "node:fs";
import * as path from "node:path";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import type { ChannelHub } from "./hub.ts";
import type { FactoryPaths } from "./state.ts";
import type { Clock, InboundCommand } from "./types.ts";

export interface McpOptions {
	paths: FactoryPaths;
	hub: ChannelHub;
	clock: Clock;
}

interface ToolDef {
	name: string;
	description: string;
	properties: Record<string, { type: "string"; description: string }>;
	required: string[];
}

const TOOLS: ToolDef[] = [
	{
		name: "factory_status",
		description: "Paused state, last cycle, open decisions and today's spend.",
		properties: {},
		required: [],
	},
	{ name: "factory_decisions", description: "List unanswered decisions.", properties: {}, required: [] },
	{
		name: "factory_answer",
		description: "Answer an open decision with one of its option ids.",
		properties: {
			id: { type: "string", description: "Decision id, e.g. d3" },
			option: { type: "string", description: "Option id" },
			note: { type: "string", description: "Optional note" },
		},
		required: ["id", "option"],
	},
	{
		name: "factory_reverse",
		description: "Reverse an answered decision.",
		properties: {
			id: { type: "string", description: "Decision id" },
			note: { type: "string", description: "Optional note" },
		},
		required: ["id"],
	},
	{ name: "factory_pause", description: "Pause cycles.", properties: {}, required: [] },
	{ name: "factory_resume", description: "Resume cycles.", properties: {}, required: [] },
	{
		name: "factory_run_now",
		description: "Request a cycle as soon as the daemon polls.",
		properties: {},
		required: [],
	},
	{ name: "factory_latest_report", description: "Contents of the newest report.", properties: {}, required: [] },
];

function str(args: Record<string, unknown>, key: string, required: boolean): string | undefined {
	const v = args[key];
	if (v === undefined || v === null) {
		if (required) throw new Error(`missing argument "${key}"`);
		return undefined;
	}
	if (typeof v !== "string" || v.trim() === "") throw new Error(`argument "${key}" must be a non-empty string`);
	return v;
}

function latestReport(paths: FactoryPaths): string {
	let files: string[];
	try {
		files = fs
			.readdirSync(paths.reportsDir)
			.filter((n) => n.endsWith(".md") && fs.statSync(path.join(paths.reportsDir, n)).isFile());
	} catch {
		files = [];
	}
	if (files.length === 0) return "no reports yet";
	const newest = files
		.map((n) => ({ n, t: fs.statSync(path.join(paths.reportsDir, n)).mtimeMs }))
		.sort((a, b) => b.t - a.t || b.n.localeCompare(a.n))[0];
	return fs.readFileSync(path.join(paths.reportsDir, newest.n), "utf8");
}

/** Runs one tool; throws on bad input. Exported for direct testing. */
export async function callFactoryTool(opts: McpOptions, name: string, args: Record<string, unknown>): Promise<string> {
	let command: InboundCommand;
	switch (name) {
		case "factory_status":
			command = { type: "status" };
			break;
		case "factory_decisions":
			command = { type: "decisions" };
			break;
		case "factory_answer": {
			const note = str(args, "note", false);
			command = {
				type: "answer",
				decision: str(args, "id", true) as string,
				option: str(args, "option", true) as string,
				...(note ? { note } : {}),
			};
			break;
		}
		case "factory_reverse": {
			const note = str(args, "note", false);
			command = { type: "reverse", decision: str(args, "id", true) as string, ...(note ? { note } : {}) };
			break;
		}
		case "factory_pause":
			command = { type: "pause" };
			break;
		case "factory_resume":
			command = { type: "resume" };
			break;
		case "factory_run_now":
			command = { type: "run-now" };
			break;
		case "factory_latest_report":
			return latestReport(opts.paths);
		default:
			throw new Error(`unknown tool "${name}"`);
	}
	return opts.hub.handle({ channel: "mcp", command });
}

export function createMcpServer(opts: McpOptions): Server {
	const server = new Server({ name: "draht-factory", version: "0.0.0" }, { capabilities: { tools: {} } });
	server.setRequestHandler(ListToolsRequestSchema, async () => ({
		tools: TOOLS.map((t) => ({
			name: t.name,
			description: t.description,
			inputSchema: { type: "object" as const, properties: t.properties, required: t.required },
		})),
	}));
	server.setRequestHandler(CallToolRequestSchema, async (req) => {
		try {
			const text = await callFactoryTool(opts, req.params.name, req.params.arguments ?? {});
			return { content: [{ type: "text" as const, text }] };
		} catch (err) {
			return { content: [{ type: "text" as const, text: (err as Error).message }], isError: true };
		}
	});
	return server;
}

/**
 * A factory session must never reach the tools that answer decisions: it could approve its own
 * beats or raise its own limits. The executor marks sessions with DRAHT_FACTORY_SESSION=1.
 */
export function assertNotFactorySession(env: NodeJS.ProcessEnv = process.env): void {
	if (env.DRAHT_FACTORY_SESSION === "1") {
		throw new Error(
			"refusing to start: DRAHT_FACTORY_SESSION=1 is set, so this process runs inside a factory session. Do not register the factory MCP server in a config that factory sessions load.",
		);
	}
}

export async function startMcpServer(opts: McpOptions): Promise<Server> {
	assertNotFactorySession();
	const server = createMcpServer(opts);
	await server.connect(new StdioServerTransport());
	return server;
}
