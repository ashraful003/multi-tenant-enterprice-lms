"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, FileText, Link2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { StudioCourse, StudioLesson, StudioModule } from "@/lib/studio/types";
import { lessonHref } from "./builderKit";
import { BTN, BTN_LIGHT, BTN_WHITE, Field, INPUT, MUTED, Modal, SCARD, inputCls, pickFile, useStudio } from "./kit";

export function locateLesson(course: StudioCourse, mod: StudioModule, lesson: StudioLesson) {
  const flat = course.modules.flatMap((m) => m.lessons.map((l) => ({ m, l })));
  const i = flat.findIndex((x) => x.l.id === lesson.id);
  return { prev: flat[i - 1], next: flat[i + 1], index: mod.lessons.findIndex((l) => l.id === lesson.id), moduleIndex: course.modules.findIndex((m) => m.id === mod.id) };
}

/** "Back to … | Module 2 — … | Lesson 3 of 5 | title | Previous / Next" bar. */
export function LessonNav({ course, mod, lesson, back, suffix = "" }: { course: StudioCourse; mod: StudioModule; lesson: StudioLesson; back: { label: string; href: string }; suffix?: string }) {
  const { prev, next, index, moduleIndex } = locateLesson(course, mod, lesson);
  const link = (x: { m: StudioModule; l: StudioLesson } | undefined) => (x ? `${lessonHref(course.id, x.m.id, x.l.id)}${suffix && (x.l.type === "Video" || x.l.type === "Audio") ? `/${x.l.type === "Audio" ? "audio" : "video"}` : ""}` : null);
  const p = link(prev);
  const n = link(next);
  return (
    <div className={cn(SCARD, "flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2")}>
      <Link href={back.href} className={cn(BTN_WHITE, "h-8 px-3 text-xs")}>
        <ArrowLeft className="h-3.5 w-3.5" /> {back.label}
      </Link>
      <Link href={`/studio/courses/${course.id}/modules/${mod.id}`} className="flex items-center gap-1.5 text-sm font-semibold text-[#0b1f8f] hover:underline">
        <FileText className="h-4 w-4 text-[#1a5cff]" /> Module {moduleIndex + 1} — {mod.title}
      </Link>
      <span className="hidden h-5 w-px bg-[#dbe3f0] md:block" />
      <span className="flex items-center gap-1.5 text-sm font-semibold text-[#0b1f8f]">
        <FileText className="h-4 w-4 text-[#1a5cff]" /> Lesson {index + 1} of {mod.lessons.length}
      </span>
      <span className="text-sm font-semibold text-[#1a3fb8]">{lesson.title}</span>
      <span className="ml-auto flex gap-2">
        {p ? (
          <Link href={p} className={cn(BTN_WHITE, "h-8 px-3 text-xs")}>
            <ArrowLeft className="h-3.5 w-3.5" /> Previous Lesson
          </Link>
        ) : (
          <span className={cn(BTN_WHITE, "h-8 px-3 text-xs opacity-40")}>
            <ArrowLeft className="h-3.5 w-3.5" /> Previous Lesson
          </span>
        )}
        {n ? (
          <Link href={n} className={cn(BTN_WHITE, "h-8 px-3 text-xs")}>
            Next Lesson <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        ) : (
          <span className={cn(BTN_WHITE, "h-8 px-3 text-xs opacity-40")}>
            Next Lesson <ArrowRight className="h-3.5 w-3.5" />
          </span>
        )}
      </span>
    </div>
  );
}

/** Upload a file or attach a link as a lesson resource. */
export function AddResourceModal({ course, mod, lesson, onClose }: { course: StudioCourse; mod: StudioModule; lesson: StudioLesson; onClose: () => void }) {
  const { run, upload, busy, toast } = useStudio();
  const [tab, setTab] = useState<"file" | "link">("file");
  const [name, setName] = useState("");
  const [url, setUrl] = useState("https://");
  const base = { courseId: course.id, moduleId: mod.id, lessonId: lesson.id };
  return (
    <Modal title="Add Resource" onClose={onClose}>
      <div className="mb-4 flex gap-2">
        {(["file", "link"] as const).map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} className={cn("h-9 flex-1 rounded-md text-sm font-medium", tab === t ? "bg-[#1a5cff] text-white" : "bg-[#eef3fd] text-[#1a3fb8]")}>
            {t === "file" ? "Upload File" : "External Link"}
          </button>
        ))}
      </div>
      {tab === "file" ? (
        <button
          type="button"
          disabled={busy !== null}
          onClick={async () => {
            const file = await pickFile("*/*");
            if (!file) return;
            if (file.size > 10 * 1024 * 1024 * 1024) return toast("Files must be 10 GB or smaller.", "error");
            const saved = await upload(file);
            if (saved && (await run("lesson.addResource", { ...base, name: saved.name, size: saved.size, fileId: saved.id }, { success: `${saved.name} attached.` }))) onClose();
          }}
          className="flex w-full flex-col items-center rounded-lg border-2 border-dashed border-[#bcd0f7] py-8 text-sm font-semibold text-[#1a3fb8] hover:bg-[#f7f9fd]"
        >
          {busy === "upload" ? "Uploading…" : "Choose a file to upload"}
          <span className={cn("mt-1 text-xs font-normal", MUTED)}>PDF, ZIP, slides, documents, videos… up to 10 GB</span>
        </button>
      ) : (
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!/^https?:\/\/[^\s]+\.[^\s]+/.test(url)) return toast("Enter a valid URL starting with https://", "error");
            if (await run("lesson.addResource", { ...base, name, url }, { success: "Link attached." })) onClose();
          }}
        >
          <Field label="Link title" required>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={200} required className={INPUT} placeholder="e.g. MDN: HTML forms guide" />
          </Field>
          <Field label="URL" required>
            <span className="relative block">
              <Link2 className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8190ad]" />
              <input value={url} onChange={(e) => setUrl(e.target.value)} maxLength={300} required className={inputCls("pl-8")} />
            </span>
          </Field>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={onClose} className={cn(BTN_LIGHT, "h-10")}>
              Cancel
            </button>
            <button type="submit" disabled={busy !== null} className={cn(BTN, "h-10")}>
              Attach Link
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
