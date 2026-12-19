import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateMerchantCommission, validateOrderInput } from './order-domain.mjs';

test('customers and merchants can place orders, but staff roles cannot', async () => {
  const { canPlaceOrderForRole } = await import('./order-domain.mjs');
  assert.equal(canPlaceOrderForRole('customer'), true);
  assert.equal(canPlaceOrderForRole('merchant'), true);
  assert.equal(canPlaceOrderForRole('owner'), false);
  assert.equal(canPlaceOrderForRole('admin'), false);
  assert.equal(canPlaceOrderForRole('accountant'), false);
  assert.equal(canPlaceOrderForRole(undefined), false);
});

test('commission tiers are calculated server-side with expected boundaries', () => {
  assert.deepEqual(calculateMerchantCommission(100, 0.01), { rate: 0.03, feeUSD: 3, merchantNetUSD: 97 });
  assert.deepEqual(calculateMerchantCommission(150, 0.01), { rate: 0.025, feeUSD: 3.75, merchantNetUSD: 146.25 });
  assert.deepEqual(calculateMerchantCommission(400, 0.01), { rate: 0.02, feeUSD: 8, merchantNetUSD: 392 });
  assert.deepEqual(calculateMerchantCommission(900, 0.01), { rate: 0.01, feeUSD: 9, merchantNetUSD: 891 });
  assert.deepEqual(calculateMerchantCommission(1500, 0.01), { rate: 0.01, feeUSD: 15, merchantNetUSD: 1485 });
});

test('commission above $1,000 fails closed until owner config is supplied', () => {
  assert.throws(() => calculateMerchantCommission(1200, undefined), /OWNER_COMMISSION_RATE_NOT_CONFIGURED/);
});

test('request validator accepts only bounded line items and idempotency key', () => {
  const input = validateOrderInput({
    idempotencyKey: 'client-key-123456789',
    recipientName: 'Test',
    recipientAddress: 'Damascus',
    recipientPhone: '+963900000000',
    governorateId: 'damascus',
    deliveryCity: 'Damascus',
    items: [{ productId: 'prod-1', quantity: 2 }]
  });
  assert.equal(input.items[0].quantity, 2);
  assert.throws(() => validateOrderInput({ ...input, idempotencyKey: 'short', items: [{ productId: 'p', quantity: 999 }] }));
});

test('owner-configured commission rate is bounded', async () => {
  const { validateCommissionRate } = await import('./order-domain.mjs');
  assert.equal(validateCommissionRate(0.015), 0.015);
  assert.throws(() => validateCommissionRate(0.25), /INVALID_COMMISSION_RATE/);
});

test('server canonicalizes Arabic and English Syrian delivery city labels', async () => {
  const { canonicalCity } = await import('./cities.mjs');
  assert.equal(canonicalCity('rif-dimashq', 'جرمانا'), 'jaramana');
  assert.equal(canonicalCity('rif-dimashq', 'Jaramana'), 'jaramana');
  assert.equal(canonicalCity('aleppo', 'حلب'), null);
  assert.equal(canonicalCity('aleppo', 'مدينة حلب (المركز)'), 'aleppo city center');
});
