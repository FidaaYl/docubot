import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  PermissionFlagsBits,
  EmbedBuilder,
} from 'discord.js';
import { IEmbedder } from '../rag/embedder.js';
import { VectorStore } from '../rag/vectorStore.js';
import { chunkDocument } from '../rag/chunker.js';
import { logger } from '../utils/logger.js';

export const data = new SlashCommandBuilder()
  .setName('index-doc')
  .setDescription('Ingest and embed a new documentation entry (Admins only)')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .addStringOption((opt) =>
    opt.setName('title').setDescription('The title of the document or guide').setRequired(true)
  )
  .addStringOption((opt) =>
    opt.setName('content').setDescription('The markdown or plain text documentation content').setRequired(true)
  )
  .addStringOption((opt) =>
    opt.setName('source').setDescription('The source URL or file identifier').setRequired(false)
  );

export async function execute(
  interaction: ChatInputCommandInteraction,
  context: {
    embedder: IEmbedder;
    vectorStore: VectorStore;
  }
): Promise<void> {
  const title = interaction.options.getString('title', true);
  const content = interaction.options.getString('content', true);
  const source = interaction.options.getString('source') || `manual-${title.toLowerCase().replace(/\s+/g, '-')}`;

  await interaction.deferReply({ ephemeral: true });

  try {
    const chunks = chunkDocument(content, title, source);
    if (chunks.length === 0) {
      await interaction.editReply({ content: 'Document was empty or could not be parsed into chunks.' });
      return;
    }

    const embeddings = await context.embedder.embedDocuments(chunks.map((c) => c.content));
    for (let i = 0; i < chunks.length; i++) {
      chunks[i].embedding = embeddings[i];
    }

    context.vectorStore.addChunks(chunks);

    const embed = new EmbedBuilder()
      .setTitle(' Document Successfully Indexed')
      .setColor(0x57F287) // Green
      .addFields(
        { name: 'Document Title', value: title, inline: true },
        { name: 'Source Key', value: `\`${source}\``, inline: true },
        { name: 'Generated Chunks', value: `${chunks.length}`, inline: true }
      )
      .setTimestamp();

    await interaction.editReply({ embeds: [embed] });
    logger.info(`Admin ${interaction.user.tag} indexed manual doc: "${title}" (${chunks.length} chunks)`);
  } catch (err) {
    logger.error('Failed to index document:', err);
    await interaction.editReply({ content: '❌ Failed to index document. Check server logs.' });
  }
}
