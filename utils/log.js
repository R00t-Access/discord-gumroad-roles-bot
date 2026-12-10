'use strict';

const { EmbedBuilder } = require('discord.js');

async function sendLog(client, channelId, { title, description }) {
  if (!channelId) return;
  try {
    const channel = await client.channels.fetch(channelId);
    const embed = new EmbedBuilder()
      .setColor(client.embedColor)
      .setTitle(title)
      .setDescription(description)
      .setTimestamp();
    await channel.send({ embeds: [embed] });
  } catch (err) {
    console.error('log channel post failed:', err.message);
  }
}

module.exports = { sendLog };
