import {
  HashInput,
  RECERT_REMINDER_DAYS,
  addMonths,
  badgeIsIntact,
  base58btc,
  certificateNumber,
  certificatePrefix,
  expiryFor,
  hashMatches,
  issuerKey,
  jcs,
  nextSerial,
  openBadge,
  reminderDue,
  stateOf,
  verificationHash,
} from './certificate.rules';

const SECRET = 'a-server-secret-for-tests';
const day = (n: number) => n * 86_400_000;
const NOW = new Date('2026-12-15T02:00:00.000Z');

const hashInput: HashInput = {
  certificateNumber: 'CERT-APEX-2026-004812',
  tenantId: '11111111-1111-4111-8111-111111111111',
  userId: '22222222-2222-4222-8222-222222222222',
  courseId: '33333333-3333-4333-8333-333333333333',
  issuedAt: new Date('2026-12-01T10:30:00.123Z'),
  finalScore: 87.5,
};

describe('certificate numbers', () => {
  it('follows CERT-ORG-YEAR-000000', () => {
    expect(certificateNumber('apex', 2026, 4812)).toBe('CERT-APEX-2026-004812');
    expect(certificateNumber('Apex Textiles & Co.', 2026, 1)).toBe('CERT-APEXTEXTILES-2026-000001');
  });

  it('never has an empty or over-long organisation part', () => {
    expect(certificatePrefix('---')).toBe('ORG');
    expect(certificatePrefix('a-very-long-organisation-name').length).toBeLessThanOrEqual(12);
  });

  it('counts on from the last number issued', () => {
    expect(nextSerial(null)).toBe(1);
    expect(nextSerial('CERT-APEX-2026-004812')).toBe(4813);
    expect(nextSerial('rubbish')).toBe(1);
  });
});

describe('verification hash', () => {
  it('is 64 hex characters and stable', () => {
    const hash = verificationHash(hashInput, SECRET);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(verificationHash({ ...hashInput }, SECRET)).toBe(hash);
  });

  it('changes when any covered field, or the secret, changes', () => {
    const base = verificationHash(hashInput, SECRET);
    const changed: Partial<HashInput>[] = [
      { certificateNumber: 'CERT-APEX-2026-004813' },
      { tenantId: '99999999-9999-4999-8999-999999999999' },
      { userId: '99999999-9999-4999-8999-999999999999' },
      { courseId: '99999999-9999-4999-8999-999999999999' },
      { issuedAt: new Date('2026-12-01T10:30:00.124Z') },
      { finalScore: 87.51 },
      { finalScore: null },
    ];
    for (const change of changed) {
      expect(verificationHash({ ...hashInput, ...change }, SECRET)).not.toBe(base);
    }
    expect(verificationHash(hashInput, SECRET + 'x')).not.toBe(base);
  });

  it('matches only the stored hash, and rejects malformed ones', () => {
    const stored = verificationHash(hashInput, SECRET);
    expect(hashMatches(stored, hashInput, SECRET)).toBe(true);
    expect(hashMatches(stored.toUpperCase(), hashInput, SECRET)).toBe(true);
    expect(hashMatches(stored, { ...hashInput, finalScore: 100 }, SECRET)).toBe(false);
    expect(hashMatches('', hashInput, SECRET)).toBe(false);
    expect(hashMatches('abc', hashInput, SECRET)).toBe(false);
  });
});

describe('validity', () => {
  it('adds calendar months and clamps to the end of a short month', () => {
    expect(addMonths(new Date('2026-01-31T00:00:00Z'), 1).toISOString()).toBe('2026-02-28T00:00:00.000Z');
    expect(addMonths(new Date('2026-12-15T09:00:00Z'), 12).toISOString()).toBe('2027-12-15T09:00:00.000Z');
    expect(addMonths(new Date('2028-01-31T00:00:00Z'), 1).toISOString()).toBe('2028-02-29T00:00:00.000Z');
  });

  it('does not expire a course without a validity period', () => {
    expect(expiryFor(NOW, null)).toBeNull();
    expect(expiryFor(NOW, 0)).toBeNull();
    expect(expiryFor(NOW, 6)?.toISOString()).toBe('2027-06-15T02:00:00.000Z');
  });

  it('names the state a learner sees', () => {
    const active = { status: 'active', isValid: true, expiresAt: new Date(NOW.getTime() + day(200)) };
    expect(stateOf(active, NOW)).toBe('ACTIVE');
    expect(stateOf({ ...active, expiresAt: null }, NOW)).toBe('ACTIVE');
    expect(stateOf({ ...active, expiresAt: new Date(NOW.getTime() + day(30)) }, NOW)).toBe('EXPIRING_SOON');
    expect(stateOf({ ...active, expiresAt: new Date(NOW.getTime() - 1) }, NOW)).toBe('RECERT_REQUIRED');
    expect(stateOf({ ...active, status: 'expired' }, NOW)).toBe('RECERT_REQUIRED');
    expect(stateOf({ ...active, status: 'expired' }, NOW, true)).toBe('RENEWED');
    expect(stateOf({ ...active, status: 'revoked' }, NOW)).toBe('REVOKED');
    expect(stateOf({ ...active, isValid: false }, NOW)).toBe('REVOKED');
  });
});

describe('recertification reminders (T-30, T-14, T-7)', () => {
  const expiresIn = (days: number) => new Date(NOW.getTime() + day(days));

  it('are the three the proposal asks for', () => {
    expect([...RECERT_REMINDER_DAYS]).toEqual([30, 14, 7]);
  });

  it('send nothing before the 30-day window, or after expiry, or with no expiry', () => {
    expect(reminderDue(expiresIn(31), NOW, 0)).toBeNull();
    expect(reminderDue(expiresIn(0), NOW, 0)).toBeNull();
    expect(reminderDue(expiresIn(-3), NOW, 0)).toBeNull();
    expect(reminderDue(null, NOW, 0)).toBeNull();
  });

  it('send the 30, then the 14, then the 7, each once', () => {
    expect(reminderDue(expiresIn(30), NOW, 0)).toBe(30);
    expect(reminderDue(expiresIn(29), NOW, 30)).toBeNull();
    expect(reminderDue(expiresIn(14), NOW, 30)).toBe(14);
    expect(reminderDue(expiresIn(13.5), NOW, 14)).toBeNull();
    expect(reminderDue(expiresIn(7), NOW, 14)).toBe(7);
    expect(reminderDue(expiresIn(2), NOW, 7)).toBeNull();
  });

  it('skip straight to the one that is due when the job missed earlier days', () => {
    expect(reminderDue(expiresIn(6), NOW, 0)).toBe(7);
    expect(reminderDue(expiresIn(10), NOW, 0)).toBe(14);
    expect(reminderDue(expiresIn(20), NOW, 0)).toBe(30);
  });
});

describe('Open Badges 3.0 credential', () => {
  const input = {
    certificateNumber: hashInput.certificateNumber,
    verifyUrl: 'https://verify.example.com/CERT-APEX-2026-004812',
    tenantId: hashInput.tenantId,
    organizationName: 'Apex Textiles',
    courseId: hashInput.courseId,
    courseTitle: 'ISO 45001 Hazard Control',
    recipientName: 'Nusrat Jahan',
    issuedAt: hashInput.issuedAt,
    expiresAt: new Date('2027-12-01T10:30:00.123Z'),
    finalScore: 87.5,
  };

  it('has the parts the proposal lists', () => {
    const badge = openBadge(input, SECRET) as Record<string, any>;
    expect(badge.type).toEqual(['VerifiableCredential', 'OpenBadgeCredential']);
    expect(badge['@context']).toContain('https://purl.imsglobal.org/spec/ob/v3p0/context-3.0.3.json');
    expect(badge.credentialSubject.achievement.name).toBe('ISO 45001 Hazard Control');
    expect(badge.credentialSubject.identifier[0].identityHash).toBe('Nusrat Jahan');
    expect(badge.issuanceDate).toBe('2026-12-01T10:30:00.123Z');
    expect(badge.expirationDate).toBe('2027-12-01T10:30:00.123Z');
    expect(badge.proof.cryptosuite).toBe('eddsa-jcs-2022');
    expect(badge.proof.proofValue).toMatch(/^z[1-9A-HJ-NP-Za-km-z]+$/);
    expect(badge.proof.verificationMethod.startsWith('did:key:z6Mk')).toBe(true);
  });

  it('leaves out an expiry the course does not have', () => {
    const badge = openBadge({ ...input, expiresAt: null }, SECRET) as Record<string, any>;
    expect(badge.expirationDate).toBeUndefined();
  });

  it('verifies, and stops verifying when anything in it is edited', () => {
    const badge = JSON.parse(JSON.stringify(openBadge(input, SECRET)));
    expect(badgeIsIntact(badge, SECRET)).toBe(true);
    // the stored copy comes back from the database as JSON, so key order must not matter
    expect(badgeIsIntact(JSON.parse(jcs(badge)), SECRET)).toBe(true);

    const renamed = JSON.parse(JSON.stringify(badge));
    renamed.credentialSubject.identifier[0].identityHash = 'Someone Else';
    expect(badgeIsIntact(renamed, SECRET)).toBe(false);

    const extended = JSON.parse(JSON.stringify(badge));
    extended.expirationDate = '2099-01-01T00:00:00.000Z';
    expect(badgeIsIntact(extended, SECRET)).toBe(false);

    const stripped = JSON.parse(JSON.stringify(badge));
    delete stripped.proof;
    expect(badgeIsIntact(stripped, SECRET)).toBe(false);
    expect(badgeIsIntact(badge, SECRET + 'x')).toBe(false);
    expect(badgeIsIntact(null, SECRET)).toBe(false);
    expect(badgeIsIntact({}, SECRET)).toBe(false);
  });

  it('uses a did:key that any verifier can resolve on its own', () => {
    const key = issuerKey(SECRET);
    expect(key.did).toBe(`did:key:${key.publicKeyMultibase}`);
    expect(key.publicKeyMultibase.startsWith('z6Mk')).toBe(true);
    expect(issuerKey(SECRET).did).toBe(key.did);
    expect(issuerKey('another-secret-entirely').did).not.toBe(key.did);
  });
});

describe('encoding helpers', () => {
  it('canonicalises JSON the same whatever the key order', () => {
    expect(jcs({ b: 1, a: [2, { d: 'x', c: null }], e: undefined })).toBe(
      '{"a":[2,{"c":null,"d":"x"}],"b":1}',
    );
  });

  it('writes base58btc, keeping leading zero bytes', () => {
    expect(base58btc(Buffer.from('Hello World!'))).toBe('2NEpo7TZRRrLZSi2U');
    expect(base58btc(Buffer.from([0, 0, 1]))).toBe('112');
  });
});
