import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveStoreImageFolder } from './cloudinary-upload-policy.mjs';

test('merchant can upload only their own store registration image', () => {
  assert.equal(
    resolveStoreImageFolder({ isOwner: false, staffCanManageCatalog: false, userUid: 'merchant-1', entityId: 'merchant-1', profileRole: 'merchant' }),
    'syriana-cadeau/merchant-applications/merchant-1/store'
  );
});

test('merchant cannot upload an image into another merchant identity', () => {
  assert.equal(
    resolveStoreImageFolder({ isOwner: false, staffCanManageCatalog: false, userUid: 'merchant-1', entityId: 'merchant-2', profileRole: 'merchant' }),
    null
  );
});

test('customer cannot upload a store registration image', () => {
  assert.equal(
    resolveStoreImageFolder({ isOwner: false, staffCanManageCatalog: false, userUid: 'customer-1', entityId: 'customer-1', profileRole: 'customer' }),
    null
  );
});

test('owner and catalog staff use platform-managed store image folders', () => {
  assert.equal(
    resolveStoreImageFolder({ isOwner: true, staffCanManageCatalog: false, userUid: 'owner-1', entityId: 'store-1', profileRole: 'owner' }),
    'syriana-cadeau/platform/owner-1/stores/store-1'
  );
  assert.equal(
    resolveStoreImageFolder({ isOwner: false, staffCanManageCatalog: true, userUid: 'staff-1', entityId: 'store-1', profileRole: 'staff' }),
    'syriana-cadeau/platform/staff-1/stores/store-1'
  );
});
