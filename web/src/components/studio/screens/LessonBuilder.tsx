"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ClipboardList,
  CheckCircle2,
  Clock3,
  Copy,
  Download,
  Eye,
  FileText,
  GripVertical,
  Link2,
  ListChecks,
  Paperclip,
  Plus,
  Save,
  Send,
  Settings,
  ShieldCheck,
  Target,
  Trash2,
  Trophy,
  Upload,
  Video,
  Wrench,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { bytes, fmtDate, resourceHref, studioFileHref } from "@/lib/studio/format";
import type { ActivityEntry, LessonType, StudioCourse, StudioLesson, StudioModule } from "@/lib/studio/types";
import { AddLessonModal, CourseHeaderCard, LESSON_TYPES, RecentEdits, ToolItem, TypeIcon, courseMenu, lessonHref, mediaHref } from "../builderKit";
import { VisualEditor } from "../wysiwyg";
import { AddResourceModal, LessonNav } from "../lessonKit";
import { BTN, BTN_LIGHT, BTN_WHITE, Card, ConfirmModal, MUTED, Modal, NAVY, Studio, StudioHero, ViewAll, inputCls, pickFile, useStudio } from "../kit";
import { FileKindIcon } from "./ModuleBuilder";

const DURATIONS = [5, 10, 12, 15, 18, 20, 25, 30, 45, 60, 90, 120];
const COMPLETION = [
  { id: "viewed", title: "Mark lesson as complete when content is viewed", sub: "Learner must view the content (e.g., watch video or read page)" },
  { id: "quiz", title: "Require quiz completion", sub: "Learner must pass the associated quiz" },
  { id: "assignment", title: "Require assignment submission", sub: "Learner must submit an assignment" },
  { id: "manual", title: "Manual completion", sub: "Mark as complete manually by the learner" },
] as const;

export function LessonBuilder({ course, module: mod, lesson, activity }: { course: StudioCourse; module: StudioModule; lesson: StudioLesson; activity: ActivityEntry[] }) {
  const { run, upload, busy, toast, router } = useStudio();
  const detailsRef = useRef<HTMLElement>(null);
  const initial = { title: lesson.title, type: lesson.type, durationMin: lesson.durationMin, status: lesson.status, description: lesson.description, content: lesson.content, objectives: lesson.objectives, completionMode: lesson.completionMode };
  const [f, setF] = useState(initial);
  const [newObjective, setNewObjective] = useState<string | null>(null);
  const [modal, setModal] = useState<null | "resource" | "quiz" | "summary">(null);
  const [confirm, setConfirm] = useState<null | { title: string; body: string; run: () => Promise<unknown> }>(null);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const dirty = JSON.stringify(f) !== JSON.stringify(initial);
  const base = { courseId: course.id, moduleId: mod.id, lessonId: lesson.id };

  async function save(status?: "Published" | "Draft") {
    if (!f.title.trim()) return toast("Lesson title is required.", "error");
    const patch = { ...f, ...(status ? { status } : {}) };
    const res = await run("lesson.update", { ...base, patch }, { success: status === "Published" ? "Lesson published." : "Lesson saved." });
    if (res && status) set("status", status);
    return res;
  }

  async function copyLink(href: string) {
    try {
      await navigator.clipboard.writeText(new URL(href, window.location.origin).toString());
      toast("Link copied to clipboard.");
    } catch {
      toast("Couldn't copy the link.", "error");
    }
  }

  const media = lesson.type === "Video" || lesson.type === "Audio";

  return (
    <Studio>
      <StudioHero title="Lesson Builder" subtitle="Create and edit lesson content with rich media, activities, and settings to deliver an engaging learning experience." tagline={["Teach", "Inspire", "Empower", "a Brighter Tomorrow"]} />

      <CourseHeaderCard
        course={course}
        menu={[
          { label: "Back to Module", href: `/studio/courses/${course.id}/modules/${mod.id}` },
          { label: "Delete Lesson", danger: true, onClick: () => setConfirm({ title: "Delete lesson?", body: `"${lesson.title}" will be removed.`, run: async () => { if (await run("lesson.delete", base, { success: "Lesson deleted.", refresh: false })) router.push(`/studio/courses/${course.id}/modules/${mod.id}`); } }) },
          ...courseMenu(course, run, router),
        ]}
        actions={
          <>
            <Link href={`${lessonHref(course.id, mod.id, lesson.id)}/preview`} className={cn(BTN_WHITE, "h-10 text-sm")}>
              <Eye className="h-4 w-4" /> Preview
            </Link>
            <button type="button" onClick={() => save("Draft")} disabled={busy !== null} className={cn(BTN, "h-10 text-sm")}>
              <Save className="h-4 w-4" /> Save Draft
            </button>
            <button type="button" onClick={() => save("Published")} disabled={busy !== null} className={cn(BTN, "h-10 text-sm")}>
              <Send className="h-4 w-4" /> Publish Lesson
            </button>
          </>
        }
      />

      <LessonNav course={course} mod={mod} lesson={lesson} back={{ label: "Back to Module", href: `/studio/courses/${course.id}/modules/${mod.id}` }} />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <div className="flex min-w-0 flex-col gap-4">
              <section ref={detailsRef} className="scroll-mt-24 rounded-xl border border-[#dbe7f7] bg-gradient-to-b from-[#f3f8ff] to-[#f8fbff] p-3.5 shadow-[0_1px_4px_rgba(13,27,82,0.06)]">
                <h2 className="mb-3 flex items-center gap-2.5 text-[17px] font-bold text-[#1a1fd6]">
                  <ClipboardList className="h-6 w-6 fill-[#1a5cff] text-white" /> Lesson Details
                </h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 min-[1800px]:grid-cols-[1.6fr_1.15fr_1.05fr_1.15fr]">
                  <label className="block sm:col-span-3 min-[1800px]:col-span-1">
                    <span className="mb-1.5 block whitespace-nowrap text-[13px] font-semibold text-[#1a3fb8]">
                      Lesson Title <span className="text-rose-500">*</span>
                    </span>
                    <input value={f.title} onChange={(e) => set("title", e.target.value)} maxLength={120} className="w-full rounded-lg border border-[#cfdcf2] bg-white px-3 py-2 text-[14px] font-medium text-[#0b1f8f] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20" />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block whitespace-nowrap text-[13px] font-semibold text-[#1a3fb8]">Lesson Type</span>
                    <span className="relative block">
                      <FileText className="pointer-events-none absolute left-2.5 top-1/2 h-5 w-5 -translate-y-1/2 fill-[#1a5cff] text-white" />
                      <select value={f.type} onChange={(e) => set("type", e.target.value as LessonType)} className="w-full appearance-none rounded-lg border border-[#cfdcf2] bg-white py-2 pl-9 pr-7 text-[14px] font-semibold text-[#0b1f8f] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20">
                        {LESSON_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t === "Live Session" ? t : `${t} Lesson`}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a3fb8]" strokeWidth={2.6} />
                    </span>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block whitespace-nowrap text-[13px] font-semibold text-[#1a3fb8]">Estimated Duration</span>
                    <span className="relative block">
                      <Clock3 className="pointer-events-none absolute left-2.5 top-1/2 h-5 w-5 -translate-y-1/2 fill-[#1a5cff] text-white" />
                      <select value={f.durationMin} onChange={(e) => set("durationMin", Number(e.target.value))} className="w-full appearance-none rounded-lg border border-[#cfdcf2] bg-white py-2 pl-9 pr-7 text-[14px] font-semibold text-[#0b1f8f] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20">
                        {Array.from(new Set([...DURATIONS, f.durationMin]))
                          .sort((a, b) => a - b)
                          .map((d) => (
                            <option key={d} value={d}>
                              {d} min
                            </option>
                          ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a3fb8]" strokeWidth={2.6} />
                    </span>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block whitespace-nowrap text-[13px] font-semibold text-[#1a3fb8]">Visibility / Status</span>
                    <span className="relative block">
                      <Eye className={cn("pointer-events-none absolute left-2.5 top-1/2 h-5 w-5 -translate-y-1/2", f.status === "Published" ? "text-[#16a34a]" : "text-[#d97706]")} strokeWidth={2.4} />
                      <select
                        value={f.status}
                        onChange={(e) => set("status", e.target.value as "Published" | "Draft")}
                        className={cn(
                          "w-full appearance-none rounded-lg border py-2 pl-9 pr-7 text-[14px] font-semibold focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20",
                          f.status === "Published" ? "border-[#bfe8cf] bg-[#e6f7ec] text-[#15803d]" : "border-[#fde2b8] bg-[#fff6e8] text-[#b45309]",
                        )}
                      >
                        <option>Published</option>
                        <option>Draft</option>
                      </select>
                      <ChevronDown className={cn("pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2", f.status === "Published" ? "text-[#15803d]" : "text-[#b45309]")} strokeWidth={2.6} />
                    </span>
                  </label>
                </div>
                <label className="mt-3 block">
                  <span className="mb-1.5 block whitespace-nowrap text-[13px] font-semibold text-[#1a3fb8]">Short Description</span>
                  <span className="relative block">
                    <textarea value={f.description} onChange={(e) => set("description", e.target.value)} maxLength={500} rows={3} className="w-full resize-none rounded-lg border border-[#cfdcf2] bg-white px-3 pb-5 pt-2 text-[14px] leading-relaxed text-[#0b1f8f] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20" />
                    <span className="pointer-events-none absolute bottom-2 right-3 text-[11px] text-[#6b7a99]">{f.description.length}/500</span>
                  </span>
                </label>
              </section>

              <section className="rounded-xl border border-[#dbe7f7] bg-gradient-to-b from-[#f3f8ff] to-[#f8fbff] p-3.5 shadow-[0_1px_4px_rgba(13,27,82,0.06)]">
                <h2 className="mb-3 flex items-center gap-2.5 text-[17px] font-bold text-[#1a1fd6]">
                  <ClipboardList className="h-6 w-6 fill-[#1a5cff] text-white" /> Lesson Content / Instructions
                </h2>
                <VisualEditor
                  value={f.content}
                  onChange={(v) => set("content", v)}
                  max={20000}
                  minHeight={180}
                  label="Lesson content"
                  onUploadImage={async () => {
                    const file = await pickFile("image/png,image/jpeg,image/gif,image/webp");
                    if (!file) return null;
                    if (file.size > 5 * 1024 * 1024) {
                      toast("Images must be 5 MB or smaller.", "error");
                      return null;
                    }
                    const saved = await upload(file);
                    return saved ? studioFileHref(saved.id, true) : null;
                  }}
                />
              </section>
            </div>

            <div className="flex min-w-0 flex-col gap-4">
              <Card title="Learning Objectives" icon={<Target />}>
                <ul className="space-y-1.5">
                  {f.objectives.map((o, i) => (
                    <li key={`${o}-${i}`} className="group flex items-start gap-2 text-[13px] text-[#26407f]">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none fill-[#1a5cff] text-white" />
                      <span className="flex-1">{o}</span>
                      <button type="button" aria-label={`Remove objective ${o}`} onClick={() => set("objectives", f.objectives.filter((_, j) => j !== i))} className="text-[#8190ad] opacity-0 hover:text-rose-600 group-hover:opacity-100 focus:opacity-100">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                  {f.objectives.length === 0 && <li className={cn("text-xs", MUTED)}>No objectives yet.</li>}
                </ul>
                {newObjective !== null ? (
                  <form
                    className="mt-2 flex gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!newObjective.trim()) return;
                      set("objectives", [...f.objectives, newObjective.trim()].slice(0, 10));
                      setNewObjective(null);
                    }}
                  >
                    <input autoFocus value={newObjective} onChange={(e) => setNewObjective(e.target.value)} maxLength={200} aria-label="New learning objective" className={inputCls("h-8 py-1 text-xs")} />
                    <button type="submit" className={cn(BTN, "h-8 px-3 text-xs")}>
                      Add
                    </button>
                  </form>
                ) : (
                  <button type="button" disabled={f.objectives.length >= 10} onClick={() => setNewObjective("")} className="mt-2 flex h-9 w-full items-center justify-center gap-1.5 rounded-md border border-[#dbe5f7] text-sm font-medium text-[#1a3fb8] hover:bg-[#f3f7ff]">
                    <Plus className="h-4 w-4" /> Add Learning Objective
                  </button>
                )}
              </Card>
              <Card title="Completion Settings" icon={<Trophy />}>
                <div className="space-y-1">
                  {COMPLETION.map((c) => (
                    <label key={c.id} className={cn("flex cursor-pointer items-start gap-2.5 rounded-md p-2", f.completionMode === c.id && "bg-[#f3f7ff]")}>
                      <input type="radio" name="completion" checked={f.completionMode === c.id} onChange={() => set("completionMode", c.id)} className="mt-0.5 h-4 w-4 accent-[#1a5cff]" />
                      <span>
                        <span className={cn("block text-[13px] font-medium", NAVY)}>{c.title}</span>
                        <span className={cn("block text-[11.5px]", MUTED)}>{c.sub}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </Card>
            </div>
          </div>

          {dirty && (
            <div className="flex items-center justify-end gap-3 rounded-lg bg-[#fff8eb] px-4 py-2 text-sm text-[#b45309]">
              You have unsaved changes.
              <button type="button" onClick={() => setF(initial)} className={cn(BTN_LIGHT, "h-8 px-3 text-xs")}>
                Discard
              </button>
              <button type="button" onClick={() => save()} className={cn(BTN, "h-8 px-3 text-xs")}>
                Save Changes
              </button>
            </div>
          )}

          <Card
            title={`Resources / Attachments (${lesson.resources.length})`}
            icon={<Paperclip />}
            action={
              <button type="button" onClick={() => setModal("resource")} className={cn(BTN, "h-9 text-sm")}>
                <Plus className="h-4 w-4" /> Add Resource
              </button>
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-[13px]">
                <thead>
                  <tr className={cn("border-b border-[#e3e9f5] bg-[#f7f9fd] font-medium", NAVY)}>
                    <th className="w-6" />
                    <th className="w-8 px-2 py-2">#</th>
                    <th className="px-2 py-2">File Name</th>
                    <th className="px-2 py-2">Type</th>
                    <th className="px-2 py-2">Size</th>
                    <th className="px-2 py-2">Added On</th>
                    <th className="px-2 py-2 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {lesson.resources.map((r, i) => {
                    const href = resourceHref(r, lesson.title);
                    return (
                      <tr key={r.id} className="border-b border-[#f1f4f9] text-[#0d1b52]">
                        <td className="pl-1">
                          <GripVertical className="h-4 w-4 text-[#8190ad]" aria-hidden="true" />
                        </td>
                        <td className="px-2 py-2">{i + 1}</td>
                        <td className="px-2 py-2">
                          <span className="flex items-center gap-2">
                            <FileKindIcon name={r.url ? "link.url" : r.name} /> {r.name}
                          </span>
                        </td>
                        <td className="px-2 py-2">{r.kind}</td>
                        <td className="px-2 py-2">{r.url ? "—" : bytes(r.sizeBytes)}</td>
                        <td className="px-2 py-2">{fmtDate(r.addedAt)}</td>
                        <td className="px-2 py-2">
                          <span className="flex items-center justify-center gap-1">
                            <a href={href} {...(r.url ? { target: "_blank", rel: "noopener noreferrer" } : { download: true })} aria-label={`Download ${r.name}`} className="p-1 text-[#1a5cff] hover:bg-[#eef3fd]">
                              <Download className="h-4 w-4" />
                            </a>
                            <button type="button" aria-label={`Copy link to ${r.name}`} onClick={() => copyLink(href)} className="p-1 text-[#1a5cff] hover:bg-[#eef3fd]">
                              <Link2 className="h-4 w-4" />
                            </button>
                            <button type="button" aria-label={`Remove ${r.name}`} onClick={() => run("lesson.removeResource", { ...base, resourceId: r.id }, { success: "Resource removed." })} className="p-1 text-rose-600 hover:bg-rose-50">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {lesson.resources.length === 0 && <p className={cn("py-6 text-center text-sm", MUTED)}>No resources attached yet.</p>}
            </div>
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card title="Lesson Tools" icon={<Wrench />}>
            <div className="space-y-2">
              <ToolItem icon={<Eye />} title="Preview Lesson" sub="View how this lesson will appear to learners" href={`${lessonHref(course.id, mod.id, lesson.id)}/preview`} />
              {media && <ToolItem icon={lesson.type === "Audio" ? <Upload /> : <Video />} title={lesson.type === "Audio" ? "Manage Audio" : "Manage Video"} sub="Media file, chapters, captions and transcript" href={mediaHref(course.id, mod.id, lesson.id, lesson.type)} />}
              <ToolItem icon={<ShieldCheck />} title="Add Quiz" sub="Create a quiz for this lesson" onClick={() => setModal("quiz")} />
              <ToolItem icon={<FileText />} title="Add Assignment" sub="Add a practical task or project" href={`/studio/assignments?course=${course.id}`} />
              <ToolItem icon={<Upload />} title="Add Resource" sub="Attach files, links, or external resources" onClick={() => setModal("resource")} />
              <ToolItem
                icon={<Copy />}
                title="Duplicate Lesson"
                sub="Create a copy of this lesson"
                onClick={async () => {
                  const res = await run<{ id: string }>("lesson.duplicate", base, { success: "Lesson duplicated.", refresh: false });
                  if (res?.id) router.push(lessonHref(course.id, mod.id, res.id));
                }}
              />
              <ToolItem icon={<Settings />} title="Lesson Settings" sub="Configure lesson options and preferences" onClick={() => detailsRef.current?.scrollIntoView({ behavior: "smooth" })} />
            </div>
          </Card>

          <Card title="Lesson Summary" icon={<ListChecks />} action={<ViewAll onClick={() => setModal("summary")}>View Details</ViewAll>}>
            <div className="grid grid-cols-2 gap-2">
              {[
                { icon: <Plus className="h-5 w-5" />, v: lesson.title, l: "Lesson Title" },
                { icon: <Clock3 className="h-5 w-5" />, v: `${lesson.durationMin} min`, l: "Estimated Duration" },
                { icon: <TypeIcon type={lesson.type} className="h-5 w-5" />, v: lesson.type === "Live Session" ? lesson.type : `${lesson.type} Lesson`, l: "Lesson Type" },
                { icon: <Eye className="h-5 w-5" />, v: lesson.status, l: "Current Status" },
              ].map((s) => (
                <div key={s.l} className="flex items-center gap-2 rounded-lg border border-[#e3e9f5] p-2">
                  <span className="flex h-9 w-9 flex-none items-center justify-center rounded-md bg-[#eef3fd] text-[#1a5cff]">{s.icon}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-extrabold text-[#0b1f8f]">{s.v}</span>
                    <span className={cn("block text-[11px]", MUTED)}>{s.l}</span>
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <RecentEdits activity={activity} />
        </div>
      </div>

      {modal === "resource" && <AddResourceModal course={course} mod={mod} lesson={lesson} onClose={() => setModal(null)} />}
      {modal === "quiz" && <AddLessonModal course={course} moduleId={mod.id} type="Quiz" onClose={() => setModal(null)} />}
      {modal === "summary" && (
        <Modal title="Lesson details" onClose={() => setModal(null)} wide>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            {[
              ["Title", lesson.title],
              ["Type", lesson.type],
              ["Duration", `${lesson.durationMin} min`],
              ["Status", lesson.status],
              ["Objectives", String(lesson.objectives.length)],
              ["Resources", String(lesson.resources.length)],
              ["Completion", COMPLETION.find((c) => c.id === lesson.completionMode)?.title ?? "—"],
              ["Media", lesson.media ? `${lesson.media.fileName} (${bytes(lesson.media.sizeBytes)})` : "None"],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg bg-[#f5f8fd] p-2.5">
                <dt className={cn("text-xs", MUTED)}>{k}</dt>
                <dd className={cn("break-words font-semibold", NAVY)}>{v}</dd>
              </div>
            ))}
          </dl>
        </Modal>
      )}
      {confirm && <ConfirmModal title={confirm.title} body={confirm.body} confirm="Delete" danger onConfirm={confirm.run} onClose={() => setConfirm(null)} />}
    </Studio>
  );
}
