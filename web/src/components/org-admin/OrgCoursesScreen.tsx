"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Archive,
  ArchiveRestore,
  BarChart3,
  BookOpen,
  Building2,
  CheckCircle2,
  Clock,
  Code2,
  Copy,
  Download,
  Eye,
  FileText,
  Globe,
  Headphones,
  Layers,
  LayoutGrid,
  Lock,
  MessageSquare,
  Monitor,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Target,
  Trash2,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import {
  BigDonut,
  Detail,
  Empty,
  Footer,
  FormModal,
  KpiTile,
  MenuItem,
  ModalShell,
  OrgHero,
  Pages,
  Panel,
  PrimaryButton,
  Quick,
  Select,
  Small,
  SortHead,
  TrendText,
  type SortState,
} from "@/components/org-admin/ui";
import { combineStatus, usePlatformCollection } from "@/lib/usePlatformCollection";
import {
  COURSE_CATEGORIES,
  COURSE_FORMATS,
  COURSE_STATUSES,
  COURSES_MONTH_START,
  COURSES_NOW,
  TOP_MIN_ENROLLED,
  TREND_MONTHS,
  type CourseFormat,
  type CourseStatus,
  type CourseUpdateIcon,
  type OrgCourse,
  type OrgCourseUpdate,
} from "@/lib/data/orgCourses";
import { cn } from "@/lib/utils";

const ALL_CATEGORIES = "All Categories";
const ALL_FORMATS = "All Formats";
const ALL_STATUSES = "All Statuses";
const FOOTER: [string, string] = ["People develop people. Together.", "Learn · Grow · Perform"];

const fmt = (n: number) => n.toLocaleString("en-US");
const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);
const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const isPublished = (c: OrgCourse) => c.status !== "Draft";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function fmtDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return y && m && d ? `${MONTHS[m - 1]} ${d}, ${y}` : "—";
}
const todayIso = () => {
  const d = new Date(COURSES_NOW);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

function ago(ms: number) {
  const h = Math.floor(Math.max(0, COURSES_NOW - ms) / 3600_000);
  if (h < 1) return "Just now";
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return d < 7 ? `${d}d ago` : `${Math.floor(d / 7)}w ago`;
}

const FORMAT_COLORS: Record<CourseFormat, string> = {
  Video: "#3a86f7",
  Blended: "#1ec27f",
  Live: "#a855f7",
  Reading: "#f97316",
  "Quiz/Assessment": "#fbbf3a",
};

const STATUS_PILL: Record<CourseStatus, string> = {
  Active: "bg-[#dcfce7] text-[#15803d]",
  Draft: "bg-slate-100 text-slate-500",
  "Review Needed": "bg-[#fef3c7] text-[#b45309]",
  Archived: "bg-slate-100 text-slate-500",
};

const CATEGORY_ICON: Record<string, { icon: ReactNode; tone: string }> = {
  "Health & Safety": { icon: <ShieldCheck className="h-3.5 w-3.5" />, tone: "bg-emerald-50 text-emerald-600" },
  Leadership: { icon: <Users className="h-3.5 w-3.5" />, tone: "bg-violet-50 text-violet-600" },
  Compliance: { icon: <Lock className="h-3.5 w-3.5" />, tone: "bg-blue-50 text-blue-600" },
  "IT & Security": { icon: <ShieldAlert className="h-3.5 w-3.5" />, tone: "bg-orange-50 text-orange-500" },
  "People & Culture": { icon: <Users className="h-3.5 w-3.5" />, tone: "bg-pink-50 text-pink-500" },
  "Customer Success": { icon: <Headphones className="h-3.5 w-3.5" />, tone: "bg-teal-50 text-teal-600" },
  Technology: { icon: <Code2 className="h-3.5 w-3.5" />, tone: "bg-indigo-50 text-indigo-600" },
  "Sales & Marketing": { icon: <TrendingUp className="h-3.5 w-3.5" />, tone: "bg-sky-50 text-sky-600" },
  Finance: { icon: <Wallet className="h-3.5 w-3.5" />, tone: "bg-amber-50 text-amber-600" },
  "Data & Analytics": { icon: <BarChart3 className="h-3.5 w-3.5" />, tone: "bg-blue-50 text-blue-600" },
  Communication: { icon: <MessageSquare className="h-3.5 w-3.5" />, tone: "bg-fuchsia-50 text-fuchsia-600" },
  Productivity: { icon: <Clock className="h-3.5 w-3.5" />, tone: "bg-lime-50 text-lime-700" },
};
const categoryIcon = (c: string, format?: CourseFormat) =>
  format === "Reading" && c === "Compliance" ? { icon: <FileText className="h-3.5 w-3.5" />, tone: "bg-violet-50 text-violet-600" } : CATEGORY_ICON[c] ?? { icon: <BookOpen className="h-3.5 w-3.5" />, tone: "bg-slate-100 text-slate-600" };

const UPDATE_ICON: Record<CourseUpdateIcon, { icon: ReactNode; tone: string }> = {
  people: { icon: <Users className="h-4 w-4" />, tone: "bg-violet-50 text-violet-600" },
  published: { icon: <Layers className="h-4 w-4" />, tone: "bg-emerald-50 text-emerald-600" },
  shield: { icon: <ShieldAlert className="h-4 w-4" />, tone: "bg-orange-50 text-orange-500" },
  review: { icon: <AlertCircle className="h-4 w-4" />, tone: "bg-amber-50 text-amber-500" },
  archive: { icon: <Archive className="h-4 w-4" />, tone: "bg-slate-100 text-slate-500" },
  enrolled: { icon: <UserPlus className="h-4 w-4" />, tone: "bg-blue-50 text-blue-600" },
};

type SortKey = "name" | "category" | "format" | "enrolled" | "completion" | "status" | "lastUpdated";

type Modal =
  | { kind: "view"; id: string }
  | { kind: "form"; id: string | null }
  | { kind: "enroll"; id?: string }
  | { kind: "delete"; ids: string[] }
  | { kind: "categories" }
  | { kind: "formats" }
  | { kind: "trend" }
  | { kind: "top" }
  | { kind: "updates" }
  | null;

export function OrgCoursesScreen() {
  const [courses, setCourses, courseStatus, reloadCourses] = usePlatformCollection<OrgCourse>("org.courses");
  const [updates, setUpdates, updStatus, reloadUpdates] = usePlatformCollection<OrgCourseUpdate>("org.courseUpdates");
  const status = combineStatus(courseStatus, updStatus);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>(ALL_CATEGORIES);
  const [format, setFormat] = useState<string>(ALL_FORMATS);
  const [statusFilter, setStatusFilter] = useState<string>(ALL_STATUSES);
  const [overdueOnly, setOverdueOnly] = useState(false);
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
  useEffect(() => setPage(1), [search, category, format, statusFilter, overdueOnly, sort, perPage]);
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => !(e.target as HTMLElement).closest(`[data-menu="${menu}"]`) && setMenu(null);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  const hasFilters = !!search.trim() || category !== ALL_CATEGORIES || format !== ALL_FORMATS || statusFilter !== ALL_STATUSES || overdueOnly;
  const resetFilters = () => {
    setSearch("");
    setCategory(ALL_CATEGORIES);
    setFormat(ALL_FORMATS);
    setStatusFilter(ALL_STATUSES);
    setOverdueOnly(false);
  };
  const scrollToTable = () => tableRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  // every widget on the screen is built from this filtered list
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter(
      (c) =>
        (category === ALL_CATEGORIES || c.category === category) &&
        (format === ALL_FORMATS || c.format === format) &&
        (statusFilter === ALL_STATUSES || c.status === statusFilter) &&
        (!overdueOnly || c.overdueLearners > 0) &&
        (!q || [c.name, c.category, c.format, c.description, c.instructor].some((v) => v.toLowerCase().includes(q))),
    );
  }, [courses, search, category, format, statusFilter, overdueOnly]);

  const sorted = useMemo(() => {
    if (!sort) return filtered;
    const val = (c: OrgCourse) => (sort.key === "status" ? COURSE_STATUSES.indexOf(c.status) : c[sort.key]);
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

  // completion per month-end over the filtered, published courses
  const trend = useMemo(
    () =>
      TREND_MONTHS.map((label, m) => {
        const vals = filtered.filter(isPublished).map((c) => c.history[m]).filter((v): v is number => v !== null && v !== undefined);
        return { label, value: vals.length ? Math.round(mean(vals)) : null, courses: vals.length };
      }),
    [filtered],
  );

  const kpi = useMemo(() => {
    const before = filtered.filter((c) => c.createdAt < COURSES_MONTH_START);
    const change = (now: number, prev: number) => (prev ? Math.round(((now - prev) / prev) * 100) : now ? 100 : 0);
    const active = filtered.filter((c) => c.status === "Active").length;
    const enrollments = filtered.reduce((s, c) => s + c.activeLearners, 0);
    const completion = mean(filtered.filter(isPublished).map((c) => c.completion));
    const prevVals = filtered.filter(isPublished).map((c) => c.history[4]).filter((v): v is number => v !== null && v !== undefined);
    const prevCompletion = mean(prevVals);
    const blended = filtered.filter((c) => c.format === "Blended").length;
    const overdue = filtered.filter((c) => c.overdueLearners > 0).length;
    return {
      total: filtered.length,
      totalTrend: change(filtered.length, before.length),
      active,
      activeTrend: change(active, before.filter((c) => c.prevStatus === "Active").length),
      enrollments,
      enrollmentsTrend: change(enrollments, before.reduce((s, c) => s + c.prevActiveLearners, 0)),
      completion: Math.round(completion),
      completionTrend: prevVals.length ? Math.round(((completion - prevCompletion) / prevCompletion) * 100) : 0,
      blended,
      blendedTrend: change(blended, before.filter((c) => c.format === "Blended").length),
      overdue,
      overdueDelta: overdue - before.filter((c) => c.prevOverdue).length,
    };
  }, [filtered]);

  const formats = useMemo(
    () => COURSE_FORMATS.map((f) => ({ key: f, label: f, color: FORMAT_COLORS[f], value: filtered.filter((c) => c.format === f).length })),
    [filtered],
  );
  const top = useMemo(
    () => filtered.filter((c) => c.status !== "Archived" && c.enrolled >= TOP_MIN_ENROLLED).sort((a, b) => b.completion - a.completion),
    [filtered],
  );
  const names = useMemo(() => new Set(filtered.map((c) => c.name)), [filtered]);
  const feed = useMemo(() => updates.filter((u) => names.has(u.courseName) || !courses.some((c) => c.name === u.courseName)).sort((a, b) => b.at - a.at), [updates, names, courses]);

  /* ---------------- mutations ---------------- */

  const log = (courseName: string, title: string, detail: string, icon: CourseUpdateIcon) =>
    setUpdates((list) => [{ id: uid("cu"), courseName, title, detail, icon, at: Date.now() }, ...list]);

  const setStatusFor = (ids: string[], next: CourseStatus) => {
    const targets = courses.filter((c) => ids.includes(c.id) && c.status !== next);
    setCourses((list) =>
      list.map((c) => {
        if (!targets.some((t) => t.id === c.id)) return c;
        const history = [...c.history];
        if (next !== "Draft") history[5] = c.completion;
        return { ...c, status: next, lastUpdated: todayIso(), history, overdueLearners: next === "Archived" ? 0 : c.overdueLearners };
      }),
    );
    const verb = next === "Active" ? "published" : next === "Archived" ? "archived" : next === "Review Needed" ? "marked for review" : "moved to drafts";
    targets.forEach((c) =>
      log(c.name, next === "Review Needed" ? "Course marked for review" : `${c.name} ${verb}`, next === "Review Needed" ? c.name : next === "Archived" ? "Moved to archive" : next === "Active" ? "Now available to learners" : "Hidden from learners", next === "Archived" ? "archive" : next === "Review Needed" ? "review" : "published"),
    );
    setToast(targets.length ? `${targets.length} course${targets.length > 1 ? "s" : ""} ${verb}` : `Already ${next.toLowerCase()}`);
  };

  const duplicate = (c: OrgCourse) => {
    let name = `${c.name} (Copy)`;
    for (let n = 2; courses.some((x) => x.name === name); n++) name = `${c.name} (Copy ${n})`;
    const copy: OrgCourse = { ...c, id: uid("crs"), name, status: "Draft", enrolled: 0, activeLearners: 0, completion: 0, overdueLearners: 0, history: [null, null, null, null, null, null], prevStatus: null, prevActiveLearners: 0, prevOverdue: false, createdAt: Date.now(), lastUpdated: todayIso() };
    setCourses((list) => {
      const i = list.findIndex((x) => x.id === c.id);
      return [...list.slice(0, i + 1), copy, ...list.slice(i + 1)];
    });
    log(name, "Course duplicated", `Draft copy of ${c.name}`, "published");
    setToast(`${name} saved as a draft`);
  };

  const exportCsv = (rows: OrgCourse[]) => {
    if (!rows.length) return setToast("Nothing to export.");
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const csv = [
      "Course Name,Category,Format,Enrolled,Completion Rate,Status,Last Updated,Instructor",
      ...rows.map((c) => [c.name, c.category, c.format, c.enrolled, `${c.completion}%`, c.status, fmtDate(c.lastUpdated), c.instructor].map(esc).join(",")),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "courses.csv";
    a.click();
    URL.revokeObjectURL(url);
    setToast(`Exported ${rows.length} course${rows.length > 1 ? "s" : ""}.`);
  };

  if (status !== "ready") {
    return (
      <AppShell screenLabel="Screen 6" sidebarFooter={FOOTER}>
        <PlatformDataState status={status} onRetry={() => { void reloadCourses(); void reloadUpdates(); }} />
      </AppShell>
    );
  }

  const selectedIds = Array.from(selected).filter((id) => courses.some((c) => c.id === id));
  const viewing = modal?.kind === "view" ? courses.find((c) => c.id === modal.id) : undefined;
  const editing = modal?.kind === "form" && modal.id ? courses.find((c) => c.id === modal.id) : undefined;
  const toggle = <T extends string>(set: (fn: (v: T) => T) => void, all: T, value: T) => set((v) => (v === value ? all : value));

  return (
    <AppShell screenLabel="Screen 6" sidebarFooter={FOOTER}>
      {/* HERO */}
      <OrgHero
        title={
          <>
            Courses
            <span className="rounded-full border border-[#c9dcff] bg-white/70 px-3 py-1 text-[12.5px] font-medium tracking-normal text-[#1a5cff]">Organization Admin / HR-L&amp;D — Screen 6</span>
          </>
        }
        description="Manage course catalog, enrollments, completion, formats, and learning performance across the organization."
        stats={[
          { icon: <Building2 className="h-4 w-4" />, label: "Acme Corp" },
          { icon: <Users className="h-4 w-4" />, label: "860 employees", href: "/employees" },
          { icon: <LayoutGrid className="h-4 w-4" />, label: "12 departments", href: "/departments" },
          { icon: <Globe className="h-4 w-4" />, label: "Stronger teams, brighter tomorrow" },
        ]}
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <KpiTile onClick={() => { resetFilters(); setSort(null); scrollToTable(); }} icon={<BookOpen className="h-5 w-5" />} tone="bg-[#e8f0ff] text-[#1a5cff]" label="Total Courses" value={fmt(kpi.total)}
          sub={<TrendText value={kpi.totalTrend} suffix="% from last month" />} />
        <KpiTile active={statusFilter === "Active"} onClick={() => { toggle(setStatusFilter, ALL_STATUSES, "Active"); scrollToTable(); }} icon={<Layers className="h-5 w-5" />} tone="bg-[#dcfce7] text-[#16a34a]" label="Active Courses" value={fmt(kpi.active)}
          sub={<TrendText value={kpi.activeTrend} suffix="% from last month" />} />
        <KpiTile active={sort?.key === "enrolled"} onClick={() => { setSort({ key: "enrolled", dir: "desc" }); scrollToTable(); }} icon={<Users className="h-5 w-5" />} tone="bg-[#e8f0ff] text-[#1a5cff]" label="Total Enrollments" value={fmt(kpi.enrollments)}
          sub={<TrendText value={kpi.enrollmentsTrend} suffix="% from last month" />} />
        <KpiTile active={sort?.key === "completion"} onClick={() => setModal({ kind: "trend" })} icon={<Target className="h-5 w-5" />} tone="bg-[#dcfce7] text-[#16a34a]" label="Completion Rate" value={`${kpi.completion}%`}
          sub={<TrendText value={kpi.completionTrend} suffix="% from last month" />} />
        <KpiTile active={format === "Blended"} onClick={() => { toggle(setFormat, ALL_FORMATS, "Blended"); scrollToTable(); }} icon={<Monitor className="h-5 w-5" />} tone="bg-[#e8f0ff] text-[#1a5cff]" label="Blended Courses" value={fmt(kpi.blended)}
          sub={<TrendText value={kpi.blendedTrend} suffix="% from last month" />} />
        <KpiTile active={overdueOnly} onClick={() => { setOverdueOnly((v) => !v); scrollToTable(); }} icon={<AlertTriangle className="h-5 w-5" />} tone="bg-[#ffe4e6] text-[#e11d48]" label="Overdue Courses" value={fmt(kpi.overdue)}
          sub={<TrendText value={kpi.overdueDelta} suffix=" from last month" invert />} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_372px]">
        <div className="flex min-w-0 flex-col gap-4">
          {/* DIRECTORY */}
          <section ref={tableRef} className="scroll-mt-5 rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="flex flex-col gap-3 p-4 pb-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[17px] font-bold text-[#0f1b3d]">Course Directory</h2>
                <button type="button" onClick={() => setModal({ kind: "form", id: null })} className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#1a5cff] px-4 text-[12.5px] font-semibold text-white hover:bg-[#1450e6]">
                  <Plus className="h-4 w-4" />Add Course
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-[200px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search courses, categories, or keywords..."
                    className="h-9 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-[12.5px] placeholder:text-slate-400 focus:border-[#1a5cff] focus:outline-none" />
                </div>
                <Select value={category} onChange={setCategory} options={[ALL_CATEGORIES, ...COURSE_CATEGORIES]} label="Category" className="w-[140px]" />
                <Select value={format} onChange={setFormat} options={[ALL_FORMATS, ...COURSE_FORMATS]} label="Format" className="w-[130px]" />
                <Select value={statusFilter} onChange={setStatusFilter} options={[ALL_STATUSES, ...COURSE_STATUSES]} label="Status" className="w-[130px]" />
                {hasFilters && (
                  <button type="button" onClick={resetFilters} className="h-9 rounded-lg bg-[#eef4ff] px-3 text-[12.5px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Reset</button>
                )}
              </div>
              {overdueOnly && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef4ff] py-1 pl-2.5 pr-1.5 font-semibold text-[#1a5cff]">
                    Courses with overdue learners
                    <button type="button" aria-label="Remove filter" onClick={() => setOverdueOnly(false)} className="rounded-full p-0.5 hover:bg-[#dbe7ff]"><X className="h-3 w-3" /></button>
                  </span>
                </div>
              )}
              {selectedIds.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg bg-[#f5f8ff] px-3 py-2 text-[12px]">
                  <span className="font-semibold text-[#0f1b3d]">{selectedIds.length} selected</span>
                  <Small onClick={() => setStatusFor(selectedIds, "Active")} icon={<Send className="h-3.5 w-3.5" />}>Publish</Small>
                  <Small onClick={() => setStatusFor(selectedIds, "Archived")} icon={<Archive className="h-3.5 w-3.5" />}>Archive</Small>
                  <Small onClick={() => exportCsv(courses.filter((c) => selected.has(c.id)))} icon={<Download className="h-3.5 w-3.5" />}>Export</Small>
                  <Small onClick={() => setModal({ kind: "delete", ids: selectedIds })} icon={<Trash2 className="h-3.5 w-3.5" />}>Delete</Small>
                  <button type="button" onClick={() => setSelected(new Set())} className="ml-auto text-slate-500 hover:text-slate-700">Clear</button>
                </div>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-[11.5px]">
                <thead>
                  <tr className="whitespace-nowrap border-y border-slate-100 bg-[#f8fafc] text-left font-semibold text-[#334155]">
                    <th className="w-8 py-2.5 pl-4">
                      <input type="checkbox" aria-label="Select page" className="h-3.5 w-3.5 accent-[#1a5cff]" checked={pageRows.length > 0 && pageRows.every((c) => selected.has(c.id))}
                        onChange={() => { const all = pageRows.every((c) => selected.has(c.id)); setSelected((prev) => { const n = new Set(prev); pageRows.forEach((c) => (all ? n.delete(c.id) : n.add(c.id))); return n; }); }} />
                    </th>
                    <th className="px-1 py-2.5"><SortHead label="Course Name" k="name" sort={sort} setSort={setSort} idleIcon /></th>
                    <th className="px-1 py-2.5"><SortHead label="Category" k="category" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5"><SortHead label="Format" k="format" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5"><SortHead label="Enrolled" k="enrolled" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5"><SortHead label="Completion Rate" k="completion" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5"><SortHead label="Status" k="status" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5"><SortHead label="Last Updated" k="lastUpdated" sort={sort} setSort={setSort} /></th>
                    <th className="py-2.5 pl-1 pr-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[#334155]">
                  {pageRows.map((c) => {
                    const ic = categoryIcon(c.category, c.format);
                    return (
                      <tr key={c.id} className={cn("whitespace-nowrap hover:bg-slate-50/70", selected.has(c.id) && "bg-[#f5f8ff]")}>
                        <td className="py-2 pl-4">
                          <input type="checkbox" aria-label={`Select ${c.name}`} className="h-3.5 w-3.5 accent-[#1a5cff]" checked={selected.has(c.id)}
                            onChange={() => setSelected((prev) => { const n = new Set(prev); if (n.has(c.id)) n.delete(c.id); else n.add(c.id); return n; })} />
                        </td>
                        <td className="px-1 py-2">
                          <button type="button" onClick={() => setModal({ kind: "view", id: c.id })} className="flex items-center gap-2 font-medium text-[#0f1b3d] hover:text-[#1a5cff]">
                            <span className={cn("flex h-6 w-6 flex-none items-center justify-center rounded-md", ic.tone)}>{ic.icon}</span>
                            <span className="max-w-[150px] truncate" title={c.name}>{c.name}</span>
                          </button>
                        </td>
                        <td className="px-1 py-2"><button type="button" onClick={() => setCategory(c.category)} title={`Show ${c.category} courses`} className="hover:text-[#1a5cff]">{c.category}</button></td>
                        <td className="px-1 py-2"><button type="button" onClick={() => setFormat(c.format)} title={`Show ${c.format} courses`} className="hover:text-[#1a5cff]">{c.format}</button></td>
                        <td className="px-1 py-2">{fmt(c.enrolled)}</td>
                        <td className="px-1 py-2">
                          <span className="flex items-center gap-2">
                            <span className="w-7">{c.completion}%</span>
                            <span className="h-2 w-[60px] overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-[#2563eb]" style={{ width: `${c.completion}%` }} /></span>
                          </span>
                        </td>
                        <td className="px-1 py-2">
                          <button type="button" onClick={() => setStatusFilter(c.status)} title={`Show ${c.status.toLowerCase()} courses`} className={cn("inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold", STATUS_PILL[c.status])}>
                            <span className="h-1.5 w-1.5 rounded-full bg-current" />{c.status}
                          </button>
                        </td>
                        <td className="px-1 py-2 text-slate-600">{fmtDate(c.lastUpdated)}</td>
                        <td className="py-2 pl-1 pr-3 text-center">
                          <div className="relative inline-block" data-menu={c.id}>
                            <button type="button" aria-label={`Actions for ${c.name}`} onClick={() => setMenu((m) => (m === c.id ? null : c.id))} className="rounded-md p-1 text-slate-500 hover:bg-slate-100"><MoreHorizontal className="h-4 w-4" /></button>
                            {menu === c.id && (
                              <div role="menu" className="absolute right-0 top-7 z-30 w-48 overflow-hidden rounded-xl border border-slate-100 bg-white py-1 text-left shadow-lg">
                                <MenuItem icon={<Eye className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "view", id: c.id }); }}>View details</MenuItem>
                                <MenuItem icon={<Pencil className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "form", id: c.id }); }}>Edit course</MenuItem>
                                {c.status !== "Archived" && <MenuItem icon={<UserPlus className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "enroll", id: c.id }); }}>Manage enrollments</MenuItem>}
                                <MenuItem icon={<Copy className="h-4 w-4" />} onClick={() => { setMenu(null); duplicate(c); }}>Duplicate</MenuItem>
                                {(c.status === "Draft" || c.status === "Review Needed") && <MenuItem icon={<Send className="h-4 w-4" />} onClick={() => { setMenu(null); setStatusFor([c.id], "Active"); }}>Publish</MenuItem>}
                                {c.status === "Active" && <MenuItem icon={<AlertCircle className="h-4 w-4" />} onClick={() => { setMenu(null); setStatusFor([c.id], "Review Needed"); }}>Mark for review</MenuItem>}
                                {c.status === "Archived" ? (
                                  <MenuItem icon={<ArchiveRestore className="h-4 w-4" />} onClick={() => { setMenu(null); setStatusFor([c.id], "Active"); }}>Restore</MenuItem>
                                ) : (
                                  <MenuItem icon={<Archive className="h-4 w-4" />} onClick={() => { setMenu(null); setStatusFor([c.id], "Archived"); }}>Archive</MenuItem>
                                )}
                                <div className="my-1 border-t border-slate-100" />
                                <MenuItem danger icon={<Trash2 className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "delete", ids: [c.id] }); }}>Delete</MenuItem>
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
                        No courses match the current filters.{" "}
                        <button type="button" onClick={resetFilters} className="font-semibold text-[#1a5cff] hover:underline">Reset filters</button>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 text-[12.5px] text-slate-600 md:flex-row md:items-center md:justify-between">
              <span>Showing {sorted.length ? (safePage - 1) * perPage + 1 : 0}–{Math.min(safePage * perPage, sorted.length)} of {sorted.length} courses</span>
              <Pages page={safePage} total={totalPages} onChange={setPage} />
              <label className="flex items-center gap-2">
                Rows per page
                <Select value={String(perPage)} onChange={(v) => setPerPage(Number(v))} options={["8", "16", "32"]} label="Rows per page" className="w-[70px]" />
              </label>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* COMPLETION TREND */}
            <Panel title="Course Completion Trend" onViewAll={() => setModal({ kind: "trend" })}>
              {trend.some((t) => t.value !== null) ? <TrendChart points={trend} /> : <Empty>No published courses in this view.</Empty>}
            </Panel>

            {/* TOP PERFORMING */}
            <Panel title="Top Performing Courses" onViewAll={() => setModal({ kind: "top" })}>
              {top.length ? (
                <>
                  <div className="grid grid-cols-[28px_1fr_120px_34px] gap-3 rounded-md bg-[#f8fafc] px-2 py-1.5 text-[11.5px] font-medium text-slate-500"><span>#</span><span>Course Name</span><span>Completion Rate</span><span /></div>
                  <ol className="mt-1">{top.slice(0, 5).map((c, i) => <TopRow key={c.id} c={c} rank={i + 1} onClick={() => setModal({ kind: "view", id: c.id })} />)}</ol>
                </>
              ) : <Empty>No courses with {TOP_MIN_ENROLLED}+ enrollments in this view.</Empty>}
            </Panel>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          {/* FORMAT DISTRIBUTION */}
          <Panel title="Course Format Distribution" onViewAll={() => setModal({ kind: "formats" })}>
            {kpi.total ? (
              <div className="flex items-center gap-4 py-1">
                <BigDonut rows={formats} total={kpi.total} active={format === ALL_FORMATS ? null : format} centerLabel="Courses" size={140} stroke={19} gap={0} large
                  onSelect={(key) => toggle(setFormat, ALL_FORMATS, key)} />
                <ul className="min-w-0 flex-1 space-y-2.5">
                  {formats.map((r) => (
                    <li key={r.key}>
                      <button type="button" onClick={() => toggle(setFormat, ALL_FORMATS, r.key)} className={cn("grid w-full grid-cols-[1fr_26px_32px] items-center gap-1 rounded px-1 py-0.5 text-left text-[12.5px] hover:bg-slate-50", format === r.key && "bg-[#eef4ff]")}>
                        <span className="flex min-w-0 items-center gap-2 text-[#334155]"><span className="h-3 w-3 flex-none rounded-full" style={{ background: r.color }} /><span className="truncate">{r.label}</span></span>
                        <span className="text-right font-bold text-[#0f1b3d]">{r.value}</span>
                        <span className="text-right text-slate-500">{pct(r.value, kpi.total)}%</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : <Empty>No courses in this view.</Empty>}
          </Panel>

          {/* RECENT UPDATES */}
          <Panel title="Recent Course Updates" onViewAll={() => setModal({ kind: "updates" })}>
            {feed.length ? (
              <ul className="space-y-1">{feed.slice(0, 5).map((u) => <UpdateRow key={u.id} u={u} onClick={() => { const c = courses.find((x) => x.name === u.courseName); if (c) setModal({ kind: "view", id: c.id }); else setToast(`${u.courseName} is no longer in the catalog`); }} />)}</ul>
            ) : <Empty>No recent updates for these courses.</Empty>}
          </Panel>

          {/* QUICK ACTIONS */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <h2 className="mb-3 text-[16px] font-bold text-[#0f1b3d]">Quick Actions</h2>
            <div className="grid grid-cols-2 gap-2.5">
              <Quick icon={<span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1a5cff] text-white"><Plus className="h-4 w-4" /></span>} tone="bg-[#eef4ff]" title="Add New Course" sub="Create a new course" onClick={() => setModal({ kind: "form", id: null })} />
              <Quick icon={<Users className="h-7 w-7 text-[#16a34a]" />} tone="bg-[#ecfdf3]" title="Manage Enrollments" sub="View and manage learners" onClick={() => setModal({ kind: "enroll" })} />
              <Quick icon={<BookOpen className="h-7 w-7 text-[#7c3aed]" />} tone="bg-[#f5f0ff]" title="Course Categories" sub="Organize course library" onClick={() => setModal({ kind: "categories" })} />
              <Quick icon={<BarChart3 className="h-7 w-7 text-[#1a5cff]" />} tone="bg-[#eef4ff]" title="Course Reports" sub="View learning analytics" href="/reports" />
            </div>
          </section>
        </div>
      </div>

      {/* ---------------- modals ---------------- */}

      {viewing && (
        <ModalShell title={viewing.name} subtitle={viewing.description} onClose={() => setModal(null)}>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
            <Detail label="Category" value={viewing.category} />
            <Detail label="Format" value={viewing.format} />
            <Detail label="Status" value={viewing.status} />
            <Detail label="Instructor" value={viewing.instructor} />
            <Detail label="Enrolled (all time)" value={fmt(viewing.enrolled)} />
            <Detail label="Currently learning" value={fmt(viewing.activeLearners)} />
            <Detail label="Completion rate" value={`${viewing.completion}%`} />
            <Detail label="Overdue learners" value={fmt(viewing.overdueLearners)} />
            <Detail label="Duration" value={`${viewing.durationHours} h`} />
            <Detail label="Last updated" value={fmtDate(viewing.lastUpdated)} />
          </dl>
          {viewing.history.some((v) => v !== null) && (
            <div className="mt-4">
              <p className="mb-1 text-xs font-semibold text-[#0f1b3d]">Completion trend</p>
              <TrendChart points={TREND_MONTHS.map((label, m) => ({ label, value: viewing.history[m] ?? null, courses: 1 }))} compact />
            </div>
          )}
          <Footer>
            <button type="button" onClick={() => setModal({ kind: "form", id: viewing.id })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Pencil className="h-3.5 w-3.5" />Edit</button>
            {viewing.status !== "Archived" && <button type="button" onClick={() => setModal({ kind: "enroll", id: viewing.id })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><UserPlus className="h-3.5 w-3.5" />Enroll learners</button>}
            <PrimaryButton onClick={() => setModal(null)}>Done</PrimaryButton>
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "form" && (
        <FormModal
          title={editing ? "Edit course" : "Add new course"}
          subtitle={editing ? editing.name : "Add a course to the catalog"}
          submitLabel={editing ? "Save changes" : "Add course"}
          onClose={() => setModal(null)}
          fields={[
            { name: "name", label: "Course name", placeholder: "e.g. Presentation Skills", initial: editing?.name ?? "" },
            { name: "category", label: "Category", options: COURSE_CATEGORIES, initial: editing?.category },
            { name: "format", label: "Format", options: COURSE_FORMATS, initial: editing?.format },
            { name: "status", label: "Status", options: editing ? COURSE_STATUSES : ["Draft", "Active"], initial: editing?.status ?? "Draft" },
            { name: "duration", label: "Duration (hours)", type: "number", initial: String(editing?.durationHours ?? 2) },
            { name: "instructor", label: "Instructor", placeholder: "Who teaches it?", initial: editing?.instructor ?? "" },
            { name: "description", label: "Description", placeholder: "What will learners get out of it?", initial: editing?.description ?? "" },
          ]}
          onSubmit={(v) => {
            const name = v.name.trim();
            const duration = Number(v.duration);
            if (!name) return "Course name is required.";
            if (courses.some((c) => c.name.toLowerCase() === name.toLowerCase() && c.id !== editing?.id)) return "A course with this name already exists.";
            if (!(duration > 0 && duration <= 200)) return "Duration must be between 1 and 200 hours.";
            const fields = { name, category: v.category, format: v.format as CourseFormat, durationHours: Math.round(duration), instructor: v.instructor.trim() || "To be assigned", description: v.description.trim() || "No description yet.", lastUpdated: todayIso() };
            if (editing) {
              const next = v.status as CourseStatus;
              setCourses((list) => list.map((c) => {
                if (c.id !== editing.id) return c;
                const history = [...c.history];
                if (next !== "Draft") history[5] = c.completion;
                return { ...c, ...fields, status: next, history };
              }));
              if (editing.name !== name) setUpdates((list) => list.map((u) => (u.courseName === editing.name ? { ...u, courseName: name } : u)));
              log(name, `${name} updated`, editing.status !== v.status ? `Status changed to ${v.status}` : "Course details revised", "people");
              setToast(`${name} updated`);
            } else {
              const st = v.status as CourseStatus;
              setCourses((list) => [{ id: uid("crs"), ...fields, status: st, enrolled: 0, activeLearners: 0, completion: 0, overdueLearners: 0, history: [null, null, null, null, null, st === "Draft" ? null : 0], prevStatus: null, prevActiveLearners: 0, prevOverdue: false, createdAt: Date.now() }, ...list]);
              log(name, st === "Draft" ? "New course drafted" : "New course published", name, "published");
              setSort(null);
              setToast(`${name} added`);
            }
            setModal(null);
            return null;
          }}
        />
      )}

      {modal?.kind === "enroll" && (
        <FormModal
          title="Manage enrollments"
          subtitle="Enroll learners in a course or remove inactive ones"
          submitLabel="Apply"
          onClose={() => setModal(null)}
          fields={[
            { name: "course", label: "Course", options: courses.filter((c) => c.status !== "Archived").map((c) => c.name), initial: courses.find((c) => c.id === modal.id)?.name },
            { name: "action", label: "Action", options: ["Enroll learners", "Remove learners"] },
            { name: "count", label: "Number of learners", type: "number", initial: "10" },
          ]}
          onSubmit={(v) => {
            const c = courses.find((x) => x.name === v.course);
            const n = Number(v.count);
            if (!c) return "Choose a course.";
            if (!Number.isInteger(n) || n < 1) return "Enter how many learners.";
            const add = v.action === "Enroll learners";
            if (add && c.enrolled + n > 860) return `Only ${860 - c.enrolled} employees are not enrolled yet.`;
            if (!add && n > c.activeLearners) return `Only ${c.activeLearners} learners are currently in this course.`;
            setCourses((list) => list.map((x) => {
              if (x.id !== c.id) return x;
              const enrolled = add ? x.enrolled + n : x.enrolled - n;
              const completion = enrolled ? Math.min(100, Math.round((x.completion * x.enrolled) / enrolled)) : 0;
              const history = [...x.history];
              if (x.status !== "Draft") history[5] = completion;
              return { ...x, enrolled, activeLearners: x.activeLearners + (add ? n : -n), completion, history, overdueLearners: Math.min(x.overdueLearners, x.activeLearners + (add ? n : -n)), lastUpdated: todayIso() };
            }));
            log(c.name, add ? `${n} learner${n > 1 ? "s" : ""} enrolled` : `${n} learner${n > 1 ? "s" : ""} removed`, c.name, "enrolled");
            setToast(`${c.name}: ${add ? "enrolled" : "removed"} ${n} learner${n > 1 ? "s" : ""}`);
            setModal(null);
            return null;
          }}
        />
      )}

      {modal?.kind === "delete" && (
        <ModalShell title={modal.ids.length > 1 ? `Delete ${modal.ids.length} courses?` : "Delete course?"} onClose={() => setModal(null)}>
          <p className="text-sm text-slate-600">
            {courses.filter((c) => modal.ids.includes(c.id)).map((c) => c.name).join(", ")} will be removed from the catalog, with their enrollments. Archive instead if you may need them again.
          </p>
          <Footer>
            <button type="button" onClick={() => setModal(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
            <button type="button" onClick={() => {
              const n = modal.ids.length;
              setCourses((list) => list.filter((c) => !modal.ids.includes(c.id)));
              setSelected((s) => { const next = new Set(s); modal.ids.forEach((id) => next.delete(id)); return next; });
              setToast(`${n} course${n > 1 ? "s" : ""} deleted`);
              setModal(null);
            }} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"><Trash2 className="h-3.5 w-3.5" />Delete</button>
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "categories" && (
        <ModalShell title="Course categories" subtitle={`${COURSE_CATEGORIES.length} categories · pick one to filter the screen`} onClose={() => setModal(null)}>
          <ul className="space-y-1">
            {COURSE_CATEGORIES.map((cat) => {
              const list = courses.filter((c) => c.category === cat);
              const ic = categoryIcon(cat);
              return (
                <li key={cat}>
                  <button type="button" onClick={() => { setCategory(cat); setModal(null); scrollToTable(); }} className={cn("grid w-full grid-cols-[1fr_70px_90px] items-center gap-3 rounded-lg px-2 py-1.5 text-left text-[12.5px] hover:bg-slate-50", category === cat && "bg-[#eef4ff]")}>
                    <span className="flex items-center gap-2 font-medium text-[#0f1b3d]"><span className={cn("flex h-6 w-6 items-center justify-center rounded-md", ic.tone)}>{ic.icon}</span>{cat}</span>
                    <span className="text-right text-slate-600">{list.length} courses</span>
                    <span className="text-right text-slate-500">{Math.round(mean(list.filter(isPublished).map((c) => c.completion)))}% complete</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {category !== ALL_CATEGORIES && (
            <Footer><button type="button" onClick={() => { setCategory(ALL_CATEGORIES); setModal(null); }} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Show all categories</button></Footer>
          )}
        </ModalShell>
      )}

      {modal?.kind === "formats" && (
        <ModalShell title="Course formats" subtitle={`${fmt(kpi.total)} courses${hasFilters ? " in the current view" : ""}`} onClose={() => setModal(null)}>
          <ul className="space-y-1.5">
            {formats.map((r) => {
              const list = filtered.filter((c) => c.format === r.key);
              return (
                <li key={r.key}>
                  <button type="button" onClick={() => { setFormat(r.key); setModal(null); scrollToTable(); }} className="grid w-full grid-cols-[1fr_110px_40px_70px] items-center gap-3 rounded px-1 py-1.5 text-left text-[12.5px] hover:bg-slate-50">
                    <span className="flex items-center gap-2 font-medium text-[#0f1b3d]"><span className="h-3 w-3 rounded-full" style={{ background: r.color }} />{r.label}</span>
                    <span className="h-2 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full" style={{ width: `${pct(r.value, kpi.total)}%`, background: r.color }} /></span>
                    <span className="text-right font-semibold">{r.value}</span>
                    <span className="text-right text-slate-500">{fmt(list.reduce((s, c) => s + c.activeLearners, 0))} learners</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </ModalShell>
      )}

      {modal?.kind === "trend" && (
        <ModalShell title="Course completion trend" subtitle="Average month-end completion of published courses" onClose={() => setModal(null)}>
          <TrendChart points={trend} />
          <table className="mt-3 w-full text-[12px]">
            <thead><tr className="text-left text-slate-500"><th className="py-1">Month</th><th className="py-1 text-right">Completion</th><th className="py-1 text-right">Change</th><th className="py-1 text-right">Courses</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {trend.map((t, i) => {
                const prev = trend[i - 1]?.value;
                return (
                  <tr key={t.label}>
                    <td className="py-1.5 font-medium text-[#0f1b3d]">{t.label}</td>
                    <td className="py-1.5 text-right">{t.value === null ? "—" : `${t.value}%`}</td>
                    <td className={cn("py-1.5 text-right", t.value !== null && prev != null && t.value - prev < 0 ? "text-rose-600" : "text-emerald-600")}>{t.value !== null && prev != null ? `${t.value - prev >= 0 ? "+" : ""}${t.value - prev} pts` : "—"}</td>
                    <td className="py-1.5 text-right text-slate-500">{t.courses}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </ModalShell>
      )}

      {modal?.kind === "top" && (
        <ModalShell title="Top performing courses" subtitle={`Highest completion among courses with ${TOP_MIN_ENROLLED}+ enrollments`} onClose={() => setModal(null)}>
          {top.length ? <ol>{top.map((c, i) => <TopRow key={c.id} c={c} rank={i + 1} onClick={() => setModal({ kind: "view", id: c.id })} />)}</ol> : <Empty>No courses qualify in this view.</Empty>}
        </ModalShell>
      )}

      {modal?.kind === "updates" && (
        <ModalShell title="Recent course updates" subtitle={`${feed.length} updates`} onClose={() => setModal(null)}>
          {feed.length ? <ul className="space-y-1">{feed.map((u) => <UpdateRow key={u.id} u={u} onClick={() => { const c = courses.find((x) => x.name === u.courseName); if (c) setModal({ kind: "view", id: c.id }); }} />)}</ul> : <Empty>No updates.</Empty>}
        </ModalShell>
      )}

      {toast && (
        <div role="status" className="fixed bottom-5 right-5 z-[60] flex max-w-sm items-center gap-2.5 rounded-xl bg-[#0f1b3d] px-4 py-3 text-xs font-semibold text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 flex-none text-emerald-400" /><span>{toast}</span>
        </div>
      )}
    </AppShell>
  );
}

/* ------------------------------------------------------------------ */

/** area line chart of month-end completion; the last point gets a value badge */
function TrendChart({ points, compact }: { points: { label: string; value: number | null; courses: number }[]; compact?: boolean }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 400;
  const H = compact ? 110 : 150;
  const L = 34;
  const R = 14;
  const T = 22;
  const B = 22;
  const x = (i: number) => L + (i * (W - L - R)) / (points.length - 1);
  const y = (v: number) => T + ((100 - v) * (H - T - B)) / 100;
  const pts = points.map((p, i) => (p.value === null ? null : { ...p, i, cx: x(i), cy: y(p.value) })).filter((p): p is NonNullable<typeof p> => p !== null);
  const line = pts.map((p, k) => `${k ? "L" : "M"}${p.cx},${p.cy}`).join(" ");
  const area = pts.length ? `${line} L${pts[pts.length - 1].cx},${y(0)} L${pts[0].cx},${y(0)} Z` : "";
  const last = pts[pts.length - 1];
  const shown = hover !== null ? pts.find((p) => p.i === hover) ?? last : last;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Completion trend">
      <defs>
        <linearGradient id="trendFill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {[0, 25, 50, 75, 100].map((v) => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#eef2f7" />
          <text x={L - 6} y={y(v) + 3} textAnchor="end" fontSize="9" fill="#64748b">{v}%</text>
        </g>
      ))}
      {points.map((p, i) => <text key={p.label} x={x(i)} y={H - 6} textAnchor="middle" fontSize="9" fill="#64748b">{p.label}</text>)}
      {area && <path d={area} fill="url(#trendFill)" />}
      {line && <path d={line} fill="none" stroke="#2563eb" strokeWidth="2.2" strokeLinejoin="round" />}
      {pts.map((p) => (
        <g key={p.i} onMouseEnter={() => setHover(p.i)} onMouseLeave={() => setHover(null)} className="cursor-default">
          <circle cx={p.cx} cy={p.cy} r="12" fill="transparent" />
          <circle cx={p.cx} cy={p.cy} r="3.6" fill="#2563eb" stroke="#fff" strokeWidth="1.5" />
          <title>{`${p.label}: ${p.value}% (${p.courses} courses)`}</title>
        </g>
      ))}
      {shown && (
        <g pointerEvents="none">
          <rect x={Math.min(shown.cx - 20, W - R - 40)} y={shown.cy - 22} width="40" height="16" rx="4" fill="#1a5cff" />
          <text x={Math.min(shown.cx, W - R - 20)} y={shown.cy - 10.5} textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">{shown.value}%</text>
        </g>
      )}
    </svg>
  );
}

function TopRow({ c, rank, onClick }: { c: OrgCourse; rank: number; onClick: () => void }) {
  return (
    <li>
      <button type="button" onClick={onClick} className="grid w-full grid-cols-[28px_1fr_120px_34px] items-center gap-3 rounded-md px-2 py-1.5 text-left text-[12px] hover:bg-slate-50">
        <span className={cn("flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold", rank === 1 ? "bg-amber-100 text-amber-700" : rank === 2 ? "bg-orange-50 text-orange-600" : "bg-slate-100 text-slate-600")}>{rank}</span>
        <span className="truncate font-medium text-[#0f1b3d]">{c.name}</span>
        <span className="h-2.5 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-[#2563eb]" style={{ width: `${c.completion}%` }} /></span>
        <span className="text-right text-slate-600">{c.completion}%</span>
      </button>
    </li>
  );
}

function UpdateRow({ u, onClick }: { u: OrgCourseUpdate; onClick: () => void }) {
  const icon = UPDATE_ICON[u.icon];
  return (
    <li>
      <button type="button" onClick={onClick} className="flex w-full items-center gap-3 rounded-lg px-1 py-1.5 text-left hover:bg-slate-50">
        <span className={cn("flex h-9 w-9 flex-none items-center justify-center rounded-lg", icon.tone)}>{icon.icon}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-[12.5px] font-medium leading-snug text-[#0f1b3d]">{u.title}</span>
          <span className="block truncate text-[11.5px] text-slate-500">{u.detail}</span>
        </span>
        <span className="flex-none text-[11px] text-slate-400">{ago(u.at)}</span>
      </button>
    </li>
  );
}
