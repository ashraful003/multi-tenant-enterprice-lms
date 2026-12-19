"use client";

import { useRef, useState, type DragEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Cloud,
  SquarePlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock3,
  CloudUpload,
  Copy,
  Download,
  Eye,
  FileText,
  Folder,
  GripVertical,
  ListChecks,
  Loader2,
  Paperclip,
  Plus,
  Save,
  Send,
  Settings,
  ShieldCheck,
  SquarePen,
  Target,
  Trash2,
  Trophy,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { bytes, fmtDate, hm, resourceHref } from "@/lib/studio/format";
import type { ActivityEntry, StudioCourse, StudioLearner, StudioModule } from "@/lib/studio/types";
import { AddLessonModal, CourseHeaderCard, RecentEdits, ToolItem, TypeIcon, courseMenu, lessonHref, useDragOrder } from "../builderKit";
import { BTN, BTN_LIGHT, BTN_WHITE, Badge, Card, ConfirmModal, Donut, Field, INPUT, MUTED, Modal, NAVY, SCARD, Studio, StudioHero, ViewAll, pickFile, useStudio , inputCls } from "../kit";

const DURATIONS = [15, 30, 45, 60, 90, 120, 135, 150, 180, 240, 300, 360];

export function FileKindIcon({ name }: { name: string }) {
  const ext = name.split(".").pop()?.toLowerCase();
  const tone = ext === "pdf" ? "bg-[#fde6e6] text-[#dc2626]" : ["zip", "rar"].includes(ext ?? "") ? "bg-[#fff1e0] text-[#ea580c]" : ["mp4", "mov", "webm"].includes(ext ?? "") ? "bg-[#e3ecfd] text-[#1a5cff]" : "bg-[#eceef3] text-[#4b5a7a]";
  return <span className={cn("flex h-7 w-7 flex-none items-center justify-center rounded text-[9px] font-bold uppercase", tone)}>{(ext ?? "file").slice(0, 3)}</span>;
}

export function ModuleBuilder({ course, module: mod, learners, activity }: { course: StudioCourse; module: StudioModule; learners: StudioLearner[]; activity: ActivityEntry[] }) {
  const { run, upload, busy, toast, router } = useStudio();
  const idx = course.modules.findIndex((m) => m.id === mod.id);
  const prev = course.modules[idx - 1];
  const next = course.modules[idx + 1];
  const formRef = useRef<HTMLDivElement>(null);
  const [f, setF] = useState({ title: mod.title, description: mod.description, durationMin: mod.durationMin, visibility: mod.visibility, outcomes: mod.outcomes, completion: mod.completion });
  const [newOutcome, setNewOutcome] = useState("");
  const [modal, setModal] = useState<null | { kind: "lesson"; type: "Video" | "Quiz" | "Assignment" | "Live Session" } | { kind: "summary" }>(null);
  const [confirm, setConfirm] = useState<null | { title: string; body: string; run: () => Promise<unknown> }>(null);
  const [dragging, setDragging] = useState(false);
  const [showAllRes, setShowAllRes] = useState(false);
  const dirty = JSON.stringify(f) !== JSON.stringify({ title: mod.title, description: mod.description, durationMin: mod.durationMin, visibility: mod.visibility, outcomes: mod.outcomes, completion: mod.completion });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  const drag = useDragOrder(
    mod.lessons.map((l) => l.id),
    (order) => run("lesson.reorder", { courseId: course.id, moduleId: mod.id, order }, { success: "Lessons reordered." }),
  );

  async function save(extra: Partial<typeof f> = {}, msg = "Module saved.") {
    if (!f.title.trim()) return toast("Module title is required.", "error");
    return run("module.update", { courseId: course.id, moduleId: mod.id, patch: { ...f, ...extra } }, { success: msg });
  }

  async function uploadResource(file: File | null) {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024 * 1024) return toast("Files must be 10 GB or smaller.", "error");
    const saved = await upload(file);
    if (saved) await run("module.addResource", { courseId: course.id, moduleId: mod.id, name: saved.name, size: saved.size, fileId: saved.id }, { success: `${saved.name} uploaded.` });
  }

  const readiness = [
    { label: "Ready to start", n: learners.filter((l) => l.progress >= 60 && l.status !== "At Risk").length, color: "#16a34a" },
    { label: "In progress", n: learners.filter((l) => l.progress > 0 && l.progress < 60 && l.status !== "At Risk").length, color: "#1a5cff" },
    { label: "Not started", n: learners.filter((l) => l.progress === 0).length, color: "#f59e0b" },
    { label: "Need attention", n: learners.filter((l) => l.status === "At Risk").length, color: "#ef4444" },
  ];
  const readyPct = learners.length ? Math.round((readiness[0].n / learners.length) * 100) : 0;
  const checklist = [
    { ok: !!mod.title && !!mod.description, label: "Set module title and description" },
    { ok: mod.lessons.length > 0, label: "Add at least one lesson" },
    { ok: mod.outcomes.length > 0, label: "Set learning outcomes" },
    { ok: true, label: "Configure completion criteria" },
    { ok: mod.resources.length > 0, label: "Attach resources (optional)" },
    { ok: mod.visibility === "Published", label: "Review and publish module" },
  ];
  const ruleLabel = { all: "All Lessons", count: `${f.completion.count} Lessons`, quiz: `Quiz ≥ ${f.completion.score}%`, required: "Required Items" }[f.completion.mode];

  return (
    <Studio>
      <StudioHero title="Module Builder" screen="Screen 6" subtitle="Organize one module with lessons, activities, sequence, rules, and learner experience settings." tagline={["Teach", "Inspire", "Empower", "a Brighter Tomorrow"]} />

      <CourseHeaderCard
        course={course}
        menu={[
          { label: "Back to Course Builder", href: `/studio/courses/${course.id}/builder` },
          { label: "Duplicate Module", onClick: () => run("module.duplicate", { courseId: course.id, moduleId: mod.id }, { success: "Module duplicated." }) },
          { label: "Delete Module", danger: true, onClick: () => setConfirm({ title: "Delete module?", body: `"${mod.title}" and its lessons will be removed.`, run: async () => { if (await run("module.delete", { courseId: course.id, moduleId: mod.id }, { success: "Module deleted.", refresh: false })) router.push(`/studio/courses/${course.id}/builder`); } }) },
          ...courseMenu(course, run, router),
        ]}
        actions={
          <>
            <Link href={`/studio/courses/${course.id}/preview?module=${mod.id}`} className={cn(BTN_WHITE, "h-10 text-sm")}>
              <Eye className="h-4 w-4" /> Preview
            </Link>
            <button type="button" onClick={() => save()} disabled={busy !== null} className={cn(BTN, "h-10 text-sm")}>
              <Save className="h-4 w-4" /> Save Module{dirty ? " •" : ""}
            </button>
            <button
              type="button"
              onClick={async () => {
                set("visibility", "Published");
                await save({ visibility: "Published" }, "Module published.");
              }}
              disabled={busy !== null}
              className={cn(BTN, "h-10 text-sm")}
            >
              <Send className="h-4 w-4" /> Publish
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-4">
          <section ref={formRef} className={cn(SCARD, "scroll-mt-24 p-4")}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-[18px] font-extrabold text-[#0b1f8f]">
                <FileText className="h-5 w-5 text-[#1a5cff]" /> Module {idx + 1} — {mod.title}
              </h2>
              <div className="flex gap-2">
                <Link href={`/studio/courses/${course.id}/builder`} className={cn(BTN_WHITE, "h-8 px-3 text-xs")}>
                  <ArrowLeft className="h-3.5 w-3.5" /> Back to Course
                </Link>
                {prev ? (
                  <Link href={`/studio/courses/${course.id}/modules/${prev.id}`} className={cn(BTN_WHITE, "h-8 px-3 text-xs")}>
                    <ChevronLeft className="h-3.5 w-3.5" /> Module {idx}
                  </Link>
                ) : (
                  <span className={cn(BTN_WHITE, "h-8 px-3 text-xs opacity-40")}>
                    <ChevronLeft className="h-3.5 w-3.5" /> Module
                  </span>
                )}
                {next ? (
                  <Link href={`/studio/courses/${course.id}/modules/${next.id}`} className={cn(BTN_WHITE, "h-8 px-3 text-xs")}>
                    Module {idx + 2} <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                ) : (
                  <span className={cn(BTN_WHITE, "h-8 px-3 text-xs opacity-40")}>
                    Module <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                )}
              </div>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-[1.4fr_1fr_1fr]">
              <Field label="Module Title" required>
                <input value={f.title} onChange={(e) => set("title", e.target.value)} maxLength={120} className={INPUT} />
              </Field>
              <Field label="Estimated Duration">
                <span className="relative block">
                  <Clock3 className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a5cff]" />
                  <select value={f.durationMin} onChange={(e) => set("durationMin", Number(e.target.value))} className={inputCls("pl-8")}>
                    {Array.from(new Set([...DURATIONS, f.durationMin]))
                      .sort((a, b) => a - b)
                      .map((d) => (
                        <option key={d} value={d}>
                          {hm(d)}
                        </option>
                      ))}
                  </select>
                </span>
              </Field>
              <Field label="Visibility">
                <span className="relative block">
                  <span className={cn("pointer-events-none absolute left-3 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full", f.visibility === "Published" ? "bg-[#16a34a]" : "bg-[#f59e0b]")}>
                    <Eye className="h-3 w-3 text-white" strokeWidth={3} />
                  </span>
                  <select value={f.visibility} onChange={(e) => set("visibility", e.target.value as "Published" | "Draft")} className={inputCls("pl-10 font-medium", f.visibility === "Published" ? "bg-[#effaf3] text-[#15803d]" : "bg-[#fff8eb] text-[#b45309]")}>
                    <option>Published</option>
                    <option>Draft</option>
                  </select>
                </span>
              </Field>
            </div>
            <Field label="Module Description" className="mt-3" hint={<span className="block text-right">{f.description.length}/500</span>}>
              <textarea value={f.description} onChange={(e) => set("description", e.target.value)} maxLength={500} rows={2} className={INPUT} />
            </Field>
            <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
              <div className="rounded-lg border border-[#e3e9f5] p-3">
                <h3 className={cn("mb-2 flex items-center gap-2 text-sm font-bold", NAVY)}>
                  <Target className="h-4 w-4 text-[#1a5cff]" /> Learning Outcomes
                </h3>
                <ul className="space-y-1.5">
                  {f.outcomes.map((o, i) => (
                    <li key={`${o}-${i}`} className="group flex items-start gap-2 text-[13px] text-[#26407f]">
                      <span className="mt-1.5 h-2 w-2 flex-none rounded-full bg-[#1a5cff]" />
                      <span className="flex-1">{o}</span>
                      <button type="button" aria-label={`Remove outcome ${o}`} onClick={() => set("outcomes", f.outcomes.filter((_, j) => j !== i))} className="text-[#8190ad] opacity-0 hover:text-rose-600 group-hover:opacity-100 focus:opacity-100">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
                <form
                  className="mt-2 flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newOutcome.trim() || f.outcomes.length >= 10) return;
                    set("outcomes", [...f.outcomes, newOutcome.trim()]);
                    setNewOutcome("");
                  }}
                >
                  <input value={newOutcome} onChange={(e) => setNewOutcome(e.target.value)} maxLength={200} placeholder="Add an outcome…" aria-label="New learning outcome" className={inputCls("h-8 py-1 text-xs")} />
                  <button type="submit" className={cn(BTN_LIGHT, "h-8 px-2 text-xs")}>
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </form>
              </div>
              <fieldset className="rounded-lg border border-[#e3e9f5] p-3">
                <legend className="sr-only">Completion criteria</legend>
                <h3 className={cn("mb-2 flex items-center gap-2 text-sm font-bold", NAVY)}>
                  <Trophy className="h-4 w-4 text-[#1a5cff]" /> Completion Criteria
                </h3>
                {(
                  [
                    ["all", "Complete all lessons in this module"],
                    ["count", "Complete a specific number of lessons"],
                    ["quiz", "Achieve minimum quiz score"],
                    ["required", "Complete all required items (lessons, quizzes, assignments)"],
                  ] as const
                ).map(([mode, label]) => (
                  <label key={mode} className="flex items-center gap-2 py-1 text-[13px] text-[#26407f]">
                    <input type="radio" name="completion" checked={f.completion.mode === mode} onChange={() => set("completion", { ...f.completion, mode })} className="h-4 w-4 accent-[#1a5cff]" />
                    <span className="flex-1">{label}</span>
                    {mode === "count" && (
                      <>
                        <input type="number" min={1} max={Math.max(1, mod.lessons.length)} value={f.completion.count} onChange={(e) => set("completion", { ...f.completion, count: Number(e.target.value) })} aria-label="Number of lessons" className={inputCls("h-7 !w-16 py-0.5")} />
                        <span className="text-xs">lessons</span>
                      </>
                    )}
                    {mode === "quiz" && (
                      <>
                        <input type="number" min={0} max={100} value={f.completion.score} onChange={(e) => set("completion", { ...f.completion, score: Number(e.target.value) })} aria-label="Minimum quiz score" className={inputCls("h-7 !w-16 py-0.5")} />
                        <span className="text-xs">%</span>
                      </>
                    )}
                  </label>
                ))}
              </fieldset>
            </div>
            {dirty && (
              <div className="mt-3 flex items-center justify-end gap-2 text-xs text-[#b45309]">
                You have unsaved changes.
                <button type="button" onClick={() => save()} className={cn(BTN, "h-8 px-3 text-xs")}>
                  Save Module
                </button>
              </div>
            )}
          </section>

          <Card
            title={`Lessons in This Module (${mod.lessons.length})`}
            icon={<ListChecks />}
            action={
              <button type="button" onClick={() => setModal({ kind: "lesson", type: "Video" })} className={cn(BTN, "h-9 text-sm")}>
                <Plus className="h-4 w-4" /> Add Lesson
              </button>
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-[13px]">
                <thead>
                  <tr className={cn("border-b border-[#e3e9f5] bg-[#f7f9fd] font-medium", NAVY)}>
                    <th className="w-6" />
                    <th className="w-8 px-2 py-2">#</th>
                    <th className="px-2 py-2">Lesson Title</th>
                    <th className="px-2 py-2">Type</th>
                    <th className="px-2 py-2">Duration</th>
                    <th className="px-2 py-2 text-center">Status</th>
                    <th className="px-2 py-2 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {mod.lessons.map((l, i) => (
                    <tr key={l.id} {...drag.props(l.id)} className={cn("border-b border-[#f1f4f9] text-[#0d1b52]", drag.over === l.id && "bg-[#eef3ff]")}>
                      <td className="pl-1">
                        <GripVertical className="h-4 w-4 cursor-grab text-[#8190ad]" aria-hidden="true" />
                      </td>
                      <td className="px-2 py-2">{i + 1}</td>
                      <td className="px-2 py-2">
                        <Link href={lessonHref(course.id, mod.id, l.id)} className="hover:text-[#1a5cff] hover:underline">
                          {l.title}
                        </Link>
                      </td>
                      <td className="px-2 py-2">
                        <span className="flex items-center gap-1.5 text-[#1a3fb8]">
                          <TypeIcon type={l.type} /> {l.type}
                        </span>
                      </td>
                      <td className="px-2 py-2">{l.durationMin} min</td>
                      <td className="px-2 py-2 text-center">
                        <button type="button" title="Toggle status" onClick={() => run("lesson.update", { courseId: course.id, moduleId: mod.id, lessonId: l.id, patch: { status: l.status === "Published" ? "Draft" : "Published" } }, { success: `Lesson ${l.status === "Published" ? "moved to draft" : "published"}.` })}>
                          <Badge className="min-w-[72px]">{l.status}</Badge>
                        </button>
                      </td>
                      <td className="px-2 py-2">
                        <span className="flex items-center justify-center gap-1">
                          <Link href={lessonHref(course.id, mod.id, l.id)} aria-label={`Edit ${l.title}`} className="p-1 text-[#1a5cff] hover:bg-[#eef3fd]">
                            <SquarePen className="h-4 w-4" />
                          </Link>
                          <button type="button" aria-label={`Duplicate ${l.title}`} onClick={() => run("lesson.duplicate", { courseId: course.id, moduleId: mod.id, lessonId: l.id }, { success: "Lesson duplicated." })} className="p-1 text-[#1a5cff] hover:bg-[#eef3fd]">
                            <Copy className="h-4 w-4" />
                          </button>
                          <button type="button" aria-label={`Delete ${l.title}`} onClick={() => setConfirm({ title: "Delete lesson?", body: `"${l.title}" will be removed.`, run: () => run("lesson.delete", { courseId: course.id, moduleId: mod.id, lessonId: l.id }, { success: "Lesson deleted." }) })} className="p-1 text-rose-600 hover:bg-rose-50">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {mod.lessons.length === 0 && <p className={cn("py-6 text-center text-sm", MUTED)}>No lessons yet — add your first lesson.</p>}
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
            <Card title="Module Checklist" icon={<ShieldCheck />} action={<ViewAll onClick={() => setModal({ kind: "summary" })} />}>
              <ul className="space-y-1.5">
                {checklist.map((c) => (
                  <li key={c.label} className="flex items-center gap-2 text-[12.5px] text-[#26407f]">
                    {c.ok ? <CheckCircle2 className="h-4 w-4 flex-none fill-[#16a34a] text-white" /> : <span className="h-4 w-4 flex-none rounded border-2 border-[#1a3fb8]" />}
                    {c.label}
                  </li>
                ))}
              </ul>
            </Card>
            <Card title="Module Resources / Attachments" icon={<Paperclip />} action={<ViewAll onClick={() => setShowAllRes((v) => !v)}>{showAllRes ? "Show Less" : "View All"}</ViewAll>}>
              <ul className="space-y-1">
                {mod.resources.slice(0, showAllRes ? 50 : 4).map((r) => (
                  <li key={r.id} className="flex items-center gap-2 text-[12.5px] text-[#0d1b52]">
                    <FileKindIcon name={r.name} />
                    <span className="min-w-0 flex-1 truncate">{r.name}</span>
                    <span className={cn("w-14 text-right", MUTED)}>{bytes(r.sizeBytes)}</span>
                    <span className={cn("hidden w-24 text-right sm:block", MUTED)}>{fmtDate(r.addedAt)}</span>
                    <a href={resourceHref(r, mod.title)} download aria-label={`Download ${r.name}`} className="p-1 text-[#1a5cff] hover:bg-[#eef3fd]">
                      <Download className="h-4 w-4" />
                    </a>
                    <button type="button" aria-label={`Remove ${r.name}`} onClick={() => run("module.removeResource", { courseId: course.id, moduleId: mod.id, resourceId: r.id }, { success: "Resource removed." })} className="p-1 text-rose-600 hover:bg-rose-50">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
                {mod.resources.length === 0 && <li className={cn("text-xs", MUTED)}>No resources attached yet.</li>}
              </ul>
              <button
                type="button"
                onClick={async () => uploadResource(await pickFile("*/*"))}
                onDragOver={(e: DragEvent) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e: DragEvent) => {
                  e.preventDefault();
                  setDragging(false);
                  void uploadResource(e.dataTransfer.files?.[0] ?? null);
                }}
                className={cn("mt-2 flex w-full flex-col items-center rounded-lg border-2 border-dashed py-2 text-center", dragging ? "border-[#1a5cff] bg-[#eef3ff]" : "border-[#bcd0f7] hover:bg-[#f7f9fd]")}
              >
                <span className="flex items-center gap-1.5 text-sm font-semibold text-[#1a3fb8]">
                  {busy === "upload" ? <Loader2 className="h-4 w-4 animate-spin" /> : <CloudUpload className="h-4 w-4" />} Upload Resource
                </span>
                <span className={cn("text-[11px]", MUTED)}>Drag and drop files here, or click to browse</span>
              </button>
            </Card>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <Card title="Module Tools" icon={<Wrench />}>
            <div className="space-y-2">
              <ToolItem solid icon={<SquarePlus className="fill-[#1a5cff] text-white" />} title="Add Lesson" sub="Add a video, reading, or other content" onClick={() => setModal({ kind: "lesson", type: "Video" })} />
              <ToolItem solid icon={<ShieldCheck className="fill-[#1a5cff] text-white" />} title="Add Quiz" sub="Create a quiz for this module" onClick={() => setModal({ kind: "lesson", type: "Quiz" })} />
              <ToolItem solid icon={<FileText className="fill-[#1a5cff] text-white" />} title="Add Assignment" sub="Add a practical task or project" onClick={() => setModal({ kind: "lesson", type: "Assignment" })} />
              <ToolItem solid icon={<Users className="fill-[#1a5cff] text-[#1a5cff]" />} title="Add Live Session" sub="Schedule a live class or webinar" href={`/studio/live-sessions?new=1&course=${course.id}`} />
              <ToolItem solid icon={<Cloud className="fill-[#1a5cff] text-[#1a5cff]" />} title="Upload Resource" sub="Add files, links, or downloadable resources" onClick={async () => uploadResource(await pickFile("*/*"))} />
              <ToolItem
                solid
                icon={<Copy className="text-[#1a5cff] [stroke-width:2.4]" />}
                title="Duplicate Module"
                sub="Create a copy of this module"
                onClick={async () => {
                  if (await run("module.duplicate", { courseId: course.id, moduleId: mod.id }, { success: "Module duplicated.", refresh: false })) router.push(`/studio/courses/${course.id}/builder`);
                }}
              />
              <ToolItem solid icon={<Settings className="fill-[#1a5cff] text-white" />} title="Module Settings" sub="Configure module rules and preferences" onClick={() => formRef.current?.scrollIntoView({ behavior: "smooth" })} />
            </div>
          </Card>

          <Card title="Module Summary" icon={<FileText />} action={<ViewAll onClick={() => setModal({ kind: "summary" })}>View Details</ViewAll>}>
            <div className="grid grid-cols-2 gap-2">
              {[
                { icon: <SquarePlus className="h-7 w-7 fill-[#1a5cff] text-white" />, v: mod.lessons.length, l: "Total Lessons" },
                { icon: <Clock3 className="h-7 w-7 fill-[#1a5cff] text-white" />, v: hm(mod.durationMin), l: "Total Duration" },
                { icon: <Folder className="h-7 w-7 fill-[#1a5cff] text-[#1a5cff]" />, v: mod.resources.length, l: "Resources Attached" },
                { icon: <Users className="h-7 w-7 fill-[#1a5cff] text-[#1a5cff]" />, v: ruleLabel, l: "Completion Rule" },
              ].map((s) => (
                <div key={s.l} className="flex items-center gap-2 rounded-lg border border-[#e3e9f5] p-2">
                  <span className="flex h-9 w-9 flex-none items-center justify-center">{s.icon}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-[17px] font-extrabold text-[#0b1f8f]">{s.v}</span>
                    <span className={cn("block text-[11px]", MUTED)}>{s.l}</span>
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <Card title="Learner Readiness" icon={<Users />} action={<ViewAll href={`/studio/courses/${course.id}?tab=analytics`}>View Analytics</ViewAll>}>
            <div className="flex items-center gap-4">
              <Donut size={110} stroke={16} segments={readiness.map((r) => ({ value: r.n, color: r.color }))}>
                <span className="text-xl font-extrabold text-[#0b1f8f]">{readyPct}%</span>
                <span className="text-[11px] text-[#0d1b52]">Ready</span>
              </Donut>
              <ul className="flex-1 space-y-1.5 text-[12.5px]">
                {readiness.map((r) => (
                  <li key={r.label} className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full" style={{ background: r.color }} />
                    <span className="w-8 font-bold text-[#0b1f8f]">{r.n}</span>
                    <span className="text-[#26407f]">{r.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Card>

          <RecentEdits activity={activity} />
        </div>
      </div>

      {modal?.kind === "lesson" && <AddLessonModal course={course} moduleId={mod.id} type={modal.type} onClose={() => setModal(null)} />}
      {modal?.kind === "summary" && (
        <Modal title={`Module ${idx + 1} summary`} onClose={() => setModal(null)} wide>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            {[
              ["Title", mod.title],
              ["Visibility", mod.visibility],
              ["Lessons", `${mod.lessons.length} (${mod.lessons.filter((l) => l.status === "Draft").length} draft)`],
              ["Duration", hm(mod.durationMin)],
              ["Resources", String(mod.resources.length)],
              ["Completion rule", ruleLabel],
              ["Learning outcomes", String(mod.outcomes.length)],
              ["Quizzes", String(mod.lessons.filter((l) => l.type === "Quiz").length)],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg bg-[#f5f8fd] p-2.5">
                <dt className={cn("text-xs", MUTED)}>{k}</dt>
                <dd className={cn("font-semibold", NAVY)}>{v}</dd>
              </div>
            ))}
          </dl>
          <ul className="mt-4 space-y-1.5">
            {checklist.map((c) => (
              <li key={c.label} className="flex items-center gap-2 text-sm text-[#26407f]">
                {c.ok ? <CheckCircle2 className="h-4 w-4 fill-[#16a34a] text-white" /> : <Circle className="h-4 w-4 text-[#94a3b8]" />} {c.label}
              </li>
            ))}
          </ul>
        </Modal>
      )}
      {confirm && <ConfirmModal title={confirm.title} body={confirm.body} confirm="Delete" danger onConfirm={confirm.run} onClose={() => setConfirm(null)} />}
    </Studio>
  );
}
