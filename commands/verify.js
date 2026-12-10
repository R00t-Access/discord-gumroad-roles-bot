'use strict';

const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { verifyLicense, REASON_MESSAGES } = require('../utils/gumroad');
const { checkRoleAccess } = require('../utils/roles');
const { sendLog } = require('../utils/log');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('verify')
    .setDescription('Verify your Gumroad license key and get your role')
    .setDMPermission(false)
    .addStringOption((o) => o.setName('license_key').setDescription('Your Gumroad license key').setRequired(true)),

  async execute(interaction) {
    const { client, guild, user } = interaction;
    const { config, verified } = client;
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    if (!config.gumroadProductId || !config.verifiedRoleId) {
      return interaction.editReply('This bot is not configured yet. Ask an admin to set `gumroadProductId` and `verifiedRoleId`.');
    }

    const member = await guild.members.fetch(user.id);
    const existing = verified.get(guild.id, user.id);
    if (existing && member.roles.cache.has(config.verifiedRoleId)) {
      return interaction.editReply('You are already verified.');
    }

    const access = await checkRoleAccess(guild, config.verifiedRoleId);
    if (!access.ok) return interaction.editReply(`Cannot assign the role: ${access.reason}`);

    const licenseKey = interaction.options.getString('license_key', true).trim();
    const result = await verifyLicense({
      productId: config.gumroadProductId,
      licenseKey,
      incrementUsesCount: config.incrementUsesCount === true,
    });
    if (!result.valid) return interaction.editReply(REASON_MESSAGES[result.reason]);

    const holder = verified.findBySale(guild.id, result.saleId);
    if (holder && holder.userId !== user.id) {
      return interaction.editReply('That license has already been used by another member.');
    }

    await member.roles.add(config.verifiedRoleId, 'Gumroad license verified');
    verified.set(guild.id, user.id, {
      saleId: result.saleId,
      productId: config.gumroadProductId,
      roleId: config.verifiedRoleId,
      at: new Date().toISOString(),
    });
    await sendLog(client, config.logChannelId, {
      title: 'License verified',
      description: `<@${user.id}> was given <@&${config.verifiedRoleId}>.`,
    });
    return interaction.editReply(`Verified! You now have **${access.role.name}**.`);
  },
};
