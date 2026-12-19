import { writeFileSync } from 'fs';
import { crc32, deflateSync } from 'zlib';
import { isPrivateAddress, loadLogo } from './certificate-logo';
import { CertificatePdfData, isEmbeddableImage, isSafePng, renderCertificate } from './certificate-pdf';

/** A valid PNG, built here so its checksums are right. */
function makePng(width: number, height: number, options: { interlace?: number; bitDepth?: number } = {}) {
  const chunk = (type: string, body: Buffer) => {
    const head = Buffer.alloc(4);
    head.writeUInt32BE(body.length);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'latin1'), body])));
    return Buffer.concat([head, Buffer.from(type, 'latin1'), body, crc]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = options.bitDepth ?? 8;
  header[9] = 2; // RGB
  header[12] = options.interlace ?? 0;
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(width * 3, 0xb9)]);
  const pixels = deflateSync(Buffer.concat(Array.from({ length: height }, () => row)));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', pixels),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
const PNG = makePng(40, 20);

const base: CertificatePdfData = {
  certificateNumber: 'CERT-APEX-2026-004812',
  organizationName: 'Apex Textiles Ltd',
  primaryColor: '#B91C1C',
  secondaryColor: '#7F1D1D',
  recipientName: 'Nusrat Jahan',
  department: 'Production Operations',
  jobRole: 'Line Safety Supervisor',
  courseTitle: 'ISO 45001 Hazard Control',
  completedAt: new Date('2026-12-01T10:00:00Z'),
  expiresAt: new Date('2027-12-01T10:00:00Z'),
  finalScore: 87.5,
  verifyUrl: 'https://verify.proshikhon.com/CERT-APEX-2026-004812',
  hashPreview: '0123456789abcdef',
};

const isPdf = (b: Buffer) =>
  b.subarray(0, 5).toString() === '%PDF-' && b.subarray(-8).toString().includes('%%EOF');

describe('certificate PDF', () => {
  it('renders a complete PDF with a logo, department and job role', async () => {
    const pdf = await renderCertificate({ ...base, logo: PNG });
    expect(isPdf(pdf)).toBe(true);
    expect(pdf.length).toBeGreaterThan(3000);
    if (process.env.CERTIFICATE_SAMPLE_OUT) writeFileSync(process.env.CERTIFICATE_SAMPLE_OUT, pdf);
  });

  it('renders without optional parts: no logo, expiry, score, department or role', async () => {
    const pdf = await renderCertificate({
      ...base,
      logo: null,
      expiresAt: null,
      finalScore: null,
      department: null,
      jobRole: null,
      primaryColor: null,
      secondaryColor: 'not-a-colour',
    });
    expect(isPdf(pdf)).toBe(true);
  });

  it('survives a logo the PDF cannot hold and very long names', async () => {
    const pdf = await renderCertificate({
      ...base,
      logo: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),
      recipientName: 'A'.repeat(200),
      courseTitle: 'Very long course title '.repeat(20),
      organizationName: 'An organisation with a very long name '.repeat(5),
    });
    expect(isPdf(pdf)).toBe(true);
  });

  it('renders a Bengali name', async () => {
    const pdf = await renderCertificate({
      ...base,
      recipientName: 'নুসরাত জাহান',
      department: 'উৎপাদন বিভাগ',
    });
    if (process.env.CERTIFICATE_SAMPLE_BN) writeFileSync(process.env.CERTIFICATE_SAMPLE_BN, pdf);
    expect(isPdf(pdf)).toBe(true);
  });
});

describe('logo loading', () => {
  it('recognises PNG and JPEG only', () => {
    expect(isEmbeddableImage(PNG)).toBe(true);
    expect(isEmbeddableImage(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]))).toBe(true);
    expect(isEmbeddableImage(Buffer.from('<svg/>'))).toBe(false);
    expect(isEmbeddableImage(Buffer.alloc(0))).toBe(false);
  });

  it('checks a PNG all the way through, so a damaged one never reaches the PDF library', async () => {
    expect(isSafePng(PNG)).toBe(true);
    const flipped = Buffer.from(PNG);
    flipped[flipped.length - 20] ^= 0xff; // inside the compressed data: the checksum no longer matches
    expect(isSafePng(flipped)).toBe(false);
    expect(isSafePng(PNG.subarray(0, PNG.length - 12))).toBe(false); // no IEND
    expect(isSafePng(PNG.subarray(0, 40))).toBe(false);
    expect(isSafePng(makePng(40, 20, { interlace: 1 }))).toBe(false);
    expect(isSafePng(makePng(40, 20, { bitDepth: 16 }))).toBe(false);
    expect(isSafePng(makePng(5000, 2))).toBe(false);
    expect(
      isSafePng(Buffer.concat([PNG.subarray(0, 8), Buffer.from('not a png at all, only its signature')])),
    ).toBe(false);
    // a damaged logo is skipped and the certificate still renders
    const pdf = await renderCertificate({ ...base, logo: flipped });
    expect(isPdf(pdf)).toBe(true);
  });

  it('reads a data URL, and ignores bad ones', async () => {
    expect(await loadLogo(`data:image/png;base64,${PNG.toString('base64')}`)).toEqual(PNG);
    expect(await loadLogo('data:image/svg+xml;base64,PHN2Zy8+')).toBeNull();
    expect(
      await loadLogo(`data:image/png;base64,${Buffer.from('not an image').toString('base64')}`),
    ).toBeNull();
    expect(await loadLogo(null)).toBeNull();
    expect(await loadLogo('')).toBeNull();
  });

  it('never fetches from private or local addresses', async () => {
    for (const address of [
      '127.0.0.1',
      '10.1.2.3',
      '172.16.0.1',
      '172.31.255.1',
      '192.168.1.1',
      '169.254.169.254',
      '0.0.0.0',
      '100.64.0.1',
      '::1',
      'fd00::1',
      'fe80::1',
      '::ffff:127.0.0.1',
    ]) {
      expect(isPrivateAddress(address)).toBe(true);
    }
    for (const address of ['8.8.8.8', '172.32.0.1', '1.1.1.1', '2606:4700:4700::1111']) {
      expect(isPrivateAddress(address)).toBe(false);
    }
    for (const url of [
      'http://127.0.0.1/logo.png',
      'http://localhost/logo.png',
      'http://app.localhost/logo.png',
      'http://[::1]/logo.png',
      'http://169.254.169.254/latest/meta-data',
      'file:///etc/passwd',
      'ftp://example.com/logo.png',
      'not a url',
    ]) {
      expect(await loadLogo(url)).toBeNull();
    }
  });
});
