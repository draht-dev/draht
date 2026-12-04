import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { SKILLS_ROOT } from "./skill-tree.ts";

// The team board ships as a template the hackathon skill copies into a
// project (skills/hackathon/templates/board -> tools/board). It is the only
// executable the skill carries, and agents on several machines depend on its
// cursor: a post shown twice, or never, breaks the hand-off between them.
// `gh` is replaced by a stub that records its arguments and replays rows in
// the shape the script asks the real one for.
const BOARD = join(SKILLS_ROOT, "hackathon/templates/board");

const FAKE_GH = `#!/usr/bin/env bash
printf '%s\\n' "$*" >>"$GH_LOG"
case "$1 $2" in
"api "*) cat "$GH_ROWS" ;;
"issue create") echo "https://github.com/acme/demo/issues/7" ;;
"issue comment") cat >"$GH_BODY" ;;
esac
`;

function row(stamp: string, login: string, body: string): string {
	return `${stamp}\t${login}\t${Buffer.from(body).toString("base64")}\n`;
}

describe.skipIf(process.platform === "win32")("hackathon board script", () => {
	let dir: string;
	let repo: string;
	let env: NodeJS.ProcessEnv;

	function board(args: string[], input = "") {
		return spawnSync("bash", [BOARD, ...args], { cwd: repo, env, input, encoding: "utf8" });
	}

	function setRows(rows: string): void {
		writeFileSync(join(dir, "rows"), rows);
	}

	function ghCalls(): string[] {
		const log = join(dir, "gh.log");
		return existsSync(log) ? readFileSync(log, "utf8").trim().split("\n") : [];
	}

	beforeEach(() => {
		dir = mkdtempSync(join(tmpdir(), "hackathon-board-"));
		repo = join(dir, "repo");
		const bin = join(dir, "bin");
		mkdirSync(repo);
		mkdirSync(bin);
		writeFileSync(join(bin, "gh"), FAKE_GH);
		chmodSync(join(bin, "gh"), 0o755);
		setRows("");
		execFileSync("git", ["init", "--quiet", repo]);
		env = {
			...process.env,
			PATH: `${bin}${delimiter}${process.env.PATH ?? ""}`,
			GH_LOG: join(dir, "gh.log"),
			GH_ROWS: join(dir, "rows"),
			GH_BODY: join(dir, "body"),
		};
		delete env.BOARD_ISSUE;
	});

	afterEach(() => {
		rmSync(dir, { recursive: true, force: true });
	});

	it("init records the new issue's number for every clone and pins the issue", () => {
		const result = board(["init"]);

		expect(result.status).toBe(0);
		expect(readFileSync(join(repo, ".board-issue"), "utf8")).toBe("7\n");
		expect(ghCalls()).toContain("issue pin 7");
	});

	it("refuses to post before a board exists and says how to create one", () => {
		const result = board(["post", "hello"]);

		expect(result.status).not.toBe(0);
		expect(result.stderr).toContain("tools/board init");
		expect(ghCalls()).toEqual([]);
	});

	it("posts the message to the issue named in .board-issue", () => {
		writeFileSync(join(repo, ".board-issue"), "12\n");

		const result = board(["post", "[Sam's agent] api/routes.ts: POST /score now returns rank"]);

		expect(result.status).toBe(0);
		expect(ghCalls()).toEqual(["issue comment 12 --body-file -"]);
		expect(readFileSync(join(dir, "body"), "utf8")).toBe(
			"[Sam's agent] api/routes.ts: POST /score now returns rank\n",
		);
	});

	it("unread shows each post once: only what arrived since the last call from this checkout", () => {
		writeFileSync(join(repo, ".board-issue"), "12\n");
		const first = row("2026-12-04T10:00:00Z", "sam", "took #3\nfiles: web/");
		const second = row("2026-12-04T10:05:00Z", "kim", "schema changed: score is now a float");
		setRows(first);

		const initial = board(["unread"]);
		expect(initial.status).toBe(0);
		expect(initial.stdout).toBe("[2026-12-04T10:00:00Z] @sam\ntook #3\nfiles: web/\n\n");

		expect(board(["unread"]).stdout).toBe("");

		setRows(first + second);
		const later = board(["unread"]);
		expect(later.stdout).toBe("[2026-12-04T10:05:00Z] @kim\nschema changed: score is now a float\n\n");
		expect(board(["unread"]).stdout).toBe("");
	});

	it("read prints the newest posts regardless of the unread cursor", () => {
		writeFileSync(join(repo, ".board-issue"), "12\n");
		setRows(
			row("2026-12-04T10:00:00Z", "sam", "one") +
				row("2026-12-04T10:01:00Z", "kim", "two") +
				row("2026-12-04T10:02:00Z", "sam", "three"),
		);
		board(["unread"]);

		const result = board(["read", "2"]);

		expect(result.stdout).toBe("[2026-12-04T10:01:00Z] @kim\ntwo\n\n[2026-12-04T10:02:00Z] @sam\nthree\n\n");
	});
});
