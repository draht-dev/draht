import { execFileSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import type { FactoryPaths } from "../src/state.ts";
import { initFactory } from "../src/state.ts";

export function tempDir(): string {
	return fs.mkdtempSync(path.join(os.tmpdir(), "factory-"));
}

export function tempRepo(): string {
	const repo = tempDir();
	execFileSync("git", ["init", "-b", "main"], { cwd: repo });
	execFileSync("git", ["config", "user.email", "t@example.com"], { cwd: repo });
	execFileSync("git", ["config", "user.name", "t"], { cwd: repo });
	fs.writeFileSync(path.join(repo, "a.txt"), "a");
	execFileSync("git", ["add", "a.txt"], { cwd: repo });
	execFileSync("git", ["commit", "-m", "init"], { cwd: repo });
	return repo;
}

export async function tempFactory(): Promise<FactoryPaths> {
	return initFactory(tempRepo(), { spec: "# spec\n" });
}
