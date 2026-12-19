"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowDown,
  Box,
  FileDown,
  SlidersHorizontal,
  SquarePlus,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  ClipboardList,
  Copy,
  Eye,
  FileText,
  GripVertical,
  ListChecks,
  PieChart,
  Plus,
  Save,
  Send,
  Settings,
  ShieldCheck,
  SquarePen,
  Trash2,
  Wrench,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { hm } from "@/lib/studio/format";
import type { ActivityEntry, LessonType, StudioCourse } from "@/lib/studio/types";
import { AddLessonModal, CourseHeaderCard, ModuleModal, RecentEdits, TemplateModal, ToolItem, TypeIcon, courseMenu, lessonHref, useDragOrder } from "../builderKit";
import { BTN, BTN_WHITE, Badge, Card, ConfirmModal, Donut, MUTED, Modal, NAVY, Studio, StudioHero, ViewAll, useStudio } from "../kit";

const TYPE_COLORS: Record<LessonType, string> = { Video: "#1a5cff", Reading: "#16a34a", Quiz: "#8b5cf6", Assignment: "#f59e0b", "Live Session": "#ec4899", Audio: "#06b6d4" };

export function CourseBuilder({ course, courses, activity, assignmentCount }: { course: StudioCourse; courses: { id: string; title: string }[]; activity: ActivityEntry[]; assignmentCount: number }) {
  const params = useSearchParams();
  const { run, router } = useStudio();
  const [open, setOpen] = useState<Record<string, boolean>>({ [course.modules[0]?.id ?? ""]: true });
  const [modal, setModal] = useState<null | { kind: "lesson"; moduleId?: string; type?: LessonType } | { kind: "module"; id?: string } | { kind: "template" } | { kind: "types" } | { kind: "checklist" }>(null);
  const [confirm, setConfirm] = useState<null | { title: string; body: string; run: () => Promise<unknown> }>(null);
  const [reorder, setReorder] = useState(false);

  useEffect(() => {
    if (params.get("add") === "lesson") setModal({ kind: "lesson", type: "Video" });
    if (params.get("add") === "module") setModal({ kind: "module" });
  }, [params]);

  const moduleDrag = useDragOrder(
    course.modules.map((m) => m.id),
    (order) => run("module.reorder", { courseId: course.id, order }, { success: "Modules reordered." }),
  );

  const lessons = course.modules.flatMap((m) => m.lessons);
  const dist = (["Video", "Reading", "Quiz", "Assignment", "Live Session", "Audio"] as LessonType[]).map((t) => ({ type: t, n: lessons.filter((l) => l.type === t).length })).filter((d) => d.n > 0 || d.type !== "Audio");
  const checklist = [
    { ok: !!course.thumbnailFileId || course.cover !== "generic", label: "Course thumbnail added" },
    { ok: lessons.some((l) => l.type === "Quiz"), label: "At least one quiz added" },
    { ok: !!course.description.trim(), label: "Course description completed" },
    { ok: assignmentCount > 0 || lessons.some((l) => l.type === "Assignment"), label: "At least one assignment added" },
    { ok: course.objectives.length > 0, label: "Learning objectives added" },
    { ok: course.certification, label: "Certificate enabled" },
  ];

  async function publish() {
    const res = await run("course.setStatus", { courseId: course.id, status: "Published" }, { success: "Updates published to learners." });
    if (res) router.refresh();
  }

  return (
    <Studio>
      <StudioHero
        title="Course Builder"
        screen="Screen 5"
        subtitle="Structure your course with modules, lessons, activities, and learning flow. Organize content for the best learner experience."
        tagline={["Teach", "Inspire", "Empower", "a Brighter Tomorrow"]}
      />

      <CourseHeaderCard
        course={course}
        menu={[...courseMenu(course, run, router), ...courses.filter((c) => c.id !== course.id).map((c) => ({ label: `Switch to: ${c.title}`, href: `/studio/courses/${c.id}/builder` }))]}
        actions={
          <>
            <Link href={`/studio/courses/${course.id}/preview`} className={cn(BTN_WHITE, "h-10 text-sm")}>
              <Eye className="h-4 w-4" /> Preview
            </Link>
            <button type="button" onClick={() => run("course.update", { courseId: course.id, patch: {} }, { success: "All changes saved." })} className={cn(BTN, "h-10 text-sm")}>
              <Save className="h-4 w-4" /> Save Changes
            </button>
            <button type="button" onClick={publish} className={cn(BTN, "h-10 text-sm")}>
              <Send className="h-4 w-4" /> Publish Updates
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card
            title="Course Curriculum"
            icon={<ClipboardList />}
            action={
              <span className="flex items-center gap-2">
                {reorder && <Badge tone="bg-[#e3ecfd] text-[#1a3fb8]">Reorder mode — drag or use arrows</Badge>}
                <button type="button" onClick={() => setModal({ kind: "module" })} className={cn(BTN, "h-9 text-sm")}>
                  <Plus className="h-4 w-4" /> Add Module
                </button>
              </span>
            }
          >
            <ol className="space-y-2">
              {course.modules.map((m, i) => (
                <li key={m.id} {...moduleDrag.props(m.id)} className={cn("rounded-lg border bg-white", moduleDrag.over === m.id ? "border-[#1a5cff] ring-2 ring-[#1a5cff]/20" : "border-[#e3e9f5]")}>
                  <div className="flex items-center gap-2 px-2 py-2">
                    <GripVertical className="h-4 w-4 flex-none cursor-grab text-[#8190ad]" aria-hidden="true" />
                    <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full border-2 border-[#bcd0f7] text-sm font-bold text-[#1a3fb8]">{i + 1}</span>
                    <Link href={`/studio/courses/${course.id}/modules/${m.id}`} className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-[#0b1f8f] hover:underline">{m.title}</span>
                      <span className={cn("block truncate text-xs", MUTED)}>{m.description}</span>
                    </Link>
                    <span className="hidden whitespace-nowrap text-xs text-[#26407f] sm:block">
                      {m.lessons.length} lessons | {hm(m.durationMin)}
                    </span>
                    {reorder ? (
                      <>
                        <button type="button" aria-label="Move module up" disabled={i === 0} onClick={() => run("module.move", { courseId: course.id, moduleId: m.id, dir: -1 })} className="p-1 text-[#1a3fb8] disabled:opacity-30">
                          <ArrowUp className="h-4 w-4" />
                        </button>
                        <button type="button" aria-label="Move module down" disabled={i === course.modules.length - 1} onClick={() => run("module.move", { courseId: course.id, moduleId: m.id, dir: 1 })} className="p-1 text-[#1a3fb8] disabled:opacity-30">
                          <ArrowDown className="h-4 w-4" />
                        </button>
                      </>
                    ) : (
                      <button type="button" aria-label={open[m.id] ? "Collapse module" : "Expand module"} aria-expanded={!!open[m.id]} onClick={() => setOpen((o) => ({ ...o, [m.id]: !o[m.id] }))} className="p-1 text-[#1a3fb8]">
                        {open[m.id] ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </button>
                    )}
                    <button type="button" aria-label="Edit module" onClick={() => setModal({ kind: "module", id: m.id })} className="p-1 text-[#1a5cff] hover:bg-[#eef3fd]">
                      <SquarePen className="h-4 w-4" />
                    </button>
                    <button type="button" aria-label="Duplicate module" onClick={() => run("module.duplicate", { courseId: course.id, moduleId: m.id }, { success: "Module duplicated." })} className="p-1 text-[#1a5cff] hover:bg-[#eef3fd]">
                      <Copy className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Delete module"
                      onClick={() => setConfirm({ title: "Delete module?", body: `"${m.title}" and its ${m.lessons.length} lessons will be removed.`, run: () => run("module.delete", { courseId: course.id, moduleId: m.id }, { success: "Module deleted." }) })}
                      className="p-1 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  {open[m.id] && !reorder && <LessonTable course={course} moduleId={m.id} onAdd={() => setModal({ kind: "lesson", moduleId: m.id })} onConfirm={setConfirm} />}
                </li>
              ))}
            </ol>
            {course.modules.length === 0 && <p className={cn("rounded-lg bg-[#f7f9fd] p-6 text-center text-sm", MUTED)}>No modules yet. Add your first module or import a template.</p>}
            <button type="button" onClick={() => setModal({ kind: "module" })} className="mt-2 flex h-10 w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-[#bcd0f7] text-sm font-semibold text-[#1a3fb8] hover:bg-[#f3f7ff]">
              <Plus className="h-4 w-4" /> Add Module
            </button>
          </Card>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <Card title="Course Progress Snapshot" icon={<CheckCircle2 />}>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { n: course.modules.length, label: "Total Modules", icon: <Box className="h-7 w-7 fill-[#3b82f6] text-white" /> },
                  { n: lessons.length, label: "Total Lessons", icon: <FileText className="h-7 w-7 fill-[#16a34a] text-white" /> },
                  { n: lessons.filter((l) => l.status === "Draft").length, label: "Draft Lessons", icon: <FileText className="h-7 w-7 fill-[#f97316] text-white" /> },
                  { n: lessons.filter((l) => l.status === "Published").length, label: "Published Lessons", icon: <CheckCircle2 className="h-7 w-7 fill-[#16a34a] text-white" /> },
                ].map((s) => (
                  <div key={s.label} className="flex items-center gap-2 rounded-lg bg-[#f5f8fd] px-2 py-2.5">
                    <span className="flex-none">{s.icon}</span>
                    <span className="min-w-0">
                      <span className="block text-lg font-extrabold leading-tight text-[#0b1f8f]">{s.n}</span>
                      <span className={cn("block text-[10.5px] leading-tight", MUTED)}>{s.label}</span>
                    </span>
                  </div>
                ))}
              </div>
            </Card>
            <Card title="Content Checklist" icon={<ListChecks />} action={<ViewAll onClick={() => setModal({ kind: "checklist" })} />}>
              <ul className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
                {checklist.map((c) => (
                  <li key={c.label} className="flex items-center gap-1.5 text-xs text-[#26407f]">
                    {c.ok ? <CheckCircle2 className="h-4 w-4 flex-none fill-[#16a34a] text-white" /> : <Circle className="h-4 w-4 flex-none text-[#f59e0b]" />}
                    {c.label}
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <Card title="Builder Tools" icon={<Wrench />}>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <ToolItem tile solid icon={<SquarePlus className="fill-[#1a5cff] text-white" />} title="Add Module" sub="Create a new module" onClick={() => setModal({ kind: "module" })} />
              <ToolItem tile solid icon={<FileText className="fill-[#1a5cff] text-white" />} title="Add Lesson" sub="Add video, reading, etc." onClick={() => setModal({ kind: "lesson", type: "Video" })} />
              <ToolItem tile solid icon={<ShieldCheck className="fill-[#1a5cff] text-white" />} title="Add Quiz" sub="Create assessment" onClick={() => setModal({ kind: "lesson", type: "Quiz" })} />
              <ToolItem tile solid icon={<ClipboardList className="fill-[#1a5cff] text-white" />} title="Add Assignment" sub="Give practical tasks" href={`/studio/assignments?course=${course.id}`} />
              <ToolItem
                tile
                solid
                icon={<SlidersHorizontal className="text-[#1a5cff] [stroke-width:2.6]" />}
                title={reorder ? "Done Reordering" : "Reorder Curriculum"}
                sub={reorder ? "Exit reorder mode" : "Drag and drop to reorder"}
                onClick={() => setReorder((v) => !v)}
              />
              <ToolItem tile solid icon={<FileDown className="fill-[#1a5cff] text-white" />} title="Import Template" sub="Use existing structure" onClick={() => setModal({ kind: "template" })} />
              <div className="sm:col-span-2">
                <ToolItem tile solid icon={<Settings className="fill-[#1a5cff] text-white" />} title="Course Settings" sub="Manage general course settings" href={`/studio/courses/${course.id}?tab=settings`} />
              </div>
            </div>
          </Card>

          <Card title="Lesson Type Distribution" icon={<PieChart />} action={<ViewAll onClick={() => setModal({ kind: "types" })}>View Details</ViewAll>}>
            <div className="flex items-center gap-4">
              <Donut size={130} stroke={22} segments={dist.map((d) => ({ value: d.n, color: TYPE_COLORS[d.type] }))}>
                <span className="text-2xl font-extrabold text-[#0b1f8f]">{lessons.length}</span>
                <span className="text-xs text-[#0d1b52]">Lessons</span>
              </Donut>
              <ul className="flex-1 space-y-1.5 text-[12.5px]">
                {dist.map((d) => (
                  <li key={d.type} className="flex items-center gap-2 text-[#0d1b52]">
                    <span className="h-3 w-3 rounded-full" style={{ background: TYPE_COLORS[d.type] }} />
                    <span className="flex-1">{d.type === "Reading" ? "Reading Materials" : d.type === "Live Session" ? "Live Sessions" : `${d.type}${d.type === "Quiz" ? "zes" : d.type === "Video" ? " Lessons" : "s"}`}</span>
                    <span className="w-6 text-right font-semibold text-[#1a3fb8]">{d.n}</span>
                    <span className={cn("w-9 text-right", MUTED)}>{lessons.length ? Math.round((d.n / lessons.length) * 100) : 0}%</span>
                  </li>
                ))}
              </ul>
            </div>
          </Card>

          <RecentEdits activity={activity} />
        </div>
      </div>

      {modal?.kind === "lesson" && <AddLessonModal course={course} moduleId={modal.moduleId} type={modal.type} onClose={() => setModal(null)} />}
      {modal?.kind === "module" && <ModuleModal course={course} module={course.modules.find((m) => m.id === modal.id)} onClose={() => setModal(null)} />}
      {modal?.kind === "template" && <TemplateModal course={course} onClose={() => setModal(null)} />}
      {modal?.kind === "types" && (
        <Modal title="Lessons by type" onClose={() => setModal(null)} wide>
          <ul className="max-h-[60vh] divide-y divide-[#eef2f8] overflow-y-auto">
            {course.modules.flatMap((m) =>
              m.lessons.map((l) => (
                <li key={l.id} className="flex items-center gap-2 py-1.5 text-sm">
                  <TypeIcon type={l.type} />
                  <Link href={lessonHref(course.id, m.id, l.id)} className="min-w-0 flex-1 truncate text-[#0d1b52] hover:underline">
                    {l.title}
                  </Link>
                  <span className={cn("text-xs", MUTED)}>{l.type}</span>
                </li>
              )),
            )}
          </ul>
        </Modal>
      )}
      {modal?.kind === "checklist" && (
        <Modal title="Content Checklist" onClose={() => setModal(null)}>
          <ul className="space-y-2">
            {[...checklist, { ok: course.modules.every((m) => m.lessons.length > 0), label: "Every module has at least one lesson" }, { ok: lessons.every((l) => l.status === "Published"), label: "All lessons are published" }].map((c) => (
              <li key={c.label} className="flex items-center gap-2 text-sm text-[#26407f]">
                {c.ok ? <CheckCircle2 className="h-5 w-5 fill-[#16a34a] text-white" /> : <Circle className="h-5 w-5 text-[#f59e0b]" />} {c.label}
              </li>
            ))}
          </ul>
        </Modal>
      )}
      {confirm && <ConfirmModal title={confirm.title} body={confirm.body} confirm="Delete" danger onConfirm={confirm.run} onClose={() => setConfirm(null)} />}
    </Studio>
  );
}

function LessonTable({ course, moduleId, onAdd, onConfirm }: { course: StudioCourse; moduleId: string; onAdd: () => void; onConfirm: (c: { title: string; body: string; run: () => Promise<unknown> }) => void }) {
  const { run } = useStudio();
  const m = course.modules.find((x) => x.id === moduleId)!;
  const drag = useDragOrder(
    m.lessons.map((l) => l.id),
    (order) => run("lesson.reorder", { courseId: course.id, moduleId, order }, { success: "Lessons reordered." }),
  );
  return (
    <div className="border-t border-[#eef2f8] px-3 pb-3">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[620px] text-left text-[12.5px]">
          <thead>
            <tr className={cn("border-b border-[#e3e9f5] font-medium", NAVY)}>
              <th className="w-8 px-2 py-2">#</th>
              <th className="px-2 py-2">Lesson Title</th>
              <th className="px-2 py-2">Type</th>
              <th className="px-2 py-2">Duration</th>
              <th className="px-2 py-2 text-center">Status</th>
              <th className="px-2 py-2 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {m.lessons.map((l, i) => (
              <tr key={l.id} {...drag.props(l.id)} className={cn("border-b border-[#f1f4f9] text-[#0d1b52]", drag.over === l.id && "bg-[#eef3ff]")}>
                <td className="px-2 py-1.5">{i + 1}</td>
                <td className="px-2 py-1.5">
                  <Link href={lessonHref(course.id, m.id, l.id)} className="hover:text-[#1a5cff] hover:underline">
                    {l.title}
                  </Link>
                </td>
                <td className="px-2 py-1.5">
                  <span className="flex items-center gap-1.5">
                    <TypeIcon type={l.type} /> {l.type}
                  </span>
                </td>
                <td className="px-2 py-1.5">{l.durationMin} min</td>
                <td className="px-2 py-1.5 text-center">
                  <button type="button" title="Toggle status" onClick={() => run("lesson.update", { courseId: course.id, moduleId, lessonId: l.id, patch: { status: l.status === "Published" ? "Draft" : "Published" } }, { success: l.status === "Published" ? "Lesson moved to draft." : "Lesson published." })}>
                    <Badge className="min-w-[72px]">{l.status}</Badge>
                  </button>
                </td>
                <td className="px-2 py-1.5">
                  <span className="flex items-center justify-center gap-1">
                    <Link href={lessonHref(course.id, m.id, l.id)} aria-label={`Edit ${l.title}`} className="p-1 text-[#1a5cff] hover:bg-[#eef3fd]">
                      <SquarePen className="h-4 w-4" />
                    </Link>
                    <button type="button" aria-label={`Duplicate ${l.title}`} onClick={() => run("lesson.duplicate", { courseId: course.id, moduleId, lessonId: l.id }, { success: "Lesson duplicated." })} className="p-1 text-[#1a5cff] hover:bg-[#eef3fd]">
                      <Copy className="h-4 w-4" />
                    </button>
                    <button type="button" aria-label={`Delete ${l.title}`} onClick={() => onConfirm({ title: "Delete lesson?", body: `"${l.title}" will be removed from this module.`, run: () => run("lesson.delete", { courseId: course.id, moduleId, lessonId: l.id }, { success: "Lesson deleted." }) })} className="p-1 text-rose-600 hover:bg-rose-50">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {m.lessons.length === 0 && <p className={cn("py-3 text-center text-xs", MUTED)}>No lessons in this module yet.</p>}
      <button type="button" onClick={onAdd} className="mt-2 inline-flex h-8 items-center gap-1.5 rounded-md bg-[#eef3fd] px-3 text-xs font-semibold text-[#1a3fb8] hover:bg-[#e2eafc]">
        <Plus className="h-4 w-4" /> Add Lesson
      </button>
    </div>
  );
}

