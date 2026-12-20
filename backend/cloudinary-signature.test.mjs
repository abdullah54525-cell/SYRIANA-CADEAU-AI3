import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createCloudinarySignature } from './cloudinary-signature.mjs';

test('creates Cloudinary signature from alphabetically sorted parameters', () => {
  const params = { timestamp: 1700000000, public_id: 'image-test', folder: 'syriana-cadeau/catalog' };
  const expected = createHash('sha1')
    .update('folder=syriana-cadeau/catalog&public_id=image-test&timestamp=1700000000secret', 'utf8')
    .digest('hex');
  assert.equal(createCloudinarySignature(params, 'secret'), expected);
});

test('rejects missing API secret', () => {
  assert.throws(() => createCloudinarySignature({ timestamp: 1 }, ''), /CLOUDINARY_API_SECRET_REQUIRED/);
});
