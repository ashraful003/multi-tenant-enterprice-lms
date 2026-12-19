"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  BarChart3,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  Eye,
  FileUp,
  LayoutGrid,
  ListChecks,
  MoreHorizontal,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Target,
  Trash2,
  Upload,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import { Detail, Empty, Footer, MenuItem, ModalShell, Pages, PersonAvatar, PrimaryButton, QuoteHero, Select, Small } from "@/components/org-admin/ui";
import { combineStatus, usePlatformCollection } from "@/lib/usePlatformCollection";
import {
  ASSIGNMENT_SOURCES,
  AUTO_SOURCES,
  DAY_MS,
  ENROLL_COURSES,
  ENROLL_DEPARTMENTS,
  ENROLL_NOW,
  ENROLLMENT_STATUSES,
  MONTH_START,
  PEOPLE_PHOTOS,
  PREV_MONTH_START,
  TODAY_ISO,
  TREND_MONTHS,
  type ArchivedEnrollment,
  type AssignmentSource,
  type Enrollment,
  type EnrollmentStatus,
  type EnrollmentUpdate,
  type EnrollmentUpdateKind,
} from "@/lib/data/orgEnrollments";
import { cn } from "@/lib/utils";

const FOOTER: [string, string] = ["People develop people. Together.", "Learn · Grow · Perform"];
const ALL_DEPTS = "All Departments";
const ALL_STATUSES = "All Statuses";
const ALL_SOURCES = "All Assignment Sources";
const YEAR_END = "2024-12-31";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const fmt = (n: number) => n.toLocaleString("en-US");
const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);
const change = (now: number, prev: number) => (prev ? Math.round(((now - prev) / prev) * 100) : 0);
const fmtDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${MONTHS[m - 1]} ${String(d).padStart(2, "0")}, ${y}`;
};
const addDays = (iso: string, days: number) => {
  const [y, m, d] = iso.split("-").map(Number);
  const t = new Date(y, m - 1, d + days, 12);
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
};
const inMonth = (iso: string | null, start: string, end: string) => !!iso && iso >= start && iso < end;
function fmtWhen(ms: number) {
  const age = ENROLL_NOW - ms;
  if (age < 60_000) return "Just now";
  if (age < 3600_000) return `${Math.floor(age / 60_000)} min ago`;
  if (age < DAY_MS) return `${Math.floor(age / 3600_000)} hour${age >= 2 * 3600_000 ? "s" : ""} ago`;
  const d = Math.floor(age / DAY_MS);
  return d < 7 ? `${d} day${d > 1 ? "s" : ""} ago` : fmtDate(new Date(ms).toISOString().slice(0, 10));
}

const STATUS_STYLE: Record<EnrollmentStatus, { pill: string; color: string; label: string }> = {
  Completed: { pill: "border-[#c6efd5] bg-[#eafaf0] text-[#15803d]", color: "#1fae6b", label: "Completed" },
  "In Progress": { pill: "border-[#cfe0fd] bg-[#eef4ff] text-[#1a5cff]", color: "#2f7bf6", label: "In Progress" },
  "Pending Approval": { pill: "border-[#fde3b0] bg-[#fff7e6] text-[#b45309]", color: "#f6b23a", label: "Pending Approval" },
  Waitlisted: { pill: "border-[#e2d4fb] bg-[#f4eeff] text-[#7c3aed]", color: "#a159f2", label: "Waitlisted" },
  Active: { pill: "border-[#c9eef0] bg-[#e9fafb] text-[#0e7c86]", color: "#7cb5f7", label: "Active (Not Started)" },
  Dropped: { pill: "border-[#fecdd3] bg-[#fff1f2] text-[#be123c]", color: "#f2667a", label: "Dropped / Withdrawn" },
};
const DIST_ORDER: EnrollmentStatus[] = ["Completed", "In Progress", "Pending Approval", "Waitlisted", "Active", "Dropped"];

type Modal =
  | { kind: "enroll" }
  | { kind: "assign" }
  | { kind: "approve" }
  | { kind: "import" }
  | { kind: "report" }
  | { kind: "view"; id: string }
  | { kind: "remove"; ids: string[] }
  | { kind: "distribution" }
  | { kind: "updates" }
  | { kind: "courses" }
  | null;

export function OrgEnrollmentsScreen() {
  const [records, setRecords, s1, r1] = usePlatformCollection<Enrollment>("org.enrollments");
  const [archive, , s2, r2] = usePlatformCollection<ArchivedEnrollment>("org.enrollmentArchive");
  const [updates, setUpdates, s3, r3] = usePlatformCollection<EnrollmentUpdate>("org.enrollmentUpdates");
  const status = combineStatus(s1, s2, s3);

  const [search, setSearch] = useState("");
  const [dept, setDept] = useState<string>(ALL_DEPTS);
  const [statusFilter, setStatusFilter] = useState<string>(ALL_STATUSES);
  const [source, setSource] = useState<string>(ALL_SOURCES);
  const [trendRange, setTrendRange] = useState("Last 6 Months");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [menu, setMenu] = useState<string | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => setPage(1), [search, dept, statusFilter, source, perPage]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => !(e.target as HTMLElement).closest(`[data-menu="${menu}"]`) && setMenu(null);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  const hasFilters = !!search.trim() || dept !== ALL_DEPTS || statusFilter !== ALL_STATUSES || source !== ALL_SOURCES;
  const resetFilters = () => {
    setSearch("");
    setDept(ALL_DEPTS);
    setStatusFilter(ALL_STATUSES);
    setSource(ALL_SOURCES);
  };

  // every widget is built from these records
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((e) => {
      if (dept !== ALL_DEPTS && e.department !== dept) return false;
      if (statusFilter !== ALL_STATUSES && e.status !== statusFilter) return false;
      if (source !== ALL_SOURCES && e.source !== source) return false;
      return !q || `${e.learner} ${e.course} ${e.department}`.toLowerCase().includes(q);
    });
  }, [records, search, dept, statusFilter, source]);

  const archived = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (statusFilter !== ALL_STATUSES && statusFilter !== "Completed") return [];
    return archive.filter((a) => (dept === ALL_DEPTS || a.department === dept) && (source === ALL_SOURCES || a.source === source) && (!q || `${a.course} ${a.department}`.toLowerCase().includes(q)));
  }, [archive, search, dept, statusFilter, source]);

  const trend = useMemo(
    () =>
      TREND_MONTHS.map(({ key, label }) => ({
        key,
        label,
        enrolled: filtered.filter((e) => e.enrolledOn.startsWith(key)).length + archived.filter((a) => a.enrolledMonth === key).length,
        completed: filtered.filter((e) => e.completedOn?.startsWith(key)).length + archived.filter((a) => a.completedMonth === key).length,
      })),
    [filtered, archived],
  );

  const kpi = useMemo(() => {
    const thisMonth = (iso: string | null) => inMonth(iso, MONTH_START, "2025-02-01");
    const lastMonth = (iso: string | null) => inMonth(iso, PREV_MONTH_START, MONTH_START);
    const live = (e: Enrollment) => e.status === "In Progress" || e.status === "Active";
    const done = filtered.filter((e) => e.status === "Completed").length;
    const dropped = filtered.filter((e) => e.status === "Dropped").length;
    const overdue = filtered.filter((e) => live(e) && e.dueDate < TODAY_ISO).length;
    const doneP = filtered.filter((e) => e.completedOn && e.completedOn <= YEAR_END).length;
    const dropP = filtered.filter((e) => e.droppedOn && e.droppedOn <= YEAR_END).length;
    const overP = filtered.filter((e) => e.enrolledOn <= YEAR_END && e.dueDate < YEAR_END && !(e.completedOn && e.completedOn <= YEAR_END) && !(e.droppedOn && e.droppedOn <= YEAR_END) && (live(e) || e.status === "Completed" || e.status === "Dropped")).length;
    const rate = done + dropped + overdue ? (done / (done + dropped + overdue)) * 100 : null;
    const prevRate = doneP + dropP + overP ? (doneP / (doneP + dropP + overP)) * 100 : null;
    const learners = new Set(filtered.filter((e) => e.status !== "Dropped").map((e) => e.learnerId)).size;
    const prevLearners = new Set(filtered.filter((e) => e.enrolledOn < MONTH_START && !(e.droppedOn && e.droppedOn <= YEAR_END)).map((e) => e.learnerId)).size;
    const auto = filtered.filter((e) => AUTO_SOURCES.includes(e.source));
    const jan = trend[5].enrolled;
    const dec = trend[4].enrolled;
    return {
      total: filtered.length,
      totalTrend: change(jan, dec),
      learners,
      learnersTrend: change(learners, prevLearners),
      pending: filtered.filter((e) => e.status === "Pending Approval").length,
      pendingTrend: change(filtered.filter((e) => e.requested && thisMonth(e.enrolledOn)).length, filtered.filter((e) => e.requested && lastMonth(e.enrolledOn)).length),
      auto: auto.length,
      autoTrend: change(auto.filter((e) => thisMonth(e.enrolledOn)).length, auto.filter((e) => lastMonth(e.enrolledOn)).length),
      rate: rate === null ? null : Math.round(rate),
      rateTrend: rate !== null && prevRate !== null ? Math.round(rate) - Math.round(prevRate) : 0,
      dropped,
      droppedTrend: change(filtered.filter((e) => thisMonth(e.droppedOn)).length, filtered.filter((e) => lastMonth(e.droppedOn)).length),
      overdue,
    };
  }, [filtered, trend]);

  const distribution = useMemo(() => DIST_ORDER.map((s) => ({ status: s, value: filtered.filter((e) => e.status === s).length, color: STATUS_STYLE[s].color })), [filtered]);
  const pending = useMemo(() => filtered.filter((e) => e.status === "Pending Approval").sort((a, b) => b.enrolledOn.localeCompare(a.enrolledOn) || Number(a.id.split("-")[1] ?? 0) - Number(b.id.split("-")[1] ?? 0)), [filtered]);
  const topCourses = useMemo(() => {
    const m = new Map<string, number>();
    filtered.forEach((e) => m.set(e.course, (m.get(e.course) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [filtered]);
  const pairs = useMemo(() => new Set(filtered.map((e) => `${e.learner}|${e.course}`)), [filtered]);
  const feed = useMemo(() => updates.filter((u) => !hasFilters || pairs.has(`${u.learner}|${u.course}`)).sort((a, b) => b.at - a.at), [updates, pairs, hasFilters]);
  const learnerIndex = useMemo(() => {
    const m = new Map<string, { id: string; department: string }>();
    records.forEach((e) => m.set(e.learner, { id: e.learnerId, department: e.department }));
    return m;
  }, [records]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * perPage, safePage * perPage);

  /* ---------------- mutations ---------------- */

  const log = (learner: string, text: string, detail: string, kind: EnrollmentUpdateKind, department: string, course: string) =>
    setUpdates((list) => [{ id: uid("eu"), learner, text, detail, kind, department, course, at: Math.max(ENROLL_NOW, ...list.map((u) => u.at)) + 60_000 }, ...list]);
  const patch = (ids: string[], fn: (e: Enrollment) => Partial<Enrollment>) => setRecords((list) => list.map((e) => (ids.includes(e.id) ? { ...e, ...fn(e) } : e)));
  const byIds = (ids: string[]) => records.filter((e) => ids.includes(e.id));

  const approve = (ids: string[]) => {
    const targets = byIds(ids).filter((e) => e.status === "Pending Approval");
    if (!targets.length) return setToast("Only pending requests can be approved.");
    patch(targets.map((e) => e.id), () => ({ status: "Active" }));
    targets.forEach((e) => log(e.learner, "enrollment approved", `for ${e.course}`, "approved", e.department, e.course));
    setToast(`${targets.length} enrollment request${targets.length > 1 ? "s" : ""} approved.`);
  };
  const decline = (e: Enrollment) => {
    setRecords((list) => list.filter((x) => x.id !== e.id));
    log(e.learner, "request declined", `for ${e.course}`, "dropped", e.department, e.course);
    setToast(`${e.learner}'s request for ${e.course} declined.`);
  };
  const complete = (ids: string[]) => {
    const targets = byIds(ids).filter((e) => e.status === "In Progress" || e.status === "Active");
    if (!targets.length) return setToast("Only active or in-progress enrollments can be completed.");
    patch(targets.map((e) => e.id), () => ({ status: "Completed", progress: 100, completedOn: TODAY_ISO }));
    targets.forEach((e) => log(e.learner, `completed ${e.course}`, "", "completed", e.department, e.course));
    setToast(`${targets.length} enrollment${targets.length > 1 ? "s" : ""} marked completed.`);
  };
  const withdraw = (ids: string[]) => {
    const targets = byIds(ids).filter((e) => e.status !== "Completed" && e.status !== "Dropped");
    if (!targets.length) return setToast("Completed or dropped enrollments can't be withdrawn.");
    patch(targets.map((e) => e.id), () => ({ status: "Dropped", droppedOn: TODAY_ISO }));
    targets.forEach((e) => log(e.learner, "withdrew from", e.course, "dropped", e.department, e.course));
    setToast(`${targets.length} enrollment${targets.length > 1 ? "s" : ""} withdrawn.`);
  };
  const activate = (e: Enrollment) => {
    patch([e.id], () => ({ status: "Active" }));
    log(e.learner, "moved off the waitlist for", e.course, "enrolled", e.department, e.course);
    setToast(`${e.learner} now has a seat in ${e.course}.`);
  };
  const remind = (ids: string[]) => {
    const targets = byIds(ids).filter((e) => e.status === "In Progress" || e.status === "Active");
    if (!targets.length) return setToast("Reminders go to active or in-progress learners only.");
    log(targets.length === 1 ? targets[0].learner : `${targets.length} learners`, "were reminded about", targets.length === 1 ? targets[0].course : "their courses", "reminder", targets[0].department, targets[0].course);
    setToast(`Reminder sent to ${targets.length} learner${targets.length > 1 ? "s" : ""}.`);
  };
  const exportRows = (rows: Enrollment[], name = "enrollments") => {
    if (!rows.length) return setToast("Nothing to export.");
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const csv = ["Learner,Course,Department,Source,Enrolled,Due,Status,Progress", ...rows.map((e) => [e.learner, e.course, e.department, e.source, e.enrolledOn, e.dueDate, e.status, `${e.progress}%`].map(esc).join(","))].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setToast(`Exported ${fmt(rows.length)} enrollment${rows.length > 1 ? "s" : ""}.`);
  };
  /** creates enrollments, skipping learners already in the course; returns how many were added */
  const enrollMany = (items: { learner: string; department: string; course: string; source: AssignmentSource; dueDate: string }[], kind: EnrollmentUpdateKind) => {
    const taken = new Set(records.filter((e) => e.status !== "Dropped").map((e) => `${e.learner.toLowerCase()}|${e.course}`));
    const fresh: Enrollment[] = [];
    for (const it of items) {
      const key = `${it.learner.toLowerCase()}|${it.course}`;
      if (taken.has(key)) continue;
      taken.add(key);
      const known = learnerIndex.get(it.learner);
      const needsApproval = it.source === "Self Enrollment";
      fresh.push({ id: uid("en"), learner: it.learner, learnerId: known?.id ?? uid("ln"), department: known?.department ?? it.department, course: it.course, source: it.source, enrolledOn: TODAY_ISO, dueDate: it.dueDate, status: needsApproval ? "Pending Approval" : "Active", progress: 0, completedOn: null, droppedOn: null, requested: needsApproval });
    }
    if (fresh.length) {
      setRecords((list) => [...fresh, ...list]);
      if (fresh.length <= 3) fresh.forEach((e) => log(e.learner, e.status === "Pending Approval" ? "requested enrollment" : kind === "assigned" ? `was assigned ${e.course}` : `enrolled in ${e.course}`, e.status === "Pending Approval" ? `for ${e.course}` : "", e.status === "Pending Approval" ? "requested" : kind, e.department, e.course));
      else log(`${fresh.length} learners`, kind === "imported" ? "imported into" : "assigned to", [...new Set(fresh.map((e) => e.course))].join(", "), kind, fresh[0].department, fresh[0].course);
    }
    return fresh.length;
  };

  const shell = (children: ReactNode) => (
    <AppShell screenLabel="Screen 17" sidebarFooter={FOOTER} showHeaderTitle={false} searchPlaceholder="Search for employees, courses, trainers, or anything...">
      {children}
    </AppShell>
  );

  if (status !== "ready") return shell(<PlatformDataState status={status} onRetry={() => { void r1(); void r2(); void r3(); }} />);

  const selectedIds = [...selected].filter((id) => records.some((e) => e.id === id));
  const viewing = modal?.kind === "view" ? records.find((e) => e.id === modal.id) : undefined;
  const chartRows = trendRange === "Last 3 Months" ? trend.slice(-3) : trend;
  const totalDist = distribution.reduce((s, d) => s + d.value, 0);

  return shell(
    <>
      <QuoteHero
        breadcrumb="Organization Admin / HR-L&D — Screen 17"
        title="Enrollments & Assignments"
        description="Manage enrollment requests, assignments, approvals, and learning participation across the organization."
        stats={[
          { icon: <Building2 className="h-4 w-4" />, label: "Acme Corp" },
          { icon: <Users className="h-4 w-4" />, label: "860 employees", href: "/employees" },
          { icon: <LayoutGrid className="h-4 w-4" />, label: "12 departments", href: "/departments" },
          { icon: <Target className="h-4 w-4" />, label: "Learning for a stronger tomorrow." },
        ]}
        tagline={"Learning\nPeople Forward"}
        backdrop="alpine"
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi icon={<Users className="h-6 w-6 fill-[#1d4ed8] text-[#1d4ed8]" />} tone="bg-[#e9f1ff]" label="Total Enrollments" value={fmt(kpi.total)} trend={kpi.totalTrend} onClick={() => document.getElementById("enrollment-directory")?.scrollIntoView({ behavior: "smooth", block: "start" })} title="New enrollments this month vs last month" />
        <Kpi icon={<UserCheck className="h-6 w-6 fill-[#1d4ed8] text-[#1d4ed8]" />} tone="bg-[#e9f1ff]" label="Active Learners" value={fmt(kpi.learners)} trend={kpi.learnersTrend} onClick={() => setStatusFilter("In Progress")} title="Distinct employees and contractors with an enrollment that isn't dropped" />
        <Kpi icon={<Clock className="h-6 w-6 fill-[#ef4444] text-white" strokeWidth={2.2} />} tone="bg-[#fff1f1]" label="Pending Approvals" value={fmt(kpi.pending)} trend={kpi.pendingTrend} badUp onClick={() => setModal({ kind: "approve" })} title="Requests waiting for approval; trend compares requests received" />
        <Kpi icon={<Send className="h-6 w-6 fill-[#1d4ed8] text-[#1d4ed8]" strokeWidth={1.6} />} tone="bg-[#e9f1ff]" label="Auto-Assignments" value={fmt(kpi.auto)} trend={kpi.autoTrend} onClick={() => setSource("Learning Plan")} title="Assigned by learning plans or compliance rules" />
        <Kpi icon={<Target className="h-6 w-6 text-[#16a34a]" strokeWidth={2.6} />} tone="bg-[#e2f6ee]" label="Completion Rate" value={kpi.rate === null ? "—" : `${kpi.rate}%`} trend={kpi.rateTrend} onClick={() => setModal({ kind: "report" })} title={`Completed ÷ (completed + dropped + ${kpi.overdue} overdue)`} />
        <Kpi icon={<XCircle className="h-7 w-7 fill-[#ef4444] text-white" />} tone="bg-[#fff1f1]" label="Withdrawn / Dropped" value={fmt(kpi.dropped)} trend={kpi.droppedTrend} badUp onClick={() => setStatusFilter("Dropped")} title="Trend compares withdrawals this month vs last month" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_370px]">
        {/* DIRECTORY */}
        <section id="enrollment-directory" className="min-w-0 scroll-mt-20 rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <div className="flex flex-col gap-3 p-4 pb-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-[17px] font-bold text-[#0f2a6b]">Enrollment Directory</h2>
                <p className="text-[12px] text-[#3b5998]">View and manage all course enrollments, assignments, and learner progress.</p>
              </div>
              <button type="button" onClick={() => setModal({ kind: "enroll" })} className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#1a5cff] px-4 text-[12.5px] font-medium text-white shadow-sm hover:bg-[#1450e6]"><Plus className="h-[18px] w-[18px]" strokeWidth={2.4} />Enroll Learner</button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[170px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a5cff]" strokeWidth={2.4} />
                <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, course, or department..." className="h-9 w-full rounded-lg border border-slate-200 bg-[#f8fbff] pl-9 pr-3 text-[12.5px] placeholder:text-slate-500 focus:border-[#1a5cff] focus:outline-none" />
              </div>
              <Select value={dept} onChange={setDept} options={[ALL_DEPTS, ...ENROLL_DEPARTMENTS]} label="Department" className="w-[140px]" />
              <Select value={statusFilter} onChange={setStatusFilter} options={[ALL_STATUSES, ...ENROLLMENT_STATUSES]} label="Status" className="w-[130px]" />
              <Select value={source} onChange={setSource} options={[ALL_SOURCES, ...ASSIGNMENT_SOURCES]} label="Assignment source" className="w-[170px]" />
              {hasFilters && <button type="button" onClick={resetFilters} className="h-9 rounded-lg bg-[#eef4ff] px-3 text-[12.5px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Reset</button>}
            </div>
            {selectedIds.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 rounded-lg bg-[#f5f8ff] px-3 py-2 text-[12px]">
                <span className="font-semibold text-[#0f1b3d]">{selectedIds.length} selected</span>
                <Small onClick={() => approve(selectedIds)} icon={<CheckCircle2 className="h-3.5 w-3.5" />}>Approve</Small>
                <Small onClick={() => remind(selectedIds)} icon={<Send className="h-3.5 w-3.5" />}>Remind</Small>
                <Small onClick={() => complete(selectedIds)} icon={<ListChecks className="h-3.5 w-3.5" />}>Mark completed</Small>
                <Small onClick={() => withdraw(selectedIds)} icon={<UserMinus className="h-3.5 w-3.5" />}>Withdraw</Small>
                <Small onClick={() => exportRows(byIds(selectedIds), "selected-enrollments")} icon={<Download className="h-3.5 w-3.5" />}>Export</Small>
                <button type="button" onClick={() => setSelected(new Set())} className="ml-auto text-slate-500 hover:text-slate-700">Clear</button>
              </div>
            )}
          </div>

          <div className="mx-4 overflow-x-auto rounded-lg border border-[#e3eaf5]">
            <table className="w-full min-w-[760px] text-[11px]">
              <thead>
                <tr className="whitespace-nowrap bg-[#eef4ff] text-left text-[11px] font-semibold text-[#0f2a6b]">
                  <th className="w-7 py-2.5 pl-3">
                    <input type="checkbox" aria-label="Select page" className="h-3.5 w-3.5 accent-[#1a5cff]" checked={pageRows.length > 0 && pageRows.every((e) => selected.has(e.id))}
                      onChange={() => { const all = pageRows.every((e) => selected.has(e.id)); setSelected((prev) => { const n = new Set(prev); pageRows.forEach((e) => (all ? n.delete(e.id) : n.add(e.id))); return n; }); }} />
                  </th>
                  <th className="px-2 py-2.5">Learner Name</th>
                  <th className="px-1 py-2.5">Course / Program</th>
                  <th className="px-1 py-2.5">Department</th>
                  <th className="px-1 py-2.5">Assignment Source</th>
                  <th className="px-1 py-2.5">Enrollment Date</th>
                  <th className="px-1 py-2.5">Progress</th>
                  <th className="px-1 py-2.5">Status</th>
                  <th className="px-1 py-2.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8eef7] text-[#1e3a6e]">
                {pageRows.map((e) => (
                  <tr key={e.id} className={cn("hover:bg-[#f8fbff]", selected.has(e.id) && "bg-[#f5f8ff]")}>
                    <td className="py-2 pl-3"><input type="checkbox" aria-label={`Select ${e.learner}`} className="h-3.5 w-3.5 accent-[#1a5cff]" checked={selected.has(e.id)} onChange={() => setSelected((prev) => { const n = new Set(prev); if (n.has(e.id)) n.delete(e.id); else n.add(e.id); return n; })} /></td>
                    <td className="px-2 py-2"><button type="button" onClick={() => setModal({ kind: "view", id: e.id })} className="flex items-center gap-2 whitespace-nowrap text-left hover:text-[#1a5cff]"><PersonAvatar name={e.learner} url={PEOPLE_PHOTOS[e.learner]} size={24} />{e.learner}</button></td>
                    <td className="px-1 py-2 leading-snug">{e.course}</td>
                    <td className="px-1 py-2 leading-snug"><button type="button" onClick={() => setDept(e.department)} className="text-left hover:text-[#1a5cff]">{e.department}</button></td>
                    <td className="px-1 py-2 leading-snug"><button type="button" onClick={() => setSource(e.source)} className="text-left hover:text-[#1a5cff]">{e.source}</button></td>
                    <td className="whitespace-nowrap px-1 py-2">{fmtDate(e.enrolledOn)}</td>
                    <td className="px-1 py-2"><span className="flex items-center gap-1"><span className="h-[8px] w-[44px] overflow-hidden rounded-full bg-[#e6edf9]"><span className={cn("block h-full rounded-full", e.progress >= 100 ? "bg-[#22b573]" : "bg-[#2f6bf0]")} style={{ width: `${e.progress}%` }} /></span><span className="w-7 text-right">{e.progress}%</span></span></td>
                    <td className="px-1 py-2"><button type="button" onClick={() => setStatusFilter((s) => (s === e.status ? ALL_STATUSES : e.status))} className={cn("inline-flex min-w-[70px] justify-center whitespace-nowrap rounded-md border px-1 py-0.5 text-[10px] font-medium", STATUS_STYLE[e.status].pill)}>{e.status}</button></td>
                    <td className="px-1 py-2 text-center">
                      <div className="relative inline-block" data-menu={e.id}>
                        <button type="button" aria-label={`Actions for ${e.learner}`} onClick={() => setMenu((m) => (m === e.id ? null : e.id))} className="rounded-md p-1 text-[#1a5cff] hover:bg-[#eef4ff]"><MoreHorizontal className="h-5 w-5" strokeWidth={2.6} /></button>
                        {menu === e.id && (
                          <div role="menu" className="absolute right-0 top-7 z-30 w-48 overflow-hidden rounded-xl border border-slate-100 bg-white py-1 text-left shadow-lg">
                            <MenuItem icon={<Eye className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "view", id: e.id }); }}>View details</MenuItem>
                            {e.status === "Pending Approval" && <MenuItem icon={<CheckCircle2 className="h-4 w-4" />} onClick={() => { setMenu(null); approve([e.id]); }}>Approve</MenuItem>}
                            {e.status === "Pending Approval" && <MenuItem icon={<XCircle className="h-4 w-4" />} onClick={() => { setMenu(null); decline(e); }}>Decline request</MenuItem>}
                            {e.status === "Waitlisted" && <MenuItem icon={<UserCheck className="h-4 w-4" />} onClick={() => { setMenu(null); activate(e); }}>Give a seat</MenuItem>}
                            {(e.status === "In Progress" || e.status === "Active") && <MenuItem icon={<Send className="h-4 w-4" />} onClick={() => { setMenu(null); remind([e.id]); }}>Send reminder</MenuItem>}
                            {(e.status === "In Progress" || e.status === "Active") && <MenuItem icon={<ListChecks className="h-4 w-4" />} onClick={() => { setMenu(null); complete([e.id]); }}>Mark completed</MenuItem>}
                            {e.status !== "Completed" && e.status !== "Dropped" && <MenuItem icon={<UserMinus className="h-4 w-4" />} onClick={() => { setMenu(null); withdraw([e.id]); }}>Withdraw</MenuItem>}
                            <div className="my-1 border-t border-slate-100" />
                            <MenuItem danger icon={<Trash2 className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "remove", ids: [e.id] }); }}>Remove</MenuItem>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {!pageRows.length && <tr><td colSpan={9} className="px-4 py-10 text-center text-[12.5px] text-slate-500">No enrollments match these filters. <button type="button" onClick={resetFilters} className="font-semibold text-[#1a5cff] hover:underline">Reset filters</button></td></tr>}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[11.5px] text-[#3b5998]">
            <span>Showing {filtered.length ? (safePage - 1) * perPage + 1 : 0}–{Math.min(safePage * perPage, filtered.length)} of {fmt(filtered.length)} enrollment{filtered.length === 1 ? "" : "s"}</span>
            <Pages page={safePage} total={totalPages} onChange={setPage} edges />
            <label className="flex items-center gap-1.5">Show<Select value={String(perPage)} onChange={(v) => setPerPage(Number(v))} options={["10", "25", "50"]} label="Rows per page" className="w-[62px]" />per page</label>
          </div>
        </section>

        {/* RIGHT COLUMN */}
        <div className="flex min-w-0 flex-col gap-4">
          <Card title="Enrollment Status Distribution" action="View Details" onAction={() => setModal({ kind: "distribution" })}>
            <div className="flex items-center gap-3 py-1">
              <StatusDonut rows={distribution} total={totalDist} onSelect={(s) => setStatusFilter((x) => (x === s ? ALL_STATUSES : s))} />
              <ul className="min-w-0 flex-1 space-y-1.5">
                {distribution.map((r) => (
                  <li key={r.status}>
                    <button type="button" onClick={() => setStatusFilter((x) => (x === r.status ? ALL_STATUSES : r.status))} className={cn("flex w-full items-start gap-2 rounded-md px-1 py-0.5 text-left hover:bg-slate-50", statusFilter === r.status && "bg-[#eef4ff]")}>
                      <span className="mt-0.5 h-3 w-3 flex-none rounded-full" style={{ background: r.color }} />
                      <span className="leading-tight"><span className="block text-[11px] text-[#3b5998]">{STATUS_STYLE[r.status].label}</span><span className="block text-[11.5px] font-bold text-[#0f2a6b]">{pct(r.value, totalDist)}% ({fmt(r.value)})</span></span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </Card>
          <Card title="Recent Enrollment Updates" action="View All" onAction={() => setModal({ kind: "updates" })}>
            {feed.length ? <ul className="divide-y divide-slate-100">{feed.slice(0, 5).map((u) => <UpdateRow key={u.id} u={u} />)}</ul> : <Empty>No updates for these enrollments.</Empty>}
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-[1.7fr_1fr_0.95fr_0.95fr]">
        <Card title="Pending Enrollment Requests" action="View All" onAction={() => setModal({ kind: "approve" })}>
          <PendingTable rows={pending.slice(0, 5)} onApprove={(e) => approve([e.id])} onDecline={decline} onView={(e) => setModal({ kind: "view", id: e.id })} menu={menu} setMenu={setMenu} />
        </Card>
        <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="whitespace-nowrap text-[14px] font-bold text-[#0f2a6b]">Enrollment Trend</h2>
            <Select value={trendRange} onChange={setTrendRange} options={["Last 3 Months", "Last 6 Months"]} label="Trend range" className="w-[104px] flex-none [&_select]:pl-2 [&_select]:pr-6 [&_select]:text-[10.5px]" />
          </div>
          <TrendChart rows={chartRows} />
        </section>
        <Card title="Top Assigned Courses" action="View All" onAction={() => setModal({ kind: "courses" })}>
          <table className="w-full text-[11px]">
            <thead><tr className="bg-[#eef4ff] text-left text-[10.5px] font-semibold text-[#0f2a6b]"><th className="rounded-l-md px-2 py-2">#</th><th className="px-1 py-2">Course / Program</th><th className="rounded-r-md px-2 py-2 text-right">Enrollments</th></tr></thead>
            <tbody className="divide-y divide-slate-100 text-[#1e3a6e]">
              {topCourses.slice(0, 5).map(([c, n], i) => (
                <tr key={c} className="cursor-pointer hover:bg-slate-50" onClick={() => setSearch(c)} title={`Show ${c} enrollments`}>
                  <td className="px-2 py-2">{i + 1}</td>
                  <td className="px-1 py-2 leading-snug">{c}</td>
                  <td className="px-2 py-2 text-right">{fmt(n)}</td>
                </tr>
              ))}
              {!topCourses.length && <tr><td colSpan={3} className="px-2 py-6 text-center text-slate-500">No enrollments in this view.</td></tr>}
            </tbody>
          </table>
        </Card>
        <Card title="Quick Actions">
          <div className="flex flex-col gap-2">
            <QuickRow icon={<UserPlus className="h-6 w-6 text-[#1d4ed8]" strokeWidth={2.4} />} title="Assign Course" sub="Assign to individuals or groups" onClick={() => setModal({ kind: "assign" })} />
            <QuickRow icon={<ShieldCheck className="h-6 w-6 fill-[#1d4ed8] text-white" strokeWidth={1.8} />} title="Approve Requests" sub="Review and approve pending enrollments" onClick={() => setModal({ kind: "approve" })} badge={kpi.pending} />
            <QuickRow icon={<FileUp className="h-6 w-6 text-[#1d4ed8]" strokeWidth={2.4} />} title="Bulk Import" sub="Import enrollments via CSV file" onClick={() => setModal({ kind: "import" })} />
            <QuickRow icon={<BarChart3 className="h-6 w-6 text-[#1d4ed8]" strokeWidth={3} />} title="View Enrollment Report" sub="Detailed analytics and insights" onClick={() => setModal({ kind: "report" })} />
          </div>
        </Card>
      </div>

      {/* ---------------- modals ---------------- */}

      {viewing && (
        <ModalShell title={`${viewing.learner} · ${viewing.course}`} subtitle={`${viewing.department} · ${viewing.source}`} onClose={() => setModal(null)}>
          <div className="mb-4 flex items-center gap-3"><PersonAvatar name={viewing.learner} url={PEOPLE_PHOTOS[viewing.learner]} size={44} /><span className={cn("rounded-md border px-2 py-0.5 text-[11px] font-medium", STATUS_STYLE[viewing.status].pill)}>{viewing.status}</span></div>
          <dl className="grid grid-cols-3 gap-3 text-xs">
            <Detail label="Enrolled" value={fmtDate(viewing.enrolledOn)} />
            <Detail label="Due" value={`${fmtDate(viewing.dueDate)}${(viewing.status === "In Progress" || viewing.status === "Active") && viewing.dueDate < TODAY_ISO ? " (overdue)" : ""}`} />
            <Detail label="Progress" value={`${viewing.progress}%`} />
            {viewing.completedOn && <Detail label="Completed" value={fmtDate(viewing.completedOn)} />}
            {viewing.droppedOn && <Detail label="Withdrawn" value={fmtDate(viewing.droppedOn)} />}
            <Detail label="Other courses" value={String(records.filter((e) => e.learnerId === viewing.learnerId && e.id !== viewing.id).length)} />
          </dl>
          <Footer>
            {viewing.status === "Pending Approval" && <PrimaryButton onClick={() => { approve([viewing.id]); setModal(null); }}><CheckCircle2 className="h-3.5 w-3.5" />Approve</PrimaryButton>}
            {viewing.status === "Waitlisted" && <PrimaryButton onClick={() => { activate(viewing); setModal(null); }}><UserCheck className="h-3.5 w-3.5" />Give a seat</PrimaryButton>}
            {(viewing.status === "In Progress" || viewing.status === "Active") && <PrimaryButton onClick={() => remind([viewing.id])}><Send className="h-3.5 w-3.5" />Send reminder</PrimaryButton>}
            {(viewing.status === "Completed" || viewing.status === "Dropped") && <PrimaryButton onClick={() => setModal(null)}>Done</PrimaryButton>}
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "enroll" && (
        <EnrollForm learners={learnerIndex} onClose={() => setModal(null)} onSave={(item) => {
          const n = enrollMany([item], "enrolled");
          if (!n) return `${item.learner} is already enrolled in ${item.course}.`;
          setToast(item.source === "Self Enrollment" ? `${item.learner}'s request for ${item.course} is waiting for approval.` : `${item.learner} enrolled in ${item.course}.`);
          setModal(null);
          return null;
        }} />
      )}

      {modal?.kind === "assign" && (
        <AssignForm records={records} learners={learnerIndex} onClose={() => setModal(null)} onAssign={(items) => {
          const n = enrollMany(items, "assigned");
          setToast(n ? `${items[0].course} assigned to ${n} learner${n > 1 ? "s" : ""}${items.length > n ? ` (${items.length - n} already enrolled)` : ""}.` : "Everyone selected is already enrolled in that course.");
          if (n) setModal(null);
        }} />
      )}

      {modal?.kind === "approve" && (
        <ModalShell title="Pending enrollment requests" subtitle={`${pending.length} waiting${hasFilters ? " in this view" : ""}`} onClose={() => setModal(null)}>
          <ul className="max-h-[55vh] divide-y divide-slate-100 overflow-y-auto">
            {pending.map((e) => (
              <li key={e.id} className="flex items-center gap-3 py-2">
                <PersonAvatar name={e.learner} url={PEOPLE_PHOTOS[e.learner]} size={30} />
                <span className="min-w-0 flex-1 leading-snug"><span className="block text-[12.5px] font-semibold text-[#0f2a6b]">{e.learner}</span><span className="block truncate text-[11px] text-slate-500">{e.course} · {e.department} · {fmtDate(e.enrolledOn)}</span></span>
                <button type="button" onClick={() => decline(e)} className="rounded-md border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:border-rose-200 hover:text-rose-600">Decline</button>
                <button type="button" onClick={() => approve([e.id])} className="rounded-md bg-[#22b573] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#1a9d62]">Approve</button>
              </li>
            ))}
            {!pending.length && <Empty>No pending requests.</Empty>}
          </ul>
          {pending.length > 1 && <Footer><PrimaryButton onClick={() => approve(pending.map((e) => e.id))}><CheckCircle2 className="h-3.5 w-3.5" />Approve all {pending.length}</PrimaryButton></Footer>}
        </ModalShell>
      )}

      {modal?.kind === "import" && <ImportModal onClose={() => setModal(null)} onImport={(items) => { const n = enrollMany(items, "imported"); setToast(`${n} enrollment${n === 1 ? "" : "s"} imported${items.length > n ? `, ${items.length - n} skipped as duplicates` : ""}.`); setModal(null); }} />}

      {modal?.kind === "report" && (
        <ModalShell title="Enrollment report" subtitle={`${fmt(kpi.total)} enrollments · ${kpi.rate ?? "—"}% completion · ${kpi.overdue} overdue${hasFilters ? " · filtered" : ""}`} onClose={() => setModal(null)}>
          <ReportTable title="By department" rows={ENROLL_DEPARTMENTS.map((d) => [d, filtered.filter((e) => e.department === d)] as const)} onPick={(d) => { setDept(d); setModal(null); }} />
          <ReportTable title="By assignment source" rows={ASSIGNMENT_SOURCES.map((s) => [s, filtered.filter((e) => e.source === s)] as const)} onPick={(s) => { setSource(s); setModal(null); }} />
          <Footer><PrimaryButton onClick={() => exportRows(filtered, "enrollment-report")}><Download className="h-3.5 w-3.5" />Export {fmt(filtered.length)} rows</PrimaryButton></Footer>
        </ModalShell>
      )}

      {modal?.kind === "remove" && (
        <ModalShell title="Remove enrollment?" onClose={() => setModal(null)}>
          <p className="text-sm text-slate-600">{byIds(modal.ids).map((e) => `${e.learner} — ${e.course}`).join(", ")} will be deleted with its progress. Withdraw instead to keep the record.</p>
          <Footer>
            <button type="button" onClick={() => setModal(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
            <button type="button" onClick={() => { setRecords((list) => list.filter((e) => !modal.ids.includes(e.id))); setToast("Enrollment removed."); setModal(null); }} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"><Trash2 className="h-3.5 w-3.5" />Remove</button>
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "distribution" && (
        <ModalShell title="Enrollment status" subtitle={`${fmt(totalDist)} enrollments`} onClose={() => setModal(null)}>
          <ul className="space-y-3">
            {distribution.map((r) => (
              <li key={r.status}>
                <button type="button" onClick={() => { setStatusFilter(r.status); setModal(null); }} className="w-full text-left">
                  <div className="mb-1 flex justify-between text-[12.5px]"><span className="font-medium text-[#0f1b3d]">{STATUS_STYLE[r.status].label}</span><span className="text-slate-500">{fmt(r.value)} · {pct(r.value, totalDist)}%</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${pct(r.value, totalDist)}%`, background: r.color }} /></div>
                </button>
              </li>
            ))}
          </ul>
        </ModalShell>
      )}

      {modal?.kind === "updates" && (
        <ModalShell title="Recent enrollment updates" subtitle={`${feed.length} updates`} onClose={() => setModal(null)}>
          <ul className="max-h-[58vh] divide-y divide-slate-100 overflow-y-auto">{feed.map((u) => <UpdateRow key={u.id} u={u} />)}</ul>
        </ModalShell>
      )}

      {modal?.kind === "courses" && (
        <ModalShell title="Courses by enrollment" subtitle={`${topCourses.length} courses`} onClose={() => setModal(null)}>
          <ul className="max-h-[58vh] divide-y divide-slate-100 overflow-y-auto">
            {topCourses.map(([c, n]) => (
              <li key={c}>
                <button type="button" onClick={() => { setSearch(c); setModal(null); }} className="flex w-full items-center justify-between py-2 text-left text-[12.5px] hover:bg-slate-50">
                  <span className="text-[#0f2a6b]">{c}</span>
                  <span className="text-slate-500">{fmt(n)} · {pct(filtered.filter((e) => e.course === c && e.status === "Completed").length, n)}% completed</span>
                </button>
              </li>
            ))}
          </ul>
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

function Kpi({ icon, tone, label, value, trend, badUp, onClick, title }: { icon: ReactNode; tone: string; label: string; value: string; trend: number; badUp?: boolean; onClick: () => void; title?: string }) {
  const good = badUp ? trend <= 0 : trend >= 0;
  return (
    <button type="button" onClick={onClick} title={title} className="flex items-center gap-2.5 rounded-2xl border border-[#e3ebf8] bg-white px-3 py-3 text-left shadow-[0_2px_8px_rgba(26,92,255,0.05)] transition-all hover:border-[#bfd6fd] hover:shadow-md">
      <span className={cn("flex h-10 w-10 flex-none items-center justify-center rounded-xl", tone)}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[10.5px] font-medium leading-tight text-[#1d3a8a]">{label}</span>
        <span className="mt-1 block whitespace-nowrap text-[24px] font-extrabold leading-none tracking-tight text-[#1d40d8]">{value}</span>
        <span className={cn("mt-1.5 flex items-center gap-1 whitespace-nowrap text-[10px] leading-tight", good ? "text-[#16a34a]" : "text-[#e11d48]")}>
          <svg viewBox="0 0 12 12" className={cn("h-3 w-3", trend < 0 && "rotate-180")} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 10.5V1.8M2.5 5.2 6 1.6l3.5 3.6" /></svg>
          <span>{Math.abs(trend)}%<span className="text-[#3b5998]"> vs. last month</span></span>
        </span>
      </span>
    </button>
  );
}

function Card({ title, action, onAction, children }: { title: string; action?: string; onAction?: () => void; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="whitespace-nowrap text-[14.5px] font-bold text-[#0f2a6b]">{title}</h2>
        {action && <button type="button" onClick={onAction} className="flex-none text-[12px] font-medium text-[#1a5cff] hover:underline">{action}</button>}
      </div>
      {children}
    </section>
  );
}

/** the ring always renders; an empty view shows the bare track */
function StatusDonut({ rows, total, onSelect }: { rows: { status: EnrollmentStatus; value: number; color: string }[]; total: number; onSelect: (s: EnrollmentStatus) => void }) {
  const r = 53;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="relative h-[146px] w-[146px] flex-none">
      <svg viewBox="0 0 130 130" className="h-full w-full -rotate-90">
        <circle cx="65" cy="65" r={r} fill="none" stroke="#eef2f8" strokeWidth="20" />
        {rows.map((x) => {
          if (!x.value || !total) return null;
          const len = (x.value / total) * c;
          const el = <circle key={x.status} cx="65" cy="65" r={r} fill="none" stroke={x.color} strokeWidth="20" strokeDasharray={`${Math.max(len - 1.2, 0.5)} ${c}`} strokeDashoffset={-offset} className="cursor-pointer" onClick={() => onSelect(x.status)}><title>{`${x.status}: ${x.value}`}</title></circle>;
          offset += len;
          return el;
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className={cn("font-extrabold leading-none text-[#1d3a8a]", total >= 1000 ? "text-[24px]" : "text-[27px]")}>{total.toLocaleString("en-US")}</span>
        <span className="mt-1 text-[12px] font-semibold text-[#1d3a8a]">Enrollments</span>
      </div>
    </div>
  );
}

function UpdateRow({ u }: { u: EnrollmentUpdate }) {
  return (
    <li className="flex items-center gap-2.5 py-2">
      {/^\d/.test(u.learner) ? <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-[#eef4ff] text-[#1a5cff] ring-1 ring-slate-200"><Users className="h-4 w-4" /></span> : <PersonAvatar name={u.learner} url={PEOPLE_PHOTOS[u.learner]} size={32} />}
      <span className="min-w-0 flex-1 text-[11.5px] leading-snug text-[#1e3a6e]">
        <b className="font-semibold text-[#0f2a6b]">{u.learner}</b> {u.text}
        {u.detail && <span className="block text-[11px] text-[#3b5998]">{u.detail}</span>}
      </span>
      <span className="flex-none whitespace-nowrap text-[10.5px] text-[#3b5998]">{fmtWhen(u.at)}</span>
    </li>
  );
}

function PendingTable({ rows, onApprove, onDecline, onView, menu, setMenu }: { rows: Enrollment[]; onApprove: (e: Enrollment) => void; onDecline: (e: Enrollment) => void; onView: (e: Enrollment) => void; menu: string | null; setMenu: (f: (m: string | null) => string | null) => void }) {
  return (
    <table className="w-full text-[10.5px]">
      <thead><tr className="bg-[#eef4ff] text-left text-[10.5px] font-semibold text-[#0f2a6b]"><th className="rounded-l-md px-1.5 py-2">Learner Name</th><th className="px-1 py-2">Course / Program</th><th className="px-1 py-2">Department</th><th className="px-1 py-2">Requested On</th><th className="rounded-r-md px-1 py-2 text-center">Actions</th></tr></thead>
      <tbody className="divide-y divide-slate-100 text-[#1e3a6e]">
        {rows.map((e) => (
          <tr key={e.id}>
            <td className="whitespace-nowrap px-1.5 py-1.5 text-[#0f2a6b]">{e.learner}</td>
            <td className="px-1 py-1.5 leading-snug">{e.course}</td>
            <td className="px-1 py-1.5 leading-snug">{e.department}</td>
            <td className="whitespace-nowrap px-1 py-1.5">{fmtDate(e.enrolledOn)}</td>
            <td className="px-1 py-1.5">
              <span className="flex items-center justify-center gap-1">
                <button type="button" onClick={() => onApprove(e)} className="rounded bg-[#22b573] px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-[#1a9d62]">Approve</button>
                <span className="relative inline-block" data-menu={`p-${e.id}`}>
                  <button type="button" aria-label={`More for ${e.learner}`} onClick={() => setMenu((m) => (m === `p-${e.id}` ? null : `p-${e.id}`))} className="rounded p-0.5 text-[#1a5cff] hover:bg-[#eef4ff]"><MoreHorizontal className="h-4 w-4" strokeWidth={2.6} /></button>
                  {menu === `p-${e.id}` && (
                    <div role="menu" className="absolute right-0 top-6 z-30 w-36 overflow-hidden rounded-xl border border-slate-100 bg-white py-1 text-left shadow-lg">
                      <MenuItem icon={<Eye className="h-4 w-4" />} onClick={() => { setMenu(() => null); onView(e); }}>View</MenuItem>
                      <MenuItem danger icon={<XCircle className="h-4 w-4" />} onClick={() => { setMenu(() => null); onDecline(e); }}>Decline</MenuItem>
                    </div>
                  )}
                </span>
              </span>
            </td>
          </tr>
        ))}
        {!rows.length && <tr><td colSpan={5} className="px-2 py-6 text-center text-slate-500">No pending requests in this view.</td></tr>}
      </tbody>
    </table>
  );
}

/** new enrollments vs completions per month; the latest values sit in badges */
function TrendChart({ rows }: { rows: { label: string; enrolled: number; completed: number }[] }) {
  const W = 300;
  const H = 196;
  const L = 28;
  const R = 34;
  const T = 12;
  const B = 24;
  const plotH = H - T - B;
  const max = Math.max(50, Math.ceil(Math.max(...rows.flatMap((r) => [r.enrolled, r.completed])) / 50) * 50);
  const x = (i: number) => L + 8 + (rows.length > 1 ? (i * (W - L - R - 16)) / (rows.length - 1) : 0);
  const y = (v: number) => T + plotH - (v / max) * plotH;
  const ticks = Array.from({ length: max / 50 + 1 }, (_, i) => i * 50).filter((_, i, a) => a.length <= 7 || i % 2 === 0);
  const series = [
    { key: "enrolled" as const, color: "#2563eb" },
    { key: "completed" as const, color: "#16a37a" },
  ];
  const empty = rows.every((r) => !r.enrolled && !r.completed);
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Enrollment trend">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R + 4} y1={y(t)} y2={y(t)} stroke="#edf2fa" />
            <text x={L - 6} y={y(t) + 3.5} textAnchor="end" fontSize="9.5" fill="#2f4fa8">{t}</text>
          </g>
        ))}
        {rows.map((r, i) => <text key={r.label} x={x(i)} y={H - 7} textAnchor="middle" fontSize="10" fill="#2f4fa8">{r.label}</text>)}
        {!empty && series.map(({ key, color }) => {
          const pts = rows.map((r, i) => ({ x: x(i), y: y(r[key]), v: r[key] }));
          const last = pts[pts.length - 1];
          return (
            <g key={key}>
              <path d={pts.map((p, k) => `${k ? "L" : "M"}${p.x},${p.y}`).join(" ")} fill="none" stroke={color} strokeWidth="2.2" strokeLinejoin="round" />
              {pts.map((p) => <circle key={p.x} cx={p.x} cy={p.y} r="3.4" fill="#fff" stroke={color} strokeWidth="2"><title>{`${p.v}`}</title></circle>)}
              <rect x={last.x + 6} y={last.y - 8} width={String(last.v).length * 6.2 + 8} height="15" rx="3" fill={color} />
              <text x={last.x + 10} y={last.y + 3} fontSize="9.5" fontWeight="700" fill="#fff">{last.v}</text>
            </g>
          );
        })}
        {empty && <text x={(L + W - R) / 2} y={T + plotH / 2} textAnchor="middle" fontSize="11" fill="#94a3b8">No enrollments in this view</text>}
      </svg>
      <div className="mt-1 flex items-center justify-center gap-3 whitespace-nowrap text-[10px] text-[#2f4fa8]">
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-[#2563eb]" />New Enrollments</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-[#16a37a]" />Completions</span>
      </div>
    </div>
  );
}

function QuickRow({ icon, title, sub, onClick, badge }: { icon: ReactNode; title: string; sub: string; onClick: () => void; badge?: number }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-2.5 rounded-xl border border-[#dbe6fb] bg-white px-2.5 py-2.5 text-left transition hover:border-[#bfd6fd] hover:bg-[#f5f8ff]">
      <span className="flex w-7 flex-none justify-center">{icon}</span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block text-[12px] font-semibold text-[#0f2a6b]">{title}</span>
        <span className="mt-0.5 block text-[10px] text-[#3b5998]">{sub}</span>
      </span>
      {!!badge && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">{badge}</span>}
      <ChevronRight className="h-4 w-4 flex-none text-[#1d4ed8]" />
    </button>
  );
}

function ReportTable({ title, rows, onPick }: { title: string; rows: (readonly [string, Enrollment[]])[]; onPick: (k: string) => void }) {
  return (
    <div className="mb-4">
      <p className="mb-1 text-xs font-semibold text-[#0f2a6b]">{title}</p>
      <table className="w-full text-[12px]">
        <thead><tr className="text-left text-slate-500"><th className="py-1">{title.replace("By ", "").replace(/^./, (c) => c.toUpperCase())}</th><th className="py-1 text-right">Enrollments</th><th className="py-1 text-right">Completed</th><th className="py-1 text-right">Dropped</th></tr></thead>
        <tbody className="divide-y divide-slate-100">
          {rows.filter(([, l]) => l.length).map(([k, l]) => (
            <tr key={k} onClick={() => onPick(k)} className="cursor-pointer hover:bg-slate-50">
              <td className="py-1.5 font-medium text-[#0f1b3d]">{k}</td>
              <td className="py-1.5 text-right">{l.length}</td>
              <td className="py-1.5 text-right">{l.filter((e) => e.status === "Completed").length}</td>
              <td className="py-1.5 text-right">{l.filter((e) => e.status === "Dropped").length}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const inputCls = "h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none";
function SelectField({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: readonly string[] }) {
  return <span className="relative block"><select value={value} onChange={(e) => onChange(e.target.value)} className={inputCls}>{options.map((o) => <option key={o}>{o}</option>)}</select><ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" /></span>;
}

function EnrollForm({ learners, onClose, onSave }: { learners: Map<string, { id: string; department: string }>; onClose: () => void; onSave: (item: { learner: string; department: string; course: string; source: AssignmentSource; dueDate: string }) => string | null }) {
  const [learner, setLearner] = useState("");
  const [department, setDepartment] = useState(ENROLL_DEPARTMENTS[0]);
  const [course, setCourse] = useState(ENROLL_COURSES[0]);
  const [source, setSource] = useState<AssignmentSource>("Manager Assignment");
  const [due, setDue] = useState(addDays(TODAY_ISO, 45));
  const [error, setError] = useState<string | null>(null);
  const known = learners.get(learner.trim());
  const names = useMemo(() => [...learners.keys()].sort(), [learners]);
  return (
    <ModalShell title="Enroll learner" subtitle="Self enrollments wait for approval; every other source starts right away" onClose={onClose}>
      <form onSubmit={(e) => {
        e.preventDefault();
        const n = learner.trim();
        if (n.length < 3) return setError("Enter the learner's full name.");
        if (due <= TODAY_ISO) return setError("The due date must be after today.");
        setError(onSave({ learner: n, department: known?.department ?? department, course, source, dueDate: due }));
      }} className="grid grid-cols-2 gap-3 text-xs font-medium text-slate-600">
        <label className="col-span-2 flex flex-col gap-1">Learner<input autoFocus list="enroll-learners" value={learner} onChange={(e) => setLearner(e.target.value)} placeholder="Start typing a name..." className={inputCls} /></label>
        <datalist id="enroll-learners">{names.map((n) => <option key={n} value={n} />)}</datalist>
        <label className="flex flex-col gap-1">Department{known ? <input value={known.department} disabled className={cn(inputCls, "bg-slate-50 text-slate-500")} /> : <SelectField value={department} onChange={setDepartment} options={ENROLL_DEPARTMENTS} />}</label>
        <label className="flex flex-col gap-1">Course / Program<SelectField value={course} onChange={setCourse} options={ENROLL_COURSES} /></label>
        <label className="flex flex-col gap-1">Assignment source<SelectField value={source} onChange={(v) => setSource(v as AssignmentSource)} options={ASSIGNMENT_SOURCES} /></label>
        <label className="flex flex-col gap-1">Due date<input type="date" value={due} min={addDays(TODAY_ISO, 1)} onChange={(e) => setDue(e.target.value)} className={inputCls} /></label>
        {error && <p className="col-span-2 text-[11.5px] text-rose-600">{error}</p>}
        <div className="col-span-2 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
          <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-[#1a5cff] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1450e6]"><UserPlus className="h-3.5 w-3.5" />{source === "Self Enrollment" ? "Submit request" : "Enroll"}</button>
        </div>
      </form>
    </ModalShell>
  );
}

function AssignForm({ records, learners, onClose, onAssign }: { records: Enrollment[]; learners: Map<string, { id: string; department: string }>; onClose: () => void; onAssign: (items: { learner: string; department: string; course: string; source: AssignmentSource; dueDate: string }[]) => void }) {
  const [course, setCourse] = useState(ENROLL_COURSES[0]);
  const [target, setTarget] = useState<"department" | "people">("department");
  const [department, setDepartment] = useState(ENROLL_DEPARTMENTS[0]);
  const [source, setSource] = useState<AssignmentSource>("HR Assignment");
  const [due, setDue] = useState(addDays(TODAY_ISO, 60));
  const [q, setQ] = useState("");
  const [people, setPeople] = useState<Set<string>>(new Set());
  const enrolled = useMemo(() => new Set(records.filter((e) => e.course === course && e.status !== "Dropped").map((e) => e.learner)), [records, course]);
  const deptPeople = useMemo(() => [...learners.entries()].filter(([, v]) => v.department === department).map(([n]) => n), [learners, department]);
  const matches = useMemo(() => (q.trim().length < 2 ? [] : [...learners.keys()].filter((n) => n.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 8)), [learners, q]);
  const chosen = target === "department" ? deptPeople : [...people];
  const fresh = chosen.filter((n) => !enrolled.has(n));
  return (
    <ModalShell title="Assign course" subtitle="Assignments start immediately — no approval needed" onClose={onClose}>
      <div className="grid grid-cols-2 gap-3 text-xs font-medium text-slate-600">
        <label className="col-span-2 flex flex-col gap-1">Course / Program<SelectField value={course} onChange={setCourse} options={ENROLL_COURSES} /></label>
        <label className="flex flex-col gap-1">Assign to<SelectField value={target === "department" ? "A department" : "Specific learners"} onChange={(v) => setTarget(v === "A department" ? "department" : "people")} options={["A department", "Specific learners"]} /></label>
        {target === "department" ? <label className="flex flex-col gap-1">Department<SelectField value={department} onChange={setDepartment} options={ENROLL_DEPARTMENTS} /></label> : (
          <label className="relative flex flex-col gap-1">Find learners<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type a name..." className={inputCls} />
            {matches.length > 0 && (
              <ul className="absolute left-0 right-0 top-[58px] z-10 max-h-40 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg">
                {matches.map((n) => <li key={n}><button type="button" onClick={() => { setPeople((s) => new Set(s).add(n)); setQ(""); }} className="w-full px-2.5 py-1.5 text-left text-[12px] hover:bg-slate-50">{n} <span className="text-slate-400">· {learners.get(n)?.department}</span></button></li>)}
              </ul>
            )}
          </label>
        )}
        {target === "people" && people.size > 0 && (
          <div className="col-span-2 flex flex-wrap gap-1.5">{[...people].map((n) => <span key={n} className="inline-flex items-center gap-1 rounded-full bg-[#eef4ff] py-0.5 pl-2 pr-1 text-[11px] text-[#1a5cff]">{n}<button type="button" aria-label={`Remove ${n}`} onClick={() => setPeople((s) => { const x = new Set(s); x.delete(n); return x; })} className="rounded-full px-1 hover:bg-[#dbe7ff]">×</button></span>)}</div>
        )}
        <label className="flex flex-col gap-1">Assignment source<SelectField value={source} onChange={(v) => setSource(v as AssignmentSource)} options={ASSIGNMENT_SOURCES.filter((s) => s !== "Self Enrollment")} /></label>
        <label className="flex flex-col gap-1">Due date<input type="date" value={due} min={addDays(TODAY_ISO, 1)} onChange={(e) => setDue(e.target.value)} className={inputCls} /></label>
        <p className="col-span-2 text-[11.5px] text-slate-500">{chosen.length} learner{chosen.length === 1 ? "" : "s"} selected · {fresh.length} not yet enrolled in {course}.</p>
      </div>
      <Footer>
        <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
        <PrimaryButton disabled={!fresh.length || due <= TODAY_ISO} onClick={() => onAssign(chosen.map((n) => ({ learner: n, department: learners.get(n)?.department ?? department, course, source, dueDate: due })))}><UserPlus className="h-3.5 w-3.5" />Assign to {fresh.length}</PrimaryButton>
      </Footer>
    </ModalShell>
  );
}

const TEMPLATE = "learner,department,course,source,due_date\nNadia Rahman,Marketing,Digital Marketing,Manager Assignment,2025-03-15\nOmar Khan,IT,Cybersecurity Basics,Compliance Requirement,2025-03-01\n";

function ImportModal({ onClose, onImport }: { onClose: () => void; onImport: (items: { learner: string; department: string; course: string; source: AssignmentSource; dueDate: string }[]) => void }) {
  const [text, setText] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const parsed = useMemo(() => {
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return { ok: [], bad: [] as string[] };
    const body = /learner/i.test(lines[0]) ? lines.slice(1) : lines;
    const ok: { learner: string; department: string; course: string; source: AssignmentSource; dueDate: string }[] = [];
    const bad: string[] = [];
    body.forEach((line, i) => {
      const [learner = "", department = "", course = "", source = "HR Assignment", due = ""] = line.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
      const problems = [
        learner.length < 3 && "name",
        !ENROLL_DEPARTMENTS.includes(department) && "department",
        !ENROLL_COURSES.includes(course) && "course",
        !ASSIGNMENT_SOURCES.includes(source as AssignmentSource) && "source",
        !(/^\d{4}-\d{2}-\d{2}$/.test(due) && due > TODAY_ISO) && "due date",
      ].filter(Boolean);
      if (problems.length) bad.push(`Row ${i + 1}: invalid ${problems.join(", ")}`);
      else ok.push({ learner, department, course, source: source as AssignmentSource, dueDate: due });
    });
    return { ok, bad };
  }, [text]);
  const downloadTemplate = () => {
    const url = URL.createObjectURL(new Blob([TEMPLATE], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "enrollment-import-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <ModalShell title="Bulk import enrollments" subtitle="CSV columns: learner, department, course, source, due_date" onClose={onClose}>
      <div className="mb-2 flex flex-wrap gap-2">
        <button type="button" onClick={() => file.current?.click()} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Upload className="h-3.5 w-3.5" />Choose CSV file</button>
        <button type="button" onClick={downloadTemplate} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Download className="h-3.5 w-3.5" />Download template</button>
        <input ref={file} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f && f.size < 512 * 1024) void f.text().then(setText); e.target.value = ""; }} />
      </div>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} placeholder={TEMPLATE} className="w-full rounded-lg border border-slate-200 px-2.5 py-2 font-mono text-[11.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none" />
      {text.trim() && <p className="mt-2 text-[12px] text-slate-600"><b className="text-emerald-600">{parsed.ok.length} ready</b>{parsed.bad.length > 0 && <> · <b className="text-rose-600">{parsed.bad.length} with errors</b></>}</p>}
      {parsed.bad.length > 0 && <ul className="mt-1 max-h-24 list-disc overflow-y-auto pl-4 text-[11px] text-rose-600">{parsed.bad.slice(0, 8).map((b) => <li key={b}>{b}</li>)}</ul>}
      <Footer>
        <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
        <PrimaryButton disabled={!parsed.ok.length} onClick={() => onImport(parsed.ok)}><FileUp className="h-3.5 w-3.5" />Import {parsed.ok.length}</PrimaryButton>
      </Footer>
    </ModalShell>
  );
}
