'use strict';

const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { sendLog } = require('../utils/log');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('unverify')
    .setDescription('Remove your verified role')
    .setDMPermission(false),

  async execute(interaction) {
    const { client, guild, user } = interaction;
    const { config, verified } = client;
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const record = verified.remove(guild.id, user.id);
    if (!record) return interaction.editReply('You are not verified.');

    const member = await guild.members.fetch(user.id);
    await member.roles.remove(record.roleId, 'Gumroad /unverify').catch((err) => {
      console.error('unverify role removal failed:', err.message);
    });
    await sendLog(client, config.logChannelId, {
      title: 'License unverified',
      description: `<@${user.id}> removed their own role <@&${record.roleId}>.`,
    });
    return interaction.editReply('Your verified role was removed.');
  },
};
