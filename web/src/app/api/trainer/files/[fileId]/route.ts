import { NextResponse } from "next/server";
import { createReadStream, existsSync } from "node:fs";
import { Readable } from "node:stream";
import { bad } from "@/lib/server/learnerApi";
import { requireTrainer } from "@/lib/server/studioApi";
import { getItem, loadKind, readFile, readTrainerFile } from "@/lib/server/studioRepository";
import { buildCertificatePdf, buildDocumentPdf, buildWav, buildZip } from "@/lib/server/learnerFiles";
import { LINKED_TRAINER, learnerSubmissionRow } from "@/lib/server/bridge";
import { readSubmittedFileById } from "@/lib/server/submissionRepository";

export const dynamic = "force-dynamic";

const safe = (name: string) => name.replace(/[^\w.\- ()&]+/g, "").trim() || "download";
const types: Record<string, string> = {
  pdf: "application/pdf",
  zip: "application/zip",
  csv: "text/csv; charset=utf-8",
  txt: "text/plain; charset=utf-8",
  md: "text/plain; charset=utf-8",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  m4a: "audio/mp4",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  vtt: "text/vtt; charset=utf-8",
  srt: "text/plain; charset=utf-8",
};
const typeOf = (name: string) => types[name.split(".").pop()?.toLowerCase() ?? ""] ?? "application/octet-stream";

function file(body: Buffer | string, name: string, inline = false, request?: Request) {
  const buf = typeof body === "string" ? Buffer.from(body, "utf8") : body;
  const mime = typeOf(name);
  const rangeHeader = request?.headers.get("range");

  if (rangeHeader && rangeHeader.startsWith("bytes=") && buf.length > 0) {
    const parts = rangeHeader.replace(/bytes=/, "").split("-");
    const start = parseInt(parts[0], 10) || 0;
    const end = parts[1] ? parseInt(parts[1], 10) : buf.length - 1;
    if (start < buf.length && end < buf.length && start <= end) {
      const chunk = buf.subarray(start, end + 1);
      return new NextResponse(new Uint8Array(chunk), {
        status: 206,
        headers: {
          "Content-Type": mime,
          "Content-Range": `bytes ${start}-${end}/${buf.length}`,
          "Accept-Ranges": "bytes",
          "Content-Length": String(chunk.length),
          "X-Content-Type-Options": "nosniff",
          "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${safe(name)}"`,
          "Cache-Control": "public, max-age=3600",
        },
      });
    }
  }

  return new NextResponse(new Uint8Array(buf), {
    status: 200,
    headers: {
      "Content-Type": mime,
      "Content-Length": String(buf.length),
      "Accept-Ranges": "bytes",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${safe(name)}"`,
      "Cache-Control": "public, max-age=3600",
    },
  });
}

function streamFileFromDisk(absPath: string, name: string, totalSize: number, inline = false, request?: Request) {
  const mime = typeOf(name);
  const rangeHeader = request?.headers.get("range");

  if (rangeHeader && rangeHeader.startsWith("bytes=") && totalSize > 0) {
    const parts = rangeHeader.replace(/bytes=/, "").split("-");
    const start = parseInt(parts[0], 10) || 0;
    const end = parts[1] ? parseInt(parts[1], 10) : totalSize - 1;

    if (start < totalSize && end < totalSize && start <= end) {
      const chunkLength = end - start + 1;
      const nodeStream = createReadStream(absPath, { start, end });
      const webStream = Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;

      return new NextResponse(webStream, {
        status: 206,
        headers: {
          "Content-Type": mime,
          "Content-Range": `bytes ${start}-${end}/${totalSize}`,
          "Accept-Ranges": "bytes",
          "Content-Length": String(chunkLength),
          "X-Content-Type-Options": "nosniff",
          "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${safe(name)}"`,
          "Cache-Control": "public, max-age=86400",
        },
      });
    }
  }

  const nodeStream = createReadStream(absPath);
  const webStream = Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;

  return new NextResponse(webStream, {
    status: 200,
    headers: {
      "Content-Type": mime,
      "Content-Length": String(totalSize),
      "Accept-Ranges": "bytes",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${safe(name)}"`,
      "Cache-Control": "public, max-age=86400",
    },
  });
}

const csvCell = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[=+\-@]/.test(s)) s = `'${s}`;
  return /[",\n']/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csv = (rows: unknown[][]) => rows.map((r) => r.map(csvCell).join(",")).join("\n") + "\n";
const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

/** Placeholder content for seeded demo files that were never uploaded. */
function generatedBytes(name: string, title: string): { name: string; data: Buffer } {
  const ext = name.split(".").pop()?.toLowerCase();
  if (ext === "pdf")
    return {
      name,
      data: buildDocumentPdf([{ title: name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " "), subtitle: title, lines: [`Resource for "${title}".`], bullets: ["Review this material before the next lesson.", "Keep it handy while you practise."] }], title),
    };
  if (ext === "zip")
    return {
      name,
      data: buildZip([
        { name: "README.md", data: `# ${name}\n\nFiles for "${title}".\n` },
        { name: "index.html", data: `<!DOCTYPE html>\n<html lang="en"><head><meta charset="UTF-8"><title>${title}</title></head><body><h1>${title}</h1></body></html>\n` },
      ]),
    };
  if (ext === "mp3" || ext === "wav" || ext === "m4a") return { name: name.replace(/\.\w+$/, ".wav"), data: buildWav(8) };
  if (ext === "mp4" || ext === "mov" || ext === "webm") return { name: name.replace(/\.\w+$/, ".txt"), data: Buffer.from(`${title}\n\nThe original video file (${name}) is not bundled with this demo.\n`) };
  if (ext === "vtt") return { name, data: Buffer.from(`WEBVTT\n\n00:00.000 --> 00:05.000\n${title}\n`) };
  return { name: name.replace(/\.\w+$/, "") + (ext && ["txt", "md", "csv", "srt"].includes(ext) ? `.${ext}` : ".txt"), data: Buffer.from(`${title}\n\n${name}\n`) };
}

function generated(name: string, title: string) {
  const g = generatedBytes(name, title);
  return file(g.data, g.name);
}

export function GET(request: Request, { params }: { params: { fileId: string } }) {
  const id = decodeURIComponent(params.fileId);
  const url = new URL(request.url);
  const inline = url.searchParams.get("inline") === "1";

  // 1. Direct file from trainer_files (covers, promo videos, lesson media, etc.)
  const storedFile = readTrainerFile(id);
  if (storedFile) {
    if (storedFile.absPath && existsSync(storedFile.absPath)) {
      return streamFileFromDisk(storedFile.absPath, storedFile.name, storedFile.size, inline, request);
    }
    return file(storedFile.bytes, storedFile.name, inline, request);
  }

  // 2. Generated demo files
  if (id === "generated") {
    const name = (url.searchParams.get("name") ?? "").slice(0, 200);
    if (!name) return bad("File not found.", 404);
    return generated(name, (url.searchParams.get("title") ?? "Proshikhon").slice(0, 200));
  }

  // 3. Trainer-specific management and grading routes
  const { trainer, error } = requireTrainer();
  if (error) return error;
  const email = trainer.email;

  if (id.startsWith("learner-submission-")) {
    if (email !== LINKED_TRAINER) return bad("File not found.", 404);
    const sub = getItem(email, "submissions", id.slice(19));
    const link = learnerSubmissionRow(id.slice(19));
    if (!sub || !link) return bad("File not found.", 404);
    const stored = readSubmittedFileById(link.email, link.rowId);
    if (stored) return file(stored.bytes, stored.name, inline);
    return file(sub.note || "(empty submission)", `${sub.learnerName} - submission.txt`, inline);
  }

  if (id.startsWith("lesson-resources-")) {
    const [courseId, moduleId, lessonId] = id.slice(17).split("~");
    const course = getItem(email, "courses", courseId);
    const lesson = course?.modules.find((m) => m.id === moduleId)?.lessons.find((l) => l.id === lessonId);
    if (!course || !lesson) return bad("Lesson not found.", 404);
    const entries = lesson.resources
      .filter((r) => !r.url)
      .map((r) => {
        const stored = r.fileId ? readFile(email, r.fileId) : null;
        return stored ? { name: stored.name, data: stored.bytes } : generatedBytes(r.name, lesson.title);
      });
    const links = lesson.resources.filter((r) => r.url).map((r) => `${r.name}: ${r.url}`);
    if (links.length) entries.push({ name: "links.txt", data: Buffer.from(links.join("\n") + "\n") });
    if (!entries.length) return bad("This lesson has no resources.", 404);
    return file(buildZip(entries), `${lesson.title} - resources.zip`);
  }

  if (id.startsWith("lesson-media-")) {
    const [courseId, moduleId, lessonId] = id.slice(13).split("~");
    const lesson = getItem(email, "courses", courseId)?.modules.find((m) => m.id === moduleId)?.lessons.find((l) => l.id === lessonId);
    if (!lesson?.media) return bad("This lesson has no media file.", 404);
    const stored = lesson.media.fileId ? readTrainerFile(lesson.media.fileId) : null;
    if (stored) return file(stored.bytes, stored.name, inline, request);
    return file(generatedBytes(lesson.media.fileName, lesson.title).data, lesson.media.fileName, inline, request);
  }

  if (id.startsWith("certificate-")) {
    const c = getItem(email, "certificates", id.slice(12));
    if (!c) return bad("Certificate not found.", 404);
    return file(buildCertificatePdf({ name: c.learnerName, title: c.courseTitle, typeLabel: "Certificate of Completion", issued: day(c.issueDate), id: c.id }), `${c.learnerName} - ${c.courseTitle}.pdf`, inline);
  }

  if (id.startsWith("template-")) {
    const t = getItem(email, "templates", id.slice(9));
    if (!t) return bad("Template not found.", 404);
    return file(buildCertificatePdf({ name: "Learner Name", title: "Course Title", typeLabel: t.title, issued: day(new Date().toISOString()), id: "PRSH-CERT-XXXX" }), `${t.name} (Preview).pdf`, inline);
  }

  if (id === "export-certificates") {
    const rows = loadKind(email, "certificates");
    return file(csv([["Certificate ID", "Learner", "Email", "Course", "Issue Date", "Status"], ...rows.map((c) => [c.id, c.learnerName, c.email, c.courseTitle, day(c.issueDate), c.status])]), "issued-certificates.csv");
  }

  if (id.startsWith("export-submissions-")) {
    const a = getItem(email, "assignments", id.slice(19));
    if (!a) return bad("Assignment not found.", 404);
    const rows = loadKind(email, "submissions").filter((s) => s.assignmentId === a.id);
    return file(
      csv([["Learner", "Email", "Submitted", "File", "Status", "Late", "Marks", "Out of"], ...rows.map((s) => [s.learnerName, s.email, day(s.submittedAt), s.fileName, s.status, s.wasLate ? "Yes" : "No", s.marks ?? "", a.totalMarks])]),
      `${a.title} - submissions.csv`,
    );
  }

  if (id.startsWith("export-results-")) {
    const e = getItem(email, "exams", id.slice(15));
    if (!e) return bad("Exam not found.", 404);
    const rows = loadKind(email, "attempts").filter((a) => a.examId === e.id);
    return file(
      csv([
        ["Learner", "Email", "Attempt", "Submitted", "Auto Score", "Manual Review", "Final Score", "Result"],
        ...rows.map((a) => [a.learnerName, a.email, a.attempt, day(a.submittedAt), `${a.autoScore}%`, a.manual, a.finalScore === null ? "" : `${a.finalScore}%`, a.finalScore === null ? "Pending" : a.finalScore >= e.passing ? "Pass" : "Fail"]),
      ]),
      `${e.title} - results.csv`,
    );
  }

  if (id === "export-questions") {
    const rows = loadKind(email, "questions");
    return file(
      csv([
        ["ID", "Title", "Question", "Type", "Topic", "Difficulty", "Status", "Options", "Correct", "Tags", "Usage"],
        ...rows.map((q) => [q.id, q.title, q.text, q.type, q.topic, q.difficulty, q.status, q.options.join(" | "), q.correct.map((i) => q.options[i]).join(" | "), q.tags.join(" | "), q.usage]),
      ]),
      "question-bank.csv",
    );
  }

  if (id === "question-template") {
    return file(
      csv([
        ["Title", "Question", "Type", "Topic", "Difficulty", "Options", "Correct", "Explanation", "Tags"],
        ["HTML tag for links", "Which tag creates a hyperlink?", "MCQ", "HTML", "Easy", "<a> | <link> | <href> | <p>", "<a>", "The anchor tag creates links.", "html | links"],
      ]),
      "question-import-template.csv",
    );
  }

  if (id.startsWith("export-session-")) {
    const s = getItem(email, "sessions", id.slice(15));
    if (!s) return bad("Session not found.", 404);
    return file(
      buildDocumentPdf(
        [
          {
            title: `Session Analytics: ${s.title}`,
            subtitle: `${day(s.date)} · ${s.start} - ${s.end}`,
            bullets: [
              `Registered: ${s.registered}`,
              `Attended: ${s.attended} (${s.registered ? Math.round((s.attended / s.registered) * 100) : 0}%)`,
              `Average watch time: ${s.avgWatchMin} min`,
              `Chat messages: ${s.chatMessages}`,
              `Questions asked: ${s.questions}`,
              `Average rating: ${s.rating} (${s.responses} responses)`,
            ],
          },
          { title: "Device Breakdown", bullets: [`Desktop: ${s.devices.desktop}%`, `Mobile: ${s.devices.mobile}%`, `Tablet: ${s.devices.tablet}%`, `Others: ${s.devices.others}%`] },
          { title: "Top Engagement Moments", bullets: s.moments.map((m) => `${m.title} (${m.time}) - ${m.messages} messages`) },
          { title: "Learner Feedback", lines: s.feedback.map((f) => `${f.name} (${f.rating}/5): ${f.text}`) },
        ],
        `Proshikhon - ${s.title}`,
      ),
      `${s.title} - report.pdf`,
    );
  }

  const stored = readFile(email, id);
  if (!stored) return bad("File not found.", 404);
  return file(stored.bytes, stored.name, inline);
}
