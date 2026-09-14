import { ButtonInteraction, EmbedBuilder, ChannelType, ThreadAutoArchiveDuration } from 'discord.js';
import { config } from '../config.js';
import { VectorStore } from '../rag/vectorStore.js';
import { logger } from '../utils/logger.js';

export async function handleEscalation(
  interaction: ButtonInteraction,
  vectorStore: VectorStore,
  queryId: string,
  userQuery: string
): Promise<void> {
  try {
    vectorStore.recordEscalation(queryId);

    const channel = interaction.channel;
    if (!channel || channel.type === ChannelType.DM) {
      await interaction.reply({
        content: 'Support escalation is only available in server channels.',
        ephemeral: true,
      });
      return;
    }

    const message = interaction.message;
    const sanitizedTopic = userQuery
      .replace(/[^\w\s-]/g, '')
      .trim()
      .substring(0, 30);

    const threadName = `ticket-${interaction.user.username}-${sanitizedTopic || 'support'}`;

    // Create a public thread on the message
    let thread;
    if ('threads' in channel) {
      thread = await channel.threads.create({
        name: threadName,
        autoArchiveDuration: ThreadAutoArchiveDuration.OneDay,
        reason: `Support escalation for user ${interaction.user.tag}`,
      });
    } else if ('startThread' in message) {
      thread = await message.startThread({
        name: threadName,
        autoArchiveDuration: ThreadAutoArchiveDuration.OneDay,
      });
    }

    if (!thread) {
      await interaction.reply({
        content: 'Unable to open a support thread in this channel. Please contact an admin directly.',
        ephemeral: true,
      });
      return;
    }

    // Role mention if configured
    const roleMention = config.SUPPORT_ROLE_ID ? `<@&${config.SUPPORT_ROLE_ID}>` : 'Support Team';

    const ticketEmbed = new EmbedBuilder()
      .setTitle('🚨 Support Ticket Opened')
      .setColor(0xED4245) // Discord Red
      .setDescription(
        `Hello <@${interaction.user.id}>! A team member has been notified and will assist you shortly.\n\n**Original Question:**\n> ${userQuery}`
      )
      .addFields(
        { name: 'Status', value: '🟡 Awaiting Staff Response', inline: true },
        { name: 'User', value: `<@${interaction.user.id}>`, inline: true },
        { name: 'Query ID', value: `\`${queryId}\``, inline: true }
      )
      .setFooter({ text: 'DocuBot Escalation Hub • Type below to add more details' })
      .setTimestamp();

    await thread.send({
      content: `Hey ${roleMention}, <@${interaction.user.id}> needs help!`,
      embeds: [ticketEmbed],
    });

    await interaction.reply({
      content: `✅ Ticket created! Please head over to <#${thread.id}> for human support.`,
      ephemeral: true,
    });

    logger.info(`Escalated query ${queryId} to thread #${thread.name}`);
  } catch (err) {
    logger.error('Failed to handle escalation:', err);
    await interaction.reply({
      content: 'An error occurred while creating your support ticket. Please notify a moderator.',
      ephemeral: true,
    });
  }
}
