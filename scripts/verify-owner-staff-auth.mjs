import fs from 'node:fs';
import assert from 'node:assert/strict';

const source = fs.readFileSync('src/services/firestoreService.ts', 'utf8');
const start = source.indexOf('export async function createStaffAccountByOwner(');
const end = source.indexOf('/** Owner-only reset of administrative access.', start);
assert.ok(start >= 0 && end > start, 'Owner staff provisioning function must exist');
const implementation = source.slice(start, end);

assert.match(implementation, /await auth\.authStateReady\(\)/, 'Wait for Firebase auth restoration');
assert.match(implementation, /await sessionUser\.reload\(\)/, 'Refresh the authenticated owner profile');
assert.match(implementation, /await sessionUser\.getIdToken\(true\)/, 'Refresh the owner ID token');
assert.match(implementation, /isOwnerEmail\(ownerUser\.email\)/, 'Only the configured owner email may provision staff');
assert.match(implementation, /ownerUser\.emailVerified/, 'Require verified owner email');
assert.match(implementation, /getSecondaryProvisionAuth\(\)/, 'Create staff users in the isolated secondary Auth instance');
assert.match(implementation, /assignedBy = ownerUser\.email/, 'Record the verified owner as the assigning authority');

console.log('Owner staff-account authorization invariants passed.');
