import "server-only";

export interface PdfPage {
  title: string;
  subtitle?: string;
  lines?: string[];
  bullets?: string[];
  code?: string[];
}

function pdfText(value: string): string {
  return value
    .replace(/[–—]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/•/g, "-")
    .replace(/…/g, "...")
    .replace(/[^\x20-\x7e]/g, "")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrap(text: string, maxChars: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    if ((line + " " + word).trim().length > maxChars) {
      if (line) lines.push(line);
      line = word;
    } else line = (line + " " + word).trim();
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

function assemblePdf(streams: string[], width: number, height: number): Buffer {
  const objects: string[] = [];
  const add = (body: string) => {
    objects.push(body);
    return objects.length;
  };
  const catalogId = add("");
  const pagesId = add("");
  const regular = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  const bold = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  const mono = add("<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>");
  const italic = add("<< /Type /Font /Subtype /Type1 /BaseFont /Times-Italic /Encoding /WinAnsiEncoding >>");
  const pageIds = streams.map((stream) => {
    const contentId = add(`<< /Length ${Buffer.byteLength(stream, "latin1")} >>\nstream\n${stream}\nendstream`);
    return add(
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /Font << /F1 ${regular} 0 R /F2 ${bold} 0 R /F3 ${mono} 0 R /F4 ${italic} 0 R >> >> /Contents ${contentId} 0 R >>`,
    );
  });
  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;
  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(Buffer.byteLength(pdf, "latin1"));
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf, "latin1");
}

/** A branded A4-ish document: one page per entry, long content flows onto extra pages. */
export function buildDocumentPdf(pages: PdfPage[], footer: string): Buffer {
  const streams: string[] = [];
  const header = (ops: string[]) => {
    ops.push("0.10 0.36 1 rg 0 752 612 40 re f");
    ops.push(`BT 1 1 1 rg /F2 14 Tf 48 766 Td (Proshikhon) Tj ET`);
    ops.push(`BT 0.86 0.91 1 rg /F1 9 Tf 430 767 Td (Learn - Grow - Perform) Tj ET`);
  };
  for (const page of pages) {
    let ops: string[] = [];
    header(ops);
    let y = 690;
    const text = (font: string, size: number, x: number, value: string, rgb = "0.05 0.11 0.32") => {
      if (y < 80) {
        streams.push(ops.join("\n"));
        ops = [];
        header(ops);
        y = 700;
      }
      ops.push(`BT ${rgb} rg /${font} ${size} Tf ${x} ${y} Td (${pdfText(value)}) Tj ET`);
    };
    for (const line of wrap(page.title, 42)) {
      text("F2", 22, 48, line);
      y -= 28;
    }
    ops.push(`0.10 0.36 1 rg 48 ${y + 14} 60 3 re f`);
    y -= 10;
    if (page.subtitle) {
      for (const line of wrap(page.subtitle, 75)) {
        text("F1", 12, 48, line, "0.24 0.29 0.42");
        y -= 17;
      }
      y -= 8;
    }
    for (const paragraph of page.lines ?? []) {
      for (const line of wrap(paragraph, 88)) {
        text("F1", 11, 48, line, "0.18 0.22 0.35");
        y -= 15;
      }
      y -= 8;
    }
    for (const bullet of page.bullets ?? []) {
      const lines = wrap(bullet, 82);
      lines.forEach((line, i) => {
        if (i === 0) ops.push(`0.10 0.36 1 rg 52 ${y + 3} 4 4 re f`);
        text("F1", 11, 66, line, "0.18 0.22 0.35");
        y -= 15;
      });
      y -= 5;
    }
    if (page.code?.length) {
      const boxTop = y + 12;
      const boxHeight = page.code.length * 14 + 16;
      ops.push(`0.95 0.96 0.99 rg 48 ${boxTop - boxHeight} 516 ${boxHeight} re f`);
      y -= 4;
      for (const line of page.code) {
        text("F3", 10, 60, line, "0.10 0.20 0.45");
        y -= 14;
      }
      y -= 12;
    }
    ops.push(`BT 0.45 0.50 0.60 rg /F1 9 Tf 48 40 Td (${pdfText(footer)}) Tj ET`);
    streams.push(ops.join("\n"));
  }
  streams.forEach((s, i) => {
    streams[i] = `${s}\nBT 0.45 0.50 0.60 rg /F1 9 Tf 520 40 Td (Page ${i + 1} of ${streams.length}) Tj ET`;
  });
  return assemblePdf(streams, 612, 792);
}

/** Landscape certificate of completion. */
export function buildCertificatePdf(input: { name: string; title: string; typeLabel: string; issued: string; id: string }): Buffer {
  const w = 842;
  const h = 595;
  const ops: string[] = [];
  const centered = (font: string, size: number, y: number, value: string, rgb = "0.05 0.11 0.32") => {
    const approx = pdfText(value).length * size * (font === "F2" ? 0.56 : 0.5);
    ops.push(`BT ${rgb} rg /${font} ${size} Tf ${(w - approx) / 2} ${y} Td (${pdfText(value)}) Tj ET`);
  };
  ops.push("0.97 0.98 1 rg 0 0 842 595 re f");
  ops.push("0.10 0.36 1 RG 3 w 24 24 794 547 re S");
  ops.push("0.62 0.75 1 RG 1 w 34 34 774 527 re S");
  ops.push("0.10 0.36 1 rg 24 571 m 124 571 l 24 471 l f");
  ops.push("0.10 0.36 1 rg 818 24 m 718 24 l 818 124 l f");
  ops.push("0.96 0.72 0.12 rg 700 440 m 740 440 l 760 470 l 740 500 l 700 500 l 680 470 l f");
  centered("F2", 22, 500, "Proshikhon", "0.10 0.36 1");
  centered("F1", 10, 484, "Learn - Grow - Perform", "0.30 0.35 0.48");
  centered("F2", 40, 420, "CERTIFICATE");
  centered("F2", 18, 392, "OF COMPLETION");
  centered("F1", 13, 350, "This is to certify that", "0.24 0.29 0.42");
  centered("F2", 30, 305, input.name);
  ops.push("0.62 0.66 0.75 RG 1 w 250 292 m 592 292 l S");
  centered("F1", 13, 262, input.typeLabel.toLowerCase().includes("exam") ? "has successfully passed" : "has successfully completed", "0.24 0.29 0.42");
  centered("F2", 18, 236, input.title);
  centered("F1", 12, 210, "We appreciate your dedication and commitment to learning.", "0.30 0.35 0.48");
  ops.push(`BT 0.05 0.11 0.32 rg /F1 12 Tf 170 130 Td (${pdfText(input.issued)}) Tj ET`);
  ops.push("0.62 0.66 0.75 RG 1 w 130 122 m 300 122 l S");
  ops.push(`BT 0.30 0.35 0.48 rg /F1 10 Tf 162 106 Td (Date of Completion) Tj ET`);
  ops.push(`BT 0.05 0.11 0.32 rg /F4 20 Tf 590 130 Td (A. Rahman) Tj ET`);
  ops.push("0.62 0.66 0.75 RG 1 w 540 122 m 710 122 l S");
  ops.push(`BT 0.05 0.11 0.32 rg /F2 10 Tf 590 106 Td (Dr. A. Rahman) Tj ET`);
  ops.push(`BT 0.30 0.35 0.48 rg /F1 9 Tf 575 93 Td (Director, Proshikhon) Tj ET`);
  centered("F1", 9, 50, `Certificate ID: ${input.id}  -  Verify at https://proshikhon.org/verify/${input.id}`, "0.45 0.50 0.60");
  return assemblePdf([ops.join("\n")], w, h);
}

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer) {
  let c = 0xffffffff;
  for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** A standard ZIP archive (stored entries, no compression) that every unzip tool can open. */
export function buildZip(entries: { name: string; data: Buffer | string }[]): Buffer {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const entry of entries) {
    const data = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data, "utf8");
    const name = Buffer.from(entry.name, "utf8");
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(0, 8);
    local.writeUInt32LE(0, 10);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    locals.push(local, name, data);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt32LE(0, 12);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    centrals.push(central, name);
    offset += 30 + name.length + data.length;
  }
  const centralSize = centrals.reduce((s, b) => s + b.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, ...centrals, end]);
}

const xmlEscape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** A minimal Word document (.docx) with a heading and paragraphs. */
export function buildDocx(title: string, paragraphs: string[]): Buffer {
  const para = (text: string, bold = false, size = 22) =>
    `<w:p><w:r><w:rPr>${bold ? "<w:b/>" : ""}<w:sz w:val="${size}"/></w:rPr><w:t xml:space="preserve">${xmlEscape(text)}</w:t></w:r></w:p>`;
  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${para(title, true, 36)}${paragraphs.map((p) => para(p)).join("")}</w:body></w:document>`;
  return buildZip([
    {
      name: "[Content_Types].xml",
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`,
    },
    {
      name: "_rels/.rels",
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`,
    },
    { name: "word/document.xml", data: document },
  ]);
}

/** A short, gentle tone sequence as a real 16-bit PCM WAV file. */
export function buildWav(seconds: number): Buffer {
  const rate = 16000;
  const samples = Math.floor(rate * seconds);
  const data = Buffer.alloc(samples * 2);
  const notes = [523.25, 659.25, 783.99, 659.25];
  for (let i = 0; i < samples; i++) {
    const t = i / rate;
    const note = notes[Math.floor(t / 0.75) % notes.length];
    const env = Math.min(1, (t % 0.75) * 20) * Math.exp(-(t % 0.75) * 2.5);
    const value = Math.sin(2 * Math.PI * note * t) * env * 0.25;
    data.writeInt16LE(Math.round(value * 32767), i * 2);
  }
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(rate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}
