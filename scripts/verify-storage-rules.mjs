import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { ref, uploadString } from 'firebase/storage';

const projectId = 'demo-syriana-storage-rules';
const rules = await readFile(new URL('../storage.rules', import.meta.url), 'utf8');
const env = await initializeTestEnvironment({
  projectId,
  storage: { rules },
  firestore: { host: '127.0.0.1', port: 8080, rules: 'rules_version = \'2\'; service cloud.firestore { match /databases/{database}/documents { match /stores/{storeId} { allow read: if true; } match /staffPermissions/{uid} { allow read: if true; } } }' },
});

try {
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await db.doc('stores/approved-store').set({ ownerUid: 'merchant-approved', status: 'approved', canPublishProducts: true });
    await db.doc('stores/pending-store').set({ ownerUid: 'merchant-pending', status: 'pending', canPublishProducts: false });
  });

  const approved = env.authenticatedContext('merchant-approved').storage();
  await assertSucceeds(uploadString(ref(approved, 'stores/approved-store/products/item.jpg'), 'image-bytes', 'raw', { contentType: 'image/jpeg' }));

  const pending = env.authenticatedContext('merchant-pending').storage();
  await assertFails(uploadString(ref(pending, 'stores/pending-store/products/item.jpg'), 'image-bytes', 'raw', { contentType: 'image/jpeg' }));

  const stranger = env.authenticatedContext('unrelated-user').storage();
  await assertFails(uploadString(ref(stranger, 'stores/approved-store/products/item.jpg'), 'image-bytes', 'raw', { contentType: 'image/jpeg' }));

  const owner = env.authenticatedContext('owner-user', { email: 'abdullah54525@gmail.com', email_verified: true }).storage();
  await assertSucceeds(uploadString(ref(owner, 'stores/pending-store/products/moderated.jpg'), 'image-bytes', 'raw', { contentType: 'image/jpeg' }));
  console.log('Storage authorization tests passed.');
} finally {
  await env.cleanup();
}
