import { createHmac, timingSafeEqual } from 'crypto';

/** What a signed media link allows: reading one key prefix, or writing the parts of one upload. */
export interface MediaGrant {
  p: string; // key prefix, or upload id
  e: number; // expiry, epoch seconds
  w?: 1; // write (upload) grant
}

const secret = () =>
  createHmac('sha256', process.env.MEDIA_SIGNING_SECRET || process.env.JWT_ACCESS_SECRET || 'dev-only')
    .update('media-links')
    .digest();

const sign = (body: string) => createHmac('sha256', secret()).update(body).digest('base64url');

export function signGrant(prefix: string, ttlSec: number, write = false): string {
  // rounded up to the minute so the same file keeps the same link while the browser caches it
  const expires = Math.ceil((Date.now() / 1000 + ttlSec) / 60) * 60;
  const grant: MediaGrant = { p: prefix, e: expires, ...(write ? { w: 1 } : {}) };
  const body = Buffer.from(JSON.stringify(grant)).toString('base64url');
  return `${body}.${sign(body)}`;
}

export function readGrant(token: string): MediaGrant | null {
  const [body, signature] = token.split('.');
  if (!body || !signature) return null;
  const expected = Buffer.from(sign(body));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const grant = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as MediaGrant;
    return grant.e * 1000 > Date.now() ? grant : null;
  } catch {
    return null;
  }
}
