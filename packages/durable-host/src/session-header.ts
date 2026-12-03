// The one line that makes a Durable session history. The gateway lists `<agent dir>/durable/<id>.session.json` beside
// the store `<id>.sqlite` and resumes the session from the phone with the registry's `draht-durable` harness. Its
// reader is geist-core's `HistoryIndex` (`DURABLE_HEADER_SUFFIX`), which this package does not import; the gateway's
// durable resume e2e holds the two spellings together.
import { linkSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** The header file's name after the session id. */
export const SESSION_HEADER_SUFFIX = ".session.json";

export interface SessionHeaderOptions {
	/** The directory the store is in. */
	dir: string;
	sessionId: string;
	/** The directory the session runs in: where a resume starts it again, and its context root then. */
	cwd: string;
	now?: Date;
}

/**
 * Writes `<dir>/<id>.session.json` unless it exists; returns whether this call wrote it.
 *
 * An existing header is never rewritten: like line 1 of a draht session file it is read once and memoised by inode.
 * The line is written to a file of its own and linked into place, so a reader sees the whole line or no file, and of
 * two hosts racing for one id the first link wins.
 */
export function writeSessionHeader(options: SessionHeaderOptions): boolean {
	const path = join(options.dir, `${options.sessionId}${SESSION_HEADER_SUFFIX}`);
	const line = `${JSON.stringify({
		type: "session",
		id: options.sessionId,
		timestamp: (options.now ?? new Date()).toISOString(),
		cwd: options.cwd,
	})}\n`;
	const staged = `${path}.${process.pid}.tmp`;
	writeFileSync(staged, line, { mode: 0o600 });
	try {
		linkSync(staged, path);
		return true;
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "EEXIST") return false;
		throw error;
	} finally {
		unlinkSync(staged);
	}
}
