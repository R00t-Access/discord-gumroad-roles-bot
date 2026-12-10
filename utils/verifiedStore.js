'use strict';

const fs = require('fs');
const path = require('path');

function load(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return {};
  }
}

class VerifiedStore {
  constructor(filePath) {
    this.filePath = filePath;
    this.data = load(filePath);
  }

  persist() {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2));
  }

  get(guildId, userId) {
    return this.data[guildId]?.[userId] || null;
  }

  findBySale(guildId, saleId) {
    if (!saleId) return null;
    const users = this.data[guildId] || {};
    for (const [userId, record] of Object.entries(users)) {
      if (record.saleId === saleId) return { userId, record };
    }
    return null;
  }

  set(guildId, userId, record) {
    if (!this.data[guildId]) this.data[guildId] = {};
    this.data[guildId][userId] = record;
    this.persist();
    return record;
  }

  remove(guildId, userId) {
    const existing = this.get(guildId, userId);
    if (!existing) return null;
    delete this.data[guildId][userId];
    this.persist();
    return existing;
  }
}

module.exports = { VerifiedStore };
