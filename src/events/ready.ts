import { Client, ActivityType } from 'discord.js';
import { logger } from '../utils/logger.js';

export function onReady(client: Client): void {
  logger.success(`🚀 DocuBot connected to Discord as ${client.user?.tag}!`);

  client.user?.setPresence({
    activities: [
      {
        name: 'docs | /ask for instant help',
        type: ActivityType.Watching,
      },
    ],
    status: 'online',
  });
}
