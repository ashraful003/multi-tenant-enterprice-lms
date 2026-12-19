import "server-only";
import { getItem, loadKind, logActivity, putItem, removeItem } from "./studioRepository";
import { LINKED_TRAINER, onCertificateIssued, onExamGraded, onGraded, onReviewReply, onTrainerMessage } from "./bridge";
import { notifyCourseEnrolledLearners } from "./notificationsRepository";
import type {
  ContentStatus,
  CourseStatus,
  LessonType,
  QuestionStatus,
  QuestionType,
  StudioAssignment,
  StudioCourse,
  StudioExam,
  StudioLesson,
  StudioModule,
  StudioQuestion,
  StudioResource,
} from "@/lib/studio/types";

export class ActionError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

type P = Record<string, unknown>;
const now = () => new Date().toISOString();
const newId = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function str(v: unknown, label: string, max: number, opts: { required?: boolean } = {}) {
  const s = typeof v === "string" ? v.trim() : "";
  if (opts.required && !s) throw new ActionError(`${label} is required.`);
  if (s.length > max) throw new ActionError(`${label} must be ${max} characters or fewer.`);
  return s;
}
function num(v: unknown, label: string, min: number, max: number) {
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || n > max) throw new ActionError(`${label} must be between ${min} and ${max}.`);
  return n;
}
const bool = (v: unknown) => v === true;
function oneOf<T extends string>(v: unknown, list: readonly T[], label: string): T {
  if (typeof v !== "string" || !list.includes(v as T)) throw new ActionError(`Choose a valid ${label}.`);
  return v as T;
}
const strList = (v: unknown, max = 20, each = 200) => (Array.isArray(v) ? v : []).map((x) => (typeof x === "string" ? x.trim() : "")).filter(Boolean).slice(0, max).map((x) => x.slice(0, each));

const statuses = ["Published", "Draft", "Review", "Archived"] as const;
const lessonTypes = ["Video", "Reading", "Quiz", "Live Session", "Audio", "Assignment"] as const;
const qTypes = ["MCQ", "Multiple Select", "True/False", "Short Answer", "Essay"] as const;

function course(email: string, id: unknown) {
  const c = getItem(email, "courses", String(id ?? ""));
  if (!c) throw new ActionError("Course not found.", 404);
  return c as StudioCourse;
}
function findModule(c: StudioCourse, id: unknown) {
  const m = c.modules.find((x) => x.id === id);
  if (!m) throw new ActionError("Module not found.", 404);
  return m;
}
function findLesson(m: StudioModule, id: unknown) {
  const l = m.lessons.find((x) => x.id === id);
  if (!l) throw new ActionError("Lesson not found.", 404);
  return l;
}
import { getDb } from "./db";

export function syncStudioCourseToDb(email: string, c: StudioCourse) {
  try {
    const db = getDb();
    const trainerRow = db.prepare("SELECT full_name, tenant FROM users WHERE email = ?").get(email) as { full_name: string; tenant: string } | undefined;
    const instructorName = trainerRow?.full_name || "Ahmad Rahman";
    const tenant = trainerRow?.tenant || "Acme Corp";

    const mappedModules = c.modules.map((m, mIdx) => ({
      id: m.id,
      number: mIdx + 1,
      title: m.title,
      subtitle: m.description || "",
      type: "Module",
      level: c.level,
      estimatedHours: Math.max(1, Math.round((m.durationMin || 60) / 60)),
      targetDate: "Flexible",
      objectives: m.outcomes || [],
      proTip: "Review the practice exercises to reinforce your learning.",
      art: "code" as const,
      artLines: ["// Module overview", "// Step by step learning"],
      lessons: m.lessons.map((l, lIdx) => ({
        id: l.id,
        number: `${mIdx + 1}.${lIdx + 1}`,
        title: l.title,
        subtitle: l.description || "",
        kind: (l.type.toLowerCase() === "quiz" ? "quiz" : l.type.toLowerCase() === "reading" ? "reading" : l.type.toLowerCase() === "audio" ? "audio" : l.type.toLowerCase() === "assignment" ? "assignment" : "video") as "video" | "audio" | "reading" | "quiz" | "assignment",
        minutes: l.durationMin || 10,
        durationLabel: `${l.durationMin || 10} min`,
        about: l.description || "",
        objectives: l.objectives || [],
        topics: l.tags || [],
        resources: (l.resources || []).map((r) => ({ id: r.id, name: r.name, format: (r.kind === "PDF" ? "PDF" : "DOCX") as "PDF" | "DOCX" })),
        article: l.content ? [{ type: "p" as const, text: l.content }] : undefined,
        media: l.media ? {
          fileId: l.media.fileId,
          fileName: l.media.fileName,
          durationSec: l.media.durationSec,
          format: l.media.format,
          sizeBytes: l.media.sizeBytes,
          resolution: l.media.resolution,
        } : undefined,
        videoUrl: l.media?.fileId ? `/api/trainer/files/${encodeURIComponent(l.media.fileId)}?inline=1` : undefined,
      })),
      resources: (m.resources || []).map((r) => ({ id: r.id, name: r.name, format: (r.kind === "PDF" ? "PDF" : "DOCX") as "PDF" | "DOCX" })),
      learned: m.outcomes || [],
    }));

    const validCovers = ["python", "webdev", "database", "uiux", "ai", "gears", "dsa", "webdesign", "aiintro", "project", "green"];
    const cover = validCovers.includes(c.cover) ? c.cover : (c.category?.toLowerCase().includes("python") ? "python" : c.category?.toLowerCase().includes("ai") ? "ai" : "webdev");
    const hours = Math.max(1, Math.round((c.estimatedMin || 60) / 60));

    db.prepare(`
      INSERT INTO courses
      (id, title, subtitle, summary, category, level, duration_label, hours, enrolled_learners, rating, reviews_count, instructor_email, instructor_name, tenant, cover, about, learn, requirements, modules, resources, recommended, status, thumbnail_file_id, promo_video, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(id) DO UPDATE SET
        title = excluded.title,
        subtitle = excluded.subtitle,
        summary = excluded.summary,
        category = excluded.category,
        level = excluded.level,
        duration_label = excluded.duration_label,
        hours = excluded.hours,
        instructor_email = excluded.instructor_email,
        instructor_name = excluded.instructor_name,
        tenant = excluded.tenant,
        cover = excluded.cover,
        about = excluded.about,
        learn = excluded.learn,
        requirements = excluded.requirements,
        modules = excluded.modules,
        resources = excluded.resources,
        status = excluded.status,
        thumbnail_file_id = excluded.thumbnail_file_id,
        promo_video = excluded.promo_video,
        updated_at = datetime('now')
    `).run(
      c.id,
      c.title,
      c.subtitle || c.description.slice(0, 100) || "",
      c.description || c.subtitle || "",
      c.category || "General",
      c.level || "Beginner",
      `${hours} Hours`,
      hours,
      c.enrolled || 0,
      c.rating || 4.8,
      c.reviews || 0,
      email,
      instructorName,
      tenant,
      cover,
      c.overview || c.description || "",
      JSON.stringify(c.objectives?.length ? c.objectives : ["Master key concepts", "Hands-on practical experience"]),
      JSON.stringify(c.prerequisites ? [c.prerequisites] : ["Basic computer literacy"]),
      JSON.stringify(mappedModules),
      JSON.stringify([]),
      0,
      c.status,
      c.thumbnailFileId ?? null,
      c.promoVideo ? JSON.stringify(c.promoVideo) : null,
    );
  } catch (e) {
    console.error("Failed to sync studio course to DB:", e);
  }
}

export function deleteStudioCourseFromDb(id: string) {
  try {
    const db = getDb();
    db.prepare("DELETE FROM courses WHERE id = ?").run(id);
  } catch (e) {
    console.error("Failed to delete studio course from DB:", e);
  }
}

function saveCourse(email: string, c: StudioCourse) {
  c.updatedAt = now();
  for (const m of c.modules) if (m.lessons.length) m.durationMin = Math.max(m.durationMin, 0);
  putItem(email, "courses", c);
  syncStudioCourseToDb(email, c);
}
function move<T extends { id: string }>(list: T[], id: string, dir: number) {
  const i = list.findIndex((x) => x.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
}
function reorder<T extends { id: string }>(list: T[], order: unknown) {
  if (!Array.isArray(order)) throw new ActionError("Send the new order.");
  const byId = new Map(list.map((x) => [x.id, x]));
  const next = order.map((id) => byId.get(String(id))).filter(Boolean) as T[];
  if (next.length !== list.length) throw new ActionError("The new order doesn't match the list.");
  return next;
}
function cloneLesson(l: StudioLesson, suffix = " (Copy)"): StudioLesson {
  return { ...JSON.parse(JSON.stringify(l)), id: newId("l"), title: `${l.title}${suffix}`, status: "Draft" };
}
function cloneModule(m: StudioModule, suffix = " (Copy)"): StudioModule {
  return { ...JSON.parse(JSON.stringify(m)), id: newId("m"), title: `${m.title}${suffix}`, visibility: "Draft", lessons: m.lessons.map((l) => cloneLesson(l, "")) };
}
function resourceFrom(p: P): StudioResource {
  const name = str(p.name, "File name", 200, { required: true });
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  const kind: StudioResource["kind"] =
    ext === "pdf" ? "PDF" : ["zip", "rar", "7z"].includes(ext) ? "Archive" : ["txt", "md", "csv"].includes(ext) ? "Text" : ["doc", "docx"].includes(ext) ? "Document" : ["ppt", "pptx"].includes(ext) ? "Slides" : ["png", "jpg", "jpeg", "gif", "webp"].includes(ext) ? "Image" : ["mp4", "mov", "webm"].includes(ext) ? "Video" : ["mp3", "wav", "m4a"].includes(ext) ? "Audio" : p.url ? "Link" : "File";
  return { id: newId("r"), name, kind, sizeBytes: Number(p.size) || 0, addedAt: now(), fileId: typeof p.fileId === "string" ? p.fileId : undefined, url: typeof p.url === "string" ? p.url.slice(0, 300) : undefined };
}
function newLesson(title: string, type: LessonType, durationMin: number): StudioLesson {
  return {
    id: newId("l"),
    title,
    type,
    durationMin,
    status: "Draft",
    description: "",
    content: "",
    objectives: [],
    completionMode: type === "Quiz" ? "quiz" : type === "Assignment" ? "assignment" : "viewed",
    resources: [],
    chapters: [],
    captions: [],
    transcript: [],
    allowDownloads: true,
    discussion: true,
    tags: [],
    level: "Beginner",
  };
}

function courseFields(p: P, partial: boolean): Partial<StudioCourse> {
  const out: Partial<StudioCourse> = {};
  const has = (k: string) => !partial || p[k] !== undefined;
  if (has("title")) out.title = str(p.title, "Course title", 100, { required: true });
  if (has("subtitle")) out.subtitle = str(p.subtitle, "Short description", 250);
  if (has("description")) out.description = str(p.description, "Full description", 2000);
  if (p.overview !== undefined) out.overview = str(p.overview, "Course overview", 3000);
  if (has("category")) out.category = str(p.category, "Category", 60, { required: true });
  if (has("level")) out.level = str(p.level, "Difficulty level", 40, { required: true });
  if (has("format")) out.format = oneOf(p.format, ["Self-Paced", "Blended", "Instructor-Led"] as const, "course format");
  if (has("language")) out.language = str(p.language, "Language", 40, { required: true });
  if (p.objectives !== undefined) out.objectives = strList(p.objectives, 8);
  if (p.tags !== undefined) out.tags = strList(p.tags, 20, 40);
  if (p.targetAudience !== undefined) out.targetAudience = str(p.targetAudience, "Target audience", 300);
  if (p.prerequisites !== undefined) out.prerequisites = str(p.prerequisites, "Prerequisites", 300);
  if (p.certification !== undefined) out.certification = bool(p.certification);
  if (p.visibility !== undefined) out.visibility = oneOf(p.visibility, ["Private (Only you can see)", "Organization", "Public"] as const, "visibility");
  if (p.completionRule !== undefined) out.completionRule = str(p.completionRule, "Completion requirement", 100);
  if (p.coInstructors !== undefined) out.coInstructors = strList(p.coInstructors, 5, 80);
  if (p.thumbnailFileId !== undefined) out.thumbnailFileId = typeof p.thumbnailFileId === "string" ? p.thumbnailFileId : undefined;
  if (p.wizardStep !== undefined) out.wizardStep = num(p.wizardStep, "Step", 1, 4);
  if (p.estimatedMin !== undefined) out.estimatedMin = num(p.estimatedMin, "Estimated duration", 0, 100000);
  if (p.promoVideo !== undefined) {
    const v = p.promoVideo as P | null;
    out.promoVideo = v ? { name: str(v.name, "Video name", 200, { required: true }), size: Number(v.size) || 0, fileId: typeof v.fileId === "string" ? v.fileId : undefined } : undefined;
  }
  if (p.pricing !== undefined) {
    const pr = (p.pricing ?? {}) as P;
    out.pricing = {
      type: oneOf(pr.type, ["Free", "Paid"] as const, "pricing type"),
      price: pr.type === "Paid" ? num(pr.price, "Price", 1, 100000) : 0,
      access: oneOf(pr.access, ["Lifetime", "Limited"] as const, "access"),
      enrollment: oneOf(pr.enrollment, ["Open", "Approval"] as const, "enrollment"),
    };
  }
  return out;
}

export function runAction(email: string, actor: string, action: string, p: P): unknown {
  switch (action) {
    /* ------------------------------------------------ courses */
    case "course.create": {
      const fields = courseFields(p, false);
      const id = `${(fields.title ?? "course").toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50)}-${Date.now().toString(36).slice(-4)}`;
      const c: StudioCourse = {
        id,
        title: fields.title!,
        subtitle: fields.subtitle ?? "",
        description: fields.description ?? "",
        category: fields.category!,
        format: fields.format ?? "Self-Paced",
        level: fields.level ?? "Beginner",
        language: fields.language ?? "English",
        status: "Draft",
        enrolled: 0,
        completionRate: 0,
        rating: 0,
        reviews: 0,
        createdAt: now(),
        updatedAt: now(),
        tags: fields.tags ?? [],
        objectives: fields.objectives ?? [],
        targetAudience: fields.targetAudience ?? "",
        prerequisites: fields.prerequisites ?? "",
        certification: fields.certification ?? true,
        visibility: fields.visibility ?? "Private (Only you can see)",
        completionRule: fields.completionRule ?? "Learner must complete all lessons",
        coInstructors: fields.coInstructors ?? [],
        cover: "generic",
        thumbnailFileId: fields.thumbnailFileId,
        pricing: fields.pricing ?? { type: "Free", price: 0, access: "Lifetime", enrollment: "Open" },
        wizardStep: fields.wizardStep ?? 1,
        estimatedMin: fields.estimatedMin,
        modules: [],
        announcements: [],
        deadlines: [],
      };
      putItem(email, "courses", c);
      syncStudioCourseToDb(email, c);
      logActivity(email, "You", `You created a new course|${c.title}`, "course");
      return { id };
    }
    case "course.update": {
      const c = course(email, p.courseId);
      Object.assign(c, courseFields((p.patch ?? {}) as P, true));
      saveCourse(email, c);
      logActivity(email, "You", `You updated course content|${c.title}`, "course");
      return { ok: true };
    }
    case "course.setStatus": {
      const c = course(email, p.courseId);
      const status = oneOf(p.status, statuses, "status") as CourseStatus;
      if (status === "Published") {
        if (!c.modules.length || !c.modules.some((m) => m.lessons.length)) throw new ActionError("Add at least one module with a lesson before publishing.");
        if (!c.description && !c.subtitle) throw new ActionError("Add a course description before publishing.");
      }
      c.status = status;
      if (status === "Published" && c.visibility === "Private (Only you can see)") c.visibility = "Public";
      saveCourse(email, c);
      logActivity(email, "You", `Course ${status === "Published" ? "published" : `moved to ${status}`}|${c.title}`, "course");
      return { ok: true };
    }
    case "course.duplicate": {
      const c = course(email, p.courseId);
      const copy: StudioCourse = { ...JSON.parse(JSON.stringify(c)), id: `${c.id}-copy-${Date.now().toString(36).slice(-4)}`, title: `${c.title} (Copy)`, status: "Draft", enrolled: 0, completionRate: 0, rating: 0, reviews: 0, createdAt: now(), updatedAt: now(), announcements: [] };
      copy.modules = c.modules.map((m) => cloneModule(m, ""));
      putItem(email, "courses", copy);
      syncStudioCourseToDb(email, copy);
      logActivity(email, "You", `You duplicated a course|${c.title}`, "course");
      return { id: copy.id };
    }
    case "course.delete": {
      const c = course(email, p.courseId);
      if (c.enrolled > 0) throw new ActionError("Courses with enrolled learners can't be deleted — archive it instead.");
      removeItem(email, "courses", c.id);
      deleteStudioCourseFromDb(c.id);
      return { ok: true };
    }
    case "course.announce": {
      const c = course(email, p.courseId);
      const title = str(p.title, "Title", 120, { required: true });
      const body = str(p.body, "Message", 1000, { required: true });
      c.announcements.unshift({ id: newId("a"), title, body, date: now(), pinned: bool(p.pinned) });
      saveCourse(email, c);
      try {
        notifyCourseEnrolledLearners(c.id, {
          kind: "announcement",
          category: "announcements",
          title: `Course Announcement: ${title}`,
          body,
          actionUrl: `/learn/courses/${c.id}`,
          actionLabel: "View Course",
          meta: { "Course": c.title },
        });
      } catch {}
      logActivity(email, "You", `You sent an announcement|${c.title}`, "course");
      return { ok: true };
    }
    case "course.deadline": {
      const c = course(email, p.courseId);
      if (typeof p.id === "string") {
        const d = c.deadlines.find((x) => x.id === p.id);
        if (!d) throw new ActionError("Task not found.", 404);
        if (p.delete === true) c.deadlines = c.deadlines.filter((x) => x.id !== d.id);
        else d.done = bool(p.done);
      } else {
        const due = str(p.due, "Due date", 30, { required: true });
        if (Number.isNaN(Date.parse(due))) throw new ActionError("Choose a valid due date.");
        c.deadlines.push({ id: newId("dl"), title: str(p.title, "Task", 120, { required: true }), note: str(p.note, "Note", 120), due: new Date(due).toISOString(), done: false });
        c.deadlines.sort((a, b) => a.due.localeCompare(b.due));
      }
      saveCourse(email, c);
      return { ok: true };
    }
    case "course.announcementUpdate": {
      const c = course(email, p.courseId);
      const a = c.announcements.find((x) => x.id === p.id);
      if (!a) throw new ActionError("Announcement not found.", 404);
      if (p.delete === true) c.announcements = c.announcements.filter((x) => x.id !== a.id);
      else a.pinned = bool(p.pinned);
      saveCourse(email, c);
      return { ok: true };
    }

    /* ------------------------------------------------ modules */
    case "module.add": {
      const c = course(email, p.courseId);
      const m: StudioModule = { id: newId("m"), title: str(p.title, "Module title", 120, { required: true }), description: str(p.description, "Description", 500), durationMin: 0, visibility: "Draft", outcomes: [], completion: { mode: "all", count: 1, score: 70 }, lessons: [], resources: [] };
      c.modules.push(m);
      saveCourse(email, c);
      logActivity(email, actor, "added a new module", "builder");
      return { id: m.id };
    }
    case "module.update": {
      const c = course(email, p.courseId);
      const m = findModule(c, p.moduleId);
      const patch = (p.patch ?? {}) as P;
      if (patch.title !== undefined) m.title = str(patch.title, "Module title", 120, { required: true });
      if (patch.description !== undefined) m.description = str(patch.description, "Module description", 500);
      if (patch.durationMin !== undefined) m.durationMin = num(patch.durationMin, "Estimated duration", 0, 6000);
      if (patch.visibility !== undefined) m.visibility = oneOf(patch.visibility, ["Published", "Draft"] as const, "visibility") as ContentStatus;
      if (patch.outcomes !== undefined) m.outcomes = strList(patch.outcomes, 10);
      if (patch.completion !== undefined) {
        const cp = patch.completion as P;
        m.completion = { mode: oneOf(cp.mode, ["all", "count", "quiz", "required"] as const, "completion rule"), count: num(cp.count ?? 1, "Lesson count", 1, 200), score: num(cp.score ?? 70, "Quiz score", 0, 100) };
      }
      saveCourse(email, c);
      logActivity(email, actor, "changed module settings", "builder");
      return { ok: true };
    }
    case "module.duplicate": {
      const c = course(email, p.courseId);
      const m = findModule(c, p.moduleId);
      c.modules.splice(c.modules.indexOf(m) + 1, 0, cloneModule(m));
      saveCourse(email, c);
      return { ok: true };
    }
    case "module.delete": {
      const c = course(email, p.courseId);
      const m = findModule(c, p.moduleId);
      c.modules = c.modules.filter((x) => x.id !== m.id);
      saveCourse(email, c);
      return { ok: true };
    }
    case "module.move": {
      const c = course(email, p.courseId);
      move(c.modules, String(p.moduleId), Number(p.dir) < 0 ? -1 : 1);
      saveCourse(email, c);
      return { ok: true };
    }
    case "module.reorder": {
      const c = course(email, p.courseId);
      c.modules = reorder(c.modules, p.order);
      saveCourse(email, c);
      return { ok: true };
    }
    case "module.addResource": {
      const c = course(email, p.courseId);
      const m = findModule(c, p.moduleId);
      m.resources.push(resourceFrom(p));
      saveCourse(email, c);
      logActivity(email, actor, "added a new resource", "builder");
      return { ok: true };
    }
    case "module.removeResource": {
      const c = course(email, p.courseId);
      const m = findModule(c, p.moduleId);
      m.resources = m.resources.filter((r) => r.id !== p.resourceId);
      saveCourse(email, c);
      return { ok: true };
    }
    case "module.importTemplate": {
      const c = course(email, p.courseId);
      const template = oneOf(p.template, ["intro-body-project", "weekly", "workshop"] as const, "template");
      const blocks: Record<string, [string, [string, LessonType, number][]][]> = {
        "intro-body-project": [
          ["Introduction", [["Welcome & Course Overview", "Video", 8], ["How to Succeed in This Course", "Reading", 5]]],
          ["Core Concepts", [["Key Concepts", "Video", 15], ["Worked Examples", "Reading", 12], ["Knowledge Check", "Quiz", 10]]],
          ["Final Project", [["Project Brief", "Reading", 10], ["Project Submission", "Assignment", 60]]],
        ],
        weekly: [1, 2, 3, 4].map((w) => [`Week ${w}`, [[`Week ${w} Lecture`, "Video", 30], [`Week ${w} Reading`, "Reading", 20], [`Week ${w} Quiz`, "Quiz", 10]]] as [string, [string, LessonType, number][]]),
        workshop: [["Live Workshop", [["Pre-work", "Reading", 15], ["Live Workshop Session", "Live Session", 90], ["Workshop Recap Quiz", "Quiz", 10]]]],
      };
      for (const [title, lessons] of blocks[template]) {
        c.modules.push({ id: newId("m"), title, description: "", durationMin: lessons.reduce((s, l) => s + l[2], 0), visibility: "Draft", outcomes: [], completion: { mode: "all", count: 1, score: 70 }, lessons: lessons.map(([t, ty, d]) => newLesson(t, ty, d)), resources: [] });
      }
      saveCourse(email, c);
      return { ok: true };
    }

    /* ------------------------------------------------ lessons */
    case "lesson.add": {
      const c = course(email, p.courseId);
      const m = findModule(c, p.moduleId);
      const l = newLesson(str(p.title, "Lesson title", 120, { required: true }), oneOf(p.type, lessonTypes, "lesson type") as LessonType, num(p.durationMin ?? 10, "Duration", 1, 600));
      m.lessons.push(l);
      m.durationMin += l.durationMin;
      saveCourse(email, c);
      if (l.type === "Quiz") {
        try {
          notifyCourseEnrolledLearners(c.id, {
            kind: "exam",
            category: "exams",
            title: `New Quiz: ${l.title}`,
            body: `A new quiz "${l.title}" has been added to ${c.title}.`,
            actionUrl: `/learn/courses/${c.id}`,
            actionLabel: "Go to Course",
            meta: { "Course": c.title, "Module": m.title },
          });
        } catch {}
      } else if (l.type === "Assignment") {
        try {
          notifyCourseEnrolledLearners(c.id, {
            kind: "assignment",
            category: "assignments",
            title: `New Assignment: ${l.title}`,
            body: `A new assignment "${l.title}" has been added to ${c.title}.`,
            actionUrl: `/learn/assignments`,
            actionLabel: "View Assignment",
            meta: { "Course": c.title, "Module": m.title },
          });
        } catch {}
      }
      logActivity(email, actor, l.type === "Quiz" ? "added a new quiz" : "added a new lesson", "builder");
      return { id: l.id };
    }
    case "lesson.update": {
      const c = course(email, p.courseId);
      const m = findModule(c, p.moduleId);
      const l = findLesson(m, p.lessonId);
      const patch = (p.patch ?? {}) as P;
      if (patch.title !== undefined) l.title = str(patch.title, "Lesson title", 120, { required: true });
      if (patch.type !== undefined) l.type = oneOf(patch.type, lessonTypes, "lesson type") as LessonType;
      if (patch.durationMin !== undefined) {
        const d = num(patch.durationMin, "Estimated duration", 1, 600);
        m.durationMin = Math.max(0, m.durationMin - l.durationMin + d);
        l.durationMin = d;
      }
      if (patch.status !== undefined) l.status = oneOf(patch.status, ["Published", "Draft"] as const, "status");
      if (patch.description !== undefined) l.description = str(patch.description, "Short description", 500);
      if (patch.content !== undefined) l.content = str(patch.content, "Lesson content", 20000);
      if (patch.objectives !== undefined) l.objectives = strList(patch.objectives, 10);
      if (patch.completionMode !== undefined) l.completionMode = oneOf(patch.completionMode, ["viewed", "quiz", "assignment", "manual"] as const, "completion setting");
      if (patch.allowDownloads !== undefined) l.allowDownloads = bool(patch.allowDownloads);
      if (patch.discussion !== undefined) l.discussion = bool(patch.discussion);
      if (patch.transcript !== undefined) l.transcript = (Array.isArray(patch.transcript) ? patch.transcript : []).slice(0, 500).map((t) => ({ time: str((t as P).time, "Time", 8), text: str((t as P).text, "Transcript line", 500) }));
      saveCourse(email, c);
      logActivity(email, actor, "updated lesson content", "builder");
      return { ok: true };
    }
    case "lesson.duplicate": {
      const c = course(email, p.courseId);
      const m = findModule(c, p.moduleId);
      const l = findLesson(m, p.lessonId);
      const copy = cloneLesson(l);
      m.lessons.splice(m.lessons.indexOf(l) + 1, 0, copy);
      m.durationMin += copy.durationMin;
      saveCourse(email, c);
      return { id: copy.id };
    }
    case "lesson.delete": {
      const c = course(email, p.courseId);
      const m = findModule(c, p.moduleId);
      const l = findLesson(m, p.lessonId);
      m.lessons = m.lessons.filter((x) => x.id !== l.id);
      m.durationMin = Math.max(0, m.durationMin - l.durationMin);
      saveCourse(email, c);
      return { ok: true };
    }
    case "lesson.move": {
      const c = course(email, p.courseId);
      const m = findModule(c, p.moduleId);
      move(m.lessons, String(p.lessonId), Number(p.dir) < 0 ? -1 : 1);
      saveCourse(email, c);
      return { ok: true };
    }
    case "lesson.reorder": {
      const c = course(email, p.courseId);
      const m = findModule(c, p.moduleId);
      m.lessons = reorder(m.lessons, p.order);
      saveCourse(email, c);
      return { ok: true };
    }
    case "lesson.addResource": {
      const c = course(email, p.courseId);
      const l = findLesson(findModule(c, p.moduleId), p.lessonId);
      l.resources.push(resourceFrom(p));
      saveCourse(email, c);
      logActivity(email, actor, "added a resource", "builder");
      return { ok: true };
    }
    case "lesson.removeResource": {
      const c = course(email, p.courseId);
      const l = findLesson(findModule(c, p.moduleId), p.lessonId);
      l.resources = l.resources.filter((r) => r.id !== p.resourceId);
      saveCourse(email, c);
      return { ok: true };
    }
    case "lesson.setMedia": {
      const c = course(email, p.courseId);
      const l = findLesson(findModule(c, p.moduleId), p.lessonId);
      const name = str(p.name, "File name", 200, { required: true });
      const audio = l.type === "Audio";
      const durationSec = Math.max(1, Math.round(Number(p.durationSec) || l.durationMin * 60));
      l.media = { fileName: name, sizeBytes: Number(p.size) || 0, format: (name.split(".").pop() ?? "").toUpperCase(), durationSec, resolution: audio ? undefined : typeof p.resolution === "string" ? p.resolution : "1920 × 1080", bitrate: audio ? "320 kbps" : undefined, fileId: typeof p.fileId === "string" ? p.fileId : undefined, processing: "Complete" };
      l.durationMin = Math.max(1, Math.round(durationSec / 60));
      saveCourse(email, c);
      logActivity(email, actor, audio ? "updated audio file" : "replaced the video file", "builder");
      return { ok: true };
    }
    case "lesson.chapter": {
      const c = course(email, p.courseId);
      const l = findLesson(findModule(c, p.moduleId), p.lessonId);
      if (p.delete === true) l.chapters = l.chapters.filter((x) => x.id !== p.chapterId);
      else {
        const time = str(p.time, "Time", 8, { required: true });
        if (!/^\d{1,2}:\d{2}$/.test(time)) throw new ActionError("Time must look like 04:20.");
        const title = str(p.title, "Chapter title", 120, { required: true });
        const existing = l.chapters.find((x) => x.id === p.chapterId);
        if (existing) Object.assign(existing, { time, title });
        else l.chapters.push({ id: newId("c"), time, title });
        l.chapters.sort((a, b) => a.time.padStart(5, "0").localeCompare(b.time.padStart(5, "0")));
      }
      saveCourse(email, c);
      logActivity(email, actor, "updated chapters", "builder");
      return { ok: true };
    }
    case "lesson.caption": {
      const c = course(email, p.courseId);
      const l = findLesson(findModule(c, p.moduleId), p.lessonId);
      if (p.delete === true) l.captions = l.captions.filter((x) => x.id !== p.captionId);
      else l.captions.push({ id: newId("cap"), language: str(p.language, "Language", 40, { required: true }), fileName: str(p.fileName, "File name", 200, { required: true }) });
      saveCourse(email, c);
      return { ok: true };
    }
    case "lesson.generateTranscript": {
      const c = course(email, p.courseId);
      const l = findLesson(findModule(c, p.moduleId), p.lessonId);
      const source = l.chapters.length ? l.chapters : [{ time: "00:00", title: l.title }];
      l.transcript = source.map((ch) => ({ time: ch.time, text: `${ch.title}: ${l.description || `In this part of "${l.title}" we cover the key ideas step by step.`}`.slice(0, 200) }));
      saveCourse(email, c);
      logActivity(email, actor, "generated a transcript", "builder");
      return { ok: true };
    }

    /* ------------------------------------------------ assignments & grading */
    case "assignment.save": {
      const id = typeof p.id === "string" && p.id ? p.id : newId("asg");
      const existing = getItem(email, "assignments", id) as StudioAssignment | null;
      const status = oneOf(p.status, ["Published", "Draft"] as const, "status");
      course(email, p.courseId);
      const dueDate = str(p.dueDate, "Due date", 30, { required: status === "Published" });
      const a: StudioAssignment = {
        id,
        courseId: String(p.courseId),
        title: str(p.title, "Assignment title", 150, { required: true }),
        description: str(p.description, "Description", 1000, { required: status === "Published" }),
        dueDate: dueDate ? new Date(dueDate).toISOString() : existing?.dueDate ?? now(),
        dueTime: str(p.dueTime, "Due time", 20) || "11:59 PM",
        totalMarks: num(p.totalMarks, "Total marks", 1, 1000),
        type: oneOf(p.type, ["Individual", "Group"] as const, "assignment type"),
        instructions: str(p.instructions, "Instructions", 500),
        settings: { late: bool((p.settings as P)?.late), visible: bool((p.settings as P)?.visible), plagiarism: bool((p.settings as P)?.plagiarism), multiple: bool((p.settings as P)?.multiple) },
        rubric: (Array.isArray(p.rubric) ? p.rubric : []).slice(0, 12).map((r) => ({ id: typeof (r as P).id === "string" ? String((r as P).id) : newId("rb"), criterion: str((r as P).criterion, "Criterion", 80, { required: true }), description: str((r as P).description, "Criterion description", 200), max: num((r as P).max, "Max marks", 1, 1000) })),
        resources: (Array.isArray(p.resources) ? p.resources : []).slice(0, 10).map((r) => resourceFrom(r as P)),
        status,
        createdAt: existing?.createdAt ?? now(),
        gradingCompleted: existing?.gradingCompleted ?? false,
      };
      if (a.rubric.length && a.rubric.reduce((s, r) => s + r.max, 0) !== a.totalMarks) throw new ActionError(`Rubric marks add up to ${a.rubric.reduce((s, r) => s + r.max, 0)}, but total marks is ${a.totalMarks}.`);
      putItem(email, "assignments", a);
      try {
        const c = getItem(email, "courses", a.courseId) as StudioCourse | null;
        if (c) syncStudioCourseToDb(email, c);
        if (status === "Published") {
          notifyCourseEnrolledLearners(a.courseId, {
            kind: "assignment",
            category: "assignments",
            title: `New Assignment: ${a.title}`,
            body: `A new assignment "${a.title}" has been published. Due: ${a.dueDate ? a.dueDate.slice(0, 10) : "TBA"}.`,
            actionUrl: `/learn/assignments`,
            actionLabel: "View Assignment",
            meta: {
              "Course": c?.title || a.courseId,
              "Total Marks": `${a.totalMarks} Points`,
              "Due Date": a.dueDate ? a.dueDate.slice(0, 10) : "TBA",
            },
          });
        }
      } catch {}
      logActivity(email, "You", `${status === "Published" ? "Published" : "Saved draft"} assignment|${a.title}`, "course");
      return { id };
    }
    case "assignment.delete": {
      const existing = getItem(email, "assignments", String(p.assignmentId)) as StudioAssignment | null;
      removeItem(email, "assignments", String(p.assignmentId));
      if (existing) {
        try {
          const c = getItem(email, "courses", existing.courseId) as StudioCourse | null;
          if (c) syncStudioCourseToDb(email, c);
        } catch {}
      }
      return { ok: true };
    }
    case "submission.grade": {
      const s = getItem(email, "submissions", String(p.submissionId));
      if (!s) throw new ActionError("Submission not found.", 404);
      const a = getItem(email, "assignments", s.assignmentId) as StudioAssignment | null;
      const total = a?.totalMarks ?? 100;
      const mode = oneOf(p.mode, ["draft", "final", "revision"] as const, "grading action");
      const feedback = str(p.feedback, "Feedback", 1000, { required: mode !== "draft" });
      if (p.rubricScores && typeof p.rubricScores === "object") {
        const scores: typeof s.rubricScores = {};
        for (const r of a?.rubric ?? []) {
          const v = (p.rubricScores as P)[r.id] as P | undefined;
          const raw = v?.score;
          scores[r.id] = { score: raw === null || raw === undefined || raw === "" ? null : num(raw, r.criterion, 0, r.max), feedback: str(v?.feedback, "Criterion feedback", 300) };
        }
        s.rubricScores = scores;
      }
      const marksRaw = p.marks;
      const marks = marksRaw === null || marksRaw === undefined || marksRaw === "" ? null : num(marksRaw, "Marks", 0, total);
      if (mode === "final" && marks === null) throw new ActionError("Enter the marks before submitting the grade.");
      s.marks = marks;
      s.feedback = feedback;
      s.draft = mode === "draft";
      if (mode === "final") {
        s.status = "Graded";
        s.history.push({ at: now(), text: `Graded ${marks}/${total} by ${actor}` });
        logActivity(email, "You", `Manual grade submitted for ${s.learnerName}`, "grading");
      } else if (mode === "revision") {
        s.status = "Revision";
        s.history.push({ at: now(), text: `Revision requested by ${actor}` });
      } else s.history.push({ at: now(), text: "Grade saved as draft" });
      putItem(email, "submissions", s);
      onGraded(s, a);
      if (a) {
        const pending = loadKind(email, "submissions").filter((x) => (x.assignmentId === a.id || x.assignmentId.endsWith(`~${a.id}`)) && x.status !== "Graded").length;
        a.gradingCompleted = pending === 0;
        putItem(email, "assignments", a);
      }
      return { ok: true, status: s.status };
    }
    case "submission.comment": {
      const s = getItem(email, "submissions", String(p.submissionId));
      if (!s) throw new ActionError("Submission not found.", 404);
      s.comments.push({ id: newId("cm"), author: actor, body: str(p.body, "Comment", 1000, { required: true }), at: now() });
      putItem(email, "submissions", s);
      return { ok: true };
    }

    /* ------------------------------------------------ questions */
    case "question.save": {
      const id = typeof p.id === "string" && p.id ? p.id : newId("q");
      const existing = getItem(email, "questions", id) as StudioQuestion | null;
      const type = oneOf(p.type, qTypes, "question type") as QuestionType;
      const text = str(p.text, "Question text", 2000, { required: true });
      let options = strList(p.options, 10, 300);
      if (type === "True/False") options = ["True", "False"];
      const correct = (Array.isArray(p.correct) ? p.correct : []).map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n < options.length);
      const objective = type !== "Short Answer" && type !== "Essay";
      if (objective && options.length < 2) throw new ActionError("Add at least two answer options.");
      if (objective && correct.length === 0) throw new ActionError("Mark the correct answer.");
      if ((type === "MCQ" || type === "True/False") && correct.length > 1) throw new ActionError("Single-answer questions can have only one correct option.");
      const status = oneOf(p.status, ["Approved", "Draft", "In Review", "Archived"] as const, "status") as QuestionStatus;
      const q: StudioQuestion = {
        id,
        title: str(p.title, "Question title", 120) || text.slice(0, 60),
        text,
        type,
        options: objective ? options : [],
        correct: objective ? correct : [],
        explanation: str(p.explanation, "Explanation", 2000),
        notes: str(p.notes, "Notes", 1000),
        topic: str(p.topic, "Subject / topic", 60, { required: true }),
        difficulty: oneOf(p.difficulty, ["Easy", "Medium", "Hard"] as const, "difficulty"),
        tags: strList(p.tags, 12, 30),
        status,
        usage: existing?.usage ?? 0,
        public: bool(p.public),
        randomize: bool(p.randomize),
        inBank: p.inBank === undefined ? true : bool(p.inBank),
        createdAt: existing?.createdAt ?? now(),
        updatedAt: now(),
        lastUsedAt: existing?.lastUsedAt,
        stats: existing?.stats ?? { correctRate: 0, avgTime: 0, attempts: 0 },
        history: [{ at: now(), text: existing ? "Edited question" : "Question created", icon: existing ? ("edited" as const) : ("created" as const) }, ...(existing?.history ?? [])].slice(0, 20),
      };
      putItem(email, "questions", q);
      return { id };
    }
    case "question.update": {
      const q = getItem(email, "questions", String(p.questionId)) as StudioQuestion | null;
      if (!q) throw new ActionError("Question not found.", 404);
      if (p.randomize !== undefined) q.randomize = bool(p.randomize);
      if (p.status !== undefined) {
        q.status = oneOf(p.status, ["Approved", "Draft", "In Review", "Archived"] as const, "status");
        q.history.unshift({ at: now(), text: q.status === "Approved" ? "Question approved" : `Moved to ${q.status}`, icon: q.status === "Approved" ? "approved" : "edited" });
      }
      q.updatedAt = now();
      putItem(email, "questions", q);
      return { ok: true };
    }
    case "question.duplicate": {
      const q = getItem(email, "questions", String(p.questionId)) as StudioQuestion | null;
      if (!q) throw new ActionError("Question not found.", 404);
      const copy: StudioQuestion = { ...JSON.parse(JSON.stringify(q)), id: newId("q"), title: `${q.title} (Copy)`, status: "Draft", usage: 0, createdAt: now(), updatedAt: now(), history: [{ at: now(), text: "Duplicated question", icon: "duplicated" }] };
      putItem(email, "questions", copy);
      return { id: copy.id };
    }
    case "question.delete": {
      const ids = Array.isArray(p.ids) ? p.ids.map(String) : [String(p.questionId)];
      const exams = loadKind(email, "exams");
      const inUse = ids.filter((id) => exams.some((e) => e.sections.some((s) => s.items.some((it) => it.questionId === id))));
      if (inUse.length) throw new ActionError(`${inUse.length} question(s) are used in an exam — remove them from the exam first, or archive them instead.`);
      ids.forEach((id) => removeItem(email, "questions", id));
      return { ok: true, count: ids.length };
    }
    case "question.bulkStatus": {
      const ids = Array.isArray(p.ids) ? p.ids.map(String) : [];
      const status = oneOf(p.status, ["Approved", "Draft", "In Review", "Archived"] as const, "status");
      for (const id of ids) {
        const q = getItem(email, "questions", id) as StudioQuestion | null;
        if (!q) continue;
        q.status = status;
        q.updatedAt = now();
        putItem(email, "questions", q);
      }
      return { ok: true, count: ids.length };
    }
    case "question.import": {
      const rows = Array.isArray(p.rows) ? p.rows.slice(0, 500) : [];
      let added = 0;
      const errors: string[] = [];
      rows.forEach((row, i) => {
        try {
          runAction(email, actor, "question.save", { ...(row as P), status: "Draft" });
          added++;
        } catch (e) {
          errors.push(`Row ${i + 2}: ${(e as Error).message}`);
        }
      });
      if (!added) throw new ActionError(errors[0] ?? "No questions found in the file.");
      return { added, errors };
    }

    /* ------------------------------------------------ exams */
    case "exam.create": {
      const c = course(email, p.courseId);
      const e: StudioExam = {
        id: newId("exam"),
        courseId: c.id,
        title: str(p.title, "Exam title", 120, { required: true }),
        instructions: "",
        durationMin: 60,
        totalMarks: 100,
        passing: 60,
        attempts: 1,
        availableFrom: now(),
        availableUntil: new Date(Date.now() + 14 * 86_400_000).toISOString(),
        status: "Draft",
        settings: { randomizeQuestions: true, randomizeOptions: true, oneAtATime: true, autoSubmit: true, shuffleSections: false, showResult: true },
        sections: [{ id: newId("sec"), title: "Section 1", items: [] }],
        createdAt: now(),
      };
      putItem(email, "exams", e);
      logActivity(email, "You", "Exam created", `exam:${e.id}`);
      return { id: e.id };
    }
    case "exam.update": {
      const e = exam(email, p.examId);
      const patch = (p.patch ?? {}) as P;
      if (patch.title !== undefined) e.title = str(patch.title, "Exam title", 120, { required: true });
      if (patch.instructions !== undefined) e.instructions = str(patch.instructions, "Instructions", 500);
      if (patch.durationMin !== undefined) e.durationMin = num(patch.durationMin, "Duration", 5, 600);
      if (patch.totalMarks !== undefined) e.totalMarks = num(patch.totalMarks, "Total marks", 1, 1000);
      if (patch.passing !== undefined) e.passing = num(patch.passing, "Passing score", 0, 100);
      if (patch.attempts !== undefined) e.attempts = num(patch.attempts, "Attempts allowed", 1, 10);
      if (patch.availableFrom !== undefined) e.availableFrom = new Date(String(patch.availableFrom)).toISOString();
      if (patch.availableUntil !== undefined) e.availableUntil = new Date(String(patch.availableUntil)).toISOString();
      if (new Date(e.availableUntil) <= new Date(e.availableFrom)) throw new ActionError("\"Available until\" must be after \"Available from\".");
      if (patch.settings !== undefined) {
        const st = patch.settings as P;
        e.settings = { randomizeQuestions: bool(st.randomizeQuestions), randomizeOptions: bool(st.randomizeOptions), oneAtATime: bool(st.oneAtATime), autoSubmit: bool(st.autoSubmit), shuffleSections: bool(st.shuffleSections), showResult: bool(st.showResult) };
      }
      putItem(email, "exams", e);
      logActivity(email, "You", "Exam settings updated", `exam:${e.id}`);
      return { ok: true };
    }
    case "exam.section": {
      const e = exam(email, p.examId);
      const op = oneOf(p.op, ["add", "rename", "delete", "move"] as const, "section action");
      if (op === "add") {
        const title = str(p.title, "Section title", 80, { required: true });
        e.sections.push({ id: newId("sec"), title, items: [] });
        logActivity(email, "You", `Section "${title}" added`, `exam:${e.id}`);
      } else {
        const s = e.sections.find((x) => x.id === p.sectionId);
        if (!s) throw new ActionError("Section not found.", 404);
        if (op === "rename") s.title = str(p.title, "Section title", 80, { required: true });
        if (op === "delete") e.sections = e.sections.filter((x) => x.id !== s.id);
        if (op === "move") move(e.sections, s.id, Number(p.dir) < 0 ? -1 : 1);
      }
      putItem(email, "exams", e);
      return { ok: true };
    }
    case "exam.addQuestions": {
      const e = exam(email, p.examId);
      const s = e.sections.find((x) => x.id === p.sectionId);
      if (!s) throw new ActionError("Choose a section.", 404);
      const ids = (Array.isArray(p.questionIds) ? p.questionIds : []).map(String);
      if (!ids.length) throw new ActionError("Select at least one question.");
      const marks = num(p.marks ?? 5, "Marks", 1, 100);
      let added = 0;
      for (const id of ids) {
        if (e.sections.some((x) => x.items.some((it) => it.questionId === id))) continue;
        const q = getItem(email, "questions", id) as StudioQuestion | null;
        if (!q) continue;
        s.items.push({ questionId: id, marks });
        q.usage += 1;
        q.lastUsedAt = now();
        putItem(email, "questions", q);
        added++;
      }
      putItem(email, "exams", e);
      logActivity(email, "You", `${added} questions added from Question Bank`, `exam:${e.id}`);
      return { added };
    }
    case "exam.item": {
      const e = exam(email, p.examId);
      const s = e.sections.find((x) => x.id === p.sectionId);
      if (!s) throw new ActionError("Section not found.", 404);
      if (p.delete === true) s.items = s.items.filter((it) => it.questionId !== p.questionId);
      else if (p.dir !== undefined) {
        const i = s.items.findIndex((it) => it.questionId === p.questionId);
        const j = i + (Number(p.dir) < 0 ? -1 : 1);
        if (i >= 0 && j >= 0 && j < s.items.length) [s.items[i], s.items[j]] = [s.items[j], s.items[i]];
      } else {
        const it = s.items.find((x) => x.questionId === p.questionId);
        if (!it) throw new ActionError("Question not in this section.", 404);
        it.marks = num(p.marks, "Marks", 1, 100);
      }
      putItem(email, "exams", e);
      return { ok: true };
    }
    case "exam.order": {
      const e = exam(email, p.examId);
      if (typeof p.sectionId === "string") {
        const s = e.sections.find((x) => x.id === p.sectionId);
        if (!s) throw new ActionError("Section not found.", 404);
        const byId = new Map(s.items.map((it) => [it.questionId, it]));
        const next = (Array.isArray(p.order) ? p.order : []).map((id) => byId.get(String(id))).filter(Boolean) as typeof s.items;
        if (next.length !== s.items.length) throw new ActionError("The new order doesn't match the section.");
        s.items = next;
      } else e.sections = reorder(e.sections, p.order);
      putItem(email, "exams", e);
      return { ok: true };
    }
    case "exam.publish": {
      const e = exam(email, p.examId);
      const count = e.sections.reduce((s, x) => s + x.items.length, 0);
      const marks = e.sections.reduce((s, x) => s + x.items.reduce((t, it) => t + it.marks, 0), 0);
      if (!count) throw new ActionError("Add at least one question before publishing.");
      if (marks !== e.totalMarks) throw new ActionError(`Question marks add up to ${marks}, but total marks is ${e.totalMarks}.`);
      e.status = p.unpublish === true ? "Draft" : "Published";
      putItem(email, "exams", e);
      if (e.status === "Published" && e.courseId) {
        try {
          const c = getItem(email, "courses", e.courseId) as StudioCourse | null;
          notifyCourseEnrolledLearners(e.courseId, {
            kind: "exam",
            category: "exams",
            title: `New Exam/Quiz: ${e.title}`,
            body: `A new assessment "${e.title}" is now available in ${c?.title || "your course"}. Total marks: ${e.totalMarks}.`,
            actionUrl: `/learn/exams`,
            actionLabel: "Take Exam",
            meta: {
              "Course": c?.title || e.courseId,
              "Total Marks": `${e.totalMarks} Points`,
              "Duration": `${e.durationMin} Minutes`,
            },
          });
        } catch {}
      }
      logActivity(email, "You", e.status === "Published" ? "Exam published" : "Exam moved to draft", `exam:${e.id}`);
      return { ok: true };
    }
    case "attempt.grade": {
      const at = getItem(email, "attempts", String(p.attemptId));
      if (!at) throw new ActionError("Attempt not found.", 404);
      const scores = (Array.isArray(p.scores) ? p.scores : []) as unknown[];
      at.manualItems = at.manualItems.map((it, i) => {
        const raw = scores[i];
        return { ...it, score: raw === null || raw === undefined || raw === "" ? null : num(raw, `Question ${i + 1}`, 0, it.max) };
      });
      at.feedback = str(p.feedback, "Feedback", 1000);
      if (p.final === true) {
        if (at.manualItems.some((it) => it.score === null)) throw new ActionError("Score every question before finalizing.");
        const manualMax = at.manualItems.reduce((s, it) => s + it.max, 0);
        const manualScore = at.manualItems.reduce((s, it) => s + (it.score ?? 0), 0);
        at.finalScore = Math.min(100, Math.round(at.autoScore * ((100 - manualMax) / 100) + manualScore + (at.autoScore * manualMax) / 100 - manualMax * (at.autoScore / 100)));
        at.finalScore = Math.min(100, Math.round((at.autoScore * (100 - manualMax)) / 100 + manualScore));
        at.manual = "Graded";
        logActivity(email, "You", `Manual grade submitted for ${at.learnerName}`, `exam-results:${at.examId}`);
        onExamGraded(at);
      }
      putItem(email, "attempts", at);
      return { ok: true, finalScore: at.finalScore };
    }

    /* ------------------------------------------------ certificates */
    case "certificate.request": {
      const r = getItem(email, "requests", String(p.requestId));
      if (!r) throw new ActionError("Request not found.", 404);
      const approve = p.approve === true;
      r.status = approve ? "Approved" : "Rejected";
      putItem(email, "requests", r);
      if (approve) {
        const all = loadKind(email, "certificates");
        const next = all.reduce((m, c) => Math.max(m, Number(c.id.split("-").pop()) || 0), 0) + 1;
        const certId = `PRSH-CERT-${String(next).padStart(4, "0")}`;
        putItem(email, "certificates", { id: certId, learnerName: r.learnerName, email: r.email, courseTitle: r.courseTitle, issueDate: now(), status: "Issued" });
        onCertificateIssued(r.email, r.courseTitle, certId);
      }
      return { ok: true };
    }
    case "certificate.status": {
      const c = getItem(email, "certificates", String(p.certificateId));
      if (!c) throw new ActionError("Certificate not found.", 404);
      c.status = oneOf(p.status, ["Issued", "Revoked"] as const, "status");
      putItem(email, "certificates", c);
      return { ok: true };
    }
    case "certificate.template": {
      const id = typeof p.id === "string" && p.id ? p.id : newId("tpl");
      if (p.delete === true) {
        removeItem(email, "templates", id);
        return { ok: true };
      }
      putItem(email, "templates", {
        id,
        name: str(p.name, "Template name", 80, { required: true }),
        title: str(p.title, "Certificate title", 80, { required: true }),
        message: str(p.message, "Message", 300, { required: true }),
        accent: oneOf(p.accent, ["blue", "gold", "green", "purple"] as const, "accent colour"),
        signatory: str(p.signatory, "Signatory", 80, { required: true }),
        createdAt: now(),
      });
      return { id };
    }

    /* ------------------------------------------------ live sessions */
    case "session.save": {
      const c = course(email, p.courseId);
      const id = typeof p.id === "string" && p.id ? p.id : newId("ses");
      const existing = getItem(email, "sessions", id);
      const date = str(p.date, "Date", 20, { required: true });
      const start = str(p.start, "Start time", 10, { required: true });
      const end = str(p.end, "End time", 10, { required: true });
      if (end <= start) throw new ActionError("End time must be after the start time.");
      const fmt = (t: string) => {
        const [h, m] = t.split(":").map(Number);
        return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
      };
      putItem(email, "sessions", {
        ...(existing ?? { registered: 0, attended: 0, avgWatchMin: 0, chatMessages: 0, questions: 0, rating: 0, responses: 0, ratingDist: [0, 0, 0, 0, 0], devices: { desktop: 0, mobile: 0, tablet: 0, others: 0 }, moments: [], feedback: [], timeline: [] }),
        id,
        courseId: c.id,
        title: str(p.title, "Session title", 120, { required: true }),
        description: str(p.description, "Description", 500),
        date: new Date(`${date}T12:00:00Z`).toISOString(),
        start: fmt(start),
        end: fmt(end),
        kind: oneOf(p.kind, ["Live Online", "Webinar"] as const, "session type"),
        platform: "Proshikhon Live",
        status: existing?.status ?? "Upcoming",
      });
      logActivity(email, "You", `Scheduled a live session|${c.title}`, "course");
      return { id };
    }
    case "session.status": {
      const s = getItem(email, "sessions", String(p.sessionId));
      if (!s) throw new ActionError("Session not found.", 404);
      s.status = oneOf(p.status, ["Upcoming", "Completed", "Cancelled"] as const, "status");
      if (s.status === "Completed" && !s.attended) {
        s.attended = Math.round(s.registered * 0.9);
        s.avgWatchMin = 45;
        s.devices = { desktop: 60, mobile: 30, tablet: 8, others: 2 };
      }
      putItem(email, "sessions", s);
      return { ok: true };
    }

    /* ------------------------------------------------ media */
    case "media.add": {
      const name = str(p.name, "File name", 200, { required: true });
      const ext = name.split(".").pop()?.toLowerCase() ?? "";
      const kind = ["mp4", "mov", "webm", "mkv"].includes(ext) ? "Video" : ["mp3", "wav", "m4a", "ogg"].includes(ext) ? "Audio" : ext === "pdf" ? "PDF" : ["png", "jpg", "jpeg", "gif", "webp", "svg"].includes(ext) ? "Image" : ["zip", "rar", "7z"].includes(ext) ? "Archive" : "Document";
      putItem(email, "media", { id: newId("med"), name, kind, sizeBytes: Number(p.size) || 0, uploadedAt: now(), courseId: typeof p.courseId === "string" ? p.courseId : undefined, fileId: typeof p.fileId === "string" ? p.fileId : undefined, status: "Ready" });
      logActivity(email, actor, kind === "Video" ? "uploaded a video" : "uploaded a file", "builder");
      return { ok: true };
    }
    case "media.update": {
      const m = getItem(email, "media", String(p.mediaId));
      if (!m) throw new ActionError("File not found.", 404);
      if (p.delete === true) {
        removeItem(email, "media", m.id);
        return { ok: true };
      }
      if (p.name !== undefined) m.name = str(p.name, "File name", 200, { required: true });
      if (p.courseId !== undefined) m.courseId = p.courseId ? String(p.courseId) : undefined;
      putItem(email, "media", m);
      return { ok: true };
    }

    /* ------------------------------------------------ reviews, messages, notifications */
    case "review.reply": {
      const r = getItem(email, "reviews", String(p.reviewId));
      if (!r) throw new ActionError("Review not found.", 404);
      if (p.delete === true) r.reply = undefined;
      else r.reply = { body: str(p.body, "Reply", 1000, { required: true }), at: now() };
      putItem(email, "reviews", r);
      if (email === LINKED_TRAINER) onReviewReply(r);
      return { ok: true };
    }
    case "conversation.send": {
      let c = typeof p.conversationId === "string" ? getItem(email, "conversations", p.conversationId) : null;
      if (!c) {
        const learnerEmail = str(p.email, "Learner", 120, { required: true }).toLowerCase();
        const learner = loadKind(email, "learners").find((l) => l.email === learnerEmail);
        if (!learner) throw new ActionError("Choose a learner from your courses.");
        c = loadKind(email, "conversations").find((x) => x.email === learnerEmail) ?? null;
        if (!c) {
          const courseTitle = (getItem(email, "courses", learner.courseId) as StudioCourse | null)?.title ?? "";
          c = { id: newId("cv"), learnerName: learner.name, email: learner.email, courseTitle, unread: 0, starred: false, archived: false, messages: [] };
        }
      }
      const body = str(p.body, "Message", 2000);
      const att = p.attachment as P | undefined;
      if (!body && !att) throw new ActionError("Write a message or attach a file.");
      c.messages.push({ id: newId("msg"), from: "me", body, at: now(), attachment: att ? { name: str(att.name, "File name", 200, { required: true }), size: Number(att.size) || 0, fileId: typeof att.fileId === "string" ? att.fileId : undefined } : undefined });
      c.archived = false;
      c.unread = 0;
      putItem(email, "conversations", c);
      if (email === LINKED_TRAINER) onTrainerMessage(c, body, att ? { name: String(att.name), size: Number(att.size) || 0 } : undefined);
      return { id: c.id };
    }
    case "conversation.update": {
      const c = getItem(email, "conversations", String(p.conversationId));
      if (!c) throw new ActionError("Conversation not found.", 404);
      if (p.read === true) c.unread = 0;
      if (p.read === false) c.unread = Math.max(1, c.unread);
      if (p.starred !== undefined) c.starred = bool(p.starred);
      if (p.archived !== undefined) c.archived = bool(p.archived);
      if (p.delete === true) {
        removeItem(email, "conversations", c.id);
        return { ok: true };
      }
      putItem(email, "conversations", c);
      return { ok: true };
    }
    case "notification.read": {
      const all = loadKind(email, "notifications");
      const ids = p.all === true ? all.map((n) => n.id) : [String(p.notificationId)];
      for (const n of all) {
        if (!ids.includes(n.id)) continue;
        if (p.delete === true) removeItem(email, "notifications", n.id);
        else {
          n.read = p.unread === true ? false : true;
          putItem(email, "notifications", n);
        }
      }
      return { unread: loadKind(email, "notifications").filter((n) => !n.read).length };
    }

    default:
      throw new ActionError("Unknown action.", 404);
  }
}

function exam(email: string, id: unknown) {
  const e = getItem(email, "exams", String(id ?? ""));
  if (!e) throw new ActionError("Exam not found.", 404);
  return e as StudioExam;
}
