'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { evaluateRoleAccess } = require('../utils/roles');

const base = { botHasManageRoles: true, botHighestPosition: 10, rolePosition: 3, roleManaged: false };

describe('evaluateRoleAccess', () => {
  it('allows a role below the bot', () => assert.equal(evaluateRoleAccess(base).ok, true));
  it('requires Manage Roles', () => assert.equal(evaluateRoleAccess({ ...base, botHasManageRoles: false }).ok, false));
  it('rejects roles at or above the bot role', () => {
    assert.equal(evaluateRoleAccess({ ...base, rolePosition: 10 }).ok, false);
    assert.equal(evaluateRoleAccess({ ...base, rolePosition: 11 }).ok, false);
  });
  it('rejects managed and missing roles', () => {
    assert.equal(evaluateRoleAccess({ ...base, roleManaged: true }).ok, false);
    assert.equal(evaluateRoleAccess({ ...base, roleExists: false }).ok, false);
  });
});
