import { getSlideForPage, type MediaFile } from "@/lib/data/mediaFiles";

const CSV_ROWS = [
  ["customer_id", "age", "income", "city", "signup_date", "churned"],
  ["C-1001", "34", "54000", "Dhaka", "2025-01-14", "0"],
  ["C-1002", "", "38500", "Chattogram", "2025-02-03", "1"],
  ["C-1003", "41", "", "Sylhet", "2025-02-18", "0"],
  ["C-1004", "29", "61200", "Dhaka", "", "0"],
  ["C-1005", "52", "72800", "Khulna", "2025-03-09", "1"],
  ["C-1006", "27", "43000", "Rajshahi", "2025-03-15", "0"],
  ["C-1007", "38", "68900", "Dhaka", "2025-03-22", "0"],
  ["C-1008", "45", "51400", "Chattogram", "2025-04-02", "1"],
];

function toAscii(input: string): string {
  return input
    .replace(/[•·]/g, "-")
    .replace(/[—–]/g, " - ")
    .replace(/→/g, "->")
    .replace(/←/g, "<-")
    .replace(/²/g, "^2")
    .replace(/π/g, "pi")
    .replace(/∇/g, "grad ")
    .replace(/η/g, "eta")
    .replace(/σ/g, "sigma")
    .replace(/∈/g, "in")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/é/g, "e")
    .replace(/[^\x20-\x7E]/g, "");
}

function escapePdfText(input: string): string {
  return toAscii(input)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapText(text: string, maxChars: number): string[] {
  const words = toAscii(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [""];
}

function buildPdfBytes(file: MediaFile): Uint8Array {
  const totalPages = file.pages ?? (file.slides?.length || file.pageTitles?.length || 1);
  const objects: string[] = [];

  const pageObjectIds: number[] = [];
  const pageStreams: string[] = [];

  for (let p = 1; p <= totalPages; p++) {
    const slide = getSlideForPage(file, p);
    const ops: string[] = [];

    ops.push("0.10 0.36 1.00 rg");
    ops.push("48 532 516 4 re f");

    ops.push("0.88 0.93 1.00 rg");
    ops.push("48 42 516 2 re f");

    ops.push("BT");
    ops.push("/F2 16 Tf");
    ops.push("0.10 0.36 1.00 rg");
    ops.push("48 505 Td");
    ops.push(`(${escapePdfText("Proshikhon")}) Tj`);
    ops.push("ET");

    ops.push("BT");
    ops.push("/F2 8 Tf");
    ops.push("0.05 0.11 0.32 rg");
    ops.push("48 493 Td");
    ops.push(`(${escapePdfText("Learn - Grow - Perform")}) Tj`);
    ops.push("ET");

    ops.push("BT");
    ops.push("/F1 9 Tf");
    ops.push("0.12 0.25 0.68 rg");
    ops.push("410 505 Td");
    ops.push(`(${escapePdfText("Empowering Learners")}) Tj`);
    ops.push("0 -12 Td");
    ops.push(`(${escapePdfText("for a Brighter Tomorrow")}) Tj`);
    ops.push("ET");

    if (p === 1) {
      const titleLines = wrapText(slide.title, 36);
      let y = 365;
      for (const line of titleLines) {
        ops.push("BT");
        ops.push("/F2 26 Tf");
        ops.push("0.05 0.11 0.32 rg");
        ops.push(`48 ${y} Td`);
        ops.push(`(${escapePdfText(line)}) Tj`);
        ops.push("ET");
        y -= 32;
      }

      ops.push("0.10 0.25 0.68 rg");
      ops.push(`48 ${y + 10} 64 4 re f`);
      y -= 18;

      if (slide.subtitle) {
        const subLines = wrapText(slide.subtitle, 62);
        for (const line of subLines) {
          ops.push("BT");
          ops.push("/F1 13 Tf");
          ops.push("0.29 0.35 0.48 rg");
          ops.push(`48 ${y} Td`);
          ops.push(`(${escapePdfText(line)}) Tj`);
          ops.push("ET");
          y -= 18;
        }
      }

      if (slide.footer?.length) {
        let fy = 95;
        for (const fLine of slide.footer) {
          ops.push("BT");
          ops.push("/F1 10 Tf");
          ops.push("0.39 0.45 0.55 rg");
          ops.push(`48 ${fy} Td`);
          ops.push(`(${escapePdfText(fLine)}) Tj`);
          ops.push("ET");
          fy -= 14;
        }
      }
    } else {
      ops.push("BT");
      ops.push("/F2 10 Tf");
      ops.push("0.10 0.36 1.00 rg");
      ops.push("48 430 Td");
      ops.push(`(${escapePdfText(`PAGE ${p} OF ${totalPages}`)}) Tj`);
      ops.push("ET");

      let y = 402;
      const titleLines = wrapText(slide.title, 44);
      for (const line of titleLines) {
        ops.push("BT");
        ops.push("/F2 21 Tf");
        ops.push("0.05 0.11 0.32 rg");
        ops.push(`48 ${y} Td`);
        ops.push(`(${escapePdfText(line)}) Tj`);
        ops.push("ET");
        y -= 26;
      }

      ops.push("0.10 0.25 0.68 rg");
      ops.push(`48 ${y + 10} 52 3 re f`);
      y -= 14;

      if (slide.subtitle) {
        const subLines = wrapText(slide.subtitle, 72);
        for (const line of subLines) {
          ops.push("BT");
          ops.push("/F2 12 Tf");
          ops.push("0.29 0.35 0.48 rg");
          ops.push(`48 ${y} Td`);
          ops.push(`(${escapePdfText(line)}) Tj`);
          ops.push("ET");
          y -= 18;
        }
      }

      y -= 10;
      for (const bullet of slide.bullets ?? []) {
        const bLines = wrapText(bullet, 72);
        ops.push("0.15 0.39 0.92 rg");
        ops.push(`52 ${y + 2} 5 5 re f`);

        for (let i = 0; i < bLines.length; i++) {
          ops.push("BT");
          ops.push("/F1 11.5 Tf");
          ops.push("0.20 0.25 0.33 rg");
          ops.push(`68 ${y} Td`);
          ops.push(`(${escapePdfText(bLines[i])}) Tj`);
          ops.push("ET");
          y -= 16;
        }
        y -= 8;
      }

      const footerText = (slide.footer ?? ["Prepared by", file.uploadedBy, "September 2026"]).join("  |  ");
      ops.push("BT");
      ops.push("/F1 9 Tf");
      ops.push("0.39 0.45 0.55 rg");
      ops.push("48 56 Td");
      ops.push(`(${escapePdfText(`${footerText}   -   Page ${p} / ${totalPages}`)}) Tj`);
      ops.push("ET");
    }

    pageStreams.push(ops.join("\n"));
  }

  for (let i = 0; i < totalPages; i++) {
    pageObjectIds.push(5 + i * 2);
  }

  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj");
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${totalPages} >>\nendobj`,
  );
  objects.push("3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj");
  objects.push("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj");

  for (let i = 0; i < totalPages; i++) {
    const pageObjId = 5 + i * 2;
    const contentObjId = 6 + i * 2;
    const stream = pageStreams[i];
    objects.push(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 576] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj`,
    );
    objects.push(
      `${contentObjId} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj`,
    );
  }

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += `${obj}\n`;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new TextEncoder().encode(pdf);
}

export function triggerMediaFileDownload(file: MediaFile): void {
  let blob: Blob;
  let downloadName = file.name;

  if (file.kind === "spreadsheet") {
    const csv = CSV_ROWS.map((row) => row.join(",")).join("\r\n") + "\r\n";
    blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  } else if (file.kind === "notebook") {
    const notebook = {
      cells: [
        {
          cell_type: "markdown",
          metadata: {},
          source: [`# ${file.course.title}\n`, `**File:** ${file.name}  \n`, `**Instructor:** ${file.uploadedBy}\n`],
        },
        {
          cell_type: "code",
          execution_count: 1,
          metadata: {},
          outputs: [],
          source: ["import pandas as pd\n", "import numpy as np\n"],
        },
        {
          cell_type: "code",
          execution_count: 2,
          metadata: {},
          outputs: [],
          source: ["df = pd.read_csv('Sample_Dataset.csv')\n", "df.head()\n"],
        },
        {
          cell_type: "code",
          execution_count: null,
          metadata: {},
          outputs: [],
          source: ["# Handle missing values\n", "df.isna().sum()\n"],
        },
        {
          cell_type: "code",
          execution_count: null,
          metadata: {},
          outputs: [],
          source: ["# Encode categorical features and scale numeric ones\n"],
        },
      ],
      metadata: {
        kernelspec: { display_name: "Python 3", language: "python", name: "python3" },
        language_info: { name: "python", version: "3.11" },
      },
      nbformat: 4,
      nbformat_minor: 5,
    };
    blob = new Blob([JSON.stringify(notebook, null, 2)], { type: "application/x-ipynb+json" });
  } else if (file.kind === "pdf" || file.kind === "slides") {
    const pdfBytes = buildPdfBytes(file);
    blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: "application/pdf" });
    if (file.kind === "slides" && !downloadName.toLowerCase().endsWith(".pdf")) {
      downloadName = `${downloadName.replace(/\.[^.]+$/, "")}.pdf`;
    }
  } else {
    const info = [
      `Proshikhon LMS - Media Resource`,
      `File: ${file.name}`,
      `Course: ${file.course.title}`,
      `Uploaded by: ${file.uploadedBy}`,
      `Uploaded on: ${file.uploadedOn}`,
      `Size: ${file.size}`,
      file.duration ? `Duration: ${file.duration}` : "",
    ]
      .filter(Boolean)
      .join("\r\n");
    blob = new Blob([info], { type: "application/octet-stream" });
  }

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = downloadName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
