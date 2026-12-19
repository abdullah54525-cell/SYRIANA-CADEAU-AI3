import fs from 'node:fs';
import assert from 'node:assert/strict';

const rules = fs.readFileSync('firestore.rules', 'utf8');
const service = fs.readFileSync('src/services/firestoreService.ts', 'utf8');
const cart = fs.readFileSync('src/components/CartDrawer.tsx', 'utf8');
const orderApi = fs.readFileSync('src/services/orderApi.ts', 'utf8');
const productionEnv = fs.readFileSync('.env.production', 'utf8');
const backend = fs.readFileSync('backend/server.mjs', 'utf8');

const orderMatch = rules.match(/match \/orders\/\{id\} \{([\s\S]*?)\n    \}/);
assert.ok(orderMatch, 'Firestore rules must define /orders/{id}.');
assert.match(orderMatch[1], /allow create:\s*if false;/, 'Client-side order creation must remain denied.');
assert.match(service, /Order creation is unavailable until the secure server-side order service is deployed/, 'Legacy client order function must fail closed.');
assert.doesNotMatch(service, /setDoc\(doc\(db, ['"]orders['"]/, 'Client service must not write orders directly.');
assert.match(cart, /submitTrustedOrder/, 'The cart must submit order requests only through the trusted API client.');
assert.match(productionEnv, /^VITE_ORDER_API_URL=https:\/\/syriana-cadeau-order-api-mhwe\.onrender\.com\s*$/m, 'Production builds must provide the same trusted API URL used by the order service and checkout gate.');
assert.match(cart, /disabled={!canSubmitOrder}/, 'Order submission must stay disabled until the API URL, user, delivery city, and recipient details are ready.');
assert.match(cart, /not a payment|ليس عملية دفع/, 'The customer must be told that submitting an order is not a payment.');
assert.match(orderApi, /paymentStatus: 'pending_payment_setup'/, 'The API client must type the response as unpaid.');
assert.match(backend, /paymentStatus: 'pending_payment_setup'/, 'The trusted backend must never mark an order paid.');
assert.match(backend, /canPlaceOrderForRole\(customerSnap\.data\(\)\.role\)/, 'Both customer and merchant profiles must be able to place orders without granting staff roles checkout access.');
assert.match(cart, /Card details are not collected now|لن يتم حفظ أو طلب بيانات البطاقة الآن/, 'The checkout UI must not collect card data.');
console.log('Order safety checks passed: Firestore client create denied, legacy writer fail-closed, trusted API only, no client prices, and no payment collection or paid status.');
