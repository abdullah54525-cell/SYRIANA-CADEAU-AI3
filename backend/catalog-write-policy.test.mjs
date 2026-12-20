import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { canWritePlatformCatalog } from './catalog-write-policy.mjs';

test('verified owner can write platform catalog', () => {
  assert.equal(canWritePlatformCatalog({ email: 'abdullah54525@gmail.com', emailVerified: true }), true);
});

test('owner with unverified email cannot write platform catalog', () => {
  assert.equal(canWritePlatformCatalog({ email: 'abdullah54525@gmail.com', emailVerified: false }), false);
});

test('active catalog staff can write platform catalog', () => {
  assert.equal(canWritePlatformCatalog({
    email: 'staff@example.com',
    emailVerified: true,
    staffPermissions: { active: true, canManageCatalog: true },
  }), true);
});

test('staff without catalog permission cannot write platform catalog', () => {
  assert.equal(canWritePlatformCatalog({
    email: 'staff@example.com',
    emailVerified: true,
    staffPermissions: { active: true, canManageCatalog: false },
  }), false);
});

test('inactive staff cannot write platform catalog', () => {
  assert.equal(canWritePlatformCatalog({
    email: 'staff@example.com',
    emailVerified: true,
    staffPermissions: { active: false, canManageCatalog: true },
  }), false);
});

test('catalog PUT endpoint is allowed by browser CORS preflight', () => {
  const server = fs.readFileSync(new URL('./server.mjs', import.meta.url), 'utf8');
  assert.match(server, /Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, OPTIONS'/);
  assert.match(server, /app\\.put\\('\/v1\/platform\/catalog'/);
});
