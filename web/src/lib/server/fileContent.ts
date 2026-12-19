import "server-only";
import type { MediaFile, SlidePage } from "@/lib/data/mediaFiles";

export function buildDownload(file: MediaFile): { body: Buffer; contentType: string } | null {
  switch (file.kind) {
    case "spreadsheet":
      return { body: Buffer.from(sampleDatasetCsv(), "utf8"), contentType: "text/csv; charset=utf-8" };
    case "notebook":
      return { body: Buffer.from(JSON.stringify(assignmentNotebook(), null, 1), "utf8"), contentType: "application/x-ipynb+json" };
    case "pdf":
      return { body: buildPdf(file.slides ?? (file.pageTitles ?? [file.name]).map((title) => ({ title }))), contentType: "application/pdf" };
    default:
      return null;
  }
}

function sampleDatasetCsv(): string {
  const cities = ["Dhaka", "Chattogram", "Sylhet", "Khulna", "Rajshahi", "Barishal", "Rangpur"];
  const plans = ["basic", "standard", "premium"];
  let seed = 42;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const rows = ["customer_id,age,income,city,plan,monthly_spend,signup_date,churned"];
  for (let i = 1; i <= 2000; i++) {
    const missing = (p: number) => rand() < p;
    const age = missing(0.04) ? "" : String(18 + Math.floor(rand() * 50));
    const income = missing(0.05) ? "" : String(20000 + Math.floor(rand() * 90000));
    const city = missing(0.02) ? "" : cities[Math.floor(rand() * cities.length)];
    const plan = plans[Math.floor(rand() * plans.length)];
    const spend = (rand() * 5000 + (rand() < 0.01 ? 40000 : 0)).toFixed(2);
    const month = String(1 + Math.floor(rand() * 12)).padStart(2, "0");
    const day = String(1 + Math.floor(rand() * 28)).padStart(2, "0");
    const date = missing(0.03) ? "" : `2025-${month}-${day}`;
    const churned = rand() < 0.27 ? 1 : 0;
    rows.push(`C-${String(i).padStart(5, "0")},${age},${income},${city},${plan},${spend},${date},${churned}`);
  }
  return rows.join("\n") + "\n";
}

function assignmentNotebook() {
  const md = (source: string) => ({ cell_type: "markdown", metadata: {}, source: source.split(/(?<=\n)/) });
  const code = (source: string) => ({ cell_type: "code", execution_count: null, metadata: {}, outputs: [], source: source.split(/(?<=\n)/) });
  return {
    nbformat: 4,
    nbformat_minor: 5,
    metadata: {
      kernelspec: { display_name: "Python 3", language: "python", name: "python3" },
      language_info: { name: "python" },
    },
    cells: [
      md("# Data Preprocessing Assignment\n\n**Course:** Introduction to Machine Learning  \n**Due:** Sep 23, 2026, 11:59 PM\n\nFill in each section. Explain every step in a Markdown cell."),
      code("import pandas as pd\nimport numpy as np\nimport matplotlib.pyplot as plt\n\ndf = pd.read_csv('Sample_Dataset.csv')\ndf.head()"),
      md("## 1. Explore the data\nShape, types and a first look at missing values."),
      code("print(df.shape)\ndf.info()\ndf.isna().sum()"),
      md("## 2. Handle missing values, duplicates and outliers"),
      code("# TODO: impute or drop missing values and explain your choice\n# TODO: remove duplicates\n# TODO: detect and treat outliers in monthly_spend\n"),
      md("## 3. Encode categorical features"),
      code("# TODO: encode `city` and `plan` (e.g. one-hot encoding)\n"),
      md("## 4. Scale numeric features"),
      code("# TODO: standardize or normalize `age`, `income` and `monthly_spend`\n"),
      md("## 5. Visualize before / after"),
      code("# TODO: plot distributions before and after preprocessing\n"),
      md("## 6. Summary\nDescribe the final dataset and why it is ready for model training."),
    ],
  };
}

function pdfText(value: string): string {
  return value
    .replace(/[–—]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/→/g, "->")
    .replace(/…/g, "...")
    .replace(/²/g, "2")
    .replace(/π/g, "pi")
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
    } else {
      line = (line + " " + word).trim();
    }
  }
  if (line) lines.push(line);
  return lines;
}

function pageStream(slide: SlidePage, pageNumber: number, total: number): string {
  const ops: string[] = [];
  const text = (font: "F1" | "F2", size: number, x: number, y: number, value: string, rgb = "0.05 0.11 0.32") =>
    ops.push(`BT ${rgb} rg /${font} ${size} Tf ${x} ${y} Td (${pdfText(value)}) Tj ET`);

  ops.push("0.10 0.36 1 rg 0 752 612 40 re f");
  text("F2", 14, 48, 766, "Proshikhon", "1 1 1");
  text("F1", 9, 400, 767, "Empowering Learners for a Brighter Tomorrow", "0.86 0.91 1");

  let y = 680;
  for (const line of wrap(slide.title, 40)) {
    text("F2", 24, 48, y, line);
    y -= 30;
  }
  ops.push(`0.10 0.36 1 rg 48 ${y + 12} 60 3 re f`);
  y -= 16;
  if (slide.subtitle) {
    for (const line of wrap(slide.subtitle, 70)) {
      text("F1", 13, 48, y, line, "0.24 0.29 0.42");
      y -= 18;
    }
    y -= 12;
  }
  for (const bullet of slide.bullets ?? []) {
    const lines = wrap(bullet, 82);
    ops.push(`0.10 0.36 1 rg 52 ${y + 3} 4 4 re f`);
    lines.forEach((line, i) => {
      text("F1", 11, 66, y, line, "0.18 0.22 0.35");
      y -= i === lines.length - 1 ? 22 : 15;
    });
  }
  for (const line of slide.footer ?? []) {
    text("F1", 11, 48, Math.max(y - 20, 90), line, "0.30 0.35 0.48");
    y -= 16;
  }
  text("F1", 9, 48, 40, "Introduction to Machine Learning - Proshikhon Learning Team", "0.45 0.50 0.60");
  text("F1", 9, 520, 40, `Page ${pageNumber} of ${total}`, "0.45 0.50 0.60");
  return ops.join("\n");
}

function buildPdf(slides: SlidePage[]): Buffer {
  const objects: string[] = [];
  const add = (body: string) => {
    objects.push(body);
    return objects.length;
  };

  const catalogId = add("");
  const pagesId = add("");
  const fontRegular = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  const fontBold = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");

  const pageIds = slides.map((slide, i) => {
    const stream = pageStream(slide, i + 1, slides.length);
    const contentId = add(`<< /Length ${Buffer.byteLength(stream, "latin1")} >>\nstream\n${stream}\nendstream`);
    return add(
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${fontRegular} 0 R /F2 ${fontBold} 0 R >> >> /Contents ${contentId} 0 R >>`,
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
  const xrefOffset = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, "latin1");
}
