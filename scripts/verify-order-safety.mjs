import fs from 'node:fs';
import assert from 'node:assert/strict';

const rules = fs.readFileSync('firestore.rules', 'utf8');
const service = fs.readFileSync('src/services/firestoreService.ts', 'utf8');
const cart = fs.readFileSync('src/components/CartDrawer.tsx', 'utf8');

const orderMatch = rules.match(/match \/orders\/\{id\} \{([\s\S]*?)\n    \}/);
assert.ok(orderMatch, 'Firestore rules must define /orders/{id}.');
assert.match(orderMatch[1], /allow create:\s*if false;/, 'Client-side order creation must remain denied.');
assert.match(service, /Order creation is unavailable until the secure server-side order service is deployed/, 'Legacy client order function must fail closed.');
assert.doesNotMatch(service, /setDoc\(doc\(db, ['"]orders['"]/, 'Client service must not write orders directly.');
assert.match(cart, /disabled className=.*Online payment is not enabled yet|disabled className=.*الدفع الإلكتروني غير مفعّل حالياً/s, 'Checkout must remain disabled until payment and backend are configured.');
console.log('Order safety checks passed: Firestore create denied, legacy writer fail-closed, no direct client writes, checkout disabled.');
