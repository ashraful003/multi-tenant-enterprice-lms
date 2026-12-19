"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Search,
  MessageSquareMore,
  ArrowLeft,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Download,
  ExternalLink,
  Eye,
  FileArchive,
  FileText,
  Filter,
  History,
  Info,
  Link2,
  Star,
  Trophy,
  Users,
  Zap,
  ClipboardList,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { bytes, fmtDate, fmtDateTime } from "@/lib/studio/format";
import type { StudioAssignment, StudioCourse, StudioSubmission } from "@/lib/studio/types";
import { PortfolioPreview } from "../art";
import { CourseThumb } from "../codeThumb";
import { RichText } from "../editor";
import {
  ActionMenu,
  BTN,
  BTN_LIGHT,
  BTN_WHITE,
  Badge,
  Card,
  Donut,
  INPUT,
  Initials,
  MUTED,
  NAVY,
  Pagination,
  SCARD,
  SearchBox,
  Select,
  Studio,
  StudioHero,
  UnderlineTabs,
  inputCls,
  useStudio,
} from "../kit";

type Common = { assignment: StudioAssignment; course: StudioCourse; submissions: StudioSubmission[] };

const QUICK = ["Great work!", "Needs Improvement", "Well Structured"];
const QUICK_MORE = ["Well done!", "Good effort", "Needs improvement", "Check requirements", "Be more specific", "Excellent work!"];

const isPending = (s: StudioSubmission) => s.status === "Pending" || s.status === "Late";
const statusLabel = (s: StudioSubmission) => (s.status === "Late" ? "Late" : s.status);
const base = (a: StudioAssignment) => `/studio/assignments/${a.id}`;

function counts(subs: StudioSubmission[]) {
  return { total: subs.length, graded: subs.filter((s) => s.status === "Graded").length, pending: subs.filter(isPending).length, late: subs.filter((s) => s.wasLate).length, revision: subs.filter((s) => s.status === "Revision").length };
}

function fileHref(s: StudioSubmission, a: StudioAssignment) {
  // Submitted by a real learner account: serve the file they actually uploaded.
  if (s.id.startsWith("lks-")) return `/api/trainer/files/learner-submission-${encodeURIComponent(s.id)}`;
  return `/api/trainer/files/generated?name=${encodeURIComponent(s.fileName)}&title=${encodeURIComponent(`${s.learnerName} — ${a.title}`)}`;
}

/* ------------------------------------------------------------------ shared pieces */

function AssignmentBanner({ assignment, course, submissions, actions, stats, tinted }: Common & { actions?: React.ReactNode; stats?: boolean; tinted?: boolean }) {
  const c = counts(submissions);
  return (
    <section className={cn(SCARD, "flex flex-col gap-4 p-3.5 lg:flex-row lg:items-center")}>
      <CourseThumb course={course} caption={stats ? undefined : course.title} sub={stats ? undefined : course.category === "Technology" ? "Web Development" : course.category} className="aspect-[16/8] w-full flex-none rounded-lg lg:w-[220px]" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <Link href={`/studio/assignments?edit=${assignment.id}`} className="text-[19px] font-extrabold text-[#0b1f8f] hover:underline">
            {stats ? assignment.title : `Assignment: ${assignment.title}`}
          </Link>
          {actions && !stats && <div className="flex gap-2">{actions}</div>}
        </div>
        {stats ? (
          <>
            <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-md bg-[#eef3fd] px-2.5 py-1 text-xs font-medium text-[#1a3fb8]">
              <ClipboardList className="h-3.5 w-3.5" /> Assignment
            </span>
            <p className="mt-2 text-[13px] text-[#26407f]">
              <span className="mr-6 inline-block">Course: {course.title}</span>
              <span className="inline-block whitespace-nowrap">Due: <span className="font-semibold text-[#0b1f8f]">{fmtDate(assignment.dueDate)}, {assignment.dueTime}</span></span>
            </p>
          </>
        ) : (
          <>
            <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-[#0d1b52]">
              <span className="flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4 text-[#1a5cff]" /> Due: {fmtDate(assignment.dueDate)}
              </span>
              <span className="flex items-center gap-1.5">
                <Clock3 className="h-4 w-4 text-[#1a5cff]" /> Total Submissions: {c.total}
              </span>
              <span className="flex items-center gap-1.5">
                <Trophy className="h-4 w-4 text-[#1a5cff]" /> Total Marks: {assignment.totalMarks}
              </span>
              <Badge tone={assignment.status === "Published" ? "bg-[#dcf5e6] text-[#15803d]" : undefined}>{assignment.status === "Published" ? "Active" : "Draft"}</Badge>
            </div>
            <p className={cn("mt-2 line-clamp-2 text-[13px]", MUTED)}>{assignment.description.replace(/[*_#>]/g, "")}</p>
          </>
        )}
      </div>
      {stats && tinted && (
        <div className="flex flex-wrap gap-2">
          {[
            { icon: <Users className="h-7 w-7 fill-current" />, v: c.total, l: "Total Submissions", box: "bg-[#eef4ff]", tone: "bg-[#dbe7ff] text-[#1a5cff]" },
            { icon: <CheckCircle2 className="h-7 w-7 fill-[#16a34a] text-white" />, v: c.graded, l: "Graded", box: "bg-[#ecf8f0]", tone: "bg-[#d3f0de]", num: "text-[#15803d]" },
            { icon: <Clock3 className="h-7 w-7 fill-[#f59e0b] text-white" />, v: c.pending, l: "Pending", box: "bg-[#fff7e8]", tone: "bg-[#ffe7b8]" },
          ].map((x) => (
            <div key={x.l} className={cn("flex min-w-[150px] items-center gap-3 rounded-xl px-4 py-3", x.box)}>
              <span className={cn("flex h-12 w-12 flex-none items-center justify-center rounded-lg", x.tone)}>{x.icon}</span>
              <span>
                <span className={cn("block text-[22px] font-extrabold leading-tight", x.num ?? "text-[#0b1f8f]")}>{x.v}</span>
                <span className="block text-[13px] text-[#26407f]">{x.l}</span>
              </span>
            </div>
          ))}
        </div>
      )}
      {stats && !tinted && (
        <div className="flex flex-wrap gap-2 rounded-xl bg-[#f5f8fd] p-2">
          {[
            { icon: <Users className="h-6 w-6" />, v: c.total, l: "Total Submissions", tone: "bg-[#e3ecfd] text-[#1a5cff]" },
            { icon: <CheckCircle2 className="h-6 w-6" />, v: c.graded, l: "Graded", tone: "bg-[#dcf5e6] text-[#16a34a]" },
            { icon: <Clock3 className="h-6 w-6" />, v: c.pending, l: "Pending", tone: "bg-[#fff1d6] text-[#f59e0b]" },
          ].map((s) => (
            <div key={s.l} className="flex items-center gap-2 px-2">
              <span className={cn("flex h-11 w-11 items-center justify-center rounded-lg", s.tone)}>{s.icon}</span>
              <span>
                <span className="block text-xl font-extrabold text-[#0b1f8f]">{s.v}</span>
                <span className={cn("block text-xs", MUTED)}>{s.l}</span>
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function PlainTitle({ title, subtitle, back, screen }: { title: string; subtitle: string; back: { label: string; href: string }; screen?: string }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p className="flex items-center gap-2 text-[14px] font-medium text-[#0d1b52]">
          Trainer / Instructor Studio
          {screen && (
            <>
              <span aria-hidden="true">—</span>
              <span className="font-bold text-[#0b1f8f]">{screen}</span>
            </>
          )}
        </p>
        <h1 className="mt-0.5 text-[30px] font-extrabold leading-tight tracking-[-0.02em] text-[#1b27d6] sm:text-[34px]">{title}</h1>
        <p className="text-[15px] text-[#2433c4]">{subtitle}</p>
      </div>
      <Link href={back.href} className={cn(BTN_LIGHT, "h-10 text-sm")}>
        <ArrowLeft className="h-4 w-4" /> {back.label}
      </Link>
    </div>
  );
}

function FileCard({ s, a, compact }: { s: StudioSubmission; a: StudioAssignment; compact?: boolean }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-[#e3e9f5] p-2.5">
      <span className="flex h-10 w-10 flex-none items-center justify-center rounded-md bg-[#eef3fd] text-[#1a5cff]">
        <FileArchive className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("block truncate text-[13px] font-semibold", NAVY)}>{s.fileName}</span>
        <span className={cn("block text-xs", MUTED)}>{bytes(s.sizeBytes)} • ZIP</span>
      </span>
      {compact ? (
        <a href={fileHref(s, a)} download aria-label={`Download ${s.fileName}`} className="flex h-9 w-9 items-center justify-center rounded-md bg-[#eef3fd] text-[#1a5cff] hover:bg-[#e2eafc]">
          <Download className="h-4 w-4" />
        </a>
      ) : (
        <a href={fileHref(s, a)} download className={cn(BTN_WHITE, "h-9 border-[#1a5cff] text-sm")}>
          <Download className="h-4 w-4" /> Download
        </a>
      )}
    </div>
  );
}

function LearnerHead({ s }: { s: StudioSubmission }) {
  return (
    <div className="flex items-start gap-3">
      <Initials name={s.learnerName} className="h-12 w-12 text-base" />
      <div className="min-w-0 flex-1">
        <p className="flex items-start justify-between gap-2">
          <span className={cn("font-bold", NAVY)}>{s.learnerName}</span>
          <Badge>{statusLabel(s)}</Badge>
        </p>
        <p className={cn("text-[13px]", MUTED)}>{s.email}</p>
        <p className="text-xs text-[#26407f]">Submitted on {fmtDateTime(s.submittedAt).replace(", ", ", ").replace(/, (\d+:\d+ [AP]M)$/, " at $1")}</p>
      </div>
    </div>
  );
}

function CommentsPanel({ s }: { s: StudioSubmission }) {
  const { run, busy } = useStudio();
  const [text, setText] = useState("");
  return (
    <div>
      <ul className="space-y-2.5">
        {s.comments.map((c) => (
          <li key={c.id} className="flex gap-2">
            <Initials name={c.author} className="h-7 w-7 text-[10px]" />
            <span className="min-w-0 flex-1 rounded-lg bg-[#f5f8fd] px-3 py-2">
              <span className="flex justify-between gap-2 text-xs">
                <span className={cn("font-semibold", NAVY)}>{c.author}</span>
                <span className={MUTED}>{fmtDateTime(c.at)}</span>
              </span>
              <span className="block text-[13px] text-[#26407f]">{c.body}</span>
            </span>
          </li>
        ))}
        {s.comments.length === 0 && <li className={cn("text-sm", MUTED)}>No comments yet.</li>}
      </ul>
      <form
        className="mt-3 flex gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await run("submission.comment", { submissionId: s.id, body: text }, { success: "Comment added." })) setText("");
        }}
      >
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} required placeholder="Write a comment to the learner…" aria-label="Comment" className={INPUT} />
        <button type="submit" disabled={busy !== null} className={cn(BTN, "h-10 text-sm")}>
          Send
        </button>
      </form>
    </div>
  );
}

function HistoryPanel({ s }: { s: StudioSubmission }) {
  return (
    <ol className="space-y-2">
      {[...s.history].reverse().map((h, i) => (
        <li key={`${h.at}-${i}`} className="flex gap-2 text-[13px]">
          <History className="mt-0.5 h-4 w-4 flex-none text-[#1a5cff]" />
          <span>
            <span className={cn("block", NAVY)}>{h.text}</span>
            <span className={cn("block text-xs", MUTED)}>{fmtDateTime(h.at)}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Marks + feedback + Save as Draft / Request Revision / Submit Grade. */
function GradeForm({ a, s, rubricTotal, quick = QUICK, revision = true, onRubricMode, simple }: { a: StudioAssignment; s: StudioSubmission; rubricTotal?: number; quick?: string[]; revision?: boolean; onRubricMode?: () => void; simple?: boolean }) {
  const review = !!onRubricMode;
  const { run, busy, toast, router } = useStudio();
  const [marks, setMarks] = useState<string>(s.marks === null ? "" : String(s.marks));
  const [feedback, setFeedback] = useState(s.feedback);
  useEffect(() => {
    if (rubricTotal !== undefined) setMarks(String(rubricTotal));
  }, [rubricTotal]);

  async function go(mode: "draft" | "final" | "revision", rubricScores?: Record<string, unknown>) {
    const n = marks === "" ? null : Number(marks);
    if (mode === "final" && (n === null || Number.isNaN(n))) return toast("Enter the marks before submitting.", "error");
    if (n !== null && (n < 0 || n > a.totalMarks)) return toast(`Marks must be between 0 and ${a.totalMarks}.`, "error");
    if (mode !== "draft" && !feedback.trim()) return toast("Write some feedback for the learner.", "error");
    const res = await run("submission.grade", { submissionId: s.id, mode, marks: n, feedback, rubricScores }, { success: mode === "final" ? "Grade submitted." : mode === "revision" ? "Revision requested — the learner has been notified." : "Draft saved.", refresh: mode !== "final" });
    if (res && mode === "final") router.push(`${base(a)}/graded?s=${s.id}`);
  }

  return (
    <div>
      {!review && <p className={cn("font-bold", simple ? "text-[15px] text-[#0b1f8f]" : cn("text-sm", NAVY))}>Grade Submission</p>}
      <label className={cn("block", review ? "mt-0" : "mt-2")}>
        <span className={cn("mb-1 block font-semibold", simple ? "text-[14px] text-[#0b1f8f]" : review ? "mb-1.5 text-[15px] text-[#0b1433]" : cn("text-[13px] font-medium", NAVY))}>
          {review ? "Score" : "Marks"} {!review && <span className="text-rose-500">*</span>}
        </span>
        <span className="flex items-center gap-3">
          <input
            type="number"
            min={0}
            max={a.totalMarks}
            value={marks}
            onChange={(e) => setMarks(e.target.value)}
            readOnly={rubricTotal !== undefined}
            aria-label={review ? "Score" : "Marks"}
            placeholder={review ? "0" : undefined}
            className={review ? "h-10 w-44 rounded-lg border border-[#d6e0f1] bg-white px-3 text-sm text-[#0d1b52] placeholder:text-[#0d1b52] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20" : simple ? "h-10 w-44 rounded-lg border border-[#c9d6ef] bg-white px-3 text-sm text-[#0d1b52] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20" : inputCls("w-40")}
          />
          <span className={cn("text-sm", simple ? "font-medium text-[#0b1f8f]" : "text-[#0d1b52]")}>/ {a.totalMarks}</span>
        </span>
        {!simple && <span className={cn("mt-1 block text-xs", MUTED)}>Enter a score between 0 and {a.totalMarks}</span>}
      </label>
      <div className="mt-3">
        <span className={cn("mb-1 block font-semibold", simple ? "text-[14px] text-[#0b1f8f]" : review ? "mb-1.5 text-[15px] text-[#0b1433]" : cn("text-[13px] font-medium", NAVY))}>
          Feedback {!review && <span className="text-rose-500">*</span>}
        </span>
        {simple ? (
          <textarea
            value={feedback}
            onChange={(e) => setFeedback(e.target.value.slice(0, 1000))}
            maxLength={1000}
            rows={5}
            aria-label="Feedback"
            placeholder="Write your feedback here..."
            className="block w-full resize-y rounded-lg border border-[#c9d6ef] bg-white px-3 py-2.5 text-sm text-[#0d1b52] placeholder:text-[#7d8bb0] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20"
          />
        ) : (
          <RichText compact={review} value={feedback} onChange={setFeedback} max={1000} rows={4} label="Feedback" placeholder="Write your feedback here..." />
        )}
        {!review && <span className="mt-1 block text-right text-xs text-[#4b5a7a]">{feedback.length}/1000</span>}
      </div>
      {quick.length > 0 && (
        <div className="mt-2">
          <p className={cn("mb-1.5 font-semibold", review ? "text-[15px] text-[#0b1433]" : cn("text-[13px]", NAVY))}>Quick Feedback</p>
          <div className="flex flex-wrap gap-2">
            {quick.map((q) => (
              <button key={q} type="button" onClick={() => setFeedback((f) => (f.trim() ? `${f.trim()} ${q}` : q).slice(0, 1000))} className="rounded-md bg-[#eef3fd] px-3 py-1.5 text-xs font-medium text-[#1a3fb8] hover:bg-[#e2eafc]">
                {q}
              </button>
            ))}
          </div>
        </div>
      )}
      {onRubricMode && a.rubric.length > 0 && (
        <label className="mt-3 block">
          <span className={cn("mb-1.5 block font-semibold", review ? "text-[15px] text-[#0b1433]" : cn("text-[13px]", NAVY))}>Rubric (Optional)</span>
          <select value="" onChange={(e) => e.target.value && onRubricMode()} className={INPUT} aria-label="Select rubric to apply">
            <option value="">Select rubric to apply</option>
            <option value="assignment">{a.title} rubric ({a.rubric.length} criteria)</option>
          </select>
        </label>
      )}
      <div className={cn("flex flex-wrap", simple ? "mt-5 gap-3" : "mt-4 gap-2")}>
        <button type="button" disabled={busy !== null} onClick={() => go("draft")} className={cn(review ? BTN_LIGHT : BTN_WHITE, "h-11 flex-1 px-2 text-sm", !review && "border-[#1a5cff]", simple && "h-12 rounded-lg border-[#3b6cf5] font-semibold text-[#0b1f8f]", review && "h-12 rounded-lg border-transparent font-semibold text-[#0b1f8f]")}>
          Save as Draft
        </button>
        {revision && (
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => go("revision")}
            className={cn("inline-flex h-11 flex-1 items-center justify-center whitespace-nowrap rounded-md border border-[#f5c98a] bg-[#fff7ec] px-2 text-sm font-medium text-[#c2410c] hover:bg-[#ffefd9]", simple && "h-12 rounded-lg font-semibold")}
          >
            Request Revision
          </button>
        )}
        <button type="button" disabled={busy !== null} onClick={() => go("final")} className={cn(BTN, "h-11 flex-1 px-2 text-sm", (simple || review) && "h-12 rounded-lg font-semibold")}>
          Submit Grade
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 13 · submissions */

type SubTab = "all" | "graded" | "pending" | "late";

export function Submissions({ assignment: a, course, submissions }: Common) {
  const params = useSearchParams();
  const pathname = usePathname();
  const { router } = useStudio();
  const initialTab = (params.get("status") === "Pending" ? "pending" : (params.get("tab") as SubTab)) || "all";
  const [tab, setTab] = useState<SubTab>(initialTab);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("All Status");
  const [sort, setSort] = useState("date");
  const [page, setPage] = useState(1);
  const [panel, setPanel] = useState<"submission" | "feedback" | "history">("submission");
  const c = counts(submissions);
  const selectedId = params.get("s");

  const rows = useMemo(() => {
    const list = submissions
      .filter((s) => (tab === "graded" ? s.status === "Graded" : tab === "pending" ? isPending(s) : tab === "late" ? s.wasLate : true))
      .filter((s) => status === "All Status" || statusLabel(s) === status)
      .filter((s) => !q.trim() || `${s.learnerName} ${s.email}`.toLowerCase().includes(q.trim().toLowerCase()));
    return [...list].sort((x, y) => (sort === "date" ? y.submittedAt.localeCompare(x.submittedAt) : sort === "name" ? x.learnerName.localeCompare(y.learnerName) : (y.marks ?? -1) - (x.marks ?? -1)));
  }, [submissions, tab, status, q, sort]);
  useEffect(() => setPage(1), [tab, status, q, sort]);
  const per = 8;
  const pages = Math.max(1, Math.ceil(rows.length / per));
  const selected = submissions.find((s) => s.id === selectedId) ?? rows.find(isPending) ?? rows[0];

  const select = (id: string) => {
    const sp = new URLSearchParams(params.toString());
    sp.set("s", id);
    router.replace(`${pathname}?${sp}`, { scroll: false });
    setPanel("submission");
  };

  return (
    <Studio>
      <StudioHero title="Learner Submissions" screen="Screen 13" subtitle="Review, grade, and provide feedback on learner submissions." tagline={["Teach", "Inspire", "Empower", "a Brighter Tomorrow"]} />
      <AssignmentBanner
        assignment={a}
        course={course}
        submissions={submissions}
        actions={
          <>
            <Link href={`/studio/assignments?edit=${a.id}`} className={cn(BTN_WHITE, "h-10 border-[#1a5cff] text-sm")}>
              <Eye className="h-4 w-4" /> View Assignment
            </Link>
            <ActionMenu
              trigger={<span className="flex h-10 w-10 items-center justify-center rounded-md border border-[#d5e1f7] font-bold text-[#1a3fb8]">•••</span>}
              items={[
                { label: "Review Mode", href: `${base(a)}/review` },
                { label: "Rubric Grading", href: `${base(a)}/rubric` },
                { label: "Assessment Results", href: `${base(a)}/results` },
                { label: "Export Submissions (CSV)", href: `/api/trainer/files/export-submissions-${a.id}`, download: true },
              ]}
            />
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <section className={cn(SCARD, "p-4")}>
          <UnderlineTabs<SubTab>
            value={tab}
            onChange={setTab}
            tabs={[
              { id: "all", label: `All Submissions (${c.total})` },
              { id: "graded", label: `Graded (${c.graded})` },
              { id: "pending", label: `Pending (${c.pending})` },
              { id: "late", label: `Late (${c.late})` },
            ]}
          />
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_150px_190px_auto]">
            <SearchBox value={q} onChange={setQ} placeholder="Search learners..." />
            <Select value={status} onChange={setStatus} options={["All Status", "Pending", "Graded", "Late", "Revision"]} label="Status" />
            <Select value={sort} onChange={setSort} options={[{ value: "date", label: "Sort by: Submitted Date" }, { value: "name", label: "Sort by: Learner Name" }, { value: "marks", label: "Sort by: Marks" }]} label="Sort" />
            <ActionMenu
              label="More filters"
              trigger={
                <span className="flex h-10 w-10 items-center justify-center rounded-md border border-[#cfd8e8] text-[#0d1b52]">
                  <Filter className="h-4 w-4" />
                </span>
              }
              items={[
                { label: "Late submissions only", onClick: () => setTab("late") },
                { label: "Needs grading", onClick: () => setTab("pending") },
                { label: "Revision requested", onClick: () => setStatus("Revision") },
                {
                  label: "Clear filters",
                  onClick: () => {
                    setTab("all");
                    setStatus("All Status");
                    setQ("");
                    setSort("date");
                  },
                },
              ]}
            />
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-[13px]">
              <thead>
                <tr className={cn("border-b border-[#e3e9f5] bg-[#f7f9fd] font-semibold", NAVY)}>
                  <th className="px-3 py-2.5">#</th>
                  <th className="px-2 py-2.5">Learner</th>
                  <th className="px-2 py-2.5">Submitted On</th>
                  <th className="px-2 py-2.5">Status</th>
                  <th className="px-2 py-2.5">Marks</th>
                  <th className="px-2 py-2.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice((page - 1) * per, page * per).map((s, i) => (
                  <tr key={s.id} className={cn("border-b border-[#eef2f8] text-[#0d1b52]", selected?.id === s.id && "bg-[#eef3ff]")}>
                    <td className="px-3 py-2">{(page - 1) * per + i + 1}</td>
                    <td className="px-2 py-2">
                      <span className="flex items-center gap-2.5">
                        <Initials name={s.learnerName} />
                        <span>
                          <span className="block font-semibold">{s.learnerName}</span>
                          <span className={cn("block text-xs", MUTED)}>{s.email}</span>
                        </span>
                      </span>
                    </td>
                    <td className="px-2 py-2">
                      {fmtDate(s.submittedAt)}
                      <span className={cn("block text-xs", MUTED)}>{fmtDateTime(s.submittedAt).split(", ").pop()}</span>
                    </td>
                    <td className="px-2 py-2">
                      <Badge className="min-w-[64px]">{statusLabel(s)}</Badge>
                    </td>
                    <td className="px-2 py-2">{s.status === "Graded" ? `${s.marks} / ${a.totalMarks}` : s.draft && s.marks !== null ? <span className={MUTED}>{s.marks} (draft)</span> : "—"}</td>
                    <td className="px-2 py-2 text-center">
                      <button type="button" onClick={() => select(s.id)} className={cn(BTN_WHITE, "h-8 border-[#bcd0f7] px-4 text-xs")}>
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 && <p className={cn("py-8 text-center text-sm", MUTED)}>No submissions match your filters.</p>}
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[13px] text-[#0d1b52]">
            <span>
              Showing {rows.length ? (page - 1) * per + 1 : 0}–{Math.min(page * per, rows.length)} of {rows.length} submissions
            </span>
            <Pagination page={page} pages={pages} onPage={setPage} />
          </div>
        </section>

        {selected ? (
          <section className={cn(SCARD, "p-4")} key={selected.id}>
            <LearnerHead s={selected} />
            <div className="mt-3">
              <UnderlineTabs
                value={panel}
                onChange={setPanel}
                tabs={[
                  { id: "submission", label: "Submission" },
                  { id: "feedback", label: `Feedback${selected.comments.length ? ` (${selected.comments.length})` : ""}` },
                  { id: "history", label: "History" },
                ]}
              />
            </div>
            <div className="mt-3">
              {panel === "submission" && (
                <>
                  <p className={cn("mb-2 text-sm font-bold", NAVY)}>Submitted Files</p>
                  <FileCard s={selected} a={a} />
                  {selected.liveLink && (
                    <>
                      <p className={cn("mb-2 mt-3 text-sm font-bold", NAVY)}>
                        Preview <span className="font-normal">(Live Link)</span>
                      </p>
                      <div className="flex items-center gap-3 rounded-lg border border-[#e3e9f5] p-2.5">
                        <Link2 className="h-5 w-5 text-[#1a5cff]" />
                        <span className="min-w-0 flex-1 truncate text-[13px] text-[#1a3fb8]">{selected.liveLink}</span>
                        <Link href={`${base(a)}/submissions/${selected.id}`} className={cn(BTN_WHITE, "h-9 border-[#1a5cff] text-sm")}>
                          Open <ExternalLink className="h-4 w-4" />
                        </Link>
                      </div>
                    </>
                  )}
                </>
              )}
              {panel === "feedback" && (
                <>
                  {selected.feedback && (
                    <div className="mb-3 rounded-lg bg-[#f0fdf4] p-3 text-[13px] text-[#166534]">
                      <span className="font-semibold">Your feedback:</span> {selected.feedback}
                    </div>
                  )}
                  <CommentsPanel s={selected} />
                </>
              )}
              {panel === "history" && <HistoryPanel s={selected} />}
            </div>
            <div className="mt-4 border-t border-[#eef2f8] pt-4">
              <GradeForm a={a} s={selected} quick={[]} simple />
              <Link href={`${base(a)}/submissions/${selected.id}`} className="mt-3 block text-center text-sm font-medium text-[#1a5cff] hover:underline">
                Open full submission view →
              </Link>
            </div>
          </section>
        ) : (
          <section className={cn(SCARD, "flex items-center justify-center p-8 text-sm", MUTED)}>No submissions yet.</section>
        )}
      </div>
    </Studio>
  );
}

/* ------------------------------------------------------------------ 14 · submission detail */

export function SubmissionDetail({ assignment: a, course, submissions, submission: s }: Common & { submission: StudioSubmission }) {
  const [tab, setTab] = useState<"preview" | "files" | "comments">("preview");
  const [scores, setScores] = useState<Record<string, string>>(() => Object.fromEntries(a.rubric.map((r) => [r.id, s.rubricScores[r.id]?.score?.toString() ?? ""])));
  const total = a.rubric.reduce((sum, r) => sum + (Number(scores[r.id]) || 0), 0);
  const { run, busy, toast, router } = useStudio();
  const [feedback, setFeedback] = useState(s.feedback);
  const files = [
    { name: "index.html", size: 6_400 },
    { name: "style.css", size: 3_900 },
    { name: "images/profile.jpg", size: 4_700_000 },
    { name: "README.md", size: 1_100 },
  ];

  async function go(mode: "draft" | "final" | "revision") {
    for (const r of a.rubric) {
      const v = scores[r.id];
      if (v !== "" && (Number(v) < 0 || Number(v) > r.max)) return toast(`${r.criterion}: score must be between 0 and ${r.max}.`, "error");
    }
    if (mode === "final" && a.rubric.some((r) => scores[r.id] === "")) return toast("Score every rubric criterion before submitting.", "error");
    if (mode !== "draft" && !feedback.trim()) return toast("Write some feedback for the learner.", "error");
    const rubricScores = Object.fromEntries(a.rubric.map((r) => [r.id, { score: scores[r.id] === "" ? null : Number(scores[r.id]), feedback: s.rubricScores[r.id]?.feedback ?? "" }]));
    const marks = a.rubric.length ? (a.rubric.some((r) => scores[r.id] !== "") ? total : null) : s.marks;
    const res = await run("submission.grade", { submissionId: s.id, mode, marks, feedback, rubricScores }, { success: mode === "final" ? "Grade submitted." : mode === "revision" ? "Revision requested." : "Draft saved.", refresh: mode !== "final" });
    if (res && mode === "final") router.push(`${base(a)}/graded?s=${s.id}`);
  }

  return (
    <Studio>
      <StudioHero title="Learner Submission Detail" screen="Screen 14" subtitle="Review the submission, provide feedback, and assign a grade." tagline={["Teach", "Inspire", "Empower", "a Brighter Tomorrow"]} />
      <AssignmentBanner
        assignment={a}
        course={course}
        submissions={submissions}
        actions={
          <Link href={`${base(a)}/submissions?s=${s.id}`} className={cn(BTN_WHITE, "h-10 border-[#1a5cff] text-sm")}>
            <ArrowLeft className="h-4 w-4" /> Back to Submissions
          </Link>
        }
      />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card
            title={<span className="text-[17px] text-[#1a1fd6]">Submitted File</span>}
            icon={<FileText className="fill-[#1a5cff] text-white" />}
            action={
              <a href={fileHref(s, a)} download className={cn(BTN_WHITE, "h-9 border-[#1a5cff] text-sm")}>
                <Download className="h-4 w-4" /> Download
              </a>
            }
          >
            <div className="flex items-center gap-3 rounded-lg border border-[#e3e9f5] p-2.5">
              <span className="flex h-10 w-10 flex-none items-center justify-center rounded-md bg-[#eef3fd]"><FileText className="h-6 w-6 fill-[#1a5cff] text-white" /></span>
              <span className="flex-1">
                <span className={cn("block text-sm font-semibold", NAVY)}>{s.fileName}</span>
                <span className={cn("block text-xs", MUTED)}>{bytes(s.sizeBytes)} • ZIP</span>
              </span>
              <span className={cn("text-[13px]", MUTED)}>Submitted on {fmtDateTime(s.submittedAt)}</span>
            </div>
            <div className="mt-3">
              <UnderlineTabs
                value={tab}
                onChange={setTab}
                tabs={[
                  { id: "preview", label: "Preview" },
                  { id: "files", label: `Files (${files.length})` },
                  { id: "comments", label: `Comments${s.comments.length ? ` (${s.comments.length})` : ""}` },
                ]}
              />
            </div>
            <div className="mt-3">
              {tab === "preview" && (
                <div className="relative">
                  <PortfolioPreview name={s.learnerName} />
                  {s.liveLink && (
                    <a href={s.liveLink} target="_blank" rel="noopener noreferrer" aria-label="Open live site" className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-md bg-white text-[#1a5cff] shadow">
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </div>
              )}
              {tab === "files" && (
                <ul className="divide-y divide-[#eef2f8] rounded-lg border border-[#eef2f8]">
                  {files.map((f) => (
                    <li key={f.name} className="flex items-center gap-2 px-3 py-2 text-[13px] text-[#0d1b52]">
                      <FileText className="h-4 w-4 text-[#1a5cff]" /> <span className="flex-1">{f.name}</span> <span className={MUTED}>{bytes(f.size)}</span>
                    </li>
                  ))}
                </ul>
              )}
              {tab === "comments" && <CommentsPanel s={s} />}
            </div>
          </Card>
          <Card title={<span className="text-[17px] text-[#1a1fd6]">Feedback for Learner</span>} icon={<MessageSquareMore className="fill-[#1a5cff] text-white" />}>
            <RichText compact value={feedback} onChange={setFeedback} max={1000} rows={3} label="Feedback for learner" placeholder="Write your feedback here..." />
          </Card>
        </div>
        <div className="flex flex-col gap-4">
          <Card title={<span className="text-[17px] text-[#1a1fd6]">Learner Information</span>} icon={<Users className="fill-[#1a5cff] text-[#1a5cff]" />}>
            <div className="flex items-start gap-4">
              <Initials name={s.learnerName} tone={0} className="!h-16 !w-16 !text-xl font-bold" />
              <div className="min-w-0 flex-1 pt-1.5">
                <p className="flex items-start justify-between gap-2">
                  <span className="text-[16px] font-bold text-[#0b1433]">{s.learnerName}</span>
                  <Badge className="px-3 py-1">{statusLabel(s)}</Badge>
                </p>
                <p className={cn("text-[14px]", MUTED)}>{s.email}</p>
              </div>
            </div>
            <ul className="mt-4 space-y-2 text-[14px] text-[#26407f]">
              <li className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-[#1a5cff]" /> Submitted: {fmtDateTime(s.submittedAt)}
              </li>
              <li className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-[#1a5cff]" /> Total Submissions: 1
              </li>
              <li className="flex items-center gap-2">
                <Clock3 className="h-4 w-4 text-[#1a5cff]" /> Attempts: {s.attempts}
              </li>
            </ul>
          </Card>
          <Card title={<span className="text-[17px] text-[#1a1fd6]">Grading Rubric</span>} icon={<Star className="fill-[#1a5cff] text-[#1a5cff]" />} action={<span className="text-sm text-[#26407f]">Total: {a.totalMarks} marks</span>}>
            {a.rubric.length ? (
              <table className="w-full overflow-hidden rounded-lg border border-[#e3e9f5] text-left text-[13px] [&_td+td]:border-l [&_td+td]:border-[#e3e9f5]">
                <thead>
                  <tr className={cn("bg-[#eef3fd] font-semibold", NAVY)}>
                    <th className="px-3 py-2">Criteria</th>
                    <th className="px-3 py-2 text-center">Max Marks</th>
                    <th className="px-3 py-2 text-center">Your Score</th>
                  </tr>
                </thead>
                <tbody>
                  {a.rubric.map((r) => (
                    <tr key={r.id} className="border-b border-[#eef2f8] text-[#0d1b52]">
                      <td className="px-3 py-1.5">{r.criterion}</td>
                      <td className="px-3 py-1.5 text-center">{r.max}</td>
                      <td className="px-3 py-1.5">
                        <input type="number" min={0} max={r.max} value={scores[r.id]} onChange={(e) => setScores((x) => ({ ...x, [r.id]: e.target.value }))} aria-label={`${r.criterion} score`} className={inputCls("h-9 py-1")} />
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-[#e8f0ff] font-bold text-[#0b1f8f]">
                    <td className="px-3 py-2">Total</td>
                    <td className="px-3 py-2 text-center">{a.rubric.reduce((x, r) => x + r.max, 0)}</td>
                    <td className="px-3 py-2 text-center">{total}</td>
                  </tr>
                </tbody>
              </table>
            ) : (
              <p className={cn("text-sm", MUTED)}>This assignment has no rubric. Grade it from the submissions list.</p>
            )}
          </Card>
          <Card title={<span className="text-[17px] text-[#1a1fd6]">Quick Feedback</span>} icon={<Zap className="fill-[#1a5cff] text-[#1a5cff]" />}>
            <div className="flex flex-wrap gap-2">
              {QUICK.map((q) => (
                <button key={q} type="button" onClick={() => setFeedback((f) => (f.trim() ? `${f.trim()} ${q}` : q).slice(0, 1000))} className="rounded-full border border-[#bcd0f7] bg-white px-5 py-2 text-[13px] font-medium text-[#1a3fb8] hover:bg-[#eef3fd]">
                  {q}
                </button>
              ))}
            </div>
          </Card>
          <div className={cn(SCARD, "flex flex-wrap gap-2 p-3")}>
            <button type="button" disabled={busy !== null} onClick={() => go("draft")} className={cn(BTN_WHITE, "h-12 flex-1 rounded-lg border-[#3b6cf5] px-2 text-sm font-semibold text-[#0b1f8f]")}>
              Save as Draft
            </button>
            <button type="button" disabled={busy !== null} onClick={() => go("revision")} className="inline-flex h-12 flex-1 items-center justify-center whitespace-nowrap rounded-lg border border-[#f5c98a] bg-[#fff7ec] px-2 text-sm font-semibold text-[#c2410c] hover:bg-[#ffefd9]">
              Request Revision
            </button>
            <button type="button" disabled={busy !== null} onClick={() => go("final")} className={cn(BTN, "h-12 flex-1 rounded-lg px-2 text-sm font-semibold")}>
              Submit Grade
            </button>
          </div>
        </div>
      </div>
    </Studio>
  );
}

/* ------------------------------------------------------------------ 15 · confirmation */

export function GradeConfirmation({ assignment: a, course, submissions, submission }: Common & { submission: StudioSubmission | null }) {
  const c = counts(submissions);
  const next = submissions.find(isPending);
  return (
    <Studio>
      <StudioHero title="Grade Submission Confirmation" screen="Screen 15" subtitle="Your grades have been submitted successfully." tagline={["Teach", "Inspire", "Empower", "a Brighter Tomorrow"]} />
      <section className={cn(SCARD, "flex flex-col items-center p-6 text-center")}>
        <svg viewBox="0 0 220 180" className="h-48 w-60" aria-hidden="true">
          <circle cx="110" cy="92" r="78" fill="#e7f7ee" />
          <rect x="70" y="36" width="80" height="112" rx="8" fill="#fff" stroke="#1f2f7a" strokeWidth="4" />
          {[60, 74, 104, 118, 132].map((y, i) => (
            <rect key={y} x="84" y={y} width={i < 2 ? 34 - i * 6 : 52} height="5" rx="2.5" fill="#bcd0f7" />
          ))}
          <circle cx="136" cy="62" r="18" fill="#16a34a" />
          <path d="m127 62 7 7 12-13" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          {[
            [40, 60, 50, 70],
            [180, 50, 170, 60],
            [45, 130, 55, 124],
            [175, 125, 165, 118],
          ].map(([x1, y1, x2, y2], i) => (
            <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={i % 2 ? "#16a34a" : "#1f2f7a"} strokeWidth="3" strokeLinecap="round" />
          ))}
        </svg>
        <h2 className="mt-2 text-[26px] font-extrabold text-[#0b1f8f]">Grades Submitted Successfully!</h2>
        <p className="mt-1 text-[15px] text-[#26407f]">{submission && submission.status === "Graded" && submission.marks !== null ? `${submission.learnerName}'s grade (${submission.marks}/${a.totalMarks}) has been recorded.` : "The grades for this assignment have been recorded."}</p>
        <p className={cn("text-sm", MUTED)}>Learners will be able to view their results as per the course settings.</p>

        <div className="mt-6 w-full max-w-4xl rounded-xl border border-[#e3e9f5] bg-[#fafcff] p-4 text-left">
          <p className={cn("mb-3 font-bold", NAVY)}>Submission Summary</p>
          <div className="flex flex-col gap-4 rounded-lg border border-[#e3e9f5] bg-white p-3 md:flex-row md:items-center">
            <CourseThumb course={course} caption={course.title} sub={course.category === "Technology" ? "Web Development" : course.category} className="aspect-[16/8] w-full flex-none rounded-md md:w-[220px]" />
            <div className="flex-1">
              <p className="font-bold text-[#0b1f8f]">
                Assignment: <span className="text-[#1a5cff]">{a.title}</span>
              </p>
              <div className="mt-2 grid grid-cols-2 gap-3 text-[13px] sm:grid-cols-[1.5fr_1.1fr_0.8fr_0.8fr_1.1fr]">
                {[
                  { icon: <CalendarDays className="h-4 w-4" />, l: "Submitted On", v: submission ? fmtDateTime(submission.submittedAt) : "—" },
                  { icon: <Users className="h-4 w-4" />, l: "Total Submissions", v: c.total },
                  { icon: <BarChart3 className="h-4 w-4" />, l: "Graded", v: c.graded },
                  { icon: <Clock3 className="h-4 w-4" />, l: "Pending", v: c.pending },
                  { icon: <FileText className="h-4 w-4" />, l: "Assessment Type", v: "Assignment" },
                ].map((x) => (
                  <div key={x.l}>
                    <span className="flex items-center gap-1.5 whitespace-nowrap text-[#26407f]">
                      <span className="text-[#1a5cff]">{x.icon}</span> {x.l}
                    </span>
                    <span className={cn("block whitespace-nowrap pl-6 font-semibold", NAVY)}>{x.v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <p className="mt-3 flex items-start justify-center gap-2 rounded-lg bg-[#eef3fd] p-3 text-sm text-[#26407f]">
            <Info className="mt-0.5 h-5 w-5 flex-none fill-[#1a5cff] text-white" /> You can still make changes to grades if allowed by your institution&apos;s policy. Check the assessment settings for deadlines and edit permissions.
          </p>
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href={`${base(a)}/submissions${submission ? `?s=${submission.id}` : ""}`} className={cn(BTN, "h-12 px-10")}>
            Back to Submissions
          </Link>
          {next && (
            <Link href={`${base(a)}/submissions/${next.id}`} className={cn(BTN_WHITE, "h-12 border-[#1a5cff] px-6")}>
              Grade Next ({next.learnerName})
            </Link>
          )}
          <Link href={`${base(a)}/results`} className={cn(BTN_LIGHT, "h-12 px-6")}>
            View Results
          </Link>
        </div>
      </section>
    </Studio>
  );
}

/* ------------------------------------------------------------------ 16 · results */

export function AssessmentResults({ assignment: a, course, submissions }: Common) {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [per, setPer] = useState(5);
  const c = counts(submissions);
  const graded = submissions.filter((s) => s.status === "Graded" && s.marks !== null);
  const pct = (m: number) => (m / a.totalMarks) * 100;
  const scores = graded.map((s) => pct(s.marks!));
  const avg = scores.length ? Math.round((scores.reduce((x, y) => x + y, 0) / scores.length) * 10) / 10 : 0;
  const buckets = [
    { label: "0–20", min: 0, max: 20, color: "#ef4444", name: "Poor (0–20)" },
    { label: "21–40", min: 21, max: 40, color: "#f97316", name: "Below Average (21–40)" },
    { label: "41–60", min: 41, max: 60, color: "#facc15", name: "Average (41–60)" },
    { label: "61–80", min: 61, max: 80, color: "#3b82f6", name: "Good (61–80)" },
    { label: "81–100", min: 81, max: 100, color: "#22c55e", name: "Excellent (81–100)" },
  ].map((b) => ({ ...b, n: scores.filter((x) => Math.round(x) >= b.min && Math.round(x) <= b.max).length }));
  const topN = Math.max(4, Math.ceil(Math.max(...buckets.map((b) => b.n)) / 4) * 4);
  const rows = submissions
    .filter((s) => !q.trim() || `${s.learnerName} ${s.email}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((x, y) => Number(isPending(x)) - Number(isPending(y)) || y.submittedAt.localeCompare(x.submittedAt));
  useEffect(() => setPage(1), [q, per]);
  const pages = Math.max(1, Math.ceil(rows.length / per));
  const done = c.pending === 0 && c.revision === 0;

  return (
    <Studio>
      <PlainTitle screen="Screen 16" title="Assessment Results" subtitle="View and analyze learner performance for this assignment." back={{ label: "Back to Assessments", href: "/studio/assessments" }} />
      <section className={cn(SCARD, "flex flex-col gap-4 p-4 md:flex-row md:items-center")}>
        <CourseThumb course={course} className="aspect-[16/8] w-full flex-none rounded-lg md:w-[220px]" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2 className="text-[20px] font-extrabold text-[#0b1f8f]">{a.title}</h2>
            <span className={cn("flex items-center gap-2 rounded-lg px-3 py-2", done ? "bg-[#e7f7ee]" : "bg-[#fff4d6]")}>
              {done ? <CheckCircle2 className="h-6 w-6 fill-[#16a34a] text-white" /> : <Clock3 className="h-6 w-6 text-[#b45309]" />}
              <span>
                <span className={cn("block text-sm font-bold", done ? "text-[#15803d]" : "text-[#b45309]")}>{done ? "Grading Completed" : "Grading In Progress"}</span>
                <span className={cn("block text-xs", MUTED)}>{done ? "Results are final" : `${c.pending} submissions still to grade`}</span>
              </span>
            </span>
          </div>
          <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-md bg-[#eef3fd] px-2.5 py-1 text-xs font-medium text-[#1a3fb8]">
            <ClipboardList className="h-3.5 w-3.5" /> Assignment
          </span>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-[#26407f]">
            <span>Course: {course.title}</span>
            <span className="flex items-center gap-1">
              <CalendarDays className="h-4 w-4 text-[#1a5cff]" /> Due: {fmtDate(a.dueDate)}, {a.dueTime}
            </span>
            <span>Total Submissions: {c.total}</span>
            <span>Graded: {c.graded}</span>
            <span>Pending: {c.pending}</span>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {[
          { v: c.total, l: "Total Submissions", icon: <Users className="h-6 w-6" />, tone: "bg-[#e3ecfd] text-[#1a5cff]", card: "bg-[#f5f8ff]" },
          { v: c.graded, l: "Graded", icon: <CheckCircle2 className="h-6 w-6" />, tone: "bg-[#dcf5e6] text-[#16a34a]", card: "bg-[#f3fbf6]" },
          { v: c.pending, l: "Pending", icon: <Clock3 className="h-6 w-6" />, tone: "bg-[#fff1d6] text-[#f59e0b]", card: "bg-[#fffaf0]" },
          { v: avg, l: "Average Score", icon: <BarChart3 className="h-6 w-6" />, tone: "bg-[#efe7fd] text-[#7c3aed]", card: "bg-[#faf7ff]" },
          { v: scores.length ? Math.round(Math.max(...scores)) : "—", l: "Highest Score", icon: <Trophy className="h-6 w-6" />, tone: "bg-[#fde6ea] text-[#e11d48]", card: "bg-[#fff6f8]" },
          { v: scores.length ? Math.round(Math.min(...scores)) : "—", l: "Lowest Score", icon: <FileText className="h-6 w-6" />, tone: "bg-[#e8edf6] text-[#334155]", card: "bg-[#f7f9fc]" },
        ].map((s) => (
          <div key={s.l} className={cn("flex items-center gap-3 rounded-xl border border-[#e3e9f5] p-3", s.card)}>
            <span className={cn("flex h-11 w-11 items-center justify-center rounded-lg", s.tone)}>{s.icon}</span>
            <span>
              <span className="block text-2xl font-extrabold text-[#0b1f8f]">{s.v}</span>
              <span className={cn("block text-[13px]", NAVY)}>{s.l}</span>
            </span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title="Score Distribution">
          <svg viewBox="0 0 460 230" className="w-full" role="img" aria-label="Score distribution">
            {[0, 1, 2, 3, 4].map((i) => {
              const v = Math.round((topN / 4) * i);
              const y = 190 - (i / 4) * 160;
              return (
                <g key={i}>
                  <line x1="50" x2="450" y1={y} y2={y} stroke="#eef2f8" />
                  <text x="42" y={y + 4} textAnchor="end" fontSize="11" fill="#0d1b52">
                    {v}
                  </text>
                </g>
              );
            })}
            {buckets.map((b, i) => {
              const h = (b.n / topN) * 160;
              const x = 65 + i * 78;
              return (
                <g key={b.label}>
                  <rect x={x} y={190 - h} width="58" height={h} fill={b.color} rx="2">
                    <title>{`${b.label}: ${b.n} learners`}</title>
                  </rect>
                  <text x={x + 29} y={184 - h} textAnchor="middle" fontSize="13" fontWeight="700" fill="#0d1b52">
                    {b.n}
                  </text>
                  <text x={x + 29} y="207" textAnchor="middle" fontSize="11" fill="#0d1b52">
                    {b.label}
                  </text>
                </g>
              );
            })}
            <text x="250" y="226" textAnchor="middle" fontSize="11" fill="#0d1b52">
              Score Range
            </text>
            <text x="14" y="110" fontSize="10" fill="#0d1b52" transform="rotate(-90 14 110)" textAnchor="middle">
              Number of Learners
            </text>
          </svg>
        </Card>
        <Card title="Performance Overview">
          <div className="flex flex-wrap items-center justify-center gap-6">
            <Donut size={170} stroke={34} segments={[...buckets].reverse().map((b) => ({ value: b.n, color: b.color }))}>
              <span className="text-3xl font-extrabold text-[#0b1f8f]">{graded.length}</span>
              <span className="text-sm text-[#0d1b52]">Graded</span>
            </Donut>
            <ul className="space-y-2.5 rounded-lg bg-[#f7f9fd] p-3 text-[13px] text-[#0d1b52]">
              {[...buckets].reverse().map((b) => (
                <li key={b.name} className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full" style={{ background: b.color }} />
                  <span className="w-44">{b.name}</span>
                  <span className="w-8 text-right">{b.n}</span>
                  <span className="w-10 text-right">{graded.length ? Math.round((b.n / graded.length) * 100) : 0}%</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      <Card
        title="Learner Results"
        action={
          <span className="flex flex-wrap gap-2">
            <SearchBox value={q} onChange={setQ} placeholder="Search by learner name or email..." className="w-72" />
            <a href={`/api/trainer/files/export-submissions-${a.id}`} download className={cn(BTN_LIGHT, "h-10 text-sm")}>
              <Download className="h-4 w-4" /> Export Results
            </a>
          </span>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-[13px]">
            <thead>
              <tr className={cn("border-b border-[#e3e9f5] bg-[#f7f9fd] font-semibold", NAVY)}>
                <th className="px-2 py-2">#</th>
                <th className="px-2 py-2">Learner Name</th>
                <th className="px-2 py-2">Email</th>
                <th className="px-2 py-2">Score</th>
                <th className="px-2 py-2">Feedback</th>
                <th className="px-2 py-2">Status</th>
                <th className="px-2 py-2">Submitted On</th>
                <th className="px-2 py-2">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice((page - 1) * per, page * per).map((s, i) => {
                const p = s.marks !== null && s.status === "Graded" ? pct(s.marks) : null;
                return (
                  <tr key={s.id} className="border-b border-[#eef2f8] text-[#0d1b52]">
                    <td className="px-2 py-2">{(page - 1) * per + i + 1}</td>
                    <td className="px-2 py-2 font-medium">{s.learnerName}</td>
                    <td className="px-2 py-2">{s.email}</td>
                    <td className="px-2 py-2">{p === null ? "--" : <Badge tone={p >= 81 ? "bg-[#dcf5e6] text-[#15803d]" : p >= 61 ? "bg-[#fff4d6] text-[#b45309]" : "bg-[#fde6e6] text-[#dc2626]"}>{s.marks}</Badge>}</td>
                    <td className="max-w-[260px] truncate px-2 py-2">{s.status === "Graded" ? s.feedback || "—" : "Not yet graded."}</td>
                    <td className="px-2 py-2">
                      <Badge>{statusLabel(s)}</Badge>
                    </td>
                    <td className="px-2 py-2">{fmtDateTime(s.submittedAt)}</td>
                    <td className="px-2 py-2">
                      <Link href={`${base(a)}/submissions/${s.id}`} className={cn(BTN_LIGHT, "h-7 px-3 text-xs")}>
                        <Eye className="h-3.5 w-3.5" /> View
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[13px] text-[#0d1b52]">
          <span>
            Showing {rows.length ? (page - 1) * per + 1 : 0} - {Math.min(page * per, rows.length)} of {rows.length} learners
          </span>
          <Pagination page={page} pages={pages} onPage={setPage} />
          <span className="flex items-center gap-2">
            Rows per page:
            <Select value={String(per)} onChange={(v) => setPer(Number(v))} options={["5", "10", "20", "50"]} label="Rows per page" className="w-20" />
          </span>
        </div>
      </Card>
    </Studio>
  );
}

/* ------------------------------------------------------------------ 18 / 19 · review & rubric */

function SubmissionPicker({ assignment: a, submissions, selected, mode }: { assignment: StudioAssignment; submissions: StudioSubmission[]; selected?: StudioSubmission; mode: "review" | "rubric" }) {
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<"all" | "pending" | "graded">("pending");
  const [page, setPage] = useState(1);
  const c = counts(submissions);
  const rows = submissions
    .filter((s) => (tab === "pending" ? isPending(s) || s.status === "Revision" : tab === "graded" ? s.status === "Graded" : true))
    .filter((s) => !q.trim() || `${s.learnerName} ${s.email}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((x, y) => y.submittedAt.localeCompare(x.submittedAt));
  useEffect(() => setPage(1), [q, tab]);
  const per = 6;
  const review = mode === "review";
  const pages = Math.max(1, Math.ceil(rows.length / per));
  if (review)
    return (
      <section className={cn(SCARD, "p-4")}>
        <h2 className="text-[18px] font-bold text-[#0b1433]">Submissions</h2>
        <label className="relative mt-3 block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a3fb8]" strokeWidth={2.4} />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by learner name or email..."
            aria-label="Search by learner name or email"
            className="h-10 w-full rounded-lg border border-transparent bg-[#eef3fd] pl-9 pr-3 text-sm text-[#0d1b52] placeholder:text-[#4b5a7a] focus:border-[#1a5cff] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20"
          />
        </label>
        <div role="tablist" className="mt-3 grid grid-cols-3 border-b border-[#e3e9f5]">
          {(
            [
              ["all", `All (${c.total})`],
              ["pending", `Pending (${c.pending + c.revision})`],
              ["graded", `Graded (${c.graded})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={cn("-mb-px border-b-2 py-2.5 text-center text-[14px] font-medium", tab === id ? "border-[#1a5cff] text-[#1a3fb8]" : "border-transparent text-[#0d1b52] hover:text-[#1a5cff]")}
            >
              {label}
            </button>
          ))}
        </div>
        <ul className="mt-2 divide-y divide-[#eef2f8]">
          {rows.slice((page - 1) * per, page * per).map((x) => (
            <li key={x.id}>
              <Link
                href={`${base(a)}/review?s=${x.id}`}
                scroll={false}
                className={cn("flex items-start gap-3 rounded-lg px-2.5 py-3", selected?.id === x.id ? "bg-[#e8f0ff]" : "hover:bg-[#f7f9fd]")}
              >
                <Initials name={x.learnerName} className="!h-12 !w-12 !text-base font-bold" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-start justify-between gap-2">
                    <span className="truncate text-[14.5px] font-bold text-[#0b1433]">{x.learnerName}</span>
                    <Badge className="mt-0.5">{statusLabel(x)}</Badge>
                  </span>
                  <span className="block truncate text-[13px] text-[#26407f]">{x.email}</span>
                  <span className="block text-[13px] text-[#4b5a7a]">{fmtDateTime(x.submittedAt)}</span>
                </span>
              </Link>
            </li>
          ))}
          {rows.length === 0 && <li className={cn("py-6 text-center text-sm", MUTED)}>Nothing here.</li>}
        </ul>
        {pages > 1 && (
          <nav aria-label="Pagination" className="mt-3 flex items-center gap-1.5 border-t border-[#eef2f8] pt-3">
            <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)} className="flex h-8 w-8 items-center justify-center rounded-md border border-[#dbe5f7] bg-white text-[#1a3fb8] hover:bg-[#f3f7ff] disabled:opacity-40">
              <ChevronLeft className="h-4 w-4" strokeWidth={2.6} />
            </button>
            {Array.from({ length: pages }, (_, n) => n + 1)
              .filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 2 || (page <= 3 && n <= 5))
              .map((n, i, arr) => (
                <span key={n} className="flex items-center gap-1.5">
                  {i > 0 && n - arr[i - 1] > 1 && <span className="px-0.5 text-sm text-[#4b5a7a]">…</span>}
                  <button
                    type="button"
                    aria-current={n === page ? "page" : undefined}
                    onClick={() => setPage(n)}
                    className={cn("h-8 min-w-8 rounded-md border px-2 text-sm font-medium", n === page ? "border-[#1a5cff] bg-[#1a5cff] text-white" : "border-[#dbe5f7] bg-white text-[#0d1b52] hover:bg-[#f3f7ff]")}
                  >
                    {n}
                  </button>
                </span>
              ))}
            <button type="button" aria-label="Next page" disabled={page >= pages} onClick={() => setPage(page + 1)} className="flex h-8 w-8 items-center justify-center rounded-md border border-[#dbe5f7] bg-white text-[#1a3fb8] hover:bg-[#f3f7ff] disabled:opacity-40">
              <ChevronRight className="h-4 w-4" strokeWidth={2.6} />
            </button>
          </nav>
        )}
      </section>
    );
  return (
    <section className={cn(SCARD, "p-4")}>
      <h2 className={cn("text-[18px] font-bold", NAVY)}>Submissions</h2>
      <SearchBox value={q} onChange={setQ} placeholder="Search by learner name or email..." className="mt-3" />
      <div className="mt-3">
        <UnderlineTabs
          value={tab}
          onChange={setTab}
          tabs={[
            { id: "all", label: `All (${c.total})` },
            { id: "pending", label: `Pending (${c.pending + c.revision})` },
            { id: "graded", label: `Graded (${c.graded})` },
          ]}
        />
      </div>
      <ul className="mt-2 space-y-1">
        {rows.slice((page - 1) * per, page * per).map((s) => (
          <li key={s.id}>
            <Link href={`${base(a)}/${mode}?s=${s.id}`} scroll={false} className={cn("flex items-center gap-3 rounded-lg p-2.5", selected?.id === s.id ? "bg-[#e8f0ff]" : "hover:bg-[#f7f9fd]")}>
              <Initials name={s.learnerName} className="!h-12 !w-12 !text-base font-bold" />
              <span className="min-w-0 flex-1">
                <span className="flex items-start justify-between gap-2">
                  <span className="truncate text-[14px] font-bold text-[#0b1433]">{s.learnerName}</span>
                  <Badge>{statusLabel(s)}</Badge>
                </span>
                <span className={cn("block truncate text-xs", MUTED)}>{s.email}</span>
                <span className={cn("block text-xs", MUTED)}>{fmtDateTime(s.submittedAt)}</span>
              </span>
            </Link>
          </li>
        ))}
        {rows.length === 0 && <li className={cn("py-6 text-center text-sm", MUTED)}>Nothing here.</li>}
      </ul>
      <div className="mt-3 flex justify-center">
        <Pagination page={page} pages={Math.max(1, Math.ceil(rows.length / per))} onPage={setPage} />
      </div>
    </section>
  );
}

export function SubmissionReview({ assignment: a, course, submissions, selectedId }: Common & { selectedId?: string }) {
  const { router } = useStudio();
  const selected = submissions.find((s) => s.id === selectedId) ?? submissions.find(isPending) ?? submissions[0];
  const [tab, setTab] = useState<"files" | "comments" | "history">("files");
  return (
    <Studio>
      <PlainTitle screen="Screen 18" title="Submission Review" subtitle="Review learner submissions, provide feedback and grade." back={{ label: "Back to Assignment", href: `${base(a)}/submissions` }} />
      <AssignmentBanner assignment={a} course={course} submissions={submissions} stats tinted />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[360px_minmax(0,1fr)_minmax(0,0.9fr)]">
        <SubmissionPicker assignment={a} submissions={submissions} selected={selected} mode="review" />
        {selected ? (
          <>
            <section className={cn(SCARD, "p-4")} key={`d-${selected.id}`}>
              <h2 className={cn("mb-3 text-[18px] font-bold", NAVY)}>Submission Details</h2>
              <div className="rounded-lg border border-[#e3e9f5] p-3">
                <LearnerHead s={selected} />
              </div>
              <div className="mt-3">
                <UnderlineTabs
                  value={tab}
                  onChange={setTab}
                  tabs={[
                    { id: "files", label: "Submitted Files" },
                    { id: "comments", label: `Comments (${selected.comments.length})` },
                    { id: "history", label: "Submission History" },
                  ]}
                />
              </div>
              <div className="mt-3">
                {tab === "files" && (
                  <>
                    <FileCard s={selected} a={a} compact />
                    <p className={cn("mb-1.5 mt-4 text-sm font-bold", NAVY)}>Submission Note</p>
                    <p className="rounded-lg bg-[#f5f8fd] p-3 text-[13px] leading-relaxed text-[#26407f]">{selected.note || "No note."}</p>
                  </>
                )}
                {tab === "comments" && <CommentsPanel s={selected} />}
                {tab === "history" && <HistoryPanel s={selected} />}
              </div>
            </section>
            <section className={cn(SCARD, "p-4")} key={`g-${selected.id}`}>
              <h2 className={cn("mb-3 text-[18px] font-bold", NAVY)}>Grade &amp; Feedback</h2>
              <GradeForm a={a} s={selected} quick={QUICK_MORE} revision={false} onRubricMode={() => router.push(`${base(a)}/rubric?s=${selected.id}`)} />
            </section>
          </>
        ) : (
          <p className={cn("text-sm", MUTED)}>No submissions yet.</p>
        )}
      </div>
    </Studio>
  );
}

export function RubricGrading({ assignment: a, course, submissions, selectedId }: Common & { selectedId?: string }) {
  const selected = submissions.find((s) => s.id === selectedId) ?? submissions.find(isPending) ?? submissions[0];
  return (
    <Studio>
      <PlainTitle screen="Screen 19" title="Rubric Grading" subtitle="Evaluate submissions using a structured rubric." back={{ label: "Back to Submission Review", href: `${base(a)}/review${selected ? `?s=${selected.id}` : ""}` }} />
      <AssignmentBanner assignment={a} course={course} submissions={submissions} stats />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[360px_minmax(0,1fr)]">
        <SubmissionPicker assignment={a} submissions={submissions} selected={selected} mode="rubric" />
        {selected ? <RubricPanel key={selected.id} a={a} s={selected} /> : <p className={cn("text-sm", MUTED)}>No submissions yet.</p>}
      </div>
    </Studio>
  );
}

function RubricPanel({ a, s }: { a: StudioAssignment; s: StudioSubmission }) {
  const { run, busy, toast, router } = useStudio();
  const [tab, setTab] = useState<"preview" | "code" | "comments">("preview");
  const [rows, setRows] = useState(() => Object.fromEntries(a.rubric.map((r) => [r.id, { score: s.rubricScores[r.id]?.score?.toString() ?? "0", feedback: s.rubricScores[r.id]?.feedback ?? "" }])));
  const total = a.rubric.reduce((x, r) => x + (Number(rows[r.id]?.score) || 0), 0);
  const max = a.rubric.reduce((x, r) => x + r.max, 0);

  async function go(mode: "draft" | "final") {
    for (const r of a.rubric) {
      const v = Number(rows[r.id].score);
      if (Number.isNaN(v) || v < 0 || v > r.max) return toast(`${r.criterion}: score must be between 0 and ${r.max}.`, "error");
    }
    const feedback = s.feedback || a.rubric.map((r) => rows[r.id].feedback && `${r.criterion}: ${rows[r.id].feedback}`).filter(Boolean).join(" ") || `Rubric score: ${total}/${max}.`;
    const res = await run(
      "submission.grade",
      { submissionId: s.id, mode, marks: total, feedback, rubricScores: Object.fromEntries(a.rubric.map((r) => [r.id, { score: Number(rows[r.id].score), feedback: rows[r.id].feedback }])) },
      { success: mode === "final" ? "Grade submitted." : "Rubric saved as draft.", refresh: mode !== "final" },
    );
    if (res && mode === "final") router.push(`${base(a)}/graded?s=${s.id}`);
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className={cn(SCARD, "p-4")}>
          <h2 className="mb-3 text-[18px] font-bold text-[#0b1433]">Learner Submission</h2>
          <div className="flex items-start gap-3.5 rounded-lg border border-[#e3e9f5] p-3.5">
            <Initials name={s.learnerName} tone={0} className="!h-12 !w-12 !text-base font-bold" />
            <div className="min-w-0 flex-1">
              <p className="flex items-start justify-between gap-2">
                <span className="text-[15px] font-bold text-[#0b1433]">{s.learnerName}</span>
                <Badge>{statusLabel(s)}</Badge>
              </p>
              <p className="text-[14px] text-[#26407f]">{s.email}</p>
              <p className="mt-0.5 text-[13px] text-[#4b5a7a]">
                <span className="font-semibold text-[#0b1433]">Submitted on</span> {fmtDateTime(s.submittedAt)}
              </p>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-3 rounded-lg bg-[#f3f7ff] px-4 py-3">
            <FileText className="h-9 w-9 flex-none fill-[#23308f] text-white" strokeWidth={1.4} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-bold text-[#0b1433]">{s.fileName}</span>
              <span className="block text-[12.5px] text-[#4b5a7a]">{bytes(s.sizeBytes)}</span>
            </span>
            <a href={fileHref(s, a)} download aria-label={`Download ${s.fileName}`} className="flex h-9 w-9 flex-none items-center justify-center rounded-md border border-[#dbe5f7] bg-white text-[#1a3fb8] hover:bg-[#eef3fd]">
              <Download className="h-4 w-4" strokeWidth={2.6} />
            </a>
          </div>
        </section>
        <section className={cn(SCARD, "p-4")}>
          <div className="flex items-center justify-between">
            <h2 className="text-[18px] font-bold text-[#0b1433]">Submission Preview</h2>
            {s.liveLink && (
              <a href={s.liveLink} target="_blank" rel="noopener noreferrer" aria-label="Open live site" className="flex h-8 w-8 items-center justify-center rounded-md border border-[#dbe5f7] bg-[#eef3fd] text-[#1a5cff]">
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
          </div>
          <div className="mt-2">
            <UnderlineTabs
              value={tab}
              onChange={setTab}
              tabs={[
                { id: "preview", label: "Preview" },
                { id: "code", label: "Code View" },
                { id: "comments", label: `Comments (${s.comments.length})` },
              ]}
            />
          </div>
          <div className="mt-3">
            {tab === "preview" && <PortfolioPreview name={s.learnerName} compact />}
            {tab === "code" && (
              <pre className="max-h-[220px] overflow-auto rounded-lg bg-[#0b1020] p-3 text-[11px] leading-relaxed text-[#dbeafe]">{`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${s.learnerName} | Portfolio</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <nav>Home · About · Projects · Contact</nav>
  <header>
    <h1>Hi, I'm ${s.learnerName.split(" ")[0]}</h1>
    <p>A Passionate Web Developer</p>
  </header>
  <section id="projects">…</section>
  <form id="contact">…</form>
</body>
</html>`}</pre>
            )}
            {tab === "comments" && <CommentsPanel s={s} />}
          </div>
        </section>
      </div>
      <section className={cn(SCARD, "p-4")}>
        <div className="flex items-center justify-between">
          <h2 className="text-[19px] font-bold text-[#0b1433]">Grading Rubric</h2>
          <span className="text-[19px] font-extrabold text-[#0b1f8f]">
            Total: <span className="text-[#1a5cff]">{total}</span> / {max}
          </span>
        </div>
        {a.rubric.length === 0 ? (
          <p className={cn("mt-3 text-sm", MUTED)}>
            This assignment has no rubric yet.{" "}
            <Link href={`/studio/assignments?edit=${a.id}`} className="font-medium text-[#1a5cff] hover:underline">
              Add a rubric
            </Link>
            .
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse overflow-hidden rounded-lg border border-[#e3e9f5] text-left text-[13px] [&_td+td]:border-l [&_td+td]:border-[#e3e9f5] [&_th+th]:border-l [&_th+th]:border-[#e3e9f5]">
              <thead>
                <tr className="bg-[#eef3fd] font-semibold text-[#0b1433]">
                  <th className="px-3 py-2.5">Criteria</th>
                  <th className="px-3 py-2.5">Description</th>
                  <th className="w-[104px] whitespace-nowrap px-3 py-2.5 text-center">Max Score</th>
                  <th className="w-24 px-3 py-2.5">Score</th>
                  <th className="px-3 py-2.5">Feedback</th>
                </tr>
              </thead>
              <tbody>
                {a.rubric.map((r) => (
                  <tr key={r.id} className="border-t border-[#e3e9f5] text-[#0d1b52]">
                    <td className="px-3 py-2.5 font-bold text-[#0b1433]">{r.criterion}</td>
                    <td className="px-3 py-2.5 text-[#26407f]">{r.description}</td>
                    <td className="px-3 py-2.5 text-center font-semibold text-[#0b1433]">{r.max}</td>
                    <td className="px-3 py-2">
                      <input type="number" min={0} max={r.max} value={rows[r.id].score} onChange={(e) => setRows((x) => ({ ...x, [r.id]: { ...x[r.id], score: e.target.value } }))} aria-label={`${r.criterion} score`} className={inputCls("h-9 py-1")} />
                    </td>
                    <td className="px-3 py-2">
                      <input value={rows[r.id].feedback} onChange={(e) => setRows((x) => ({ ...x, [r.id]: { ...x[r.id], feedback: e.target.value } }))} maxLength={300} placeholder="Add feedback..." aria-label={`${r.criterion} feedback`} className={inputCls("h-9 py-1")} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="mt-4 flex justify-end gap-3">
          <button type="button" disabled={busy !== null || !a.rubric.length} onClick={() => go("draft")} className={cn(BTN_LIGHT, "h-12 w-[150px] rounded-lg border-transparent font-semibold text-[#0b1f8f]")}>
            Save as Draft
          </button>
          <button type="button" disabled={busy !== null || !a.rubric.length} onClick={() => go("final")} className={cn(BTN, "h-12 w-[150px] rounded-lg font-semibold")}>
            Submit Grade
          </button>
        </div>
      </section>
    </div>
  );
}

