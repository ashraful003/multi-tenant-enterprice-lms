"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Building2,
  CheckCircle2,
  Download,
  Eye,
  Globe,
  GraduationCap,
  LayoutGrid,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Target,
  Trash2,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import { BigDonut, Detail, Empty, Footer, FormModal, Initials, KpiTile, MenuItem, ModalShell, OrgHero, Pages, Panel, PrimaryButton, Quick, Select, Small, SortHead, TrendText } from "@/components/org-admin/ui";
import { combineStatus, usePlatformCollection } from "@/lib/usePlatformCollection";
import {
  DEPT_MONTH_START,
  DEPT_NOW,
  HEAD_CANDIDATES,
  type DeptCompliance,
  type DeptUpdateIcon,
  type OrgDepartmentRecord,
  type OrgDepartmentUpdate,
} from "@/lib/data/orgDepartments";
import { cn } from "@/lib/utils";

const ALL_STATUSES = "All Statuses";
const ALL_DEPTS = "All Departments";
const VACANT = "— Vacant —";
const FOOTER: [string, string] = ["People develop people. Together.", "Learn · Grow · Perform"];

const fmt = (n: number) => n.toLocaleString("en-US");
const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);
const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const weighted = (rows: OrgDepartmentRecord[], key: "completion" | "prevCompletion") => {
  const total = rows.reduce((s, d) => s + d.employees, 0);
  return total ? rows.reduce((s, d) => s + d[key] * d.employees, 0) / total : 0;
};

function ago(ms: number) {
  const h = Math.floor(Math.max(0, DEPT_NOW - ms) / 3600_000);
  if (h < 1) return "Just now";
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return d < 7 ? `${d}d ago` : `${Math.floor(d / 7)}w ago`;
}

/** donut palette in the design's order; the remainder is grouped as "Others" */
const PALETTE = ["#3b82f6", "#34d399", "#f59e0b", "#ef4444", "#2563eb", "#8b5cf6", "#f97316", "#a78bfa"];
const OTHERS_COLOR = "#cbd5e1";
const DEPT_TONES = ["bg-blue-100 text-blue-700", "bg-emerald-100 text-emerald-700", "bg-amber-100 text-amber-700", "bg-rose-100 text-rose-700", "bg-violet-100 text-violet-700", "bg-sky-100 text-sky-700", "bg-orange-100 text-orange-700", "bg-teal-100 text-teal-700"];

const UPDATE_ICON: Record<DeptUpdateIcon, { icon: ReactNode; tone: string }> = {
  course: { icon: <GraduationCap className="h-4 w-4" />, tone: "bg-emerald-50 text-emerald-600" },
  plan: { icon: <Users className="h-4 w-4" />, tone: "bg-violet-50 text-violet-600" },
  chart: { icon: <BarChart3 className="h-4 w-4" />, tone: "bg-emerald-50 text-emerald-600" },
  alert: { icon: <AlertTriangle className="h-4 w-4" />, tone: "bg-amber-50 text-amber-500" },
  people: { icon: <Users className="h-4 w-4" />, tone: "bg-blue-50 text-blue-600" },
};

type SortKey = "name" | "head" | "employees" | "activeLearners" | "completion" | "compliance";

type Modal =
  | { kind: "view"; id: string }
  | { kind: "form"; id: string | null }
  | { kind: "assignHead"; id?: string }
  | { kind: "plan"; id?: string }
  | { kind: "delete"; ids: string[] }
  | { kind: "updates" }
  | { kind: "progress" }
  | { kind: "distribution" }
  | null;

export function OrgDepartmentsScreen() {
  const [depts, setDepts, deptStatus, reloadDepts] = usePlatformCollection<OrgDepartmentRecord>("org.departmentDirectory");
  const [updates, setUpdates, updStatus, reloadUpdates] = usePlatformCollection<OrgDepartmentUpdate>("org.departmentUpdates");
  const status = combineStatus(deptStatus, updStatus);

  const [search, setSearch] = useState("");
  const [compliance, setCompliance] = useState<string>(ALL_STATUSES);
  const [deptFilter, setDeptFilter] = useState<string>(ALL_DEPTS);
  const [headsOnly, setHeadsOnly] = useState(false);
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" } | null>(null);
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
  useEffect(() => setPage(1), [search, compliance, deptFilter, headsOnly, sort, perPage]);
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => !(e.target as HTMLElement).closest(`[data-menu="${menu}"]`) && setMenu(null);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  const hasFilters = !!search.trim() || compliance !== ALL_STATUSES || deptFilter !== ALL_DEPTS || headsOnly;
  const resetFilters = () => {
    setSearch("");
    setCompliance(ALL_STATUSES);
    setDeptFilter(ALL_DEPTS);
    setHeadsOnly(false);
  };
  const scrollToTable = () => tableRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  // every widget on the screen is built from this filtered list
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return depts.filter(
      (d) =>
        (compliance === ALL_STATUSES || d.compliance === compliance) &&
        (deptFilter === ALL_DEPTS || d.name === deptFilter) &&
        (!headsOnly || !!d.head) &&
        (!q || [d.name, d.head ?? "", d.description].some((v) => v.toLowerCase().includes(q))),
    );
  }, [depts, search, compliance, deptFilter, headsOnly]);

  const sorted = useMemo(() => {
    if (!sort) return filtered;
    const val = (d: OrgDepartmentRecord) => (sort.key === "head" ? d.head ?? "~" : d[sort.key]);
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
    const before = filtered.filter((d) => d.createdAt < DEPT_MONTH_START);
    const heads = filtered.filter((d) => d.head).length;
    const prevHeads = filtered.filter((d) => d.headSince !== null && d.headSince < DEPT_MONTH_START).length;
    const employees = filtered.reduce((s, d) => s + d.employees, 0);
    const orgEmployees = depts.reduce((s, d) => s + d.employees, 0);
    const completion = weighted(filtered, "completion");
    const prevCompletion = weighted(before, "prevCompletion");
    const atRisk = filtered.filter((d) => d.compliance === "At Risk").length;
    const prevAtRisk = before.filter((d) => d.prevCompliance === "At Risk").length;
    const change = (now: number, prev: number) => (prev ? Math.round(((now - prev) / prev) * 100) : now ? 100 : 0);
    return {
      total: filtered.length,
      totalTrend: change(filtered.length, before.length),
      heads,
      headsTrend: change(heads, prevHeads),
      employees,
      coverage: pct(employees, orgEmployees),
      completion: Math.round(completion),
      completionTrend: prevCompletion ? Math.round(((completion - prevCompletion) / prevCompletion) * 100) : 0,
      atRisk,
      atRiskDelta: atRisk - prevAtRisk,
    };
  }, [filtered, depts]);

  const distribution = useMemo(() => {
    // the first eight departments of the directory get their own slice, the rest are grouped as "Others"
    const top = filtered.length > 9 ? filtered.slice(0, 8) : filtered;
    const rest = filtered.slice(top.length);
    const rows = top.map((d, i) => ({ key: d.name, label: d.name, color: PALETTE[i % PALETTE.length], value: d.employees }));
    if (rest.length) rows.push({ key: "__others", label: "Others", color: OTHERS_COLOR, value: rest.reduce((s, d) => s + d.employees, 0) });
    return { rows, others: rest.map((d) => d.name) };
  }, [filtered]);

  const progress = useMemo(() => [...filtered].sort((a, b) => b.completion - a.completion), [filtered]);
  const names = useMemo(() => new Set(filtered.map((d) => d.name)), [filtered]);
  const feed = useMemo(() => updates.filter((u) => names.has(u.department)).sort((a, b) => b.at - a.at), [updates, names]);

  /* ---------------- mutations ---------------- */

  const log = (department: string, title: string, detail: string, icon: DeptUpdateIcon) =>
    setUpdates((list) => [{ id: uid("du"), department, title, detail, icon, at: Date.now() }, ...list]);

  const patch = (ids: string[], p: Partial<OrgDepartmentRecord>) =>
    setDepts((list) => list.map((d) => (ids.includes(d.id) ? { ...d, ...p } : d)));

  const setComplianceFor = (ids: string[], value: DeptCompliance) => {
    const changed = depts.filter((d) => ids.includes(d.id) && d.compliance !== value);
    patch(ids, { compliance: value });
    changed.forEach((d) =>
      log(d.name, value === "At Risk" ? `${d.name} marked as at risk` : `${d.name} back to compliant`, value === "At Risk" ? `Completion rate ${d.completion}%` : "Compliance requirements met", value === "At Risk" ? "alert" : "chart"),
    );
    setToast(changed.length ? `${changed.length} department${changed.length > 1 ? "s" : ""} marked ${value.toLowerCase()}` : `Already ${value.toLowerCase()}`);
  };

  const exportCsv = (rows: OrgDepartmentRecord[]) => {
    if (!rows.length) return setToast("Nothing to export.");
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const csv = [
      "Department,Head,Employees,Active Learners,Completion Rate,Compliance Status",
      ...rows.map((d) => [d.name, d.head ?? "Vacant", d.employees, d.activeLearners, `${d.completion}%`, d.compliance].map(esc).join(",")),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "departments.csv";
    a.click();
    URL.revokeObjectURL(url);
    setToast(`Exported ${rows.length} department${rows.length > 1 ? "s" : ""}.`);
  };

  if (status !== "ready") {
    return (
      <AppShell screenLabel="Screen 4" sidebarFooter={FOOTER}>
        <PlatformDataState status={status} onRetry={() => { void reloadDepts(); void reloadUpdates(); }} />
      </AppShell>
    );
  }

  const selectedIds = Array.from(selected).filter((id) => depts.some((d) => d.id === id));
  const viewing = modal?.kind === "view" ? depts.find((d) => d.id === modal.id) : undefined;
  const editing = modal?.kind === "form" && modal.id ? depts.find((d) => d.id === modal.id) : undefined;
  const deptNames = depts.map((d) => d.name);

  return (
    <AppShell screenLabel="Screen 4" sidebarFooter={FOOTER}>
      {/* HERO */}
      <OrgHero
        title={
          <>
            Departments
            <span className="rounded-full border border-[#c9dcff] bg-white/70 px-3 py-1 text-[12.5px] font-medium tracking-normal text-[#1a5cff]">Organization Admin / HR-L&amp;D — Screen 4</span>
          </>
        }
        description="Manage departments, department heads, employee counts, learning progress, and departmental performance across the organization."
        stats={[
          { icon: <Building2 className="h-4 w-4" />, label: "Acme Corp" },
          { icon: <Users className="h-4 w-4" />, label: `${fmt(depts.reduce((s, d) => s + d.employees, 0))} employees`, href: "/employees" },
          { icon: <LayoutGrid className="h-4 w-4" />, label: `${depts.length} departments`, onClick: () => { resetFilters(); scrollToTable(); } },
          { icon: <Globe className="h-4 w-4" />, label: "Stronger teams, brighter tomorrow" },
        ]}
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <KpiTile onClick={() => { resetFilters(); setSort(null); scrollToTable(); }} icon={<LayoutGrid className="h-5 w-5" />} tone="bg-[#e8f0ff] text-[#1a5cff]" label="Total Departments" value={fmt(kpi.total)}
          sub={<TrendText value={kpi.totalTrend} suffix="% from last month" />} />
        <KpiTile active={headsOnly} onClick={() => { setHeadsOnly((v) => !v); scrollToTable(); }} icon={<Users className="h-5 w-5" />} tone="bg-[#dcfce7] text-[#16a34a]" label="Active Department Heads" value={fmt(kpi.heads)}
          sub={<TrendText value={kpi.headsTrend} suffix="% from last month" />} />
        <KpiTile active={sort?.key === "employees"} onClick={() => { setSort({ key: "employees", dir: "desc" }); scrollToTable(); }} icon={<Users className="h-5 w-5" />} tone="bg-[#e8f0ff] text-[#1a5cff]" label="Employees Covered" value={fmt(kpi.employees)}
          sub={<span className="text-slate-500">{kpi.coverage}% of organization</span>} />
        <KpiTile active={sort?.key === "completion"} onClick={() => { setSort({ key: "completion", dir: "desc" }); scrollToTable(); }} icon={<Target className="h-5 w-5" />} tone="bg-[#dcfce7] text-[#16a34a]" label="Average Completion Rate" value={`${kpi.completion}%`}
          sub={<TrendText value={kpi.completionTrend} suffix="% from last month" />} />
        <KpiTile active={compliance === "At Risk"} onClick={() => { setCompliance((c) => (c === "At Risk" ? ALL_STATUSES : "At Risk")); scrollToTable(); }} icon={<AlertTriangle className="h-5 w-5" />} tone="bg-[#ffe4e6] text-[#e11d48]" label="At-Risk Departments" value={fmt(kpi.atRisk)}
          sub={<TrendText value={kpi.atRiskDelta} suffix=" from last month" invert />} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_372px]">
        <div className="flex min-w-0 flex-col gap-4">
          {/* DIRECTORY */}
          <section ref={tableRef} className="scroll-mt-5 rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="flex flex-col gap-3 p-4 pb-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[17px] font-bold text-[#0f1b3d]">Department Directory</h2>
                <button type="button" onClick={() => setModal({ kind: "form", id: null })} className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#1a5cff] px-4 text-[12.5px] font-semibold text-white hover:bg-[#1450e6]">
                  <Plus className="h-4 w-4" />Add Department
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-[200px] flex-1 sm:max-w-[310px]">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search departments, heads, or keywords..."
                    className="h-9 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-[12.5px] placeholder:text-slate-400 focus:border-[#1a5cff] focus:outline-none" />
                </div>
                <Select value={compliance} onChange={setCompliance} options={[ALL_STATUSES, "Compliant", "At Risk"]} label="Compliance status" className="w-[140px]" />
                <Select value={deptFilter} onChange={setDeptFilter} options={[ALL_DEPTS, ...deptNames]} label="Department" className="w-[150px]" />
                {hasFilters && (
                  <button type="button" onClick={resetFilters} className="h-9 rounded-lg bg-[#eef4ff] px-3 text-[12.5px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Reset</button>
                )}
              </div>
              {headsOnly && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef4ff] py-1 pl-2.5 pr-1.5 font-semibold text-[#1a5cff]">
                    With an active department head
                    <button type="button" aria-label="Remove filter" onClick={() => setHeadsOnly(false)} className="rounded-full p-0.5 hover:bg-[#dbe7ff]"><X className="h-3 w-3" /></button>
                  </span>
                </div>
              )}
              {selectedIds.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg bg-[#f5f8ff] px-3 py-2 text-[12px]">
                  <span className="font-semibold text-[#0f1b3d]">{selectedIds.length} selected</span>
                  <Small onClick={() => setComplianceFor(selectedIds, "Compliant")} icon={<ShieldCheck className="h-3.5 w-3.5" />}>Mark compliant</Small>
                  <Small onClick={() => setComplianceFor(selectedIds, "At Risk")} icon={<ShieldAlert className="h-3.5 w-3.5" />}>Mark at risk</Small>
                  <Small onClick={() => exportCsv(depts.filter((d) => selected.has(d.id)))} icon={<Download className="h-3.5 w-3.5" />}>Export</Small>
                  <Small onClick={() => setModal({ kind: "delete", ids: selectedIds })} icon={<Trash2 className="h-3.5 w-3.5" />}>Delete</Small>
                  <button type="button" onClick={() => setSelected(new Set())} className="ml-auto text-slate-500 hover:text-slate-700">Clear</button>
                </div>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-[12px]">
                <thead>
                  <tr className="whitespace-nowrap border-y border-slate-100 bg-[#f8fafc] text-left font-semibold text-[#334155]">
                    <th className="w-8 py-2.5 pl-4">
                      <input type="checkbox" aria-label="Select page" className="h-3.5 w-3.5 accent-[#1a5cff]" checked={pageRows.length > 0 && pageRows.every((d) => selected.has(d.id))}
                        onChange={() => { const all = pageRows.every((d) => selected.has(d.id)); setSelected((prev) => { const n = new Set(prev); pageRows.forEach((d) => (all ? n.delete(d.id) : n.add(d.id))); return n; }); }} />
                    </th>
                    <th className="px-1.5 py-2.5"><SortHead label="Department Name" k="name" sort={sort} setSort={setSort} idleIcon /></th>
                    <th className="px-1.5 py-2.5"><SortHead label="Department Head" k="head" sort={sort} setSort={setSort} /></th>
                    <th className="px-1.5 py-2.5 text-center"><SortHead label="Employees" k="employees" sort={sort} setSort={setSort} /></th>
                    <th className="px-1.5 py-2.5 text-center"><SortHead label="Active Learners" k="activeLearners" sort={sort} setSort={setSort} /></th>
                    <th className="px-1.5 py-2.5"><SortHead label="Completion Rate" k="completion" sort={sort} setSort={setSort} /></th>
                    <th className="px-1.5 py-2.5"><SortHead label="Compliance Status" k="compliance" sort={sort} setSort={setSort} /></th>
                    <th className="py-2.5 pl-1 pr-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[#334155]">
                  {pageRows.map((d) => (
                    <tr key={d.id} className={cn("whitespace-nowrap hover:bg-slate-50/70", selected.has(d.id) && "bg-[#f5f8ff]")}>
                      <td className="py-2 pl-4">
                        <input type="checkbox" aria-label={`Select ${d.name}`} className="h-3.5 w-3.5 accent-[#1a5cff]" checked={selected.has(d.id)}
                          onChange={() => setSelected((prev) => { const n = new Set(prev); if (n.has(d.id)) n.delete(d.id); else n.add(d.id); return n; })} />
                      </td>
                      <td className="px-1.5 py-2">
                        <button type="button" onClick={() => setModal({ kind: "view", id: d.id })} className="flex items-center gap-2.5 font-semibold text-[#0f1b3d] hover:text-[#1a5cff]">
                          <DeptBadge name={d.name} index={depts.indexOf(d)} />{d.name}
                        </button>
                      </td>
                      <td className="px-1.5 py-2">
                        {d.head ? (
                          <span className="flex items-center gap-2"><Initials name={d.head} />{d.head}</span>
                        ) : (
                          <button type="button" onClick={() => setModal({ kind: "assignHead", id: d.id })} className="inline-flex items-center gap-1 rounded-md border border-dashed border-slate-300 px-2 py-0.5 text-[11.5px] font-semibold text-[#1a5cff] hover:bg-[#f5f8ff]">
                            <UserCog className="h-3.5 w-3.5" />Assign head
                          </button>
                        )}
                      </td>
                      <td className="px-1.5 py-2 text-center">{fmt(d.employees)}</td>
                      <td className="px-1.5 py-2 text-center">{fmt(d.activeLearners)}</td>
                      <td className="px-1.5 py-2">
                        <span className="flex items-center gap-2.5">
                          <span className="w-8 text-right">{d.completion}%</span>
                          <span className="h-2 w-[52px] overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-[#2563eb]" style={{ width: `${d.completion}%` }} /></span>
                        </span>
                      </td>
                      <td className="px-1.5 py-2">
                        <button type="button" onClick={() => setCompliance(d.compliance)} title={`Show ${d.compliance.toLowerCase()} departments`}
                          className={cn("inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11.5px] font-semibold", d.compliance === "Compliant" ? "bg-[#dcfce7] text-[#15803d]" : "bg-[#ffedd5] text-[#c2410c]")}>
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />{d.compliance}
                        </button>
                      </td>
                      <td className="py-2 pl-1 pr-4 text-center">
                        <div className="relative inline-block" data-menu={d.id}>
                          <button type="button" aria-label={`Actions for ${d.name}`} onClick={() => setMenu((m) => (m === d.id ? null : d.id))} className="rounded-md p-1 text-slate-500 hover:bg-slate-100"><MoreHorizontal className="h-4 w-4" /></button>
                          {menu === d.id && (
                            <div role="menu" className="absolute right-0 top-7 z-30 w-48 overflow-hidden rounded-xl border border-slate-100 bg-white py-1 text-left shadow-lg">
                              <MenuItem icon={<Eye className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "view", id: d.id }); }}>View details</MenuItem>
                              <MenuItem icon={<Pencil className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "form", id: d.id }); }}>Edit department</MenuItem>
                              <MenuItem icon={<UserCog className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "assignHead", id: d.id }); }}>{d.head ? "Change head" : "Assign head"}</MenuItem>
                              <MenuItem icon={<BookOpen className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "plan", id: d.id }); }}>Create learning plan</MenuItem>
                              {d.compliance === "Compliant" ? (
                                <MenuItem icon={<ShieldAlert className="h-4 w-4" />} onClick={() => { setMenu(null); setComplianceFor([d.id], "At Risk"); }}>Mark at risk</MenuItem>
                              ) : (
                                <MenuItem icon={<ShieldCheck className="h-4 w-4" />} onClick={() => { setMenu(null); setComplianceFor([d.id], "Compliant"); }}>Mark compliant</MenuItem>
                              )}
                              <div className="my-1 border-t border-slate-100" />
                              <MenuItem danger icon={<Trash2 className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "delete", ids: [d.id] }); }}>Delete</MenuItem>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {pageRows.length === 0 && (
                    <tr>
                      <td colSpan={8} className="px-4 py-10 text-center text-[12.5px] text-slate-500">
                        No departments match the current filters.{" "}
                        <button type="button" onClick={resetFilters} className="font-semibold text-[#1a5cff] hover:underline">Reset filters</button>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 text-[12.5px] text-slate-600 md:flex-row md:items-center md:justify-between">
              <span>Showing {sorted.length ? (safePage - 1) * perPage + 1 : 0}–{Math.min(safePage * perPage, sorted.length)} of {sorted.length} departments</span>
              <Pages page={safePage} total={totalPages} onChange={setPage} />
              <label className="flex items-center gap-2">
                Rows per page
                <Select value={String(perPage)} onChange={(v) => setPerPage(Number(v))} options={["8", "10", "25"]} label="Rows per page" className="w-[70px]" />
              </label>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* LEARNING PROGRESS */}
            <Panel title="Department Learning Progress" onViewAll={() => setModal({ kind: "progress" })}>
              {progress.length ? (
                <>
                  <div className="grid grid-cols-[130px_1fr_40px] gap-3 rounded-md bg-[#f8fafc] px-2 py-1.5 text-[11.5px] font-medium text-slate-500"><span>Department</span><span>Completion Rate</span><span /></div>
                  <ul className="mt-1">
                    {progress.slice(0, 8).map((d) => <ProgressRow key={d.id} d={d} onClick={() => setDeptFilter(d.name)} />)}
                  </ul>
                </>
              ) : <Empty>No departments to show.</Empty>}
            </Panel>

            {/* TOP PERFORMING */}
            <Panel title="Top Performing Departments" onViewAll={() => { setSort({ key: "completion", dir: "desc" }); scrollToTable(); }}>
              {progress.length ? (
                <>
                  <div className="grid grid-cols-[28px_120px_1fr_40px] gap-3 rounded-md bg-[#f8fafc] px-2 py-1.5 text-[11.5px] font-medium text-slate-500"><span>#</span><span>Department</span><span>Completion Rate</span><span /></div>
                  <ol className="mt-1">
                    {progress.slice(0, 5).map((d, i) => (
                      <li key={d.id}>
                        <button type="button" onClick={() => setModal({ kind: "view", id: d.id })} className="grid w-full grid-cols-[28px_120px_1fr_40px] items-center gap-3 rounded-md px-2 py-2 text-left text-[12px] hover:bg-slate-50">
                          <span className={cn("flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold", i === 0 ? "bg-amber-100 text-amber-700" : i === 1 ? "bg-orange-50 text-orange-600" : "bg-slate-100 text-slate-600")}>{i + 1}</span>
                          <span className="truncate font-medium text-[#0f1b3d]">{d.name}</span>
                          <span className="h-2.5 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-[#2563eb]" style={{ width: `${d.completion}%` }} /></span>
                          <span className="text-right text-slate-600">{d.completion}%</span>
                        </button>
                      </li>
                    ))}
                  </ol>
                </>
              ) : <Empty>No departments to show.</Empty>}
            </Panel>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          {/* DISTRIBUTION */}
          <Panel title="Department Distribution" onViewAll={() => setModal({ kind: "distribution" })}>
            {kpi.employees ? (
              <div className="flex items-center gap-3">
                <BigDonut rows={distribution.rows} total={kpi.employees} active={deptFilter === ALL_DEPTS ? null : deptFilter}
                  onSelect={(key) => (key === "__others" ? setModal({ kind: "distribution" }) : setDeptFilter((v) => (v === key ? ALL_DEPTS : key)))} />
                <ul className="min-w-0 flex-1 space-y-1">
                  {distribution.rows.map((r) => (
                    <li key={r.key}>
                      <button type="button" onClick={() => (r.key === "__others" ? setModal({ kind: "distribution" }) : setDeptFilter((v) => (v === r.key ? ALL_DEPTS : r.key)))}
                        className={cn("grid w-full grid-cols-[1fr_26px_28px] items-center gap-1 rounded px-1 py-0.5 text-left text-[11px] hover:bg-slate-50", deptFilter === r.key && "bg-[#eef4ff]")}>
                        <span className="flex min-w-0 items-center gap-1.5 text-slate-600"><span className="h-2 w-2 flex-none rounded-full" style={{ background: r.color }} /><span className="truncate">{r.label}</span></span>
                        <span className="text-right font-semibold text-[#0f1b3d]">{r.value}</span>
                        <span className="text-right text-slate-500">{pct(r.value, kpi.employees)}%</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : <Empty>No employees in the selected departments.</Empty>}
          </Panel>

          {/* RECENT UPDATES */}
          <Panel title="Recent Department Updates" onViewAll={() => setModal({ kind: "updates" })}>
            {feed.length ? (
              <ul className="space-y-1">
                {feed.slice(0, 5).map((u) => <UpdateRow key={u.id} u={u} onClick={() => setDeptFilter(u.department)} />)}
              </ul>
            ) : <Empty>No recent updates for these departments.</Empty>}
          </Panel>

          {/* QUICK ACTIONS */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <h2 className="mb-3 text-[16px] font-bold text-[#0f1b3d]">Quick Actions</h2>
            <div className="grid grid-cols-2 gap-2.5">
              <Quick icon={<span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1a5cff] text-white"><Plus className="h-4 w-4" /></span>} tone="bg-[#eef4ff]" title="Add Department" sub="Create a new department" onClick={() => setModal({ kind: "form", id: null })} />
              <Quick icon={<Users className="h-7 w-7 text-[#16a34a]" />} tone="bg-[#ecfdf3]" title="Assign Department Head" sub="Assign or change head" onClick={() => setModal({ kind: "assignHead" })} />
              <Quick icon={<BookOpen className="h-7 w-7 text-[#7c3aed]" />} tone="bg-[#f5f0ff]" title="Create Learning Plan" sub="Assign to department" onClick={() => setModal({ kind: "plan" })} />
              <Quick icon={<BarChart3 className="h-7 w-7 text-[#1a5cff]" />} tone="bg-[#eef4ff]" title="View Department Reports" sub="Learning & compliance" href="/reports" />
            </div>
          </section>
        </div>
      </div>

      {/* ---------------- modals ---------------- */}

      {viewing && (
        <ModalShell title={viewing.name} subtitle={viewing.description} onClose={() => setModal(null)}>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
            <Detail label="Department head" value={viewing.head ?? "Vacant"} />
            <Detail label="Compliance status" value={viewing.compliance} />
            <Detail label="Employees" value={fmt(viewing.employees)} />
            <Detail label="Active learners" value={`${fmt(viewing.activeLearners)} (${pct(viewing.activeLearners, viewing.employees)}%)`} />
            <Detail label="Completion rate" value={`${viewing.completion}% (${viewing.completion - viewing.prevCompletion >= 0 ? "+" : ""}${viewing.completion - viewing.prevCompletion} pts vs last month)`} />
            <Detail label="Share of organization" value={`${pct(viewing.employees, depts.reduce((s, d) => s + d.employees, 0))}% of employees`} />
          </dl>
          <p className="mb-1.5 mt-4 text-xs font-semibold text-[#0f1b3d]">Recent updates</p>
          {updates.filter((u) => u.department === viewing.name).length ? (
            <ul className="space-y-1">{updates.filter((u) => u.department === viewing.name).sort((a, b) => b.at - a.at).slice(0, 4).map((u) => <UpdateRow key={u.id} u={u} />)}</ul>
          ) : <Empty>No updates yet.</Empty>}
          <Footer>
            <button type="button" onClick={() => setModal({ kind: "form", id: viewing.id })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Pencil className="h-3.5 w-3.5" />Edit</button>
            <button type="button" onClick={() => { setDeptFilter(viewing.name); setModal(null); }} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Focus screen on {viewing.name}</button>
            <PrimaryButton onClick={() => setModal(null)}>Done</PrimaryButton>
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "form" && (
        <FormModal
          title={editing ? "Edit department" : "Add department"}
          subtitle={editing ? editing.name : "Create a new department in your organization"}
          submitLabel={editing ? "Save changes" : "Add department"}
          onClose={() => setModal(null)}
          fields={[
            { name: "name", label: "Department name", placeholder: "e.g. Research & Development", initial: editing?.name ?? "" },
            { name: "head", label: "Department head", options: [VACANT, ...HEAD_CANDIDATES], initial: editing?.head ?? VACANT },
            { name: "compliance", label: "Compliance status", options: ["Compliant", "At Risk"], initial: editing?.compliance ?? "Compliant" },
            { name: "employees", label: "Employees", type: "number", initial: String(editing?.employees ?? 0) },
            { name: "activeLearners", label: "Active learners", type: "number", initial: String(editing?.activeLearners ?? 0) },
            { name: "completion", label: "Completion rate (%)", type: "number", initial: String(editing?.completion ?? 0) },
            { name: "description", label: "Description", placeholder: "What does this department do?", initial: editing?.description ?? "" },
          ]}
          onSubmit={(v) => {
            const name = v.name.trim();
            const employees = Number(v.employees);
            const learners = Number(v.activeLearners);
            const completion = Number(v.completion);
            if (!name) return "Department name is required.";
            if (depts.some((d) => d.name.toLowerCase() === name.toLowerCase() && d.id !== editing?.id)) return "A department with this name already exists.";
            if (!Number.isInteger(employees) || employees < 0) return "Employees must be a whole number.";
            if (!Number.isInteger(learners) || learners < 0 || learners > employees) return "Active learners must be between 0 and the employee count.";
            if (!(completion >= 0 && completion <= 100)) return "Completion rate must be between 0 and 100.";
            const head = v.head === VACANT ? null : v.head;
            const fields = { name, head, employees, activeLearners: learners, completion: Math.round(completion), compliance: v.compliance as DeptCompliance, description: v.description.trim() || "No description yet." };
            if (editing) {
              setDepts((list) => list.map((d) => (d.id === editing.id ? { ...d, ...fields, headSince: head === d.head ? d.headSince : head ? Date.now() : null } : d)));
              if (editing.name !== name) setUpdates((list) => list.map((u) => (u.department === editing.name ? { ...u, department: name } : u)));
              if (deptFilter === editing.name) setDeptFilter(name);
              setToast(`${name} updated`);
            } else {
              setDepts((list) => [...list, { id: uid("dep"), ...fields, prevCompletion: fields.completion, prevCompliance: fields.compliance, createdAt: Date.now(), headSince: head ? Date.now() : null }]);
              log(name, `${name} department created`, head ? `${head} assigned as head` : "Department head to be assigned", "people");
              setToast(`${name} added`);
            }
            setModal(null);
            return null;
          }}
        />
      )}

      {modal?.kind === "assignHead" && (
        <FormModal
          title="Assign department head"
          subtitle="Choose a department and its new head"
          submitLabel="Assign head"
          onClose={() => setModal(null)}
          fields={[
            { name: "dept", label: "Department", options: deptNames, initial: depts.find((d) => d.id === modal.id)?.name ?? depts.find((d) => !d.head)?.name ?? deptNames[0] },
            { name: "head", label: "Department head", options: HEAD_CANDIDATES, initial: depts.find((d) => d.id === modal.id)?.head ?? HEAD_CANDIDATES[0] },
          ]}
          onSubmit={(v) => {
            const d = depts.find((x) => x.name === v.dept);
            if (!d) return "Choose a department.";
            const other = depts.find((x) => x.head === v.head && x.id !== d.id);
            if (other) return `${v.head} already heads ${other.name}.`;
            if (d.head === v.head) return `${v.head} is already the head of ${d.name}.`;
            patch([d.id], { head: v.head, headSince: Date.now() });
            log(d.name, `${v.head} assigned as ${d.name} head`, d.head ? `Replaces ${d.head}` : "Vacant seat filled", "people");
            setToast(`${v.head} now heads ${d.name}`);
            setModal(null);
            return null;
          }}
        />
      )}

      {modal?.kind === "plan" && (
        <FormModal
          title="Create learning plan"
          subtitle="Assign a learning plan to every employee in a department"
          submitLabel="Create plan"
          onClose={() => setModal(null)}
          fields={[
            { name: "plan", label: "Plan name", placeholder: "e.g. Customer Empathy Path" },
            { name: "dept", label: "Department", options: deptNames, initial: depts.find((d) => d.id === modal.id)?.name ?? (deptFilter !== ALL_DEPTS ? deptFilter : deptNames[0]) },
            { name: "due", label: "Due date", type: "date", initial: "2024-07-31" },
          ]}
          onSubmit={(v) => {
            const d = depts.find((x) => x.name === v.dept);
            if (!v.plan.trim()) return "Plan name is required.";
            if (!d) return "Choose a department.";
            if (!v.due) return "Choose a due date.";
            log(d.name, `${d.name} launched new learning plan`, `${v.plan.trim()} · ${fmt(d.employees)} employees`, "plan");
            setToast(`"${v.plan.trim()}" assigned to ${d.name}`);
            setModal(null);
            return null;
          }}
        />
      )}

      {modal?.kind === "delete" && (
        <ModalShell title={modal.ids.length > 1 ? `Delete ${modal.ids.length} departments?` : "Delete department?"} onClose={() => setModal(null)}>
          <p className="text-sm text-slate-600">
            {depts.filter((d) => modal.ids.includes(d.id)).map((d) => d.name).join(", ")} will be removed from the directory. Employees stay in the organization.
          </p>
          <Footer>
            <button type="button" onClick={() => setModal(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
            <button type="button" onClick={() => {
              const gone = depts.filter((d) => modal.ids.includes(d.id));
              setDepts((list) => list.filter((d) => !modal.ids.includes(d.id)));
              setSelected((s) => { const n = new Set(s); modal.ids.forEach((id) => n.delete(id)); return n; });
              if (gone.some((d) => d.name === deptFilter)) setDeptFilter(ALL_DEPTS);
              setToast(`${gone.length} department${gone.length > 1 ? "s" : ""} deleted`);
              setModal(null);
            }} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"><Trash2 className="h-3.5 w-3.5" />Delete</button>
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "updates" && (
        <ModalShell title="Recent department updates" subtitle={hasFilters ? `${feed.length} updates for the filtered departments` : `${feed.length} updates`} onClose={() => setModal(null)}>
          {feed.length ? <ul className="space-y-1">{feed.map((u) => <UpdateRow key={u.id} u={u} onClick={() => { setDeptFilter(u.department); setModal(null); }} />)}</ul> : <Empty>No updates.</Empty>}
        </ModalShell>
      )}

      {modal?.kind === "progress" && (
        <ModalShell title="Department learning progress" subtitle={`${progress.length} departments, highest completion first`} onClose={() => setModal(null)}>
          <ul>{progress.map((d) => <ProgressRow key={d.id} d={d} onClick={() => { setDeptFilter(d.name); setModal(null); }} />)}</ul>
        </ModalShell>
      )}

      {modal?.kind === "distribution" && (
        <ModalShell title="Department distribution" subtitle={`${fmt(kpi.employees)} employees across ${filtered.length} departments`} onClose={() => setModal(null)}>
          <ul className="space-y-1.5">
            {[...filtered].sort((a, b) => b.employees - a.employees).map((d) => (
              <li key={d.id}>
                <button type="button" onClick={() => { setDeptFilter(d.name); setModal(null); }} className="grid w-full grid-cols-[1fr_120px_40px_36px] items-center gap-3 rounded px-1 py-1 text-left text-[12px] hover:bg-slate-50">
                  <span className="truncate font-medium text-[#0f1b3d]">{d.name}{distribution.others.includes(d.name) && <span className="ml-1.5 text-[10.5px] text-slate-400">(Others)</span>}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-[#3b82f6]" style={{ width: `${pct(d.employees, kpi.employees)}%` }} /></span>
                  <span className="text-right font-semibold">{d.employees}</span>
                  <span className="text-right text-slate-500">{pct(d.employees, kpi.employees)}%</span>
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
    </AppShell>
  );
}

/* ------------------------------------------------------------------ */




function DeptBadge({ name, index }: { name: string; index: number }) {
  const parts = name.replace(/&/g, "").trim().split(/\s+/);
  return (
    <span className={cn("flex h-7 w-7 flex-none items-center justify-center rounded-full text-[10px] font-bold", DEPT_TONES[Math.max(0, index) % DEPT_TONES.length])}>
      {((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase()}
    </span>
  );
}

function ProgressRow({ d, onClick }: { d: OrgDepartmentRecord; onClick: () => void }) {
  return (
    <li>
      <button type="button" onClick={onClick} title={`Focus on ${d.name}`} className="grid w-full grid-cols-[130px_1fr_40px] items-center gap-3 rounded-md px-2 py-1.5 text-left text-[12px] hover:bg-slate-50">
        <span className="truncate text-[#334155]">{d.name}</span>
        <span className="h-2.5 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-[#3b82f6]" style={{ width: `${d.completion}%` }} /></span>
        <span className="text-right text-slate-600">{d.completion}%</span>
      </button>
    </li>
  );
}

function UpdateRow({ u, onClick }: { u: OrgDepartmentUpdate; onClick?: () => void }) {
  const icon = UPDATE_ICON[u.icon];
  const body = (
    <>
      <span className={cn("flex h-9 w-9 flex-none items-center justify-center rounded-lg", icon.tone)}>{icon.icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12.5px] font-medium leading-snug text-[#0f1b3d]">{u.title}</span>
        <span className="block truncate text-[11.5px] text-slate-500">{u.detail}</span>
      </span>
      <span className="flex-none text-[11px] text-slate-400">{ago(u.at)}</span>
    </>
  );
  return (
    <li>
      {onClick ? (
        <button type="button" onClick={onClick} title={`Focus on ${u.department}`} className="flex w-full items-center gap-3 rounded-lg px-1 py-1.5 text-left hover:bg-slate-50">{body}</button>
      ) : (
        <div className="flex items-center gap-3 px-1 py-1.5">{body}</div>
      )}
    </li>
  );
}







