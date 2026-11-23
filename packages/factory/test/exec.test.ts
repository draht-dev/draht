import * as fs from "node:fs";
import * as path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { killSettings, runCommand } from "../src/exec.ts";
import { tmpDir } from "./helpers.ts";

function alive(pid: number): boolean {
	try {
		process.kill(pid, 0);
	} catch {
		return false;
	}
	// A killed orphan may linger as a zombie until its new parent reaps it.
	try {
		return !/^\d+ \(.*\) Z/.test(fs.readFileSync(`/proc/${pid}/stat`, "utf8"));
	} catch {
		return true;
	}
}

afterEach(() => {
	killSettings.termGraceMs = 3000;
	killSettings.forceResolveMs = 5000;
});

describe("runCommand", () => {
	it("reaps background children of a command that exited normally", async () => {
		const dir = tmpDir();
		const res = await runCommand("sleep 30 & echo $! > pid; echo ok", dir, 20000);
		expect(res.exitCode).toBe(0);
		const pid = Number(fs.readFileSync(path.join(dir, "pid"), "utf8"));
		for (let i = 0; i < 20 && alive(pid); i++) await new Promise((r) => setTimeout(r, 50));
		expect(alive(pid)).toBe(false);
	});

	it("kills the process group when the signal aborts", async () => {
		const ctl = new AbortController();
		setTimeout(() => ctl.abort(), 100);
		const started = Date.now();
		const res = await runCommand("sleep 30 & sleep 30", tmpDir(), 20000, undefined, { signal: ctl.signal });
		expect(Date.now() - started).toBeLessThan(5000);
		expect(res.aborted).toBe(true);
		expect(res.exitCode).toBeNull();
		const already = await runCommand("echo never", tmpDir(), 5000, undefined, { signal: ctl.signal });
		expect(already.aborted).toBe(true);
		expect(already.stdout).toBe("");
	});

	it("runs the command behind an argv prefix", async () => {
		const res = await runCommand('echo "$ISO"', tmpDir(), 5000, undefined, { prefix: ["env", "ISO=7"] });
		expect(res.stdout.trim()).toBe("7");
	});

	it("passes env assignments after the prefix, then bash -c", async () => {
		// `env` stands in for sudo: the command sees only what is assigned after the second env.
		const res = await runCommand('echo "$A-$B"', tmpDir(), 5000, undefined, {
			prefix: ["env", "-i", `PATH=${process.env.PATH}`],
			envAssign: ["A=1", "B=two"],
		});
		expect(res.stdout.trim()).toBe("1-two");
	});

	it("sends SIGTERM before SIGKILL so a process can clean up", async () => {
		const dir = tmpDir();
		const marker = path.join(dir, "cleaned");
		const res = await runCommand(`trap 'echo done > ${marker}; exit 0' TERM; sleep 30 & wait`, dir, 300);
		expect(res.timedOut).toBe(true);
		expect(fs.readFileSync(marker, "utf8").trim()).toBe("done");
	});

	it("resolves after the force grace even if a process ignoring SIGTERM keeps writing", async () => {
		killSettings.termGraceMs = 4000;
		killSettings.forceResolveMs = 300;
		const dir = tmpDir();
		const pidFile = path.join(dir, "pid");
		const started = Date.now();
		const res = await runCommand(
			`echo $$ > ${pidFile}; trap '' TERM; while true; do echo x; sleep 0.05; done`,
			dir,
			200,
		);
		expect(res.timedOut).toBe(true);
		expect(Date.now() - started).toBeLessThan(2000);
		const pid = Number(fs.readFileSync(pidFile, "utf8"));
		// The SIGKILL escalation still fires after the result was returned.
		await new Promise((r) => setTimeout(r, 4500));
		expect(alive(pid)).toBe(false);
	}, 15000);

	it("returns promptly when a background process keeps the pipes open", async () => {
		const started = Date.now();
		const res = await runCommand("sleep 30 & echo ok", tmpDir(), 20000);
		expect(Date.now() - started).toBeLessThan(5000);
		expect(res.exitCode).toBe(0);
		expect(res.timedOut).toBe(false);
		expect(res.stdout.trim()).toBe("ok");
	});

	it("still kills the whole process group on timeout", async () => {
		const res = await runCommand("sleep 30 & sleep 30", tmpDir(), 300);
		expect(res.timedOut).toBe(true);
		expect(res.exitCode).toBeNull();
	});

	it("calls onStdoutLine per complete line, including an unterminated last one", async () => {
		const lines: string[] = [];
		const res = await runCommand("printf 'a\\nb\\r\\nc'", tmpDir(), 5000, undefined, {
			onStdoutLine: (l) => lines.push(l),
		});
		expect(lines).toEqual(["a", "b", "c"]);
		expect(res.truncated).toBe(false);
	});

	it("caps retained output and flags truncation without losing lines", async () => {
		const lines: string[] = [];
		const res = await runCommand(
			"head -c 5000 /dev/zero | tr '\\0' 'x'; echo; echo tail",
			tmpDir(),
			5000,
			undefined,
			{
				maxOutputBytes: 100,
				onStdoutLine: (l) => lines.push(l),
			},
		);
		expect(res.truncated).toBe(true);
		expect(res.stdout.length).toBe(100);
		expect(lines.at(-1)).toBe("tail");
	});
});
