import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { VectorStore } from '../rag/vectorStore.js';

export const data = new SlashCommandBuilder()
  .setName('docubot-stats')
  .setDescription('View support deflection metrics and community query analytics');

export async function execute(
  interaction: ChatInputCommandInteraction,
  context: { vectorStore: VectorStore }
): Promise<void> {
  const stats = context.vectorStore.getStats();

  const embed = new EmbedBuilder()
    .setTitle('📊 DocuBot Community Support Analytics')
    .setColor(0x5865F2)
    .setDescription('Real-time self-serve support deflection performance metrics.')
    .addFields(
      { name: 'Total Questions Answered', value: `**${stats.totalQueries}**`, inline: true },
      { name: 'Deflection Rate', value: `**${stats.deflectionRate}%**`, inline: true },
      { name: 'Human Escalations', value: `**${stats.escalatedCount}**`, inline: true },
      { name: '👍 Helpful Ratings', value: `${stats.helpfulCount}`, inline: true },
      { name: '👎 Unhelpful Ratings', value: `${stats.unhelpfulCount}`, inline: true },
      {
        name: 'Estimated Hours Saved',
        value: `~**${(stats.deflectedCount * 0.15).toFixed(1)}** hrs`,
        inline: true,
      }
    )
    .setFooter({ text: 'DocuBot Self-Serve Intelligence' })
    .setTimestamp();

  await interaction.reply({ embeds: [embed] });
}
