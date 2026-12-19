import { existsSync } from 'fs';
import { crc32, inflateSync } from 'zlib';
import * as QRCode from 'qrcode';
import PDFDocument = require('pdfkit');

/** §4.4 item 3: the branded certificate. A4 landscape, with the QR code that opens the public check. */
export interface CertificatePdfData {
  certificateNumber: string;
  organizationName: string;
  primaryColor?: string | null;
  secondaryColor?: string | null;
  logo?: Buffer | null;
  recipientName: string;
  department?: string | null;
  jobRole?: string | null;
  courseTitle: string;
  completedAt: Date;
  expiresAt: Date | null;
  finalScore: number | null;
  verifyUrl: string;
  /** First characters of the verification hash, printed so a paper copy can be checked by eye. */
  hashPreview: string;
}

const MAX_PNG_BYTES = 4 * 1024 * 1024;
const HEX = /^#[0-9a-f]{6}$/i;
const colour = (value: string | null | undefined, fallback: string) =>
  value && HEX.test(value) ? value : fallback;

/** The part of Unicode that the built-in PDF fonts can draw. */
const LATIN = /^[\u0000-\u024F\u2010-\u2027\u20AC]*$/;

const FONT_CANDIDATES = [
  process.env.CERTIFICATE_FONT,
  'C:/Windows/Fonts/Nirmala.ttf',
  'C:/Windows/Fonts/arial.ttf',
  '/usr/share/fonts/truetype/noto/NotoSansBengali-Regular.ttf',
  '/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf',
  '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
].filter(Boolean) as string[];

/** A system font that covers non-Latin names (Bengali and others), when one is installed. */
const wideFont = () => FONT_CANDIDATES.find((path) => existsSync(path));

const formatDate = (date: Date) =>
  date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export async function renderCertificate(data: CertificatePdfData): Promise<Buffer> {
  const primary = colour(data.primaryColor, '#1D4ED8');
  const secondary = colour(data.secondaryColor, '#0B1B5C');
  const qr = await QRCode.toBuffer(data.verifyUrl, {
    type: 'png',
    margin: 1,
    width: 240,
    errorCorrectionLevel: 'M',
  });

  const doc = new PDFDocument({
    size: 'A4',
    layout: 'landscape',
    margin: 0,
    info: {
      Title: `Certificate ${data.certificateNumber}`,
      Author: data.organizationName,
      Subject: data.courseTitle,
    },
  });
  const chunks: Buffer[] = [];
  doc.on('data', (chunk: Buffer) => chunks.push(chunk));
  const finished = new Promise<Buffer>((resolve, reject) => {
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });

  const { width, height } = doc.page;
  const wide = wideFont();
  const regular = (text: string) => (!LATIN.test(text) && wide ? wide : 'Helvetica');
  const bold = (text: string) => (!LATIN.test(text) && wide ? wide : 'Helvetica-Bold');

  // frame
  doc.rect(0, 0, width, height).fill('#FFFFFF');
  doc.rect(0, 0, width, 14).fill(primary);
  doc.rect(0, height - 14, width, 14).fill(primary);
  doc
    .lineWidth(1.5)
    .rect(30, 30, width - 60, height - 60)
    .stroke(secondary);
  doc
    .lineWidth(0.5)
    .rect(36, 36, width - 72, height - 72)
    .stroke(primary);

  // header: logo and organisation
  let headerX = 64;
  if (data.logo) {
    try {
      doc.image(data.logo, headerX, 54, { fit: [90, 54] });
      headerX += 104;
    } catch {
      // a logo in a format the PDF cannot hold (WebP, SVG) is skipped; the name still prints
    }
  }
  doc
    .fillColor(secondary)
    .font(bold(data.organizationName))
    .fontSize(18)
    .text(data.organizationName, headerX, 70, {
      width: width - headerX - 64,
      lineBreak: false,
      ellipsis: true,
    });

  // title
  doc
    .fillColor(primary)
    .font('Helvetica-Bold')
    .fontSize(32)
    .text('CERTIFICATE OF COMPLETION', 0, 130, { width, align: 'center', characterSpacing: 2 });
  doc
    .moveTo(width / 2 - 70, 176)
    .lineTo(width / 2 + 70, 176)
    .lineWidth(2)
    .stroke(primary);

  doc
    .fillColor('#475569')
    .font('Helvetica')
    .fontSize(13)
    .text('This certifies that', 0, 192, { width, align: 'center' });
  doc
    .fillColor('#0F172A')
    .font(bold(data.recipientName))
    .fontSize(34)
    .text(data.recipientName, 60, 214, {
      width: width - 120,
      align: 'center',
      lineBreak: false,
      ellipsis: true,
    });

  const unit = [data.department, data.jobRole].filter(Boolean).join('  ·  ');
  if (unit) {
    doc
      .fillColor('#475569')
      .font(regular(unit))
      .fontSize(12)
      .text(unit, 60, 258, { width: width - 120, align: 'center' });
  }

  doc
    .fillColor('#475569')
    .font('Helvetica')
    .fontSize(13)
    .text('has successfully completed the training', 0, 288, { width, align: 'center' });
  doc
    .fillColor(secondary)
    .font(bold(data.courseTitle))
    .fontSize(24)
    .text(data.courseTitle, 80, 312, { width: width - 160, align: 'center', height: 60, ellipsis: true });

  const details = [
    `Completed on ${formatDate(data.completedAt)}`,
    data.finalScore === null ? null : `Final score ${data.finalScore.toFixed(1)}%`,
    data.expiresAt ? `Valid until ${formatDate(data.expiresAt)}` : null,
  ]
    .filter(Boolean)
    .join('   |   ');
  doc
    .fillColor('#334155')
    .font('Helvetica')
    .fontSize(12)
    .text(details, 60, 392, { width: width - 120, align: 'center' });

  // footer: number and hash on the left, QR code on the right
  doc.fillColor('#64748B').font('Helvetica').fontSize(9);
  doc.text('Certificate number', 64, height - 112);
  doc
    .fillColor('#0F172A')
    .font('Helvetica-Bold')
    .fontSize(13)
    .text(data.certificateNumber, 64, height - 98);
  doc
    .fillColor('#64748B')
    .font('Helvetica')
    .fontSize(8)
    .text(`Verification hash ${data.hashPreview}…`, 64, height - 78);
  doc.text(`Check this certificate: ${data.verifyUrl}`, 64, height - 66, { width: width - 260 });

  const qrSize = 88;
  doc.image(qr, width - 64 - qrSize, height - 64 - qrSize, { width: qrSize });
  doc
    .fillColor('#64748B')
    .font('Helvetica')
    .fontSize(8)
    .text('Scan to verify', width - 64 - qrSize, height - 62, { width: qrSize, align: 'center' });

  doc.end();
  return finished;
}

/**
 * A PNG the PDF library can decode without failing later. The library reads the pixels while the
 * document is being closed, where a corrupt file would throw outside any handler, so a logo is
 * checked completely first: every chunk checksum, the compressed data, and a plain layout.
 */
export function isSafePng(bytes: Buffer) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (bytes.length < 33 || !bytes.subarray(0, 8).equals(signature)) return false;
  try {
    let offset = 8;
    let first = true;
    let ended = false;
    const data: Buffer[] = [];
    while (offset + 12 <= bytes.length) {
      const length = bytes.readUInt32BE(offset);
      const type = bytes.toString('latin1', offset + 4, offset + 8);
      const end = offset + 12 + length;
      if (length > MAX_PNG_BYTES || end > bytes.length) return false;
      const body = bytes.subarray(offset + 8, offset + 8 + length);
      if (
        crc32(bytes.subarray(offset + 4, offset + 8 + length)) !== bytes.readUInt32BE(offset + 8 + length)
      ) {
        return false;
      }
      if (first) {
        // IHDR: 8-bit or less, a colour type the library knows, not interlaced
        if (type !== 'IHDR' || length !== 13) return false;
        const [bitDepth, colourType, , , interlace] = body.subarray(8, 13);
        if (bitDepth > 8 || ![0, 2, 3, 4, 6].includes(colourType) || interlace !== 0) return false;
        if (
          body.readUInt32BE(0) === 0 ||
          body.readUInt32BE(4) === 0 ||
          body.readUInt32BE(0) > 4096 ||
          body.readUInt32BE(4) > 4096
        ) {
          return false;
        }
        first = false;
      } else if (type === 'IDAT') data.push(body);
      else if (type === 'IEND') {
        ended = true;
        break;
      }
      offset = end;
    }
    if (!ended || !data.length) return false;
    inflateSync(Buffer.concat(data), { maxOutputLength: 64 * 1024 * 1024 });
    return true;
  } catch {
    return false;
  }
}

/** PNG and JPEG are what a PDF can embed; anything else, or a damaged PNG, is not used. */
export function isEmbeddableImage(bytes: Buffer) {
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return true;
  return isSafePng(bytes);
}
