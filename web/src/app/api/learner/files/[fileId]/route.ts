import { NextResponse } from "next/server";
import { allCourses, getCourse, getLesson, getModule, type Course, type Lesson, type Module, type Resource } from "@/lib/learner/catalog";
import { certificateFor, certificatesFor } from "@/lib/server/certificates";
import { bad, requireLearner } from "@/lib/server/learnerApi";
import { buildCertificatePdf, buildDocumentPdf, buildDocx, buildWav, buildZip, type PdfPage } from "@/lib/server/learnerFiles";

export const dynamic = "force-dynamic";

type Found = { resource: Resource; course: Course; mod?: Module; lesson?: Lesson };

function locate(fileId: string): Found | null {
  for (const course of allCourses) {
    for (const resource of course.resources) if (resource.id === fileId) return { resource, course };
    for (const mod of course.modules) {
      for (const resource of mod.resources) if (resource.id === fileId) return { resource, course, mod };
      for (const resource of mod.quiz?.relatedResources ?? []) if (resource.id === fileId) return { resource, course, mod };
      for (const a of mod.assignment?.resources ?? []) {
        if (a.resourceId === fileId) return { resource: { id: a.resourceId, name: a.name, format: a.kind === "folder" ? "ZIP" : "PDF" }, course, mod };
      }
      for (const lesson of mod.lessons) {
        for (const resource of lesson.resources) if (resource.id === fileId) return { resource, course, mod, lesson };
        for (const resource of lesson.quiz?.relatedResources ?? []) if (resource.id === fileId) return { resource, course, mod, lesson };
      }
    }
  }
  return null;
}

const safe = (name: string) => name.replace(/[^\w.\- ()&]+/g, "").trim() || "download";

function file(body: Buffer, name: string, type: string, inline = false) {
  return new NextResponse(new Uint8Array(body), {
    headers: {
      "Content-Type": type,
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${safe(name)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}

function pagesFor(found: Found): PdfPage[] {
  const { course, mod, lesson, resource } = found;
  const heading = lesson ? `${lesson.number} ${lesson.title}` : mod ? `Module ${mod.number}: ${mod.title}` : course.title;
  const pages: PdfPage[] = [
    {
      title: `${resource.name.replace(/\s*\((PDF|ZIP|PY|DOCX)\)$/, "")}: ${heading}`,
      subtitle: lesson?.subtitle ?? mod?.subtitle ?? course.subtitle,
      lines: [lesson?.about ?? course.about],
      bullets: lesson?.objectives ?? mod?.objectives ?? course.learn,
    },
  ];
  if (lesson?.article) {
    for (const block of lesson.article) {
      const last = pages[pages.length - 1];
      if (block.type === "h") pages.push({ title: block.text, lines: [] });
      else if (block.type === "p") (last.lines ??= []).push(block.text);
      else if (block.type === "takeaway") (last.lines ??= []).push(`${block.title}: ${block.text}`);
      else if (block.type === "code") last.code = block.lines;
      else if (block.type === "table") last.bullets = block.rows.map((row) => row.join("  -  "));
    }
  } else if (lesson) {
    pages.push({ title: "Key Topics", bullets: lesson.topics });
    if (lesson.codeArt) pages.push({ title: "Code Example", code: lesson.codeArt });
  } else if (mod) {
    pages.push({ title: "Lessons in this module", bullets: mod.lessons.map((l) => `${l.number} ${l.title} (${l.durationLabel})`) });
  }
  if (/exercise|practice/i.test(resource.name)) {
    pages.push({ title: "Practice Exercises", bullets: ["Exercise 1: Recreate the example from the lesson.", "Exercise 2: Change the example to solve a new problem.", "Exercise 3: Explain your solution in your own words.", "Bonus: Share your solution in the discussion forum."] });
  }
  return pages;
}

function zipFor(found: Found): Buffer {
  const { course, mod, lesson, resource } = found;
  const title = lesson?.title ?? mod?.title ?? course.title;
  const readme = `# ${resource.name}\n\n${course.title}${mod ? ` - Module ${mod.number}: ${mod.title}` : ""}${lesson ? ` - ${lesson.number} ${lesson.title}` : ""}\n\nOpen the files in this folder to follow along with "${title}".\n`;
  if (course.id.startsWith("web-") || course.id === "introduction-to-web-design") {
    return buildZip([
      { name: "README.md", data: readme },
      { name: "index.html", data: `<!DOCTYPE html>\n<html lang="en">\n  <head>\n    <meta charset="UTF-8">\n    <title>${title}</title>\n    <link rel="stylesheet" href="style.css">\n  </head>\n  <body>\n    <h1>${title}</h1>\n    <p>Edit this page to practise what you learned.</p>\n  </body>\n</html>\n` },
      { name: "style.css", data: "body {\n  font-family: system-ui, sans-serif;\n  margin: 2rem;\n  color: #0d1b52;\n}\n\nh1 {\n  color: #1a5cff;\n}\n" },
    ]);
  }
  if (/dataset/i.test(resource.name)) {
    const rows = ["id,value,category"];
    for (let i = 1; i <= 50; i++) rows.push(`${i},${(i * 37) % 100},${["A", "B", "C"][i % 3]}`);
    return buildZip([{ name: "README.md", data: readme }, { name: "data.csv", data: rows.join("\n") + "\n" }]);
  }
  return buildZip([
    { name: "README.md", data: readme },
    { name: "example.py", data: pythonFor(found) },
  ]);
}

function pythonFor(found: Found) {
  const art = found.lesson?.codeArt;
  const body = art?.length ? art.join("\n") : "items = [1, 2, 3]\nfor item in items:\n    print(item)";
  return `# ${found.lesson ? `${found.lesson.number} ${found.lesson.title}` : found.course.title}\n# ${found.course.title} - Proshikhon\n\nitems = ["apple", "banana", "cherry"]\n\n${body}\n`;
}

function readingLinksHtml(found: Found) {
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const topic = found.mod?.title ?? found.course.title;
  const links = [
    ["MDN Web Docs", "https://developer.mozilla.org/"],
    ["Python Documentation", "https://docs.python.org/3/"],
    ["W3C Standards", "https://www.w3.org/standards/"],
    ["Khan Academy Computing", "https://www.khanacademy.org/computing"],
  ];
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Additional Reading: ${esc(topic)}</title><style>body{font-family:system-ui,sans-serif;max-width:640px;margin:40px auto;padding:0 16px;color:#0d1b52}a{color:#1a5cff}li{margin:10px 0}</style></head><body><h1>Additional Reading</h1><p>${esc(found.course.title)} — ${esc(topic)}</p><ul>${links
    .map(([name, href]) => `<li><a href="${href}" target="_blank" rel="noopener noreferrer">${esc(name)}</a></li>`)
    .join("")}</ul></body></html>`;
}

function courseFromKey(key: string) {
  const [c, m, l] = key.split("~");
  const course = getCourse(c);
  const mod = course && m ? getModule(course, m) : undefined;
  const lesson = mod && l ? getLesson(mod, l) : undefined;
  return { course, mod, lesson };
}

export function GET(_request: Request, { params }: { params: { fileId: string } }) {
  const { learner, error } = requireLearner();
  if (error) return error;
  const fileId = decodeURIComponent(params.fileId);

  if (fileId.startsWith("syllabus-")) {
    const course = getCourse(fileId.slice(9));
    if (!course) return bad("File not found.", 404);
    const pages: PdfPage[] = [
      { title: `${course.title} - Syllabus`, subtitle: course.subtitle, lines: [course.about, `Instructor: ${course.instructor.name}, ${course.instructor.title}`, `Level: ${course.level}  |  Duration: ${course.durationLabel}`], bullets: course.learn },
      ...course.modules.map((m) => ({ title: `Module ${m.number}: ${m.title}`, subtitle: m.subtitle, bullets: m.lessons.map((l) => `${l.number} ${l.title} (${l.durationLabel})`) })),
    ];
    return file(buildDocumentPdf(pages, `${course.title} - Course Syllabus`), `${course.title} Syllabus.pdf`, "application/pdf");
  }

  if (fileId.startsWith("lessonpdf-") || fileId.startsWith("audio-")) {
    const { course, mod, lesson } = courseFromKey(fileId.replace(/^(lessonpdf|audio)-/, ""));
    if (!course || !mod || !lesson) return bad("File not found.", 404);
    if (fileId.startsWith("audio-")) return file(buildWav(12), `${lesson.number} ${lesson.title}.wav`, "audio/wav");
    return file(buildDocumentPdf(pagesFor({ resource: { id: fileId, name: "Lesson Notes (PDF)", format: "PDF" }, course, mod, lesson }), `${course.title} - ${lesson.number} ${lesson.title}`), `${lesson.number} ${lesson.title}.pdf`, "application/pdf");
  }

  if (fileId === "certificates-all") {
    const entries = certificatesFor(learner.email).map((c) => ({ name: `${c.title} - ${c.typeLabel}.pdf`, data: buildCertificatePdf({ name: learner.name, title: c.title, typeLabel: c.typeLabel, issued: c.issued, id: c.id }) }));
    return file(buildZip(entries), "My Certificates.zip", "application/zip");
  }

  if (fileId.startsWith("certificate-")) {
    const cert = certificateFor(learner.email, fileId.slice(12));
    if (!cert) return bad("Certificate not found.", 404);
    return file(buildCertificatePdf({ name: learner.name, title: cert.title, typeLabel: cert.typeLabel, issued: cert.issued, id: cert.id }), `${cert.title} Certificate.pdf`, "application/pdf");
  }

  const found = locate(fileId);
  if (!found) return bad("File not found.", 404);
  const base = found.resource.name.replace(/\s*\((PDF|ZIP|PY|DOCX)\)$/, "");
  switch (found.resource.format) {
    case "PDF":
      return file(buildDocumentPdf(pagesFor(found), `${found.course.title} - ${base}`), `${base}.pdf`, "application/pdf");
    case "ZIP":
      return file(zipFor(found), `${base}.zip`, "application/zip");
    case "PY":
      return file(Buffer.from(pythonFor(found), "utf8"), `${base.replace(/\s+/g, "_").toLowerCase()}.py`, "text/x-python; charset=utf-8");
    case "DOCX":
      return file(
        buildDocx(`${base}: ${found.lesson?.title ?? found.mod?.title ?? found.course.title}`, [found.lesson?.about ?? found.course.about, ...(found.lesson?.objectives ?? found.course.learn)]),
        `${base}.docx`,
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      );
    case "LINK":
      return file(Buffer.from(readingLinksHtml(found), "utf8"), `${base}.html`, "text/html; charset=utf-8", true);
  }
}
