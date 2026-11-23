import * as fs from "node:fs";
import * as path from "node:path";
import type { Channel, ChannelConfig, InboundMessage, OutboundMessage } from "../types.ts";
import { decisionTail, parseCommand } from "./text.ts";

export interface FileChannelOptions {
	/** Inbox poll interval; tests shorten it. */
	pollMs?: number;
}

export class FileChannel implements Channel {
	readonly id: string;
	readonly config: ChannelConfig;
	private readonly dir: string;
	private readonly pollMs: number;

	constructor(config: ChannelConfig, dir: string, opts: FileChannelOptions = {}) {
		this.id = config.id;
		this.config = config;
		this.dir = dir;
		this.pollMs = opts.pollMs ?? 2000;
	}

	async send(msg: OutboundMessage): Promise<void> {
		fs.mkdirSync(this.dir, { recursive: true, mode: 0o700 });
		const stamp = new Date().toISOString().replaceAll(":", "-");
		const tail = decisionTail(msg);
		const content = `# ${msg.title}\n\n${msg.body}\n${tail ? `\n${tail}\n` : ""}`;
		for (let n = 1; ; n++) {
			const name = `${stamp}-${msg.kind}${n === 1 ? "" : `-${n}`}.md`;
			try {
				fs.writeFileSync(path.join(this.dir, name), content, { flag: "wx" });
				return;
			} catch (err) {
				if ((err as NodeJS.ErrnoException).code !== "EEXIST") throw err;
			}
		}
	}

	listen(onMessage: (msg: InboundMessage) => void): () => void {
		const inbox = path.join(this.dir, "inbox");
		fs.mkdirSync(inbox, { recursive: true, mode: 0o700 });
		const uid = process.getuid?.();
		/** Only a regular file owned by this user and not writable by group or others may carry a command. */
		const trusted = (file: string): boolean => {
			const st = fs.lstatSync(file);
			return st.isFile() && (uid === undefined || st.uid === uid) && (st.mode & 0o022) === 0;
		};
		const poll = () => {
			let names: string[];
			try {
				names = fs.readdirSync(inbox).filter((n) => n.endsWith(".txt"));
			} catch {
				return;
			}
			for (const name of names.sort()) {
				const file = path.join(inbox, name);
				try {
					// lstat before any read: opening a FIFO would block the daemon.
					const command = trusted(file)
						? parseCommand(fs.readFileSync(file, "utf8").split(/\r?\n/, 1)[0] ?? "")
						: null;
					// Rename before delivering so a throwing handler cannot replay the same file.
					fs.renameSync(file, `${file.slice(0, -4)}${command ? ".done" : ".rejected"}`);
					if (command) onMessage({ channel: this.id, command });
				} catch (err) {
					process.stderr.write(`factory: file channel ${this.id}: ${name}: ${(err as Error).message}\n`);
				}
			}
		};
		const timer = setInterval(poll, this.pollMs);
		return () => clearInterval(timer);
	}
}
