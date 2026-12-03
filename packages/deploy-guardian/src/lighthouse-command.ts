import { existsSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

interface LighthouseCommand {
	file: string;
	args: string[];
}

function packageEntrypoint(directory: string): string | undefined {
	try {
		const manifest: unknown = JSON.parse(readFileSync(join(directory, "package.json"), "utf-8"));
		if (typeof manifest !== "object" || manifest === null || !("bin" in manifest)) return undefined;
		const bin = manifest.bin;
		const entry =
			typeof bin === "string"
				? bin
				: typeof bin === "object" && bin !== null && "lighthouse" in bin
					? bin.lighthouse
					: undefined;
		if (typeof entry !== "string" || entry.length === 0) return undefined;
		const filename = resolve(directory, entry);
		return statSync(filename).isFile() ? filename : undefined;
	} catch {
		return undefined;
	}
}

/** Resolve npm's Windows shim to its JavaScript entrypoint without invoking cmd.exe. */
export function resolveLighthouseCommand(platform: NodeJS.Platform = process.platform): LighthouseCommand {
	if (platform !== "win32") return { file: "lighthouse", args: [] };
	const directories = (process.env.PATH ?? "")
		.split(";")
		.map((entry) => entry.trim().replace(/^"(.*)"$/, "$1"))
		.filter(Boolean);
	for (const directory of directories) {
		const executable = join(directory, "lighthouse.exe");
		if (existsSync(executable)) return { file: executable, args: [] };
		if (!existsSync(join(directory, "lighthouse.cmd"))) continue;
		// npm places local shims in node_modules/.bin and global shims beside
		// node_modules. The installed package's bin metadata chooses the script.
		const script =
			packageEntrypoint(resolve(directory, "..", "lighthouse")) ??
			packageEntrypoint(join(directory, "node_modules", "lighthouse"));
		if (!script) throw new Error("Cannot resolve the installed Lighthouse npm entrypoint from its Windows shim");
		// npm's shim prefers its adjacent node.exe, then searches PATH. The
		// current executable can be a compiled draht binary, not a JS runtime.
		const node = [directory, ...directories].map((candidate) => join(candidate, "node.exe")).find(existsSync);
		if (!node) throw new Error("Lighthouse requires Node.js: install Node.js or add node.exe to PATH");
		return { file: node, args: [script] };
	}
	return { file: "lighthouse", args: [] };
}
