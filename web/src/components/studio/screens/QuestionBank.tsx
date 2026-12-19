"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpDown,
  SquareCheck,
  FileCheck2,
  X,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
  ClipboardList,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Clock3,
  Copy,
  Download,
  Eye,
  FileText,
  Image as ImageIcon,
  ListChecks,
  MessageSquareText,
  Pencil,
  Plus,
  Shuffle,
  Tag,
  Trash2,
  Upload,
  User,
  BookOpen,
  PieChart,
  ShieldCheck,
  CalendarDays,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ago, fmtDate, fmtDateTime, studioFileHref } from "@/lib/studio/format";
import type { QuestionType, StudioCourse, StudioExam, StudioQuestion } from "@/lib/studio/types";
import { CourseHeaderCard } from "../builderKit";
import { RichText, RichTextView } from "../editor";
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
  MUTED,
  Modal,
  NAVY,
  ProgressBar,
  SCARD,
  Studio,
  StudioHero,
  Toggle,
  ViewAll,
  inputCls,
  pickFile,
  useStudio,
} from "../kit";

const TYPE_COLORS: Record<QuestionType, string> = { MCQ: "#1a5cff", "True/False": "#14b8a6", "Short Answer": "#f59e0b", Essay: "#a855f7", "Multiple Select": "#ec4899" };
const TYPES: QuestionType[] = ["MCQ", "True/False", "Short Answer", "Essay", "Multiple Select"];
const TYPE_LABEL: Record<QuestionType, string> = { MCQ: "Multiple Choice (Single Answer)", "Multiple Select": "Multiple Select (Multiple Answers)", "True/False": "True / False", "Short Answer": "Short Answer", Essay: "Essay" };
const PILL_DIFF = { Easy: "border-[#d3f1de] bg-[#dcf5e5] text-[#15803d]", Medium: "border-[#ffe6b3] bg-[#ffedc7] text-[#d97706]", Hard: "border-[#fdd4d4] bg-[#fddcdc] text-[#dc2626]" } as const;
const PILL_STATUS: Record<string, string> = {
  Approved: "border-[#d3f1de] bg-[#dcf5e5] text-[#15803d]",
  Draft: "border-[#ffe6b3] bg-[#ffedc7] text-[#d97706]",
  "In Review": "border-[#cfe0ff] bg-[#d9e7ff] text-[#1a3fb8]",
  Archived: "border-[#e2e6ee] bg-[#eceff4] text-[#4b5563]",
};
// Question Bank filter dropdown (white, bordered, blue chevron)
function QSelect({ value, onChange, options, label, icon, className }: { value: string; onChange: (v: string) => void; options: (string | { value: string; label: string })[]; label: string; icon?: React.ReactNode; className?: string }) {
  return (
    <label className={cn("relative block", className)}>
      {icon && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#1a3fb8]">{icon}</span>}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className={cn("h-10 w-full appearance-none truncate rounded-lg border border-[#dbe5f7] bg-white pr-8 text-[13px] text-[#0b1f8f] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20", icon ? "pl-8" : "pl-3")}
      >
        {options.map((o) => {
          const v = typeof o === "string" ? o : o.value;
          return (
            <option key={v} value={v}>
              {typeof o === "string" ? o : o.label}
            </option>
          );
        })}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a3fb8]" strokeWidth={2.4} />
    </label>
  );
}
const topicKey = (t: string) => (t === "HTML Basics" ? "HTML" : t);

type ExamLite = Pick<StudioExam, "id" | "title" | "status" | "courseId"> & { questionIds: string[]; sectionIds: string[] };

/* ------------------------------------------------------------------ 20 · bank */

export function QuestionBank({ course, courses, questions, exams, quizCount }: { course: StudioCourse; courses: Pick<StudioCourse, "id" | "title">[]; questions: StudioQuestion[]; exams: ExamLite[]; quizCount: number }) {
  const params = useSearchParams();
  const { run } = useStudio();
  const [tab, setTab] = useState<"all" | "Draft" | "Approved" | "Archived">("all");
  const [q, setQ] = useState("");
  const [type, setType] = useState("All Types");
  const [diff, setDiff] = useState("All Difficulties");
  const [topic, setTopic] = useState("All Topics");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [per, setPer] = useState(10);
  const [sel, setSel] = useState<string[]>([]);
  const [modal, setModal] = useState<null | "import" | "exams" | "types" | "topics" | "tags" | "recent" | "createExam">(null);
  const [confirm, setConfirm] = useState<null | { title: string; body: string; run: () => Promise<unknown> }>(null);
  const [addTo, setAddTo] = useState<string[] | null>(null);

  useEffect(() => {
    if (params.get("create") === "exam") setModal("createExam");
  }, [params]);

  const topics = useMemo(() => {
    const m = new Map<string, number>();
    questions.forEach((x) => m.set(topicKey(x.topic), (m.get(topicKey(x.topic)) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [questions]);
  const tags = useMemo(() => {
    const m = new Map<string, number>();
    questions.forEach((x) => x.tags.forEach((t) => m.set(t, (m.get(t) ?? 0) + 1)));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t);
  }, [questions]);
  const rows = useMemo(() => {
    const list = questions
      .filter((x) => tab === "all" || x.status === tab)
      .filter((x) => type === "All Types" || x.type === type)
      .filter((x) => diff === "All Difficulties" || x.difficulty === diff)
      .filter((x) => topic === "All Topics" || topicKey(x.topic) === topic)
      .filter((x) => !q.trim() || `${x.title} ${x.text} ${x.tags.join(" ")}`.toLowerCase().includes(q.trim().toLowerCase()));
    return [...list].sort((a, b) => (sort === "newest" ? b.updatedAt.localeCompare(a.updatedAt) : sort === "oldest" ? a.updatedAt.localeCompare(b.updatedAt) : sort === "usage" ? b.usage - a.usage : a.text.localeCompare(b.text)));
  }, [questions, tab, type, diff, topic, q, sort]);
  useEffect(() => {
    setPage(1);
    setSel([]);
  }, [tab, type, diff, topic, q, sort, per]);
  const pages = Math.max(1, Math.ceil(rows.length / per));
  const shown = rows.slice((page - 1) * per, page * per);
  const count = (s: string) => questions.filter((x) => x.status === s).length;
  const recent = [...questions].filter((x) => x.lastUsedAt).sort((a, b) => (b.lastUsedAt ?? "").localeCompare(a.lastUsedAt ?? "")).slice(0, 5);
  const objective = questions.filter((x) => x.type === "MCQ" || x.type === "Multiple Select" || x.type === "True/False").length;

  const bulk = (status: string) => run("question.bulkStatus", { ids: sel, status }, { success: `${sel.length} questions updated.` }).then((r) => r && setSel([]));

  return (
    <Studio>
      <StudioHero title="Question Bank" screen="Screen 20" subtitle="Create, organize, and manage reusable questions for quizzes and exams." tagline={["Teach", "Inspire", "Empower", "a Brighter Tomorrow"]} />
      <CourseHeaderCard
        plain
        course={course}
        menu={[
          { label: "Exams & Quizzes", onClick: () => setModal("exams") },
          { label: "Create Exam", onClick: () => setModal("createExam") },
          { label: "Export Question Bank (CSV)", href: "/api/trainer/files/export-questions", download: true },
          { label: "Download Import Template", href: "/api/trainer/files/question-template", download: true },
        ]}
        actions={
          <>
            <button type="button" onClick={() => setModal("import")} className={cn(BTN_LIGHT, "h-10 text-sm")}>
              <Upload className="h-4 w-4" /> Import Questions
            </button>
            <Link href="/studio/assessments/questions/new" className={cn(BTN, "h-10 text-sm")}>
              <Plus className="h-4 w-4" /> Create Question
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {[
          { icon: <FileText className="h-6 w-6 fill-current text-[#1a5cff] [&_path]:stroke-white" />, v: questions.length, l: "Total Questions", tone: "bg-[#e3ecfd] text-[#1a5cff]", on: () => { setTab("all"); setType("All Types"); } },
          { icon: <ListChecks className="h-6 w-6" strokeWidth={2.6} />, v: objective, l: "MCQ Questions", tone: "bg-[#dcf5e6] text-[#16a34a]", on: () => setType("MCQ") },
          { icon: <MessageSquareText className="h-6 w-6 fill-[#0d9488] text-white" />, v: questions.length - objective, l: "Subjective Questions", tone: "bg-[#d9f6f1] text-[#0d9488]", on: () => setType("Short Answer") },
          { icon: <FileText className="h-6 w-6 fill-[#1a5cff] text-white" />, v: exams.filter((e) => e.status === "Published").length + quizCount, l: "Active Exams", tone: "bg-[#e3ecfd] text-[#1a5cff]", on: () => setModal("exams") },
          { icon: <Tag className="h-6 w-6 fill-[#7c3aed] text-white" />, v: new Set(questions.map((x) => topicKey(x.topic))).size + 5, l: "Tagged Categories", tone: "bg-[#efe7fd] text-[#7c3aed]", on: () => setModal("tags") },
        ].map((s) => (
          <button key={s.l} type="button" onClick={s.on} className={cn(SCARD, "flex items-center gap-3 p-3.5 text-left transition-shadow hover:shadow-md")}>
            <span className={cn("flex h-12 w-12 flex-none items-center justify-center rounded-xl", s.tone)}>{s.icon}</span>
            <span>
              <span className="block text-[22px] font-extrabold text-[#0b1f8f]">{s.v}</span>
              <span className={cn("block text-[13px]", MUTED)}>{s.l}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_336px]">
        <section className={cn(SCARD, "min-w-0 p-4")}>
          <div role="tablist" className="flex flex-wrap gap-2.5">
            {(
              [
                ["all", `All Questions (${questions.length})`],
                ["Draft", `Draft (${count("Draft")})`],
                ["Approved", `Approved (${count("Approved")})`],
                ["Archived", `Archived (${count("Archived")})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={cn("h-10 rounded-lg px-5 text-[14px] font-medium transition-colors", tab === id ? "bg-[#1a5cff] text-white shadow-sm" : "bg-[#eef3fd] text-[#0b1f8f] hover:bg-[#e2eafc]")}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-[minmax(0,1fr)_112px_138px_120px_150px]">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a3fb8]" strokeWidth={2.4} />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search questions by title, content, or keyword..."
                aria-label="Search questions"
                className="h-10 w-full rounded-lg border border-[#dbe5f7] bg-[#f3f7ff] pl-9 pr-3 text-[12.5px] text-[#0d1b52] placeholder:text-[#4b5a7a] focus:border-[#1a5cff] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20"
              />
            </label>
            <QSelect value={type} onChange={setType} options={["All Types", ...TYPES]} label="Type" />
            <QSelect value={diff} onChange={setDiff} options={["All Difficulties", "Easy", "Medium", "Hard"]} label="Difficulty" />
            <QSelect value={topic} onChange={setTopic} options={["All Topics", ...topics.map(([t]) => t)]} label="Topic" />
            <QSelect icon={<ArrowUpDown className="h-4 w-4" strokeWidth={2.4} />} value={sort} onChange={setSort} options={[{ value: "newest", label: "Sort: Newest" }, { value: "oldest", label: "Sort: Oldest" }, { value: "usage", label: "Sort: Most Used" }, { value: "az", label: "Sort: A–Z" }]} label="Sort" />
          </div>
          {sel.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-[#eef3fd] px-3 py-2 text-sm text-[#0d1b52]">
              <span className="font-semibold">{sel.length} selected</span>
              <button type="button" onClick={() => bulk("Approved")} className={cn(BTN_WHITE, "h-8 px-3 text-xs")}>
                Approve
              </button>
              <button type="button" onClick={() => bulk("Draft")} className={cn(BTN_WHITE, "h-8 px-3 text-xs")}>
                Move to Draft
              </button>
              <button type="button" onClick={() => bulk("Archived")} className={cn(BTN_WHITE, "h-8 px-3 text-xs")}>
                Archive
              </button>
              <button type="button" onClick={() => setAddTo(sel)} className={cn(BTN_WHITE, "h-8 px-3 text-xs")}>
                Add to Exam
              </button>
              <button type="button" onClick={() => setConfirm({ title: `Delete ${sel.length} questions?`, body: "Deleted questions can't be recovered. Questions used in an exam must be removed from it first.", run: () => run("question.delete", { ids: sel }, { success: "Questions deleted." }).then(() => setSel([])) })} className={cn(BTN_WHITE, "h-8 px-3 text-xs text-rose-600")}>
                Delete
              </button>
              <button type="button" onClick={() => setSel([])} className="ml-auto text-xs font-medium text-[#1a5cff] hover:underline">
                Clear
              </button>
            </div>
          )}
          <div className="mt-3 overflow-x-auto rounded-lg border border-[#e3e9f5]">
            <table className="w-full min-w-[760px] table-fixed border-collapse text-left text-[12px] text-[#1f2d8f] [&_th]:whitespace-nowrap [&_td+td]:border-l [&_td+td]:border-[#e8edf6] [&_th+th]:border-l [&_th+th]:border-[#e3e9f5] [&_tbody_tr:last-child]:border-b-0">
              <thead>
                <tr className="border-b border-[#e3e9f5] bg-[#eef3fd] font-semibold text-[#0b1f8f] [&_th]:py-2.5">
                  <th className="w-8 px-1.5 py-2">
                    <input type="checkbox" aria-label="Select all on this page" checked={shown.length > 0 && shown.every((x) => sel.includes(x.id))} onChange={(e) => setSel(e.target.checked ? Array.from(new Set([...sel, ...shown.map((x) => x.id)])) : sel.filter((id) => !shown.some((x) => x.id === id)))} className="h-4 w-4 accent-[#1a5cff]" />
                  </th>
                  <th className="w-7 px-1 py-2">#</th>
                  <th className="px-2 py-2">Question Title</th>
                  <th className="w-[88px] px-2 py-2">Type</th>
                  <th className="w-[80px] px-2 py-2 text-center">Difficulty</th>
                  <th className="w-[112px] px-2 py-2">Topic</th>
                  <th className="w-[46px] px-2 py-2 text-center">Usage</th>
                  <th className="w-[100px] px-2 py-2 text-center">Status</th>
                  <th className="w-[96px] px-2 py-2">Last Updated</th>
                  <th className="w-[128px] px-2 py-2 text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((x, i) => (
                  <tr key={x.id} className={cn("border-b border-[#eef2f8] hover:bg-[#fafcff]", sel.includes(x.id) && "bg-[#f3f7ff]")}>
                    <td className="px-2 py-2">
                      <input type="checkbox" aria-label={`Select ${x.text}`} checked={sel.includes(x.id)} onChange={(e) => setSel(e.target.checked ? [...sel, x.id] : sel.filter((id) => id !== x.id))} className="h-4 w-4 accent-[#1a5cff]" />
                    </td>
                    <td className="px-2 py-2.5 font-bold text-[#0b1f8f]">{(page - 1) * per + i + 1}</td>
                    <td className="px-2 py-2.5">
                      <Link href={`/studio/assessments/questions/${x.id}`} className="line-clamp-2 font-medium leading-snug text-[#1f2d8f] hover:text-[#1a5cff] hover:underline">
                        {x.text}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap px-2 py-2">{x.type}</td>
                    <td className="px-2 py-2.5 text-center">
                      <span className={cn("inline-flex h-7 w-full max-w-[66px] items-center justify-center rounded-md border px-2 text-[12px] font-medium", PILL_DIFF[x.difficulty])}>{x.difficulty}</span>
                    </td>
                    <td className="whitespace-nowrap px-2 py-2">{x.topic}</td>
                    <td className="px-2 py-2 text-center">{x.usage}</td>
                    <td className="px-2 py-2.5 text-center">
                      <span className={cn("inline-flex h-7 w-full max-w-[88px] items-center justify-center whitespace-nowrap rounded-md border px-2 text-[12px] font-medium", PILL_STATUS[x.status])}>{x.status}</span>
                    </td>
                    <td className="whitespace-nowrap px-2 py-2.5">{fmtDate(x.updatedAt)}</td>
                    <td className="px-2 py-2">
                      <span className="flex items-center justify-center gap-1">
                        <Link href={`/studio/assessments/questions/${x.id}`} aria-label="View question" className="rounded p-1 text-[#1a3fb8] hover:bg-[#eef3fd]">
                          <Eye className="h-[18px] w-[18px] fill-[#1a3fb8] text-white" strokeWidth={2} />
                        </Link>
                        <Link href={`/studio/assessments/questions/${x.id}/edit`} aria-label="Edit question" className="rounded p-1 text-[#1a3fb8] hover:bg-[#eef3fd]">
                          <Pencil className="h-[17px] w-[17px] fill-[#1a3fb8]/20" strokeWidth={2.4} />
                        </Link>
                        <button type="button" aria-label="Duplicate question" onClick={() => run("question.duplicate", { questionId: x.id }, { success: "Question duplicated as a draft." })} className="rounded p-1 text-[#1a3fb8] hover:bg-[#eef3fd]">
                          <Copy className="h-[17px] w-[17px]" strokeWidth={2.4} />
                        </button>
                        <button type="button" aria-label="Delete question" onClick={() => setConfirm({ title: "Delete question?", body: `"${x.text}" will be removed from the bank.`, run: () => run("question.delete", { questionId: x.id }, { success: "Question deleted." }) })} className="p-1 text-rose-600 hover:bg-rose-50">
                          <Trash2 className="h-[17px] w-[17px] fill-rose-100" strokeWidth={2.4} />
                        </button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 && <p className={cn("py-8 text-center text-sm", MUTED)}>No questions match your filters.</p>}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-3 text-[13px] text-[#26407f]">
            <nav aria-label="Pagination" className="mr-auto flex items-center gap-2">
              <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)} className="flex h-9 w-9 items-center justify-center rounded-md bg-[#eef3fd] text-[#1a3fb8] hover:bg-[#e2eafc] disabled:opacity-40">
                <ChevronLeft className="h-4 w-4" strokeWidth={2.6} />
              </button>
              {Array.from({ length: pages }, (_, n) => n + 1)
                .filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 2 || (page <= 3 && n <= 5))
                .map((n, i, arr) => (
                  <span key={n} className="flex items-center gap-1.5">
                    {i > 0 && n - arr[i - 1] > 1 && <span className="px-1 text-sm font-bold text-[#0b1f8f]">…</span>}
                    <button
                      type="button"
                      aria-current={n === page ? "page" : undefined}
                      onClick={() => setPage(n)}
                      className={cn("h-9 min-w-9 rounded-md px-2 text-sm font-semibold", n === page ? "bg-[#1a5cff] text-white shadow-sm" : "bg-[#eef3fd] text-[#0b1f8f] hover:bg-[#e2eafc]")}
                    >
                      {n}
                    </button>
                  </span>
                ))}
              <button type="button" aria-label="Next page" disabled={page >= pages} onClick={() => setPage(page + 1)} className="flex h-9 w-9 items-center justify-center rounded-md bg-[#eef3fd] text-[#1a3fb8] hover:bg-[#e2eafc] disabled:opacity-40">
                <ChevronRight className="h-4 w-4" strokeWidth={2.6} />
              </button>
            </nav>
            <span>
              Showing {rows.length ? (page - 1) * per + 1 : 0}–{Math.min(page * per, rows.length)} of {rows.length} questions
            </span>
            <span className="flex items-center gap-2.5">
              Rows per page:
              <QSelect value={String(per)} onChange={(v) => setPer(Number(v))} options={["10", "20", "50"]} label="Rows per page" className="w-[72px]" />
            </span>
          </div>
        </section>

        <div className="flex flex-col gap-4">
          <Card title={<span className="text-[14.5px]">Question Type Breakdown</span>} icon={<PieChart className="fill-[#1a5cff] text-white" />} action={<button type="button" onClick={() => setModal("types")} className="whitespace-nowrap text-[12.5px] font-medium text-[#1a3fb8] hover:underline">View Details</button>}>
            <div className="flex items-center gap-4">
              <Donut size={100} stroke={15} segments={TYPES.map((t) => ({ value: questions.filter((x) => x.type === t).length, color: TYPE_COLORS[t] }))}>
                <span className="text-xl font-extrabold text-[#0b1f8f]">{questions.length}</span>
                <span className="text-[11px] text-[#0d1b52]">Questions</span>
              </Donut>
              <ul className="min-w-0 flex-1 space-y-1.5 text-[11.5px]">
                {TYPES.map((t) => {
                  const n = questions.filter((x) => x.type === t).length;
                  return (
                    <li key={t}>
                      <button type="button" onClick={() => setType(t)} className="flex w-full items-center gap-2 text-left text-[#0d1b52] hover:text-[#1a5cff]">
                        <span className="h-3 w-3 rounded-full" style={{ background: TYPE_COLORS[t] }} />
                        <span className="w-7 font-bold text-[#0b1f8f]">{n}</span>
                        <span className="whitespace-nowrap text-[#26407f]">
                          {t} ({Math.round((n / Math.max(1, questions.length)) * 100)}%)
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </Card>
          <Card title={<span className="text-[14.5px]">Topic Distribution</span>} icon={<BarChart3 className="text-[#1a5cff]" strokeWidth={2.8} />} action={<button type="button" onClick={() => setModal("topics")} className="whitespace-nowrap text-[12.5px] font-medium text-[#1a3fb8] hover:underline">View Details</button>}>
            <ul className="space-y-1.5">
              {topics.slice(0, 7).map(([t, n]) => (
                <li key={t}>
                  <button type="button" onClick={() => setTopic(t)} className="flex w-full items-center gap-2 text-left text-[12.5px] text-[#0d1b52]">
                    <span className="w-32 truncate">{t}</span>
                    <ProgressBar value={(n / (topics[0]?.[1] || 1)) * 100} className="h-2.5 flex-1" color="#3b82f6" />
                    <span className="w-6 text-right">{n}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
          <Card title="Recently Used Questions" icon={<ClipboardList className="fill-[#1a5cff] text-white" />} action={<ViewAll onClick={() => setModal("recent")} />}>
            <ul className="space-y-2">
              {recent.map((x) => (
                <li key={x.id}>
                  <Link href={`/studio/assessments/questions/${x.id}`} className="flex items-start gap-2 rounded-md p-1 hover:bg-[#f7f9fd]">
                    <FileText className="mt-0.5 h-4 w-4 flex-none text-[#1a5cff]" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] font-medium text-[#1a3fb8]">{x.text}</span>
                      <span className={cn("block text-[11px]", MUTED)}>
                        Used in {x.usage} exam{x.usage === 1 ? "" : "s"}
                      </span>
                    </span>
                    <span className="flex-none text-[11px] text-[#4b5a7a]">{ago(x.lastUsedAt!)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
          <Card title="Question Tags" icon={<Tag className="fill-[#1a5cff] text-white" />} action={<ViewAll onClick={() => setModal("tags")} />}>
            <div className="flex flex-wrap gap-1.5">
              {tags.slice(0, 13).map((t) => (
                <button key={t} type="button" onClick={() => setQ(t)} className="rounded-md bg-[#eef3fd] px-2.5 py-1 text-xs font-medium text-[#1a3fb8] hover:bg-[#e2eafc]">
                  {t}
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {modal === "import" && <ImportModal onClose={() => setModal(null)} />}
      {modal === "createExam" && <CreateExamModal courses={courses} defaultCourse={course.id} onClose={() => setModal(null)} />}
      {modal === "exams" && (
        <Modal title="Exams & Quizzes" onClose={() => setModal(null)} wide>
          <ul className="divide-y divide-[#eef2f8]">
            {exams.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center gap-3 py-2.5">
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-sm font-semibold", NAVY)}>{e.title}</span>
                  <span className={cn("block text-xs", MUTED)}>
                    {e.questionIds.length} questions • {courses.find((c) => c.id === e.courseId)?.title}
                  </span>
                </span>
                <Badge>{e.status}</Badge>
                <Link href={`/studio/assessments/exams/${e.id}`} className={cn(BTN_LIGHT, "h-8 text-xs")}>
                  Exam Builder
                </Link>
                <Link href={`/studio/assessments/exams/${e.id}/results`} className="text-xs font-medium text-[#1a5cff] hover:underline">
                  Results
                </Link>
              </li>
            ))}
          </ul>
          <p className={cn("mt-3 text-xs", MUTED)}>Plus {quizCount} published lesson quizzes inside your courses (edit them from the Course Builder).</p>
          <div className="mt-4 flex justify-end">
            <button type="button" onClick={() => setModal("createExam")} className={cn(BTN, "h-10")}>
              <Plus className="h-4 w-4" /> Create Exam
            </button>
          </div>
        </Modal>
      )}
      {modal === "types" && (
        <Modal title="Question types" onClose={() => setModal(null)}>
          <ul className="space-y-2">
            {TYPES.map((t) => {
              const list = questions.filter((x) => x.type === t);
              return (
                <li key={t} className="flex items-center justify-between rounded-lg bg-[#f5f8fd] p-2.5 text-sm">
                  <span className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full" style={{ background: TYPE_COLORS[t] }} /> {TYPE_LABEL[t]}
                  </span>
                  <span className={MUTED}>
                    {list.length} total • {list.filter((x) => x.status === "Approved").length} approved
                  </span>
                  <button type="button" onClick={() => { setType(t); setModal(null); }} className="text-xs font-medium text-[#1a5cff] hover:underline">
                    Show
                  </button>
                </li>
              );
            })}
          </ul>
        </Modal>
      )}
      {modal === "topics" && (
        <Modal title="Topics" onClose={() => setModal(null)}>
          <ul className="max-h-[60vh] space-y-1.5 overflow-y-auto">
            {topics.map(([t, n]) => (
              <li key={t}>
                <button type="button" onClick={() => { setTopic(t); setModal(null); }} className="flex w-full justify-between rounded-md px-2 py-1.5 text-sm text-[#0d1b52] hover:bg-[#f3f7ff]">
                  <span>{t}</span> <span className={MUTED}>{n} questions</span>
                </button>
              </li>
            ))}
          </ul>
        </Modal>
      )}
      {modal === "tags" && (
        <Modal title="All tags" onClose={() => setModal(null)}>
          <div className="flex flex-wrap gap-2">
            {tags.map((t) => (
              <button key={t} type="button" onClick={() => { setQ(t); setModal(null); }} className="rounded-md bg-[#eef3fd] px-2.5 py-1 text-xs font-medium text-[#1a3fb8] hover:bg-[#e2eafc]">
                {t}
              </button>
            ))}
          </div>
        </Modal>
      )}
      {modal === "recent" && (
        <Modal title="Recently used questions" onClose={() => setModal(null)} wide>
          <ul className="divide-y divide-[#eef2f8]">
            {[...questions].filter((x) => x.lastUsedAt).sort((a, b) => (b.lastUsedAt ?? "").localeCompare(a.lastUsedAt ?? "")).slice(0, 25).map((x) => (
              <li key={x.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <Link href={`/studio/assessments/questions/${x.id}`} className="text-[#1a3fb8] hover:underline">
                  {x.text}
                </Link>
                <span className={cn("flex-none text-xs", MUTED)}>{fmtDate(x.lastUsedAt!)}</span>
              </li>
            ))}
          </ul>
        </Modal>
      )}
      {addTo && <AddToExamModal exams={exams} questionIds={addTo} onClose={() => setAddTo(null)} onDone={() => setSel([])} />}
      {confirm && <ConfirmModal title={confirm.title} body={confirm.body} confirm="Delete" danger onConfirm={confirm.run} onClose={() => setConfirm(null)} />}
    </Studio>
  );
}

export function CreateExamModal({ courses, defaultCourse, onClose }: { courses: Pick<StudioCourse, "id" | "title">[]; defaultCourse: string; onClose: () => void }) {
  const { run, busy, router } = useStudio();
  const [title, setTitle] = useState("");
  const [courseId, setCourseId] = useState(defaultCourse);
  return (
    <Modal title="Create Exam" onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const res = await run<{ id: string }>("exam.create", { courseId, title }, { success: "Exam created.", refresh: false });
          if (res?.id) router.push(`/studio/assessments/exams/${res.id}`);
        }}
      >
        <Field label="Exam title" required>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required autoFocus className={INPUT} placeholder="e.g. Final Assessment" />
        </Field>
        <Field label="Course" required>
          <select value={courseId} onChange={(e) => setCourseId(e.target.value)} className={INPUT}>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </Field>
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} className={cn(BTN_LIGHT, "h-10")}>
            Cancel
          </button>
          <button type="submit" disabled={busy !== null} className={cn(BTN, "h-10")}>
            Create &amp; Open Builder
          </button>
        </div>
      </form>
    </Modal>
  );
}

function AddToExamModal({ exams, questionIds, onClose, onDone }: { exams: ExamLite[]; questionIds: string[]; onClose: () => void; onDone: () => void }) {
  const { run, busy } = useStudio();
  const [examId, setExamId] = useState(exams[0]?.id ?? "");
  return (
    <Modal title={`Add ${questionIds.length} question${questionIds.length === 1 ? "" : "s"} to an exam`} onClose={onClose}>
      {exams.length === 0 ? (
        <p className={cn("text-sm", MUTED)}>Create an exam first.</p>
      ) : (
        <>
          <Field label="Exam">
            <select value={examId} onChange={(e) => setExamId(e.target.value)} className={INPUT}>
              {exams.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.title}
                </option>
              ))}
            </select>
          </Field>
          <p className={cn("mt-2 text-xs", MUTED)}>Questions are added to the exam&apos;s last section at 5 marks each — adjust marks in the Exam Builder.</p>
          <div className="mt-4 flex justify-end gap-3">
            <button type="button" onClick={onClose} className={cn(BTN_LIGHT, "h-10")}>
              Cancel
            </button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={async () => {
                const exam = exams.find((e) => e.id === examId);
                const sectionId = exam?.sectionIds.at(-1);
                if (!sectionId) return;
                const out = await run<{ added: number }>("exam.addQuestions", { examId, sectionId, questionIds, marks: 5 }, { success: "Questions added to the exam." });
                if (out) {
                  onDone();
                  onClose();
                }
              }}
              className={cn(BTN, "h-10")}
            >
              Add to Exam
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}

function parseCsv(text: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim()));
}

function ImportModal({ onClose }: { onClose: () => void }) {
  const { run, busy, toast } = useStudio();
  const [result, setResult] = useState<{ added: number; errors: string[] } | null>(null);
  async function importFile() {
    const file = await pickFile(".csv,text/csv");
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return toast("CSV files must be under 2 MB.", "error");
    const rows = parseCsv(await file.text());
    if (rows.length < 2) return toast("The file has no question rows.", "error");
    const head = rows[0].map((h) => h.trim().toLowerCase());
    const col = (name: string) => head.indexOf(name);
    const items = rows.slice(1).map((r) => {
      const options = (r[col("options")] ?? "").split("|").map((s) => s.trim()).filter(Boolean);
      const correctText = (r[col("correct")] ?? "").split("|").map((s) => s.trim().toLowerCase());
      const typeRaw = (r[col("type")] ?? "MCQ").trim();
      const type = TYPES.find((t) => t.toLowerCase() === typeRaw.toLowerCase()) ?? "MCQ";
      const opts = type === "True/False" ? ["True", "False"] : options;
      return {
        title: r[col("title")] ?? "",
        text: r[col("question")] ?? "",
        type,
        topic: r[col("topic")] ?? "General",
        difficulty: ["Easy", "Medium", "Hard"].find((d) => d.toLowerCase() === (r[col("difficulty")] ?? "").trim().toLowerCase()) ?? "Medium",
        options: opts,
        correct: opts.map((o, i) => (correctText.includes(o.toLowerCase()) ? i : -1)).filter((i) => i >= 0),
        explanation: r[col("explanation")] ?? "",
        tags: (r[col("tags")] ?? "").split("|").map((s) => s.trim()).filter(Boolean),
      };
    });
    const res = await run<{ added: number; errors: string[] }>("question.import", { rows: items }, { success: undefined });
    if (res) {
      setResult(res);
      toast(`${res.added} questions imported as drafts.`);
    }
  }
  return (
    <Modal title="Import Questions" onClose={onClose}>
      <p className={cn("text-sm", MUTED)}>Upload a CSV file with columns: Title, Question, Type, Topic, Difficulty, Options (separated by |), Correct, Explanation, Tags. Imported questions are saved as drafts for review.</p>
      <a href="/api/trainer/files/question-template" download className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-[#1a5cff] hover:underline">
        <Download className="h-4 w-4" /> Download CSV template
      </a>
      <a href="/api/trainer/files/export-questions" download className="ml-4 mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-[#1a5cff] hover:underline">
        <Download className="h-4 w-4" /> Export question bank (CSV)
      </a>
      <button type="button" disabled={busy !== null} onClick={importFile} className="mt-4 flex w-full flex-col items-center rounded-lg border-2 border-dashed border-[#bcd0f7] py-8 text-sm font-semibold text-[#1a3fb8] hover:bg-[#f7f9fd]">
        <Upload className="mb-1 h-6 w-6" /> {busy ? "Importing…" : "Choose CSV file"}
      </button>
      {result && (
        <div className="mt-3 rounded-lg bg-[#f5f8fd] p-3 text-sm">
          <p className="font-semibold text-[#15803d]">{result.added} questions imported.</p>
          {result.errors.length > 0 && (
            <ul className="mt-1 max-h-32 list-disc overflow-y-auto pl-5 text-xs text-rose-600">
              {result.errors.slice(0, 20).map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Modal>
  );
}

/* ------------------------------------------------------------------ 21 · create / edit question */

function PreviewBtn({ on, toggle }: { on: boolean; toggle: () => void }) {
  return (
    <button type="button" onClick={toggle} aria-pressed={on} className="rounded-md border border-[#dbe5f7] bg-white px-3 py-1 text-[12.5px] font-semibold text-[#1a3fb8] hover:bg-[#eef3fd]">
      {on ? "Edit" : "Preview"}
    </button>
  );
}

export function QuestionForm({ question, topics }: { question: StudioQuestion | null; topics: string[] }) {
  const { run, upload, busy, toast, router } = useStudio();
  const [f, setF] = useState(() => ({
    type: question?.type ?? ("MCQ" as QuestionType),
    title: question?.title ?? "",
    text: question?.text ?? "",
    options: question?.options.length ? question.options : ["", "", "", ""],
    correct: question?.correct ?? [0],
    explanation: question?.explanation ?? "",
    topic: question?.topic ?? topics[0] ?? "HTML",
    difficulty: question?.difficulty ?? ("Easy" as StudioQuestion["difficulty"]),
    tags: question?.tags ?? [],
    inBank: question?.inBank ?? true,
    public: question?.public ?? false,
    randomize: question?.randomize ?? true,
    notes: question?.notes ?? "",
  }));
  const [tagInput, setTagInput] = useState("");
  const tagRef = useRef<HTMLInputElement>(null);
  const uploadInline = async () => {
    const file = await pickFile("image/png,image/jpeg,image/gif,image/webp");
    if (!file) return null;
    if (file.size > 5 * 1024 * 1024) {
      toast("Images must be 5 MB or smaller.", "error");
      return null;
    }
    const saved = await upload(file);
    return saved ? studioFileHref(saved.id, true) : null;
  };
  const [previewText, setPreviewText] = useState(false);
  const [previewExp, setPreviewExp] = useState(false);
  const [newTopic, setNewTopic] = useState(false);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const objective = f.type !== "Short Answer" && f.type !== "Essay";
  const multi = f.type === "Multiple Select";
  const options = f.type === "True/False" ? ["True", "False"] : f.options;
  const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

  function setType(t: QuestionType) {
    setF((x) => ({ ...x, type: t, correct: t === "Multiple Select" ? x.correct : x.correct.slice(0, 1).length ? [Math.min(x.correct[0], t === "True/False" ? 1 : 99)] : [0], options: t === "True/False" ? ["True", "False"] : x.options.length >= 2 && x.options.join("") !== "TrueFalse" ? x.options : ["", "", "", ""] }));
  }

  async function attachImage(i: number) {
    const file = await pickFile("image/png,image/jpeg,image/gif,image/webp");
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast("Images must be under 5 MB.", "error");
    const saved = await upload(file);
    if (saved) set("options", f.options.map((o, j) => (j === i ? `${o} [image: ${saved.name}]`.trim() : o)));
  }

  async function save(status: "Approved" | "Draft") {
    if (!f.text.trim()) return toast("Question text is required.", "error");
    if (objective && options.filter((o) => o.trim()).length < 2) return toast("Add at least two answer options.", "error");
    if (objective && !f.correct.length) return toast("Mark the correct answer.", "error");
    const cleanOptions = options.map((o) => o.trim());
    if (objective && f.correct.some((i) => !cleanOptions[i])) return toast("The correct answer can't be an empty option.", "error");
    const kept = cleanOptions.map((o, i) => ({ o, i })).filter((x) => x.o);
    const payload = { ...f, id: question?.id, status, options: kept.map((x) => x.o), correct: kept.map((x, j) => (f.correct.includes(x.i) ? j : -1)).filter((j) => j >= 0) };
    const res = await run<{ id: string }>("question.save", payload, { success: status === "Draft" ? "Question saved as draft." : "Question saved to the bank.", refresh: false });
    if (res?.id) {
      router.push(`/studio/assessments/questions/${res.id}`);
      router.refresh();
    }
  }

  const addTag = (raw: string) => {
    const t = raw.trim().replace(/,$/, "");
    if (!t || f.tags.includes(t)) return setTagInput("");
    if (f.tags.length >= 12) return toast("Up to 12 tags.", "error");
    set("tags", [...f.tags, t.slice(0, 30)]);
    setTagInput("");
  };

  return (
    <Studio>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-[14px] font-medium text-[#0d1b52]">
            Trainer / Instructor Studio <span aria-hidden="true">—</span> <span className="font-bold text-[#0b1f8f]">Screen 21</span>
          </p>
          <h1 className="mt-0.5 text-[30px] font-extrabold leading-tight text-[#0b1f8f]">{question ? "Edit Question" : "Create Question"}</h1>
          <p className="text-[17px] text-[#1f3a9f]">{question ? "Update this question in your question bank." : "Add a new question to your question bank."}</p>
        </div>
        <Link href={question ? `/studio/assessments/questions/${question.id}` : "/studio/assessments"} className={cn(BTN_LIGHT, "h-11 px-5 text-sm font-semibold")}>
          <ArrowLeft className="h-4 w-4" strokeWidth={2.6} /> {question ? "Back to Question" : "Back to Question Bank"}
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <section className={cn(SCARD, "p-5")}>
          <h2 className="text-[18px] font-bold text-[#0b1433]">Question Information</h2>
          <Field label={<span className="text-[14px] font-semibold text-[#0b1433]">Question Type</span>} required className="mt-4 max-w-[340px]">
            <span className="relative block">
              <select value={f.type} onChange={(e) => setType(e.target.value as QuestionType)} className={inputCls("h-11 appearance-none pr-9 text-[13.5px]")}>
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {TYPE_LABEL[t]}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0b1f8f]" strokeWidth={2.6} />
            </span>
          </Field>
          <Field label={<span className="text-[14px] font-semibold text-[#0b1433]">Question Title (Optional)</span>} className="mt-4">
            <input value={f.title} onChange={(e) => set("title", e.target.value)} maxLength={120} placeholder="E.g. Variables in Python" className={inputCls("h-11 text-[13.5px]")} />
          </Field>
          <div className="mt-4">
            <span className="mb-1.5 block text-[14px] font-semibold text-[#0b1433]">
              Question Text <span className="text-rose-500">*</span>
            </span>
            <RichText
              bare
              previewing={previewText}
              onUploadImage={uploadInline}
              toolbarEnd={<PreviewBtn on={previewText} toggle={() => setPreviewText((v) => !v)} />}
              value={f.text}
              onChange={(v) => set("text", v)}
              max={2000}
              rows={3}
              label="Question text"
              placeholder="Which of the following is the correct way to declare a variable in Python?"
            />
            <span className="mt-2 block text-[12.5px] text-[#4b5a7a]">Word count: {words(f.text)}</span>
          </div>

          {objective ? (
            <div className="mt-4">
              <span className="mb-2 block text-[14px] font-semibold text-[#0b1433]">
                Answer Options <span className="text-rose-500">*</span> {multi && <span className={cn("font-normal", MUTED)}>(tick every correct answer)</span>}
              </span>
              <ul className="space-y-2.5">
                {options.map((o, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <input
                      type={multi ? "checkbox" : "radio"}
                      name="correct"
                      checked={f.correct.includes(i)}
                      onChange={(e) => set("correct", multi ? (e.target.checked ? [...f.correct, i] : f.correct.filter((x) => x !== i)) : [i])}
                      aria-label={`Mark option ${String.fromCharCode(65 + i)} correct`}
                      className="h-5 w-5 accent-[#1a5cff]"
                    />
                    <span className="w-7 pl-1 text-[14px] font-semibold text-[#0b1433]">{String.fromCharCode(65 + i)}.</span>
                    <span className="relative flex-1">
                      <input value={o} onChange={(e) => set("options", f.options.map((x, j) => (j === i ? e.target.value : x)))} readOnly={f.type === "True/False"} maxLength={300} aria-label={`Option ${String.fromCharCode(65 + i)}`} className={inputCls("h-11 pr-11 text-[13.5px]")} />
                      {f.type !== "True/False" && (
                        <button type="button" aria-label={`Attach image to option ${String.fromCharCode(65 + i)}`} onClick={() => attachImage(i)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#26407f] hover:text-[#1a5cff]">
                          <ImageIcon className="h-[18px] w-[18px]" />
                        </button>
                      )}
                    </span>
                    {f.type !== "True/False" && (
                      <button
                        type="button"
                        aria-label={`Remove option ${String.fromCharCode(65 + i)}`}
                        disabled={options.length <= 2}
                        onClick={() => setF((x) => ({ ...x, options: x.options.filter((_, j) => j !== i), correct: x.correct.filter((c) => c !== i).map((c) => (c > i ? c - 1 : c)) }))}
                        className="px-2 text-[#26407f] hover:text-rose-600 disabled:opacity-30"
                      >
                        <Trash2 className="h-[18px] w-[18px]" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              {f.type !== "True/False" && (
                <button type="button" disabled={options.length >= 10} onClick={() => set("options", [...f.options, ""])} className={cn(BTN_LIGHT, "mt-4 h-11 px-5 text-sm font-semibold")}>
                  <Plus className="h-4 w-4" strokeWidth={2.6} /> Add Option
                </button>
              )}
            </div>
          ) : (
            <p className="mt-3 rounded-lg bg-[#f5f8fd] p-3 text-[13px] text-[#26407f]">{f.type} questions are graded manually. Use the explanation below as the model answer / grading guide.</p>
          )}

          <div className="mt-5">
            <span className="mb-1.5 block text-[14px] font-semibold text-[#0b1433]">{objective ? "Explanation (Optional)" : "Model Answer / Grading Guide"}</span>
            <RichText
              bare
              previewing={previewExp}
              onUploadImage={uploadInline}
              toolbarEnd={<PreviewBtn on={previewExp} toggle={() => setPreviewExp((v) => !v)} />}
              value={f.explanation}
              onChange={(v) => set("explanation", v)}
              max={2000}
              rows={3}
              label="Explanation"
              placeholder="In Python, variables are declared by simply assigning a value using the = operator."
            />
            <span className="mt-2 block text-[12.5px] text-[#4b5a7a]">Word count: {words(f.explanation)}</span>
          </div>
        </section>

        <div className="flex flex-col gap-4">
          <section className={cn(SCARD, "p-5")}>
            <h2 className="text-[18px] font-bold text-[#0b1433]">Question Settings</h2>
            <Field label={<span className="text-[14px] font-semibold text-[#0b1433]">Subject/Topic</span>} required className="mt-4">
              {newTopic ? (
                <span className="flex gap-2">
                  <input autoFocus value={f.topic} onChange={(e) => set("topic", e.target.value)} maxLength={60} className={INPUT} placeholder="New topic name" />
                  <button type="button" onClick={() => setNewTopic(false)} className={cn(BTN_LIGHT, "h-10 text-xs")}>
                    Done
                  </button>
                </span>
              ) : (
                <span className="relative block">
                  <select value={f.topic} onChange={(e) => (e.target.value === "__new" ? (set("topic", ""), setNewTopic(true)) : set("topic", e.target.value))} className={inputCls("h-11 appearance-none pr-9 text-[13.5px]")}>
                    {Array.from(new Set([...topics, f.topic])).filter(Boolean).map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                    <option value="__new">+ Add new topic…</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0b1f8f]" strokeWidth={2.6} />
                </span>
              )}
            </Field>
            <Field label={<span className="text-[14px] font-semibold text-[#0b1433]">Difficulty Level</span>} required className="mt-4">
              <span className="relative block">
                <span className={cn("pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full", f.difficulty === "Easy" ? "bg-[#16a34a]" : f.difficulty === "Medium" ? "bg-[#f59e0b]" : "bg-[#dc2626]")} />
                <select value={f.difficulty} onChange={(e) => set("difficulty", e.target.value as StudioQuestion["difficulty"])} className={inputCls("h-11 appearance-none pl-9 pr-9 text-[13.5px]")}>
                  <option>Easy</option>
                  <option>Medium</option>
                  <option>Hard</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0b1f8f]" strokeWidth={2.6} />
              </span>
            </Field>
            <div className="mt-4">
              <span className="mb-1.5 block text-[14px] font-semibold text-[#0b1433]">Tags (Optional)</span>
              <div onClick={() => tagRef.current?.focus()} className="relative flex min-h-11 cursor-text flex-wrap items-center gap-2 rounded-md border border-[#cfd8e8] py-1.5 pl-2 pr-9 focus-within:border-[#1a5cff] focus-within:ring-2 focus-within:ring-[#1a5cff]/20">
                {f.tags.map((t) => (
                  <span key={t} className="inline-flex h-7 items-center gap-1.5 rounded-md bg-[#e6eeff] px-2.5 text-[13px] font-medium text-[#1a3fb8]">
                    {t}
                    <button type="button" aria-label={`Remove ${t}`} onClick={() => set("tags", f.tags.filter((x) => x !== t))} className="text-[#1a3fb8] hover:text-rose-600">
                      <X className="h-3.5 w-3.5" strokeWidth={2.6} />
                    </button>
                  </span>
                ))}
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0b1f8f]" strokeWidth={2.6} />
                <input
                  ref={tagRef}
                  value={tagInput}
                  onChange={(e) => (e.target.value.endsWith(",") ? addTag(e.target.value) : setTagInput(e.target.value))}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addTag(tagInput);
                    }
                  }}
                  onBlur={() => addTag(tagInput)}
                  placeholder={f.tags.length ? "" : "Add a tag and press Enter"}
                  aria-label="Add tag"
                  className="w-10 min-w-[40px] flex-1 border-0 bg-transparent p-1 text-[13px] text-[#0b1433] placeholder:text-[#8190ad] focus:outline-none"
                />
              </div>
            </div>
            {(
              [
                ["inBank", "Add to Question Bank", "Save this question for future use"],
                ["public", "Make it Public", "Allow other instructors to use"],
                ["randomize", "Randomize Options", "Shuffle answer options for each attempt"],
              ] as const
            ).map(([k, t, s]) => (
              <div key={k} className="mt-5 flex items-center justify-between gap-3">
                <span>
                  <span className="block text-[14px] font-semibold text-[#0b1433]">{t}</span>
                  <span className="mt-0.5 block text-[13px] text-[#26407f]">{s}</span>
                </span>
                <Toggle checked={f[k]} onChange={(v) => set(k, v)} label={t} />
              </div>
            ))}
          </section>

          <section className={cn(SCARD, "p-5")}>
            <h2 className="text-[18px] font-bold text-[#0b1433]">Preview</h2>
            <RichTextView text={f.text || "Your question will appear here."} className="mt-2.5 text-[13.5px] text-[#0b1433]" />
            {objective && (
              <ul className="mt-4 space-y-3.5">
                {options.map((o, i) => (
                  <li key={i} className="flex items-center gap-3 text-[13.5px] text-[#0b1433]">
                    <span className={cn("flex h-5 w-5 items-center justify-center border-2", multi ? "rounded" : "rounded-full", f.correct.includes(i) ? "border-[#1a5cff]" : "border-[#cfd8e8]")}>{f.correct.includes(i) && <span className={cn("h-2.5 w-2.5 bg-[#1a5cff]", multi ? "rounded-sm" : "rounded-full")} />}</span>
                    <span className="w-5 font-semibold">{String.fromCharCode(65 + i)}.</span>
                    {o || <span className={MUTED}>Option {String.fromCharCode(65 + i)}</span>}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-6 flex flex-wrap gap-2.5 border-t border-[#eef2f8] pt-5">
              <Link href={question ? `/studio/assessments/questions/${question.id}` : "/studio/assessments"} className={cn(BTN_LIGHT, "h-12 whitespace-nowrap px-6 font-semibold")}>
                Cancel
              </Link>
              <button type="button" disabled={busy !== null} onClick={() => save("Draft")} className={cn(BTN_LIGHT, "h-12 flex-1 whitespace-nowrap px-4 font-semibold")}>
                Save as Draft
              </button>
              <button type="button" disabled={busy !== null} onClick={() => save("Approved")} className={cn(BTN, "h-12 flex-1 whitespace-nowrap px-4 font-semibold")}>
                Save Question
              </button>
            </div>
          </section>
        </div>
      </div>
    </Studio>
  );
}

/* ------------------------------------------------------------------ 22 · details */

const SAMPLE_USAGE: [string, "Quiz" | "Exam"][] = [
  ["Web Development Quiz 1", "Quiz"],
  ["Midterm Mock Test", "Exam"],
  ["HTML Basics Practice", "Quiz"],
  ["Final Exam (Web Development)", "Exam"],
  ["Chapter 1 Assessment", "Quiz"],
  ["Weekly Review Quiz", "Quiz"],
  ["Placement Test", "Exam"],
  ["Frontend Fundamentals Check", "Quiz"],
  ["Bootcamp Entrance Exam", "Exam"],
  ["HTML Refresher", "Quiz"],
  ["Module 2 Quiz", "Quiz"],
  ["Semester Final", "Exam"],
];

export function QuestionDetails({ question: x, exams, trainerName }: { question: StudioQuestion; exams: ExamLite[]; trainerName: string }) {
  const { run, router } = useStudio();
  const [tab, setTab] = useState<"preview" | "usage" | "history">("preview");
  const [modal, setModal] = useState<null | "analytics" | { usage: string } | "add">(null);
  const [confirm, setConfirm] = useState(false);
  const realExams = exams.filter((e) => e.questionIds.includes(x.id));
  const usage = [
    ...realExams.map((e) => ({ title: e.title, type: "Exam" as const, status: e.status, at: x.lastUsedAt ?? x.updatedAt, href: `/studio/assessments/exams/${e.id}` })),
    ...SAMPLE_USAGE.slice(0, Math.max(0, x.usage - realExams.length)).map(([title, type], i) => ({ title, type, status: "Published", at: new Date(new Date(x.lastUsedAt ?? x.updatedAt).getTime() - i * 2 * 86_400_000).toISOString(), href: undefined })),
  ];
  const objective = x.type !== "Short Answer" && x.type !== "Essay";

  const usageTable = (all: boolean) => (
    <div className="overflow-x-auto rounded-lg border border-[#e3e9f5]">
      <table className="w-full min-w-[560px] border-collapse text-left text-[12.5px] text-[#0b1433] [&_td+td]:border-l [&_td+td]:border-[#eef2f8]">
        <thead>
          <tr className="border-b border-[#e3e9f5] bg-[#eef3fd] font-semibold text-[#0b1433]">
            <th className="w-9 px-3 py-2">#</th>
            <th className="px-3 py-2">Assessment Title</th>
            <th className="w-[74px] px-3 py-2">Type</th>
            <th className="w-[100px] px-3 py-2">Status</th>
            <th className="w-[112px] px-3 py-2">Used On</th>
            <th className="w-[68px] px-3 py-2 text-center">Actions</th>
          </tr>
        </thead>
        <tbody>
          {usage.slice(0, all ? 50 : 5).map((u, i) => (
            <tr key={`${u.title}-${i}`} className="border-b border-[#eef2f8] last:border-b-0 hover:bg-[#fafcff]">
              <td className="px-3 py-1.5">{i + 1}</td>
              <td className="px-3 py-1.5">{u.title}</td>
              <td className="px-3 py-1.5 text-[#4b5a7a]">{u.type}</td>
              <td className="px-3 py-1.5">
                <span className={cn("inline-flex h-6 items-center rounded px-2 text-[11.5px] font-medium", u.status === "Published" ? "bg-[#dcf5e5] text-[#15803d]" : "bg-[#eceff4] text-[#4b5563]")}>{u.status}</span>
              </td>
              <td className="whitespace-nowrap px-3 py-1.5">{fmtDate(u.at)}</td>
              <td className="px-3 py-1.5 text-center">
                {u.href ? (
                  <Link href={u.href} aria-label={`Open ${u.title}`} className="inline-flex rounded p-1 text-[#1a3fb8] hover:bg-[#eef3fd]">
                    <Eye className="h-[17px] w-[17px] fill-[#1a3fb8] text-white" strokeWidth={2} />
                  </Link>
                ) : (
                  <button type="button" aria-label={`View ${u.title}`} onClick={() => setModal({ usage: u.title })} className="inline-flex rounded p-1 text-[#1a3fb8] hover:bg-[#eef3fd]">
                    <Eye className="h-[17px] w-[17px] fill-[#1a3fb8] text-white" strokeWidth={2} />
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {usage.length === 0 && <p className={cn("py-6 text-center text-sm", MUTED)}>This question hasn&apos;t been used in any assessment yet.</p>}
    </div>
  );
  const H = "text-[17px] font-bold text-[#0b2fc0]";
  const box = "flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-[#eaf1fe] text-[#1a5cff]";
  const dot = (d: StudioQuestion["difficulty"]) => (d === "Easy" ? "bg-[#16a34a]" : d === "Medium" ? "bg-[#f59e0b]" : "bg-[#dc2626]");
  const pill = { Easy: "bg-[#dcf5e5] text-[#15803d]", Medium: "bg-[#ffedc7] text-[#d97706]", Hard: "bg-[#fddcdc] text-[#dc2626]" }[x.difficulty];
  const statusPill: Record<string, string> = { Approved: "bg-[#dcf5e5] text-[#15803d]", Draft: "bg-[#ffedc7] text-[#d97706]", "In Review": "bg-[#d9e7ff] text-[#1a3fb8]", Archived: "bg-[#eceff4] text-[#4b5563]" };
  const activityIcon = {
    approved: <CheckCircle2 className="h-6 w-6 fill-[#16a34a] text-white" />,
    edited: <Pencil className="h-5 w-5 fill-[#1a3fb8]/15 text-[#1a3fb8]" strokeWidth={2.4} />,
    duplicated: <Copy className="h-5 w-5 text-[#1a3fb8]" strokeWidth={2.4} />,
    imported: <Upload className="h-5 w-5 text-[#1a3fb8]" strokeWidth={2.4} />,
    created: <Plus className="h-5 w-5 text-[#1a3fb8]" strokeWidth={2.6} />,
  };

  return (
    <Studio>
      <StudioHero title="Question Bank Details" screen="Screen 22" subtitle="View detailed information, preview, and manage this question." tagline={["Question Details"]} />
      <section className={cn(SCARD, "flex flex-col gap-4 p-4 lg:flex-row lg:items-start")}>
        <span className="flex h-[68px] w-[68px] flex-none items-center justify-center rounded-xl bg-[#e6eeff] text-[#1a5cff]">
          <FileText className="h-9 w-9 fill-[#1a5cff] text-white" strokeWidth={1.6} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2 className="pt-1 text-[22px] font-extrabold tracking-[-0.01em] text-[#1a2be0]">{x.text}</h2>
            <div className="flex gap-2.5">
              <Link href="/studio/assessments" className={cn(BTN_LIGHT, "h-11 px-5 text-sm font-semibold text-[#0b1f8f]")}>
                <ArrowLeft className="h-4 w-4" strokeWidth={2.6} /> Back to Question Bank
              </Link>
              <Link href={`/studio/assessments/questions/${x.id}/edit`} className={cn(BTN, "h-11 px-6 text-sm font-semibold")}>
                <Pencil className="h-4 w-4" strokeWidth={2.4} /> Edit Question
              </Link>
              <ActionMenu
                trigger={<span className="flex h-11 w-11 items-center justify-center rounded-md border border-[#d5e1f7] bg-white text-lg font-bold text-[#1a3fb8] hover:bg-[#f3f7ff]">•••</span>}
                items={[
                  {
                    label: "Duplicate Question",
                    onClick: async () => {
                      const res = await run<{ id: string }>("question.duplicate", { questionId: x.id }, { success: "Question duplicated as a draft.", refresh: false });
                      if (res?.id) router.push(`/studio/assessments/questions/${res.id}`);
                    },
                  },
                  { label: "Add to Exam", onClick: () => setModal("add") },
                  ...(x.status !== "Approved" ? [{ label: "Approve Question", onClick: () => run("question.update", { questionId: x.id, status: "Approved" }, { success: "Question approved." }) }] : []),
                  ...(x.status !== "In Review" ? [{ label: "Send for Review", onClick: () => run("question.update", { questionId: x.id, status: "In Review" }, { success: "Question sent for review." }) }] : []),
                  x.status === "Archived" ? { label: "Restore to Draft", onClick: () => run("question.update", { questionId: x.id, status: "Draft" }, { success: "Question restored." }) } : { label: "Archive Question", onClick: () => run("question.update", { questionId: x.id, status: "Archived" }, { success: "Question archived." }) },
                  { label: "Delete Question", danger: true, onClick: () => setConfirm(true) },
                ]}
              />
            </div>
          </div>
          <div className="mt-3.5 flex flex-wrap items-center gap-y-3 text-[13.5px] text-[#0b1f8f] [&>*]:flex-auto [&>*]:whitespace-nowrap [&>*]:px-3.5 [&>*:last-child]:pr-0 [&>*+*]:border-l [&>*+*]:border-[#e3e9f5] [&>*:first-child]:pl-0">
            <span className="flex items-center gap-2.5">
              <span className={box}>
                <FileCheck2 className="h-5 w-5" strokeWidth={2.4} />
              </span>
              <span>
                <span className="block font-medium leading-tight">{x.type}</span>
                <span className="mt-0.5 block text-[12.5px] text-[#3450a8]">Question Type</span>
              </span>
            </span>
            <span className="flex items-center gap-2.5">
              <span className={cn("inline-flex h-9 min-w-[64px] items-center justify-center rounded-md px-4 text-[14px] font-medium", pill)}>{x.difficulty}</span>
              <span><span className="block font-medium leading-tight">{x.difficulty}</span><span className="mt-0.5 block text-[12.5px] text-[#3450a8]">Difficulty</span></span>
            </span>
            <span className="flex items-center gap-2.5">
              <span className={box}>
                <BookOpen className="h-5 w-5" strokeWidth={2.2} />
              </span>
              <span>
                <span className="block font-medium leading-tight">{x.topic}</span>
                <span className="mt-0.5 block text-[12.5px] text-[#3450a8]">Topic</span>
              </span>
            </span>
            <span className="flex flex-col items-center gap-1">
              <span className={cn("inline-flex h-9 items-center gap-2 rounded-md px-5 text-[14px] font-medium", statusPill[x.status] ?? statusPill.Archived)}>
                <ShieldCheck className="h-4 w-4 fill-current text-current [&>path:last-child]:stroke-white" /> {x.status}
              </span>
              <span className="text-[12.5px] text-[#3450a8]">Status</span>
            </span>
            <span className="flex items-center gap-2.5">
              <span className={box}>
                <svg viewBox="0 0 20 20" className="h-5 w-5 fill-[#1a5cff]" aria-hidden="true"><rect x="2" y="10" width="4.2" height="8" rx="1" /><rect x="7.9" y="6" width="4.2" height="12" rx="1" /><rect x="13.8" y="2" width="4.2" height="16" rx="1" /></svg>
              </span>
              <span>
                <span className="block font-medium leading-tight">{x.usage}</span>
                <span className="mt-0.5 block text-[12.5px] text-[#3450a8]">Usage in Exams</span>
              </span>
            </span>
            <span className="flex items-center gap-2.5">
              <span className={box}>
                <CalendarDays className="h-5 w-5 fill-[#1a5cff] text-[#1a5cff] [&>path]:stroke-white [&>path]:[stroke-width:2.6]" strokeWidth={2} />
              </span>
              <span>
                <span className="block font-medium leading-tight">{fmtDate(x.updatedAt)}</span>
                <span className="mt-0.5 block text-[12.5px] text-[#3450a8]">Last Updated</span>
              </span>
            </span>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className={cn(SCARD, "min-w-0 overflow-hidden")}>
          <div role="tablist" className="flex border-b border-[#e3e9f5] px-2">
            {(
              [
                ["preview", "Preview"],
                ["usage", `Usage (${usage.length})`],
                ["history", `Version History (${x.history.length})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={cn("-mb-px border-b-[3px] px-6 py-3.5 text-[14px] transition-colors", tab === id ? "border-[#1a5cff] font-bold text-[#0b1f8f]" : "border-transparent font-medium text-[#0b1433] hover:text-[#1a5cff]")}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="p-3">
            {tab === "preview" && (
              <>
                <div className="rounded-xl border border-[#e3e9f5] p-3.5">
                  <h3 className={H}>Question Preview</h3>
                  <RichTextView text={x.text} className="mt-1.5 text-[15.5px] text-[#0b1433]" />
                  {objective ? (
                    <ul className="mt-3 space-y-2.5">
                      {x.options.map((o, i) => {
                        const ok = x.correct.includes(i);
                        return (
                          <li key={i} className={cn("flex items-center gap-4 rounded-lg border px-4 py-2.5 text-[14px]", ok ? "border-[#86d9a6] bg-[#eefaf2]" : "border-[#e3e9f5]")}>
                            <span className={cn("flex h-[18px] w-[18px] flex-none items-center justify-center rounded-full border-2", ok ? "border-[#1a5cff]" : "border-[#b8c4da]")}>{ok && <span className="h-2 w-2 rounded-full bg-[#1a5cff]" />}</span>
                            <span className="w-6 font-semibold text-[#0b1433]">{String.fromCharCode(65 + i)}.</span>
                            <span className="flex-1 text-[#0b1433]">{o}</span>
                            {ok && (
                              <span className="flex items-center gap-1.5 rounded-md bg-[#dcf5e5] px-2.5 py-1 text-[12px] font-medium text-[#15803d]">
                                <CheckCircle2 className="h-4 w-4 fill-[#16a34a] text-white" /> Correct Answer
                              </span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="mt-3 rounded-lg bg-[#f3f7fe] p-3 text-sm text-[#26407f]">Learners answer in their own words. This question is graded manually.</p>
                  )}
                  {x.explanation && (
                    <div className="mt-4 flex gap-3.5 rounded-lg border border-[#e6edf9] bg-[#f3f7fe] p-4">
                      <BookOpen className="h-6 w-6 flex-none fill-[#1a3fb8] text-[#1a3fb8]" strokeWidth={1.8} />
                      <div>
                        <p className="text-[15px] font-bold text-[#0b2fc0]">{objective ? "Explanation" : "Model Answer"}</p>
                        <RichTextView text={x.explanation} className="mt-1 text-[13.5px] leading-relaxed text-[#26407f]" />
                      </div>
                    </div>
                  )}
                  {x.notes && (
                    <div className="mt-3 flex gap-3.5 rounded-lg border border-[#e6edf9] bg-[#f3f7fe] p-4">
                      <FileText className="h-6 w-6 flex-none fill-[#1a3fb8] text-white" strokeWidth={1.6} />
                      <div>
                        <p className="text-[15px] font-bold text-[#0b2fc0]">Notes for Instructors</p>
                        <p className="mt-1 text-[13.5px] leading-relaxed text-[#26407f]">{x.notes}</p>
                      </div>
                    </div>
                  )}
                </div>
                <div className="mt-3 rounded-xl border border-[#e3e9f5] p-3.5">
                  <div className="mb-2.5 flex items-center justify-between">
                    <h3 className={H}>Used In ({usage.length} Exams/Quizzes)</h3>
                    <button type="button" onClick={() => setTab("usage")} className="text-[13px] font-medium text-[#1a3fb8] hover:underline">
                      View All
                    </button>
                  </div>
                  {usageTable(false)}
                </div>
              </>
            )}
            {tab === "usage" && <div className="p-1">{usageTable(true)}</div>}
            {tab === "history" && (
              <ol className="space-y-3 p-2">
                {x.history.map((h, i) => (
                  <li key={`${h.at}-${i}`} className="flex items-start gap-3">
                    <span className="flex h-6 w-6 flex-none items-center justify-center">{activityIcon[h.icon]}</span>
                    <span className="flex-1">
                      <span className="block text-[14px] font-medium text-[#0b1433]">{h.text}</span>
                      <span className="block text-[12.5px] text-[#4b5a7a]">by {trainerName}</span>
                    </span>
                    <span className="text-[12.5px] text-[#4b5a7a]">{fmtDateTime(h.at)}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>

        <div className="flex flex-col gap-4">
          <section className={cn(SCARD, "p-4")}>
            <h2 className={H}>Question Details</h2>
            <dl className="mt-3 space-y-3 text-[13px]">
              {[
                [<BookOpen key="i" className="h-[18px] w-[18px] fill-[#1a3fb8]" strokeWidth={1.8} />, "Subject/Topic", x.topic],
                [<BarChart3 key="i" className="h-[18px] w-[18px]" strokeWidth={3} />, "Difficulty Level", <span key="v" className="flex items-center gap-2"><span className={cn("h-3 w-3 rounded-full", dot(x.difficulty))} /> {x.difficulty}</span>],
                [<FileText key="i" className="h-[18px] w-[18px] fill-[#1a3fb8] text-white" strokeWidth={1.8} />, "Question Type", TYPE_LABEL[x.type]],
                [<Tag key="i" className="h-[18px] w-[18px] fill-[#1a3fb8] text-white" strokeWidth={1.8} />, "Tags", <span key="v" className="flex flex-wrap gap-1">{x.tags.map((t) => <span key={t} className="whitespace-nowrap rounded-md border border-[#d6e2fa] bg-[#eef3fd] px-1.5 py-0.5 text-[11px] font-medium text-[#0b1f8f]">{t}</span>)}</span>],
                [<Eye key="i" className="h-[18px] w-[18px] fill-[#1a3fb8] text-white" strokeWidth={2} />, "Visibility", x.status === "Archived" ? "Archived" : x.public ? "Public (all instructors)" : "Available for use"],
              ].map(([icon, k, v], i) => (
                <div key={i} className="flex items-center gap-2.5">
                  <span className="flex w-5 flex-none justify-center text-[#1a3fb8]">{icon}</span>
                  <dt className="w-[122px] flex-none whitespace-nowrap text-[13px] text-[#26407f]">{k}</dt>
                  <dd className="min-w-0 flex-1 font-medium text-[#0b1433]">{v}</dd>
                </div>
              ))}
              <div className="flex items-center gap-2.5">
                <span className="flex w-5 flex-none justify-center text-[#1a3fb8]">
                  <Shuffle className="h-[18px] w-[18px]" strokeWidth={2.6} />
                </span>
                <dt className="w-[122px] flex-none whitespace-nowrap text-[13px] text-[#26407f]">Randomize Options</dt>
                <dd className="flex flex-1 items-center justify-between">
                  <span className="flex items-center gap-2 font-medium text-[#0b1433]">
                    <span className={cn("h-3 w-3 rounded-full", x.randomize ? "bg-[#16a34a]" : "bg-[#94a3b8]")} /> {x.randomize ? "Enabled" : "Disabled"}
                  </span>
                  <Toggle checked={x.randomize} onChange={(v) => run("question.update", { questionId: x.id, randomize: v }, { success: v ? "Options will be shuffled." : "Option shuffling turned off." })} label="Randomize options" />
                </dd>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="flex w-5 flex-none justify-center text-[#1a3fb8]">
                  <User className="h-[18px] w-[18px] fill-[#1a3fb8]" strokeWidth={2} />
                </span>
                <dt className="w-[122px] flex-none whitespace-nowrap text-[13px] text-[#26407f]">Created By</dt>
                <dd className="flex-1 font-medium text-[#0b1433]">{trainerName}</dd>
                <span className="text-[12.5px] text-[#4b5a7a]">{fmtDateTime(x.createdAt)}</span>
              </div>
            </dl>
          </section>
          <section className={cn(SCARD, "p-4")}>
            <div className="flex items-center justify-between">
              <h2 className={H}>Usage Analytics</h2>
              <button type="button" onClick={() => setModal("analytics")} className="text-[13px] font-medium text-[#1a3fb8] hover:underline">
                View Details
              </button>
            </div>
            <ul className="mt-3 space-y-3 text-[13.5px]">
              {[
                { icon: <ClipboardList className="h-5 w-5 text-[#1a3fb8]" strokeWidth={2.4} />, l: "Used in Exams/Quizzes", v: String(x.usage) },
                { icon: <SquareCheck className="h-5 w-5 fill-[#16a34a] text-white" strokeWidth={2.4} />, l: "Correct Response Rate", v: `${x.stats.correctRate}%`, bar: x.stats.correctRate, color: "#16a34a" },
                { icon: <Clock3 className="h-5 w-5 fill-[#1a3fb8] text-white" strokeWidth={2.2} />, l: "Average Time to Answer", v: `${x.stats.avgTime} seconds`, bar: Math.min(100, (x.stats.avgTime / 60) * 100), color: "#3b82f6" },
                { icon: <Clock3 className="h-5 w-5 fill-[#1a3fb8] text-white" strokeWidth={2.2} />, l: "Times Attempted (Total)", v: String(x.stats.attempts), bar: Math.min(100, (x.stats.attempts / 400) * 100), color: "#3b82f6" },
              ].map((m) => (
                <li key={m.l} className="flex items-center gap-3">
                  <span className="flex w-5 flex-none justify-center">{m.icon}</span>
                  <span className="w-[152px] flex-none whitespace-nowrap text-[13px] text-[#26407f]">{m.l}</span>
                  <span className="w-[78px] flex-none whitespace-nowrap text-[13.5px] font-bold text-[#0b1433]">{m.v}</span>
                  {m.bar !== undefined && <ProgressBar value={m.bar} className="h-3 flex-1" color={m.color} />}
                </li>
              ))}
            </ul>
          </section>
          <section className={cn(SCARD, "p-4")}>
            <div className="flex items-center justify-between">
              <h2 className={H}>Recent Activity</h2>
              <button type="button" onClick={() => setTab("history")} className="text-[13px] font-medium text-[#1a3fb8] hover:underline">
                View All
              </button>
            </div>
            <ol className="relative mt-3 space-y-3.5 before:absolute before:bottom-3 before:left-[3.5px] before:top-3 before:w-px before:bg-[#dbe5f7]">
              {x.history.slice(0, 4).map((h, i) => (
                <li key={`${h.at}-${i}`} className="relative flex items-start gap-4">
                  <span className="mt-2 h-2 w-2 flex-none rounded-full bg-[#1a5cff] ring-4 ring-white" />
                  <span className="flex h-7 w-7 flex-none items-center justify-center">{activityIcon[h.icon]}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13.5px] font-medium text-[#0b1433]">{h.text}</span>
                    <span className="block text-[12.5px] text-[#4b5a7a]">by {trainerName}</span>
                  </span>
                  <span className="whitespace-nowrap text-[12.5px] text-[#4b5a7a]">{fmtDateTime(h.at)}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>

      {modal === "analytics" && (
        <Modal title="Usage analytics" onClose={() => setModal(null)}>
          <dl className="space-y-2 text-sm">
            {[
              ["Times attempted", x.stats.attempts],
              ["Correct responses", `${Math.round((x.stats.attempts * x.stats.correctRate) / 100)} (${x.stats.correctRate}%)`],
              ["Incorrect responses", `${x.stats.attempts - Math.round((x.stats.attempts * x.stats.correctRate) / 100)}`],
              ["Average time", `${x.stats.avgTime} seconds`],
              ["Discrimination", x.stats.correctRate > 85 ? "Low — consider a harder variant" : x.stats.correctRate < 40 ? "Very hard — review wording" : "Good"],
            ].map(([k, v]) => (
              <div key={String(k)} className="flex justify-between border-b border-[#eef2f8] pb-1.5">
                <dt className={MUTED}>{k}</dt>
                <dd className={cn("font-medium", NAVY)}>{v}</dd>
              </div>
            ))}
          </dl>
        </Modal>
      )}
      {modal && typeof modal === "object" && (
        <Modal title={modal.usage} onClose={() => setModal(null)}>
          <p className={cn("text-sm", MUTED)}>This question is part of &ldquo;{modal.usage}&rdquo; ({x.type}, {x.difficulty}). Changes to the question apply the next time the assessment is attempted.</p>
        </Modal>
      )}
      {modal === "add" && <AddToExamModal exams={exams} questionIds={[x.id]} onClose={() => setModal(null)} onDone={() => undefined} />}
      {confirm && (
        <ConfirmModal
          title="Delete question?"
          body="The question will be permanently removed from your bank."
          confirm="Delete"
          danger
          onConfirm={async () => {
            if (await run("question.delete", { questionId: x.id }, { success: "Question deleted.", refresh: false })) router.push("/studio/assessments");
          }}
          onClose={() => setConfirm(false)}
        />
      )}
    </Studio>
  );
}

