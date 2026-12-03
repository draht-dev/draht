import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import { Hono } from "hono";
import { createSessionRoutes } from "../gateway/routes/sessions";
import { EventBus } from "../session/event-bus";
import { SessionManager } from "../session/session-manager";

const CANARY = "private-input-canary";

describe("session route logging privacy", () => {
	let manager: SessionManager;
	let app: Hono;
	let logs: unknown[][];
	let restoreLog: () => void;

	beforeEach(() => {
		manager = new SessionManager(new EventBus());
		app = new Hono();
		app.route("/sessions", createSessionRoutes(manager));
		logs = [];
		const logger = spyOn(console, "log").mockImplementation((...args: unknown[]) => logs.push(args));
		restoreLog = () => logger.mockRestore();
	});

	afterEach(() => {
		manager.destroyAll();
		restoreLog();
	});

	function expectPrivateLogs(): void {
		expect(logs.length).toBeGreaterThan(0);
		for (const args of logs) {
			for (const value of args) {
				// Error objects can embed the body in their message or stack even when JSON.stringify
				// would hide it. This route only needs scalar metadata for operational diagnostics.
				expect(typeof value).toBe("string");
				expect(String(value)).not.toContain(CANARY);
			}
		}
	}

	test.each([
		{ body: JSON.stringify({ text: CANARY }), status: 409 },
		{ body: JSON.stringify({ credential: CANARY }), status: 400 },
		{ body: JSON.stringify({ text: { credential: CANARY } }), status: 400 },
		{ body: `{ "${CANARY}":`, status: 400 },
	])("does not log a rejected request body: $status", async ({ body, status }) => {
		const session = manager.create();
		const response = await app.request(`/sessions/${session.id}/input`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body,
		});

		expect(response.status).toBe(status);
		expectPrivateLogs();
	});

	test("does not log untrusted session identifiers", async () => {
		const response = await app.request(`/sessions/${CANARY}/input`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ text: "hello" }),
		});

		expect(response.status).toBe(404);
		expectPrivateLogs();
	});

	test("does not log raw content-type headers on session creation", async () => {
		const response = await app.request("/sessions", {
			method: "POST",
			headers: { "Content-Type": `application/json; private=${CANARY}` },
			body: JSON.stringify({ note: CANARY }),
		});

		expect(response.status).toBe(201);
		expectPrivateLogs();
	});
});
