/**
 * A history row a registry harness recorded (a Durable session) is resumed by that harness, from the registry, under
 * its own id and in its own directory — and never by the daemon's own draht.
 *
 * The spawner is a double: what is under test is which program the resumer asks for, with which id and directory,
 * and what it refuses before asking. `durable-session-resume.e2e.test.ts` runs the real one end to end.
 */

import { afterAll, describe, expect, test } from "bun:test";
import { chmodSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { DURABLE_HARNESS_ID, type HistorySession } from "@draht/geist-core";
import type { GeistConfig } from "@draht/geist-protocol";
import { harnessResumePort } from "../session/harness-resolver.js";
import { V1_SPAWNABLE_HARNESS_IDS } from "../session/session-launcher.js";
import {
	type HarnessResumePort,
	type SessionLaunchRequest,
	SessionResumer,
	type SessionSpawner,
	type SpawnOutcome,
} from "../session/spawn-primitive.js";

const cleanup: string[] = [];
const TEMP_ROOT = realpathSync(tmpdir());

function tempRoot(prefix: string): string {
	const dir = realpathSync(mkdtempSync(join(TEMP_ROOT, prefix)));
	cleanup.push(dir);
	return dir;
}

function program(path: string): string {
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, "#!/bin/sh\nexit 0\n");
	chmodSync(path, 0o755);
	return path;
}

afterAll(() => {
	for (const dir of cleanup) rmSync(dir, { recursive: true, force: true });
});

/** A spawner that records what it is asked to start and starts nothing. */
function recordingSpawner() {
	const launched: SessionLaunchRequest[] = [];
	const resumed: { id: string; path: string; cwd: string }[] = [];
	const spawner: Pick<SessionSpawner, "resume" | "launch"> = {
		async launch(request: SessionLaunchRequest): Promise<SpawnOutcome> {
			launched.push(request);
			return { pid: 4242 };
		},
		async resume(session: { id: string; path: string; cwd: string }): Promise<SpawnOutcome> {
			resumed.push(session);
			return { pid: 4243 };
		},
	};
	return { spawner, launched, resumed };
}

function durableRow(id: string, cwd: string): HistorySession {
	return {
		id,
		cwd,
		startedAt: "2026-12-01T00:00:00.000Z",
		path: `/agent/durable/${id}.session.json`,
		mtimeMs: 0,
		mtimeNs: 0n,
		harness: DURABLE_HARNESS_ID,
	};
}

function resumerFor(rows: HistorySession[], resolveHarness: HarnessResumePort | undefined) {
	const recording = recordingSpawner();
	const agentDir = tempRoot("srh-agent-");
	const resumer = new SessionResumer({
		socketDir: join(agentDir, "sockets"),
		agentDir,
		history: () => rows,
		liveIds: () => [],
		spawner: recording.spawner,
		resolveHarness,
	});
	return { resumer, ...recording };
}

/** A registry declaring the Durable harness as a program under `tools/`, and the roots it is bounded by. */
function registry(options: { approvedRoots?: string[]; withHarness?: boolean } = {}) {
	const base = tempRoot("srh-registry-");
	const cmd = program(join(base, "tools", "draht-durable"));
	const config: GeistConfig = {
		harness: {
			default: "draht",
			agents:
				options.withHarness === false
					? { draht: { cmd } }
					: { draht: { cmd }, [DURABLE_HARNESS_ID]: { cmd, credentialEnv: ["ANTHROPIC_API_KEY"] } },
		},
		projects: {},
		...(options.approvedRoots === undefined ? {} : { approvedRoots: options.approvedRoots }),
	};
	const port = harnessResumePort({ registry: () => config, spawnableHarnessIds: V1_SPAWNABLE_HARNESS_IDS });
	return { cmd, port };
}

describe("resuming a Durable session", () => {
	test("launches the registry's harness under the session's own id, in the directory it ran in", async () => {
		const project = tempRoot("srh-project-");
		const { cmd, port } = registry();
		const { resumer, launched, resumed } = resumerFor([durableRow("d-1", project)], port);

		expect(await resumer.resume("d-1")).toEqual({ code: "resumed", message: "the session is live again" });

		expect(resumed).toEqual([]);
		expect(launched).toEqual([
			{
				sessionId: "d-1",
				executable: cmd,
				leadingArgs: [],
				projectRoot: project,
				credentialEnv: ["ANTHROPIC_API_KEY"],
			},
		]);
	});

	test("is refused, and starts nothing, on a daemon with no registry", async () => {
		const project = tempRoot("srh-project-");
		const { resumer, launched, resumed } = resumerFor([durableRow("d-1", project)], undefined);

		const outcome = await resumer.resume("d-1");

		expect(outcome.code).toBe("refused");
		expect(outcome.message).toContain(`"${DURABLE_HARNESS_ID}" harness`);
		expect(launched).toEqual([]);
		expect(resumed).toEqual([]);
	});

	test("is cwd_missing when its directory is gone, before the registry is read", async () => {
		const gone = join(tempRoot("srh-gone-"), "moved-away");
		let asked = 0;
		const { resumer, launched } = resumerFor([durableRow("d-1", gone)], () => {
			asked++;
			throw new Error("the registry must not be read for a session whose directory is gone");
		});

		expect((await resumer.resume("d-1")).code).toBe("cwd_missing");
		expect(asked).toBe(0);
		expect(launched).toEqual([]);
	});

	test("is refused in a directory outside the registry's approved roots", async () => {
		const project = tempRoot("srh-project-");
		const { port } = registry({ approvedRoots: [tempRoot("srh-elsewhere-")] });
		const { resumer, launched } = resumerFor([durableRow("d-1", project)], port);

		const outcome = await resumer.resume("d-1");

		expect(outcome.code).toBe("refused");
		expect(outcome.message).toContain("not inside an approved root");
		expect(launched).toEqual([]);
	});

	test("is refused when the registry does not declare the harness", async () => {
		const project = tempRoot("srh-project-");
		const { port } = registry({ withHarness: false });
		const { resumer, launched } = resumerFor([durableRow("d-1", project)], port);

		const outcome = await resumer.resume("d-1");

		expect(outcome.code).toBe("refused");
		expect(outcome.message).toContain(`no harness "${DURABLE_HARNESS_ID}"`);
		expect(launched).toEqual([]);
	});
});

describe("resuming a draht session next to Durable ones", () => {
	test("still starts the daemon's own draht on the session file", async () => {
		const project = tempRoot("srh-project-");
		const { port } = registry();
		const draht: HistorySession = {
			id: "draht-1",
			cwd: project,
			startedAt: "2026-12-01T00:00:00.000Z",
			path: "/agent/sessions/--p--/x_draht-1.jsonl",
			mtimeMs: 0,
			mtimeNs: 0n,
		};
		const { resumer, launched, resumed } = resumerFor([draht, durableRow("d-1", project)], port);

		expect((await resumer.resume("draht-1")).code).toBe("resumed");

		expect(resumed).toEqual([{ id: "draht-1", path: draht.path, cwd: project }]);
		expect(launched).toEqual([]);
	});
});
