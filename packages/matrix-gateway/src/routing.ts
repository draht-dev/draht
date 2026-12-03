import { createHash } from "node:crypto";

export interface MatrixMessage {
	eventId: string;
	roomId: string;
	sender: string;
	body: string;
	threadRootId?: string;
}

export interface MatrixMentionPolicy {
	allowedRooms: Set<string>;
	allowedUsers: Set<string>;
	botMention: string;
}

export function isAuthorizedMention(message: MatrixMessage, policy: MatrixMentionPolicy): boolean {
	return (
		policy.allowedRooms.has(message.roomId) &&
		policy.allowedUsers.has(message.sender) &&
		new RegExp(`(^|\\s)${escapeRegExp(policy.botMention)}(?=\\s|$|[,:;.!?])`, "u").test(message.body)
	);
}

export function stripMention(body: string, botUserId: string): string {
	return body.replace(new RegExp(`(^|\\s)${escapeRegExp(botUserId)}(?=\\s|$|[,:;.!?])`, "u"), " ").trim();
}

export function toSafeSessionId(roomId: string, threadRootId?: string): string {
	return `matrix-${createHash("sha256")
		.update(`${roomId}\u0000${threadRootId ?? ""}`)
		.digest("hex")
		.slice(0, 32)}`;
}

function escapeRegExp(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
