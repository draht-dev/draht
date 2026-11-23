import { runArgv } from "../exec.ts";
import type { Channel, ChannelConfig, OutboundMessage } from "../types.ts";

const COMMAND_TIMEOUT_MS = 60_000;

export class CommandChannel implements Channel {
	readonly id: string;
	readonly config: ChannelConfig;
	private readonly argv: string[];
	private readonly cwd: string;

	constructor(config: ChannelConfig, argv: string[], cwd: string) {
		this.id = config.id;
		this.config = config;
		this.argv = argv;
		this.cwd = cwd;
	}

	async send(msg: OutboundMessage): Promise<void> {
		const res = await runArgv(this.argv, this.cwd, COMMAND_TIMEOUT_MS, undefined, JSON.stringify(msg));
		if (res.exitCode !== 0) {
			const why = res.timedOut ? "timed out" : `exit ${res.exitCode}`;
			throw new Error(`command channel ${this.id}: ${why}: ${res.stderr.trim().slice(0, 300)}`);
		}
	}
}
