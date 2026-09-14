import { Message, ChannelType, ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from 'discord.js';
import crypto from 'crypto';
import { IEmbedder } from '../rag/embedder.js';
import { VectorStore } from '../rag/vectorStore.js';
import { AnswerGenerator } from '../rag/generator.js';
import { logger } from '../utils/logger.js';

export async function onMessageCreate(
  message: Message,
  context: {
    embedder: IEmbedder;
    vectorStore: VectorStore;
    generator: AnswerGenerator;
  }
): Promise<void> {
  // Ignore messages from bots or outside guilds
  if (message.author.bot || !message.guild) return;

  const clientUser = message.client.user;
  if (!clientUser) return;

  // Check if bot was mentioned
  const isMentioned = message.mentions.has(clientUser, { ignoreRoles: true, ignoreEveryone: true });
  if (!isMentioned) return;

  // Strip mention from text
  const cleanQuery = message.content
    .replace(new RegExp(`<@!?${clientUser.id}>`, 'g'), '')
    .trim();

  if (cleanQuery.length < 3) {
    await message.reply('👋 Hi! Ask me any question about our documentation or use `/ask <your question>`.');
    return;
  }

  const queryId = crypto.randomUUID().substring(0, 8);

  try {
    // Send typing indicator
    if ('sendTyping' in message.channel) {
      await message.channel.sendTyping();
    }

    const queryVector = await context.embedder.embedQuery(cleanQuery);
    const searchResults = context.vectorStore.search(queryVector, 3);
    const result = await context.generator.generateAnswer(cleanQuery, searchResults);

    context.vectorStore.logQuery(
      queryId,
      message.author.id,
      cleanQuery,
      result.answer,
      result.sources,
      false
    );

    const embed = new EmbedBuilder()
      .setTitle(`💡 Support Answer: ${cleanQuery.length > 50 ? cleanQuery.substring(0, 47) + '...' : cleanQuery}`)
      .setColor(result.canAnswer ? 0x5865F2 : 0xFEE75C)
      .setDescription(result.answer)
      .setFooter({ text: `Query ID: ${queryId} • Confidence: ${Math.round(result.confidence * 100)}%` })
      .setTimestamp();

    if (result.sources.length > 0) {
      const sourcesText = result.sources
        .map((s, idx) => `**${idx + 1}.** \`${s.title}\` > *${s.section}*`)
        .join('\n');
      embed.addFields({ name: '📚 Sources Consulted', value: sourcesText });
    }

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

    await message.reply({
      embeds: [embed],
      components: [row],
    });

    logger.info(`Answered mention query "${cleanQuery}" (ID: ${queryId}) from ${message.author.tag}`);
  } catch (err) {
    logger.error('Failed to answer mention message:', err);
    await message.reply('❌ Sorry, I encountered an error while consulting documentation.');
  }
}
