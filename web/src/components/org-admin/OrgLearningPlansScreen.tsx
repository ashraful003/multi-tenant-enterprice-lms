"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  BarChart3,
  Building2,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Eye,
  FileText,
  Globe,
  Layers,
  LayoutGrid,
  MoreHorizontal,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Send,
  Target,
  Trash2,
  TrendingUp,
  UserPlus,
  Users,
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
  PLAN_DEPARTMENTS,
  PLANS_MONTH_START,
  PLANS_NOW,
  type OrgLearningPlan,
  type OrgPlanUpdate,
  type PlanLearners,
  type PlanStatus,
  type PlanUpdateIcon,
} from "@/lib/data/orgLearningPlans";
import { cn } from "@/lib/utils";

const ALL_DEPTS = "All Departments";
const ALL_STATUSES = "All Statuses";
const ALL_DUES = "All Due Dates";
const DUE_OPTIONS = [ALL_DUES, "Past due", "Next 7 days", "Next 30 days", "Later than 30 days"] as const;
const STATUSES: PlanStatus[] = ["Active", "Due Soon", "Overdue", "Completed", "Draft"];
const IN_FLIGHT: PlanStatus[] = ["Active", "Due Soon", "Overdue"];
const FOOTER: [string, string] = ["People develop people. Together.", "Learn · Grow · Perform"];
const DAY = 24 * 3600_000;

const fmt = (n: number) => n.toLocaleString("en-US");
const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);
const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const learnerTotal = (l: PlanLearners) => l.completed + l.inProgress + l.notStarted + l.overdue;
const isLive = (p: OrgLearningPlan) => p.status !== "Draft";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function fmtDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return y && m && d ? `${MONTHS[m - 1]} ${String(d).padStart(2, "0")}, ${y}` : "—";
}
const dueMs = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).getTime();
};
const addDays = (iso: string, days: number) => {
  const t = new Date(dueMs(iso) + days * DAY);
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
};
/** status that follows from a due date (completed and draft plans keep theirs) */
function statusForDue(iso: string, current: PlanStatus): PlanStatus {
  if (current === "Completed" || current === "Draft") return current;
  const days = (dueMs(iso) - PLANS_NOW) / DAY;
  return days < 0 ? "Overdue" : days <= 14 ? "Due Soon" : "Active";
}

function ago(ms: number) {
  const h = Math.floor(Math.max(0, PLANS_NOW - ms) / 3600_000);
  if (h < 1) return "Just now";
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return d < 7 ? `${d}d ago` : `${Math.floor(d / 7)}w ago`;
}

const STATUS_PILL: Record<PlanStatus, string> = {
  Active: "bg-[#dcfce7] text-[#15803d]",
  "Due Soon": "bg-[#fef3c7] text-[#b45309]",
  Overdue: "bg-[#ffe4e6] text-[#be123c]",
  Completed: "bg-[#e0ecff] text-[#1a5cff]",
  Draft: "bg-slate-100 text-slate-500",
};

const LEARNER_ROWS: { key: keyof PlanLearners; label: string; color: string }[] = [
  { key: "completed", label: "Completed", color: "#1ec27f" },
  { key: "inProgress", label: "In Progress", color: "#3a86f7" },
  { key: "notStarted", label: "Not Started", color: "#fbbf3a" },
  { key: "overdue", label: "Overdue", color: "#f0475c" },
];

const UPDATE_ICON: Record<PlanUpdateIcon, { icon: ReactNode; tone: string }> = {
  completed: { icon: <Layers className="h-4 w-4" />, tone: "bg-emerald-50 text-emerald-600" },
  courses: { icon: <Users className="h-4 w-4" />, tone: "bg-violet-50 text-violet-600" },
  assigned: { icon: <FileText className="h-4 w-4" />, tone: "bg-blue-50 text-blue-600" },
  date: { icon: <Clock className="h-4 w-4" />, tone: "bg-amber-50 text-amber-500" },
  overdue: { icon: <AlertTriangle className="h-4 w-4" />, tone: "bg-rose-50 text-rose-500" },
  progress: { icon: <TrendingUp className="h-4 w-4" />, tone: "bg-blue-50 text-blue-600" },
};

type SortKey = "name" | "audience" | "assigned" | "courses" | "completion" | "status" | "dueDate";

type Modal =
  | { kind: "view"; id: string }
  | { kind: "form"; id: string | null }
  | { kind: "assign"; id?: string }
  | { kind: "duplicate"; id?: string }
  | { kind: "delete"; ids: string[] }
  | { kind: "learners"; key: keyof PlanLearners | null }
  | { kind: "updates" }
  | { kind: "deptProgress" }
  | null;

export function OrgLearningPlansScreen() {
  const [plans, setPlans, planStatus, reloadPlans] = usePlatformCollection<OrgLearningPlan>("org.learningPlans");
  const [updates, setUpdates, updStatus, reloadUpdates] = usePlatformCollection<OrgPlanUpdate>("org.planUpdates");
  const status = combineStatus(planStatus, updStatus);

  const [search, setSearch] = useState("");
  const [dept, setDept] = useState<string>(ALL_DEPTS);
  const [statusFilter, setStatusFilter] = useState<string>(ALL_STATUSES);
  const [due, setDue] = useState<string>(ALL_DUES);
  const [inFlightOnly, setInFlightOnly] = useState(false);
  const [sort, setSort] = useState<SortState<SortKey>>(null);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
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
  useEffect(() => setPage(1), [search, dept, statusFilter, due, inFlightOnly, sort, perPage]);
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => !(e.target as HTMLElement).closest(`[data-menu="${menu}"]`) && setMenu(null);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  const hasFilters = !!search.trim() || dept !== ALL_DEPTS || statusFilter !== ALL_STATUSES || due !== ALL_DUES || inFlightOnly;
  const resetFilters = () => {
    setSearch("");
    setDept(ALL_DEPTS);
    setStatusFilter(ALL_STATUSES);
    setDue(ALL_DUES);
    setInFlightOnly(false);
  };
  const scrollToTable = () => tableRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  // every widget on the screen is built from this filtered list
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return plans.filter((p) => {
      if (dept !== ALL_DEPTS && p.departments.length > 0 && !p.departments.includes(dept)) return false;
      if (statusFilter !== ALL_STATUSES && p.status !== statusFilter) return false;
      if (inFlightOnly && !IN_FLIGHT.includes(p.status)) return false;
      if (due !== ALL_DUES) {
        const days = (dueMs(p.dueDate) - PLANS_NOW) / DAY;
        if (due === "Past due" && !(days < 0)) return false;
        if (due === "Next 7 days" && !(days >= 0 && days <= 7)) return false;
        if (due === "Next 30 days" && !(days >= 0 && days <= 30)) return false;
        if (due === "Later than 30 days" && !(days > 30)) return false;
      }
      return !q || [p.name, p.audience, p.description, p.owner, ...p.departments].some((v) => v.toLowerCase().includes(q));
    });
  }, [plans, search, dept, statusFilter, due, inFlightOnly]);

  const sorted = useMemo(() => {
    if (!sort) return filtered;
    const val = (p: OrgLearningPlan) => (sort.key === "status" ? STATUSES.indexOf(p.status) : sort.key === "dueDate" ? dueMs(p.dueDate) : p[sort.key]);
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

  const kpi = useMemo(() => {
    const before = filtered.filter((p) => p.createdAt < PLANS_MONTH_START);
    const change = (now: number, prev: number) => (prev ? Math.round(((now - prev) / prev) * 100) : now ? 100 : 0);
    const active = filtered.filter((p) => IN_FLIGHT.includes(p.status)).length;
    const prevActive = before.filter((p) => p.prevStatus && IN_FLIGHT.includes(p.prevStatus)).length;
    const assigned = filtered.reduce((s, p) => s + learnerTotal(p.learners), 0);
    const prevAssigned = before.reduce((s, p) => s + p.prevLearners, 0);
    const completion = mean(filtered.filter(isLive).map((p) => p.completion));
    const prevCompletion = mean(before.filter((p) => p.prevStatus && p.prevStatus !== "Draft").map((p) => p.prevCompletion));
    const dueSoon = filtered.filter((p) => p.status === "Due Soon").length;
    const overdue = filtered.filter((p) => p.status === "Overdue").length;
    return {
      total: filtered.length,
      totalTrend: change(filtered.length, before.length),
      active,
      activeTrend: change(active, prevActive),
      assigned,
      assignedTrend: change(assigned, prevAssigned),
      completion: Math.round(completion),
      completionTrend: prevCompletion ? Math.round(((completion - prevCompletion) / prevCompletion) * 100) : 0,
      dueSoon,
      dueSoonDelta: dueSoon - before.filter((p) => p.prevStatus === "Due Soon").length,
      overdue,
      overdueDelta: overdue - before.filter((p) => p.prevStatus === "Overdue").length,
    };
  }, [filtered]);

  const distribution = useMemo(
    () => LEARNER_ROWS.map((r) => ({ ...r, value: filtered.reduce((s, p) => s + p.learners[r.key], 0) })),
    [filtered],
  );

  // department progress: average completion of the plans that target each department
  const deptProgress = useMemo(() => {
    const rows = PLAN_DEPARTMENTS.map((d) => {
      const own = filtered.filter((p) => isLive(p) && p.departments.includes(d));
      return { name: d, plans: own.length, completion: Math.round(mean(own.map((p) => p.completion))) };
    }).filter((r) => r.plans > 0 && (dept === ALL_DEPTS || r.name === dept));
    return rows.sort((a, b) => b.completion - a.completion);
  }, [filtered, dept]);

  const topPlans = useMemo(() => filtered.filter((p) => p.status === "Active").sort((a, b) => b.completion - a.completion), [filtered]);
  const names = useMemo(() => new Set(filtered.map((p) => p.name)), [filtered]);
  const feed = useMemo(() => updates.filter((u) => names.has(u.planName)).sort((a, b) => b.at - a.at), [updates, names]);

  /* ---------------- mutations ---------------- */

  const log = (planName: string, title: string, detail: string, icon: PlanUpdateIcon) =>
    setUpdates((list) => [{ id: uid("pu"), planName, title, detail, icon, at: Date.now() }, ...list]);

  const patch = (ids: string[], fn: (p: OrgLearningPlan) => Partial<OrgLearningPlan>) =>
    setPlans((list) => list.map((p) => (ids.includes(p.id) ? { ...p, ...fn(p) } : p)));

  const complete = (ids: string[]) => {
    const targets = plans.filter((p) => ids.includes(p.id) && p.status !== "Completed" && p.status !== "Draft");
    patch(targets.map((p) => p.id), (p) => ({
      status: "Completed",
      completion: 100,
      learners: { completed: learnerTotal(p.learners), inProgress: 0, notStarted: 0, overdue: 0 },
    }));
    targets.forEach((p) => log(p.name, `${p.name} plan`, `Completed by all ${fmt(learnerTotal(p.learners))} learners`, "completed"));
    setToast(targets.length ? `${targets.length} plan${targets.length > 1 ? "s" : ""} marked completed` : "Nothing to complete");
  };

  const extend = (ids: string[], days: number) => {
    const targets = plans.filter((p) => ids.includes(p.id) && p.status !== "Completed");
    patch(targets.map((p) => p.id), (p) => {
      const dueDate = addDays(p.dueDate, days);
      const nextStatus = statusForDue(dueDate, p.status);
      return { dueDate, status: nextStatus, learners: nextStatus === "Overdue" ? p.learners : { ...p.learners, inProgress: p.learners.inProgress + p.learners.overdue, overdue: 0 } };
    });
    targets.forEach((p) => log(p.name, p.name, `Due date changed to ${fmtDate(addDays(p.dueDate, days))}`, "date"));
    setToast(targets.length ? `Due date extended by ${days} days for ${targets.length} plan${targets.length > 1 ? "s" : ""}` : "Completed plans keep their due date");
  };

  const reactivate = (p: OrgLearningPlan) => {
    const next = statusForDue(p.dueDate, "Active");
    patch([p.id], () => ({ status: next }));
    log(p.name, p.name, p.status === "Draft" ? "Plan published" : "Plan reopened", "progress");
    setToast(`${p.name} is now ${next.toLowerCase()}`);
  };

  const exportCsv = (rows: OrgLearningPlan[]) => {
    if (!rows.length) return setToast("Nothing to export.");
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const csv = [
      "Plan Name,Audience / Department,Assigned,Courses,Completion Rate,Status,Due Date,Owner",
      ...rows.map((p) => [p.name, p.audience, p.assigned, p.courses, `${p.completion}%`, p.status, fmtDate(p.dueDate), p.owner].map(esc).join(",")),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "learning-plans.csv";
    a.click();
    URL.revokeObjectURL(url);
    setToast(`Exported ${rows.length} learning plan${rows.length > 1 ? "s" : ""}.`);
  };

  if (status !== "ready") {
    return (
      <AppShell screenLabel="Screen 5" sidebarFooter={FOOTER}>
        <PlatformDataState status={status} onRetry={() => { void reloadPlans(); void reloadUpdates(); }} />
      </AppShell>
    );
  }

  const selectedIds = Array.from(selected).filter((id) => plans.some((p) => p.id === id));
  const viewing = modal?.kind === "view" ? plans.find((p) => p.id === modal.id) : undefined;
  const editing = modal?.kind === "form" && modal.id ? plans.find((p) => p.id === modal.id) : undefined;
  const planNames = plans.map((p) => p.name);
  const audienceOptions = ["All Employees", "Management", ...PLAN_DEPARTMENTS];

  return (
    <AppShell screenLabel="Screen 5" sidebarFooter={FOOTER}>
      {/* HERO */}
      <OrgHero
        title={
          <>
            Learning Plans
            <span className="rounded-full border border-[#c9dcff] bg-white/70 px-3 py-1 text-[12.5px] font-medium tracking-normal text-[#1a5cff]">Organization Admin / HR-L&amp;D — Screen 5</span>
          </>
        }
        description="Manage learning plans, assignments, department-based plans, progress, and completion across the organization."
        stats={[
          { icon: <Building2 className="h-4 w-4" />, label: "Acme Corp" },
          { icon: <Users className="h-4 w-4" />, label: "860 employees", href: "/employees" },
          { icon: <LayoutGrid className="h-4 w-4" />, label: `${PLAN_DEPARTMENTS.length} departments`, href: "/departments" },
          { icon: <Globe className="h-4 w-4" />, label: "Stronger teams, brighter tomorrow" },
        ]}
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <KpiTile onClick={() => { resetFilters(); setSort(null); scrollToTable(); }} icon={<FileText className="h-5 w-5" />} tone="bg-[#e8f0ff] text-[#1a5cff]" label="Total Learning Plans" value={fmt(kpi.total)}
          sub={<TrendText value={kpi.totalTrend} suffix="% from last month" />} />
        <KpiTile active={inFlightOnly} onClick={() => { setInFlightOnly((v) => !v); scrollToTable(); }} icon={<Layers className="h-5 w-5" />} tone="bg-[#dcfce7] text-[#16a34a]" label="Active Plans" value={fmt(kpi.active)}
          sub={<TrendText value={kpi.activeTrend} suffix="% from last month" />} />
        <KpiTile onClick={() => setModal({ kind: "learners", key: null })} icon={<Users className="h-5 w-5" />} tone="bg-[#e8f0ff] text-[#1a5cff]" label="Assigned Employees" value={fmt(kpi.assigned)}
          sub={<TrendText value={kpi.assignedTrend} suffix="% from last month" />} />
        <KpiTile active={sort?.key === "completion"} onClick={() => { setSort({ key: "completion", dir: "desc" }); scrollToTable(); }} icon={<Target className="h-5 w-5" />} tone="bg-[#dcfce7] text-[#16a34a]" label="Completion Rate" value={`${kpi.completion}%`}
          sub={<TrendText value={kpi.completionTrend} suffix="% from last month" />} />
        <KpiTile active={statusFilter === "Due Soon"} onClick={() => { setStatusFilter((s) => (s === "Due Soon" ? ALL_STATUSES : "Due Soon")); scrollToTable(); }} icon={<CalendarClock className="h-5 w-5" />} tone="bg-[#fef3c7] text-[#d97706]" label="Due Soon" value={fmt(kpi.dueSoon)}
          sub={<TrendText value={kpi.dueSoonDelta} suffix=" from last month" invert />} />
        <KpiTile active={statusFilter === "Overdue"} onClick={() => { setStatusFilter((s) => (s === "Overdue" ? ALL_STATUSES : "Overdue")); scrollToTable(); }} icon={<AlertTriangle className="h-5 w-5" />} tone="bg-[#ffe4e6] text-[#e11d48]" label="Overdue Plans" value={fmt(kpi.overdue)}
          sub={<TrendText value={kpi.overdueDelta} suffix=" from last month" invert />} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_372px]">
        <div className="flex min-w-0 flex-col gap-4">
          {/* DIRECTORY */}
          <section ref={tableRef} className="scroll-mt-5 rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="flex flex-col gap-3 p-4 pb-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[17px] font-bold text-[#0f1b3d]">Learning Plan Directory</h2>
                <button type="button" onClick={() => setModal({ kind: "form", id: null })} className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#1a5cff] px-4 text-[12.5px] font-semibold text-white hover:bg-[#1450e6]">
                  <Plus className="h-4 w-4" />Add Learning Plan
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-[200px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search learning plans, departments, or keywords..."
                    className="h-9 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-[12.5px] placeholder:text-slate-400 focus:border-[#1a5cff] focus:outline-none" />
                </div>
                <Select value={dept} onChange={setDept} options={[ALL_DEPTS, ...PLAN_DEPARTMENTS]} label="Department" className="w-[140px]" />
                <Select value={statusFilter} onChange={setStatusFilter} options={[ALL_STATUSES, ...STATUSES]} label="Status" className="w-[130px]" />
                <Select value={due} onChange={setDue} options={DUE_OPTIONS} label="Due date" className="w-[140px]" />
                {hasFilters && (
                  <button type="button" onClick={resetFilters} className="h-9 rounded-lg bg-[#eef4ff] px-3 text-[12.5px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Reset</button>
                )}
              </div>
              {inFlightOnly && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef4ff] py-1 pl-2.5 pr-1.5 font-semibold text-[#1a5cff]">
                    Active plans (active, due soon and overdue)
                    <button type="button" aria-label="Remove filter" onClick={() => setInFlightOnly(false)} className="rounded-full p-0.5 hover:bg-[#dbe7ff]"><X className="h-3 w-3" /></button>
                  </span>
                </div>
              )}
              {selectedIds.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg bg-[#f5f8ff] px-3 py-2 text-[12px]">
                  <span className="font-semibold text-[#0f1b3d]">{selectedIds.length} selected</span>
                  <Small onClick={() => complete(selectedIds)} icon={<CheckCircle2 className="h-3.5 w-3.5" />}>Mark completed</Small>
                  <Small onClick={() => extend(selectedIds, 14)} icon={<CalendarPlus className="h-3.5 w-3.5" />}>Extend 14 days</Small>
                  <Small onClick={() => exportCsv(plans.filter((p) => selected.has(p.id)))} icon={<Download className="h-3.5 w-3.5" />}>Export</Small>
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
                      <input type="checkbox" aria-label="Select page" className="h-3.5 w-3.5 accent-[#1a5cff]" checked={pageRows.length > 0 && pageRows.every((p) => selected.has(p.id))}
                        onChange={() => { const all = pageRows.every((p) => selected.has(p.id)); setSelected((prev) => { const n = new Set(prev); pageRows.forEach((p) => (all ? n.delete(p.id) : n.add(p.id))); return n; }); }} />
                    </th>
                    <th className="px-1 py-2.5"><SortHead label="Plan Name" k="name" sort={sort} setSort={setSort} idleIcon /></th>
                    <th className="px-1 py-2.5"><SortHead label="Audience / Department" k="audience" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5 text-center"><SortHead label="Assigned" k="assigned" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5 text-center"><SortHead label="Courses" k="courses" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5"><SortHead label="Completion Rate" k="completion" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5"><SortHead label="Status" k="status" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5"><SortHead label="Due Date" k="dueDate" sort={sort} setSort={setSort} /></th>
                    <th className="py-2.5 pl-1 pr-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[#334155]">
                  {pageRows.map((p) => (
                    <tr key={p.id} className={cn("whitespace-nowrap hover:bg-slate-50/70", selected.has(p.id) && "bg-[#f5f8ff]")}>
                      <td className="py-2 pl-4">
                        <input type="checkbox" aria-label={`Select ${p.name}`} className="h-3.5 w-3.5 accent-[#1a5cff]" checked={selected.has(p.id)}
                          onChange={() => setSelected((prev) => { const n = new Set(prev); if (n.has(p.id)) n.delete(p.id); else n.add(p.id); return n; })} />
                      </td>
                      <td className="px-1 py-2">
                        <button type="button" onClick={() => setModal({ kind: "view", id: p.id })} className="flex items-center gap-2 font-medium text-[#0f1b3d] hover:text-[#1a5cff]">
                          <span className={cn("flex h-6 w-6 flex-none items-center justify-center rounded-md", p.departments.length ? "bg-violet-50 text-violet-600" : "bg-blue-50 text-blue-600")}><FileText className="h-3.5 w-3.5" /></span>
                          <span className="max-w-[152px] truncate" title={p.name}>{p.name}</span>
                        </button>
                      </td>
                      <td className="px-1 py-2">
                        {p.departments.length === 1 ? (
                          <button type="button" onClick={() => setDept(p.departments[0])} title={`Show plans for ${p.departments[0]}`} className="hover:text-[#1a5cff]">{p.audience}</button>
                        ) : p.audience}
                      </td>
                      <td className="px-1 py-2 text-center">{fmt(p.assigned)}</td>
                      <td className="px-1 py-2 text-center">{p.courses}</td>
                      <td className="px-1 py-2">
                        <span className="flex items-center gap-2">
                          <span className="h-2 w-[46px] overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-[#2563eb]" style={{ width: `${p.completion}%` }} /></span>
                          <span className="w-7 text-right">{p.completion}%</span>
                        </span>
                      </td>
                      <td className="px-1 py-2">
                        <button type="button" onClick={() => setStatusFilter(p.status)} title={`Show ${p.status.toLowerCase()} plans`} className={cn("inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold", STATUS_PILL[p.status])}>
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />{p.status}
                        </button>
                      </td>
                      <td className={cn("px-1 py-2", p.status === "Overdue" ? "font-medium text-rose-600" : "text-slate-600")}>{fmtDate(p.dueDate)}</td>
                      <td className="py-2 pl-1 pr-3 text-center">
                        <div className="relative inline-block" data-menu={p.id}>
                          <button type="button" aria-label={`Actions for ${p.name}`} onClick={() => setMenu((m) => (m === p.id ? null : p.id))} className="rounded-md p-1 text-slate-500 hover:bg-slate-100"><MoreHorizontal className="h-4 w-4" /></button>
                          {menu === p.id && (
                            <div role="menu" className="absolute right-0 top-7 z-30 w-48 overflow-hidden rounded-xl border border-slate-100 bg-white py-1 text-left shadow-lg">
                              <MenuItem icon={<Eye className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "view", id: p.id }); }}>View details</MenuItem>
                              <MenuItem icon={<Pencil className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "form", id: p.id }); }}>Edit plan</MenuItem>
                              {p.status !== "Completed" && <MenuItem icon={<UserPlus className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "assign", id: p.id }); }}>Assign employees</MenuItem>}
                              <MenuItem icon={<Copy className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "duplicate", id: p.id }); }}>Duplicate</MenuItem>
                              {p.status !== "Completed" && p.status !== "Draft" && <MenuItem icon={<CalendarPlus className="h-4 w-4" />} onClick={() => { setMenu(null); extend([p.id], 14); }}>Extend due date</MenuItem>}
                              {p.status === "Draft" && <MenuItem icon={<Send className="h-4 w-4" />} onClick={() => { setMenu(null); reactivate(p); }}>Publish</MenuItem>}
                              {p.status === "Completed" && <MenuItem icon={<RotateCcw className="h-4 w-4" />} onClick={() => { setMenu(null); reactivate(p); }}>Reopen</MenuItem>}
                              {IN_FLIGHT.includes(p.status) && <MenuItem icon={<CheckCircle2 className="h-4 w-4" />} onClick={() => { setMenu(null); complete([p.id]); }}>Mark completed</MenuItem>}
                              <div className="my-1 border-t border-slate-100" />
                              <MenuItem danger icon={<Trash2 className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "delete", ids: [p.id] }); }}>Delete</MenuItem>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {pageRows.length === 0 && (
                    <tr>
                      <td colSpan={9} className="px-4 py-10 text-center text-[12.5px] text-slate-500">
                        No learning plans match the current filters.{" "}
                        <button type="button" onClick={resetFilters} className="font-semibold text-[#1a5cff] hover:underline">Reset filters</button>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 text-[12.5px] text-slate-600 md:flex-row md:items-center md:justify-between">
              <span>Showing {sorted.length ? (safePage - 1) * perPage + 1 : 0}–{Math.min(safePage * perPage, sorted.length)} of {sorted.length} learning plans</span>
              <Pages page={safePage} total={totalPages} onChange={setPage} />
              <label className="flex items-center gap-2">
                Rows per page
                <Select value={String(perPage)} onChange={(v) => setPerPage(Number(v))} options={["10", "25", "50"]} label="Rows per page" className="w-[70px]" />
              </label>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* DEPARTMENT PROGRESS */}
            <Panel title="Department Plan Progress" onViewAll={() => setModal({ kind: "deptProgress" })}>
              {deptProgress.length ? (
                <>
                  <div className="grid grid-cols-[130px_1fr_40px] gap-3 rounded-md bg-[#f8fafc] px-2 py-1.5 text-[11.5px] font-medium text-slate-500"><span>Department</span><span>Completion Rate</span><span /></div>
                  <ul className="mt-1">{deptProgress.slice(0, 8).map((r) => <DeptRow key={r.name} r={r} onClick={() => setDept((d) => (d === r.name ? ALL_DEPTS : r.name))} />)}</ul>
                </>
              ) : <Empty>No department-specific plans in this view.</Empty>}
            </Panel>

            {/* TOP PERFORMING */}
            <Panel title="Top Performing Learning Plans" onViewAll={() => { setStatusFilter("Active"); setSort({ key: "completion", dir: "desc" }); scrollToTable(); }}>
              {topPlans.length ? (
                <>
                  <div className="grid grid-cols-[28px_1fr_90px_36px] gap-3 rounded-md bg-[#f8fafc] px-2 py-1.5 text-[11.5px] font-medium text-slate-500"><span>#</span><span>Learning Plan</span><span>Completion Rate</span><span /></div>
                  <ol className="mt-1">
                    {topPlans.slice(0, 5).map((p, i) => (
                      <li key={p.id}>
                        <button type="button" onClick={() => setModal({ kind: "view", id: p.id })} className="grid w-full grid-cols-[28px_1fr_90px_36px] items-center gap-3 rounded-md px-2 py-2 text-left text-[12px] hover:bg-slate-50">
                          <span className={cn("flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold", i === 0 ? "bg-amber-100 text-amber-700" : i === 1 ? "bg-orange-50 text-orange-600" : "bg-slate-100 text-slate-600")}>{i + 1}</span>
                          <span className="truncate font-medium text-[#0f1b3d]">{p.name}</span>
                          <span className="h-2.5 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-[#2563eb]" style={{ width: `${p.completion}%` }} /></span>
                          <span className="text-right text-slate-600">{p.completion}%</span>
                        </button>
                      </li>
                    ))}
                  </ol>
                </>
              ) : <Empty>No active plans in this view.</Empty>}
            </Panel>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          {/* DISTRIBUTION */}
          <Panel title="Learning Plan Distribution" onViewAll={() => setModal({ kind: "learners", key: null })}>
            {kpi.assigned ? (
              <div className="flex items-center gap-4 py-1">
                <BigDonut rows={distribution} total={kpi.assigned} active={modal?.kind === "learners" ? modal.key : null} centerLabel="Assigned Employees" size={140} stroke={19} gap={0} large
                  onSelect={(key) => setModal({ kind: "learners", key: key as keyof PlanLearners })} />
                <ul className="min-w-0 flex-1 space-y-3">
                  {distribution.map((r) => (
                    <li key={r.key}>
                      <button type="button" onClick={() => setModal({ kind: "learners", key: r.key })} className="grid w-full grid-cols-[1fr_28px_32px] items-center gap-1 rounded px-1 py-0.5 text-left text-[13px] hover:bg-slate-50">
                        <span className="flex min-w-0 items-center gap-2.5 text-[#334155]"><span className="h-3 w-3 flex-none rounded-full" style={{ background: r.color }} /><span className="truncate">{r.label}</span></span>
                        <span className="text-right font-bold text-[#0f1b3d]">{r.value}</span>
                        <span className="text-right text-slate-500">{pct(r.value, kpi.assigned)}%</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : <Empty>No employees assigned in this view.</Empty>}
          </Panel>

          {/* RECENT UPDATES */}
          <Panel title="Recent Plan Updates" onViewAll={() => setModal({ kind: "updates" })}>
            {feed.length ? (
              <ul className="space-y-1">{feed.slice(0, 6).map((u) => <UpdateRow key={u.id} u={u} onClick={() => { const p = plans.find((x) => x.name === u.planName); if (p) setModal({ kind: "view", id: p.id }); }} />)}</ul>
            ) : <Empty>No recent updates for these plans.</Empty>}
          </Panel>

          {/* QUICK ACTIONS */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <h2 className="mb-3 text-[16px] font-bold text-[#0f1b3d]">Quick Actions</h2>
            <div className="grid grid-cols-2 gap-2.5">
              <Quick icon={<span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1a5cff] text-white"><Plus className="h-4 w-4" /></span>} tone="bg-[#eef4ff]" title="Create Learning Plan" sub="Build a new plan" onClick={() => setModal({ kind: "form", id: null })} />
              <Quick icon={<Users className="h-7 w-7 text-[#16a34a]" />} tone="bg-[#ecfdf3]" title="Assign Employees" sub="Assign to individuals or departments" onClick={() => setModal({ kind: "assign" })} />
              <Quick icon={<Copy className="h-7 w-7 text-[#7c3aed]" />} tone="bg-[#f5f0ff]" title="Duplicate Plan" sub="Create from existing plan" onClick={() => setModal({ kind: "duplicate" })} />
              <Quick icon={<BarChart3 className="h-7 w-7 text-[#1a5cff]" />} tone="bg-[#eef4ff]" title="View Plan Reports" sub="Progress and completion analytics" href="/reports" />
            </div>
          </section>
        </div>
      </div>

      {/* ---------------- modals ---------------- */}

      {viewing && (
        <ModalShell title={viewing.name} subtitle={viewing.description} onClose={() => setModal(null)}>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
            <Detail label="Audience / Department" value={viewing.audience} />
            <Detail label="Status" value={viewing.status} />
            <Detail label="Assigned employees" value={fmt(viewing.assigned)} />
            <Detail label="Courses" value={String(viewing.courses)} />
            <Detail label="Completion rate" value={`${viewing.completion}%`} />
            <Detail label="Due date" value={fmtDate(viewing.dueDate)} />
            <Detail label="Plan owner" value={viewing.owner} />
            <Detail label="Primary learners" value={fmt(learnerTotal(viewing.learners))} />
          </dl>
          <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-slate-100">
            {LEARNER_ROWS.map((r) => <span key={r.key} style={{ width: `${pct(viewing.learners[r.key], learnerTotal(viewing.learners))}%`, background: r.color }} title={`${r.label}: ${viewing.learners[r.key]}`} />)}
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">
            {LEARNER_ROWS.map((r) => <span key={r.key} className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: r.color }} />{r.label} {viewing.learners[r.key]}</span>)}
          </div>
          <Footer>
            <button type="button" onClick={() => setModal({ kind: "form", id: viewing.id })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Pencil className="h-3.5 w-3.5" />Edit</button>
            {viewing.status !== "Completed" && <button type="button" onClick={() => setModal({ kind: "assign", id: viewing.id })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><UserPlus className="h-3.5 w-3.5" />Assign employees</button>}
            <PrimaryButton onClick={() => setModal(null)}>Done</PrimaryButton>
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "form" && (
        <FormModal
          title={editing ? "Edit learning plan" : "Create learning plan"}
          subtitle={editing ? editing.name : "Build a new plan and choose who it is for"}
          submitLabel={editing ? "Save changes" : "Create plan"}
          onClose={() => setModal(null)}
          fields={[
            { name: "name", label: "Plan name", placeholder: "e.g. Presentation Skills", initial: editing?.name ?? "" },
            { name: "audience", label: "Audience / Department", options: audienceOptions, initial: editing ? (editing.departments.length === 1 ? editing.departments[0] : audienceOptions.includes(editing.audience) ? editing.audience : "All Employees") : "All Employees" },
            { name: "status", label: "Status", options: editing ? [editing.status, ...(["Active", "Draft"] as PlanStatus[]).filter((s) => s !== editing.status)] : ["Active", "Draft"], initial: editing?.status ?? "Active" },
            { name: "courses", label: "Courses", type: "number", initial: String(editing?.courses ?? 4) },
            { name: "dueDate", label: "Due date", type: "date", initial: editing?.dueDate ?? "2025-03-31" },
            { name: "owner", label: "Plan owner", placeholder: "Who owns this plan?", initial: editing?.owner ?? "" },
            { name: "description", label: "Description", placeholder: "What will learners achieve?", initial: editing?.description ?? "" },
          ]}
          onSubmit={(v) => {
            const name = v.name.trim();
            const courses = Number(v.courses);
            if (!name) return "Plan name is required.";
            if (plans.some((p) => p.name.toLowerCase() === name.toLowerCase() && p.id !== editing?.id)) return "A plan with this name already exists.";
            if (!Number.isInteger(courses) || courses < 1) return "A plan needs at least one course.";
            if (!v.dueDate) return "Choose a due date.";
            const audienceKeepsMulti = editing && editing.departments.length > 1 && v.audience === "All Employees" && !audienceOptions.includes(editing.audience);
            const departments = audienceKeepsMulti ? editing.departments : PLAN_DEPARTMENTS.includes(v.audience) ? [v.audience] : [];
            const audience = audienceKeepsMulti ? editing.audience : v.audience;
            const base = { name, audience, departments, courses, dueDate: v.dueDate, owner: v.owner.trim() || "HR-L&D Team", description: v.description.trim() || "No description yet." };
            if (editing) {
              const nextStatus = v.status === "Draft" ? "Draft" : statusForDue(v.dueDate, v.status === "Completed" ? "Completed" : "Active");
              setPlans((list) => list.map((p) => (p.id === editing.id ? { ...p, ...base, status: nextStatus } : p)));
              if (editing.name !== name) setUpdates((list) => list.map((u) => (u.planName === editing.name ? { ...u, planName: name } : u)));
              if (editing.dueDate !== v.dueDate) log(name, name, `Due date changed to ${fmtDate(v.dueDate)}`, "date");
              setToast(`${name} updated`);
            } else {
              const st: PlanStatus = v.status === "Draft" ? "Draft" : statusForDue(v.dueDate, "Active");
              setPlans((list) => [{ id: uid("lp"), ...base, assigned: 0, completion: 0, status: st, learners: { completed: 0, inProgress: 0, notStarted: 0, overdue: 0 }, prevStatus: null, prevCompletion: 0, prevLearners: 0, createdAt: Date.now() }, ...list]);
              log(name, `${name} created`, st === "Draft" ? "Saved as draft" : `For ${audience}`, "assigned");
              setSort(null);
              setToast(`${name} created`);
            }
            setModal(null);
            return null;
          }}
        />
      )}

      {modal?.kind === "assign" && (
        <FormModal
          title="Assign employees"
          subtitle="Add employees to a learning plan"
          submitLabel="Assign"
          onClose={() => setModal(null)}
          fields={[
            { name: "plan", label: "Learning plan", options: plans.filter((p) => p.status !== "Completed").map((p) => p.name), initial: plans.find((p) => p.id === modal.id)?.name },
            { name: "target", label: "Assign to", options: ["Individuals", ...PLAN_DEPARTMENTS.map((d) => `${d} department`)] },
            { name: "count", label: "Number of employees", type: "number", initial: "10" },
          ]}
          onSubmit={(v) => {
            const p = plans.find((x) => x.name === v.plan);
            const n = Number(v.count);
            if (!p) return "Choose a learning plan.";
            if (!Number.isInteger(n) || n < 1) return "Enter how many employees to assign.";
            if (p.assigned + n > 860) return `Only ${860 - p.assigned} employees are not on this plan yet.`;
            patch([p.id], (x) => ({
              assigned: x.assigned + n,
              completion: Math.round((x.completion * x.assigned) / (x.assigned + n)),
              learners: { ...x.learners, notStarted: x.learners.notStarted + n },
            }));
            log(p.name, `${p.name} plan`, `Assigned to ${n} new employee${n > 1 ? "s" : ""}${v.target === "Individuals" ? "" : ` in ${v.target.replace(/ department$/, "")}`}`, "assigned");
            setToast(`${n} employee${n > 1 ? "s" : ""} assigned to ${p.name}`);
            setModal(null);
            return null;
          }}
        />
      )}

      {modal?.kind === "duplicate" && (
        <FormModal
          title="Duplicate plan"
          subtitle="Create a new draft from an existing plan"
          submitLabel="Duplicate"
          onClose={() => setModal(null)}
          fields={[
            { name: "source", label: "Source plan", options: planNames, initial: plans.find((p) => p.id === modal.id)?.name },
            { name: "name", label: "New plan name", placeholder: "Leave empty for “<name> (Copy)”" },
          ]}
          onSubmit={(v) => {
            const src = plans.find((p) => p.name === v.source);
            if (!src) return "Choose a plan to copy.";
            const name = v.name.trim() || `${src.name} (Copy)`;
            if (plans.some((p) => p.name.toLowerCase() === name.toLowerCase())) return "A plan with this name already exists.";
            const copy: OrgLearningPlan = { ...src, id: uid("lp"), name, status: "Draft", assigned: 0, completion: 0, learners: { completed: 0, inProgress: 0, notStarted: 0, overdue: 0 }, prevStatus: null, prevCompletion: 0, prevLearners: 0, createdAt: Date.now() };
            setPlans((list) => {
              const i = list.findIndex((p) => p.id === src.id);
              return [...list.slice(0, i + 1), copy, ...list.slice(i + 1)];
            });
            log(name, `${name} created`, `Duplicated from ${src.name}`, "assigned");
            setToast(`${name} saved as a draft`);
            setModal(null);
            return null;
          }}
        />
      )}

      {modal?.kind === "delete" && (
        <ModalShell title={modal.ids.length > 1 ? `Delete ${modal.ids.length} learning plans?` : "Delete learning plan?"} onClose={() => setModal(null)}>
          <p className="text-sm text-slate-600">
            {plans.filter((p) => modal.ids.includes(p.id)).map((p) => p.name).join(", ")} will be removed. Learner progress on these plans is discarded.
          </p>
          <Footer>
            <button type="button" onClick={() => setModal(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
            <button type="button" onClick={() => {
              const n = modal.ids.length;
              setPlans((list) => list.filter((p) => !modal.ids.includes(p.id)));
              setSelected((s) => { const next = new Set(s); modal.ids.forEach((id) => next.delete(id)); return next; });
              setToast(`${n} learning plan${n > 1 ? "s" : ""} deleted`);
              setModal(null);
            }} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"><Trash2 className="h-3.5 w-3.5" />Delete</button>
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "learners" && (
        <ModalShell
          title={modal.key ? `${LEARNER_ROWS.find((r) => r.key === modal.key)?.label} learners by plan` : "Assigned employees by plan"}
          subtitle={`${fmt(modal.key ? distribution.find((r) => r.key === modal.key)?.value ?? 0 : kpi.assigned)} employees${hasFilters ? " in the filtered plans" : ""}`}
          onClose={() => setModal(null)}
        >
          <div className="mb-3 flex flex-wrap gap-1.5">
            <Chip on={modal.key === null} onClick={() => setModal({ kind: "learners", key: null })}>All</Chip>
            {LEARNER_ROWS.map((r) => <Chip key={r.key} on={modal.key === r.key} onClick={() => setModal({ kind: "learners", key: r.key })}>{r.label}</Chip>)}
          </div>
          <ul className="space-y-1">
            {filtered
              .map((p) => ({ p, n: modal.key ? p.learners[modal.key] : learnerTotal(p.learners) }))
              .filter((x) => x.n > 0)
              .sort((a, b) => b.n - a.n)
              .map(({ p, n }) => (
                <li key={p.id}>
                  <button type="button" onClick={() => setModal({ kind: "view", id: p.id })} className="grid w-full grid-cols-[1fr_40px] items-center gap-3 rounded px-1 py-1 text-left text-[12px] hover:bg-slate-50">
                    <span className="truncate font-medium text-[#0f1b3d]">{p.name}</span>
                    <span className="text-right font-semibold">{n}</span>
                  </button>
                </li>
              ))}
          </ul>
        </ModalShell>
      )}

      {modal?.kind === "updates" && (
        <ModalShell title="Recent plan updates" subtitle={`${feed.length} updates`} onClose={() => setModal(null)}>
          {feed.length ? <ul className="space-y-1">{feed.map((u) => <UpdateRow key={u.id} u={u} onClick={() => { const p = plans.find((x) => x.name === u.planName); if (p) setModal({ kind: "view", id: p.id }); }} />)}</ul> : <Empty>No updates.</Empty>}
        </ModalShell>
      )}

      {modal?.kind === "deptProgress" && (
        <ModalShell title="Department plan progress" subtitle="Average completion of the plans that target each department" onClose={() => setModal(null)}>
          {deptProgress.length ? <ul>{deptProgress.map((r) => <DeptRow key={r.name} r={r} onClick={() => { setDept(r.name); setModal(null); }} />)}</ul> : <Empty>No department-specific plans.</Empty>}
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

function DeptRow({ r, onClick }: { r: { name: string; plans: number; completion: number }; onClick: () => void }) {
  return (
    <li>
      <button type="button" onClick={onClick} title={`${r.plans} plan${r.plans > 1 ? "s" : ""} — show ${r.name}`} className="grid w-full grid-cols-[130px_1fr_40px] items-center gap-3 rounded-md px-2 py-1.5 text-left text-[12px] hover:bg-slate-50">
        <span className="truncate text-[#334155]">{r.name}</span>
        <span className="h-2.5 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-[#3b82f6]" style={{ width: `${r.completion}%` }} /></span>
        <span className="text-right text-slate-600">{r.completion}%</span>
      </button>
    </li>
  );
}

function UpdateRow({ u, onClick }: { u: OrgPlanUpdate; onClick: () => void }) {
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

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on} className={cn("rounded-full border px-2.5 py-1 text-[11.5px] font-semibold", on ? "border-[#1a5cff] bg-[#eef4ff] text-[#1a5cff]" : "border-slate-200 text-slate-600 hover:bg-slate-50")}>
      {children}
    </button>
  );
}
