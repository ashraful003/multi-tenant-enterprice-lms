import { readGrant, signGrant } from './media-signing';

describe('signed media links', () => {
  it('round-trips a grant and rejects tampering and expiry', () => {
    const token = signGrant('t/a/assets/1/', 60);
    expect(readGrant(token)?.p).toBe('t/a/assets/1/');
    expect(readGrant(token)?.w).toBeUndefined();

    const [body, signature] = token.split('.');
    const forged = Buffer.from(JSON.stringify({ p: 't/b/', e: 9999999999 })).toString('base64url');
    expect(readGrant(`${forged}.${signature}`)).toBeNull();
    const other = signature[0] === 'x' ? 'y' : 'x';
    expect(readGrant(`${body}.${other}${signature.slice(1)}`)).toBeNull();
    expect(readGrant(signGrant('t/a/', -120))).toBeNull();
  });
});
