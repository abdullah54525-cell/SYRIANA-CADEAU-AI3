import { createHash } from 'node:crypto';

export function createCloudinarySignature(params, apiSecret) {
  if (!apiSecret || typeof apiSecret !== 'string') throw new Error('CLOUDINARY_API_SECRET_REQUIRED');
  const canonical = Object.keys(params)
    .filter((key) => params[key] !== undefined && params[key] !== null && params[key] !== '')
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  return createHash('sha1').update(canonical + apiSecret, 'utf8').digest('hex');
}
