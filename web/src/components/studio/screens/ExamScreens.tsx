"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  MessageSquareText,
  Check,
  Search,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock3,
  Database,
  Download,
  Eye,
  FileText,
  Filter,
  GraduationCap,
  GripVertical,
  ListChecks,
  Pencil,
  Percent,
  Plus,
  Save,
  Send,
  Settings,
  Trash2,
  Trophy,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { fmtDate, fmtDateTime, isoDay } from "@/lib/studio/format";
import type { ActivityEntry, ExamAttempt, QuestionType, StudioCourse, StudioExam, StudioQuestion } from "@/lib/studio/types";
import { CourseThumb } from "../codeThumb";
import { useDragOrder } from "../builderKit";
import { RichTextView } from "../editor";
import {
  ActionMenu,
  BTN,
  BTN_LIGHT,
  BTN_WHITE,
  Badge,
  Card,
  ConfirmModal,
  Donut,
  Field,
  INPUT,
  Initials,
  MUTED,
  Modal,
  NAVY,
  Pagination,
  SCARD,
  SearchBox,
  Select,
  Studio,
  StudioHero,
  Toggle,
  inputCls,
  useStudio,
} from "../kit";

const TYPE_COLORS: Record<QuestionType, string> = { MCQ: "#3b82f6", "Short Answer": "#10b981", "True/False": "#f59e0b", "Multiple Select": "#a855f7", Essay: "#ec4899" };
const PILL23 = { Easy: "border-[#c9eed6] bg-[#dcf5e5] text-[#15803d]", Medium: "border-[#ffe1a6] bg-[#ffedc7] text-[#d97706]", Hard: "border-[#fbcaca] bg-[#fddcdc] text-[#dc2626]" } as const;
const diffTone = { Easy: "bg-[#dcf5e6] text-[#15803d]", Medium: "bg-[#fff1d6] text-[#b45309]", Hard: "bg-[#fde6e6] text-[#dc2626]" } as const;
const local = (iso: string) => new Date(new Date(iso).getTime() + 6 * 3_600_000);
const timeOf = (iso: string) => local(iso).toISOString().slice(11, 16);
const toIso = (day: string, time: string) => new Date(`${day}T${time}:00+06:00`).toISOString();

/* ------------------------------------------------------------------ 23 · exam builder */

const chip23 = (icon: React.ReactNode, text: React.ReactNode) => (
  <span className="flex h-9 items-center gap-2 rounded-lg bg-[#eaf1fe] px-3.5 text-[13.5px] font-medium text-[#0b1f8f]">
    <span className="text-[#1a5cff]">{icon}</span>
    {text}
  </span>
);
const H23 = "flex items-center gap-2.5 text-[17px] font-bold text-[#0b2fc0]";
const ampm = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  if (Number.isNaN(h)) return t;
  return `${String(h % 12 || 12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};
const PICKER = "absolute inset-0 h-full w-full cursor-pointer opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:cursor-pointer";
function DateTimeBox({ day, time, onDay, onTime, label }: { day: string; time: string; onDay: (v: string) => void; onTime: (v: string) => void; label: string }) {
  return (
    <span className="flex h-10 items-center rounded-md border border-[#cfd8e8] bg-white text-[11.5px] text-[#0b1433] focus-within:border-[#1a5cff] focus-within:ring-2 focus-within:ring-[#1a5cff]/20">
      <span className="relative flex h-full min-w-0 flex-1 items-center gap-1.5 pl-2 pr-1">
        <CalendarDays className="h-3.5 w-3.5 flex-none text-[#1a3fb8]" strokeWidth={2.4} />
        <span className="pointer-events-none truncate">{day ? fmtDate(`${day}T00:00:00`) : "Select date"}</span>
        <input type="date" value={day} onChange={(e) => onDay(e.target.value)} aria-label={`${label} date`} className={PICKER} />
      </span>
      <span className="h-5 w-px flex-none bg-[#dbe3f0]" />
      <span className="relative flex h-full flex-none items-center gap-1.5 pl-2 pr-2">
        <Clock3 className="h-3.5 w-3.5 flex-none text-[#1a3fb8]" strokeWidth={2.4} />
        <span className="pointer-events-none whitespace-nowrap">{ampm(time)}</span>
        <input type="time" value={time} onChange={(e) => onTime(e.target.value)} aria-label={`${label} time`} className={PICKER} />
      </span>
    </span>
  );
}
const activityIcon23 = (text: string) => {
  const t = text.toLowerCase();
  const cls = "h-4 w-4";
  if (t.includes("created")) return <Plus className={cls} strokeWidth={2.8} />;
  if (t.includes("question bank") || t.includes("questions added")) return <Database className={cls} strokeWidth={2.4} />;
  if (t.includes("setting")) return <Settings className={cls} strokeWidth={2.4} />;
  if (t.includes("publish")) return <Send className={cls} strokeWidth={2.4} />;
  return <FileText className={cls} strokeWidth={2.4} />;
};

export function ExamBuilder({ exam, course, questions, activity }: { exam: StudioExam; course: StudioCourse; questions: StudioQuestion[]; activity: ActivityEntry[] }) {
  const { run, busy, toast } = useStudio();
  const qById = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);
  const initial = {
    title: exam.title,
    instructions: exam.instructions,
    durationMin: exam.durationMin,
    totalMarks: exam.totalMarks,
    passing: exam.passing,
    attempts: exam.attempts,
    fromDay: isoDay(exam.availableFrom),
    fromTime: timeOf(exam.availableFrom),
    untilDay: isoDay(exam.availableUntil),
    untilTime: timeOf(exam.availableUntil),
  };
  const [f, setF] = useState(initial);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const [open, setOpen] = useState<Record<string, boolean>>(() => Object.fromEntries(exam.sections.map((s) => [s.id, true])));
  const [modal, setModal] = useState<null | "section" | "bank" | "preview" | "rename" | { question: string } | { renameSection: string }>(null);
  const [confirm, setConfirm] = useState<null | { title: string; body: string; run: () => Promise<unknown> }>(null);
  const [showAll, setShowAll] = useState(false);

  const count = exam.sections.reduce((s, x) => s + x.items.length, 0);
  const marks = exam.sections.reduce((s, x) => s + x.items.reduce((t, it) => t + it.marks, 0), 0);
  const types = (Object.keys(TYPE_COLORS) as QuestionType[]).map((t) => ({ t, n: exam.sections.flatMap((s) => s.items).filter((it) => qById.get(it.questionId)?.type === t).length }));
  const sectionDrag = useDragOrder(
    exam.sections.map((s) => s.id),
    (order) => run("exam.order", { examId: exam.id, order }, { success: "Sections reordered." }),
  );

  async function saveInfo(silent = false) {
    if (!f.title.trim()) {
      toast("Exam title is required.", "error");
      return null;
    }
    return run(
      "exam.update",
      { examId: exam.id, patch: { title: f.title, instructions: f.instructions, durationMin: f.durationMin, totalMarks: f.totalMarks, passing: f.passing, attempts: f.attempts, availableFrom: toIso(f.fromDay, f.fromTime), availableUntil: toIso(f.untilDay, f.untilTime) } },
      { success: silent ? undefined : "Exam saved as draft." },
    );
  }

  async function publish() {
    if (!(await saveInfo(true))) return;
    await run("exam.publish", { examId: exam.id, unpublish: exam.status === "Published" }, { success: exam.status === "Published" ? "Exam moved back to draft." : "Exam published to learners." });
  }

  return (
    <Studio>
      <StudioHero title="Exam Builder" screen="Screen 23" subtitle={<span className="md:whitespace-nowrap">Create, configure, and organize an exam using question bank items.</span>} tagline={["Teach", "Inspire", "Empower", "a Brighter Tomorrow"]} />
      <section className={cn(SCARD, "flex flex-col gap-4 p-3.5 lg:flex-row lg:items-center")}>
        <CourseThumb course={course} className="aspect-[16/8] w-full flex-none rounded-lg lg:w-[216px]" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <Link href={`/studio/courses/${course.id}?tab=assessments`} className="text-[17px] font-bold text-[#1a2be0] hover:underline">
                {course.title}
              </Link>
              <h2 className="mt-1 flex items-center gap-2.5 text-[24px] font-extrabold leading-tight text-[#1a2be0]">
                {exam.title}
                <button type="button" aria-label="Rename exam" onClick={() => setModal("rename")} className="text-[#1a3fb8] hover:text-[#1a5cff]">
                  <Pencil className="h-4 w-4" strokeWidth={2.4} />
                </button>
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setModal("preview")} className={cn(BTN_LIGHT, "h-11 px-5 text-sm font-semibold text-[#0b1f8f]")}>
                <Eye className="h-[18px] w-[18px] fill-[#1a3fb8] text-white" strokeWidth={2} /> Preview Exam
              </button>
              <button type="button" onClick={() => saveInfo()} disabled={busy !== null} className={cn(BTN_LIGHT, "h-11 px-5 text-sm font-semibold text-[#0b1f8f]")}>
                <Save className="h-[18px] w-[18px] fill-[#1a3fb8] text-white" strokeWidth={2} /> Save Draft
              </button>
              <button type="button" onClick={publish} disabled={busy !== null} className="inline-flex h-11 items-center gap-2 rounded-md bg-[#16a34a] px-6 text-sm font-semibold text-white shadow-sm hover:bg-[#15803d] disabled:opacity-60">
                <Send className="h-4 w-4 fill-white" /> {exam.status === "Published" ? "Unpublish Exam" : "Publish Exam"}
              </button>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {chip23(<CalendarDays className="h-4 w-4" strokeWidth={2.4} />, "Exam")}
            {chip23(<Clock3 className="h-4 w-4 fill-[#1a5cff] text-white" strokeWidth={2.2} />, `${exam.durationMin} minutes`)}
            {chip23(<Trophy className="h-4 w-4 fill-[#1a5cff]" strokeWidth={2} />, `${exam.totalMarks} marks`)}
            {chip23(<Clock3 className="h-4 w-4 fill-[#1a5cff] text-white" strokeWidth={2.2} />, exam.status)}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_372px]">
        <div className="flex min-w-0 flex-col gap-4">
          <section className={cn(SCARD, "p-4")}>
            <h2 className={cn(H23, "mb-3")}>
              <FileText className="h-6 w-6 fill-[#1a5cff] text-white" strokeWidth={1.8} /> Exam Information
            </h2>
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,0.86fr)_minmax(0,1.14fr)]">
              <div className="space-y-3">
                <Field label="Exam Title" required>
                  <input value={f.title} onChange={(e) => set("title", e.target.value)} maxLength={120} className={INPUT} />
                </Field>
                <Field label="Instructions">
                  <span className="relative block">
                    <textarea value={f.instructions} onChange={(e) => set("instructions", e.target.value)} maxLength={500} rows={4} className={inputCls("resize-none pb-6 leading-relaxed")} />
                    <span className="pointer-events-none absolute bottom-2 right-3 text-[11px] text-[#6b7a99]">{f.instructions.length}/500</span>
                  </span>
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-3">
                <Field label="Duration" required>
                  <span className="flex">
                    <input type="number" min={5} max={600} value={f.durationMin} onChange={(e) => set("durationMin", Number(e.target.value))} className={inputCls("rounded-r-none")} />
                    <span className="flex items-center rounded-r-md border border-l-0 border-[#cfd8e8] bg-[#f5f7fb] px-2 text-xs text-[#4b5a7a]">minutes</span>
                  </span>
                </Field>
                <Field label="Total Marks" required>
                  <input type="number" min={1} max={1000} value={f.totalMarks} onChange={(e) => set("totalMarks", Number(e.target.value))} className={INPUT} />
                </Field>
                <Field label="Passing Score" required>
                  <span className="flex">
                    <input type="number" min={0} max={100} value={f.passing} onChange={(e) => set("passing", Number(e.target.value))} className={inputCls("rounded-r-none")} />
                    <span className="flex items-center rounded-r-md border border-l-0 border-[#cfd8e8] bg-[#f5f7fb] px-2 text-xs text-[#4b5a7a]">%</span>
                  </span>
                </Field>
                <Field label="Attempts Allowed">
                  <span className="relative block">
                    <select value={f.attempts} onChange={(e) => set("attempts", Number(e.target.value))} className={inputCls("appearance-none pr-9")}>
                      {[1, 2, 3, 5, 10].map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0b1f8f]" strokeWidth={2.6} />
                  </span>
                </Field>
                <Field label="Available From">
                  <DateTimeBox day={f.fromDay} time={f.fromTime} onDay={(v) => set("fromDay", v)} onTime={(v) => set("fromTime", v)} label="Available from" />
                </Field>
                <Field label="Available Until">
                  <DateTimeBox day={f.untilDay} time={f.untilTime} onDay={(v) => set("untilDay", v)} onTime={(v) => set("untilTime", v)} label="Available until" />
                </Field>
              </div>
            </div>
            {marks !== f.totalMarks && (
              <p className="mt-3 rounded-md bg-[#fff8eb] px-3 py-2 text-xs text-[#b45309]">
                Question marks add up to {marks} but total marks is {f.totalMarks}. They must match before you can publish.
              </p>
            )}
          </section>

          <section className={cn(SCARD, "p-4")}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className={cn(H23, "gap-2 text-[16.5px]")}>
                <ListChecks className="h-5 w-5 text-[#1a5cff]" strokeWidth={3} /> Exam Sections ({exam.sections.length})
              </h2>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setModal("section")} className={cn(BTN_LIGHT, "h-10 gap-1.5 !px-3 text-[13px] font-semibold text-[#0b1f8f]")}>
                  <Plus className="h-4 w-4 text-[#1a5cff]" strokeWidth={2.8} /> Add Section
                </button>
                <button type="button" onClick={() => setModal("bank")} disabled={!exam.sections.length} className={cn(BTN_LIGHT, "h-10 gap-1.5 !px-3 text-[13px] font-semibold text-[#0b1f8f]")}>
                  <Database className="h-4 w-4 fill-[#1a5cff] text-[#1a5cff] [&>path]:stroke-white" strokeWidth={2} /> Add Questions from Bank
                </button>
                <Link href="/studio/assessments/questions/new" className={cn(BTN, "h-10 gap-1.5 !px-3.5 text-[13px] font-semibold")}>
                  <Plus className="h-4 w-4" strokeWidth={2.8} /> Create New Question
                </Link>
              </div>
            </div>
            <ol className="space-y-3">
              {exam.sections.map((s, si) => (
                <SectionBlock
                  key={s.id}
                  exam={exam}
                  section={s}
                  index={si}
                  qById={qById}
                  open={!!open[s.id]}
                  onToggle={() => setOpen((o) => ({ ...o, [s.id]: !o[s.id] }))}
                  dragProps={sectionDrag.props(s.id)}
                  over={sectionDrag.over === s.id}
                  onRename={() => setModal({ renameSection: s.id })}
                  onDelete={() => setConfirm({ title: "Delete section?", body: `"${s.title}" and its ${s.items.length} questions will be removed from this exam (they stay in your question bank).`, run: () => run("exam.section", { examId: exam.id, op: "delete", sectionId: s.id }, { success: "Section deleted." }) })}
                  onView={(id) => setModal({ question: id })}
                />
              ))}
            </ol>
            {exam.sections.length === 0 && <p className={cn("rounded-lg bg-[#f7f9fd] p-6 text-center text-sm", MUTED)}>Add a section to start building your exam.</p>}
          </section>
        </div>

        <div className="flex flex-col gap-4">
          <Card title={<span className="text-[17px] text-[#0b2fc0]">Exam Settings</span>} icon={<Settings className="fill-[#1a5cff] text-white" strokeWidth={2.2} />} className="!p-4">
            <ul className="space-y-3">
              {(
                [
                  ["randomizeQuestions", "Randomize questions within sections"],
                  ["randomizeOptions", "Randomize options for MCQ questions"],
                  ["oneAtATime", "Show one question at a time"],
                  ["autoSubmit", "Auto-submit on timeout"],
                  ["shuffleSections", "Shuffle sections"],
                  ["showResult", "Show result after submission"],
                ] as const
              ).map(([k, label]) => (
                <li key={k} className="flex items-center gap-3 text-[13.5px] text-[#0b1f8f]">
                  <Toggle checked={exam.settings[k]} onChange={(v) => run("exam.update", { examId: exam.id, patch: { settings: { ...exam.settings, [k]: v } } }, { success: "Setting updated." })} label={label} />
                  {label}
                </li>
              ))}
            </ul>
          </Card>
          <Card
            title={<span className="text-[17px] text-[#0b2fc0]">Exam Summary</span>}
            icon={
              <svg viewBox="0 0 20 20" className="fill-[#1a5cff]" aria-hidden="true">
                <rect x="2" y="10" width="4.2" height="8" rx="1" />
                <rect x="7.9" y="6" width="4.2" height="12" rx="1" />
                <rect x="13.8" y="2" width="4.2" height="16" rx="1" />
              </svg>
            }
            className="!p-4"
          >
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { icon: <ListChecks className="h-6 w-6" strokeWidth={2.8} />, v: count, l: "Total Questions", tone: "bg-[#e3ecfd] text-[#1a5cff]" },
                { icon: <Clock3 className="h-6 w-6 fill-[#16a34a] text-white" strokeWidth={2.2} />, v: `${exam.durationMin} mins`, l: "Estimated Duration", tone: "bg-[#dcf5e6]" },
                { icon: <Trophy className="h-6 w-6 fill-[#f59e0b] text-[#d97706]" strokeWidth={1.8} />, v: marks, l: "Total Marks", tone: "bg-[#fff1d6]" },
                { icon: <GraduationCap className="h-6 w-6 fill-[#7c3aed] text-[#7c3aed]" strokeWidth={1.8} />, v: `${exam.passing}%`, l: "Passing Score", tone: "bg-[#efe7fd]" },
              ].map((s) => (
                <div key={s.l} className="flex items-center gap-2 rounded-xl border border-[#e3e9f5] px-2 py-2.5">
                  <span className={cn("flex h-11 w-11 flex-none items-center justify-center rounded-lg", s.tone)}>{s.icon}</span>
                  <span className="min-w-0">
                    <span className="block whitespace-nowrap text-[19px] font-extrabold leading-tight text-[#0b1f8f]">{s.v}</span>
                    <span className="block whitespace-nowrap text-[10.5px] leading-tight text-[#3450a8]">{s.l}</span>
                  </span>
                </div>
              ))}
            </div>
          </Card>
          <Card title={<span className="text-[17px] text-[#0b2fc0]">Question Type Distribution</span>} icon={<MessageSquareText className="fill-[#1a5cff] text-white" strokeWidth={2} />} className="!p-4">
            <div className="flex items-center gap-4">
              <Donut size={120} stroke={20} segments={types.map((t) => ({ value: t.n, color: TYPE_COLORS[t.t] }))}>
                <span className="text-xl font-extrabold text-[#0b1f8f]">{count}</span>
                <span className="text-[11px] text-[#0d1b52]">Questions</span>
              </Donut>
              <ul className="flex-1 space-y-2 text-[13.5px]">
                {types.map((t) => (
                  <li key={t.t} className="flex items-center gap-2.5 text-[#0b1f8f]">
                    <span className="h-3 w-3 rounded-full" style={{ background: TYPE_COLORS[t.t] }} />
                    <span className="flex-1">{t.t}</span>
                    <span className="text-[#26407f]">
                      {t.n} ({count ? Math.round((t.n / count) * 100) : 0}%)
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </Card>
          <Card title={<span className="text-[17px] text-[#0b2fc0]">Recent Activity</span>} icon={<Clock3 strokeWidth={2.6} />} className="!p-4" action={<button type="button" onClick={() => setShowAll((v) => !v)} className="text-[13px] font-medium text-[#1a3fb8] hover:underline">{showAll ? "Show Less" : "View All"}</button>}>
            <ul className="space-y-3">
              {[...activity].sort((a, b) => b.at.localeCompare(a.at)).slice(0, showAll ? 30 : 4).map((a) => (
                <li key={a.id} className="flex items-center gap-2.5 text-[12.5px]">
                  <span className="flex h-7 w-7 flex-none items-center justify-center rounded-md bg-[#e6eeff] text-[#1a3fb8]">{activityIcon23(a.text)}</span>
                  <span className="min-w-0 flex-1 text-[#0b1f8f]">{a.text}</span>
                  <span className="flex-none whitespace-nowrap text-[11.5px] text-[#4b5a7a]">{fmtDateTime(a.at)}</span>
                </li>
              ))}
              {activity.length === 0 && <li className={cn("text-sm", MUTED)}>No activity yet.</li>}
            </ul>
          </Card>
        </div>
      </div>

      {modal === "section" && <SectionModal examId={exam.id} onClose={() => setModal(null)} />}
      {modal && typeof modal === "object" && "renameSection" in modal && <SectionModal examId={exam.id} section={exam.sections.find((s) => s.id === modal.renameSection)} onClose={() => setModal(null)} />}
      {modal === "rename" && (
        <Modal title="Rename exam" onClose={() => setModal(null)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (await run("exam.update", { examId: exam.id, patch: { title: f.title } }, { success: "Exam renamed." })) setModal(null);
            }}
          >
            <input value={f.title} onChange={(e) => set("title", e.target.value)} maxLength={120} required autoFocus className={INPUT} aria-label="Exam title" />
            <div className="mt-4 flex justify-end gap-3">
              <button type="button" onClick={() => setModal(null)} className={cn(BTN_LIGHT, "h-10")}>
                Cancel
              </button>
              <button type="submit" className={cn(BTN, "h-10")}>
                Save
              </button>
            </div>
          </form>
        </Modal>
      )}
      {modal === "bank" && <BankPicker exam={exam} questions={questions} onClose={() => setModal(null)} />}
      {modal && typeof modal === "object" && "question" in modal && <QuestionPreview q={qById.get(modal.question)} onClose={() => setModal(null)} />}
      {modal === "preview" && (
        <Modal title={`Preview: ${exam.title}`} onClose={() => setModal(null)} wide>
          <p className={cn("mb-3 text-sm", MUTED)}>
            {exam.durationMin} minutes • {marks} marks • pass at {exam.passing}% — {exam.instructions}
          </p>
          <div className="max-h-[60vh] space-y-4 overflow-y-auto pr-1">
            {exam.sections.map((s, si) => (
              <div key={s.id}>
                <p className="font-bold text-[#0b1f8f]">
                  Section {si + 1}: {s.title}
                </p>
                <ol className="mt-2 space-y-3">
                  {s.items.map((it, i) => {
                    const q = qById.get(it.questionId);
                    return (
                      <li key={it.questionId} className="rounded-lg border border-[#e3e9f5] p-3 text-sm">
                        <p className="flex justify-between gap-3 font-medium text-[#0d1b52]">
                          <span>
                            {i + 1}. {q?.text ?? "Question removed"}
                          </span>
                          <span className={cn("flex-none text-xs", MUTED)}>{it.marks} marks</span>
                        </p>
                        {q && q.options.length > 0 ? (
                          <ul className="mt-2 space-y-1">
                            {q.options.map((o, oi) => (
                              <li key={oi} className="flex items-center gap-2 text-[#26407f]">
                                <span className={cn("h-4 w-4 border-2 border-[#cfd8e8]", q.type === "Multiple Select" ? "rounded" : "rounded-full")} /> {o}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <div className="mt-2 h-14 rounded border border-dashed border-[#cfd8e8] bg-[#f7f9fd] p-2 text-xs text-[#8190ad]">Learner types their answer here…</div>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </div>
            ))}
          </div>
        </Modal>
      )}
      {confirm && <ConfirmModal title={confirm.title} body={confirm.body} confirm="Delete" danger onConfirm={confirm.run} onClose={() => setConfirm(null)} />}
    </Studio>
  );
}

function SectionBlock({
  exam,
  section: s,
  index,
  qById,
  open,
  onToggle,
  dragProps,
  over,
  onRename,
  onDelete,
  onView,
}: {
  exam: StudioExam;
  section: StudioExam["sections"][number];
  index: number;
  qById: Map<string, StudioQuestion>;
  open: boolean;
  onToggle: () => void;
  dragProps: ReturnType<ReturnType<typeof useDragOrder>["props"]>;
  over: boolean;
  onRename: () => void;
  onDelete: () => void;
  onView: (id: string) => void;
}) {
  const { run } = useStudio();
  const drag = useDragOrder(
    s.items.map((it) => it.questionId),
    (order) => run("exam.order", { examId: exam.id, sectionId: s.id, order }, { success: "Questions reordered." }),
  );
  const marks = s.items.reduce((t, it) => t + it.marks, 0);
  return (
    <li {...dragProps} className={cn("overflow-hidden rounded-lg border", over ? "border-[#1a5cff] ring-2 ring-[#1a5cff]/20" : "border-[#e3e9f5]")}>
      <div className="flex items-center gap-3.5 border-b border-[#e3e9f5] bg-[#f3f7fe] px-3.5 py-2.5">
        <GripVertical className="h-5 w-5 cursor-grab text-[#1a3fb8]" aria-hidden="true" />
        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#dde8fd] text-[15px] font-bold text-[#1a3fb8]">{index + 1}</span>
        <span className="flex flex-1 items-center gap-2.5 text-[16.5px] font-bold text-[#0b1f8f]">
          {s.title}
          <button type="button" aria-label={`Rename ${s.title}`} onClick={onRename} className="text-[#1a3fb8] hover:text-[#1a5cff]">
            <Pencil className="h-4 w-4" strokeWidth={2.4} />
          </button>
        </span>
        <span className="text-[12.5px] text-[#26407f]">{s.items.length} questions</span>
        <span className="border-l border-[#d6e0f1] pl-3.5 text-[12.5px] text-[#26407f]">{marks} marks</span>
        <button type="button" aria-label={open ? "Collapse section" : "Expand section"} onClick={onToggle} className="rounded p-1 text-[#0b1f8f] hover:bg-[#e6eeff]">
          {open ? <ChevronUp className="h-4 w-4" strokeWidth={2.8} /> : <ChevronDown className="h-4 w-4" strokeWidth={2.8} />}
        </button>
        <button type="button" aria-label={`Delete ${s.title}`} onClick={onDelete} className="rounded p-1 text-rose-600 hover:bg-rose-50">
          <Trash2 className="h-[18px] w-[18px] fill-rose-100" strokeWidth={2.2} />
        </button>
      </div>
      {open && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-[12.5px] [&_td:nth-child(n+4)]:border-l [&_td:nth-child(n+4)]:border-[#eef2f8] [&_th:nth-child(n+4)]:border-l [&_th:nth-child(n+4)]:border-[#eef2f8]">
            <thead>
              <tr className="border-b border-[#e3e9f5] bg-[#f7f9fd] font-semibold text-[#0b1433]">
                <th className="w-8" />
                <th className="w-8 px-2 py-2 text-center">#</th>
                <th className="px-2 py-2">Question Title</th>
                <th className="w-[112px] px-3 py-2">Type</th>
                <th className="w-[100px] px-2 py-2 text-center">Difficulty</th>
                <th className="w-[76px] px-2 py-2 text-center">Marks</th>
                <th className="w-[124px] px-2 py-2 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {s.items.map((it, i) => {
                const q = qById.get(it.questionId);
                return (
                  <tr key={it.questionId} {...drag.props(it.questionId)} className={cn("border-b border-[#f1f4f9] text-[#0b1f8f] last:border-b-0 hover:bg-[#fafcff]", drag.over === it.questionId && "bg-[#eef3ff]")}>
                    <td className="pl-2.5">
                      <GripVertical className="h-4 w-4 cursor-grab text-[#1a3fb8]" aria-hidden="true" />
                    </td>
                    <td className="px-2 py-1.5 text-center">{i + 1}</td>
                    <td className="px-2 py-1.5">{q?.text ?? "Question removed from bank"}</td>
                    <td className="px-3 py-1.5 text-[#1a3fb8]">{q?.type ?? "—"}</td>
                    <td className="px-2 py-1.5 text-center">{q && <span className={cn("inline-flex h-6 w-[66px] items-center justify-center rounded border text-[12px] font-medium", PILL23[q.difficulty])}>{q.difficulty}</span>}</td>
                    <td className="px-2 py-1">
                      <input
                        type="number"
                        min={1}
                        max={100}
                        defaultValue={it.marks}
                        aria-label={`Marks for question ${i + 1}`}
                        onBlur={(e) => Number(e.target.value) !== it.marks && run("exam.item", { examId: exam.id, sectionId: s.id, questionId: it.questionId, marks: Number(e.target.value) }, { success: "Marks updated." })}
                        className={inputCls("!h-7 !w-full !border-transparent !bg-transparent !px-1 !py-0.5 text-center !text-[12.5px] !text-[#0b1f8f] hover:!border-[#dbe5f7] focus:!border-[#1a5cff] focus:!bg-white")}
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <span className="flex items-center justify-center gap-2">
                        <button type="button" aria-label="Preview question" onClick={() => onView(it.questionId)} className="rounded p-1 text-[#1a3fb8] hover:bg-[#eef3fd]">
                          <Eye className="h-[18px] w-[18px] fill-[#1a3fb8] text-white" strokeWidth={2} />
                        </button>
                        <Link href={`/studio/assessments/questions/${it.questionId}/edit`} aria-label="Edit question" className="rounded p-1 text-[#1a3fb8] hover:bg-[#eef3fd]">
                          <Pencil className="h-4 w-4 fill-[#1a3fb8]/15" strokeWidth={2.4} />
                        </Link>
                        <button type="button" aria-label="Remove from exam" onClick={() => run("exam.item", { examId: exam.id, sectionId: s.id, questionId: it.questionId, delete: true }, { success: "Question removed from the exam." })} className="rounded p-1 text-rose-600 hover:bg-rose-50">
                          <Trash2 className="h-4 w-4 fill-rose-100" strokeWidth={2.4} />
                        </button>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {s.items.length === 0 && <p className={cn("py-4 text-center text-xs", MUTED)}>No questions in this section — add some from the question bank.</p>}
        </div>
      )}
    </li>
  );
}

function SectionModal({ examId, section, onClose }: { examId: string; section?: StudioExam["sections"][number]; onClose: () => void }) {
  const { run, busy } = useStudio();
  const [title, setTitle] = useState(section?.title ?? "");
  return (
    <Modal title={section ? "Rename Section" : "Add Section"} onClose={onClose}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const res = await run("exam.section", { examId, op: section ? "rename" : "add", sectionId: section?.id, title }, { success: section ? "Section renamed." : "Section added." });
          if (res) onClose();
        }}
      >
        <Field label="Section title" required>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} required autoFocus className={INPUT} placeholder="e.g. React Basics" />
        </Field>
        <div className="mt-4 flex justify-end gap-3">
          <button type="button" onClick={onClose} className={cn(BTN_LIGHT, "h-10")}>
            Cancel
          </button>
          <button type="submit" disabled={busy !== null} className={cn(BTN, "h-10")}>
            {section ? "Save" : "Add Section"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function BankPicker({ exam, questions, onClose }: { exam: StudioExam; questions: StudioQuestion[]; onClose: () => void }) {
  const { run, busy } = useStudio();
  const used = new Set(exam.sections.flatMap((s) => s.items.map((i) => i.questionId)));
  const [q, setQ] = useState("");
  const [type, setType] = useState("All Types");
  const [sectionId, setSectionId] = useState(exam.sections.at(-1)?.id ?? "");
  const [marks, setMarks] = useState(5);
  const [sel, setSel] = useState<string[]>([]);
  const list = questions.filter((x) => x.status !== "Archived" && !used.has(x.id) && (type === "All Types" || x.type === type) && (!q.trim() || `${x.text} ${x.topic} ${x.tags.join(" ")}`.toLowerCase().includes(q.trim().toLowerCase())));
  return (
    <Modal title="Add Questions from Bank" onClose={onClose} wide>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_160px]">
        <SearchBox value={q} onChange={setQ} placeholder="Search questions..." />
        <Select value={type} onChange={setType} options={["All Types", "MCQ", "Multiple Select", "True/False", "Short Answer", "Essay"]} label="Type" />
      </div>
      <ul className="mt-3 max-h-[45vh] divide-y divide-[#eef2f8] overflow-y-auto rounded-lg border border-[#eef2f8]">
        {list.slice(0, 80).map((x) => (
          <li key={x.id}>
            <label className="flex cursor-pointer items-center gap-3 px-3 py-2 text-[13px] hover:bg-[#f7f9fd]">
              <input type="checkbox" checked={sel.includes(x.id)} onChange={(e) => setSel(e.target.checked ? [...sel, x.id] : sel.filter((id) => id !== x.id))} className="h-4 w-4 accent-[#1a5cff]" />
              <span className="flex-1 text-[#0d1b52]">{x.text}</span>
              <span className={cn("text-xs", MUTED)}>{x.type}</span>
              <Badge tone={diffTone[x.difficulty]}>{x.difficulty}</Badge>
            </label>
          </li>
        ))}
        {list.length === 0 && <li className={cn("p-6 text-center text-sm", MUTED)}>No more questions match.</li>}
      </ul>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <Field label="Add to section" className="min-w-[200px] flex-1">
          <select value={sectionId} onChange={(e) => setSectionId(e.target.value)} className={INPUT}>
            {exam.sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Marks each">
          <input type="number" min={1} max={100} value={marks} onChange={(e) => setMarks(Number(e.target.value))} className={inputCls("w-24")} />
        </Field>
        <button
          type="button"
          disabled={!sel.length || busy !== null}
          onClick={async () => {
            if (await run("exam.addQuestions", { examId: exam.id, sectionId, questionIds: sel, marks }, { success: `${sel.length} questions added.` })) onClose();
          }}
          className={cn(BTN, "h-10")}
        >
          Add {sel.length || ""} Question{sel.length === 1 ? "" : "s"}
        </button>
      </div>
    </Modal>
  );
}

function QuestionPreview({ q, onClose }: { q?: StudioQuestion; onClose: () => void }) {
  return (
    <Modal title="Question preview" onClose={onClose}>
      {!q ? (
        <p className={cn("text-sm", MUTED)}>This question is no longer in the bank.</p>
      ) : (
        <>
          <RichTextView text={q.text} className="text-sm font-medium text-[#0d1b52]" />
          {q.options.length > 0 && (
            <ul className="mt-3 space-y-1.5">
              {q.options.map((o, i) => (
                <li key={i} className={cn("rounded-md border px-3 py-1.5 text-sm", q.correct.includes(i) ? "border-[#86efac] bg-[#f0fdf4] text-[#15803d]" : "border-[#e3e9f5] text-[#26407f]")}>
                  {String.fromCharCode(65 + i)}. {o}
                </li>
              ))}
            </ul>
          )}
          {q.explanation && <RichTextView text={q.explanation} className="mt-3 rounded-md bg-[#f5f8fd] p-3 text-xs text-[#26407f]" />}
          <Link href={`/studio/assessments/questions/${q.id}`} className="mt-3 inline-block text-sm font-medium text-[#1a5cff] hover:underline">
            Open question details →
          </Link>
        </>
      )}
    </Modal>
  );
}

/* ------------------------------------------------------------------ 24 · results / grading queue */

type RTab = "all" | "pending" | "passed" | "failed";

export function ExamResults({ exam, course, attempts, activity }: { exam: StudioExam; course: StudioCourse; attempts: ExamAttempt[]; activity: ActivityEntry[] }) {
  const [tab, setTab] = useState<RTab>("all");
  const [q, setQ] = useState("");
  const [result, setResult] = useState("All Results");
  const [attemptNo, setAttemptNo] = useState("All Attempts");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [sel, setSel] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  const score = (a: ExamAttempt) => a.finalScore ?? (a.manual === "Pending" ? null : a.autoScore);
  const passed = (a: ExamAttempt) => (score(a) ?? -1) >= exam.passing;
  const pending = attempts.filter((a) => a.manual === "Pending");
  const done = attempts.filter((a) => a.manual !== "Pending");
  const scores = done.map((a) => score(a)!);
  const avg = scores.length ? Math.round((scores.reduce((x, y) => x + y, 0) / scores.length) * 10) / 10 : 0;
  const nPassed = done.filter(passed).length;
  const nFailed = done.length - nPassed;

  const rows = useMemo(() => {
    const list = attempts
      .filter((a) => (tab === "pending" ? a.manual === "Pending" : tab === "passed" ? a.manual !== "Pending" && passed(a) : tab === "failed" ? a.manual !== "Pending" && !passed(a) : true))
      .filter((a) => result === "All Results" || (result === "In Review" ? a.manual === "Pending" : result === "Passed" ? a.manual !== "Pending" && passed(a) : a.manual !== "Pending" && !passed(a)))
      .filter((a) => attemptNo === "All Attempts" || String(a.attempt) === attemptNo.charAt(0))
      .filter((a) => !q.trim() || `${a.learnerName} ${a.email}`.toLowerCase().includes(q.trim().toLowerCase()));
    return [...list].sort((x, y) => (sort === "newest" ? y.submittedAt.localeCompare(x.submittedAt) : sort === "oldest" ? x.submittedAt.localeCompare(y.submittedAt) : (score(y) ?? y.autoScore) - (score(x) ?? x.autoScore)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempts, tab, result, attemptNo, q, sort]);
  useEffect(() => setPage(1), [tab, result, attemptNo, q, sort]);
  const per = 8;
  const current = attempts.find((a) => a.id === selected) ?? pending[0] ?? attempts[0];

  const buckets = [
    { label: "0–19", min: 0, max: 19, color: "#ef4444" },
    { label: "20–39", min: 20, max: 39, color: "#fb923c" },
    { label: "40–59", min: 40, max: 59, color: "#facc15" },
    { label: "60–79", min: 60, max: 79, color: "#3b82f6" },
    { label: "80–100", min: 80, max: 100, color: "#22c55e" },
  ].map((b) => ({ ...b, n: attempts.map((a) => score(a) ?? a.autoScore).filter((s) => s >= b.min && s <= b.max).length }));
  const topN = Math.max(4, Math.ceil(Math.max(...buckets.map((b) => b.n)) / 5) * 5);
  const csvSelected = useMemo(() => {
    const chosen = attempts.filter((a) => sel.includes(a.id));
    const lines = [["Learner", "Email", "Attempt", "Submitted", "Auto Score", "Final Score"], ...chosen.map((a) => [a.learnerName, a.email, String(a.attempt), fmtDateTime(a.submittedAt), String(a.autoScore), String(score(a) ?? "")])];
    return `data:text/csv;charset=utf-8,${encodeURIComponent(lines.map((r) => r.map((c) => (/[",]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(",")).join("\n"))}`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel, attempts]);

  const H24 = (t: string) => <span className="text-[17px] text-[#0b2fc0]">{t}</span>;
  const pct = (n: number) => `${attempts.length ? Math.round((n / attempts.length) * 1000) / 10 : 0}%`;
  const info = (icon: React.ReactNode, v: React.ReactNode, l: string) => (
    <span className="flex items-center gap-2.5 rounded-lg bg-[#f3f7fe] px-3.5 py-2">
      <span className="flex-none text-[#1a5cff]">{icon}</span>
      <span>
        <span className="block whitespace-nowrap text-[13.5px] font-semibold leading-tight text-[#0b1f8f]">{v}</span>
        <span className="block text-[11.5px] text-[#3450a8]">{l}</span>
      </span>
    </span>
  );
  const pill = (text: string, tone: string) => <span className={cn("inline-flex h-6 w-[56px] items-center justify-center whitespace-nowrap rounded border text-[10.5px] font-medium", tone)}>{text}</span>;
  const T_PENDING = "border-[#ffe1a6] bg-[#fff1d6] text-[#d97706]";
  const T_GREEN = "border-[#c9eed6] bg-[#dcf5e5] text-[#15803d]";
  const T_RED = "border-[#fbcaca] bg-[#fddcdc] text-[#dc2626]";
  const T_BLUE = "border-[#cfe0ff] bg-[#dde8ff] text-[#1a3fb8]";

  return (
    <Studio>
      <StudioHero title="Exam Results / Grading Queue" screen="Screen 24" subtitle={<span className="md:whitespace-nowrap">Review exam outcomes, monitor attempts, and grade pending manual responses.</span>} tagline={["Teach", "Inspire", "Empower", "a Brighter Tomorrow"]} />
      <section className={cn(SCARD, "flex flex-col gap-4 p-3.5 lg:flex-row lg:items-center")}>
        <CourseThumb course={course} className="aspect-[16/8] w-full flex-none rounded-lg lg:w-[216px]" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <Link href={`/studio/courses/${course.id}?tab=assessments`} className="text-[17px] font-bold text-[#1a2be0] hover:underline">
                {course.title}
              </Link>
              <h2 className="mt-1 flex flex-wrap items-center gap-3 text-[24px] font-extrabold leading-tight text-[#1a2be0]">
                {exam.title}
                <span className={cn("inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium", exam.status === "Published" ? "bg-[#dcf5e5] text-[#15803d]" : "bg-[#fff1d6] text-[#b45309]")}>
                  <span className={cn("h-2.5 w-2.5 rounded-full", exam.status === "Published" ? "bg-[#16a34a]" : "bg-[#f59e0b]")} /> {exam.status}
                </span>
              </h2>
            </div>
            <Link href={`/studio/assessments/exams/${exam.id}`} className={cn(BTN_WHITE, "h-11 px-5 text-sm font-semibold text-[#0b1f8f]")}>
              <Eye className="h-[18px] w-[18px] fill-[#1a3fb8] text-white" strokeWidth={2} /> View Exam Details
            </Link>
          </div>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {info(<Clock3 className="h-6 w-6 fill-[#1a5cff] text-white" strokeWidth={2.2} />, `${exam.durationMin} minutes`, "Duration")}
            {info(<Trophy className="h-6 w-6 fill-[#1a5cff]" strokeWidth={1.8} />, `${exam.totalMarks} marks`, "Total Marks")}
            {info(
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1a5cff] text-white">
                <Percent className="h-3.5 w-3.5" strokeWidth={3} />
              </span>,
              `${exam.passing}%`,
              "Pass Score",
            )}
            {info(<CalendarDays className="h-6 w-6" strokeWidth={2.2} />, fmtDateTime(exam.availableFrom), "Start Date")}
            {info(<CalendarDays className="h-6 w-6" strokeWidth={2.2} />, fmtDateTime(exam.availableUntil), "End Date")}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {[
          { icon: <Users className="h-7 w-7 fill-[#1a5cff] text-[#1a5cff]" />, v: attempts.length, l: "Total Attempts", tone: "bg-[#e3ecfd]" },
          { icon: <CheckCircle2 className="h-8 w-8 fill-[#16a34a] text-white" strokeWidth={2.2} />, v: done.length, l: "Completed", foot: pct(done.length), tone: "bg-[#dcf5e6]" },
          { icon: <FileText className="h-7 w-7 fill-[#f59e0b] text-white" strokeWidth={1.8} />, v: pending.length, l: "Pending Manual Grading", side: pct(pending.length), tone: "bg-[#fff1d6]", red: true },
          {
            icon: (
              <svg viewBox="0 0 20 20" className="h-7 w-7 fill-[#7c3aed]" aria-hidden="true">
                <rect x="2" y="10" width="4.2" height="8" rx="1" />
                <rect x="7.9" y="6" width="4.2" height="12" rx="1" />
                <rect x="13.8" y="2" width="4.2" height="16" rx="1" />
              </svg>
            ),
            v: avg,
            l: "Average Score",
            sub: `(out of ${exam.totalMarks})`,
            tone: "bg-[#efe7fd]",
          },
          { icon: <Clock3 className="h-8 w-8 fill-[#10b981] text-white" strokeWidth={2.2} />, v: `${done.length ? Math.round((nPassed / done.length) * 1000) / 10 : 0}%`, l: "Pass Rate", sub: `${nPassed} / ${done.length} passed`, tone: "bg-[#d9f6ee]" },
          { icon: <Trophy className="h-7 w-7 fill-[#ef4444] text-[#dc2626]" strokeWidth={1.8} />, v: scores.length ? Math.max(...scores) : "—", l: "Highest Score", tone: "bg-[#fde6ea]" },
        ].map((s) => (
          <div key={s.l} className={cn(SCARD, "relative flex items-center gap-2.5 p-3")}>
            <span className={cn("flex h-12 w-12 flex-none items-center justify-center rounded-xl", s.tone)}>{s.icon}</span>
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-1">
                <span className={cn("text-[22px] font-extrabold leading-tight", s.red ? "text-rose-600" : "text-[#0b1f8f]")}>{s.v}</span>
                {s.side && <span className="text-[12px] font-semibold text-rose-600">{s.side}</span>}
              </span>
              <span className="flex items-end justify-between gap-1 text-[13px] leading-tight text-[#26407f]">{s.l}{s.foot && <span className="text-[12px] font-semibold text-[#16a34a]">{s.foot}</span>}</span>
              {s.sub && <span className="mt-0.5 block text-[11.5px] text-[#4b5a7a]">{s.sub}</span>}
            </span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.9fr)_minmax(340px,1fr)]">
        <section className={cn(SCARD, "min-w-0 p-4")}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2.5 text-[17px] font-bold text-[#0b2fc0]">
              <ListChecks className="h-6 w-6 text-[#1a5cff]" strokeWidth={3} /> Learner Attempts ({attempts.length})
            </h2>
            <span className="flex gap-2">
              {sel.length > 0 && (
                <a href={csvSelected} download={`${exam.title} - selected attempts.csv`} className={cn(BTN_LIGHT, "h-10 text-sm")}>
                  Export {sel.length} selected
                </a>
              )}
              <a href={`/api/trainer/files/export-results-${exam.id}`} download className={cn(BTN_WHITE, "h-10 px-4 text-sm font-semibold text-[#0b1f8f]")}>
                <Download className="h-4 w-4 text-[#1a5cff]" strokeWidth={2.8} /> Export Results
              </a>
            </span>
          </div>
          <div role="tablist" className="mt-3 grid max-w-[600px] grid-cols-4 rounded-lg bg-[#eef3fd] p-1">
            {(
              [
                ["all", `All Attempts (${attempts.length})`],
                ["pending", `Pending Grading (${pending.length})`],
                ["passed", `Passed (${nPassed})`],
                ["failed", `Failed (${nFailed})`],
              ] as [RTab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={cn("whitespace-nowrap rounded-md px-2 py-2 text-[12.5px] font-medium", tab === id ? "border-b-2 border-[#1a5cff] bg-white font-semibold text-[#0b1f8f] shadow-sm" : "text-[#0b1f8f] hover:bg-white/60")}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-[minmax(0,1fr)_112px_120px_126px_auto]">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a3fb8]" strokeWidth={2.4} />
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by learner name or email..." aria-label="Search attempts" className="h-10 w-full rounded-md border border-[#cfd8e8] bg-white pl-8 pr-2 text-[11.5px] text-[#0b1433] placeholder:text-[#6b7a99] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20" />
            </label>
            <RSelect value={result} onChange={setResult} options={["All Results", "Passed", "Failed", "In Review"]} label="Result" />
            <RSelect value={attemptNo} onChange={setAttemptNo} options={["All Attempts", "1st attempt", "2nd attempt"]} label="Attempt" />
            <RSelect value={sort} onChange={setSort} options={[{ value: "newest", label: "Newest First" }, { value: "oldest", label: "Oldest First" }, { value: "score", label: "Highest Score" }]} label="Sort" />
            <ActionMenu
              label="Filters"
              trigger={
                <span className={cn(BTN_WHITE, "h-10 px-4 text-sm font-semibold text-[#0b1f8f]")}>
                  <Filter className="h-4 w-4 fill-[#1a5cff] text-[#1a5cff]" /> Filter
                </span>
              }
              items={[
                { label: "Needs grading", onClick: () => setTab("pending") },
                { label: "Below pass score", onClick: () => setTab("failed") },
                { label: "Repeat attempts only", onClick: () => setAttemptNo("2nd attempt") },
                { label: "Clear all filters", onClick: () => { setTab("all"); setResult("All Results"); setAttemptNo("All Attempts"); setQ(""); } },
              ]}
            />
          </div>
          <div className="mt-3 overflow-x-auto rounded-lg border border-[#e3e9f5]">
            <table className="w-full min-w-[700px] table-fixed border-collapse text-left text-[11px] text-[#0b1433] [&_td+td]:border-l [&_td+td]:border-[#eef2f8] [&_th]:leading-tight">
              <thead>
                <tr className="border-b border-[#e3e9f5] bg-[#f3f7fe] text-[10.5px] font-semibold text-[#0b1433]">
                  <th className="w-7 px-1.5 py-2">
                    <input type="checkbox" aria-label="Select all" checked={rows.length > 0 && rows.slice((page - 1) * per, page * per).every((a) => sel.includes(a.id))} onChange={(e) => setSel(e.target.checked ? Array.from(new Set([...sel, ...rows.slice((page - 1) * per, page * per).map((a) => a.id)])) : [])} className="h-4 w-4 accent-[#1a5cff]" />
                  </th>
                  <th className="w-6 px-0.5 py-2 text-center">#</th>
                  <th className="px-1.5 py-2">Learner Name</th>
                  <th className="w-[124px] px-1.5 py-2">Email</th>
                  <th className="w-[46px] px-0.5 py-2 text-center">Attempt</th>
                  <th className="w-[70px] px-0.5 py-2 text-center">Submitted On</th>
                  <th className="w-[48px] px-0.5 py-2 text-center">Auto Score</th>
                  <th className="w-[62px] px-0.5 py-2 text-center">Manual Status</th>
                  <th className="w-[40px] px-0.5 py-2 text-center">Final Score</th>
                  <th className="w-[66px] px-0.5 py-2 text-center">Result</th>
                  <th className="w-[58px] px-0.5 py-2 text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice((page - 1) * per, page * per).map((a, i) => {
                  const s = score(a);
                  return (
                    <tr key={a.id} className={cn("border-b border-[#eef2f8] last:border-b-0", current?.id === a.id ? "bg-[#e8f0ff]" : "hover:bg-[#fafcff]")}>
                      <td className="px-1.5 py-1.5">
                        <input type="checkbox" aria-label={`Select ${a.learnerName}`} checked={sel.includes(a.id)} onChange={(e) => setSel(e.target.checked ? [...sel, a.id] : sel.filter((x) => x !== a.id))} className="h-4 w-4 accent-[#1a5cff]" />
                      </td>
                      <td className="px-0.5 py-1.5 text-center">{(page - 1) * per + i + 1}</td>
                      <td className="px-1.5 py-1.5">
                        <span className="flex min-w-0 items-center gap-1.5">
                          <Initials name={a.learnerName} className="!h-7 !w-7 !text-[10px] font-bold" />
                          <span className="truncate">{a.learnerName}</span>
                        </span>
                      </td>
                      <td className="truncate px-1.5 py-1.5 text-[#1a3fb8]" title={a.email}>
                        {a.email}
                      </td>
                      <td className="px-0.5 py-1.5 text-center">{a.attempt}</td>
                      <td className="whitespace-nowrap px-0.5 py-1.5 text-center text-[10.5px] leading-tight">
                        {fmtDate(a.submittedAt)}
                        <span className="block text-[10px] text-[#4b5a7a]">{fmtDateTime(a.submittedAt).split(", ").pop()}</span>
                      </td>
                      <td className="px-0.5 py-1.5 text-center">
                        {a.autoScore}/{exam.totalMarks}
                      </td>
                      <td className="px-0.5 py-1.5 text-center">{a.manual === "None" ? "—" : pill(a.manual, a.manual === "Pending" ? T_PENDING : T_GREEN)}</td>
                      <td className="px-0.5 py-1.5 text-center">{a.manual === "Pending" ? "—" : s}</td>
                      <td className="px-0.5 py-1.5 text-center">{a.manual === "Pending" ? pill("In Review", T_BLUE) : passed(a) ? pill("Passed", T_GREEN) : pill("Failed", T_RED)}</td>
                      <td className="px-0.5 py-1.5 text-center">
                        <button type="button" onClick={() => setSelected(a.id)} className={cn("h-7 w-[50px] rounded text-[11px] font-semibold", a.manual === "Pending" ? "bg-[#1a5cff] text-white hover:bg-[#1450e6]" : "border border-[#bcd0f7] bg-white text-[#1a3fb8] hover:bg-[#f3f7ff]")}>
                          {a.manual === "Pending" ? "Review" : "View"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {rows.length === 0 && <p className={cn("py-8 text-center text-sm", MUTED)}>No attempts match your filters.</p>}
          </div>
          <div className="mt-3 flex items-center justify-between text-[13px] text-[#26407f]">
            <span>
              Showing {rows.length ? (page - 1) * per + 1 : 0}–{Math.min(page * per, rows.length)} of {rows.length}
            </span>
            <Pagination page={page} pages={Math.max(1, Math.ceil(rows.length / per))} onPage={setPage} />
          </div>
        </section>

        {current ? <GradingPanel key={`${current.id}-${current.manual}`} exam={exam} attempt={current} pendingCount={pending.length} score={score(current)} passed={passed(current)} /> : <section className={cn(SCARD, "p-6 text-sm", MUTED)}>No attempts yet.</section>}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card
          className="!p-4"
          title={H24("Score Distribution")}
          icon={
            <svg viewBox="0 0 20 20" className="fill-[#1a5cff]" aria-hidden="true">
              <rect x="2" y="10" width="4.2" height="8" rx="1" />
              <rect x="7.9" y="6" width="4.2" height="12" rx="1" />
              <rect x="13.8" y="2" width="4.2" height="16" rx="1" />
            </svg>
          }
        >
          <svg viewBox="0 0 400 210" className="w-full" role="img" aria-label="Score distribution">
            <text x="10" y="92" transform="rotate(-90 10 92)" textAnchor="middle" fontSize="10" fill="#26407f">
              Number of Learners
            </text>
            <line x1="44" x2="44" y1="20" y2="165" stroke="#9fb0cf" />
            {[0, 1, 2, 3, 4].map((i) => {
              const v = Math.round((topN / 4) * i);
              const y = 165 - (i / 4) * 140;
              return (
                <g key={i}>
                  <line x1="44" x2="395" y1={y} y2={y} stroke={i === 0 ? "#9fb0cf" : "#eef2f8"} />
                  <text x="36" y={y + 4} textAnchor="end" fontSize="10" fill="#0d1b52">
                    {v}
                  </text>
                </g>
              );
            })}
            {buckets.map((b, i) => {
              const h = (b.n / topN) * 140;
              const x = 56 + i * 68;
              return (
                <g key={b.label}>
                  <rect x={x} y={165 - h} width="58" height={h} fill={b.color} rx="2" />
                  <text x={x + 29} y={159 - h} textAnchor="middle" fontSize="12" fontWeight="700" fill="#0b1f8f">
                    {b.n}
                  </text>
                  <text x={x + 29} y="180" textAnchor="middle" fontSize="10.5" fill="#0d1b52">
                    {b.label}
                  </text>
                </g>
              );
            })}
            <text x="220" y="202" textAnchor="middle" fontSize="11" fill="#26407f">
              Score Range
            </text>
          </svg>
        </Card>
        <Card className="!p-4" title={H24("Result Breakdown")} icon={<FileText className="fill-[#1a5cff] text-white" strokeWidth={1.8} />}>
          <div className="flex items-center gap-5">
            <Donut size={136} stroke={19} segments={[{ value: nPassed, color: "#16a34a" }, { value: nFailed, color: "#ef4444" }, { value: pending.length, color: "#facc15" }]}>
              <span className="text-[28px] font-extrabold leading-none text-[#0b1f8f]">{attempts.length}</span>
              <span className="text-[13px] text-[#26407f]">Attempts</span>
            </Donut>
            <ul className="flex-1 space-y-3 text-[13px]">
              {[
                ["Passed", nPassed, "#16a34a"],
                ["Failed", nFailed, "#ef4444"],
                ["Pending Grading", pending.length, "#facc15"],
              ].map(([l, n, c]) => (
                <li key={String(l)} className="flex items-center gap-2.5 text-[#26407f]">
                  <span className="h-3.5 w-3.5 flex-none rounded-full" style={{ background: String(c) }} />
                  <span className="flex-1">{l}</span>
                  <span className="whitespace-nowrap font-semibold text-[#0b1f8f]">
                    {n} ({pct(Number(n))})
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Card>
        <Card className="!p-4" title={H24("Recent Activity")} icon={<Clock3 strokeWidth={2.6} />} action={<button type="button" onClick={() => setShowAll((v) => !v)} className="text-[13px] font-medium text-[#1a3fb8] hover:underline">{showAll ? "Show Less" : "View All"}</button>}>
          <ul className="space-y-2.5">
            {[...activity].sort((a, b) => b.at.localeCompare(a.at)).slice(0, showAll ? 30 : 5).map((a) => {
              const t = a.text.toLowerCase();
              const icon = /grade/.test(t) ? (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#16a34a] text-white">
                  <Check className="h-3.5 w-3.5" strokeWidth={3.2} />
                </span>
              ) : /queue/.test(t) ? (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#7c3aed] text-white">
                  <Users className="h-3.5 w-3.5 fill-white" />
                </span>
              ) : /submitted/.test(t) ? (
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#fde6ea] text-[#e11d48]">
                  <FileText className="h-4 w-4 fill-[#e11d48] text-white" strokeWidth={1.8} />
                </span>
              ) : (
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#e6eeff] text-[#1a3fb8]">
                  <FileText className="h-4 w-4 fill-[#1a3fb8] text-white" strokeWidth={1.8} />
                </span>
              );
              return (
                <li key={a.id} className="flex items-center gap-2.5 text-[12px]">
                  <span className="flex-none">{icon}</span>
                  <span className="min-w-0 flex-1 leading-snug text-[#0b1f8f]">{a.text}</span>
                  <span className="flex-none whitespace-nowrap text-[11px] text-[#4b5a7a]">{fmtDateTime(a.at)}</span>
                </li>
              );
            })}
            {activity.length === 0 && <li className={cn("text-sm", MUTED)}>No activity yet.</li>}
          </ul>
        </Card>
      </div>
    </Studio>
  );
}

function RSelect({ value, onChange, options, label }: { value: string; onChange: (v: string) => void; options: (string | { value: string; label: string })[]; label: string }) {
  return (
    <label className="relative block">
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} className="h-10 w-full appearance-none truncate rounded-md border border-[#cfd8e8] bg-white pl-3 pr-8 text-[12.5px] text-[#0b1f8f] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20">
        {options.map((o) => {
          const v = typeof o === "string" ? o : o.value;
          return (
            <option key={v} value={v}>
              {typeof o === "string" ? o : o.label}
            </option>
          );
        })}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0b1f8f]" strokeWidth={2.6} />
    </label>
  );
}

function GradingPanel({ exam, attempt: a, pendingCount, score, passed }: { exam: StudioExam; attempt: ExamAttempt; pendingCount: number; score: number | null; passed: boolean }) {
  const { run, busy, toast } = useStudio();
  const [tab, setTab] = useState<"questions" | "details" | "profile">("questions");
  const [scores, setScores] = useState<string[]>(a.manualItems.map((m) => (m.score === null ? "" : String(m.score))));
  const [feedback, setFeedback] = useState(a.feedback);
  async function save(final: boolean) {
    for (let i = 0; i < a.manualItems.length; i++) {
      const v = scores[i];
      if (v !== "" && (Number(v) < 0 || Number(v) > a.manualItems[i].max)) return toast(`Question ${i + 1}: score must be between 0 and ${a.manualItems[i].max}.`, "error");
    }
    if (final && scores.some((s) => s === "")) return toast("Score every question before finalizing.", "error");
    await run("attempt.grade", { attemptId: a.id, scores: scores.map((s) => (s === "" ? null : Number(s))), feedback, final }, { success: final ? `Grade finalized for ${a.learnerName}.` : "Draft saved." });
  }
  const initialsOf = a.learnerName
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <section className={cn(SCARD, "p-4")}>
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2.5 text-[17px] font-bold text-[#0b2fc0]">
          <FileText className="h-6 w-6 fill-[#1a5cff] text-white" strokeWidth={1.8} /> Manual Grading Queue
        </h2>
        <span className="inline-flex h-7 items-center gap-1.5 rounded-md bg-[#fff1d6] px-2.5 text-[12px] font-medium text-[#b45309]">
          <Clock3 className="h-4 w-4 fill-[#f59e0b] text-white" strokeWidth={2.4} /> {pendingCount} pending
        </span>
      </div>
      <div className="mt-3 flex items-center gap-3 rounded-lg border border-[#e3e9f5] p-3">
        <span className="flex h-14 w-14 flex-none items-center justify-center rounded-full bg-[#8b5cf6] text-[17px] font-bold text-white">{initialsOf}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[16px] font-bold text-[#0b1f8f]">{a.learnerName}</span>
          <span className="block truncate text-[12.5px] text-[#3450a8]">{a.email}</span>
        </span>
        <span className="flex-none border-l border-[#e3e9f5] pl-3 text-[11.5px] text-[#3450a8]">
          <span className="block text-[12.5px] font-semibold text-[#0b1f8f]">
            Attempt {a.attempt} of {exam.attempts}
          </span>
          <span className="mt-1 block">Submitted</span>
          <span className="block whitespace-nowrap font-medium text-[#0b1f8f]">{fmtDateTime(a.submittedAt)}</span>
        </span>
      </div>
      <div role="tablist" className="mt-3 grid grid-cols-[1.35fr_1fr_1fr] border-b border-[#e3e9f5] bg-[#f3f7fe]">
        {(
          [
            ["questions", `Questions to Grade (${a.manualItems.length})`],
            ["details", "Attempt Details"],
            ["profile", "Learner Profile"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn("-mb-px whitespace-nowrap border-b-2 px-1 py-2.5 text-[11.5px] font-medium", tab === id ? "border-[#1a5cff] bg-white font-semibold text-[#0b1f8f]" : "border-transparent text-[#0b1f8f] hover:bg-white/60")}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "questions" && (
        <>
          {a.manualItems.length ? (
            <ol className="mt-3 divide-y divide-[#eef2f8] rounded-lg border border-[#e3e9f5]">
              {a.manualItems.map((m, i) => (
                <li key={m.questionId} className="flex items-center gap-3 p-3">
                  <span className="flex h-8 w-8 flex-none items-center justify-center rounded-md bg-[#eef3fd] text-[14px] font-bold text-[#0b1f8f]">{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12.5px] font-medium leading-snug text-[#0b1f8f]">{m.prompt}</span>
                    <span className="mt-0.5 block text-[11.5px] text-[#3450a8]">
                      {m.type} <span className="mx-1 text-[#b8c4da]">|</span> {m.max} marks
                    </span>
                  </span>
                  <input type="number" min={0} max={m.max} value={scores[i]} onChange={(e) => setScores((s) => s.map((x, j) => (j === i ? e.target.value : x)))} aria-label={`Score for question ${i + 1}`} className="h-10 w-14 flex-none rounded-md border border-[#cfd8e8] bg-white px-1 text-center text-[13px] text-[#0b1f8f] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20" />
                  <span className="w-11 flex-none whitespace-nowrap text-[12px] text-[#0b1f8f]">
                    {scores[i] || 0} / {m.max}
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className={cn("mt-4 rounded-lg bg-[#f5f8fd] p-4 text-sm", MUTED)}>This attempt was graded automatically — no manual questions.</p>
          )}
          <textarea value={feedback} onChange={(e) => setFeedback(e.target.value)} rows={3} maxLength={1000} placeholder="Add overall feedback for this attempt (optional)..." aria-label="Overall feedback" className="mt-3 block min-h-[84px] w-full rounded-lg border border-[#cfd8e8] px-3 py-2.5 text-[12.5px] text-[#0b1433] placeholder:text-[#6b7a99] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20" />
          {a.manualItems.length > 0 && (
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <button type="button" disabled={busy !== null} onClick={() => save(false)} className={cn(BTN_WHITE, "h-11 font-semibold text-[#0b1f8f]")}>
                <Save className="h-[18px] w-[18px] fill-[#1a3fb8] text-white" strokeWidth={2} /> Save Draft
              </button>
              <button type="button" disabled={busy !== null} onClick={() => save(true)} className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#12a26b] font-semibold text-white shadow-sm hover:bg-[#0e8a5a] disabled:opacity-60">
                <Check className="h-5 w-5" strokeWidth={3} /> {a.manual === "Graded" ? "Update Grade" : "Finalize Grade"}
              </button>
            </div>
          )}
        </>
      )}
      {tab === "details" && (
        <dl className="mt-3 space-y-2 text-sm">
          {[
            ["Auto-graded score", `${a.autoScore}/${exam.totalMarks}`],
            ["Manual review", a.manual],
            ["Final score", a.manual === "Pending" ? "Pending review" : `${score}/${exam.totalMarks}`],
            ["Result", a.manual === "Pending" ? "In Review" : passed ? "Passed" : "Failed"],
            ["Pass mark", `${exam.passing}%`],
            ["Submitted", fmtDateTime(a.submittedAt)],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between border-b border-[#eef2f8] pb-1.5">
              <dt className={MUTED}>{k}</dt>
              <dd className={cn("font-medium", NAVY)}>{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {tab === "profile" && (
        <div className="mt-3 space-y-2 text-sm text-[#0d1b52]">
          <p>
            <span className={MUTED}>Name:</span> {a.learnerName}
          </p>
          <p>
            <span className={MUTED}>Email:</span> {a.email}
          </p>
          <p>
            <span className={MUTED}>Attempts used:</span> {a.attempt} of {exam.attempts}
          </p>
          <Link href={`/studio/messages?to=${encodeURIComponent(a.email)}`} className={cn(BTN_LIGHT, "mt-2 h-9 text-sm")}>
            Message Learner
          </Link>
        </div>
      )}
    </section>
  );
}
