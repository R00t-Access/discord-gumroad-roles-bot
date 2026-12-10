'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { VerifiedStore } = require('../utils/verifiedStore');

function tmpFile() {
  return path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'gr-lite-')), 'verified.json');
}

describe('VerifiedStore', () => {
  it('persists guild → user → record and reloads it', () => {
    const file = tmpFile();
    const store = new VerifiedStore(file);
    store.set('g1', 'u1', { saleId: 's1', productId: 'p1', roleId: 'r1', at: 'now' });
    const reloaded = new VerifiedStore(file);
    assert.equal(reloaded.get('g1', 'u1').saleId, 's1');
    assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync(file, 'utf8')).g1), ['u1']);
  });

  it('finds a holder by sale id and removes records', () => {
    const store = new VerifiedStore(tmpFile());
    store.set('g1', 'u1', { saleId: 's1', productId: 'p1', roleId: 'r1', at: 'now' });
    assert.equal(store.findBySale('g1', 's1').userId, 'u1');
    assert.equal(store.findBySale('g2', 's1'), null);
    assert.equal(store.remove('g1', 'u1').roleId, 'r1');
    assert.equal(store.remove('g1', 'u1'), null);
    assert.equal(store.get('g1', 'u1'), null);
  });

  it('starts empty when the file is missing or corrupt', () => {
    const file = tmpFile();
    fs.writeFileSync(file, '{not json');
    assert.equal(new VerifiedStore(file).get('g', 'u'), null);
  });
});
