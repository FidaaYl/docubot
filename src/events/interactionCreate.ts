import { Interaction } from 'discord.js';
import { IEmbedder } from '../rag/embedder.js';
import { VectorStore } from '../rag/vectorStore.js';
import { AnswerGenerator } from '../rag/generator.js';
import { handleEscalation } from '../support/escalation.js';
import { handleFeedback } from '../support/feedback.js';
import { logger } from '../utils/logger.js';

// Import commands
import * as pingCommand from '../commands/ping.js';
import * as askCommand from '../commands/ask.js';
import * as indexDocCommand from '../commands/index-doc.js';
import * as listDocsCommand from '../commands/list-docs.js';
import * as statsCommand from '../commands/stats.js';

export async function onInteractionCreate(
  interaction: Interaction,
  context: {
    embedder: IEmbedder;
    vectorStore: VectorStore;
    generator: AnswerGenerator;
  }
): Promise<void> {
  // 1. Handle Slash Commands
  if (interaction.isChatInputCommand()) {
    const { commandName } = interaction;

    try {
      if (commandName === 'ping') {
        await pingCommand.execute(interaction);
      } else if (commandName === 'ask') {
        await askCommand.execute(interaction, context);
      } else if (commandName === 'index-doc') {
        await indexDocCommand.execute(interaction, context);
      } else if (commandName === 'list-docs') {
        await listDocsCommand.execute(interaction, context);
      } else if (commandName === 'docubot-stats') {
        await statsCommand.execute(interaction, context);
      }
    } catch (err) {
      logger.error(`Error executing command /${commandName}:`, err);
      const reply = { content: '❌ There was an error while executing this command!', ephemeral: true };
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(reply);
      } else {
        await interaction.reply(reply);
      }
    }
    return;
  }

  // 2. Handle Button Interactions
  if (interaction.isButton()) {
    const customId = interaction.customId;

    if (customId.startsWith('feedback_helpful:')) {
      const queryId = customId.split(':')[1];
      await handleFeedback(interaction, context.vectorStore, queryId, 'helpful');
    } else if (customId.startsWith('feedback_unhelpful:')) {
      const queryId = customId.split(':')[1];
      await handleFeedback(interaction, context.vectorStore, queryId, 'unhelpful');
    } else if (customId.startsWith('escalate:')) {
      const queryId = customId.split(':')[1];
      // Retrieve the original question from message embed title or database
      const embedTitle = interaction.message.embeds[0]?.title || 'Support Request';
      const questionText = embedTitle.replace('💡 Support Answer: ', '');
      await handleEscalation(interaction, context.vectorStore, queryId, questionText);
    }
  }
}
