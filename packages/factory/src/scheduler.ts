import * as fs from "node:fs";
import * as path from "node:path";
import { Cron } from "croner";
import { runCycle } from "./cycle.ts";
import type { ChannelHub } from "./hub.ts";
import { improveLibrary } from "./improve.ts";
import { buildReport } from "./report.ts";
import type { FactoryPaths } from "./state.ts";
import { loadConfig, loadControl } from "./state.ts";
import type { Clock, Executor } from "./types.ts";

const DAY_MS = 24 * 60 * 60 * 1000;
const LOCKED_ALERT_AFTER = 3;
const IMPROVE_SAMPLE = 3;

export interface DaemonOptions {
	paths: FactoryPaths;
	executor: Executor;
	hub: ChannelHub;
	clock: Clock;
	pollMs?: number;
}

function lastScheduledFile(paths: FactoryPaths): string {
	return path.join(paths.reportsDir, ".last-scheduled");
}

/** Only scheduled reports move this marker, so an ad-hoc report cannot shrink the next scheduled window. */
function lastScheduledReport(paths: FactoryPaths): Date | null {
	try {
		const t = Date.parse(fs.readFileSync(lastScheduledFile(paths), "utf8").trim());
		return Number.isNaN(t) ? null : new Date(t);
	} catch {
		return null;
	}
}

export function startDaemon(opts: DaemonOptions): () => void {
	const { paths, executor, hub, clock } = opts;
	const pollMs = opts.pollMs ?? 5000;
	const config = loadConfig(paths);
	let running = false;
	let stopped = false;
	let lockedInARow = 0;

	const report = (what: string, err: unknown) => {
		const message = err instanceof Error ? err.message : String(err);
		process.stderr.write(`factory: ${what} failed: ${message}\n`);
		return hub.broadcast({ kind: "alert", title: `factory: ${what} failed`, body: message }).catch(() => {});
	};

	const cycle = async () => {
		if (running || stopped) return;
		running = true;
		try {
			const result = await runCycle({ paths, executor, clock, notify: (m) => hub.broadcast(m) });
			lockedInARow = result.skipped === "locked" ? lockedInARow + 1 : 0;
			if (result.skipped === "locked" && lockedInARow === LOCKED_ALERT_AFTER) {
				await hub
					.broadcast({
						kind: "alert",
						title: "factory: cycles are being skipped",
						body: `${LOCKED_ALERT_AFTER} cycles in a row found the cycle lock held by another process. Check for a stuck cycle or a second daemon.`,
					})
					.catch(() => {});
			}
		} catch (err) {
			await report("cycle", err);
		} finally {
			running = false;
		}
	};

	const improve = async () => {
		if (running || stopped) return;
		running = true;
		try {
			const result = await improveLibrary({
				paths,
				executor,
				clock,
				timeoutMs: config.executor.timeoutMs,
				sample: IMPROVE_SAMPLE,
				notify: (m) => hub.broadcast(m),
			});
			const confirmed = Object.values(result.confirmed).filter(Boolean).length;
			await hub.broadcast({
				kind: "report",
				title: "factory: library maintenance",
				body: `retired ${result.retired.length}, promoted ${result.promoted.length} (${confirmed} confirmed on held-out beats), rejected ${result.rejected.length}`,
			});
		} catch (err) {
			await report("improve", err);
		} finally {
			running = false;
		}
	};

	const sendReport = async () => {
		try {
			// One reading of the clock: the report window and the marker must share the same end, or the next report
			// would skip or repeat the gap between two reads.
			const now = clock.now();
			const since = lastScheduledReport(paths) ?? new Date(now.getTime() - DAY_MS);
			const msg = buildReport(paths, { since, clock: { now: () => now } });
			await hub.broadcast(msg);
			fs.mkdirSync(paths.reportsDir, { recursive: true });
			fs.writeFileSync(lastScheduledFile(paths), now.toISOString());
		} catch (err) {
			await report("report", err);
		}
	};

	const cronOptions = { timezone: config.timezone, protect: true };
	const crons = [
		new Cron(config.cycleSchedule, cronOptions, () => void cycle()),
		new Cron(config.reportSchedule, cronOptions, () => void sendReport()),
		new Cron(config.improveSchedule, cronOptions, () => void improve()),
	];

	const poll = setInterval(() => {
		// While a cycle runs the request stays set, so it fires right after instead of being lost.
		if (running) return;
		try {
			const control = loadControl(paths);
			if (!control.runNowRequestedAt) return;
			// runCycle clears the request once it holds the lock; if another process holds it, the request stays set
			// and the next poll tries again.
			void cycle();
		} catch (err) {
			process.stderr.write(`factory: run-now poll failed: ${(err as Error).message}\n`);
		}
	}, pollMs);

	const stops: Array<() => void> = [];
	for (const channel of hub.channels) {
		if (!channel.listen) continue;
		stops.push(
			channel.listen((msg) => {
				hub.handle(msg)
					.then((reply) => channel.send({ kind: "alert", title: "factory", body: reply }))
					.catch((err) =>
						process.stderr.write(`factory: reply on ${channel.id} failed: ${(err as Error).message}\n`),
					);
			}),
		);
	}

	return () => {
		stopped = true;
		for (const c of crons) c.stop();
		clearInterval(poll);
		for (const stop of stops) stop();
	};
}
