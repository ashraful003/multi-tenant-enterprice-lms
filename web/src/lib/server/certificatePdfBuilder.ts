import "server-only";

function pdfText(value: string): string {
  return value
    .replace(/[–—]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/·/g, " * ")
    .replace(/❖/g, "*")
    .replace(/→/g, "->")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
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
  const serif = add("<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>");
  const script = add("<< /Type /Font /Subtype /Type1 /BaseFont /Times-BoldItalic /Encoding /WinAnsiEncoding >>");
  const italic = add("<< /Type /Font /Subtype /Type1 /BaseFont /Times-Italic /Encoding /WinAnsiEncoding >>");

  const pageIds = streams.map((stream) => {
    const contentId = add(`<< /Length ${Buffer.byteLength(stream, "latin1")} >>\nstream\n${stream}\nendstream`);
    return add(
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /Font << /F1 ${regular} 0 R /F2 ${bold} 0 R /F3 ${serif} 0 R /F4 ${script} 0 R /F5 ${italic} 0 R >> >> /Contents ${contentId} 0 R >>`,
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

export interface EnterpriseCertificatePdfInput {
  orgName?: string;
  tagline?: string;
  recipientName?: string;
  courseTitle?: string;
  credentialId?: string;
  issueDate?: string;
  signatureName?: string;
  signatureTitle?: string;
  footerText?: string;
}

export function buildEnterpriseCertificatePdf(input: EnterpriseCertificatePdfInput): Buffer {
  const w = 842; // A4 landscape width (points)
  const h = 595; // A4 landscape height (points)
  const ops: string[] = [];

  const orgName = input.orgName || "Acme Corp";
  const tagline = input.tagline || "LEARN - GROW - SUCCEED - TOGETHER";
  const recipientName = input.recipientName || "Md. Ashraful Alam";
  const courseTitle = input.courseTitle || "Enterprise Cloud Architecture";
  const credentialId = input.credentialId || "PRK-2024-8842";
  const issueDate = input.issueDate || "March 15, 2024";
  const signatureName = input.signatureName || "Ashraful Alam";
  const signatureTitle = input.signatureTitle || "Authorized Signature";
  const footerText = input.footerText || `Powered by ${orgName}`;

  // Helper for centered text
  const centered = (font: string, size: number, y: number, textVal: string, rgb = "0.04 0.11 0.24") => {
    const clean = pdfText(textVal);
    const approxW = clean.length * size * (font === "F2" || font === "F4" ? 0.54 : 0.48);
    const x = Math.max(30, (w - approxW) / 2);
    ops.push(`BT ${rgb} rg /${font} ${size} Tf ${x.toFixed(1)} ${y.toFixed(1)} Td (${clean}) Tj ET`);
  };

  // 1. Clean crisp white canvas
  ops.push("1 1 1 rg 0 0 842 595 re f");

  // 2. Top-Left Corner Geometric Accent (Midnight navy + dual metallic gold stripes)
  ops.push("0.03 0.08 0.17 rg 0 595 m 95 595 l 0 500 l f");
  ops.push("0.77 0.61 0.15 RG 2.5 w 102 595 m 0 493 l S");
  ops.push("0.05 0.12 0.25 RG 3 w 107 595 m 0 488 l S");
  ops.push("0.83 0.69 0.24 RG 1.5 w 111 595 m 0 484 l S");

  // 3. Bottom-Right Corner Geometric Accent (Midnight navy + dual metallic gold stripes)
  ops.push("0.03 0.08 0.17 rg 842 0 m 747 0 l 842 95 l f");
  ops.push("0.77 0.61 0.15 RG 2.5 w 740 0 m 842 102 l S");
  ops.push("0.05 0.12 0.25 RG 3 w 735 0 m 842 107 l S");
  ops.push("0.83 0.69 0.24 RG 1.5 w 731 0 m 842 111 l S");

  // 4. Double Gold Ornate Frame
  ops.push("0.77 0.61 0.15 RG 1.5 w 22 22 798 551 re S");
  ops.push("0.83 0.69 0.24 RG 0.8 w 26 26 790 543 re S");

  // Corner Gold Diamond Accents on the frame
  const drawDiamond = (cx: number, cy: number, r: number) => {
    ops.push(`0.83 0.69 0.24 rg ${cx} ${cy + r} m ${cx + r} ${cy} l ${cx} ${cy - r} l ${cx - r} ${cy} l f`);
  };
  drawDiamond(24, 571, 3.5);
  drawDiamond(818, 571, 3.5);
  drawDiamond(24, 24, 3.5);
  drawDiamond(818, 24, 3.5);

  // 5. Header: Acme Corp + Tagline
  centered("F2", 20, 526, orgName, "0.04 0.11 0.24");

  // Tagline flanked by subtle horizontal rules
  ops.push("0.78 0.82 0.88 RG 0.8 w 250 514 m 320 514 l S");
  ops.push("0.78 0.82 0.88 RG 0.8 w 522 514 m 592 514 l S");
  centered("F2", 8, 511, tagline, "0.45 0.50 0.60");

  // 6. Main Diploma Title: CERTIFICATE OF COMPLETION
  centered("F3", 26, 460, "CERTIFICATE OF COMPLETION", "0.04 0.11 0.24");

  // Sub-header flanked by gold rules
  ops.push("0.80 0.65 0.24 RG 0.8 w 280 436 m 340 436 l S");
  ops.push("0.80 0.65 0.24 RG 0.8 w 502 436 m 562 436 l S");
  centered("F2", 9, 433, "THIS CERTIFIES THAT", "0.35 0.40 0.50");

  // Centered gold diamond ornament
  drawDiamond(421, 420, 3.5);

  // 7. Recipient Name: Md. Ashraful Alam in elegant calligraphic script
  centered("F4", 34, 380, recipientName, "0.04 0.11 0.24");

  // Thin gold underline accent rule under name
  ops.push("0.80 0.65 0.24 RG 0.9 w 280 370 m 562 370 l S");

  // 8. Completion Statement & Course Details
  centered("F1", 11, 348, "has successfully completed the", "0.35 0.40 0.50");
  centered("F2", 18, 324, courseTitle, "0.04 0.11 0.24");
  centered("F1", 9.5, 298, `program offered by ${orgName}. This certificate recognizes your dedication, hard work and`, "0.40 0.45 0.55");
  centered("F1", 9.5, 284, "successful completion of all requirements.", "0.40 0.45 0.55");

  // 9. Bottom Row: 4 Equidistant Items (Credential ID, Logo Seal, Completion Date, Authorized Signature)
  // Horizontal dividing baseline
  ops.push("0.90 0.92 0.96 RG 0.8 w 50 190 m 792 190 l S");

  // Item 1: Credential ID badge
  // Rounded card rectangle
  ops.push("0.95 0.97 1 rg 0.80 0.88 1 RG 0.8 w 55 132 145 38 re B");
  ops.push(`BT 0.45 0.50 0.60 rg /F2 7 Tf 75 154 Td (CREDENTIAL ID) Tj ET`);
  ops.push(`BT 0.04 0.11 0.24 rg /F2 10.5 Tf 75 140 Td (${pdfText(credentialId)}) Tj ET`);
  // Vertical divider 1
  ops.push("0.78 0.82 0.88 RG 0.8 w 218 132 m 218 170 l S");

  // Item 2: Gold Seal Medallion (Center at X = 328, Y = 151)
  // Ribbon tails
  ops.push("0.05 0.13 0.28 rg 316 135 m 308 108 l 318 114 l 328 108 l 326 135 l f");
  ops.push("0.08 0.18 0.38 rg 330 135 m 328 108 l 338 114 l 348 108 l 340 135 l f");
  // Outer gold circle/square base
  ops.push("0.92 0.76 0.26 rg 306 130 44 44 re f");
  // Inner navy circle
  ops.push("0.04 0.11 0.24 rg 312 135 32 32 re f");
  ops.push("BT 1 1 1 rg /F2 12 Tf 322 146 Td (A) Tj ET");

  // Item 3: Completion Date badge
  ops.push("0.95 0.97 1 rg 0.80 0.88 1 RG 0.8 w 435 132 145 38 re B");
  ops.push(`BT 0.45 0.50 0.60 rg /F2 7 Tf 455 154 Td (COMPLETION DATE) Tj ET`);
  ops.push(`BT 0.04 0.11 0.24 rg /F2 10.5 Tf 455 140 Td (${pdfText(issueDate)}) Tj ET`);
  // Vertical divider 2
  ops.push("0.78 0.82 0.88 RG 0.8 w 598 132 m 598 170 l S");

  // Item 4: Authorized Signature
  ops.push(`BT 0.04 0.11 0.24 rg /F4 16 Tf 645 156 Td (${pdfText(signatureName)}) Tj ET`);
  ops.push("0.65 0.70 0.78 RG 0.9 w 630 148 m 775 148 l S");
  ops.push(`BT 0.04 0.11 0.24 rg /F2 8 Tf 665 138 Td (${pdfText(signatureName.toUpperCase())}) Tj ET`);
  ops.push(`BT 0.45 0.50 0.60 rg /F1 7.5 Tf 660 128 Td (${pdfText(signatureTitle)}) Tj ET`);

  // 10. Footer Bar
  ops.push(`BT 0.35 0.40 0.50 rg /F2 8 Tf 50 38 Td (${pdfText(footerText)}) Tj ET`);
  ops.push(`BT 0.45 0.50 0.60 rg /F2 8 Tf 670 38 Td (LEARN  /  BUILD  /  GROW) Tj ET`);

  return assemblePdf([ops.join("\n")], w, h);
}
