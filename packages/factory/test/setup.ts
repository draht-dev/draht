import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

// Every test file gets its own XDG_STATE_HOME so default worktree paths never land in the real home directory.
process.env.XDG_STATE_HOME = fs.mkdtempSync(path.join(os.tmpdir(), "factory-xdg-"));

// Git must not read the developer's own configuration (signing, hooks path, default branch, templates).
process.env.GIT_CONFIG_GLOBAL = "/dev/null";
process.env.GIT_CONFIG_NOSYSTEM = "1";
