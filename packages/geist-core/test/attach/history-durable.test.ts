/**
 * Durable sessions as history: `<agent dir>/durable/<id>.session.json` beside
 * `<id>.sqlite`, enumerated by the same index and under the same per-file budget
 * as draht's session JSONLs (≤1 open, ≤4,096 bytes, ≤2 stats).
 *
 * The header files here are written by hand in the shape `packages/durable-host`
 * writes them (`session-header.ts`); the gateway's durable resume e2e is what
 * proves a real host writes that shape.
 */

import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
	DURABLE_HARNESS_ID,
	DURABLE_HEADER_SUFFIX,
	DURABLE_SESSIONS_DIR_NAME,
	HISTORY_HEADER_READ_BYTES,
	HistoryIndex,
	SESSIONS_DIR_NAME,
} from "../../src/attach/history-sessions.js";

let agentDir: string;
let sessionsDir: string;
let durableDir: string;

beforeEach(() => {
	agentDir = mkdtempSync(join(tmpdir(), "history-durable-"));
	sessionsDir = join(agentDir, SESSIONS_DIR_NAME);
	durableDir = join(agentDir, DURABLE_SESSIONS_DIR_NAME);
	mkdirSync(durableDir, { recursive: true });
});

afterEach(() => {
	rmSync(agentDir, { recursive: true, force: true });
});

function at(seconds: number): Date {
	return new Date(Date.UTC(2026, 11, 1) + seconds * 1000);
}

/** A Durable session: its store, and its header unless `header: false`. */
function durableSession(
	id: string,
	options: { cwd?: string; headerId?: string; store?: boolean; header?: boolean; headerAt?: number; storeAt?: number },
): void {
	if (options.header !== false) {
		const path = join(durableDir, `${id}${DURABLE_HEADER_SUFFIX}`);
		const header = {
			type: "session",
			id: options.headerId ?? id,
			timestamp: "2026-12-01T00:00:00.000Z",
			cwd: options.cwd ?? `/work/${id}`,
		};
		writeFileSync(path, `${JSON.stringify(header)}\n`);
		const time = at(options.headerAt ?? 0);
		utimesSync(path, time, time);
	}
	if (options.store !== false) {
		const path = join(durableDir, `${id}.sqlite`);
		writeFileSync(path, "SQLite format 3\u0000");
		const time = at(options.storeAt ?? 0);
		utimesSync(path, time, time);
	}
}

/** A draht session JSONL, line 1 its header. */
function drahtSession(id: string, modifiedAt: number): void {
	const dir = join(sessionsDir, "--work-draht--");
	mkdirSync(dir, { recursive: true });
	const path = join(dir, `2026-12-01T00-00-00-000Z_${id}.jsonl`);
	writeFileSync(
		path,
		`${JSON.stringify({ type: "session", version: 3, id, timestamp: "2026-12-01T00:00:00.000Z", cwd: "/work/draht" })}\n`,
	);
	const time = at(modifiedAt);
	utimesSync(path, time, time);
}

describe("a Durable session in the history", () => {
	test("is a row with its header's id, cwd and time, the header's path, and the draht-durable harness", () => {
		durableSession("d-1", { cwd: "/work/project" });

		const { rows } = new HistoryIndex(sessionsDir, { durableDir }).enumerate();

		expect(rows).toHaveLength(1);
		expect(rows[0]).toMatchObject({
			id: "d-1",
			cwd: "/work/project",
			startedAt: "2026-12-01T00:00:00.000Z",
			path: join(durableDir, `d-1${DURABLE_HEADER_SUFFIX}`),
			harness: DURABLE_HARNESS_ID,
		});
	});

	test("sorts among draht sessions by the later of its header's and its store's mtime", () => {
		drahtSession("draht-old", 10);
		drahtSession("draht-new", 30);
		durableSession("d-1", { headerAt: 5, storeAt: 20 });

		const { rows } = new HistoryIndex(sessionsDir, { durableDir }).enumerate();

		expect(rows.map((row) => row.id)).toEqual(["draht-new", "d-1", "draht-old"]);
		expect(rows.find((row) => row.id === "draht-new")?.harness).toBeUndefined();
	});

	test("is not listed without its store, or when its header names another id", () => {
		durableSession("gone", { store: false });
		durableSession("renamed", { headerId: "someone-else" });
		durableSession("unlisted", { header: false });
		durableSession("kept", {});

		const { rows, counters } = new HistoryIndex(sessionsDir, { durableDir }).enumerate();

		expect(rows.map((row) => row.id)).toEqual(["kept"]);
		expect(counters.nonSessionFiles).toBe(2);
	});

	test("is not looked for when the index is given no Durable directory", () => {
		durableSession("d-1", {});
		expect(new HistoryIndex(sessionsDir).enumerate().rows).toEqual([]);
	});

	test("is listed when the machine has no draht sessions directory at all", () => {
		durableSession("d-1", {});
		expect(new HistoryIndex(join(agentDir, "absent"), { durableDir }).enumerate().rows.map((row) => row.id)).toEqual([
			"d-1",
		]);
	});
});

describe("the per-file budget holds for Durable headers", () => {
	test("each costs at most one open, one page and two stats, and a second enumeration opens nothing", () => {
		for (let index = 0; index < 20; index++) durableSession(`d-${index}`, { storeAt: index });
		const index = new HistoryIndex(sessionsDir, { durableDir });

		const cold = index.enumerate().counters;
		expect(cold.filesSeen).toBe(20);
		expect(cold.headerReads).toBe(20);
		expect(cold.fileStats).toBe(40);
		expect(cold.maxFileBytesRead).toBeLessThanOrEqual(HISTORY_HEADER_READ_BYTES);
		expect(cold.directoriesRead).toBe(1);

		const warm = index.enumerate().counters;
		expect(warm.headerReads).toBe(0);
		expect(warm.bytesRead).toBe(0);
		expect(warm.directoriesRead).toBe(0);
		expect(warm.fileStats).toBe(40);
	});

	test("a store touched since the last enumeration moves its session up without its header being read again", () => {
		durableSession("a", { storeAt: 10 });
		durableSession("b", { storeAt: 20 });
		const index = new HistoryIndex(sessionsDir, { durableDir });
		expect(index.enumerate().rows.map((row) => row.id)).toEqual(["b", "a"]);

		const later = at(30);
		utimesSync(join(durableDir, "a.sqlite"), later, later);
		const { rows, counters } = index.enumerate();

		expect(rows.map((row) => row.id)).toEqual(["a", "b"]);
		expect(counters.headerReads).toBe(0);
	});
});
