"use client";

import { useState, type DragEvent } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarDays, Clock3, CloudUpload, FileText, Loader2, Plus, Settings, Trash2, Trophy, User, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { bytes, fmtDate, isoDay } from "@/lib/studio/format";
import type { RubricItem, StudioAssignment, StudioCourse } from "@/lib/studio/types";
import { CourseHeaderCard } from "../builderKit";
import { RichText } from "../editor";
import { BTN, BTN_LIGHT, BTN_WHITE, Badge, Card, ConfirmModal, Field, MUTED, Modal, NAVY, SCARD, Studio, StudioHero, Toggle, ViewAll, inputCls, pickFile, useStudio } from "../kit";
import { FileKindIcon } from "./ModuleBuilder";

type Row = StudioAssignment & { submitted: number; pending: number };
type Res = { name: string; size: number; fileId?: string };

const TIMES = ["09:00 AM", "12:00 PM", "03:00 PM", "06:00 PM", "09:00 PM", "11:59 PM"];

function blank(courseId: string) {
  return {
    id: undefined as string | undefined,
    courseId,
    title: "",
    description: "",
    dueDate: "",
    dueTime: "11:59 PM",
    totalMarks: 100,
    type: "Individual" as StudioAssignment["type"],
    instructions: "",
    settings: { late: true, visible: false, plagiarism: true, multiple: false },
    rubric: [] as RubricItem[],
    resources: [] as Res[],
  };
}

function fromAssignment(a: StudioAssignment) {
  return {
    id: a.id,
    courseId: a.courseId,
    title: a.title,
    description: a.description,
    dueDate: isoDay(a.dueDate),
    dueTime: a.dueTime,
    totalMarks: a.totalMarks,
    type: a.type,
    instructions: a.instructions,
    settings: a.settings,
    rubric: a.rubric,
    resources: a.resources.map((r) => ({ name: r.name, size: r.sizeBytes, fileId: r.fileId })),
  };
}

export function Assignments({ course, courses, assignments, editing }: { course: StudioCourse; courses: Pick<StudioCourse, "id" | "title">[]; assignments: Row[]; editing: StudioAssignment | null }) {
  const { run, upload, busy, toast, router } = useStudio();
  const [f, setF] = useState(() => (editing ? fromAssignment(editing) : blank(course.id)));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dragging, setDragging] = useState(false);
  const [all, setAll] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => {
    setF((x) => ({ ...x, [k]: v }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };
  const rubricTotal = f.rubric.reduce((s, r) => s + (Number(r.max) || 0), 0);

  async function addFiles(files: FileList | File[] | null) {
    for (const file of Array.from(files ?? [])) {
      if (!/\.(pdf|docx?|pptx?|zip)$/i.test(file.name)) {
        toast(`${file.name}: use PDF, DOC, PPT or ZIP files.`, "error");
        continue;
      }
      if (file.size > 50 * 1024 * 1024) {
        toast(`${file.name} is larger than 50 MB.`, "error");
        continue;
      }
      if (f.resources.length >= 10) return toast("You can attach up to 10 files.", "error");
      const saved = await upload(file);
      if (saved) setF((x) => ({ ...x, resources: [...x.resources, { name: saved.name, size: saved.size, fileId: saved.id }] }));
    }
  }

  async function save(status: "Published" | "Draft") {
    const e: Record<string, string> = {};
    if (!f.title.trim()) e.title = "Assignment title is required.";
    if (status === "Published") {
      if (!f.description.trim()) e.description = "Description is required to publish.";
      if (!f.dueDate) e.dueDate = "Choose a due date.";
    }
    if (!(f.totalMarks > 0)) e.totalMarks = "Total marks must be more than 0.";
    if (f.rubric.length && rubricTotal !== f.totalMarks) e.rubric = `Rubric marks add up to ${rubricTotal}, but total marks is ${f.totalMarks}.`;
    if (f.rubric.some((r) => !r.criterion.trim())) e.rubric = "Give every rubric criterion a name.";
    setErrors(e);
    if (Object.keys(e).length) return toast(Object.values(e)[0], "error");
    const res = await run<{ id: string }>("assignment.save", { ...f, status }, { success: status === "Published" ? "Assignment published to learners." : "Assignment saved as draft.", refresh: false });
    if (res?.id) {
      router.push(`/studio/assignments?course=${f.courseId}&edit=${res.id}`);
      router.refresh();
    }
  }

  const startNew = () => {
    setF(blank(course.id));
    setErrors({});
    router.push(`/studio/assignments?course=${course.id}`);
  };

  return (
    <Studio>
      <StudioHero title="Assignments" subtitle="Create and manage assignments to enhance learner engagement and practical learning." tagline={["Teach", "Inspire", "Empower", "a Brighter Tomorrow"]} />

      <CourseHeaderCard
        course={course}
        menu={[
          ...courses.filter((c) => c.id !== course.id).slice(0, 8).map((c) => ({ label: `Switch to: ${c.title}`, href: `/studio/assignments?course=${c.id}` })),
          ...(editing ? [{ label: "View Submissions", href: `/studio/assignments/${editing.id}/submissions` }, { label: "Delete Assignment", danger: true, onClick: () => setConfirmDelete(true) }] : []),
        ]}
        actions={
          <>
            <Link href={`/studio/courses/${course.id}?tab=assessments`} className={cn(BTN_WHITE, "h-10 text-sm")}>
              <ArrowLeft className="h-4 w-4" /> Back to Course
            </Link>
            <button type="button" onClick={startNew} className={cn(BTN, "h-10 text-sm")}>
              <Plus className="h-4 w-4" /> Create Assignment
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <section className={cn(SCARD, "p-4")}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-[18px] font-extrabold text-[#0b1f8f]">
              <FileText className="h-5 w-5 text-[#1a5cff]" /> {editing ? "Edit Assignment" : "Create New Assignment"}
            </h2>
            {editing && (
              <span className="flex items-center gap-2">
                <Badge>{editing.status}</Badge>
                <Link href={`/studio/assignments/${editing.id}/submissions`} className="text-sm font-medium text-[#1a5cff] hover:underline">
                  View submissions →
                </Link>
              </span>
            )}
          </div>
          <div className="mt-3 space-y-4">
            <Field label="Assignment Title" required>
              <input value={f.title} onChange={(e) => set("title", e.target.value)} maxLength={150} placeholder="Build a Personal Portfolio Website" className={inputCls(errors.title && "border-rose-400")} />
            </Field>
            <div>
              <span className={cn("mb-1.5 block text-[13px] font-medium", NAVY)}>
                Description <span className="text-rose-500">*</span>
              </span>
              <RichText value={f.description} onChange={(v) => set("description", v)} max={1000} rows={3} label="Description" placeholder="Create a personal portfolio website using HTML and CSS. The website should include an introduction section, skills, projects, and a contact form…" />
              <span className="mt-1 block text-right text-xs text-[#4b5a7a]">{f.description.length}/1000</span>
            </div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Field label="Due Date" required>
                <span className="relative block">
                  <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a5cff]" />
                  <input type="date" value={f.dueDate} onChange={(e) => set("dueDate", e.target.value)} className={inputCls("pl-8", errors.dueDate && "border-rose-400")} />
                </span>
              </Field>
              <Field label="Due Time" required>
                <span className="relative block">
                  <Clock3 className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a5cff]" />
                  <select value={f.dueTime} onChange={(e) => set("dueTime", e.target.value)} className={inputCls("pl-8")}>
                    {TIMES.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </span>
              </Field>
              <Field label="Total Marks" required>
                <span className="relative block">
                  <Trophy className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a5cff]" />
                  <input type="number" min={1} max={1000} value={f.totalMarks} onChange={(e) => set("totalMarks", Number(e.target.value))} className={inputCls("pl-8", errors.totalMarks && "border-rose-400")} />
                </span>
              </Field>
              <Field label="Assignment Type">
                <span className="relative block">
                  <User className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a5cff]" />
                  <select value={f.type} onChange={(e) => set("type", e.target.value as StudioAssignment["type"])} className={inputCls("pl-8")}>
                    <option>Individual</option>
                    <option>Group</option>
                  </select>
                </span>
              </Field>
            </div>
            <div>
              <span className={cn("mb-1.5 block text-[13px] font-medium", NAVY)}>
                Instructions <span className={MUTED}>(Optional)</span>
              </span>
              <RichText value={f.instructions} onChange={(v) => set("instructions", v)} max={500} rows={4} label="Instructions" placeholder={"- Use only HTML and CSS (no JavaScript).\n- Make it responsive.\n- Include at least 3 sections."} />
              <span className="mt-1 block text-right text-xs text-[#4b5a7a]">{f.instructions.length}/500</span>
            </div>
            <div>
              <span className={cn("mb-1.5 block text-[13px] font-medium", NAVY)}>
                Attach Resources <span className={MUTED}>(Optional)</span>
              </span>
              <button
                type="button"
                onClick={async () => {
                  const file = await pickFile(".pdf,.doc,.docx,.ppt,.pptx,.zip");
                  if (file) await addFiles([file]);
                }}
                onDragOver={(e: DragEvent) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e: DragEvent) => {
                  e.preventDefault();
                  setDragging(false);
                  void addFiles(e.dataTransfer.files);
                }}
                className={cn("flex w-full flex-col items-center rounded-lg border-2 border-dashed py-5 text-center", dragging ? "border-[#1a5cff] bg-[#eef3ff]" : "border-[#bcd0f7] hover:bg-[#f7f9fd]")}
              >
                {busy === "upload" ? <Loader2 className="h-7 w-7 animate-spin text-[#1a5cff]" /> : <CloudUpload className="h-7 w-7 text-[#1a5cff]" />}
                <span className="mt-1 text-sm text-[#26407f]">
                  Drag and drop files here, or <span className="text-[#1a5cff]">click to browse</span>
                </span>
                <span className={cn("text-xs", MUTED)}>Supports PDF, DOC, PPT, ZIP (Max 50 MB)</span>
              </button>
              {f.resources.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {f.resources.map((r, i) => (
                    <li key={`${r.name}-${i}`} className="flex items-center gap-2 rounded-md border border-[#eef2f8] px-2 py-1.5 text-[13px] text-[#0d1b52]">
                      <FileKindIcon name={r.name} />
                      <span className="min-w-0 flex-1 truncate">{r.name}</span>
                      <span className={MUTED}>{bytes(r.size)}</span>
                      <button type="button" aria-label={`Remove ${r.name}`} onClick={() => set("resources", f.resources.filter((_, j) => j !== i))} className="text-rose-600">
                        <X className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <div className="mt-5 flex flex-wrap justify-between gap-3 border-t border-[#eef2f8] pt-4">
            <button type="button" onClick={() => save("Draft")} disabled={busy !== null} className={cn(BTN_WHITE, "h-11 border-[#1a5cff] px-8")}>
              Save as Draft
            </button>
            <button type="button" onClick={() => save("Published")} disabled={busy !== null} className={cn(BTN, "h-11 px-8")}>
              <CalendarDays className="h-4 w-4" /> {editing?.status === "Published" ? "Update Assignment" : "Publish Assignment"}
            </button>
          </div>
        </section>

        <div className="flex flex-col gap-4">
          <Card title="Assignment Settings" icon={<Settings />}>
            <div className="divide-y divide-[#eef2f8] rounded-lg border border-[#eef2f8]">
              {(
                [
                  ["late", "Allow late submission", "Learners can submit after due date (with penalty)"],
                  ["visible", "Show assignment to learners immediately", "Make visible after saving as draft (optional)"],
                  ["plagiarism", "Enable plagiarism check", "Check submissions for similarity"],
                  ["multiple", "Allow multiple submissions", "Learners can resubmit their work"],
                ] as const
              ).map(([k, title, sub]) => (
                <div key={k} className="flex items-start gap-3 p-3">
                  <Toggle checked={f.settings[k]} onChange={(v) => set("settings", { ...f.settings, [k]: v })} label={title} />
                  <span>
                    <span className={cn("block text-[13px] font-semibold", NAVY)}>{title}</span>
                    <span className={cn("block text-xs", MUTED)}>{sub}</span>
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-3 rounded-lg border border-[#eef2f8] p-3">
              <p className={cn("text-[13px] font-semibold", NAVY)}>
                Grading Rubric <span className={cn("font-normal", MUTED)}>(Optional)</span>
              </p>
              {f.rubric.length > 0 && (
                <ul className="mt-2 space-y-2">
                  {f.rubric.map((r, i) => (
                    <li key={r.id} className="rounded-md border border-[#e3e9f5] p-2">
                      <div className="flex gap-2">
                        <input value={r.criterion} onChange={(e) => set("rubric", f.rubric.map((x, j) => (j === i ? { ...x, criterion: e.target.value } : x)))} maxLength={80} placeholder="Criterion" aria-label={`Criterion ${i + 1}`} className={inputCls("h-8 py-1 text-xs")} />
                        <input type="number" min={1} max={1000} value={r.max} onChange={(e) => set("rubric", f.rubric.map((x, j) => (j === i ? { ...x, max: Number(e.target.value) } : x)))} aria-label={`Max marks for criterion ${i + 1}`} className={inputCls("h-8 w-16 py-1 text-xs")} />
                        <button type="button" aria-label={`Remove criterion ${i + 1}`} onClick={() => set("rubric", f.rubric.filter((_, j) => j !== i))} className="text-rose-600">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <input value={r.description} onChange={(e) => set("rubric", f.rubric.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))} maxLength={200} placeholder="What does a full score look like?" aria-label={`Description for criterion ${i + 1}`} className={inputCls("mt-1.5 h-8 py-1 text-xs")} />
                    </li>
                  ))}
                </ul>
              )}
              {f.rubric.length > 0 && <p className={cn("mt-2 text-xs", rubricTotal === f.totalMarks ? "text-[#16a34a]" : "text-rose-600")}>Rubric total: {rubricTotal} / {f.totalMarks} marks</p>}
              {errors.rubric && <p className="mt-1 text-xs text-rose-600">{errors.rubric}</p>}
              <button
                type="button"
                disabled={f.rubric.length >= 12}
                onClick={() => set("rubric", [...f.rubric, { id: `rb-new-${Date.now()}`, criterion: "", description: "", max: Math.max(1, f.totalMarks - rubricTotal) }])}
                className={cn(BTN_WHITE, "mt-2 h-10 w-full border-[#1a5cff] text-sm")}
              >
                <Plus className="h-4 w-4" /> {f.rubric.length ? "Add Criterion" : "Add Rubric"}
              </button>
              <p className={cn("mt-2 text-xs", MUTED)}>Define grading criteria to help learners understand your expectations.</p>
            </div>
          </Card>

          <Card title="Recent Assignments" icon={<FileText />} action={<ViewAll onClick={() => setAll(true)} />}>
            <ul className="space-y-2">
              {assignments.slice(0, 5).map((a) => (
                <li key={a.id}>
                  <Link href={`/studio/assignments?course=${course.id}&edit=${a.id}`} className={cn("flex items-center gap-3 rounded-lg p-1.5 hover:bg-[#f7f9fd]", editing?.id === a.id && "bg-[#eef3fd]")}>
                    <span className="flex h-9 w-9 flex-none items-center justify-center rounded-md border border-[#dbe5f7] bg-[#f3f7ff] text-[#1a5cff]">
                      <CalendarDays className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn("block truncate text-[13px] font-semibold", NAVY)}>{a.title}</span>
                      <span className={cn("block text-xs", MUTED)}>
                        Due: {fmtDate(a.dueDate)} • {a.totalMarks} marks
                      </span>
                    </span>
                    <Badge>{a.status}</Badge>
                  </Link>
                </li>
              ))}
              {assignments.length === 0 && <li className={cn("text-sm", MUTED)}>No assignments for this course yet.</li>}
            </ul>
          </Card>
        </div>
      </div>

      {all && (
        <Modal title={`All assignments — ${course.title}`} onClose={() => setAll(false)} wide>
          <ul className="divide-y divide-[#eef2f8]">
            {assignments.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-3 py-2.5">
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-sm font-semibold", NAVY)}>{a.title}</span>
                  <span className={cn("block text-xs", MUTED)}>
                    Due {fmtDate(a.dueDate)} • {a.totalMarks} marks • {a.submitted} submissions • {a.pending} to grade
                  </span>
                </span>
                <Badge>{a.status}</Badge>
                <Link href={`/studio/assignments/${a.id}/submissions`} className={cn(BTN_LIGHT, "h-8 text-xs")} onClick={() => setAll(false)}>
                  Submissions
                </Link>
                <Link href={`/studio/assignments?course=${course.id}&edit=${a.id}`} className="text-xs font-medium text-[#1a5cff] hover:underline" onClick={() => setAll(false)}>
                  Edit
                </Link>
              </li>
            ))}
          </ul>
        </Modal>
      )}
      {confirmDelete && editing && (
        <ConfirmModal
          title="Delete assignment?"
          body={`"${editing.title}" and its settings will be removed.`}
          confirm="Delete"
          danger
          onConfirm={async () => {
            if (await run("assignment.delete", { assignmentId: editing.id }, { success: "Assignment deleted.", refresh: false })) {
              router.push(`/studio/assignments?course=${course.id}`);
              router.refresh();
            }
          }}
          onClose={() => setConfirmDelete(false)}
        />
      )}
    </Studio>
  );
}

