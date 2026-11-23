import { budgetStatus } from "./budget.ts";
import { applyOrQueue, isMutating } from "./queue.ts";
import type { FactoryPaths } from "./state.ts";
import { loadConfig, loadControl, loadDecisions, readLedger } from "./state.ts";
import type { Channel, Clock, InboundMessage, OutboundMessage } from "./types.ts";

const LOCAL_CHANNELS: readonly string[] = ["cli", "mcp"];

export class ChannelHub {
	readonly channels: Channel[];
	readonly paths: FactoryPaths;
	readonly clock: Clock;
	constructor(paths: FactoryPaths, channels: Channel[], clock: Clock) {
		this.paths = paths;
		this.channels = channels;
		this.clock = clock;
	}

	/** Sends to every channel that receives this kind. Throws only when every targeted channel failed. */
	async broadcast(msg: OutboundMessage): Promise<void> {
		const targets = this.channels.filter((c) => c.config.receives.includes(msg.kind));
		const results = await Promise.allSettled(targets.map((c) => c.send(msg)));
		let failed = 0;
		for (const [i, r] of results.entries()) {
			if (r.status === "fulfilled") continue;
			failed++;
			const reason = r.reason instanceof Error ? r.reason.message : String(r.reason);
			process.stderr.write(`factory: channel ${targets[i].id} send failed: ${reason}\n`);
		}
		if (targets.length > 0 && failed === targets.length) {
			throw new Error(`all ${failed} targeted channels failed to deliver ${msg.kind} "${msg.title}"`);
		}
	}

	/** Applies an inbound command; returns a short text reply for the originating channel. */
	async handle(msg: InboundMessage): Promise<string> {
		const { channel, command } = msg;
		const config = this.channels.find((c) => c.id === channel)?.config;
		const local = LOCAL_CHANNELS.includes(channel);
		if (!local && !config) return `not allowed from ${channel}`;
		const readOnly = command.type === "status" || command.type === "decisions";
		if (!readOnly && !local && !config?.mayAnswer) return `not allowed from ${channel}`;
		try {
			if (isMutating(command)) return applyOrQueue(this.paths, this.clock, channel, command);
			return command.type === "status" ? this.status() : this.openDecisions();
		} catch (err) {
			return (err as Error).message;
		}
	}

	private status(): string {
		const control = loadControl(this.paths);
		const ledger = readLedger(this.paths);
		let lastEnd: { at: string; summary: string } | undefined;
		for (const row of ledger) if (row.type === "cycle-end") lastEnd = row;
		const budget = budgetStatus(this.paths, loadConfig(this.paths), this.clock, ledger);
		const open = loadDecisions(this.paths).filter((d) => !d.answer).length;
		return [
			control.paused ? `paused${control.pausedBy ? ` by ${control.pausedBy}` : ""}` : "running",
			lastEnd ? `last cycle: ${lastEnd.summary} (${lastEnd.at})` : "last cycle: none",
			`open decisions: ${open}`,
			`today: $${budget.knownUsd.toFixed(2)} reported, $${budget.chargedUsd.toFixed(2)} charged (${budget.unknownSessions} unknown-cost), ${budget.sessions} sessions`,
		].join("\n");
	}

	private openDecisions(): string {
		const open = loadDecisions(this.paths).filter((d) => !d.answer);
		if (open.length === 0) return "no open decisions";
		return open
			.map((d) => {
				const rec = d.recommendation ? ` (recommend: ${d.recommendation})` : "";
				return `${d.id} [${d.class}] ${d.question} — options: ${d.options.map((o) => o.id).join(", ")}${rec}`;
			})
			.join("\n");
	}
}
