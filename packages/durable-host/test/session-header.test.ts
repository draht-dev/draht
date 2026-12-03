// The header a served Durable session leaves beside its store, which is what lists it in the gateway's history.
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { SESSION_HEADER_SUFFIX, writeSessionHeader } from "../src/session-header.ts";

let dir: string;
beforeEach(() => {
	dir = mkdtempSync(join(tmpdir(), "dh-header-"));
});
afterEach(() => {
	rmSync(dir, { recursive: true, force: true });
});

describe("writeSessionHeader", () => {
	it("writes one line in the shape of a draht session header", () => {
		const now = new Date("2026-12-02T10:00:00.000Z");
		expect(writeSessionHeader({ dir, sessionId: "s-1", cwd: "/work/project", now })).toBe(true);

		const text = readFileSync(join(dir, `s-1${SESSION_HEADER_SUFFIX}`), "utf8");
		expect(text.endsWith("\n")).toBe(true);
		expect(text.split("\n")).toHaveLength(2);
		expect(JSON.parse(text)).toEqual({
			type: "session",
			id: "s-1",
			timestamp: "2026-12-02T10:00:00.000Z",
			cwd: "/work/project",
		});
	});

	it("keeps the first header when the session is served again from elsewhere", () => {
		writeSessionHeader({ dir, sessionId: "s-1", cwd: "/first", now: new Date("2026-12-01T00:00:00.000Z") });
		expect(writeSessionHeader({ dir, sessionId: "s-1", cwd: "/second" })).toBe(false);

		expect(JSON.parse(readFileSync(join(dir, `s-1${SESSION_HEADER_SUFFIX}`), "utf8"))).toMatchObject({
			cwd: "/first",
			timestamp: "2026-12-01T00:00:00.000Z",
		});
	});

	it("leaves nothing but the header in the store's directory", () => {
		writeSessionHeader({ dir, sessionId: "s-1", cwd: "/a" });
		writeSessionHeader({ dir, sessionId: "s-1", cwd: "/a" });
		expect(readdirSync(dir)).toEqual([`s-1${SESSION_HEADER_SUFFIX}`]);
	});
});
