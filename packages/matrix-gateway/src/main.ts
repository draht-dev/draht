#!/usr/bin/env node
import { CodingAgentRpcRunner } from "./coding-agent-runner.ts";
import { parseGatewayConfig } from "./config.ts";
import { DrahtMatrixGateway } from "./gateway.ts";
import { MatrixClient } from "./matrix-client.ts";

const config = parseGatewayConfig(process.env);
const matrix = new MatrixClient({ homeserver: config.homeserver, accessToken: config.accessToken });
const runner = new CodingAgentRpcRunner({
	workspace: config.workspace,
	sessionDir: config.sessionDir,
	provider: config.provider,
	model: config.model,
	permissionMode: config.permissionMode,
});
const gateway = new DrahtMatrixGateway(
	{ allowedRooms: config.allowedRooms, allowedUsers: config.allowedUsers, botMention: config.botMention },
	{ run: (input) => runner.run(input), reply: (input) => matrix.reply(input) },
);

let stopped = false;
process.once("SIGINT", () => {
	stopped = true;
});
process.once("SIGTERM", () => {
	stopped = true;
});

// Establish a cursor first: historical mentions must never execute merely because the gateway restarts.
let since = (await matrix.sync()).nextBatch;
while (!stopped) {
	try {
		const result = await matrix.sync(since);
		since = result.nextBatch;
		for (const message of result.messages) {
			if (stopped) break;
			await gateway.handle(message);
		}
	} catch (error) {
		console.error("draht-matrix-gateway sync failure", error);
		await new Promise((resolve) => setTimeout(resolve, 5_000));
	}
}
