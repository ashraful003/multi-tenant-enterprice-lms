"use client";

import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { BookOpen, Camera, CheckCircle2, ChevronRight, ClipboardList, Clock3, FileText, Headphones, Loader2, Monitor, PlayCircle, Tag, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { ago, courseMinutes, hm } from "@/lib/studio/format";
import type { ActivityEntry, LessonType, StudioCourse } from "@/lib/studio/types";
import { CourseThumb } from "./codeThumb";
import { ActionMenu, BTN, BTN_LIGHT, Card, Field, INPUT, Initials, MUTED, Modal, NAVY, SCARD, ViewAll, pickFile, type MenuItem, useStudio } from "./kit";

export const LESSON_TYPES: LessonType[] = ["Video", "Reading", "Audio", "Quiz", "Assignment", "Live Session"];

export function TypeIcon({ type, className }: { type: LessonType; className?: string }) {
  const cls = cn("h-4 w-4", className);
  switch (type) {
    case "Video":
      return <PlayCircle className={cn(cls, "text-[#1a5cff]")} />;
    case "Reading":
      return <BookOpen className={cn(cls, "text-[#1a5cff]")} />;
    case "Audio":
      return <Headphones className={cn(cls, "text-[#0891b2]")} />;
    case "Quiz":
      return <FileText className={cn(cls, "text-[#7c3aed]")} />;
    case "Assignment":
      return <ClipboardList className={cn(cls, "text-[#ea580c]")} />;
    default:
      return <Users className={cn(cls, "text-[#7c3aed]")} />;
  }
}

export const lessonHref = (courseId: string, moduleId: string, lessonId: string) => `/studio/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}`;
export const mediaHref = (courseId: string, moduleId: string, lessonId: string, type: LessonType) => `${lessonHref(courseId, moduleId, lessonId)}/${type === "Audio" ? "audio" : "video"}`;

/** Course summary card shown at the top of the builder screens. */
export function CourseHeaderCard({ course, actions, menu, plain }: { course: StudioCourse; actions: ReactNode; menu: MenuItem[]; plain?: boolean }) {
  const { run, upload, busy, toast } = useStudio();
  async function changeThumb() {
    const file = await pickFile("image/png,image/jpeg");
    if (!file) return;
    if (!/^image\/(png|jpe?g)$/.test(file.type)) return toast("Use a JPG or PNG image.", "error");
    if (file.size > 5 * 1024 * 1024) return toast("Max file size is 5MB.", "error");
    const saved = await upload(file);
    if (saved) await run("course.update", { courseId: course.id, patch: { thumbnailFileId: saved.id } }, { success: "Thumbnail updated." });
  }
  return (
    <section className={cn(SCARD, "flex flex-col gap-4 p-3.5 md:flex-row")}>
      <div className="relative w-full flex-none overflow-hidden rounded-lg md:w-[240px]">
        <CourseThumb course={course} className="aspect-[16/8.5] w-full" />
        {!plain && <button type="button" onClick={changeThumb} className="absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-md bg-black/60 px-3 py-1 text-xs font-medium text-white hover:bg-black/75">
          {busy === "upload" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />} Change Thumbnail
        </button>}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <Link href={`/studio/courses/${course.id}`} className="text-[20px] font-extrabold leading-tight text-[#0b1f8f] hover:underline">
            {course.title}
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            {actions}
            {!plain && <ActionMenu items={menu} trigger={<span className="flex h-10 w-10 items-center justify-center rounded-md border border-[#d5e1f7] bg-white font-bold text-[#1a3fb8] hover:bg-[#f3f7ff]">•••</span>} />}
          </div>
        </div>
        <div className="mt-2 flex flex-wrap gap-2 text-xs font-medium text-[#1a3fb8]">
          <span className="flex items-center gap-1.5 rounded-md bg-[#eef3fd] px-2.5 py-1">
            <Tag className="h-3.5 w-3.5" /> {course.category}
          </span>
          <span className="flex items-center gap-1.5 rounded-md bg-[#eef3fd] px-2.5 py-1">
            <Monitor className="h-3.5 w-3.5" /> {course.format}
          </span>
          <span className="flex items-center gap-1.5 rounded-md bg-[#eef3fd] px-2.5 py-1">
            <Clock3 className="h-3.5 w-3.5" /> {hm(courseMinutes(course))}
          </span>
          <span className={cn("flex items-center gap-1.5 rounded-md px-2.5 py-1", course.status === "Published" ? "bg-[#dcf5e6] text-[#15803d]" : "bg-[#fff4d6] text-[#b45309]")}>
            <CheckCircle2 className="h-3.5 w-3.5" /> {course.status}
          </span>
        </div>
        <p className={cn("mt-2 text-[13px] leading-relaxed", MUTED)}>{course.description}</p>
      </div>
    </section>
  );
}

/** Standard ⋯ menu for a course in the builder. */
export function courseMenu(course: StudioCourse, run: ReturnType<typeof useStudio>["run"], router: ReturnType<typeof useStudio>["router"]): MenuItem[] {
  return [
    { label: "Course Details", href: `/studio/courses/${course.id}` },
    { label: "Course Settings", href: `/studio/courses/${course.id}?tab=settings` },
    { label: "Edit Basic Info", href: `/studio/courses/new?id=${course.id}&step=1` },
    {
      label: "Duplicate Course",
      onClick: async () => {
        const res = await run<{ id: string }>("course.duplicate", { courseId: course.id }, { success: "Course duplicated as a draft." });
        if (res?.id) router.push(`/studio/courses/${res.id}/builder`);
      },
    },
    course.status === "Published"
      ? { label: "Move to Draft", onClick: () => run("course.setStatus", { courseId: course.id, status: "Draft" }, { success: "Course moved to draft." }) }
      : { label: "Submit for Review", onClick: () => run("course.setStatus", { courseId: course.id, status: "Review" }, { success: "Submitted for review." }) },
  ];
}

export function ToolItem({ icon, title, sub, onClick, href, tile, solid }: { icon: ReactNode; title: string; sub: string; onClick?: () => void; href?: string; tile?: boolean; solid?: boolean }) {
  const inner = (
    <>
      <span className={cn("flex h-10 w-10 flex-none items-center justify-center rounded-lg", solid ? "[&>svg]:h-8 [&>svg]:w-8" : "bg-[#eef3fd] text-[#1a5cff] [&>svg]:h-5 [&>svg]:w-5")}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold text-[#0b1f8f]">{title}</span>
        <span className={cn("block text-[11.5px] leading-tight", MUTED)}>{sub}</span>
      </span>
      {!tile && <ChevronRight className="h-4 w-4 flex-none text-[#1a3fb8]" />}
    </>
  );
  const cls = "flex w-full items-center gap-2.5 rounded-lg border border-[#e3e9f5] bg-white p-2.5 text-left transition-colors hover:border-[#bcd0f7] hover:bg-[#f7f9ff]";
  return href ? (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}

export function RecentEdits({ activity, title = "Recent Edits" }: { activity: ActivityEntry[]; title?: string }) {
  const [all, setAll] = useState(false);
  const list = [...activity].sort((a, b) => b.at.localeCompare(a.at));
  return (
    <Card title={title} icon={<Clock3 />} action={<ViewAll onClick={() => setAll((v) => !v)}>{all ? "Show Less" : "View All"}</ViewAll>}>
      <ul className="space-y-2">
        {list.slice(0, all ? 25 : 4).map((a) => (
          <li key={a.id} className="flex items-center gap-2 text-[12.5px]">
            <Initials name={a.who === "You" ? "You" : a.who} className="h-7 w-7 text-[10px]" />
            <span className="min-w-0 flex-1 truncate text-[#26407f]">
              <span className={cn("font-semibold", NAVY)}>{a.who}</span> {a.text}
            </span>
            <span className="flex-none text-[11px] text-[#4b5a7a]">{ago(a.at)}</span>
          </li>
        ))}
        {list.length === 0 && <li className={cn("text-sm", MUTED)}>No edits yet.</li>}
      </ul>
    </Card>
  );
}

export function AddLessonModal({ course, moduleId, type = "Video", onClose }: { course: StudioCourse; moduleId?: string; type?: LessonType; onClose: () => void }) {
  const { run, busy, router } = useStudio();
  const [mid, setMid] = useState(moduleId ?? course.modules[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [t, setT] = useState<LessonType>(type);
  const [duration, setDuration] = useState(type === "Quiz" ? 10 : 15);
  const [open, setOpen] = useState(true);
  if (!course.modules.length)
    return (
      <Modal title="Add Lesson" onClose={onClose}>
        <p className={cn("text-sm", MUTED)}>Add a module first — lessons live inside modules.</p>
      </Modal>
    );
  return (
    <Modal title={t === "Quiz" ? "Add Quiz" : "Add Lesson"} onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const res = await run<{ id: string }>("lesson.add", { courseId: course.id, moduleId: mid, title, type: t, durationMin: duration }, { success: `${t === "Quiz" ? "Quiz" : "Lesson"} added.` });
          if (!res) return;
          onClose();
          if (open) router.push(lessonHref(course.id, mid, res.id));
        }}
      >
        {!moduleId && (
          <Field label="Module" required>
            <select value={mid} onChange={(e) => setMid(e.target.value)} className={INPUT}>
              {course.modules.map((m, i) => (
                <option key={m.id} value={m.id}>
                  Module {i + 1} — {m.title}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field label="Title" required>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required className={INPUT} placeholder={t === "Quiz" ? "e.g. Module 2 Quiz" : "e.g. Introduction to CSS Grid"} autoFocus />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Type">
            <select value={t} onChange={(e) => setT(e.target.value as LessonType)} className={INPUT}>
              {LESSON_TYPES.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </Field>
          <Field label="Duration (min)">
            <input type="number" min={1} max={600} value={duration} onChange={(e) => setDuration(Number(e.target.value))} className={INPUT} />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm text-[#0d1b52]">
          <input type="checkbox" checked={open} onChange={(e) => setOpen(e.target.checked)} className="h-4 w-4 accent-[#1a5cff]" /> Open the lesson builder after adding
        </label>
        <div className="flex justify-end gap-3 pt-1">
          <button type="button" onClick={onClose} className={cn(BTN_LIGHT, "h-10")}>
            Cancel
          </button>
          <button type="submit" disabled={busy !== null} className={cn(BTN, "h-10")}>
            Add {t === "Quiz" ? "Quiz" : "Lesson"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function ModuleModal({ course, module, onClose }: { course: StudioCourse; module?: StudioCourse["modules"][number]; onClose: () => void }) {
  const { run, busy } = useStudio();
  const [title, setTitle] = useState(module?.title ?? "");
  const [description, setDescription] = useState(module?.description ?? "");
  return (
    <Modal title={module ? "Edit Module" : "Add Module"} onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const res = module
            ? await run("module.update", { courseId: course.id, moduleId: module.id, patch: { title, description } }, { success: "Module updated." })
            : await run("module.add", { courseId: course.id, title, description }, { success: "Module added." });
          if (res) onClose();
        }}
      >
        <Field label="Module Title" required>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required autoFocus className={INPUT} placeholder="e.g. CSS Grid Layouts" />
        </Field>
        <Field label="Description" hint={`${description.length}/500`}>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} rows={3} className={INPUT} />
        </Field>
        <div className="flex justify-end gap-3 pt-1">
          <button type="button" onClick={onClose} className={cn(BTN_LIGHT, "h-10")}>
            Cancel
          </button>
          <button type="submit" disabled={busy !== null} className={cn(BTN, "h-10")}>
            {module ? "Save Module" : "Add Module"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function TemplateModal({ course, onClose }: { course: StudioCourse; onClose: () => void }) {
  const { run, busy } = useStudio();
  const [tpl, setTpl] = useState("intro-body-project");
  const options = [
    { id: "intro-body-project", title: "Intro → Core → Project", sub: "3 modules: introduction, core concepts with a quiz, and a final project." },
    { id: "weekly", title: "4-week program", sub: "4 weekly modules, each with a lecture, reading and quiz." },
    { id: "workshop", title: "Live workshop", sub: "Pre-work, a live session and a recap quiz." },
  ];
  return (
    <Modal title="Import Template" onClose={onClose}>
      <div className="space-y-2">
        {options.map((o) => (
          <label key={o.id} className={cn("flex cursor-pointer gap-3 rounded-lg border-2 p-3", tpl === o.id ? "border-[#1a5cff] bg-[#f3f7ff]" : "border-[#e3e9f5]")}>
            <input type="radio" name="tpl" checked={tpl === o.id} onChange={() => setTpl(o.id)} className="mt-1 accent-[#1a5cff]" />
            <span>
              <span className={cn("block text-sm font-semibold", NAVY)}>{o.title}</span>
              <span className={cn("block text-xs", MUTED)}>{o.sub}</span>
            </span>
          </label>
        ))}
      </div>
      <p className={cn("mt-3 text-xs", MUTED)}>Template modules are added to the end of {course.title} as drafts.</p>
      <div className="mt-4 flex justify-end gap-3">
        <button type="button" onClick={onClose} className={cn(BTN_LIGHT, "h-10")}>
          Cancel
        </button>
        <button
          type="button"
          disabled={busy !== null}
          onClick={async () => {
            if (await run("module.importTemplate", { courseId: course.id, template: tpl }, { success: "Template imported." })) onClose();
          }}
          className={cn(BTN, "h-10")}
        >
          Import
        </button>
      </div>
    </Modal>
  );
}

/** HTML5 drag-and-drop reordering for a list of ids. */
export function useDragOrder(ids: string[], onDrop: (order: string[]) => void) {
  const dragging = useRef<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const props = (id: string) => ({
    draggable: true,
    onDragStart: (e: React.DragEvent) => {
      dragging.current = id;
      e.dataTransfer.effectAllowed = "move";
    },
    onDragOver: (e: React.DragEvent) => {
      if (!dragging.current) return;
      e.preventDefault();
      setOver(id);
    },
    onDragLeave: () => setOver((o) => (o === id ? null : o)),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      const from = dragging.current;
      dragging.current = null;
      setOver(null);
      if (!from || from === id) return;
      const next = ids.filter((x) => x !== from);
      next.splice(next.indexOf(id), 0, from);
      onDrop(next);
    },
    onDragEnd: () => {
      dragging.current = null;
      setOver(null);
    },
  });
  return { props, over };
}

