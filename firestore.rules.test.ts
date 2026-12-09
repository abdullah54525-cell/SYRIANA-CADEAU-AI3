/**
 * Adversarial "Dirty Dozen" Rules Verification Matrix for Syriana Kado.
 * Designed for @firebase/rules-unit-testing validation against firestore.rules.
 */
export const dirtyDozenCases = [
  {
    name: '1. Role Escalation on Registration',
    path: '/users/user_1',
    operation: 'create',
    auth: { uid: 'user_1', email: 'c@test.com', email_verified: true },
    payload: { role: 'super_admin', assignedGovernorates: ['damascus'] },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '2. Self-Promotion Update',
    path: '/users/user_1',
    operation: 'update',
    auth: { uid: 'user_1', email: 'c@test.com', email_verified: true },
    payload: { role: 'staff', assignedGovernorates: ['damascus'] },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '3. Unverified Email Spoof',
    path: '/payouts/pay_1',
    operation: 'create',
    auth: { uid: 'spoof', email: 'abdullah54525@gmail.com', email_verified: false },
    payload: { amountUsd: 500 },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '4. Auto-Approved Vendor Store',
    path: '/stores/store_1',
    operation: 'create',
    auth: { uid: 'vendor_1', email: 'v@test.com', email_verified: true },
    payload: { ownerId: 'vendor_1', status: 'approved' },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '5. Cross-Governorate Staff Moderation',
    path: '/stores/aleppo_store',
    operation: 'update',
    auth: { uid: 'staff_homs', email: 's@test.com', email_verified: true },
    payload: { status: 'approved' },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '6. Vendor PII Scrape',
    path: '/stores/store_1/private/payout',
    operation: 'get',
    auth: { uid: 'random_customer', email: 'c@test.com', email_verified: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '7. Orphaned / Hijacked Product',
    path: '/products/prod_1',
    operation: 'create',
    auth: { uid: 'attacker', email: 'a@test.com', email_verified: true },
    payload: { storeId: 'victim_store', ownerId: 'attacker' },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '8. Shadow Field Injection on Order',
    path: '/orders/ord_1',
    operation: 'update',
    auth: { uid: 'user_1', email: 'c@test.com', email_verified: true },
    payload: { rating: 5, isRefundedForce: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '9. Post-Delivery Status Tampering',
    path: '/orders/ord_delivered',
    operation: 'update',
    auth: { uid: 'vendor_1', email: 'v@test.com', email_verified: true },
    payload: { status: 'preparing' },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '10. Unscoped Order List Scraping',
    path: '/orders',
    operation: 'list',
    auth: { uid: 'random_customer', email: 'c@test.com', email_verified: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '11. Unauthorized Payout Creation',
    path: '/payouts/pay_2',
    operation: 'create',
    auth: { uid: 'vendor_1', email: 'v@test.com', email_verified: true },
    payload: { storeId: 'store_1', amountUsd: 9999 },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '12. Resource Poisoning via Invalid ID',
    path: '/stores/invalid..id$$$',
    operation: 'create',
    auth: { uid: 'vendor_1', email: 'v@test.com', email_verified: true },
    expected: 'PERMISSION_DENIED'
  }
];
