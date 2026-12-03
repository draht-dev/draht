import { execFileSync } from "node:child_process";
import {
	constants,
	copyFileSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { rollbackTo, runLighthouse, tagDeployment } from "../src/checks.js";
import * as deployGuardian from "../src/index.js";
import { resolveLighthouseCommand } from "../src/lighthouse-command.js";

describe("deploy-guardian checks", () => {
	it("should export module", () => {
		expect(deployGuardian).toBeDefined();
	});
});

describe("deployment command boundaries", () => {
	let directory: string;

	beforeEach(() => {
		directory = mkdtempSync(join(tmpdir(), "draht-deploy-checks-"));
	});

	afterEach(() => {
		vi.unstubAllEnvs();
		rmSync(directory, { recursive: true, force: true });
	});

	function git(...args: string[]): string {
		return execFileSync("git", args, { cwd: directory, encoding: "utf-8", stdio: ["ignore", "pipe", "pipe"] }).trim();
	}

	function initializeRepository(): void {
		git("init", "--initial-branch=main");
		git("-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "--allow-empty", "-m", "fixture");
	}

	it("creates a literal tag without evaluating shell metacharacters", () => {
		initializeRepository();
		const marker = join(directory, "tag-injected");
		const tag = `deploy-safe;touch\${IFS}tag-injected`;

		expect(tagDeployment(directory, tag)).toBe(tag);
		expect(git("tag", "--list")).toBe(tag);
		expect(existsSync(marker)).toBe(false);
	});

	it("cannot turn a tag name into Git options", () => {
		initializeRepository();
		tagDeployment(directory, "deploy-existing");

		expect(() => tagDeployment(directory, "--delete deploy-existing")).toThrow();
		expect(git("tag", "--list")).toBe("deploy-existing");
	});

	it("checks out a literal tag without evaluating shell metacharacters", () => {
		initializeRepository();
		const marker = join(directory, "rollback-injected");
		const tag = `deploy-safe;touch\${IFS}rollback-injected`;
		tagDeployment(directory, tag);
		const expected = git("rev-parse", "HEAD");
		git("-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "--allow-empty", "-m", "later");

		rollbackTo(directory, tag);

		expect(git("rev-parse", "HEAD")).toBe(expected);
		expect(existsSync(marker)).toBe(false);
	});

	it("preserves branch and revision-expression rollback targets", () => {
		initializeRepository();
		const original = git("rev-parse", "HEAD");
		git("-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "--allow-empty", "-m", "later");

		rollbackTo(directory, "HEAD~1");
		expect(git("rev-parse", "HEAD")).toBe(original);
		rollbackTo(directory, "main");
		expect(git("symbolic-ref", "--short", "HEAD")).toBe("main");
		rollbackTo(directory, "-");
		expect(git("rev-parse", "HEAD")).toBe(original);
	});

	it.each(["", "-f", "--force", "--orphan=injected"])(
		"rejects rollback option %j without changing files",
		(target) => {
			initializeRepository();
			const file = join(directory, "work.txt");
			writeFileSync(file, "operator work");

			expect(() => rollbackTo(directory, target)).toThrow("Rollback requires a Git reference");
			expect(readFileSync(file, "utf-8")).toBe("operator work");
			expect(git("symbolic-ref", "--short", "HEAD")).toBe("main");
		},
	);

	it.skipIf(process.platform === "win32")("passes a Lighthouse URL literally without shell expansion", async () => {
		const recording = join(directory, "lighthouse-args.json");
		const marker = join(directory, "lighthouse-injected");
		writeFileSync(
			join(directory, "lighthouse"),
			`#!${process.execPath}\nrequire("node:fs").writeFileSync(${JSON.stringify(recording)}, JSON.stringify(process.argv.slice(2)));\nprocess.stdout.write(JSON.stringify({ categories: { performance: { score: 1 } } }));\n`,
			{ mode: 0o700 },
		);
		vi.stubEnv("PATH", `${directory}:${process.env.PATH ?? ""}`);
		const url = `https://example.invalid/$(touch ${marker})?label="quoted"&next=value`;

		const result = await runLighthouse(url);

		expect(result).toMatchObject({ severity: "pass", message: "performance: 100" });
		expect(JSON.parse(readFileSync(recording, "utf-8"))).toEqual([
			url,
			"--output=json",
			"--chrome-flags=--headless --no-sandbox",
			"--only-categories=performance,accessibility,best-practices,seo",
		]);
		expect(existsSync(marker)).toBe(false);
	});

	it.each(["--help", "file:///etc/passwd", "javascript:alert(1)"])(
		"rejects Lighthouse target %j before starting a process",
		async (url) => {
			vi.stubEnv("PATH", directory);
			const result = await runLighthouse(url);
			expect(result.severity).toBe("warning");
			expect(result.details).toMatch(/Invalid URL|HTTP or HTTPS URL/);
		},
	);

	it("reports a missing Lighthouse executable as a warning", async () => {
		vi.stubEnv("PATH", directory);
		const result = await runLighthouse("https://example.invalid");
		expect(result).toMatchObject({ severity: "warning", message: "Lighthouse not available or failed" });
	});

	it.each(["local", "global"])(
		"runs a Windows npm %s installation without executing its command shim",
		async (scope) => {
			const binDirectory = scope === "local" ? join(directory, "node_modules", ".bin") : directory;
			const packageDirectory = join(directory, "node_modules", "lighthouse");
			const script = join(packageDirectory, "entry.cjs");
			const recording = join(directory, "windows-lighthouse-args.json");
			const nodeDirectory = scope === "local" ? binDirectory : join(directory, "node installation");
			const nodeExecutable = join(nodeDirectory, "node.exe");
			mkdirSync(binDirectory, { recursive: true });
			mkdirSync(packageDirectory, { recursive: true });
			mkdirSync(nodeDirectory, { recursive: true });
			copyFileSync(process.execPath, nodeExecutable, constants.COPYFILE_FICLONE);
			writeFileSync(join(binDirectory, "lighthouse.cmd"), "@echo unsafe shim must never execute\nexit /b 1\n");
			writeFileSync(join(packageDirectory, "package.json"), JSON.stringify({ bin: { lighthouse: "entry.cjs" } }));
			writeFileSync(
				script,
				`require("node:fs").writeFileSync(${JSON.stringify(recording)}, JSON.stringify(process.argv.slice(2)));\nprocess.stdout.write(JSON.stringify({ categories: { performance: { score: 1 } } }));\n`,
			);
			vi.stubEnv("PATH", `"${binDirectory}";"${nodeDirectory}"`);
			const url = 'https://example.invalid/?quoted="&value=%DRAHT_SECRET%&command=$(whoami)';

			const platformDescriptor = Object.getOwnPropertyDescriptor(process, "platform");
			const executableDescriptor = Object.getOwnPropertyDescriptor(process, "execPath");
			try {
				Object.defineProperty(process, "platform", { configurable: true, value: "win32" });
				Object.defineProperty(process, "execPath", { configurable: true, value: join(directory, "draht.exe") });
				expect(resolveLighthouseCommand()).toEqual({ file: nodeExecutable, args: [script] });
				const result = await runLighthouse(url);
				expect(result).toMatchObject({ severity: "pass", message: "performance: 100" });
				expect(JSON.parse(readFileSync(recording, "utf-8"))[0]).toBe(url);
			} finally {
				if (platformDescriptor) Object.defineProperty(process, "platform", platformDescriptor);
				if (executableDescriptor) Object.defineProperty(process, "execPath", executableDescriptor);
			}
		},
	);

	it("refuses an unresolved Windows shim instead of falling back to a shell", () => {
		writeFileSync(join(directory, "lighthouse.cmd"), "@echo unsafe shim\n");
		vi.stubEnv("PATH", directory);
		expect(() => resolveLighthouseCommand("win32")).toThrow("Cannot resolve the installed Lighthouse npm entrypoint");
	});

	it("reports a missing Node interpreter instead of launching the current application", () => {
		const packageDirectory = join(directory, "node_modules", "lighthouse");
		mkdirSync(packageDirectory, { recursive: true });
		writeFileSync(join(directory, "lighthouse.cmd"), "@echo unsafe shim\n");
		writeFileSync(join(packageDirectory, "package.json"), JSON.stringify({ bin: "entry.cjs" }));
		writeFileSync(join(packageDirectory, "entry.cjs"), "process.exit(0);\n");
		vi.stubEnv("PATH", directory);
		expect(() => resolveLighthouseCommand("win32")).toThrow("Lighthouse requires Node.js");
	});
});
