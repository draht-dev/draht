import type { Decision, InboundCommand, OutboundMessage } from "../types.ts";

/** Shared text syntax: /decide <id> <option> [note], /reverse <id> [note], /pause, /resume, /run, /status, /decisions */
export function parseCommand(text: string): InboundCommand | null {
	const trimmed = text.trim();
	const m = /^(\S+)(?:\s+([\s\S]*))?$/.exec(trimmed);
	if (!m) return null;
	const word = m[1].replace(/@\S*$/, "").toLowerCase();
	const rest = (m[2] ?? "").trim();
	switch (word) {
		case "/pause":
			return rest === "" ? { type: "pause" } : null;
		case "/resume":
			return rest === "" ? { type: "resume" } : null;
		case "/run":
			return rest === "" ? { type: "run-now" } : null;
		case "/status":
			return rest === "" ? { type: "status" } : null;
		case "/decisions":
			return rest === "" ? { type: "decisions" } : null;
		case "/decide": {
			const dm = /^(\S+)\s+(\S+)(?:\s+([\s\S]*))?$/.exec(rest);
			if (!dm) return null;
			const note = dm[3]?.trim();
			return note
				? { type: "answer", decision: dm[1], option: dm[2], note }
				: { type: "answer", decision: dm[1], option: dm[2] };
		}
		case "/reverse": {
			const rm = /^(\S+)(?:\s+([\s\S]*))?$/.exec(rest);
			if (!rm) return null;
			const note = rm[2]?.trim();
			return note ? { type: "reverse", decision: rm[1], note } : { type: "reverse", decision: rm[1] };
		}
		default:
			return null;
	}
}

/** Options and reply syntax appended to decision messages; empty for other kinds. */
export function decisionTail(msg: OutboundMessage): string {
	if (msg.kind !== "decision" || !msg.decision) return "";
	const d = msg.decision;
	const options = d.options.map((o) => `- ${o.id}: ${o.label}${o.id === d.recommendation ? " (recommended)" : ""}`);
	return `Options:\n${options.join("\n")}\n\nReply: /decide ${d.id} <option> [note]`;
}

/** Plain text rendering used by chat channels. */
export function renderText(msg: OutboundMessage): string {
	const head = msg.body ? `${msg.title}\n\n${msg.body}` : msg.title;
	const tail = decisionTail(msg);
	return tail ? `${head}\n\n${tail}` : head;
}

/** Seconds since the epoch of a decision's creation: part of every button, so a button cannot answer a reused id. */
export function decisionStamp(d: Pick<Decision, "createdAt">): number {
	return Math.floor(Date.parse(d.createdAt) / 1000);
}

/** An answer that carries the creation stamp of the decision it was offered for; the hub verifies it. */
export type StampedAnswer = Extract<InboundCommand, { type: "answer" }> & { createdAt?: number };
