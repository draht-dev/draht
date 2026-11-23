import * as path from "node:path";
import type { Channel, ChannelConfig } from "../types.ts";
import { CommandChannel } from "./command.ts";
import { FileChannel } from "./file.ts";
import { SlackChannel } from "./slack.ts";
import { TelegramChannel } from "./telegram.ts";

export { parseCommand } from "./text.ts";

function secret(config: ChannelConfig, env: NodeJS.ProcessEnv): string {
	if (!config.secretEnv) throw new Error(`channel ${config.id}: secretEnv is required for type ${config.type}`);
	const value = env[config.secretEnv];
	if (!value) throw new Error(`channel ${config.id}: environment variable ${config.secretEnv} is not set`);
	return value;
}

/**
 * `baseDir` resolves relative file paths and is the working directory of command channels.
 * `offsetPath` maps a channel id to its Telegram offset file, which must live outside the state dir (callers pass
 * `(id) => offsetFile(paths, id)` from queue.ts).
 */
export function createChannels(
	configs: ChannelConfig[],
	env: NodeJS.ProcessEnv,
	baseDir: string = process.cwd(),
	offsetPath: (channelId: string) => string = (id) => path.join(baseDir, `telegram-${id}.offset`),
): Channel[] {
	return configs.map((config): Channel => {
		switch (config.type) {
			case "file":
				if (!config.path) throw new Error(`channel ${config.id}: path is required for type file`);
				return new FileChannel(config, path.resolve(baseDir, config.path));
			case "command":
				if (!config.argv || config.argv.length === 0)
					throw new Error(`channel ${config.id}: argv is required for type command`);
				return new CommandChannel(config, config.argv, baseDir);
			case "telegram": {
				if (!config.chatId) throw new Error(`channel ${config.id}: chatId is required for type telegram`);
				return new TelegramChannel(config, {
					token: secret(config, env),
					chatId: String(config.chatId),
					offsetFile: offsetPath(config.id),
				});
			}
			case "slack-webhook":
				return new SlackChannel(config, secret(config, env));
			default:
				throw new Error(`channel ${(config as ChannelConfig).id}: unknown type ${(config as ChannelConfig).type}`);
		}
	});
}
