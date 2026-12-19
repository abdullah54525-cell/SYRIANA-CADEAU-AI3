import fs from 'node:fs';
import assert from 'node:assert/strict';

const service = fs.readFileSync('src/services/firestoreService.ts', 'utf8');
const types = fs.readFileSync('src/types.ts', 'utf8');
const rules = fs.readFileSync('firestore.rules', 'utf8');

assert.match(service, /export async function updateStoreGovernance[\\s\\S]*?where\\('storeId', \\x3d\\x3d, params\\.storeId\\)[\\s\\S]*?storeSuspended: hideProducts[\\s\\S]*?await updateDoc\\(doc\\(db, 'stores', params\\.storeId\\)/,
  'Store approval changes must update product visibility before changing the store approval state.');
assert.match(service, /filter\\(\\(product\\) => product\\.storeSuspended !== true\\)/,
  'Public product subscriptions must exclude products belonging to suspended or non-publishing stores.');
assert.match(types, /storeSuspended\\?: boolean/,
  'StoreProduct must type the separate store visibility flag.');
assert.match(rules, /perm\\('canApproveStores'\\)[\\s\\S]*?request\\.resource\\.data\\.storeSuspended is bool[\\s\\S]*?hasOnly\\(\\['storeSuspended'\\]\\)/,
  'Store approvers may update only the product visibility flag.');
console.log('Store product visibility checks passed.');
