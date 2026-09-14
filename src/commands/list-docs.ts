import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { VectorStore } from '../rag/vectorStore.js';

export const data = new SlashCommandBuilder()
  .setName('list-docs')
  .setDescription('List all currently indexed documentation sources and chunk counts');

export async function execute(
  interaction: ChatInputCommandInteraction,
  context: { vectorStore: VectorStore }
): Promise<void> {
  const docs = context.vectorStore.listDocuments();

  if (docs.length === 0) {
    await interaction.reply({
      content: '📁 No documentation has been indexed yet. Use `/index-doc` or run `npm run seed` to add documents.',
      ephemeral: true,
    });
    return;
  }

  const totalChunks = docs.reduce((acc, d) => acc + d.chunk_count, 0);

  const embed = new EmbedBuilder()
    .setTitle('📚 Indexed Documentation Library')
    .setColor(0x5865F2)
    .setDescription(`Currently maintaining **${docs.length}** document collections (**${totalChunks}** total chunks).`)
    .setTimestamp();

  for (const doc of docs.slice(0, 10)) {
    embed.addFields({
      name: doc.title,
      value: `• Source: \`${doc.source}\`\n• Chunks: **${doc.chunk_count}**\n• Updated: <t:${Math.floor(new Date(doc.updated_at).getTime() / 1000)}:R>`,
      inline: false,
    });
  }

  if (docs.length > 10) {
    embed.setFooter({ text: `Showing 10 of ${docs.length} documents` });
  }

  await interaction.reply({ embeds: [embed] });
}
