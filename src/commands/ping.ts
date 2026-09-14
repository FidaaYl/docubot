import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';

export const data = new SlashCommandBuilder()
  .setName('ping')
  .setDescription('Checks DocuBot latency and gateway connection status');

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  const sent = await interaction.reply({ content: 'Pinging...', fetchReply: true });
  const latency = sent.createdTimestamp - interaction.createdTimestamp;
  const wsPing = interaction.client.ws.ping;

  const embed = new EmbedBuilder()
    .setTitle('🏓 Pong!')
    .setColor(0x5865F2)
    .addFields(
      { name: 'Roundtrip Latency', value: `${latency}ms`, inline: true },
      { name: 'WebSocket Heartbeat', value: `${wsPing}ms`, inline: true },
      { name: 'Uptime', value: `${Math.round(process.uptime())}s`, inline: true }
    )
    .setTimestamp();

  await interaction.editReply({ content: '', embeds: [embed] });
}
