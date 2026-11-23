// One process writes a store at a time. Durable's storage does not enforce that across processes, so the host does,
// with a lock file next to the store that names the process holding it.
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const POLL_MS = 100;

/** The lock files this process holds: a second holder in the same process is refused like one in another. */
const held = new Set<string>();

/** Another live process holds the store. */
export class StoreBusyError extends Error {
	readonly pid: number;
	constructor(store: string, pid: number) {
		super(`The store ${store} is in use by process ${pid}`);
		this.name = "StoreBusyError";
		this.pid = pid;
	}
}

/** The lock held on a store; `release()` gives it up and is safe to call twice. */
export interface StoreLock {
	release(): void;
}

/** The lock file of a store. */
export function storeLockPath(store: string): string {
	return `${store}.lock`;
}

/** Whether a process with this id exists; one owned by another user counts as alive. */
function alive(pid: number): boolean {
	try {
		process.kill(pid, 0);
		return true;
	} catch (error) {
		return (error as NodeJS.ErrnoException).code === "EPERM";
	}
}

/** The process named in the lock file, when it is still alive. */
export function storeHolder(store: string): number | undefined {
	let text: string;
	try {
		text = readFileSync(storeLockPath(store), "utf8");
	} catch {
		return undefined;
	}
	const pid = Number.parseInt(text.trim(), 10);
	return Number.isInteger(pid) && pid > 0 && alive(pid) ? pid : undefined;
}

/**
 * Takes the store's lock. While another live process holds it, waits up to `waitMs` (default: not at all) and then
 * throws `StoreBusyError`. A lock left by a dead process is taken over. Process ids are reused by the system: a lock
 * whose holder died and whose id now belongs to an unrelated process looks held until that process ends.
 */
export async function acquireStoreLock(
	store: string,
	options: { readonly waitMs?: number; readonly signal?: AbortSignal } = {},
): Promise<StoreLock> {
	const file = resolve(storeLockPath(store));
	const deadline = Date.now() + (options.waitMs ?? 0);
	for (;;) {
		options.signal?.throwIfAborted();
		try {
			if (!held.has(file)) {
				writeFileSync(file, `${process.pid}\n`, { flag: "wx", mode: 0o600 });
				break;
			}
		} catch (error) {
			if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
		}
		// Held here: busy, whatever the file says now.
		const holder = held.has(file) ? process.pid : storeHolder(store);
		if (holder === undefined) {
			// Left by a dead process, or half written by one starting right now: taken over on the next pass, where the
			// exclusive create decides between two processes that both removed it.
			rmSync(file, { force: true });
			continue;
		}
		// Left by this process without a holder here (it cannot be: release removes it), so it is ours to take.
		if (holder === process.pid && !held.has(file)) {
			rmSync(file, { force: true });
			continue;
		}
		if (Date.now() >= deadline) throw new StoreBusyError(store, holder);
		await delay(POLL_MS, undefined, { signal: options.signal });
	}
	held.add(file);
	let holding = true;
	return {
		release() {
			if (!holding) return;
			holding = false;
			held.delete(file);
			if (storeHolder(store) === process.pid) rmSync(file, { force: true });
		},
	};
}

/**
 * Ends the process holding the store, if there is one: SIGTERM, which the host answers by closing the session with
 * its work kept, then SIGKILL after `graceMs`. Signals its process group when it leads one, as a host started by a
 * supervisor does, so the tools it started end with it. Resolves with whether a holder was found.
 */
export async function stopStoreHolder(store: string, graceMs = 5000): Promise<boolean> {
	const pid = storeHolder(store);
	if (pid === undefined || pid === process.pid) return false;
	const signal = (name: NodeJS.Signals) => {
		try {
			process.kill(-pid, name);
		} catch {
			try {
				process.kill(pid, name);
			} catch {
				// already gone, or not ours to signal
			}
		}
	};
	signal("SIGTERM");
	const deadline = Date.now() + graceMs;
	while (Date.now() < deadline) {
		if (storeHolder(store) !== pid) return true;
		await delay(POLL_MS);
	}
	signal("SIGKILL");
	// The killed holder cannot remove its own lock file.
	for (let i = 0; i < 20 && alive(pid); i++) await delay(POLL_MS);
	if (!alive(pid) && existsSync(storeLockPath(store)) && storeHolder(store) === undefined) {
		rmSync(storeLockPath(store), { force: true });
	}
	return true;
}
