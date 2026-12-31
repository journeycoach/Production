import crypto from 'node:crypto';
import { supportedResultVersion } from '../js/hidden-ceiling-core.js';

// Opaque authenticated result link; do not expose individual pressure responses in URL parameters.
// The existing result signing secret is required, with a separate derived key for this format.
const keyFor = secret => crypto.createHmac('sha256', secret).update('hidden-ceiling-result-v2').digest();
export function sealResult(result, secret, issuedAt = Date.now()) {
  if (!secret) throw new Error('Result signing is unavailable.');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', keyFor(secret), iv);
  const payload = Buffer.concat([cipher.update(JSON.stringify({result, expiresAt:issuedAt + 30 * 86400000}), 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), payload]).toString('base64url');
}
export function openResult(token, secret) {
  if (!secret || typeof token !== 'string' || !/^[A-Za-z0-9_-]{40,2048}$/.test(token)) return null;
  try {
    const bytes = Buffer.from(token, 'base64url');
    const decipher = crypto.createDecipheriv('aes-256-gcm', keyFor(secret), bytes.subarray(0, 12));
    decipher.setAuthTag(bytes.subarray(12, 28));
    const payload = JSON.parse(Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString('utf8'));
    // Older releases sealed the result directly without a deadline.
    if (payload.result && (!Number.isFinite(payload.expiresAt) || Date.now() >= payload.expiresAt)) return null;
    const result = payload.result || payload;
    return supportedResultVersion(result.version) ? result : null;
  } catch { return null; }
}
