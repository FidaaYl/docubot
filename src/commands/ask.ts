import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from 'discord.js';
import crypto from 'crypto';
import { IEmbedder } from '../rag/embedder.js';
import { VectorStore } from '../rag/vectorStore.js';
import { AnswerGenerator } from '../rag/generator.js';
import { logger } from '../utils/logger.js';

export const data = new SlashCommandBuilder()
  .setName('ask')
  .setDescription('Ask any question about our documentation and get instant sourced answers')
  .addStringOption((opt) =>
    opt
      .setName('question')
      .setDescription('The technical question or issue you are experiencing')
      .setRequired(true)
  );

export async function execute(
  interaction: ChatInputCommandInteraction,
  context: {
    embedder: IEmbedder;
    vectorStore: VectorStore;
    generator: AnswerGenerator;
  }
): Promise<void> {
  const query = interaction.options.getString('question', true);
  await interaction.deferReply();

  const queryId = crypto.randomUUID().substring(0, 8);

  try {
    // 1. Embed user query
    const queryVector = await context.embedder.embedQuery(query);

    // 2. Retrieve top matching chunks
    const searchResults = context.vectorStore.search(queryVector, 3);

    // 3. Generate grounded answer
    const result = await context.generator.generateAnswer(query, searchResults);

    // 4. Log to database for analytics
    context.vectorStore.logQuery(
      queryId,
      interaction.user.id,
      query,
      result.answer,
      result.sources,
      false
    );

    // 5. Format rich embed
    const embed = new EmbedBuilder()
      .setTitle(`💡 Support Answer: ${query.length > 50 ? query.substring(0, 47) + '...' : query}`)
      .setColor(result.canAnswer ? 0x5865F2 : 0xFEE75C) // Blurple or Yellow
      .setDescription(result.answer)
      .setFooter({ text: `Query ID: ${queryId} • Confidence: ${Math.round(result.confidence * 100)}%` })
      .setTimestamp();

    if (result.sources.length > 0) {
      const sourcesText = result.sources
        .map((s, idx) => `**${idx + 1}.** \`${s.title}\` > *${s.section}* (match: ${Math.round(s.similarity * 100)}%)`)
        .join('\n');
      embed.addFields({ name: '📚 Sources Consulted', value: sourcesText });
    }

    // 6. Action Row with interactive buttons
    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId(`feedback_helpful:${queryId}`)
        .setLabel('Helpful')
        .setEmoji('👍')
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId(`feedback_unhelpful:${queryId}`)
        .setLabel('Not Helpful')
        .setEmoji('👎')
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId(`escalate:${queryId}`)
        .setLabel('Escalate to Staff')
        .setEmoji('🚨')
        .setStyle(ButtonStyle.Danger)
    );

    await interaction.editReply({
      embeds: [embed],
      components: [row],
    });

    logger.info(`Answered query "${query}" (ID: ${queryId}) for user ${interaction.user.tag}`);
  } catch (err) {
    logger.error(`Failed to process /ask query "${query}":`, err);

    await interaction.editReply({
      content: '❌ An error occurred while retrieving information. Please try again or reach out to staff directly.',
    });
  }
}
