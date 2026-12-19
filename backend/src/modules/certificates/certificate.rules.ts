import {
  KeyObject,
  createHash,
  createHmac,
  createPrivateKey,
  createPublicKey,
  sign,
  timingSafeEqual,
  verify,
} from 'crypto';

/**
 * §4.4 certificates: numbering, the tamper-evident hash, Open Badges 3.0 and the recertification clock.
 * Pure functions: the services only load and save.
 */

/** Reminders go out this many days before a certificate expires. */
export const RECERT_REMINDER_DAYS = [30, 14, 7] as const;
/** A lapsed certificate opens a new training round that is due this many days later. */
export const RECERT_DUE_DAYS = 30;
export const EXPIRING_SOON_DAYS = 30;

const DAY_MS = 86_400_000;

// ---------------------------------------------------------------------------------------------
// Number and hash
// ---------------------------------------------------------------------------------------------

/** "apex-textiles" becomes "APEXTEXTILES"; at most 12 characters, never empty. */
export function certificatePrefix(slug: string) {
  const letters = (slug || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return letters.slice(0, 12) || 'ORG';
}

/** CERT-APEX-2026-004812 */
export function certificateNumber(slug: string, year: number, serial: number) {
  return `CERT-${certificatePrefix(slug)}-${year}-${String(serial).padStart(6, '0')}`;
}

/** The serial after the highest number issued so far this year (or 1). */
export function nextSerial(lastNumber: string | null | undefined) {
  const match = /-(\d+)$/.exec(lastNumber ?? '');
  return match ? Number(match[1]) + 1 : 1;
}

export interface HashInput {
  certificateNumber: string;
  tenantId: string;
  userId: string;
  /** The training course (the proposal's "module"). */
  courseId: string;
  issuedAt: Date;
  finalScore: number | null;
}

/**
 * verification_hash = SHA256(certificate_number || tenant_id || user_id || module_id || issued_at ||
 * final_score || SERVER_SECRET). Changing any stored field, or the secret, changes the hash.
 */
export function verificationHash(input: HashInput, secret: string) {
  const parts = [
    input.certificateNumber,
    input.tenantId,
    input.userId,
    input.courseId,
    input.issuedAt.toISOString(),
    input.finalScore === null ? '' : input.finalScore.toFixed(2),
    secret,
  ];
  return createHash('sha256').update(parts.join('||')).digest('hex');
}

export function hashMatches(stored: string, input: HashInput, secret: string) {
  const expected = Buffer.from(verificationHash(input, secret), 'hex');
  const given = Buffer.from(/^[0-9a-f]{64}$/i.test(stored) ? stored : '', 'hex');
  return given.length === expected.length && timingSafeEqual(given, expected);
}

// ---------------------------------------------------------------------------------------------
// Validity
// ---------------------------------------------------------------------------------------------

/** Adds calendar months in UTC, so 31 January plus one month is the last day of February. */
export function addMonths(date: Date, months: number) {
  const result = new Date(date.getTime());
  const day = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)).getUTCDate();
  result.setUTCDate(Math.min(day, lastDay));
  return result;
}

export const expiryFor = (completedAt: Date, validityMonths: number | null | undefined) =>
  validityMonths && validityMonths > 0 ? addMonths(completedAt, validityMonths) : null;

export type CertificateState = 'ACTIVE' | 'EXPIRING_SOON' | 'RECERT_REQUIRED' | 'REVOKED' | 'RENEWED';

export interface StateInput {
  status: string;
  isValid: boolean;
  expiresAt: Date | null;
}

/** What the learner sees on a certificate. `renewed`: a newer certificate for the same course is active. */
export function stateOf(cert: StateInput, now: Date, renewed = false): CertificateState {
  if (cert.status === 'revoked' || !cert.isValid) return 'REVOKED';
  const lapsed = cert.status === 'expired' || (cert.expiresAt && cert.expiresAt.getTime() <= now.getTime());
  if (lapsed) return renewed ? 'RENEWED' : 'RECERT_REQUIRED';
  if (cert.expiresAt && cert.expiresAt.getTime() - now.getTime() <= EXPIRING_SOON_DAYS * DAY_MS) {
    return 'EXPIRING_SOON';
  }
  return 'ACTIVE';
}

/**
 * Which reminder (30, 14 or 7 days out) a certificate is owed now. Each is sent once: a certificate
 * found six days from expiry gets the 7-day reminder, not three at once.
 */
export function reminderDue(expiresAt: Date | null, now: Date, lastStage: number): 30 | 14 | 7 | null {
  if (!expiresAt) return null;
  const daysLeft = (expiresAt.getTime() - now.getTime()) / DAY_MS;
  if (daysLeft <= 0) return null;
  const target = daysLeft <= 7 ? 7 : daysLeft <= 14 ? 14 : daysLeft <= 30 ? 30 : null;
  if (target === null) return null;
  return lastStage === 0 || target < lastStage ? target : null;
}

// ---------------------------------------------------------------------------------------------
// Open Badges 3.0 (W3C Verifiable Credential, signed with the eddsa-jcs-2022 cryptosuite)
// ---------------------------------------------------------------------------------------------

const BASE58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

export function base58btc(bytes: Buffer) {
  let value = BigInt('0x' + (bytes.toString('hex') || '0'));
  let out = '';
  while (value > 0n) {
    out = BASE58[Number(value % 58n)] + out;
    value /= 58n;
  }
  for (const byte of bytes) {
    if (byte !== 0) break;
    out = '1' + out;
  }
  return out;
}

/** JSON Canonicalization Scheme (RFC 8785) for the values a credential holds. */
export function jcs(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(jcs).join(',')}]`;
  if (value && typeof value === 'object') {
    const object = value as Record<string, unknown>;
    return `{${Object.keys(object)
      .filter((k) => object[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${jcs(object[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

export interface IssuerKey {
  privateKey: KeyObject;
  publicKey: KeyObject;
  /** did:key of the public key, which any verifier can resolve without asking this server. */
  did: string;
  publicKeyMultibase: string;
}

const PKCS8_ED25519_PREFIX = Buffer.from('302e020100300506032b657004220420', 'hex');

/** The platform's signing key, derived from the server secret so it needs no extra storage. */
export function issuerKey(secret: string): IssuerKey {
  const seed = createHmac('sha256', secret).update('proshikhon-open-badges-ed25519').digest();
  const privateKey = createPrivateKey({
    key: Buffer.concat([PKCS8_ED25519_PREFIX, seed]),
    format: 'der',
    type: 'pkcs8',
  });
  const publicKey = createPublicKey(privateKey);
  const raw = (publicKey.export({ format: 'der', type: 'spki' }) as Buffer).subarray(-32);
  const publicKeyMultibase = 'z' + base58btc(Buffer.concat([Buffer.from([0xed, 0x01]), raw]));
  return { privateKey, publicKey, did: `did:key:${publicKeyMultibase}`, publicKeyMultibase };
}

export interface BadgeInput {
  certificateNumber: string;
  verifyUrl: string;
  tenantId: string;
  organizationName: string;
  organizationUrl?: string;
  courseId: string;
  courseTitle: string;
  courseDescription?: string | null;
  recipientName: string;
  issuedAt: Date;
  expiresAt: Date | null;
  finalScore: number | null;
}

const CONTEXT = [
  'https://www.w3.org/2018/credentials/v1',
  'https://purl.imsglobal.org/spec/ob/v3p0/context-3.0.3.json',
];

function proofData(document: object, config: object) {
  return Buffer.concat([
    createHash('sha256').update(jcs(config)).digest(),
    createHash('sha256').update(jcs(document)).digest(),
  ]);
}

/** The portable assertion stored with a certificate (§4.4 item 2). */
export function openBadge(input: BadgeInput, secret: string) {
  const key = issuerKey(secret);
  const unsecured = {
    '@context': CONTEXT,
    id: input.verifyUrl,
    type: ['VerifiableCredential', 'OpenBadgeCredential'],
    name: input.courseTitle,
    issuer: {
      id: `urn:uuid:${input.tenantId}`,
      type: ['Profile'],
      name: input.organizationName,
      ...(input.organizationUrl ? { url: input.organizationUrl } : {}),
    },
    issuanceDate: input.issuedAt.toISOString(),
    ...(input.expiresAt ? { expirationDate: input.expiresAt.toISOString() } : {}),
    credentialSubject: {
      type: ['AchievementSubject'],
      identifier: [
        { type: 'IdentityObject', hashed: false, identityType: 'name', identityHash: input.recipientName },
      ],
      achievement: {
        id: `urn:uuid:${input.courseId}`,
        type: ['Achievement'],
        achievementType: 'Certificate',
        name: input.courseTitle,
        description: input.courseDescription || input.courseTitle,
        criteria: {
          narrative:
            'Watched every segment of the training in full, passed its quizzes and, where the course has one, its final exam.',
        },
      },
      ...(input.finalScore === null
        ? {}
        : { result: [{ type: ['Result'], value: input.finalScore.toFixed(2), status: 'Completed' }] }),
    },
    certificateNumber: input.certificateNumber,
  };
  const config = {
    '@context': CONTEXT,
    type: 'DataIntegrityProof',
    cryptosuite: 'eddsa-jcs-2022',
    created: input.issuedAt.toISOString(),
    verificationMethod: `${key.did}#${key.publicKeyMultibase}`,
    proofPurpose: 'assertionMethod',
  };
  const signature = sign(null, proofData(unsecured, config), key.privateKey);
  const { '@context': _context, ...proof } = config;
  return { ...unsecured, proof: { ...proof, proofValue: 'z' + base58btc(signature) } };
}

function fromBase58(text: string) {
  let value = 0n;
  for (const char of text) {
    const index = BASE58.indexOf(char);
    if (index < 0) return null;
    value = value * 58n + BigInt(index);
  }
  const hex = value.toString(16);
  const body = Buffer.from(hex.length % 2 ? '0' + hex : hex, 'hex');
  const zeros = text.length - text.replace(/^1+/, '').length;
  return Buffer.concat([Buffer.alloc(zeros), value === 0n ? Buffer.alloc(0) : body]);
}

/** True when the stored credential still carries a valid proof from this platform's key. */
export function badgeIsIntact(badge: unknown, secret: string) {
  try {
    const { proof, ...unsecured } = badge as { proof?: Record<string, string> };
    if (!proof?.proofValue?.startsWith('z')) return false;
    const { proofValue, ...rest } = proof;
    const signature = fromBase58(proofValue.slice(1));
    if (!signature) return false;
    const key = issuerKey(secret);
    if (proof.verificationMethod !== `${key.did}#${key.publicKeyMultibase}`) return false;
    const config = { '@context': (unsecured as { '@context': unknown })['@context'], ...rest };
    return verify(null, proofData(unsecured, config), key.publicKey, signature);
  } catch {
    return false;
  }
}
