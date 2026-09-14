import { Client, GatewayIntentBits } from 'discord.js';
import { config } from './config.js';
import { createEmbedder } from './rag/embedder.js';
import { VectorStore } from './rag/vectorStore.js';
import { AnswerGenerator } from './rag/generator.js';
import { onReady } from './events/ready.js';
import { onInteractionCreate } from './events/interactionCreate.js';
import { onMessageCreate } from './events/messageCreate.js';
import { logger } from './utils/logger.js';
import { deployCommands } from './utils/deploy-commands.js';

async function bootstrap() {
  logger.info('=============================================');
  logger.info('   DocuBot — AI Docs & Support Intelligence  ');
  logger.info('=============================================');

  // 1. Initialize RAG Subsystems
  const vectorStore = new VectorStore(config.DATABASE_PATH);
  const embedder = createEmbedder();
  const generator = new AnswerGenerator();

  const context = {
    vectorStore,
    embedder,
    generator,
  };

  const indexedDocs = vectorStore.listDocuments();
  logger.info(`Loaded vector database with ${indexedDocs.length} active document collections.`);

  if (indexedDocs.length === 0) {
    logger.warn('Vector store is empty! Run "npm run seed" to index sample documentation.');
  }

  // 2. Check Discord Credentials
  if (!config.DISCORD_TOKEN || config.DISCORD_TOKEN === 'your_discord_bot_token_here') {
    logger.warn('DISCORD_TOKEN is missing or not set in .env!');
    logger.info('');
    logger.info('To connect DocuBot to your Discord server:');
    logger.info('1. Copy .env.example to .env');
    logger.info('2. Fill in DISCORD_TOKEN and DISCORD_CLIENT_ID from https://discord.com/developers/applications');
    logger.info('3. Fill in GEMINI_API_KEY from https://aistudio.google.com/');
    logger.info('4. Run "npm run deploy:commands" to register slash commands.');
    logger.info('5. Run "npm run dev" to launch the bot.');
    logger.info('');
    logger.info('In the meantime, you can test the RAG engine offline using: "npm run test:rag"');
    return;
  }

  // 3. Initialize Discord Client
  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent,
    ],
  });

  client.once('ready', async () => {
    onReady(client);
    // Optionally register commands automatically on startup if GUILD_ID is provided
    if (config.DISCORD_GUILD_ID) {
      await deployCommands();
    }
  });

  client.on('interactionCreate', async (interaction) => {
    await onInteractionCreate(interaction, context);
  });

  client.on('messageCreate', async (message) => {
    await onMessageCreate(message, context);
  });

  // Graceful shutdown handling
  const shutdown = () => {
    logger.info('Shutting down DocuBot gracefully...');
    vectorStore.close();
    client.destroy();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  try {
    await client.login(config.DISCORD_TOKEN);
  } catch (err) {
    logger.error('Failed to authenticate with Discord Gateway:', err);
  }
}

bootstrap().catch((err) => {
  logger.error('Fatal initialization error:', err);
  process.exit(1);
});
