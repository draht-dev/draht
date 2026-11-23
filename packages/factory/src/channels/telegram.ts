import * as fs from "node:fs";
import * as path from "node:path";
import type { Channel, ChannelConfig, InboundMessage, OutboundMessage } from "../types.ts";
import { decisionStamp, parseCommand, renderText, type StampedAnswer } from "./text.ts";

const MAX_CHUNK = 4000;
const MAX_CALLBACK_BYTES = 64;

export interface TelegramOptions {
	token: string;
	chatId: string;
	fetchImpl?: typeof fetch;
	pollTimeoutSec?: number;
	/** Persists the update offset so a restart does not replay commands. */
	offsetFile?: string;
}

interface TelegramUser {
	id?: number | string;
}

interface TelegramUpdate {
	update_id: number;
	message?: {
		text?: string;
		chat?: { id?: number | string };
		from?: TelegramUser;
		forward_origin?: unknown;
		forward_from?: unknown;
		forward_from_chat?: unknown;
		forward_date?: unknown;
	};
	callback_query?: {
		id: string;
		data?: string;
		from?: TelegramUser;
		message?: { chat?: { id?: number | string } };
	};
}

function chunk(text: string): string[] {
	const out: string[] = [];
	let rest = text;
	while (rest.length > MAX_CHUNK) {
		let cut = rest.lastIndexOf("\n", MAX_CHUNK);
		if (cut < MAX_CHUNK / 2) cut = MAX_CHUNK;
		out.push(rest.slice(0, cut));
		rest = rest.slice(cut).replace(/^\n/, "");
	}
	out.push(rest);
	return out;
}

export class TelegramChannel implements Channel {
	readonly id: string;
	readonly config: ChannelConfig;
	private readonly token: string;
	private readonly chatId: string;
	private readonly fetchImpl: typeof fetch;
	private readonly pollTimeoutSec: number;
	private readonly offsetFile: string | undefined;

	constructor(config: ChannelConfig, opts: TelegramOptions) {
		this.id = config.id;
		this.config = config;
		this.token = opts.token;
		this.chatId = opts.chatId;
		this.fetchImpl = opts.fetchImpl ?? fetch;
		this.pollTimeoutSec = opts.pollTimeoutSec ?? 30;
		this.offsetFile = opts.offsetFile;
		if (opts.chatId.startsWith("-") && (config.allowedUserIds ?? []).length === 0) {
			throw new Error(`channel ${config.id}: allowedUserIds is required when chatId is a group`);
		}
	}

	private userAllowed(user: TelegramUser | undefined): boolean {
		const allowed = this.config.allowedUserIds;
		if (!allowed || allowed.length === 0) return true;
		return user?.id !== undefined && allowed.map(String).includes(String(user.id));
	}

	private readOffset(): number {
		if (!this.offsetFile) return 0;
		try {
			const n = Number.parseInt(fs.readFileSync(this.offsetFile, "utf8").trim(), 10);
			return Number.isInteger(n) && n > 0 ? n : 0;
		} catch {
			return 0;
		}
	}

	private writeOffset(offset: number): void {
		if (!this.offsetFile) return;
		try {
			fs.mkdirSync(path.dirname(this.offsetFile), { recursive: true });
			const tmp = `${this.offsetFile}.tmp-${process.pid}`;
			fs.writeFileSync(tmp, String(offset), { mode: 0o600 });
			fs.renameSync(tmp, this.offsetFile);
		} catch (err) {
			process.stderr.write(`factory: telegram ${this.id}: cannot persist offset: ${(err as Error).message}\n`);
		}
	}

	private scrub(text: string): string {
		return text.replaceAll(this.token, "[token]");
	}

	private async call<T>(method: string, body: unknown, signal?: AbortSignal): Promise<T> {
		let res: Response;
		try {
			res = await this.fetchImpl(`https://api.telegram.org/bot${this.token}/${method}`, {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify(body),
				signal,
			});
		} catch (err) {
			if (signal?.aborted) throw err;
			throw new Error(`telegram ${method}: request failed: ${this.scrub((err as Error).message)}`);
		}
		let json: { ok?: boolean; result?: T; description?: string } = {};
		try {
			json = (await res.json()) as typeof json;
		} catch {
			// handled below by the status check
		}
		if (!res.ok || json.ok === false) {
			throw new Error(
				`telegram ${method}: HTTP ${res.status}${json.description ? `: ${this.scrub(json.description)}` : ""}`,
			);
		}
		return json.result as T;
	}

	async send(msg: OutboundMessage): Promise<void> {
		const chunks = chunk(renderText(msg));
		let keyboard: Array<Array<{ text: string; callback_data: string }>> | undefined;
		if (msg.kind === "decision" && msg.decision) {
			const d = msg.decision;
			const buttons = d.options.map((o) => ({
				text: o.label || o.id,
				callback_data: `d:${d.id}:${o.id}:${decisionStamp(d)}`,
			}));
			if (buttons.length > 0 && buttons.every((b) => Buffer.byteLength(b.callback_data) <= MAX_CALLBACK_BYTES)) {
				keyboard = buttons.map((b) => [b]);
			}
		}
		for (const [i, text] of chunks.entries()) {
			const body: Record<string, unknown> = { chat_id: this.chatId, text };
			if (keyboard && i === chunks.length - 1) body.reply_markup = { inline_keyboard: keyboard };
			await this.call("sendMessage", body);
		}
	}

	listen(onMessage: (msg: InboundMessage) => void): () => void {
		const controller = new AbortController();
		const { signal } = controller;
		const sleep = (ms: number) =>
			new Promise<void>((resolve) => {
				const t = setTimeout(resolve, ms);
				signal.addEventListener(
					"abort",
					() => {
						clearTimeout(t);
						resolve();
					},
					{ once: true },
				);
			});
		let botUsername: string | null = null;
		const deliver = (update: TelegramUpdate) => {
			const cb = update.callback_query;
			if (cb) {
				if (String(cb.message?.chat?.id) !== this.chatId || !this.userAllowed(cb.from)) return;
				const m = /^d:([^:]+):(.+):(\d+)$/.exec(cb.data ?? "");
				if (!m) return;
				this.call("answerCallbackQuery", { callback_query_id: cb.id }).catch(() => {});
				const command: StampedAnswer = { type: "answer", decision: m[1], option: m[2], createdAt: Number(m[3]) };
				onMessage({ channel: this.id, command });
				return;
			}
			const msg = update.message;
			if (!msg || msg.chat?.id === undefined || String(msg.chat.id) !== this.chatId || typeof msg.text !== "string")
				return;
			if (!this.userAllowed(msg.from)) return;
			// A forwarded message was written by someone else; it must not act as the owner's command.
			if (msg.forward_origin || msg.forward_from || msg.forward_from_chat || msg.forward_date) return;
			const text = msg.text.trim();
			const suffix = /^\/\S*?@(\S+)/.exec(text)?.[1];
			if (suffix !== undefined && suffix.toLowerCase() !== botUsername?.toLowerCase()) return;
			const command = parseCommand(text);
			if (command) onMessage({ channel: this.id, command });
		};
		const loop = async () => {
			let offset = this.readOffset();
			let backoff = 1000;
			while (!signal.aborted) {
				const pollStarted = Date.now();
				try {
					if (botUsername === null) {
						try {
							botUsername = (await this.call<{ username?: string }>("getMe", {}, signal)).username ?? null;
						} catch (err) {
							if (signal.aborted) return;
							process.stderr.write(
								`factory: telegram ${this.id}: getMe failed, suffixed commands are rejected: ${this.scrub((err as Error).message)}\n`,
							);
						}
					}
					const updates = await this.call<TelegramUpdate[]>(
						"getUpdates",
						{ offset, timeout: this.pollTimeoutSec, allowed_updates: ["message", "callback_query"] },
						signal,
					);
					backoff = 1000;
					// A server or proxy that answers an empty long poll immediately must not turn this into a busy loop.
					if ((updates ?? []).length === 0 && Date.now() - pollStarted < 250) await sleep(1000);
					// Persist before delivering: a crash must lose a command, not replay it.
					for (const update of updates ?? []) offset = Math.max(offset, update.update_id + 1);
					if ((updates ?? []).length > 0) this.writeOffset(offset);
					for (const update of updates ?? []) {
						try {
							deliver(update);
						} catch (err) {
							process.stderr.write(
								`factory: telegram ${this.id}: handler failed: ${this.scrub((err as Error).message)}\n`,
							);
						}
					}
				} catch (err) {
					if (signal.aborted) return;
					process.stderr.write(
						`factory: telegram ${this.id}: poll failed: ${this.scrub((err as Error).message)}\n`,
					);
					await sleep(backoff);
					backoff = Math.min(backoff * 2, 60_000);
				}
			}
		};
		void loop();
		return () => controller.abort();
	}
}
