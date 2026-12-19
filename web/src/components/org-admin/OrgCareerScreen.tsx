"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  BarChart3,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  Eye,
  FileText,
  LayoutGrid,
  MoreHorizontal,
  Network,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Star,
  Target,
  Trash2,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import { Empty, Footer, MenuItem, ModalShell, Pages, PersonAvatar, PrimaryButton, QuoteHero, Select, Small } from "@/components/org-admin/ui";
import { useSession } from "@/components/providers/SessionProvider";
import { combineStatus, usePlatformCollection } from "@/lib/usePlatformCollection";
import {
  CAREER_DEPARTMENTS,
  CAREER_NOW,
  DAY_MS,
  ELIGIBLE_EMPLOYEES,
  LIVE_STATUSES,
  MONTH_AGO_ISO,
  PATH_STATUSES,
  PATH_TYPES,
  PEOPLE_PHOTOS,
  SHORT_DEPT,
  TODAY_ISO,
  TREND_MONTHS,
  type CareerPath,
  type CareerUpdate,
  type CareerUpdateKind,
  type CriticalRole,
  type MappedEmployee,
  type PathAssignment,
  type PathStatus,
  type PathType,
} from "@/lib/data/orgCareer";
import { cn } from "@/lib/utils";

const FOOTER: [string, string] = ["People develop people. Together.", "Learn · Grow · Perform"];
const ALL_DEPTS = "All Departments";
const ALL_STATUSES = "All Statuses";
const ALL_TYPES = "All Path Types";
const MONTH_AGO = CAREER_NOW - 30 * DAY_MS;

const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const pctChange = (now: number, prev: number) => (prev ? Math.round(((now - prev) / prev) * 100) : 0);
const short = (d: string) => SHORT_DEPT[d] ?? d;
function fmtWhen(ms: number) {
  const age = CAREER_NOW - ms;
  if (age < 60_000) return "Just now";
  if (age < 3600_000) return `${Math.floor(age / 60_000)} min ago`;
  if (age < DAY_MS) return `${Math.floor(age / 3600_000)} hour${age >= 2 * 3600_000 ? "s" : ""} ago`;
  const d = Math.floor(age / DAY_MS);
  return `${d} day${d > 1 ? "s" : ""} ago`;
}

const TYPE_COLOR: Record<PathType, string> = { Leadership: "#2f7bf6", Technical: "#1fae6b", Operations: "#f6b23a", Sales: "#a159f2", Support: "#f2667a", Other: "#7cb5f7" };
const STATUS_PILL: Record<PathStatus, string> = {
  Active: "border-[#c6efd5] bg-[#eafaf0] text-[#15803d]",
  "In Progress": "border-[#cfe0fd] bg-[#eef4ff] text-[#1a5cff]",
  Planning: "border-[#fde3b0] bg-[#fff7e6] text-[#b45309]",
  "On Hold": "border-slate-200 bg-slate-50 text-slate-500",
};
const readinessBand = (v: number | null) => (v === null ? { label: "No Successor", pill: "bg-slate-100 text-slate-500", bar: "#cbd5e1" } : v >= 70 ? { label: "Good", pill: "bg-[#eafaf0] text-[#15803d]", bar: "#22b573" } : v >= 50 ? { label: "Moderate", pill: "bg-[#fff6e3] text-[#b45309]", bar: "#f6b23a" } : { label: "At Risk", pill: "bg-[#ffecee] text-[#c0263b]", bar: "#ef4444" });

type Modal =
  | { kind: "path"; id: string | null }
  | { kind: "view"; id: string }
  | { kind: "assign"; pathId?: string }
  | { kind: "delete"; ids: string[] }
  | { kind: "succession" }
  | { kind: "report" }
  | { kind: "gaps" }
  | { kind: "distribution" }
  | { kind: "updates" }
  | null;

export function OrgCareerScreen() {
  const { user } = useSession();
  const actor = user.name || "HR-L&D Manager";
  const [paths, setPaths, s1, r1] = usePlatformCollection<CareerPath>("org.careerPaths");
  const [employees, setEmployees, s2, r2] = usePlatformCollection<MappedEmployee>("org.mappedEmployees");
  const [assignments, setAssignments, s3, r3] = usePlatformCollection<PathAssignment>("org.pathAssignments");
  const [roles, setRoles, s4, r4] = usePlatformCollection<CriticalRole>("org.criticalRoles");
  const [updates, setUpdates, s5, r5] = usePlatformCollection<CareerUpdate>("org.careerUpdates");
  const status = combineStatus(s1, s2, s3, s4, s5);

  const [search, setSearch] = useState("");
  const [dept, setDept] = useState<string>(ALL_DEPTS);
  const [statusFilter, setStatusFilter] = useState<string>(ALL_STATUSES);
  const [type, setType] = useState<string>(ALL_TYPES);
  const [trendRange, setTrendRange] = useState("Last 6 Months");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [menu, setMenu] = useState<string | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => setPage(1), [search, dept, statusFilter, type, perPage]);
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

  const pathFilters = !!search.trim() || statusFilter !== ALL_STATUSES || type !== ALL_TYPES;
  const hasFilters = pathFilters || dept !== ALL_DEPTS;
  const resetFilters = () => {
    setSearch("");
    setDept(ALL_DEPTS);
    setStatusFilter(ALL_STATUSES);
    setType(ALL_TYPES);
  };

  // every widget is built from these paths
  const scoped = useMemo(() => {
    const q = search.trim().toLowerCase();
    return paths.filter((p) => (dept === ALL_DEPTS || p.department === dept) && (statusFilter === ALL_STATUSES || p.status === statusFilter) && (type === ALL_TYPES || p.type === type) && (!q || `${p.name} ${p.department} ${p.targetRole}`.toLowerCase().includes(q)));
  }, [paths, search, dept, statusFilter, type]);
  const scopedIds = useMemo(() => new Set(scoped.map((p) => p.id)), [scoped]);
  const scopedAssign = useMemo(() => assignments.filter((a) => scopedIds.has(a.pathId)), [assignments, scopedIds]);
  const empById = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);
  const scopedEmpIds = useMemo(() => new Set(scopedAssign.map((a) => a.employeeId)), [scopedAssign]);
  const scopedEmps = useMemo(() => [...scopedEmpIds].map((id) => empById.get(id)).filter((e): e is MappedEmployee => !!e), [scopedEmpIds, empById]);

  const stats = useMemo(() => {
    const m = new Map<string, { n: number; sum: number }>();
    assignments.forEach((a) => { const s = m.get(a.pathId) ?? { n: 0, sum: 0 }; s.n++; s.sum += a.progress; m.set(a.pathId, s); });
    return m;
  }, [assignments]);
  const statOf = (id: string) => { const s = stats.get(id); return { assigned: s?.n ?? 0, completion: s?.n ? Math.round(s.sum / s.n) : 0 }; };

  const scopedRoles = useMemo(() => {
    const depts = new Set(scoped.map((p) => p.department));
    return roles.filter((r) => (dept !== ALL_DEPTS ? r.department === dept : !pathFilters || depts.has(r.department)));
  }, [roles, scoped, dept, pathFilters]);

  const trend = useMemo(() => {
    const n = scopedAssign.length;
    const completion = n ? scopedAssign.reduce((s, a) => s + a.progress, 0) / n : null;
    const pathW = new Map<string, number>();
    scopedAssign.forEach((a) => pathW.set(a.pathId, (pathW.get(a.pathId) ?? 0) + 1));
    const delta = (m: number) => (n ? [...pathW.entries()].reduce((s, [pid, w]) => s + w * (paths.find((p) => p.id === pid)?.completionDelta[m] ?? 0), 0) / n : 0);
    const firstIn = new Map<string, string>();
    scopedAssign.forEach((a) => { const d = firstIn.get(a.employeeId); if (!d || a.assignedOn < d) firstIn.set(a.employeeId, a.assignedOn); });
    const eligible = Math.max(1, (ELIGIBLE_EMPLOYEES * scopedEmps.length) / Math.max(1, employees.length));
    return TREND_MONTHS.map((mo, m) => {
      const late = scopedEmps.filter((e) => e.lateStageOn && e.lateStageOn <= mo.end).length;
      const ready = scopedEmps.filter((e) => e.promotionReadyOn && e.promotionReadyOn <= mo.end).length;
      return {
        label: mo.label,
        completion: completion === null ? null : Math.max(0, m === 5 ? completion : completion + delta(m)),
        mapped: scopedEmps.length ? ([...firstIn.values()].filter((d) => d <= mo.end).length / eligible) * 100 : null,
        ready: late ? (ready / late) * 100 : null,
      };
    });
  }, [scopedAssign, scopedEmps, paths, employees.length]);

  const kpi = useMemo(() => {
    const live = scoped.filter((p) => LIVE_STATUSES.includes(p.status)).length;
    const prevLive = scoped.filter((p) => p.prevStatus && LIVE_STATUSES.includes(p.prevStatus)).length;
    const mapped = scopedEmpIds.size;
    const prevMapped = new Set(scopedAssign.filter((a) => a.assignedOn <= MONTH_AGO_ISO).map((a) => a.employeeId)).size;
    const covered = scopedRoles.filter((r) => r.successors.length && r.readiness !== null);
    const prevCovered = scopedRoles.filter((r) => r.prevCovered && r.prevReadiness !== null);
    const readiness = covered.length ? covered.reduce((s, r) => s + r.readiness!, 0) / covered.length : null;
    const prevReadiness = prevCovered.length ? prevCovered.reduce((s, r) => s + r.prevReadiness!, 0) / prevCovered.length : null;
    const ready = scopedEmps.filter((e) => e.promotionReadyOn).length;
    const prevReady = scopedEmps.filter((e) => e.promotionReadyOn && e.promotionReadyOn <= MONTH_AGO_ISO).length;
    return {
      total: scoped.length,
      totalTrend: pctChange(scoped.length, scoped.filter((p) => p.createdAt < MONTH_AGO).length),
      live,
      liveTrend: pctChange(live, prevLive),
      mapped,
      mappedTrend: pctChange(mapped, prevMapped),
      readiness: readiness === null ? null : Math.round(readiness),
      readinessTrend: readiness !== null && prevReadiness !== null ? Math.round(readiness) - Math.round(prevReadiness) : 0,
      covered: covered.length,
      coveredTrend: pctChange(covered.length, prevCovered.length),
      ready,
      readyTrend: pctChange(ready, prevReady),
    };
  }, [scoped, scopedEmpIds, scopedAssign, scopedRoles, scopedEmps]);

  const distribution = useMemo(() => PATH_TYPES.map((t) => ({ type: t, value: scoped.filter((p) => p.type === t).length, color: TYPE_COLOR[t] })), [scoped]);
  const feed = useMemo(() => {
    const depts = new Set(scoped.map((p) => p.department));
    return updates.filter((u) => (u.pathId ? scopedIds.has(u.pathId) : !pathFilters && (dept === ALL_DEPTS || depts.has(u.department) || u.department === dept))).sort((a, b) => b.at - a.at);
  }, [updates, scopedIds, scoped, pathFilters, dept]);

  const totalPages = Math.max(1, Math.ceil(scoped.length / perPage));
  const safePage = Math.min(page, totalPages);
  const pageRows = scoped.slice((safePage - 1) * perPage, safePage * perPage);

  /* ---------------- mutations ---------------- */

  const log = (text: string, detail: string, kind: CareerUpdateKind, pathId: string | null, department: string) =>
    setUpdates((list) => [{ id: uid("cu"), person: actor, text, detail, kind, pathId, department, at: Math.max(CAREER_NOW, ...list.map((u) => u.at)) + 60_000 }, ...list]);

  const setStatus = (ids: string[], next: PathStatus) => {
    const targets = paths.filter((p) => ids.includes(p.id) && p.status !== next);
    if (!targets.length) return setToast(`Already ${next.toLowerCase()}.`);
    setPaths((list) => list.map((p) => (targets.some((t) => t.id === p.id) ? { ...p, status: next } : p)));
    targets.forEach((p) => log(`set ${p.name}`, `to ${next}`, "status", p.id, p.department));
    setToast(`${targets.length} path${targets.length > 1 ? "s" : ""} set to ${next}.`);
  };
  const deletePaths = (ids: string[]) => {
    const targets = paths.filter((p) => ids.includes(p.id));
    setPaths((list) => list.filter((p) => !ids.includes(p.id)));
    setAssignments((list) => list.filter((a) => !ids.includes(a.pathId)));
    setSelected(new Set());
    targets.forEach((p) => log(`deleted ${p.name}`, `(${statOf(p.id).assigned} employees unassigned)`, "status", null, p.department));
    setToast(`${targets.length} path${targets.length > 1 ? "s" : ""} deleted.`);
  };
  const duplicate = (p: CareerPath) => {
    let name = `${p.name} (Copy)`;
    for (let n = 2; paths.some((x) => x.name === name); n++) name = `${p.name} (Copy ${n})`;
    const copy: CareerPath = { ...p, id: uid("cp"), name, status: "Planning", prevStatus: null, createdAt: CAREER_NOW, completionDelta: [0, 0, 0, 0, 0] };
    setPaths((list) => [copy, ...list]);
    log(`created ${name}`, `from ${p.name}`, "created", copy.id, p.department);
    setToast(`${name} created as a planning path.`);
  };
  const toggleReady = (e: MappedEmployee) => {
    const ready = !e.promotionReadyOn;
    setEmployees((list) => list.map((x) => (x.id === e.id ? { ...x, promotionReadyOn: ready ? TODAY_ISO : null, lateStageOn: x.lateStageOn ?? (ready ? TODAY_ISO : null) } : x)));
    log(ready ? `marked ${e.name}` : `removed ${e.name}`, ready ? "as promotion ready" : "from promotion ready", "ready", null, e.department);
    setToast(ready ? `${e.name} marked promotion ready.` : `${e.name} is no longer marked promotion ready.`);
  };
  const unassign = (a: PathAssignment) => {
    setAssignments((list) => list.filter((x) => x.id !== a.id));
    const e = empById.get(a.employeeId);
    setToast(`${e?.name ?? "Employee"} removed from the path.`);
  };
  const assign = (pathId: string, people: { id: string | null; name: string; department: string }[]) => {
    const p = paths.find((x) => x.id === pathId);
    if (!p) return;
    const already = new Set(assignments.filter((a) => a.pathId === pathId).map((a) => a.employeeId));
    const newEmps: MappedEmployee[] = [];
    const rows: PathAssignment[] = [];
    for (const person of people) {
      let id = person.id;
      if (!id) {
        const existing = employees.find((e) => e.name.toLowerCase() === person.name.toLowerCase());
        id = existing?.id ?? null;
        if (!id) { id = uid("me"); newEmps.push({ id, name: person.name, department: person.department, mappedOn: TODAY_ISO, lateStageOn: null, promotionReadyOn: null }); }
      }
      if (already.has(id)) continue;
      already.add(id);
      rows.push({ id: uid("pa"), employeeId: id, pathId, progress: 0, assignedOn: TODAY_ISO });
    }
    if (newEmps.length) setEmployees((list) => [...list, ...newEmps]);
    if (rows.length) {
      setAssignments((list) => [...list, ...rows]);
      log(`added ${rows.length} employee${rows.length > 1 ? "s" : ""}`, `to ${p.name}`, "assigned", p.id, p.department);
    }
    setToast(rows.length ? `${rows.length} employee${rows.length > 1 ? "s" : ""} added to ${p.name}.` : "Everyone selected is already on that path.");
  };
  const nominate = (r: CriticalRole, name: string) => {
    setRoles((list) => list.map((x) => (x.id === r.id ? { ...x, successors: [...x.successors, name], readiness: x.readiness ?? 40 } : x)));
    log(`nominated ${name}`, `as successor for ${r.role}`, "succession", null, r.department);
    setToast(`${name} nominated for ${r.role}.`);
  };
  const adjustReadiness = (r: CriticalRole, by: number) => setRoles((list) => list.map((x) => (x.id === r.id && x.readiness !== null ? { ...x, readiness: Math.max(0, Math.min(100, x.readiness + by)) } : x)));
  const removeSuccessor = (r: CriticalRole, name: string) => {
    const rest = r.successors.filter((s) => s !== name);
    setRoles((list) => list.map((x) => (x.id === r.id ? { ...x, successors: rest, readiness: rest.length ? x.readiness : null } : x)));
    setToast(`${name} removed as successor for ${r.role}.`);
  };
  const exportPaths = (rows: CareerPath[], name: string) => {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const csv = ["Path,Department,Target role,Type,Status,Employees,Completion", ...rows.map((p) => { const s = statOf(p.id); return [p.name, p.department, p.targetRole, p.type, p.status, s.assigned, `${s.completion}%`].map(esc).join(","); })].join("\n");
    download(csv, name);
    setToast(`Exported ${rows.length} path${rows.length === 1 ? "" : "s"}.`);
  };
  const download = (csv: string, name: string) => {
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const shell = (children: ReactNode) => (
    <AppShell screenLabel="Screen 18" sidebarFooter={FOOTER} showHeaderTitle={false} searchPlaceholder="Search for employees, courses, trainers, or anything...">
      {children}
    </AppShell>
  );

  if (status !== "ready") return shell(<PlatformDataState status={status} onRetry={() => { void r1(); void r2(); void r3(); void r4(); void r5(); }} />);

  const selectedIds = [...selected].filter((id) => paths.some((p) => p.id === id));
  const viewing = modal?.kind === "view" ? paths.find((p) => p.id === modal.id) : undefined;
  const chartRows = trendRange === "Last 3 Months" ? trend.slice(-3) : trend;

  return shell(
    <>
      <QuoteHero
        breadcrumb="Organization Admin / HR-L&D — Screen 18"
        title="Career Development Paths"
        description="Manage role-based growth paths, succession readiness, career progression frameworks, and employee development journeys across the organization."
        stats={[
          { icon: <Building2 className="h-4 w-4" />, label: "Acme Corp" },
          { icon: <Users className="h-4 w-4" />, label: "860 employees", href: "/employees" },
          { icon: <LayoutGrid className="h-4 w-4" />, label: "12 departments", href: "/departments" },
          { icon: <Target className="h-4 w-4" />, label: "Clear paths. Brighter futures." },
        ]}
        tagline={"Grow careers\ntoday for a\nstronger tomorrow."}
        backdrop="alpine"
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi icon={<Network className="h-6 w-6 text-[#1d4ed8]" strokeWidth={2.4} />} tone="bg-[#e9f1ff]" label="Total Career Paths" value={String(kpi.total)} trend={kpi.totalTrend} onClick={() => document.getElementById("career-directory")?.scrollIntoView({ behavior: "smooth", block: "start" })} />
        <Kpi icon={<FileText className="h-6 w-6 fill-[#1d4ed8] text-white" strokeWidth={1.6} />} tone="bg-[#e9f1ff]" label="Active Paths" value={String(kpi.live)} trend={kpi.liveTrend} onClick={() => setStatusFilter("Active")} />
        <Kpi icon={<Users className="h-6 w-6 fill-[#1d4ed8] text-[#1d4ed8]" />} tone="bg-[#e9f1ff]" label="Employees Mapped" value={String(kpi.mapped)} trend={kpi.mappedTrend} onClick={() => setModal({ kind: "assign" })} />
        <Kpi icon={<Target className="h-6 w-6 text-[#e11d48]" strokeWidth={2.6} />} tone="bg-[#fff1f1]" label="Readiness Rate" value={kpi.readiness === null ? "—" : `${kpi.readiness}%`} trend={kpi.readinessTrend} onClick={() => setModal({ kind: "report" })} />
        <Kpi icon={<ShieldCheck className="h-6 w-6 fill-[#22a06b] text-white" />} tone="bg-[#e2f6ee]" label="Critical Roles Covered" value={String(kpi.covered)} trend={kpi.coveredTrend} onClick={() => setModal({ kind: "succession" })} />
        <Kpi icon={<Star className="h-7 w-7 fill-[#f6b23a] text-[#f6b23a]" />} tone="bg-[#fff6e5]" label="Promotion Ready" value={String(kpi.ready)} trend={kpi.readyTrend} onClick={() => setModal({ kind: "report" })} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_370px]">
        {/* DIRECTORY */}
        <section id="career-directory" className="min-w-0 scroll-mt-20 rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <div className="flex flex-col gap-3 p-4 pb-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-[17px] font-bold text-[#0f2a6b]">Career Path Directory</h2>
                <p className="text-[12px] text-[#3b5998]">View and manage career paths, assigned employees, and progress across the organization.</p>
              </div>
              <button type="button" onClick={() => setModal({ kind: "path", id: null })} className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#1a5cff] px-4 text-[12.5px] font-medium text-white shadow-sm hover:bg-[#1450e6]"><Plus className="h-[18px] w-[18px]" strokeWidth={2.4} />Create Career Path</button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[160px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a5cff]" strokeWidth={2.4} />
                <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by path name, department..." className="h-9 w-full rounded-lg border border-slate-200 bg-[#f8fbff] pl-9 pr-3 text-[12.5px] placeholder:text-slate-500 focus:border-[#1a5cff] focus:outline-none" />
              </div>
              <Select value={dept} onChange={setDept} options={[ALL_DEPTS, ...CAREER_DEPARTMENTS]} label="Department" className="w-[150px]" />
              <Select value={statusFilter} onChange={setStatusFilter} options={[ALL_STATUSES, ...PATH_STATUSES]} label="Status" className="w-[130px]" />
              <Select value={type} onChange={setType} options={[ALL_TYPES, ...PATH_TYPES]} label="Path type" className="w-[140px]" />
              {hasFilters && <button type="button" onClick={resetFilters} className="h-9 rounded-lg bg-[#eef4ff] px-3 text-[12.5px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Reset</button>}
            </div>
            {selectedIds.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 rounded-lg bg-[#f5f8ff] px-3 py-2 text-[12px]">
                <span className="font-semibold text-[#0f1b3d]">{selectedIds.length} selected</span>
                <Small onClick={() => setStatus(selectedIds, "Active")} icon={<PlayCircle className="h-3.5 w-3.5" />}>Activate</Small>
                <Small onClick={() => setStatus(selectedIds, "On Hold")} icon={<PauseCircle className="h-3.5 w-3.5" />}>Put on hold</Small>
                <Small onClick={() => exportPaths(paths.filter((p) => selected.has(p.id)), "selected-career-paths")} icon={<Download className="h-3.5 w-3.5" />}>Export</Small>
                <Small onClick={() => setModal({ kind: "delete", ids: selectedIds })} icon={<Trash2 className="h-3.5 w-3.5" />}>Delete</Small>
                <button type="button" onClick={() => setSelected(new Set())} className="ml-auto text-slate-500 hover:text-slate-700">Clear</button>
              </div>
            )}
          </div>

          <div className="mx-4 overflow-x-auto rounded-lg border border-[#e3eaf5]">
            <table className="w-full min-w-[720px] text-[11px]">
              <thead>
                <tr className="whitespace-nowrap bg-[#eef4ff] text-left text-[11px] font-semibold text-[#0f2a6b]">
                  <th className="w-7 py-2.5 pl-3">
                    <input type="checkbox" aria-label="Select page" className="h-3.5 w-3.5 accent-[#1a5cff]" checked={pageRows.length > 0 && pageRows.every((p) => selected.has(p.id))}
                      onChange={() => { const all = pageRows.every((p) => selected.has(p.id)); setSelected((prev) => { const n = new Set(prev); pageRows.forEach((p) => (all ? n.delete(p.id) : n.add(p.id))); return n; }); }} />
                  </th>
                  <th className="px-2 py-2.5">Path Name</th>
                  <th className="px-1.5 py-2.5">Department / Function</th>
                  <th className="px-1.5 py-2.5">Target Role</th>
                  <th className="px-1.5 py-2.5 text-center">Employees Assigned</th>
                  <th className="px-1.5 py-2.5">Completion Rate</th>
                  <th className="px-1.5 py-2.5 text-center">Status</th>
                  <th className="px-1.5 py-2.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8eef7] text-[#1e3a6e]">
                {pageRows.map((p) => {
                  const s = statOf(p.id);
                  return (
                    <tr key={p.id} className={cn("hover:bg-[#f8fbff]", selected.has(p.id) && "bg-[#f5f8ff]")}>
                      <td className="py-2 pl-3"><input type="checkbox" aria-label={`Select ${p.name}`} className="h-3.5 w-3.5 accent-[#1a5cff]" checked={selected.has(p.id)} onChange={() => setSelected((prev) => { const n = new Set(prev); if (n.has(p.id)) n.delete(p.id); else n.add(p.id); return n; })} /></td>
                      <td className="px-2 py-2"><button type="button" onClick={() => setModal({ kind: "view", id: p.id })} className="text-left leading-snug text-[#1d4ed8] hover:underline">{p.name}</button></td>
                      <td className="px-1.5 py-2 leading-snug"><button type="button" onClick={() => setDept(p.department)} className="text-left hover:text-[#1a5cff]">{p.department}</button></td>
                      <td className="px-1.5 py-2 leading-snug">{p.targetRole}</td>
                      <td className="px-1.5 py-2 text-center">{s.assigned}</td>
                      <td className="px-1.5 py-2">{s.assigned ? <span className="flex items-center gap-1.5"><span className="h-[8px] w-[60px] overflow-hidden rounded-full bg-[#e6edf9]"><span className={cn("block h-full rounded-full", s.completion < 50 ? "bg-[#a159f2]" : "bg-[#2f6bf0]")} style={{ width: `${s.completion}%` }} /></span><span className="w-7 text-right">{s.completion}%</span></span> : <span className="text-slate-400">No employees yet</span>}</td>
                      <td className="px-1.5 py-2 text-center"><button type="button" onClick={() => setStatusFilter((x) => (x === p.status ? ALL_STATUSES : p.status))} className={cn("inline-flex min-w-[70px] justify-center whitespace-nowrap rounded-md border px-1.5 py-0.5 text-[10.5px] font-medium", STATUS_PILL[p.status])}>{p.status}</button></td>
                      <td className="px-1.5 py-2 text-center">
                        <div className="relative inline-block" data-menu={p.id}>
                          <button type="button" aria-label={`Actions for ${p.name}`} onClick={() => setMenu((m) => (m === p.id ? null : p.id))} className="rounded-md p-1 text-[#1a5cff] hover:bg-[#eef4ff]"><MoreHorizontal className="h-5 w-5" strokeWidth={2.6} /></button>
                          {menu === p.id && (
                            <div role="menu" className="absolute right-0 top-7 z-30 w-48 overflow-hidden rounded-xl border border-slate-100 bg-white py-1 text-left shadow-lg">
                              <MenuItem icon={<Eye className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "view", id: p.id }); }}>View employees</MenuItem>
                              <MenuItem icon={<UserPlus className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "assign", pathId: p.id }); }}>Assign employees</MenuItem>
                              <MenuItem icon={<Pencil className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "path", id: p.id }); }}>Edit</MenuItem>
                              {p.status !== "Active" && <MenuItem icon={<PlayCircle className="h-4 w-4" />} onClick={() => { setMenu(null); setStatus([p.id], "Active"); }}>Activate</MenuItem>}
                              {p.status !== "On Hold" && <MenuItem icon={<PauseCircle className="h-4 w-4" />} onClick={() => { setMenu(null); setStatus([p.id], "On Hold"); }}>Put on hold</MenuItem>}
                              <MenuItem icon={<Copy className="h-4 w-4" />} onClick={() => { setMenu(null); duplicate(p); }}>Duplicate</MenuItem>
                              <div className="my-1 border-t border-slate-100" />
                              <MenuItem danger icon={<Trash2 className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "delete", ids: [p.id] }); }}>Delete</MenuItem>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {!pageRows.length && <tr><td colSpan={8} className="px-4 py-10 text-center text-[12.5px] text-slate-500">No career paths match these filters. <button type="button" onClick={resetFilters} className="font-semibold text-[#1a5cff] hover:underline">Reset filters</button></td></tr>}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[11.5px] text-[#3b5998]">
            <span>Showing {scoped.length ? (safePage - 1) * perPage + 1 : 0}–{Math.min(safePage * perPage, scoped.length)} of {scoped.length} career path{scoped.length === 1 ? "" : "s"}</span>
            <Pages page={safePage} total={totalPages} onChange={setPage} />
            <label className="flex items-center gap-1.5">Show<Select value={String(perPage)} onChange={(v) => setPerPage(Number(v))} options={["10", "25", "50"]} label="Rows per page" className="w-[62px]" />per page</label>
          </div>
        </section>

        {/* RIGHT COLUMN */}
        <div className="flex min-w-0 flex-col gap-4">
          <Card title="Career Path Distribution" action="View Details" onAction={() => setModal({ kind: "distribution" })}>
            <div className="flex items-center gap-3 py-1">
              <TypeDonut rows={distribution} total={scoped.length} onSelect={(t) => setType((x) => (x === t ? ALL_TYPES : t))} />
              <ul className="min-w-0 flex-1 space-y-1.5">
                {distribution.map((r) => (
                  <li key={r.type}>
                    <button type="button" onClick={() => setType((x) => (x === r.type ? ALL_TYPES : r.type))} className={cn("flex w-full items-start gap-2 rounded-md px-1 py-0.5 text-left hover:bg-slate-50", type === r.type && "bg-[#eef4ff]")}>
                      <span className="mt-0.5 h-3.5 w-3.5 flex-none rounded-full" style={{ background: r.color }} />
                      <span className="leading-tight"><span className="block text-[11px] text-[#3b5998]">{r.type}</span><span className="block text-[12px] font-bold text-[#0f2a6b]">{scoped.length ? Math.round((r.value / scoped.length) * 100) : 0}% ({r.value})</span></span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </Card>
          <Card title="Recent Path Updates" action="View All" onAction={() => setModal({ kind: "updates" })}>
            {feed.length ? <ul className="divide-y divide-slate-100">{feed.slice(0, 5).map((u) => <UpdateRow key={u.id} u={u} />)}</ul> : <Empty>No updates for these paths.</Empty>}
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-[1.15fr_1.15fr_0.95fr]">
        <Card title="Succession Readiness" subtitle="Key roles and current succession readiness." action="View All" onAction={() => setModal({ kind: "succession" })}>
          <SuccessionTable rows={scopedRoles.slice(0, 5)} />
        </Card>
        <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="whitespace-nowrap text-[15px] font-bold text-[#0f2a6b]">Path Progress Trend</h2>
            <Select value={trendRange} onChange={setTrendRange} options={["Last 3 Months", "Last 6 Months"]} label="Trend range" className="w-[120px] flex-none [&_select]:text-[11.5px]" />
          </div>
          <TrendChart rows={chartRows} />
        </section>
        <Card title="Quick Actions">
          <div className="grid grid-cols-2 gap-2">
            <QuickTile icon={<Plus className="h-5 w-5 text-white" strokeWidth={2.6} />} tone="bg-[#1a5cff]" title="Create Career Path" sub="Build new role-based development path" onClick={() => setModal({ kind: "path", id: null })} />
            <QuickTile icon={<UserPlus className="h-6 w-6 text-[#1d4ed8]" strokeWidth={2.4} />} title="Assign Employees" sub="Map employees to career paths" onClick={() => setModal({ kind: "assign" })} />
            <QuickTile icon={<BarChart3 className="h-6 w-6 text-[#1d4ed8]" strokeWidth={3} />} title="View Readiness Report" sub="Analyze succession readiness" onClick={() => setModal({ kind: "report" })} />
            <QuickTile icon={<Search className="h-5 w-5 text-white" strokeWidth={2.8} />} tone="bg-[#1a5cff] rounded-full" title="Review Skill Gaps" sub="Identify gaps for target roles" onClick={() => setModal({ kind: "gaps" })} />
          </div>
        </Card>
      </div>

      {/* ---------------- modals ---------------- */}

      {viewing && (() => {
        const list = assignments.filter((a) => a.pathId === viewing.id).map((a) => ({ a, e: empById.get(a.employeeId) })).filter((x): x is { a: PathAssignment; e: MappedEmployee } => !!x.e).sort((x, y) => y.a.progress - x.a.progress);
        const s = statOf(viewing.id);
        return (
          <ModalShell title={viewing.name} subtitle={`${viewing.department} → ${viewing.targetRole} · ${viewing.type} · ${viewing.status}`} onClose={() => setModal(null)}>
            <p className="mb-2 text-[12px] text-slate-600">{s.assigned} employees · {s.completion}% average completion · {list.filter((x) => x.e.promotionReadyOn).length} promotion ready</p>
            <ul className="max-h-[48vh] divide-y divide-slate-100 overflow-y-auto">
              {list.map(({ a, e }) => (
                <li key={a.id} className="flex items-center gap-2.5 py-1.5">
                  <PersonAvatar name={e.name} size={26} />
                  <span className="min-w-0 flex-1 text-[12px] text-[#0f2a6b]">{e.name}<span className="block text-[10.5px] text-slate-500">since {a.assignedOn}{e.lateStageOn ? " · final stage" : ""}</span></span>
                  <span className="flex w-[90px] items-center gap-1.5 text-[11px] text-slate-600"><span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100"><span className="block h-full bg-[#2f6bf0]" style={{ width: `${a.progress}%` }} /></span>{a.progress}%</span>
                  <button type="button" onClick={() => toggleReady(e)} className={cn("rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold", e.promotionReadyOn ? "bg-[#fff6e5] text-[#b45309]" : "bg-slate-100 text-slate-500 hover:bg-slate-200")} title="Toggle promotion ready">{e.promotionReadyOn ? "★ Ready" : "Mark ready"}</button>
                  <button type="button" onClick={() => unassign(a)} aria-label={`Remove ${e.name}`} className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><XCircle className="h-4 w-4" /></button>
                </li>
              ))}
              {!list.length && <Empty>No employees on this path yet.</Empty>}
            </ul>
            <Footer><PrimaryButton onClick={() => setModal({ kind: "assign", pathId: viewing.id })}><UserPlus className="h-3.5 w-3.5" />Assign employees</PrimaryButton></Footer>
          </ModalShell>
        );
      })()}

      {modal?.kind === "path" && (
        <PathForm existing={modal.id ? paths.find((p) => p.id === modal.id) : undefined} names={paths.map((p) => p.name)} onClose={() => setModal(null)} onSave={(draft, id) => {
          if (id) {
            setPaths((list) => list.map((p) => (p.id === id ? { ...p, ...draft } : p)));
            log(`updated ${draft.name}`, "path details", "updated", id, draft.department!);
            setToast(`${draft.name} updated.`);
          } else {
            const p: CareerPath = { id: uid("cp"), name: draft.name!, department: draft.department!, targetRole: draft.targetRole!, type: draft.type!, status: draft.status!, prevStatus: null, createdAt: CAREER_NOW, completionDelta: [0, 0, 0, 0, 0] };
            setPaths((list) => [p, ...list]);
            log("created a new path", `for ${p.targetRole}`, "created", p.id, p.department);
            setToast(`${p.name} created.`);
          }
          setModal(null);
        }} />
      )}

      {modal?.kind === "assign" && <AssignModal paths={paths} employees={employees} assignments={assignments} initialPath={modal.pathId} onClose={() => setModal(null)} onAssign={(pid, people) => { assign(pid, people); setModal(null); }} />}

      {modal?.kind === "delete" && (
        <ModalShell title={modal.ids.length > 1 ? `Delete ${modal.ids.length} career paths?` : "Delete career path?"} onClose={() => setModal(null)}>
          <p className="text-sm text-slate-600">{paths.filter((p) => modal.ids.includes(p.id)).map((p) => `${p.name} (${statOf(p.id).assigned} employees)`).join(", ")} will be removed and the employees unassigned. Put it on hold instead to keep progress.</p>
          <Footer>
            <button type="button" onClick={() => setModal(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
            <button type="button" onClick={() => { deletePaths(modal.ids); setModal(null); }} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"><Trash2 className="h-3.5 w-3.5" />Delete</button>
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "succession" && (
        <SuccessionModal roles={scopedRoles} candidates={scopedEmps.filter((e) => e.promotionReadyOn).map((e) => e.name)} onClose={() => setModal(null)} onNominate={nominate} onAdjust={adjustReadiness} onRemove={removeSuccessor} />
      )}

      {modal?.kind === "report" && (
        <ModalShell title="Readiness report" subtitle={`${kpi.readiness ?? "—"}% succession readiness · ${kpi.covered} of ${scopedRoles.length} critical roles covered · ${kpi.ready} promotion ready`} onClose={() => setModal(null)}>
          <div className="max-h-[30vh] overflow-y-auto"><SuccessionTable rows={scopedRoles} /></div>
          <p className="mb-1 mt-4 text-[12px] font-semibold text-[#0f2a6b]">Promotion ready ({kpi.ready})</p>
          <div className="flex max-h-[18vh] flex-wrap gap-1.5 overflow-y-auto">{scopedEmps.filter((e) => e.promotionReadyOn).sort((a, b) => b.promotionReadyOn!.localeCompare(a.promotionReadyOn!)).map((e) => <span key={e.id} className="rounded-full bg-[#fff6e5] px-2 py-0.5 text-[11px] text-[#9a5b06]" title={`Ready since ${e.promotionReadyOn}`}>★ {e.name}</span>)}</div>
          <Footer><PrimaryButton onClick={() => {
            const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
            download(["Role,Department,Readiness,Successors", ...scopedRoles.map((r) => [r.role, r.department, r.readiness ?? "", r.successors.join("; ")].map(esc).join(",")), "", "Promotion ready,Department,Since", ...scopedEmps.filter((e) => e.promotionReadyOn).map((e) => [e.name, e.department, e.promotionReadyOn!].map(esc).join(","))].join("\n"), "readiness-report");
            setToast("Readiness report downloaded.");
          }}><Download className="h-3.5 w-3.5" />Export report</PrimaryButton></Footer>
        </ModalShell>
      )}

      {modal?.kind === "gaps" && (
        <ModalShell title="Skill gaps for target roles" subtitle="Employees below 40% progress on live paths" onClose={() => setModal(null)}>
          <ul className="max-h-[55vh] divide-y divide-slate-100 overflow-y-auto">
            {scoped.filter((p) => LIVE_STATUSES.includes(p.status)).map((p) => ({ p, behind: assignments.filter((a) => a.pathId === p.id && a.progress < 40).length, total: statOf(p.id).assigned })).filter((x) => x.total).sort((a, b) => b.behind / b.total - a.behind / a.total).map(({ p, behind, total }) => (
              <li key={p.id} className="flex items-center gap-3 py-2">
                <span className="min-w-0 flex-1 leading-snug"><span className="block text-[12.5px] font-semibold text-[#0f2a6b]">{p.name}</span><span className="block text-[11px] text-slate-500">→ {p.targetRole} · {behind} of {total} behind</span></span>
                <span className="flex w-[80px] items-center gap-1.5 text-[11px] text-slate-600"><span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100"><span className="block h-full bg-[#ef4444]" style={{ width: `${(behind / total) * 100}%` }} /></span>{Math.round((behind / total) * 100)}%</span>
                <button type="button" disabled={!behind} onClick={() => { log(`nudged ${behind} employees`, `on ${p.name}`, "updated", p.id, p.department); setToast(`Nudge sent to ${behind} employees on ${p.name}.`); }} className="rounded-md bg-[#eef4ff] px-2 py-1 text-[11px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff] disabled:opacity-40"><Send className="mr-1 inline h-3 w-3" />Nudge</button>
              </li>
            ))}
          </ul>
          <Footer><Link href="/skills" className="inline-flex items-center gap-1.5 rounded-lg bg-[#1a5cff] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1450e6]">Open Skills &amp; Competencies<ChevronRight className="h-3.5 w-3.5" /></Link></Footer>
        </ModalShell>
      )}

      {modal?.kind === "distribution" && (
        <ModalShell title="Career paths by type" subtitle={`${scoped.length} paths`} onClose={() => setModal(null)}>
          <ul className="space-y-3">
            {distribution.map((r) => (
              <li key={r.type}>
                <button type="button" onClick={() => { setType(r.type); setModal(null); }} className="w-full text-left">
                  <div className="mb-1 flex justify-between text-[12.5px]"><span className="font-medium text-[#0f1b3d]">{r.type}</span><span className="text-slate-500">{r.value} paths · {scoped.filter((p) => p.type === r.type).reduce((s, p) => s + statOf(p.id).assigned, 0)} assignments</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${scoped.length ? (r.value / scoped.length) * 100 : 0}%`, background: r.color }} /></div>
                  <p className="mt-1 text-[11px] text-slate-500">{scoped.filter((p) => p.type === r.type).map((p) => p.name).join(", ") || "None"}</p>
                </button>
              </li>
            ))}
          </ul>
        </ModalShell>
      )}

      {modal?.kind === "updates" && (
        <ModalShell title="Recent path updates" subtitle={`${feed.length} updates`} onClose={() => setModal(null)}>
          <ul className="max-h-[58vh] divide-y divide-slate-100 overflow-y-auto">{feed.map((u) => <UpdateRow key={u.id} u={u} />)}</ul>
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

function Kpi({ icon, tone, label, value, trend, onClick }: { icon: ReactNode; tone: string; label: string; value: string; trend: number; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-2.5 rounded-2xl border border-[#e3ebf8] bg-white px-3 py-3 text-left shadow-[0_2px_8px_rgba(26,92,255,0.05)] transition-all hover:border-[#bfd6fd] hover:shadow-md">
      <span className={cn("flex h-10 w-10 flex-none items-center justify-center rounded-xl", tone)}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[10.5px] font-medium leading-tight text-[#1d3a8a]">{label}</span>
        <span className="mt-1 block whitespace-nowrap text-[24px] font-extrabold leading-none tracking-tight text-[#1d40d8]">{value}</span>
        <span className={cn("mt-1.5 flex items-center gap-1 whitespace-nowrap text-[10px] leading-tight", trend >= 0 ? "text-[#16a34a]" : "text-[#e11d48]")}>
          <svg viewBox="0 0 12 12" className={cn("h-3 w-3", trend < 0 && "rotate-180")} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 10.5V1.8M2.5 5.2 6 1.6l3.5 3.6" /></svg>
          <span>{Math.abs(trend)}%<span className="text-[#3b5998]"> vs. last month</span></span>
        </span>
      </span>
    </button>
  );
}

function Card({ title, subtitle, action, onAction, children }: { title: string; subtitle?: string; action?: string; onAction?: () => void; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0"><h2 className="whitespace-nowrap text-[15px] font-bold text-[#0f2a6b]">{title}</h2>{subtitle && <p className="text-[11px] text-[#3b5998]">{subtitle}</p>}</div>
        {action && <button type="button" onClick={onAction} className="flex-none text-[12px] font-medium text-[#1a5cff] hover:underline">{action}</button>}
      </div>
      {children}
    </section>
  );
}

function TypeDonut({ rows, total, onSelect }: { rows: { type: PathType; value: number; color: string }[]; total: number; onSelect: (t: PathType) => void }) {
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
          const el = <circle key={x.type} cx="65" cy="65" r={r} fill="none" stroke={x.color} strokeWidth="20" strokeDasharray={`${Math.max(len - 1.4, 0.5)} ${c}`} strokeDashoffset={-offset} className="cursor-pointer" onClick={() => onSelect(x.type)}><title>{`${x.type}: ${x.value}`}</title></circle>;
          offset += len;
          return el;
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[30px] font-extrabold leading-none text-[#1d3a8a]">{total}</span>
        <span className="mt-1 text-[12.5px] font-semibold text-[#1d3a8a]">Career Paths</span>
      </div>
    </div>
  );
}

function UpdateRow({ u }: { u: CareerUpdate }) {
  return (
    <li className="flex items-center gap-2.5 py-2">
      <PersonAvatar name={u.person} url={PEOPLE_PHOTOS[u.person]} size={32} />
      <span className="min-w-0 flex-1 text-[11.5px] leading-snug text-[#1e3a6e]">
        <b className="font-semibold text-[#0f2a6b]">{u.person}</b> {u.text}
        {u.detail && <span className="block text-[11px] text-[#3b5998]">{u.detail}</span>}
      </span>
      <span className="flex-none whitespace-nowrap text-[10.5px] text-[#3b5998]">{fmtWhen(u.at)}</span>
    </li>
  );
}

function SuccessionTable({ rows }: { rows: CriticalRole[] }) {
  return (
    <table className="w-full text-[11px]">
      <thead><tr className="bg-[#eef4ff] text-left text-[10.5px] font-semibold text-[#0f2a6b]"><th className="rounded-l-md px-2 py-2">Role</th><th className="px-1 py-2">Department</th><th className="px-1 py-2">Readiness</th><th className="rounded-r-md px-1 py-2">Status</th></tr></thead>
      <tbody className="divide-y divide-slate-100 text-[#1e3a6e]">
        {rows.map((r) => {
          const b = readinessBand(r.readiness);
          return (
            <tr key={r.id} title={r.successors.length ? `Successors: ${r.successors.join(", ")}` : "No successor identified"}>
              <td className="px-2 py-1.5 leading-snug text-[#1d4ed8]">{r.role}</td>
              <td className="px-1 py-1.5 leading-snug">{short(r.department)}</td>
              <td className="px-1 py-1.5">{r.readiness === null ? <span className="text-slate-400">—</span> : <span className="flex items-center gap-1.5"><span className="h-[8px] w-[52px] overflow-hidden rounded-full bg-[#e6edf9]"><span className="block h-full rounded-full" style={{ width: `${r.readiness}%`, background: b.bar }} /></span>{r.readiness}%</span>}</td>
              <td className="px-1 py-1.5"><span className={cn("inline-block whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-medium", b.pill)}>{b.label}</span></td>
            </tr>
          );
        })}
        {!rows.length && <tr><td colSpan={4} className="px-2 py-6 text-center text-slate-500">No critical roles in this view.</td></tr>}
      </tbody>
    </table>
  );
}

/** three lines on a 0–100% axis; each line's latest value sits in a badge */
function TrendChart({ rows }: { rows: { label: string; completion: number | null; mapped: number | null; ready: number | null }[] }) {
  const W = 300;
  const H = 190;
  const L = 26;
  const R = 38;
  const T = 10;
  const B = 22;
  const plotH = H - T - B;
  const x = (i: number) => L + 8 + (rows.length > 1 ? (i * (W - L - R - 16)) / (rows.length - 1) : 0);
  const y = (v: number) => T + plotH - (Math.min(100, Math.max(0, v)) / 100) * plotH;
  const series = [
    { key: "completion" as const, color: "#2563eb", label: "Completion Rate" },
    { key: "mapped" as const, color: "#16a37a", label: "Employees Mapped" },
    { key: "ready" as const, color: "#9b5cf0", label: "Promotion Ready" },
  ];
  const empty = rows.every((r) => r.completion === null && r.mapped === null && r.ready === null);
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Path progress trend">
        {[0, 20, 40, 60, 80, 100].map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R + 4} y1={y(t)} y2={y(t)} stroke="#edf2fa" />
            <text x={L - 6} y={y(t) + 3.5} textAnchor="end" fontSize="9.5" fill="#2f4fa8">{t}</text>
          </g>
        ))}
        {rows.map((r, i) => <text key={r.label} x={x(i)} y={H - 6} textAnchor="middle" fontSize="10" fill="#2f4fa8">{r.label}</text>)}
        {series.map(({ key, color, label }) => {
          const pts = rows.map((r, i) => (r[key] === null ? null : { x: x(i), y: y(r[key]!), v: r[key]! })).filter((p): p is { x: number; y: number; v: number } => p !== null);
          if (!pts.length) return null;
          const last = pts[pts.length - 1];
          const txt = `${Math.round(last.v)}%`;
          return (
            <g key={key}>
              <path d={pts.map((p, k) => `${k ? "L" : "M"}${p.x},${p.y}`).join(" ")} fill="none" stroke={color} strokeWidth="2.2" strokeLinejoin="round" />
              {pts.map((p) => <circle key={p.x} cx={p.x} cy={p.y} r="3.2" fill={color}><title>{`${label}: ${Math.round(p.v)}%`}</title></circle>)}
              <rect x={last.x + 6} y={last.y - 7.5} width={txt.length * 6 + 8} height="15" rx="3" fill={color} />
              <text x={last.x + 10} y={last.y + 3.5} fontSize="9.5" fontWeight="700" fill="#fff">{txt}</text>
            </g>
          );
        })}
        {empty && <text x={(L + W - R) / 2} y={T + plotH / 2} textAnchor="middle" fontSize="11" fill="#94a3b8">No employees in this view</text>}
      </svg>
      <div className="mt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] text-[#2f4fa8]">
        {series.map((s) => <span key={s.key} className="flex items-center gap-1.5 whitespace-nowrap"><span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />{s.label}</span>)}
      </div>
    </div>
  );
}

function QuickTile({ icon, title, sub, onClick, tone }: { icon: ReactNode; title: string; sub: string; onClick: () => void; tone?: string }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-2 rounded-xl border border-[#dbe6fb] bg-white px-2 py-2.5 text-left transition hover:border-[#bfd6fd] hover:bg-[#f5f8ff]">
      <span className={cn("flex h-8 w-8 flex-none items-center justify-center rounded-lg", tone)}>{icon}</span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block text-[11.5px] font-semibold text-[#0f2a6b]">{title}</span>
        <span className="mt-0.5 block text-[9.5px] text-[#3b5998]">{sub}</span>
      </span>
    </button>
  );
}

const inputCls = "h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none";
function SelectField({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: readonly string[] }) {
  return <span className="relative block"><select value={value} onChange={(e) => onChange(e.target.value)} className={inputCls}>{options.map((o) => <option key={o}>{o}</option>)}</select><ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" /></span>;
}

function PathForm({ existing, names, onClose, onSave }: { existing?: CareerPath; names: string[]; onClose: () => void; onSave: (draft: Partial<CareerPath>, id: string | null) => void }) {
  const [name, setName] = useState(existing?.name ?? "");
  const [department, setDepartment] = useState(existing?.department ?? CAREER_DEPARTMENTS[0]);
  const [targetRole, setTargetRole] = useState(existing?.targetRole ?? "");
  const [type, setType] = useState<PathType>(existing?.type ?? "Leadership");
  const [status, setStatus] = useState<PathStatus>(existing?.status ?? "Planning");
  const [error, setError] = useState<string | null>(null);
  return (
    <ModalShell title={existing ? "Edit career path" : "Create career path"} subtitle="A role-based route from today's role to a target role" onClose={onClose}>
      <form onSubmit={(e) => {
        e.preventDefault();
        const n = name.trim();
        if (!n) return setError("Name the path.");
        if (names.some((x) => x.toLowerCase() === n.toLowerCase() && x !== existing?.name)) return setError("A path with this name already exists.");
        if (!targetRole.trim()) return setError("Enter the target role.");
        onSave({ name: n, department, targetRole: targetRole.trim(), type, status }, existing?.id ?? null);
      }} className="grid grid-cols-2 gap-3 text-xs font-medium text-slate-600">
        <label className="col-span-2 flex flex-col gap-1">Path name<input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Analytics Leadership" className={inputCls} /></label>
        <label className="flex flex-col gap-1">Department / Function<SelectField value={department} onChange={setDepartment} options={CAREER_DEPARTMENTS} /></label>
        <label className="flex flex-col gap-1">Target role<input value={targetRole} onChange={(e) => setTargetRole(e.target.value)} placeholder="e.g. Analytics Manager" className={inputCls} /></label>
        <label className="flex flex-col gap-1">Path type<SelectField value={type} onChange={(v) => setType(v as PathType)} options={PATH_TYPES} /></label>
        <label className="flex flex-col gap-1">Status<SelectField value={status} onChange={(v) => setStatus(v as PathStatus)} options={PATH_STATUSES} /></label>
        {error && <p className="col-span-2 text-[11.5px] text-rose-600">{error}</p>}
        <div className="col-span-2 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
          <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-[#1a5cff] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1450e6]">{existing ? <Pencil className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}{existing ? "Save" : "Create path"}</button>
        </div>
      </form>
    </ModalShell>
  );
}

function AssignModal({ paths, employees, assignments, initialPath, onClose, onAssign }: { paths: CareerPath[]; employees: MappedEmployee[]; assignments: PathAssignment[]; initialPath?: string; onClose: () => void; onAssign: (pathId: string, people: { id: string | null; name: string; department: string }[]) => void }) {
  const [pathId, setPathId] = useState(initialPath ?? paths[0]?.id ?? "");
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<{ id: string | null; name: string; department: string }[]>([]);
  const path = paths.find((p) => p.id === pathId);
  const onIt = useMemo(() => new Set(assignments.filter((a) => a.pathId === pathId).map((a) => a.employeeId)), [assignments, pathId]);
  const matches = useMemo(() => (q.trim().length < 2 ? [] : employees.filter((e) => e.name.toLowerCase().includes(q.trim().toLowerCase()) && !onIt.has(e.id) && !picked.some((p) => p.id === e.id)).slice(0, 8)), [employees, q, onIt, picked]);
  const exact = employees.some((e) => e.name.toLowerCase() === q.trim().toLowerCase());
  return (
    <ModalShell title="Assign employees" subtitle={path ? `${path.name} → ${path.targetRole} · ${onIt.size} already assigned` : "Pick a path"} onClose={onClose}>
      <div className="flex flex-col gap-3 text-xs font-medium text-slate-600">
        <label className="flex flex-col gap-1">Career path<span className="relative block"><select value={pathId} onChange={(e) => { setPathId(e.target.value); setPicked([]); }} className={inputCls}>{paths.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.department})</option>)}</select><ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" /></span></label>
        <label className="relative flex flex-col gap-1">Find employees
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type a name..." className={inputCls} />
          {(matches.length > 0 || (q.trim().length >= 3 && !exact)) && (
            <ul className="absolute left-0 right-0 top-[58px] z-10 max-h-44 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg">
              {matches.map((e) => <li key={e.id}><button type="button" onClick={() => { setPicked((s) => [...s, { id: e.id, name: e.name, department: e.department }]); setQ(""); }} className="w-full px-2.5 py-1.5 text-left text-[12px] hover:bg-slate-50">{e.name} <span className="text-slate-400">· {e.department}</span></button></li>)}
              {q.trim().length >= 3 && !exact && <li><button type="button" onClick={() => { setPicked((s) => [...s, { id: null, name: q.trim(), department: path?.department ?? CAREER_DEPARTMENTS[0] }]); setQ(""); }} className="w-full px-2.5 py-1.5 text-left text-[12px] text-[#1a5cff] hover:bg-slate-50">+ Add “{q.trim()}” as a new employee</button></li>}
            </ul>
          )}
        </label>
        {picked.length > 0 && <div className="flex flex-wrap gap-1.5">{picked.map((p) => <span key={p.name} className="inline-flex items-center gap-1 rounded-full bg-[#eef4ff] py-0.5 pl-2 pr-1 text-[11px] text-[#1a5cff]">{p.name}<button type="button" aria-label={`Remove ${p.name}`} onClick={() => setPicked((s) => s.filter((x) => x.name !== p.name))} className="rounded-full px-1 hover:bg-[#dbe7ff]">×</button></span>)}</div>}
      </div>
      <Footer>
        <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
        <PrimaryButton disabled={!picked.length || !path} onClick={() => onAssign(pathId, picked)}><UserPlus className="h-3.5 w-3.5" />Assign {picked.length || ""}</PrimaryButton>
      </Footer>
    </ModalShell>
  );
}

function SuccessionModal({ roles, candidates, onClose, onNominate, onAdjust, onRemove }: { roles: CriticalRole[]; candidates: string[]; onClose: () => void; onNominate: (r: CriticalRole, name: string) => void; onAdjust: (r: CriticalRole, by: number) => void; onRemove: (r: CriticalRole, name: string) => void }) {
  const [nominating, setNominating] = useState<string | null>(null);
  const [name, setName] = useState("");
  return (
    <ModalShell title="Succession readiness" subtitle={`${roles.filter((r) => r.successors.length).length} of ${roles.length} critical roles have a successor`} onClose={onClose}>
      <ul className="max-h-[60vh] divide-y divide-slate-100 overflow-y-auto">
        {roles.map((r) => {
          const b = readinessBand(r.readiness);
          return (
            <li key={r.id} className="py-2">
              <div className="flex items-center gap-2">
                <span className="min-w-0 flex-1 leading-snug"><span className="block text-[12.5px] font-semibold text-[#0f2a6b]">{r.role}</span><span className="block text-[11px] text-slate-500">{r.department}</span></span>
                {r.readiness !== null && <span className="flex items-center gap-1"><button type="button" onClick={() => onAdjust(r, -5)} className="h-6 w-6 rounded border border-slate-200 text-slate-600 hover:bg-slate-50" aria-label="Lower readiness">−</button><span className="w-9 text-center text-[12px] font-semibold text-[#0f2a6b]">{r.readiness}%</span><button type="button" onClick={() => onAdjust(r, 5)} className="h-6 w-6 rounded border border-slate-200 text-slate-600 hover:bg-slate-50" aria-label="Raise readiness">+</button></span>}
                <span className={cn("w-[84px] rounded px-1.5 py-0.5 text-center text-[10.5px] font-medium", b.pill)}>{b.label}</span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                {r.successors.map((s) => <span key={s} className="inline-flex items-center gap-1 rounded-full bg-slate-100 py-0.5 pl-2 pr-1 text-[11px] text-slate-600">{s}<button type="button" aria-label={`Remove ${s}`} onClick={() => onRemove(r, s)} className="rounded-full px-1 hover:bg-slate-200">×</button></span>)}
                {nominating === r.id ? (
                  <span className="flex items-center gap-1">
                    <input autoFocus list="succession-candidates" value={name} onChange={(e) => setName(e.target.value)} placeholder="Successor name" className="h-7 w-40 rounded border border-slate-200 px-2 text-[11.5px] focus:border-[#1a5cff] focus:outline-none" />
                    <datalist id="succession-candidates">{candidates.map((c) => <option key={c} value={c} />)}</datalist>
                    <button type="button" disabled={name.trim().length < 3} onClick={() => { onNominate(r, name.trim()); setNominating(null); setName(""); }} className="rounded bg-[#1a5cff] px-2 py-1 text-[11px] font-semibold text-white disabled:opacity-40">Add</button>
                  </span>
                ) : <button type="button" onClick={() => { setNominating(r.id); setName(""); }} className="text-[11px] font-semibold text-[#1a5cff] hover:underline">+ Nominate successor</button>}
              </div>
            </li>
          );
        })}
      </ul>
    </ModalShell>
  );
}
