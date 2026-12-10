'use strict';

function evaluateRoleAccess({ botHasManageRoles, botHighestPosition, rolePosition, roleManaged, roleExists = true }) {
  if (!roleExists) return { ok: false, reason: 'The configured role no longer exists.' };
  if (!botHasManageRoles) return { ok: false, reason: 'The bot needs the Manage Roles permission.' };
  if (roleManaged) return { ok: false, reason: 'The configured role is managed by an integration and cannot be assigned.' };
  if (botHighestPosition <= rolePosition) {
    return { ok: false, reason: 'Move the bot\'s role above the role it assigns in Server Settings → Roles.' };
  }
  return { ok: true };
}

async function checkRoleAccess(guild, roleId) {
  const role = await guild.roles.fetch(roleId).catch(() => null);
  const me = guild.members.me || (await guild.members.fetchMe().catch(() => null));
  if (!me) return { ok: false, reason: 'Could not read the bot member in this server.' };
  const result = evaluateRoleAccess({
    roleExists: Boolean(role),
    botHasManageRoles: me.permissions.has('ManageRoles'),
    botHighestPosition: me.roles.highest.position,
    rolePosition: role ? role.position : 0,
    roleManaged: role ? role.managed : false,
  });
  return { ...result, role };
}

module.exports = { evaluateRoleAccess, checkRoleAccess };
