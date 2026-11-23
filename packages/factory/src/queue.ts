// Owner commands never touch state while a cycle holds the lock: they are queued here and applied at safe points.
// That is what lets the tamper guard stay strict (any state change during a session is the session's) without a
// trust map.
import * as crypto from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import { onAnswered, onReversed } from "./autonomy.ts";
import { decisionStamp, type StampedAnswer } from "./channels/text.ts";
import type { FactoryPaths } from "./state.ts";
import {
	acquireLock,
	answerDecision,
	appendLedger,
	factoryHomeDir,
	loadControl,
	loadDecisions,
	reverseDecision,
	saveControl,
} from "./state.ts";
import type { Clock, InboundCommand } from "./types.ts";

export const QUEUED_REPLY = "queued: applies when the running cycle reaches a safe point";

/** Commands that change state; status and decisions are read-only and never queue. */
export type MutatingCommand = Extract<InboundCommand, { type: "answer" | "reverse" | "pause" | "resume" | "run-now" }>;

export function isMutating(command: InboundCommand): command is MutatingCommand {
	return (
		command.type === "answer" ||
		command.type === "reverse" ||
		command.type === "pause" ||
		command.type === "resume" ||
		command.type === "run-now"
	);
}

interface QueuedCommand {
	origin: string;
	command: MutatingCommand;
	at: string;
}

export function factoryHome(paths: FactoryPaths): string {
	return factoryHomeDir(paths.repo, paths.stateDir);
}

/** Telegram update offset: outside the state dir so advancing it never looks like tampering. */
export function offsetFile(paths: FactoryPaths, channelId: string): string {
	return path.join(factoryHome(paths), `telegram-${channelId.replace(/[^A-Za-z0-9._-]+/g, "_")}.offset`);
}

function queueDir(paths: FactoryPaths): string {
	return path.join(factoryHome(paths), "queue");
}

let lastStamp = 0;

function listQueue(paths: FactoryPaths): string[] {
	try {
		return fs
			.readdirSync(queueDir(paths))
			.filter((n) => n.endsWith(".json"))
			.sort();
	} catch {
		return [];
	}
}

function readQueued(file: string): QueuedCommand | null {
	try {
		const raw: unknown = JSON.parse(fs.readFileSync(file, "utf8"));
		if (typeof raw !== "object" || raw === null) return null;
		const { origin, command, at } = raw as Record<string, unknown>;
		if (typeof origin !== "string" || typeof at !== "string") return null;
		if (typeof command !== "object" || command === null) return null;
		if (!isMutating(command as InboundCommand)) return null;
		return { origin, command: command as MutatingCommand, at };
	} catch {
		return null;
	}
}

/**
 * A queued resume that was written before the current tamper pause began must not lift it: the owner asked for it
 * without knowing what the session did. The pause start is the creation time of the newest tamper decision.
 */
function resumePredatesTamper(paths: FactoryPaths, queued: QueuedCommand): boolean {
	if (queued.command.type !== "resume") return false;
	let control: ReturnType<typeof loadControl>;
	try {
		control = loadControl(paths);
	} catch {
		return false;
	}
	if (!control.paused || control.pausedBy !== "tamper") return false;
	const pausedAt = loadDecisions(paths)
		.filter((d) => d.class === "tamper")
		.map((d) => d.createdAt)
		.sort()
		.pop();
	return pausedAt !== undefined && queued.at < pausedAt;
}

/** Applies one mutating command to state and records it in the ledger. Never throws; returns the reply text. The caller holds the lock. */
export function applyCommand(paths: FactoryPaths, clock: Clock, origin: string, command: MutatingCommand): string {
	const reply = applyCommandInner(paths, clock, origin, command);
	try {
		appendLedger(paths, {
			type: "command",
			at: clock.now().toISOString(),
			origin,
			command: describeCommand(command),
			reply,
		});
	} catch {
		// The reply is still returned; a ledger failure must not hide that the command was applied.
	}
	return reply;
}

function describeCommand(command: MutatingCommand): string {
	if (command.type === "answer") return `answer ${command.decision} ${command.option}`;
	if (command.type === "reverse") return `reverse ${command.decision}`;
	return command.type;
}

function applyCommandInner(paths: FactoryPaths, clock: Clock, origin: string, command: MutatingCommand): string {
	try {
		switch (command.type) {
			case "answer": {
				// A button carries the decision's creation time so an old button cannot answer a reused id.
				const stamp = (command as StampedAnswer).createdAt;
				if (stamp !== undefined) {
					const current = loadDecisions(paths).find((d) => d.id === command.decision);
					if (current && decisionStamp(current) !== stamp)
						return `${command.decision}: this button is out of date`;
				}
				const decision = answerDecision(paths, command.decision, {
					option: command.option,
					channel: origin,
					at: clock.now().toISOString(),
					...(command.note ? { note: command.note } : {}),
				});
				if (decision.class === "tamper" && command.option === "resume") {
					const { pausedBy: _pausedBy, ...rest } = loadControl(paths);
					saveControl(paths, { ...rest, paused: false });
				}
				try {
					onAnswered(paths, decision, clock);
				} catch (err) {
					return `${decision.id}: ${command.option} recorded, but the policy follow-up failed: ${(err as Error).message}`;
				}
				return `${decision.id}: ${command.option} recorded`;
			}
			case "reverse": {
				const decision = reverseDecision(paths, command.decision, clock);
				try {
					onReversed(paths, decision, clock);
				} catch (err) {
					return `${decision.id}: reversed, but the policy follow-up failed: ${(err as Error).message}`;
				}
				return `${decision.id}: reversed`;
			}
			case "pause": {
				// A plain pause must not hide that the factory is paused for tamper.
				const control = loadControl(paths);
				const keep = control.paused && control.pausedBy === "tamper";
				saveControl(paths, { ...control, paused: true, pausedBy: keep ? "tamper" : origin });
				return `paused by ${origin}`;
			}
			case "resume": {
				const { pausedBy: _pausedBy, ...rest } = loadControl(paths);
				saveControl(paths, { ...rest, paused: false });
				return "resumed";
			}
			case "run-now":
				saveControl(paths, { ...loadControl(paths), runNowRequestedAt: clock.now().toISOString() });
				return "cycle requested";
		}
	} catch (err) {
		return (err as Error).message;
	}
}

function ledgerNote(paths: FactoryPaths, clock: Clock, command: string, reply: string): void {
	try {
		appendLedger(paths, { type: "command", at: clock.now().toISOString(), origin: "queue", command, reply });
	} catch {
		// the returned reply still reports it
	}
}

/**
 * Applies queued commands in order, each at most once: a file is renamed to `.applying` before it is applied and
 * deleted after. A `.applying` file found at the start is from a crash mid-apply; it is moved to `.failed` and
 * reported, never re-applied. The caller must hold the cycle lock. The ledger gets one "command" row per applied
 * command.
 */
export function drainQueue(paths: FactoryPaths, clock: Clock): string[] {
	const replies: string[] = [];
	const dir = queueDir(paths);
	let leftovers: string[] = [];
	try {
		leftovers = fs.readdirSync(dir).filter((n) => n.endsWith(".applying"));
	} catch {
		// no queue directory yet
	}
	for (const name of leftovers) {
		const failed = path.join(dir, `${name.slice(0, -".applying".length)}.failed`);
		fs.renameSync(path.join(dir, name), failed);
		const reply = `a queued command was interrupted mid-apply and was not re-applied; see ${failed}`;
		replies.push(reply);
		ledgerNote(paths, clock, "queue-interrupted", reply);
	}
	for (const name of listQueue(paths)) {
		const file = path.join(dir, name);
		const applying = `${file}.applying`;
		const queued = readQueued(file);
		if (!queued) {
			fs.renameSync(file, `${file}.rejected`);
			continue;
		}
		fs.renameSync(file, applying);
		if (resumePredatesTamper(paths, queued)) {
			const reply = `resume from ${queued.origin} skipped: it was queued at ${queued.at}, before the tamper pause`;
			replies.push(reply);
			ledgerNote(paths, clock, "resume skipped", reply);
		} else {
			replies.push(applyCommand(paths, clock, queued.origin, queued.command));
		}
		fs.rmSync(applying, { force: true });
	}
	return replies;
}

/** Read-only: is a pause waiting in the queue (the last queued pause or resume wins)? */
export function queuedPause(paths: FactoryPaths): boolean {
	let paused = false;
	for (const name of listQueue(paths)) {
		const queued = readQueued(path.join(queueDir(paths), name));
		if (queued?.command.type === "pause") paused = true;
		else if (queued?.command.type === "resume" && !resumePredatesTamper(paths, queued)) paused = false;
	}
	return paused;
}

/** Applies queued commands when nobody holds the lock; used after a lock holder released. */
export function flushQueue(paths: FactoryPaths, clock: Clock): void {
	if (listQueue(paths).length === 0) return;
	const release = acquireLock(paths);
	if (!release) return;
	try {
		drainQueue(paths, clock);
	} finally {
		release();
	}
}

/** Applies the command now when the lock is free, otherwise queues it for the lock holder's next safe point. */
export function applyOrQueue(paths: FactoryPaths, clock: Clock, origin: string, command: MutatingCommand): string {
	const release = acquireLock(paths);
	if (release) {
		try {
			drainQueue(paths, clock);
			return applyCommand(paths, clock, origin, command);
		} finally {
			release();
		}
	}
	const dir = queueDir(paths);
	fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
	lastStamp = Math.max(lastStamp + 1, Date.now());
	const name = `${String(lastStamp).padStart(15, "0")}-${crypto.randomBytes(4).toString("hex")}.json`;
	const entry: QueuedCommand = { origin, command, at: clock.now().toISOString() };
	const tmp = path.join(dir, `.${name}.tmp`);
	fs.writeFileSync(tmp, JSON.stringify(entry), { mode: 0o600 });
	fs.renameSync(tmp, path.join(dir, name));
	// The holder may have released between the failed acquire and the write; nobody else would drain this file.
	flushQueue(paths, clock);
	return QUEUED_REPLY;
}
