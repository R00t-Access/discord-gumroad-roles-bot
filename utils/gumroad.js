'use strict';

const VERIFY_URL = 'https://api.gumroad.com/v2/licenses/verify';

const REASON_MESSAGES = {
  invalid: 'That license key is not valid for this product.',
  refunded: 'That purchase was refunded, so the license is no longer valid.',
  disputed: 'That purchase was disputed or charged back, so the license is no longer valid.',
  subscription_ended: 'The membership for that license has ended or was cancelled.',
  error: 'Could not reach Gumroad to check that license. Try again in a minute.',
};

function evaluateVerifyResponse(status, body) {
  if (status === 404) return { valid: false, reason: 'invalid' };
  if (status !== 200 || !body || typeof body !== 'object') return { valid: false, reason: 'error' };
  if (body.success !== true) return { valid: false, reason: 'invalid' };

  const purchase = body.purchase || {};
  if (purchase.refunded === true) return { valid: false, reason: 'refunded' };
  if (purchase.disputed === true || purchase.chargebacked === true) return { valid: false, reason: 'disputed' };
  if (purchase.subscription_ended_at || purchase.subscription_cancelled_at || purchase.subscription_failed_at) {
    return { valid: false, reason: 'subscription_ended' };
  }
  return {
    valid: true,
    reason: 'ok',
    saleId: purchase.sale_id || purchase.id || null,
    productId: purchase.product_id || null,
  };
}

async function verifyLicense({
  productId,
  licenseKey,
  incrementUsesCount = false,
  fetchImpl = globalThis.fetch,
  timeoutMs = 10000,
}) {
  const body = new URLSearchParams({
    product_id: productId,
    license_key: licenseKey,
    increment_uses_count: incrementUsesCount ? 'true' : 'false',
  });
  try {
    const res = await fetchImpl(VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
      signal: AbortSignal.timeout(timeoutMs),
    });
    const json = await res.json().catch(() => null);
    return evaluateVerifyResponse(res.status, json);
  } catch {
    return { valid: false, reason: 'error' };
  }
}

module.exports = { VERIFY_URL, REASON_MESSAGES, evaluateVerifyResponse, verifyLicense };
