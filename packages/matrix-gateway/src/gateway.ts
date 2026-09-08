import { isAuthorizedMention, stripMention, toSafeSessionId, type MatrixMentionPolicy, type MatrixMessage } from "./routing.ts";

export interface CodingAgentRunner {
	run(input: { sessionId: string; prompt: string }): Promise<string>;
}

export interface MatrixReplySink {
	reply(input: { roomId: string; threadRootId?: string; body: string }): Promise<void>;
}

export class DrahtMatrixGateway {
	private readonly processedEventIds = new Set<string>();

	public constructor(
		private readonly policy: MatrixMentionPolicy,
		private readonly dependencies: CodingAgentRunner & MatrixReplySink,
	) {}

	public async handle(message: MatrixMessage): Promise<void> {
		if (this.processedEventIds.has(message.eventId) || !isAuthorizedMention(message, this.policy)) return;
		this.processedEventIds.add(message.eventId);
		const prompt = stripMention(message.body, this.policy.botMention);
		if (!prompt) return;

		const body = await this.dependencies.run({
			sessionId: toSafeSessionId(message.roomId, message.threadRootId),
			prompt,
		});
		await this.dependencies.reply({ roomId: message.roomId, threadRootId: message.threadRootId, body });
	}
}
