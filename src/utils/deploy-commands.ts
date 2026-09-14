import { REST, Routes } from 'discord.js';
import { config } from '../config.js';
import { logger } from './logger.js';

import * as pingCommand from '../commands/ping.js';
import * as askCommand from '../commands/ask.js';
import * as indexDocCommand from '../commands/index-doc.js';
import * as listDocsCommand from '../commands/list-docs.js';
import * as statsCommand from '../commands/stats.js';

const commands = [
  pingCommand.data.toJSON(),
  askCommand.data.toJSON(),
  indexDocCommand.data.toJSON(),
  listDocsCommand.data.toJSON(),
  statsCommand.data.toJSON(),
];

export async function deployCommands(): Promise<void> {
  if (!config.DISCORD_TOKEN || !config.DISCORD_CLIENT_ID) {
    logger.error('DISCORD_TOKEN and DISCORD_CLIENT_ID must be set in your .env file to register slash commands.');
    return;
  }

  const rest = new REST().setToken(config.DISCORD_TOKEN);

  try {
    logger.info(`Started refreshing ${commands.length} application (/) commands.`);

    if (config.DISCORD_GUILD_ID) {
      // Guild-specific (instant refresh for development)
      const data = (await rest.put(
        Routes.applicationGuildCommands(config.DISCORD_CLIENT_ID, config.DISCORD_GUILD_ID),
        { body: commands }
      )) as unknown[];
      logger.success(`Successfully registered ${data.length} commands to guild: ${config.DISCORD_GUILD_ID}`);
    } else {
      // Global registration
      const data = (await rest.put(Routes.applicationCommands(config.DISCORD_CLIENT_ID), {
        body: commands,
      })) as unknown[];
      logger.success(`Successfully registered ${data.length} application commands globally.`);
    }
  } catch (error) {
    logger.error('Failed to deploy application commands:', error);
  }
}

// Run directly if called as a script
if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  deployCommands();
}
