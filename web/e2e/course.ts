import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type APIRequestContext } from "@playwright/test";

/** Builds test content through the same API the Training Studio uses. */
export async function api<T = any>(request: APIRequestContext, method: string, path: string, body?: unknown): Promise<T> {
  const response = await request.fetch(`/api/lms/${path}`, { method, data: body as object | undefined });
  const json = await response.json().catch(() => ({}));
  if (!response.ok()) throw new Error(`${method} ${path}: ${response.status()} ${json.message}`);
  return json.data as T;
}

export async function upload(request: APIRequestContext, fixture: string, mimeType: string) {
  const bytes = readFileSync(join(__dirname, "fixtures", fixture));
  const ticket = await api(request, "POST", "trainer/media/upload-init", { filename: fixture, mimeType, sizeBytes: bytes.length });
  const put = await request.put(ticket.parts[0].url, { data: bytes, headers: { "content-type": "application/octet-stream" } });
  expect(put.ok()).toBeTruthy();
  await api(request, "POST", `trainer/media/${ticket.assetId}/complete`, {
    uploadId: ticket.uploadId,
    parts: [{ partNumber: 1, etag: put.headers()["etag"] }],
  });
  let asset: any;
  await expect
    .poll(async () => (asset = await api(request, "GET", `trainer/media/${ticket.assetId}`)).status, { timeout: 120_000 })
    .toBe("READY");
  return asset;
}

/** A published course with one 12-second video segment. */
export async function videoCourse(trainer: APIRequestContext, title: string, segment: Record<string, unknown> = {}) {
  const course = await api(trainer, "POST", "trainer/courses", { title });
  const section = await api(trainer, "POST", `trainer/courses/${course.id}/modules`, { title: "Watch" });
  const video = await upload(trainer, "clip-24s.mp4", "video/mp4");
  await api(trainer, "PUT", `trainer/modules/${section.id}/segments`, {
    segments: [{ mediaAssetId: video.id, title: "Part A", startSec: 0, endSec: 12, ...segment }],
  });
  await api(trainer, "POST", `trainer/courses/${course.id}/publish`, {});
  return { courseId: course.id as string, moduleId: section.id as string };
}

/** A published course with three narrated pages in one segment. */
export async function slideCourse(trainer: APIRequestContext, title: string) {
  const course = await api(trainer, "POST", "trainer/courses", { title });
  const section = await api(trainer, "POST", `trainer/courses/${course.id}/modules`, { title: "Read" });
  const pdf = await upload(trainer, "three-pages.pdf", "application/pdf");
  await api(trainer, "PUT", `trainer/modules/${section.id}/segments`, {
    segments: [{ mediaAssetId: pdf.id, title: "Three pages", slideStartPage: 1, slideEndPage: 3 }],
  });
  for (const slide of pdf.slides) {
    await api(trainer, "POST", `trainer/slides/${slide.id}/voiceover/tts`, { language: "en-US", narrationScript: `Page ${slide.pageNumber}. Keep every exit clear.` });
  }
  // page 1 gets a transcript too long for its box, so it has to be scrolled
  const first = pdf.slides.find((s: any) => s.pageNumber === 1);
  await api(trainer, "PATCH", `trainer/slides/${first.id}`, { narrationScript: Array(12).fill("Keep every exit clear and report damaged extinguishers.").join("\n") });
  await api(trainer, "POST", `trainer/courses/${course.id}/publish`, {});
  return { courseId: course.id as string, moduleId: section.id as string };
}
