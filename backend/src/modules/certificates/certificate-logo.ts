import { lookup } from 'dns/promises';
import { isIP } from 'net';
import { isEmbeddableImage } from './certificate-pdf';

const MAX_LOGO_BYTES = 2 * 1024 * 1024;

/** Addresses a server must never be sent to fetch on a tenant's say-so (loopback, private, link-local). */
export function isPrivateAddress(address: string) {
  const v4 = /^(?:::ffff:)?(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(address);
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])];
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a >= 224
    );
  }
  const lower = address.toLowerCase();
  return (
    lower === '::1' ||
    lower === '::' ||
    lower.startsWith('fc') ||
    lower.startsWith('fd') ||
    lower.startsWith('fe80')
  );
}

/**
 * The organisation's logo as bytes the PDF can embed, or null. The address is the organisation
 * administrator's to set, so only public hosts are fetched, with a short timeout and a size limit.
 */
export async function loadLogo(url: string | null | undefined): Promise<Buffer | null> {
  if (!url) return null;
  try {
    if (url.startsWith('data:')) {
      const match = /^data:image\/(?:png|jpe?g);base64,([A-Za-z0-9+/=]+)$/.exec(url);
      const bytes = match ? Buffer.from(match[1], 'base64') : null;
      return bytes && bytes.length <= MAX_LOGO_BYTES && isEmbeddableImage(bytes) ? bytes : null;
    }
    const target = new URL(url);
    if (!['http:', 'https:'].includes(target.protocol)) return null;
    const host = target.hostname.replace(/^\[|\]$/g, '');
    if (host === 'localhost' || host.endsWith('.localhost')) return null;
    const addresses = isIP(host) ? [host] : (await lookup(host, { all: true })).map((a) => a.address);
    if (!addresses.length || addresses.some(isPrivateAddress)) return null;

    const response = await fetch(target, { signal: AbortSignal.timeout(3000), redirect: 'error' });
    if (!response.ok) return null;
    if (Number(response.headers.get('content-length') ?? 0) > MAX_LOGO_BYTES) return null;
    const bytes = Buffer.from(await response.arrayBuffer());
    return bytes.length <= MAX_LOGO_BYTES && isEmbeddableImage(bytes) ? bytes : null;
  } catch {
    return null;
  }
}
