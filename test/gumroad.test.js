'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { evaluateVerifyResponse, verifyLicense, VERIFY_URL } = require('../utils/gumroad');

const okPurchase = { sale_id: 'sale1', product_id: 'prod1', refunded: false, disputed: false, chargebacked: false };

function mockFetch(status, json, calls = []) {
  return async (url, init) => {
    calls.push({ url, init });
    return { status, json: async () => json };
  };
}

describe('evaluateVerifyResponse', () => {
  it('accepts a clean purchase', () => {
    const r = evaluateVerifyResponse(200, { success: true, purchase: okPurchase });
    assert.equal(r.valid, true);
    assert.equal(r.saleId, 'sale1');
  });

  it('rejects refunded, disputed and chargebacked', () => {
    assert.equal(evaluateVerifyResponse(200, { success: true, purchase: { ...okPurchase, refunded: true } }).reason, 'refunded');
    assert.equal(evaluateVerifyResponse(200, { success: true, purchase: { ...okPurchase, disputed: true } }).reason, 'disputed');
    assert.equal(evaluateVerifyResponse(200, { success: true, purchase: { ...okPurchase, chargebacked: true } }).reason, 'disputed');
  });

  it('rejects ended and failed subscriptions', () => {
    for (const field of ['subscription_ended_at', 'subscription_failed_at']) {
      const r = evaluateVerifyResponse(200, { success: true, purchase: { ...okPurchase, [field]: '2026-01-01T00:00:00Z' } });
      assert.equal(r.reason, 'subscription_ended', field);
    }
  });

  it('treats null subscription timestamps as active', () => {
    const purchase = { ...okPurchase, subscription_ended_at: null, subscription_cancelled_at: null, subscription_failed_at: null };
    assert.equal(evaluateVerifyResponse(200, { success: true, purchase }).valid, true);
  });

  it('accepts a cancelled subscription that has not ended yet', () => {
    const purchase = { ...okPurchase, subscription_cancelled_at: '2026-01-01T00:00:00Z', subscription_ended_at: null, subscription_failed_at: null };
    const r = evaluateVerifyResponse(200, { success: true, purchase });
    assert.equal(r.valid, true);
    assert.equal(r.reason, 'ok');
  });

  it('rejects a cancelled subscription once it has ended or failed', () => {
    for (const field of ['subscription_ended_at', 'subscription_failed_at']) {
      const r = evaluateVerifyResponse(200, { success: true, purchase: { ...okPurchase, subscription_cancelled_at: 'x', [field]: 'y' } });
      assert.equal(r.reason, 'subscription_ended', field);
    }
  });

  it('still rejects a cancelled subscription that was refunded or disputed', () => {
    assert.equal(evaluateVerifyResponse(200, { success: true, purchase: { ...okPurchase, subscription_cancelled_at: 'x', refunded: true } }).reason, 'refunded');
    assert.equal(evaluateVerifyResponse(200, { success: true, purchase: { ...okPurchase, subscription_cancelled_at: 'x', chargebacked: true } }).reason, 'disputed');
  });

  it('maps 404 and success=false to invalid, other statuses to error', () => {
    assert.equal(evaluateVerifyResponse(404, { success: false }).reason, 'invalid');
    assert.equal(evaluateVerifyResponse(200, { success: false }).reason, 'invalid');
    assert.equal(evaluateVerifyResponse(500, null).reason, 'error');
    assert.equal(evaluateVerifyResponse(429, { success: false }).reason, 'error');
  });
});

describe('verifyLicense', () => {
  it('posts product_id, license_key and increment_uses_count=false by default', async () => {
    const calls = [];
    const r = await verifyLicense({
      productId: 'prod1',
      licenseKey: 'KEY-1',
      fetchImpl: mockFetch(200, { success: true, purchase: okPurchase }, calls),
    });
    assert.equal(r.valid, true);
    assert.equal(calls[0].url, VERIFY_URL);
    assert.equal(calls[0].init.method, 'POST');
    const params = calls[0].init.body;
    assert.equal(params.get('product_id'), 'prod1');
    assert.equal(params.get('license_key'), 'KEY-1');
    assert.equal(params.get('increment_uses_count'), 'false');
  });

  it('sends increment_uses_count=true when configured', async () => {
    const calls = [];
    await verifyLicense({ productId: 'p', licenseKey: 'k', incrementUsesCount: true, fetchImpl: mockFetch(200, { success: true, purchase: okPurchase }, calls) });
    assert.equal(calls[0].init.body.get('increment_uses_count'), 'true');
  });

  it('returns error when fetch throws', async () => {
    const r = await verifyLicense({ productId: 'p', licenseKey: 'k', fetchImpl: async () => { throw new Error('down'); } });
    assert.equal(r.reason, 'error');
  });

  it('returns invalid on a 404 response', async () => {
    const r = await verifyLicense({ productId: 'p', licenseKey: 'k', fetchImpl: mockFetch(404, { success: false, message: 'That license does not exist' }) });
    assert.equal(r.reason, 'invalid');
  });
});
