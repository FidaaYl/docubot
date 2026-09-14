import { ButtonInteraction } from 'discord.js';
import { VectorStore } from '../rag/vectorStore.js';
import { logger } from '../utils/logger.js';

export async function handleFeedback(
  interaction: ButtonInteraction,
  vectorStore: VectorStore,
  queryId: string,
  rating: 'helpful' | 'unhelpful'
): Promise<void> {
  try {
    vectorStore.recordFeedback(queryId, rating);

    const message =
      rating === 'helpful'
        ? ' Glad this helped you! Thank you for the feedback.'
        : ' Thanks for letting us know! If you still need help, feel free to click **Escalate to Staff**.';

    await interaction.reply({
      content: message,
      ephemeral: true,
    });

    logger.info(`Recorded rating "${rating}" for query ${queryId} by user ${interaction.user.tag}`);
  } catch (err) {
    logger.error(`Error recording feedback for query ${queryId}:`, err);
    await interaction.reply({
      content: 'Could not record feedback at this time.',
      ephemeral: true,
    });
  }
}
