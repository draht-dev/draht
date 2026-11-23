import * as fs from "node:fs";
import * as path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { describe, expect, it } from "vitest";
import { ChannelHub } from "../src/hub.ts";
import { assertNotFactorySession, createMcpServer } from "../src/mcp.ts";
import { createDecision, loadControl, loadDecisions } from "../src/state.ts";
import { tempFactory } from "./helpers-d.ts";

const clock = { now: () => new Date("2026-03-04T10:00:00.000Z") };

async function connect() {
	const paths = await tempFactory();
	const hub = new ChannelHub(paths, [], clock);
	const server = createMcpServer({ paths, hub, clock });
	const [a, b] = InMemoryTransport.createLinkedPair();
	const client = new Client({ name: "t", version: "0" });
	await Promise.all([server.connect(a), client.connect(b)]);
	const call = async (name: string, args: Record<string, unknown> = {}) => {
		const res = await client.callTool({ name, arguments: args });
		const content = res.content as Array<{ type: string; text: string }>;
		return { text: content[0].text, isError: res.isError === true };
	};
	return { paths, call, client };
}

describe("mcp tools", () => {
	it("lists the eight tools", async () => {
		const { client } = await connect();
		const { tools } = await client.listTools();
		expect(tools.map((t) => t.name).sort()).toEqual([
			"factory_answer",
			"factory_decisions",
			"factory_latest_report",
			"factory_pause",
			"factory_resume",
			"factory_reverse",
			"factory_run_now",
			"factory_status",
		]);
	});

	it("routes commands through the hub as channel mcp", async () => {
		const { paths, call } = await connect();
		createDecision(
			paths,
			{
				class: "beat-stuck",
				question: "Retry?",
				context: "",
				options: [
					{ id: "retry", label: "Retry" },
					{ id: "skip", label: "Skip" },
				],
				parks: [],
			},
			clock,
		);
		expect((await call("factory_decisions")).text).toContain("d1 [beat-stuck] Retry?");
		expect((await call("factory_answer", { id: "d1", option: "retry", note: "n" })).text).toBe("d1: retry recorded");
		expect(loadDecisions(paths)[0].answer?.channel).toBe("mcp");
		expect((await call("factory_reverse", { id: "d1" })).text).toBe("d1: reversed");
		expect((await call("factory_pause")).text).toContain("paused");
		expect(loadControl(paths).pausedBy).toBe("mcp");
		expect((await call("factory_resume")).text).toBe("resumed");
		expect((await call("factory_run_now")).text).toBe("cycle requested");
		expect((await call("factory_status")).text).toContain("running");
	});

	it("reports bad input as a tool error and returns the newest report", async () => {
		const { paths, call } = await connect();
		expect((await call("factory_answer", { id: "d1" })).isError).toBe(true);
		expect((await call("factory_latest_report")).text).toBe("no reports yet");
		fs.writeFileSync(path.join(paths.reportsDir, "old.md"), "old");
		fs.utimesSync(path.join(paths.reportsDir, "old.md"), new Date(1000), new Date(1000));
		fs.writeFileSync(path.join(paths.reportsDir, "new.md"), "# new report");
		// The scheduler's marker file is newer than any report but is not one.
		fs.writeFileSync(path.join(paths.reportsDir, ".last-scheduled"), "2026-03-04T00:00:00.000Z");
		expect((await call("factory_latest_report")).text).toBe("# new report");
	});

	it("refuses to start inside a factory session", () => {
		expect(() => assertNotFactorySession({ DRAHT_FACTORY_SESSION: "1" })).toThrow(/DRAHT_FACTORY_SESSION/);
		expect(() => assertNotFactorySession({})).not.toThrow();
	});
});
