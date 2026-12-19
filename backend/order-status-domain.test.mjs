import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidOrderTransition } from './order-status-domain.mjs';

test('merchant order lifecycle allows only forward transitions', () => {
  assert.equal(isValidOrderTransition('pending_merchant', 'accepted'), true);
  assert.equal(isValidOrderTransition('pending_merchant', 'rejected'), true);
  assert.equal(isValidOrderTransition('accepted', 'preparing'), true);
  assert.equal(isValidOrderTransition('preparing', 'out_for_delivery'), true);
  assert.equal(isValidOrderTransition('out_for_delivery', 'delivered'), true);
});

test('merchant order lifecycle rejects skipped, reversed, and terminal transitions', () => {
  assert.equal(isValidOrderTransition('pending_merchant', 'delivered'), false);
  assert.equal(isValidOrderTransition('delivered', 'preparing'), false);
  assert.equal(isValidOrderTransition('rejected', 'accepted'), false);
  assert.equal(isValidOrderTransition('unknown', 'accepted'), false);
});
