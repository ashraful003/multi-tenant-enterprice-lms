"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  AlarmClock,
  BarChart3,
  Building2,
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Copy,
  Download,
  Eye,
  FileText,
  Globe,
  LayoutGrid,
  ListChecks,
  MessageSquare,
  MoreHorizontal,
  Pencil,
  PlayCircle,
  Plus,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Target,
  Trash2,
  UserCheck,
  Users,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import {
  BigDonut,
  Detail,
  Empty,
  Footer,
  FormModal,
  MenuItem,
  ModalShell,
  Pages,
  PersonAvatar,
  PillKpi,
  PrimaryButton,
  Quick,
  QuoteHero,
  Select,
  Small,
  SortHead,
  TargetLineChart,
  type SortState,
} from "@/components/org-admin/ui";
import { combineStatus, usePlatformCollection } from "@/lib/usePlatformCollection";
import {
  ASSESSMENT_STATUSES,
  ASSESSMENT_TYPES,
  ASSESSMENTS_MONTH_START,
  ASSESSMENTS_NOW,
  PASS_TREND,
  REVIEWER_PHOTOS,
  REVIEWERS,
  TOP_MIN_ATTEMPTS,
  type AssessmentStatus,
  type AssessmentType,
  type AssessmentUpdateKind,
  type OrgAssessment,
  type OrgAssessmentUpdate,
} from "@/lib/data/orgAssessments";
import { cn } from "@/lib/utils";

const ALL_TYPES = "All Types";
const ALL_COURSES = "All Courses";
const ALL_STATUSES = "All Statuses";
const ALL_DUES = "All Due Dates";
const DUE_OPTIONS = [ALL_DUES, "Overdue", "Due in 7 days", "Due in 30 days", "Later than 30 days", "Past (closed)"] as const;
const FOOTER: [string, string] = ["People develop people. Together.", "Learn · Grow · Perform"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY = 24 * 3600_000;
const OPEN: AssessmentStatus[] = ["Active", "Review Needed", "Scheduled"];

const fmt = (n: number) => n.toLocaleString("en-US");
const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);
const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const isoLocal = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const dateMs = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).getTime();
};
const TODAY = dateMs(isoLocal(ASSESSMENTS_NOW));
const daysLeft = (iso: string) => Math.round((dateMs(iso) - TODAY) / DAY);
const fmtDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
};
const isOverdue = (a: OrgAssessment) => OPEN.includes(a.status) && daysLeft(a.dueDate) < 0;
const isGraded = (a: OrgAssessment) => a.passRate !== null;

function ago(ms: number) {
  const h = Math.floor(Math.max(0, ASSESSMENTS_NOW - ms) / 3600_000);
  if (h < 1) return "Just now";
  if (h < 24) return `${h} hour${h > 1 ? "s" : ""} ago`;
  const d = Math.floor(h / 24);
  return d < 7 ? `${d} day${d > 1 ? "s" : ""} ago` : `${Math.floor(d / 7)} week${d >= 14 ? "s" : ""} ago`;
}

const TYPE_COLOR: Record<AssessmentType, string> = { Quiz: "#3a86f7", Assignment: "#1ec27f", Exam: "#a855f7", Practical: "#f97316", Survey: "#fbbf3a" };
const TYPE_ICON: Record<AssessmentType, { icon: ReactNode; tone: string }> = {
  Quiz: { icon: <ListChecks className="h-3.5 w-3.5" />, tone: "bg-violet-50 text-violet-600" },
  Assignment: { icon: <FileText className="h-3.5 w-3.5" />, tone: "bg-blue-50 text-blue-600" },
  Exam: { icon: <ClipboardList className="h-3.5 w-3.5" />, tone: "bg-blue-50 text-blue-600" },
  Practical: { icon: <ShieldCheck className="h-3.5 w-3.5" />, tone: "bg-emerald-50 text-emerald-600" },
  Survey: { icon: <MessageSquare className="h-3.5 w-3.5" />, tone: "bg-fuchsia-50 text-fuchsia-600" },
};
const STATUS_PILL: Record<AssessmentStatus, string> = {
  Active: "bg-[#dcfce7] text-[#15803d]",
  Scheduled: "bg-[#f3eaff] text-[#7c3aed]",
  "Review Needed": "bg-[#fff1e6] text-[#ea580c]",
  Draft: "bg-slate-100 text-slate-500",
  Closed: "bg-slate-100 text-slate-500",
};

type SortKey = "name" | "type" | "course" | "attempts" | "passRate" | "status" | "dueDate";

type Modal =
  | { kind: "view"; id: string }
  | { kind: "form"; id: string | null }
  | { kind: "reviewers"; id?: string }
  | { kind: "grade"; id?: string }
  | { kind: "delete"; ids: string[] }
  | { kind: "deadlines" }
  | { kind: "trend" }
  | { kind: "types" }
  | { kind: "top" }
  | { kind: "updates" }
  | null;

export function OrgAssessmentsScreen() {
  const [items, setItems, s1, r1] = usePlatformCollection<OrgAssessment>("org.assessments");
  const [updates, setUpdates, s2, r2] = usePlatformCollection<OrgAssessmentUpdate>("org.assessmentUpdates");
  const status = combineStatus(s1, s2);

  const [search, setSearch] = useState("");
  const [type, setType] = useState<string>(ALL_TYPES);
  const [course, setCourse] = useState<string>(ALL_COURSES);
  const [statusFilter, setStatusFilter] = useState<string>(ALL_STATUSES);
  const [due, setDue] = useState<string>(ALL_DUES);
  const [reviewOnly, setReviewOnly] = useState(false);
  const [sort, setSort] = useState<SortState<SortKey>>(null);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(8);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [menu, setMenu] = useState<string | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [toast, setToast] = useState<string | null>(null);
  const tableRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3400);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => setPage(1), [search, type, course, statusFilter, due, reviewOnly, sort, perPage]);
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => !(e.target as HTMLElement).closest(`[data-menu="${menu}"]`) && setMenu(null);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  const hasFilters = !!search.trim() || type !== ALL_TYPES || course !== ALL_COURSES || statusFilter !== ALL_STATUSES || due !== ALL_DUES || reviewOnly;
  const resetFilters = () => {
    setSearch("");
    setType(ALL_TYPES);
    setCourse(ALL_COURSES);
    setStatusFilter(ALL_STATUSES);
    setDue(ALL_DUES);
    setReviewOnly(false);
  };
  const scrollToTable = () => tableRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  const courses = useMemo(() => [...new Set(items.map((a) => a.course))].sort(), [items]);

  // every widget on the screen is built from this filtered list
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((a) => {
      if (type !== ALL_TYPES && a.type !== type) return false;
      if (course !== ALL_COURSES && a.course !== course) return false;
      if (statusFilter !== ALL_STATUSES && a.status !== statusFilter) return false;
      if (reviewOnly && a.pendingReviews === 0) return false;
      if (due !== ALL_DUES) {
        const d = daysLeft(a.dueDate);
        if (due === "Overdue" && !isOverdue(a)) return false;
        if (due === "Due in 7 days" && !(OPEN.includes(a.status) && d >= 0 && d <= 7)) return false;
        if (due === "Due in 30 days" && !(OPEN.includes(a.status) && d >= 0 && d <= 30)) return false;
        if (due === "Later than 30 days" && !(d > 30)) return false;
        if (due === "Past (closed)" && a.status !== "Closed") return false;
      }
      return !q || [a.name, a.course, a.typeLabel, a.assignedTo, ...a.reviewers].some((v) => v.toLowerCase().includes(q));
    });
  }, [items, search, type, course, statusFilter, due, reviewOnly]);

  const sorted = useMemo(() => {
    if (!sort) return filtered;
    const val = (a: OrgAssessment) =>
      sort.key === "dueDate" ? dateMs(a.dueDate) : sort.key === "status" ? ASSESSMENT_STATUSES.indexOf(a.status) : sort.key === "passRate" ? a.passRate ?? -1 : a[sort.key];
    return [...filtered].sort((a, b) => {
      const x = val(a);
      const y = val(b);
      const r = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
      return sort.dir === "asc" ? r : -r;
    });
  }, [filtered, sort]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / perPage));
  const safePage = Math.min(page, totalPages);
  const pageRows = sorted.slice((safePage - 1) * perPage, safePage * perPage);

  // month-end pass rate of the filtered, graded assessments
  const trend = useMemo(
    () =>
      PASS_TREND.map((m, i) => {
        const vals = filtered.map((a) => a.history[i]).filter((v): v is number => v !== null && v !== undefined);
        return { ...m, exact: vals.length ? mean(vals) : null, value: vals.length ? Math.round(mean(vals)) : null, sessions: vals.length };
      }),
    [filtered],
  );

  const kpi = useMemo(() => {
    const before = filtered.filter((a) => a.createdAt < ASSESSMENTS_MONTH_START);
    const change = (now: number, prev: number) => (prev ? Math.round(((now - prev) / prev) * 100) : now ? 100 : 0);
    const active = filtered.filter((a) => a.status === "Active").length;
    const attempts = filtered.reduce((s, a) => s + a.attempts, 0);
    const pending = filtered.reduce((s, a) => s + a.pendingReviews, 0);
    const overdue = filtered.filter(isOverdue).length;
    const now = trend[trend.length - 1].exact;
    const prev = trend[trend.length - 2].exact;
    return {
      total: filtered.length,
      totalTrend: change(filtered.length, before.length),
      active,
      activeTrend: change(active, filtered.filter((a) => a.wasActive).length),
      attempts,
      attemptsTrend: change(attempts, filtered.reduce((s, a) => s + a.prevAttempts, 0)),
      passRate: now === null ? null : Math.round(now),
      passTrend: now !== null && prev ? Math.round(((now - prev) / prev) * 100) : 0,
      pending,
      pendingTrend: change(pending, filtered.reduce((s, a) => s + a.prevPendingReviews, 0)),
      overdue,
      overdueTrend: change(overdue, filtered.filter((a) => a.wasOverdue).length),
    };
  }, [filtered, trend]);

  const types = useMemo(() => ASSESSMENT_TYPES.map((t) => ({ key: t, label: t, color: TYPE_COLOR[t], value: filtered.filter((a) => a.type === t).length })), [filtered]);
  const deadlines = useMemo(
    () => filtered.filter((a) => a.status !== "Draft" && a.status !== "Closed" && daysLeft(a.dueDate) >= 0).sort((a, b) => dateMs(a.dueDate) - dateMs(b.dueDate)),
    [filtered],
  );
  const top = useMemo(() => filtered.filter((a) => isGraded(a) && a.status !== "Draft" && a.attempts >= TOP_MIN_ATTEMPTS).sort((a, b) => (b.passRate ?? 0) - (a.passRate ?? 0)), [filtered]);
  const names = useMemo(() => new Set(filtered.map((a) => a.name)), [filtered]);
  const feed = useMemo(() => updates.filter((u) => names.has(u.assessment)).sort((a, b) => b.at - a.at), [updates, names]);

  /* ---------------- mutations ---------------- */

  const log = (actor: string, text: string, assessment: string, kind: AssessmentUpdateKind) =>
    setUpdates((list) => [{ id: uid("au"), actor, text, assessment, kind, at: Date.now() }, ...list]);
  const patch = (ids: string[], fn: (a: OrgAssessment) => Partial<OrgAssessment>) =>
    setItems((list) => list.map((a) => (ids.includes(a.id) ? { ...a, ...fn(a) } : a)));

  const setStatusFor = (ids: string[], next: AssessmentStatus) => {
    const targets = items.filter((a) => ids.includes(a.id) && a.status !== next);
    patch(targets.map((a) => a.id), () => ({ status: next }));
    const verb = next === "Active" ? "Published" : next === "Closed" ? "Closed" : next === "Draft" ? "Moved to drafts" : next;
    targets.forEach((a) => log("HR-L&D Manager", verb, a.name, next === "Closed" ? "closed" : "published"));
    setToast(targets.length ? `${targets.length} assessment${targets.length > 1 ? "s" : ""} ${verb.toLowerCase()}` : `Already ${next.toLowerCase()}`);
  };

  const extend = (a: OrgAssessment, days: number) => {
    const date = isoLocal(Math.max(dateMs(a.dueDate), TODAY) + days * DAY);
    patch([a.id], () => ({ dueDate: date }));
    log("HR-L&D Manager", `Due date moved to ${fmtDate(date)} for`, a.name, "due");
    setToast(`${a.name} is now due ${fmtDate(date)}`);
  };

  const duplicate = (a: OrgAssessment) => {
    let name = `${a.name} (Copy)`;
    for (let n = 2; items.some((x) => x.name === name); n++) name = `${a.name} (Copy ${n})`;
    const copy: OrgAssessment = { ...a, id: uid("asm"), name, status: "Draft", attempts: 0, passRate: null, pendingReviews: 0, history: [null, null, null, null, null, null], prevAttempts: 0, prevPendingReviews: 0, wasActive: false, wasOverdue: false, createdAt: Date.now(), dueDate: isoLocal(TODAY + 30 * DAY) };
    setItems((list) => {
      const i = list.findIndex((x) => x.id === a.id);
      return [...list.slice(0, i + 1), copy, ...list.slice(i + 1)];
    });
    log("HR-L&D Manager", "Created", name, "created");
    setToast(`${name} saved as a draft`);
  };

  const exportCsv = (rows: OrgAssessment[]) => {
    if (!rows.length) return setToast("Nothing to export.");
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const csv = [
      "Assessment,Type,Course / Program,Assigned To,Attempts,Pass Rate,Pending Reviews,Status,Due Date,Reviewers",
      ...rows.map((a) => [a.name, a.typeLabel, a.course, a.assignedTo, a.attempts, a.passRate === null ? "" : `${a.passRate}%`, a.pendingReviews, a.status, a.dueDate, a.reviewers.join("; ")].map(esc).join(",")),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "assessments.csv";
    link.click();
    URL.revokeObjectURL(url);
    setToast(`Exported ${rows.length} assessment${rows.length > 1 ? "s" : ""}.`);
  };

  const shell = (children: ReactNode) => (
    <AppShell screenLabel="Screen 9" sidebarFooter={FOOTER} showHeaderTitle={false} searchPlaceholder="Search for employees, courses, trainers, or anything...">
      {children}
    </AppShell>
  );

  if (status !== "ready") return shell(<PlatformDataState status={status} onRetry={() => { void r1(); void r2(); }} />);

  const selectedIds = Array.from(selected).filter((id) => items.some((a) => a.id === id));
  const viewing = modal?.kind === "view" ? items.find((a) => a.id === modal.id) : undefined;
  const editing = modal?.kind === "form" && modal.id ? items.find((a) => a.id === modal.id) : undefined;
  const toggle = (set: (fn: (v: string) => string) => void, all: string, value: string) => set((v) => (v === value ? all : value));
  const label = (a: OrgAssessment) => `${a.name} · ${a.course}`;

  return shell(
    <>
      <QuoteHero
        breadcrumb="Organization Admin / HR-L&D — Screen 9"
        title="Assessments"
        description="Manage quizzes, assignments, exams, evaluation rules, results, and learner performance across the organization."
        stats={[
          { icon: <Building2 className="h-4 w-4" />, label: "Acme Corp" },
          { icon: <Users className="h-4 w-4" />, label: "860 employees", href: "/employees" },
          { icon: <LayoutGrid className="h-4 w-4" />, label: "12 departments", href: "/departments" },
          { icon: <Globe className="h-4 w-4" />, label: "Stronger teams, brighter tomorrow" },
        ]}
        tagline="Investing in people today for a brighter tomorrow."
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <PillKpi onClick={() => { resetFilters(); setSort(null); scrollToTable(); }} icon={<ClipboardList className="h-5 w-5" />} tone="bg-[#e8f0ff] text-[#1a5cff]" label="Total Assessments" value={fmt(kpi.total)} trend={kpi.totalTrend} suffix="%" sub="from last month" />
        <PillKpi active={statusFilter === "Active"} onClick={() => { toggle(setStatusFilter, ALL_STATUSES, "Active"); scrollToTable(); }} icon={<PlayCircle className="h-5 w-5" />} tone="bg-[#dcfce7] text-[#16a34a]" label="Active Assessments" value={fmt(kpi.active)} trend={kpi.activeTrend} suffix="%" sub="currently active" />
        <PillKpi active={sort?.key === "attempts"} onClick={() => { setSort({ key: "attempts", dir: "desc" }); scrollToTable(); }} icon={<Users className="h-5 w-5" />} tone="bg-[#e8f0ff] text-[#1a5cff]" label="Completed Attempts" value={fmt(kpi.attempts)} trend={kpi.attemptsTrend} suffix="%" sub="across all assessments" />
        <PillKpi onClick={() => setModal({ kind: "trend" })} icon={<Target className="h-5 w-5" />} tone="bg-[#ffedd5] text-[#ea580c]" label="Average Pass Rate" value={kpi.passRate === null ? "—" : `${kpi.passRate}%`} trend={kpi.passTrend} suffix="%" sub="across all assessments" />
        <PillKpi active={reviewOnly} invert onClick={() => { setReviewOnly((v) => !v); scrollToTable(); }} icon={<UserCheck className="h-5 w-5" />} tone="bg-[#f3eaff] text-[#7c3aed]" label="Pending Reviews" value={fmt(kpi.pending)} trend={kpi.pendingTrend} suffix="%" sub="require evaluation" />
        <PillKpi active={due === "Overdue"} invert onClick={() => { toggle(setDue, ALL_DUES, "Overdue"); scrollToTable(); }} icon={<AlarmClock className="h-5 w-5" />} tone="bg-[#ffe4e6] text-[#e11d48]" label="Overdue Assessments" value={fmt(kpi.overdue)} trend={kpi.overdueTrend} suffix="%" sub="past due date" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-4">
          {/* DIRECTORY */}
          <section ref={tableRef} className="scroll-mt-5 rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="flex flex-col gap-3 p-4 pb-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[17px] font-bold text-[#0f1b3d]">Assessment Directory</h2>
                <button type="button" onClick={() => setModal({ kind: "form", id: null })} className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#1a5cff] px-4 text-[12.5px] font-semibold text-white hover:bg-[#1450e6]">
                  <Plus className="h-4 w-4" />Add Assessment
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-[200px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search assessments by name, course, or keyword..."
                    className="h-9 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-[12.5px] placeholder:text-slate-400 focus:border-[#1a5cff] focus:outline-none" />
                </div>
                <Select value={type} onChange={setType} options={[ALL_TYPES, ...ASSESSMENT_TYPES]} label="Assessment type" className="w-[104px]" />
                <Select value={course} onChange={setCourse} options={[ALL_COURSES, ...courses]} label="Course" className="w-[124px]" />
                <Select value={statusFilter} onChange={setStatusFilter} options={[ALL_STATUSES, ...ASSESSMENT_STATUSES]} label="Status" className="w-[112px]" />
                <Select value={due} onChange={setDue} options={DUE_OPTIONS} label="Due date" className="w-[122px]" />
                {hasFilters && (
                  <button type="button" onClick={resetFilters} className="h-9 rounded-lg bg-[#eef4ff] px-3 text-[12.5px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Reset</button>
                )}
              </div>
              {reviewOnly && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef4ff] py-1 pl-2.5 pr-1.5 font-semibold text-[#1a5cff]">
                    With submissions waiting for review
                    <button type="button" aria-label="Remove filter" onClick={() => setReviewOnly(false)} className="rounded-full p-0.5 hover:bg-[#dbe7ff]"><XCircle className="h-3 w-3" /></button>
                  </span>
                </div>
              )}
              {selectedIds.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg bg-[#f5f8ff] px-3 py-2 text-[12px]">
                  <span className="font-semibold text-[#0f1b3d]">{selectedIds.length} selected</span>
                  <Small onClick={() => setStatusFor(selectedIds, "Active")} icon={<Send className="h-3.5 w-3.5" />}>Publish</Small>
                  <Small onClick={() => setStatusFor(selectedIds, "Closed")} icon={<XCircle className="h-3.5 w-3.5" />}>Close</Small>
                  <Small onClick={() => exportCsv(items.filter((a) => selected.has(a.id)))} icon={<Download className="h-3.5 w-3.5" />}>Export</Small>
                  <Small onClick={() => setModal({ kind: "delete", ids: selectedIds })} icon={<Trash2 className="h-3.5 w-3.5" />}>Delete</Small>
                  <button type="button" onClick={() => setSelected(new Set())} className="ml-auto text-slate-500 hover:text-slate-700">Clear</button>
                </div>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-[11.5px]">
                <thead>
                  <tr className="whitespace-nowrap border-y border-slate-100 bg-[#f8fafc] text-left text-[11px] font-semibold text-[#334155]">
                    <th className="w-7 py-2.5 pl-3">
                      <input type="checkbox" aria-label="Select page" className="h-3.5 w-3.5 accent-[#1a5cff]" checked={pageRows.length > 0 && pageRows.every((a) => selected.has(a.id))}
                        onChange={() => { const all = pageRows.every((a) => selected.has(a.id)); setSelected((prev) => { const n = new Set(prev); pageRows.forEach((a) => (all ? n.delete(a.id) : n.add(a.id))); return n; }); }} />
                    </th>
                    <th className="px-1 py-2.5"><SortHead label="Assessment Name" k="name" sort={sort} setSort={setSort} idleIcon /></th>
                    <th className="px-1 py-2.5"><SortHead label="Type" k="type" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5"><SortHead label="Course / Program" k="course" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5"><SortHead label="Attempts" k="attempts" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5"><SortHead label="Pass Rate" k="passRate" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5"><SortHead label="Status" k="status" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5"><SortHead label="Due Date" k="dueDate" sort={sort} setSort={setSort} /></th>
                    <th className="py-2.5 pl-1 pr-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[#334155]">
                  {pageRows.map((a) => {
                    const ic = TYPE_ICON[a.type];
                    return (
                      <tr key={a.id} className={cn("hover:bg-slate-50/70", selected.has(a.id) && "bg-[#f5f8ff]")}>
                        <td className="py-2 pl-3">
                          <input type="checkbox" aria-label={`Select ${a.name}`} className="h-3.5 w-3.5 accent-[#1a5cff]" checked={selected.has(a.id)}
                            onChange={() => setSelected((prev) => { const n = new Set(prev); if (n.has(a.id)) n.delete(a.id); else n.add(a.id); return n; })} />
                        </td>
                        <td className="px-1 py-2">
                          <button type="button" onClick={() => setModal({ kind: "view", id: a.id })} className="flex items-center gap-2 text-left font-medium text-[#0f1b3d] hover:text-[#1a5cff]">
                            <span className={cn("flex h-6 w-6 flex-none items-center justify-center rounded-md", ic.tone)}>{ic.icon}</span>
                            <span className="max-w-[142px] truncate" title={a.name}>{a.name}</span>
                          </button>
                        </td>
                        <td className="whitespace-nowrap px-1 py-2"><button type="button" onClick={() => setType(a.type)} className="hover:text-[#1a5cff]">{a.typeLabel}</button></td>
                        <td className="px-1 py-2"><button type="button" onClick={() => setCourse(a.course)} title={`Show ${a.course} assessments`} className="block max-w-[104px] truncate text-left hover:text-[#1a5cff]">{a.course}</button></td>
                        <td className="px-1 py-2 text-center">{fmt(a.attempts)}</td>
                        <td className="px-1 py-2">
                          <span className="flex items-center gap-2">
                            <span className="w-7 text-right">{a.passRate === null ? "–" : `${a.passRate}%`}</span>
                            <span className="h-2 w-[56px] overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-[#2563eb]" style={{ width: `${a.passRate ?? 0}%` }} /></span>
                          </span>
                        </td>
                        <td className="px-1 py-2">
                          <button type="button" onClick={() => setStatusFilter(a.status)} className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[11px] font-semibold", STATUS_PILL[a.status])}>
                            <span className="h-1.5 w-1.5 rounded-full bg-current" />{a.status}
                          </button>
                        </td>
                        <td className={cn("whitespace-nowrap px-1 py-2", isOverdue(a) ? "font-medium text-rose-600" : "text-slate-600")} title={isOverdue(a) ? "Overdue" : undefined}>{fmtDate(a.dueDate)}</td>
                        <td className="py-2 pl-1 pr-3 text-center">
                          <div className="relative inline-block" data-menu={a.id}>
                            <button type="button" aria-label={`Actions for ${a.name}`} onClick={() => setMenu((m) => (m === a.id ? null : a.id))} className="rounded-md p-1 text-slate-600 hover:bg-slate-100"><MoreHorizontal className="h-4 w-4" /></button>
                            {menu === a.id && (
                              <div role="menu" className="absolute right-0 top-7 z-30 w-52 overflow-hidden rounded-xl border border-slate-100 bg-white py-1 text-left shadow-lg">
                                <MenuItem icon={<Eye className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "view", id: a.id }); }}>View details</MenuItem>
                                <MenuItem icon={<Pencil className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "form", id: a.id }); }}>Edit assessment</MenuItem>
                                <MenuItem icon={<UserCheck className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "reviewers", id: a.id }); }}>Assign reviewers</MenuItem>
                                {a.pendingReviews > 0 && <MenuItem icon={<ClipboardCheck className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "grade", id: a.id }); }}>Review submissions ({a.pendingReviews})</MenuItem>}
                                {(a.status === "Draft" || a.status === "Scheduled") && <MenuItem icon={<Send className="h-4 w-4" />} onClick={() => { setMenu(null); setStatusFor([a.id], "Active"); }}>Publish now</MenuItem>}
                                {a.status === "Closed" && <MenuItem icon={<RotateCcw className="h-4 w-4" />} onClick={() => { setMenu(null); setStatusFor([a.id], "Active"); }}>Reopen</MenuItem>}
                                {a.status !== "Closed" && a.status !== "Draft" && <MenuItem icon={<CalendarPlus className="h-4 w-4" />} onClick={() => { setMenu(null); extend(a, 7); }}>Extend due date 7 days</MenuItem>}
                                {(a.status === "Active" || a.status === "Review Needed") && <MenuItem icon={<XCircle className="h-4 w-4" />} onClick={() => { setMenu(null); setStatusFor([a.id], "Closed"); }}>Close</MenuItem>}
                                <MenuItem icon={<Copy className="h-4 w-4" />} onClick={() => { setMenu(null); duplicate(a); }}>Duplicate</MenuItem>
                                <div className="my-1 border-t border-slate-100" />
                                <MenuItem danger icon={<Trash2 className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "delete", ids: [a.id] }); }}>Delete</MenuItem>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {pageRows.length === 0 && (
                    <tr>
                      <td colSpan={9} className="px-4 py-10 text-center text-[12.5px] text-slate-500">
                        No assessments match the current filters.{" "}
                        <button type="button" onClick={resetFilters} className="font-semibold text-[#1a5cff] hover:underline">Reset filters</button>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 text-[12.5px] text-slate-600 md:flex-row md:items-center md:justify-between">
              <span>Showing {sorted.length ? (safePage - 1) * perPage + 1 : 0}–{Math.min(safePage * perPage, sorted.length)} of {sorted.length} assessments</span>
              <Pages page={safePage} total={totalPages} onChange={setPage} edges />
              <label className="flex items-center gap-2">
                Rows per page
                <Select value={String(perPage)} onChange={(v) => setPerPage(Number(v))} options={["8", "16", "32"]} label="Rows per page" className="w-[64px]" />
              </label>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* UPCOMING DEADLINES */}
            <Card title="Upcoming Deadlines" onViewAll={() => setModal({ kind: "deadlines" })}>
              {deadlines.length ? <DeadlineTable rows={deadlines.slice(0, 5)} onOpen={(id) => setModal({ kind: "view", id })} /> : <Empty>No upcoming deadlines in this view.</Empty>}
            </Card>

            {/* PASS RATE TREND */}
            <Card title="Pass Rate Trend" onViewAll={() => setModal({ kind: "trend" })}>
              {trend.some((t) => t.value !== null) ? <TargetLineChart points={trend} seriesLabel="Overall Pass Rate" targetLabel="Target Rate" ariaLabel="Pass rate trend" countLabel="assessments" /> : <Empty>No graded assessments in this view.</Empty>}
            </Card>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          {/* TYPE DISTRIBUTION */}
          <Card title="Assessment Type Distribution" onViewAll={() => setModal({ kind: "types" })}>
            {kpi.total ? (
              <div className="flex items-center gap-4 py-1">
                <BigDonut rows={types} total={kpi.total} active={type === ALL_TYPES ? null : type} centerLabel="Assessments" size={134} stroke={19} gap={0} large onSelect={(k) => toggle(setType, ALL_TYPES, k)} />
                <ul className="min-w-0 flex-1 space-y-2.5">
                  {types.map((r) => (
                    <li key={r.key}>
                      <button type="button" onClick={() => toggle(setType, ALL_TYPES, r.key)} className={cn("grid w-full grid-cols-[1fr_24px_34px] items-center gap-1 rounded px-1 py-0.5 text-left text-[12px] hover:bg-slate-50", type === r.key && "bg-[#eef4ff]")}>
                        <span className="flex min-w-0 items-center gap-2 text-[#334155]"><span className="h-3 w-3 flex-none rounded-full" style={{ background: r.color }} /><span className="truncate">{r.label}</span></span>
                        <span className="text-right font-bold text-[#0f1b3d]">{r.value}</span>
                        <span className="text-right text-slate-500">({pct(r.value, kpi.total)}%)</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : <Empty>No assessments in this view.</Empty>}
          </Card>

          {/* RECENT UPDATES */}
          <Card title="Recent Assessment Updates" onViewAll={() => setModal({ kind: "updates" })}>
            {feed.length ? <ul className="space-y-1">{feed.slice(0, 5).map((u) => <UpdateRow key={u.id} u={u} onClick={() => { const a = items.find((x) => x.name === u.assessment); if (a) setModal({ kind: "view", id: a.id }); }} />)}</ul> : <Empty>No recent updates for these assessments.</Empty>}
          </Card>

          {/* TOP PERFORMING */}
          <Card title="Top Performing Assessments" onViewAll={() => setModal({ kind: "top" })}>
            {top.length ? (
              <>
                <div className="grid grid-cols-[22px_1fr_96px_32px] gap-2 rounded-md bg-[#f8fafc] px-2 py-1.5 text-[11px] font-medium text-slate-500"><span>#</span><span>Assessment Name</span><span /><span className="text-right">Pass Rate</span></div>
                <ol className="mt-1">{top.slice(0, 5).map((a, i) => <TopRow key={a.id} a={a} rank={i + 1} onClick={() => setModal({ kind: "view", id: a.id })} />)}</ol>
              </>
            ) : <Empty>No assessments with {TOP_MIN_ATTEMPTS}+ attempts in this view.</Empty>}
          </Card>

          {/* QUICK ACTIONS */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <h2 className="mb-3 text-[16px] font-bold text-[#0f1b3d]">Quick Actions</h2>
            <div className="grid grid-cols-2 gap-2.5">
              <Quick icon={<span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1a5cff] text-white"><Plus className="h-4 w-4" /></span>} tone="bg-[#eef4ff]" title="Create Assessment" sub="Build quiz, test or assignment" onClick={() => setModal({ kind: "form", id: null })} />
              <Quick icon={<UserCheck className="h-7 w-7 text-[#16a34a]" />} tone="bg-[#ecfdf3]" title="Assign Reviewers" sub="Add evaluators or approvers" onClick={() => setModal({ kind: "reviewers" })} />
              <Quick icon={<FileText className="h-7 w-7 text-[#7c3aed]" />} tone="bg-[#f5f0ff]" title="Manage Submissions" sub="View and grade attempts" onClick={() => setModal({ kind: "grade" })} />
              <Quick icon={<BarChart3 className="h-7 w-7 text-[#f97316]" />} tone="bg-[#fff7ed]" title="View Assessment Reports" sub="Analyze results and trends" href="/reports" />
            </div>
          </section>
        </div>
      </div>

      {/* ---------------- modals ---------------- */}

      {viewing && (
        <ModalShell title={viewing.name} subtitle={`${viewing.typeLabel} · ${viewing.course}`} onClose={() => setModal(null)}>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
            <Detail label="Status" value={viewing.status} />
            <Detail label="Due date" value={`${fmtDate(viewing.dueDate)}${isOverdue(viewing) ? " (overdue)" : ""}`} />
            <Detail label="Assigned to" value={viewing.assignedTo} />
            <Detail label="Reviewers" value={viewing.reviewers.length ? viewing.reviewers.join(", ") : "None"} />
            <Detail label="Completed attempts" value={fmt(viewing.attempts)} />
            <Detail label="Pass rate" value={viewing.passRate === null ? (viewing.type === "Survey" ? "Not graded (survey)" : "No results yet") : `${viewing.passRate}%`} />
            <Detail label="Pass mark" value={viewing.type === "Survey" ? "—" : `${viewing.passMark}%`} />
            <Detail label="Pending reviews" value={fmt(viewing.pendingReviews)} />
            <Detail label="Questions" value={String(viewing.questions)} />
            <Detail label="Time limit" value={viewing.durationMinutes ? `${viewing.durationMinutes} min` : "No limit"} />
          </dl>
          <Footer>
            <button type="button" onClick={() => setModal({ kind: "form", id: viewing.id })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Pencil className="h-3.5 w-3.5" />Edit</button>
            {viewing.pendingReviews > 0 && <button type="button" onClick={() => setModal({ kind: "grade", id: viewing.id })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><ClipboardCheck className="h-3.5 w-3.5" />Review submissions</button>}
            <PrimaryButton onClick={() => setModal(null)}>Done</PrimaryButton>
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "form" && (
        <FormModal
          title={editing ? "Edit assessment" : "Create assessment"}
          subtitle={editing ? editing.name : "Build a quiz, test, assignment or survey"}
          submitLabel={editing ? "Save changes" : "Create assessment"}
          onClose={() => setModal(null)}
          fields={[
            { name: "name", label: "Assessment name", placeholder: "e.g. Negotiation Skills Quiz", initial: editing?.name ?? "" },
            { name: "type", label: "Type", options: ASSESSMENT_TYPES, initial: editing?.type },
            { name: "course", label: "Course / program", options: courses, initial: editing?.course },
            { name: "assignedTo", label: "Assigned to", placeholder: "e.g. All Employees", initial: editing?.assignedTo ?? "All Employees" },
            { name: "status", label: "Status", options: editing ? ASSESSMENT_STATUSES : ["Draft", "Scheduled", "Active"], initial: editing?.status ?? "Draft" },
            { name: "dueDate", label: "Due date", type: "date", initial: editing?.dueDate ?? isoLocal(TODAY + 21 * DAY) },
            { name: "passMark", label: "Pass mark (%)", type: "number", initial: String(editing?.passMark ?? 70) },
            { name: "questions", label: "Questions", type: "number", initial: String(editing?.questions ?? 10) },
          ]}
          onSubmit={(v) => {
            const name = v.name.trim();
            const passMark = Number(v.passMark);
            const questions = Number(v.questions);
            if (!name) return "Assessment name is required.";
            if (items.some((a) => a.name.toLowerCase() === name.toLowerCase() && a.id !== editing?.id)) return "An assessment with this name already exists.";
            if (!v.dueDate) return "Choose a due date.";
            if (!editing && dateMs(v.dueDate) < TODAY) return "The due date can't be in the past.";
            if (v.type !== "Survey" && !(passMark >= 1 && passMark <= 100)) return "Pass mark must be between 1 and 100.";
            if (!Number.isInteger(questions) || questions < 1 || questions > 200) return "Questions must be between 1 and 200.";
            const t = v.type as AssessmentType;
            const fields = {
              name, type: t, typeLabel: t === "Exam" ? "Final Exam" : t === "Practical" ? "Practical Test" : t, course: v.course, assignedTo: v.assignedTo.trim() || "All Employees",
              status: v.status as AssessmentStatus, dueDate: v.dueDate, passMark: t === "Survey" ? 0 : passMark, questions,
            };
            if (editing) {
              setItems((list) => list.map((a) => (a.id === editing.id ? { ...a, ...fields, passRate: t === "Survey" ? null : a.passRate } : a)));
              if (editing.name !== name) setUpdates((list) => list.map((u) => (u.assessment === editing.name ? { ...u, assessment: name } : u)));
              log("HR-L&D Manager", editing.passMark !== fields.passMark ? "Updated passing criteria" : "Updated", name, "criteria");
              setToast(`${name} updated`);
            } else {
              setItems((list) => [{ id: uid("asm"), ...fields, attempts: 0, passRate: null, pendingReviews: 0, durationMinutes: t === "Exam" ? 90 : t === "Quiz" ? 20 : 0, reviewers: [], history: [null, null, null, null, null, null], prevAttempts: 0, prevPendingReviews: 0, wasActive: false, wasOverdue: false, createdAt: Date.now() }, ...list]);
              log("HR-L&D Manager", "Created", name, "created");
              setSort(null);
              setToast(`${name} created`);
            }
            setModal(null);
            return null;
          }}
        />
      )}

      {modal?.kind === "reviewers" && (
        <FormModal
          title="Assign reviewers"
          subtitle="Choose who evaluates and approves submissions"
          submitLabel="Assign"
          onClose={() => setModal(null)}
          fields={[
            { name: "assessment", label: "Assessment", options: items.filter((a) => a.type !== "Survey" && a.status !== "Closed").map(label), initial: (() => { const a = items.find((x) => x.id === modal.id); return a ? label(a) : undefined; })() },
            { name: "reviewer", label: "Reviewer", options: REVIEWERS },
            { name: "mode", label: "Mode", options: ["Add to reviewers", "Replace reviewers"] },
          ]}
          onSubmit={(v) => {
            const a = items.find((x) => label(x) === v.assessment);
            if (!a) return "Choose an assessment.";
            if (v.mode === "Add to reviewers" && a.reviewers.includes(v.reviewer)) return `${v.reviewer} already reviews this assessment.`;
            const reviewers = v.mode === "Replace reviewers" ? [v.reviewer] : [...a.reviewers, v.reviewer];
            patch([a.id], () => ({ reviewers }));
            log(v.reviewer, "Assigned as reviewer for", a.name, "reviewers");
            setToast(`${v.reviewer} now reviews ${a.name}`);
            setModal(null);
            return null;
          }}
        />
      )}

      {modal?.kind === "grade" && (() => {
        const queue = items.filter((a) => a.pendingReviews > 0);
        const preset = items.find((x) => x.id === modal.id);
        if (!queue.length) {
          return (
            <ModalShell title="Manage submissions" subtitle="No submissions are waiting for review" onClose={() => setModal(null)}>
              <Empty>Every submission has been graded.</Empty>
              <Footer><PrimaryButton onClick={() => setModal(null)}>Done</PrimaryButton></Footer>
            </ModalShell>
          );
        }
        return (
          <FormModal
            title="Manage submissions"
            subtitle={`${queue.reduce((s, a) => s + a.pendingReviews, 0)} submissions waiting across ${queue.length} assessments`}
            submitLabel="Save grades"
            onClose={() => setModal(null)}
            fields={[
              { name: "assessment", label: "Assessment (pending reviews)", options: queue.map((a) => `${label(a)} (${a.pendingReviews})`), initial: preset && preset.pendingReviews ? `${label(preset)} (${preset.pendingReviews})` : undefined },
              { name: "graded", label: "Submissions graded", type: "number", initial: String(preset?.pendingReviews ?? queue[0].pendingReviews) },
              { name: "passed", label: "Of those, passed", type: "number", initial: "0" },
            ]}
            onSubmit={(v) => {
              const a = queue.find((x) => `${label(x)} (${x.pendingReviews})` === v.assessment);
              const graded = Number(v.graded);
              const passed = Number(v.passed);
              if (!a) return "Choose an assessment.";
              if (!Number.isInteger(graded) || graded < 1 || graded > a.pendingReviews) return `Grade between 1 and ${a.pendingReviews} submissions.`;
              if (!Number.isInteger(passed) || passed < 0 || passed > graded) return "Passed must be between 0 and the number graded.";
              const before = Math.max(0, a.attempts - a.pendingReviews);
              const passRate = a.type === "Survey" ? null : Math.round(((a.passRate ?? 0) * before + passed * 100) / (before + graded));
              const pendingReviews = a.pendingReviews - graded;
              patch([a.id], (x) => {
                const history = [...x.history];
                if (passRate !== null) history[5] = passRate;
                return { passRate, pendingReviews, history, status: x.status === "Review Needed" && pendingReviews === 0 ? "Active" : x.status };
              });
              log("HR-L&D Manager", `Graded ${graded} submission${graded > 1 ? "s" : ""} (${passed} passed) for`, a.name, "graded");
              setToast(`${a.name}: ${graded} graded, ${pendingReviews} still waiting`);
              setModal(null);
              return null;
            }}
          />
        );
      })()}

      {modal?.kind === "delete" && (
        <ModalShell title={modal.ids.length > 1 ? `Delete ${modal.ids.length} assessments?` : "Delete assessment?"} onClose={() => setModal(null)}>
          <p className="text-sm text-slate-600">
            {items.filter((a) => modal.ids.includes(a.id)).map((a) => a.name).join(", ")} will be removed with their attempts and results. Close it instead to keep the results.
          </p>
          <Footer>
            <button type="button" onClick={() => setModal(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
            <button type="button" onClick={() => {
              const n = modal.ids.length;
              setItems((list) => list.filter((a) => !modal.ids.includes(a.id)));
              setSelected((prev) => { const next = new Set(prev); modal.ids.forEach((id) => next.delete(id)); return next; });
              setToast(`${n} assessment${n > 1 ? "s" : ""} deleted`);
              setModal(null);
            }} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"><Trash2 className="h-3.5 w-3.5" />Delete</button>
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "deadlines" && (
        <ModalShell title="Upcoming deadlines" subtitle={`${deadlines.length} open assessments still due`} onClose={() => setModal(null)}>
          {deadlines.length ? <DeadlineTable rows={deadlines} onOpen={(id) => setModal({ kind: "view", id })} /> : <Empty>No upcoming deadlines.</Empty>}
        </ModalShell>
      )}

      {modal?.kind === "trend" && (
        <ModalShell title="Pass rate trend" subtitle="Average month-end pass rate of graded assessments, against the target" onClose={() => setModal(null)}>
          <TargetLineChart points={trend} seriesLabel="Overall Pass Rate" targetLabel="Target Rate" ariaLabel="Pass rate trend detail" countLabel="assessments" />
          <table className="mt-3 w-full text-[12px]">
            <thead><tr className="text-left text-slate-500"><th className="py-1">Month</th><th className="py-1 text-right">Pass rate</th><th className="py-1 text-right">Target</th><th className="py-1 text-right">Assessments</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {trend.map((t) => (
                <tr key={t.key}>
                  <td className="py-1.5 font-medium text-[#0f1b3d]">{t.label}</td>
                  <td className={cn("py-1.5 text-right font-semibold", t.value === null ? "text-slate-400" : t.value >= t.target ? "text-emerald-600" : "text-rose-600")}>{t.value === null ? "—" : `${t.value}%`}</td>
                  <td className="py-1.5 text-right text-slate-500">{t.target}%</td>
                  <td className="py-1.5 text-right text-slate-500">{t.sessions}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </ModalShell>
      )}

      {modal?.kind === "types" && (
        <ModalShell title="Assessment types" subtitle={`${fmt(kpi.total)} assessments${hasFilters ? " in the current view" : ""}`} onClose={() => setModal(null)}>
          <ul className="space-y-1.5">
            {types.map((r) => {
              const list = filtered.filter((a) => a.type === r.key);
              const rates = list.map((a) => a.passRate).filter((x): x is number => x !== null);
              return (
                <li key={r.key}>
                  <button type="button" onClick={() => { setType(r.key); setModal(null); scrollToTable(); }} className="grid w-full grid-cols-[1fr_90px_36px_120px] items-center gap-3 rounded px-1 py-1.5 text-left text-[12.5px] hover:bg-slate-50">
                    <span className="flex items-center gap-2 font-medium text-[#0f1b3d]"><span className="h-3 w-3 rounded-full" style={{ background: r.color }} />{r.label}</span>
                    <span className="h-2 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full" style={{ width: `${pct(r.value, kpi.total)}%`, background: r.color }} /></span>
                    <span className="text-right font-semibold">{r.value}</span>
                    <span className="text-right text-slate-500">{rates.length ? `${Math.round(mean(rates))}% avg pass` : "not graded"}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </ModalShell>
      )}

      {modal?.kind === "top" && (
        <ModalShell title="Top performing assessments" subtitle={`Highest pass rate among assessments with ${TOP_MIN_ATTEMPTS}+ attempts`} onClose={() => setModal(null)}>
          {top.length ? <ol>{top.map((a, i) => <TopRow key={a.id} a={a} rank={i + 1} onClick={() => setModal({ kind: "view", id: a.id })} />)}</ol> : <Empty>No assessments qualify in this view.</Empty>}
        </ModalShell>
      )}

      {modal?.kind === "updates" && (
        <ModalShell title="Recent assessment updates" subtitle={`${feed.length} updates`} onClose={() => setModal(null)}>
          {feed.length ? <ul className="space-y-1">{feed.map((u) => <UpdateRow key={u.id} u={u} onClick={() => { const a = items.find((x) => x.name === u.assessment); if (a) setModal({ kind: "view", id: a.id }); }} />)}</ul> : <Empty>No updates.</Empty>}
        </ModalShell>
      )}

      {toast && (
        <div role="status" className="fixed bottom-5 right-5 z-[60] flex max-w-sm items-center gap-2.5 rounded-xl bg-[#0f1b3d] px-4 py-3 text-xs font-semibold text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 flex-none text-emerald-400" /><span>{toast}</span>
        </div>
      )}
    </>,
  );
}

/* ------------------------------------------------------------------ */

function Card({ title, onViewAll, children }: { title: string; onViewAll: () => void; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-[16px] font-bold text-[#0f1b3d]">{title}</h2>
        <button type="button" onClick={onViewAll} className="flex-none text-[12.5px] font-semibold text-[#1a5cff] hover:underline">View all</button>
      </div>
      {children}
    </section>
  );
}

function DeadlineTable({ rows, onOpen }: { rows: OrgAssessment[]; onOpen: (id: string) => void }) {
  return (
    <table className="w-full text-[11.5px]">
      <thead>
        <tr className="bg-[#f8fafc] text-left text-[11px] font-medium text-slate-500">
          <th className="rounded-l-md px-2 py-1.5">Date</th>
          <th className="px-1 py-1.5">Assessment</th>
          <th className="px-1 py-1.5">Course / Program</th>
          <th className="rounded-r-md px-1 py-1.5">Assigned To</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {rows.map((a) => {
          const [, m, d] = a.dueDate.split("-").map(Number);
          return (
            <tr key={a.id} onClick={() => onOpen(a.id)} className="cursor-pointer hover:bg-slate-50" title={`${daysLeft(a.dueDate)} day(s) left · ${a.status}`}>
              <td className="px-2 py-1.5">
                <span className="flex w-9 flex-col items-center rounded-md bg-slate-50 py-0.5 leading-none">
                  <span className="text-[9px] font-semibold uppercase text-slate-500">{MONTHS[m - 1]}</span>
                  <span className="mt-0.5 text-[15px] font-extrabold text-[#0f1b3d]">{String(d).padStart(2, "0")}</span>
                </span>
              </td>
              <td className="px-1 py-1.5 font-medium text-[#0f1b3d]">{a.name}</td>
              <td className="px-1 py-1.5 text-slate-500">{a.course}</td>
              <td className="px-1 py-1.5 text-slate-600">{a.assignedTo}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function TopRow({ a, rank, onClick }: { a: OrgAssessment; rank: number; onClick: () => void }) {
  return (
    <li>
      <button type="button" onClick={onClick} className="grid w-full grid-cols-[22px_1fr_96px_32px] items-center gap-2 rounded-md px-2 py-1.5 text-left text-[11.5px] hover:bg-slate-50">
        <span className={cn("flex h-5 w-5 items-center justify-center rounded-full text-[10.5px] font-bold", rank === 1 ? "bg-amber-100 text-amber-700" : rank === 2 ? "bg-orange-50 text-orange-600" : "bg-slate-100 text-slate-600")}>{rank}</span>
        <span className="truncate text-[#0f1b3d]">{a.name}</span>
        <span className="h-2 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-[#2563eb]" style={{ width: `${a.passRate ?? 0}%` }} /></span>
        <span className="text-right text-slate-600">{a.passRate}%</span>
      </button>
    </li>
  );
}

function UpdateRow({ u, onClick }: { u: OrgAssessmentUpdate; onClick: () => void }) {
  return (
    <li>
      <button type="button" onClick={onClick} className="flex w-full items-start gap-3 rounded-lg px-1 py-1.5 text-left hover:bg-slate-50">
        <PersonAvatar name={u.actor} url={REVIEWER_PHOTOS[u.actor]} size={32} />
        <span className="min-w-0 flex-1 leading-snug">
          <span className="block text-[12px] font-semibold text-[#0f1b3d]">{u.actor}</span>
          <span className="block text-[11px] text-slate-600">{u.text}</span>
          <span className="block truncate text-[11px] text-slate-500">{u.assessment}</span>
        </span>
        <span className="flex-none text-[10.5px] text-slate-400">{ago(u.at)}</span>
      </button>
    </li>
  );
}
