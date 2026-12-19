"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronsUpDown,
  CircleCheck,
  Copy,
  Eye,
  FilePen,
  MoreHorizontal,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Search,
  Send,
  SlidersHorizontal,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { TrainingProgramsShell } from "@/components/layout/TrainingProgramsShell";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { Pagination } from "@/components/common/Pagination";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import { Detail, Footer, ModalShell, PrimaryButton } from "@/components/org-admin/ui";
import { usePlatformCollection } from "@/lib/usePlatformCollection";
import { PROGRAM_CATEGORIES, PROGRAMS_NOW, type OrgProgram, type ProgramStatus } from "@/lib/data/orgPrograms";
import { cn } from "@/lib/utils";

const ROWS_PER_PAGE = 6;
const MONTH_MS = 30 * 24 * 3600_000;

type Tab = "All" | ProgramStatus;
const TABS: { key: Tab; label: string }[] = [
  { key: "All", label: "All Programs" },
  { key: "Ongoing", label: "Ongoing" },
  { key: "Upcoming", label: "Upcoming" },
  { key: "Completed", label: "Completed" },
  { key: "Draft", label: "Drafts" },
];

type SortKey = "name" | "category" | "startDate" | "endDate" | "enrolled" | "completion" | "status";

interface Filters {
  categories: string[];
  startMonth: string; // "" | "yyyy-mm"
  enrollment: "any" | "with" | "without";
  completion: "any" | "low" | "mid" | "high";
}
const NO_FILTERS: Filters = { categories: [], startMonth: "", enrollment: "any", completion: "any" };

const CATEGORY_STYLE: Record<string, { pill: string; tile: string }> = {
  Leadership: { pill: "bg-blue-50 text-blue-600", tile: "from-sky-400 to-blue-600" },
  "Soft Skills": { pill: "bg-violet-50 text-violet-600", tile: "from-violet-400 to-purple-600" },
  Productivity: { pill: "bg-amber-50 text-amber-600", tile: "from-amber-300 to-orange-500" },
  Compliance: { pill: "bg-rose-50 text-rose-600", tile: "from-rose-400 to-red-500" },
  Culture: { pill: "bg-pink-50 text-pink-600", tile: "from-pink-400 to-fuchsia-500" },
  Technical: { pill: "bg-emerald-50 text-emerald-600", tile: "from-emerald-400 to-green-600" },
  Management: { pill: "bg-cyan-50 text-cyan-700", tile: "from-cyan-400 to-teal-600" },
};
const categoryStyle = (c: string) => CATEGORY_STYLE[c] ?? { pill: "bg-slate-100 text-slate-600", tile: "from-slate-400 to-slate-600" };

/** progress tone: completed → blue, on track → green, behind → amber, at risk → red */
function tone(p: OrgProgram) {
  if (p.status === "Completed") return { bar: "bg-blue-500", pill: "bg-blue-50 text-blue-600", dot: "bg-blue-500" };
  if (p.status === "Upcoming") return { bar: "bg-slate-300", pill: "bg-slate-100 text-slate-600", dot: "bg-slate-400" };
  if (p.status === "Draft") return { bar: "bg-slate-300", pill: "bg-slate-100 text-slate-500", dot: "bg-slate-300" };
  if (p.completion >= 50) return { bar: "bg-emerald-500", pill: "bg-emerald-50 text-emerald-600", dot: "bg-emerald-500" };
  if (p.completion >= 30) return { bar: "bg-amber-400", pill: "bg-amber-50 text-amber-600", dot: "bg-amber-500" };
  return { bar: "bg-rose-500", pill: "bg-rose-50 text-rose-600", dot: "bg-rose-500" };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function fmtDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return y && m && d ? `${String(d).padStart(2, "0")} ${MONTHS[m - 1]} ${y}` : "—";
}
const fmtMonth = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return `${MONTHS[m - 1]} ${y}`;
};

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const pctChange = (now: number, prev: number) => (prev > 0 ? Math.round(((now - prev) / prev) * 100) : now > 0 ? 100 : 0);
/** programs that have learner results (completion & rating) */
const hasResults = (p: OrgProgram) => (p.status === "Ongoing" || p.status === "Completed") && p.enrolled > 0;

function matchesFilters(p: OrgProgram, f: Filters) {
  if (f.categories.length && !f.categories.includes(p.category)) return false;
  if (f.startMonth && !p.startDate.startsWith(f.startMonth)) return false;
  if (f.enrollment === "with" && p.enrolled === 0) return false;
  if (f.enrollment === "without" && p.enrolled > 0) return false;
  if (f.completion === "low" && !(p.completion < 50)) return false;
  if (f.completion === "mid" && !(p.completion >= 50 && p.completion < 80)) return false;
  if (f.completion === "high" && !(p.completion >= 80)) return false;
  return true;
}

type Modal =
  | { kind: "view"; id: string }
  | { kind: "form"; id: string | null }
  | { kind: "delete"; id: string }
  | null;

export function OrgProgramsScreen() {
  const [programs, setPrograms, status, reload] = usePlatformCollection<OrgProgram>("org.programs");
  const [tab, setTab] = useState<Tab>("All");
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [filterOpen, setFilterOpen] = useState(false);
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" } | null>(null);
  const [page, setPage] = useState(1);
  const [menu, setMenu] = useState<string | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3400);
    return () => clearTimeout(t);
  }, [toast]);

  // search + filter popover (tabs are applied on top so their counts stay meaningful)
  const scoped = useMemo(() => {
    const q = query.trim().toLowerCase();
    return programs.filter(
      (p) =>
        matchesFilters(p, filters) &&
        (!q || [p.name, p.description, p.category, p.trainer].some((v) => v.toLowerCase().includes(q))),
    );
  }, [programs, query, filters]);

  const counts = useMemo(() => {
    const c: Record<Tab, number> = { All: scoped.length, Ongoing: 0, Upcoming: 0, Completed: 0, Draft: 0 };
    scoped.forEach((p) => c[p.status]++);
    return c;
  }, [scoped]);

  const visible = useMemo(() => {
    const rows = tab === "All" ? scoped : scoped.filter((p) => p.status === tab);
    if (!sort) return rows;
    const order: ProgramStatus[] = ["Ongoing", "Upcoming", "Completed", "Draft"];
    const val = (p: OrgProgram) => (sort.key === "status" ? order.indexOf(p.status) : p[sort.key]);
    return [...rows].sort((a, b) => {
      const x = val(a);
      const y = val(b);
      const r = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
      return sort.dir === "asc" ? r : -r;
    });
  }, [scoped, tab, sort]);

  // KPI cards follow every filter (tab, search and filter popover)
  const kpis = useMemo(() => {
    const rated = visible.filter(hasResults);
    const total = visible.length;
    const prevTotal = visible.filter((p) => p.createdAt <= PROGRAMS_NOW - MONTH_MS).length;
    const enrolled = visible.reduce((s, p) => s + p.enrolled, 0);
    const prevEnrolled = visible.reduce((s, p) => s + p.prevEnrolled, 0);
    const completion = mean(rated.map((p) => p.completion));
    const prevCompletion = mean(rated.map((p) => p.prevCompletion));
    const rating = mean(rated.map((p) => p.rating));
    const prevRating = mean(rated.map((p) => p.prevRating));
    return {
      total,
      totalTrend: pctChange(total, prevTotal),
      enrolled,
      enrolledTrend: pctChange(enrolled, prevEnrolled),
      completion: Math.round(completion),
      completionTrend: pctChange(completion, prevCompletion),
      rating: rated.length ? rating.toFixed(1) : "—",
      ratingTrend: rated.length ? Math.round((rating - prevRating) * 10) / 10 : 0,
    };
  }, [visible]);

  const totalPages = Math.max(1, Math.ceil(visible.length / ROWS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pageRows = visible.slice((safePage - 1) * ROWS_PER_PAGE, safePage * ROWS_PER_PAGE);
  useEffect(() => setPage(1), [tab, query, filters, sort]);

  const activeFilterCount =
    filters.categories.length + (filters.startMonth ? 1 : 0) + (filters.enrollment !== "any" ? 1 : 0) + (filters.completion !== "any" ? 1 : 0);
  const startMonths = useMemo(() => [...new Set(programs.map((p) => p.startDate.slice(0, 7)))].sort(), [programs]);

  const toggleSort = (key: SortKey) =>
    setSort((s) => (s?.key !== key ? { key, dir: key === "name" || key === "category" ? "asc" : "desc" } : s.dir === "desc" ? { key, dir: "asc" } : s.dir === "asc" && (key === "name" || key === "category") ? { key, dir: "desc" } : null));

  const update = (id: string, patch: Partial<OrgProgram>, message: string) => {
    setPrograms((list) => list.map((p) => (p.id === id ? { ...p, ...patch } : p)));
    setToast(message);
  };

  const duplicate = (p: OrgProgram) => {
    const copy: OrgProgram = {
      ...p,
      id: `prg-${Date.now()}`,
      name: `${p.name} (Copy)`,
      status: "Draft",
      enrolled: 0,
      completion: 0,
      rating: 0,
      prevEnrolled: 0,
      prevCompletion: 0,
      prevRating: 0,
      createdAt: PROGRAMS_NOW,
    };
    setPrograms((list) => {
      const i = list.findIndex((x) => x.id === p.id);
      return [...list.slice(0, i + 1), copy, ...list.slice(i + 1)];
    });
    setToast(`"${p.name}" duplicated as a draft`);
  };

  const saveProgram = (values: ProgramForm, id: string | null) => {
    if (id) {
      update(id, values, `"${values.name}" updated`);
    } else {
      const created: OrgProgram = {
        ...values,
        id: `prg-${Date.now()}`,
        enrolled: 0,
        completion: 0,
        rating: 0,
        prevEnrolled: 0,
        prevCompletion: 0,
        prevRating: 0,
        createdAt: PROGRAMS_NOW,
      };
      setPrograms((list) => [created, ...list]);
      setTab(values.status === "Draft" ? "Draft" : "All");
      setToast(`"${values.name}" created`);
    }
    setModal(null);
  };

  const current = modal && modal.kind !== "form" ? programs.find((p) => p.id === modal.id) : undefined;
  const editing = modal?.kind === "form" && modal.id ? programs.find((p) => p.id === modal.id) : undefined;

  return (
    <TrainingProgramsShell>
      <Breadcrumb items={["Training Programs", "Manage Programs"]} activeLabel="Organization Admin / HR-L&D — Screen 3" />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-ink-900 sm:text-[28px]">Manage Training Programs</h2>
          <p className="mt-1 text-sm text-slate-500">Create, manage and track training programs for your organization.</p>
        </div>
        <button
          type="button"
          onClick={() => setModal({ kind: "form", id: null })}
          className="inline-flex flex-none items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Create New Program
        </button>
      </div>

      {status !== "ready" ? (
        <PlatformDataState status={status} onRetry={reload} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard icon={<BookOpen className="h-5 w-5" />} tone="bg-blue-50 text-blue-600" value={String(kpis.total)} label="Total Programs" trend={kpis.totalTrend} unit="%" onClick={() => { setTab("All"); setSort(null); }} hint="Show all programs" />
            <KpiCard icon={<Users className="h-5 w-5" />} tone="bg-blue-50 text-blue-600" value={kpis.enrolled.toLocaleString()} label="Total Enrollments" trend={kpis.enrolledTrend} unit="%" onClick={() => setSort({ key: "enrolled", dir: "desc" })} hint="Sort by enrollments" />
            <KpiCard icon={<CheckCircle2 className="h-5 w-5" />} tone="bg-blue-50 text-blue-600" value={`${kpis.completion}%`} label="Average Completion" trend={kpis.completionTrend} unit="%" onClick={() => setSort({ key: "completion", dir: "desc" })} hint="Sort by completion" />
            <KpiCard icon={<BarChart3 className="h-5 w-5" />} tone="bg-violet-50 text-violet-600" value={kpis.rating} label="Average Rating" trend={kpis.ratingTrend} unit="" onClick={() => setTab("Completed")} hint="Show completed programs" />
          </div>

          <div className="rounded-xl border border-slate-100 bg-white shadow-card">
            <div className="flex flex-col gap-3 border-b border-slate-100 px-5 pt-3 lg:flex-row lg:items-center lg:justify-between">
              <div role="tablist" className="-mb-px flex gap-1 overflow-x-auto">
                {TABS.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={tab === t.key}
                    onClick={() => setTab(t.key)}
                    className={cn(
                      "whitespace-nowrap border-b-2 px-3 py-3 text-sm font-medium transition",
                      tab === t.key ? "border-brand-600 text-brand-600" : "border-transparent text-slate-500 hover:text-ink-900",
                    )}
                  >
                    {t.label} <span className={tab === t.key ? "text-brand-600" : "text-slate-400"}>({counts[t.key]})</span>
                  </button>
                ))}
              </div>
              <div className="relative flex gap-3 pb-3">
                <label className="relative block w-full sm:w-60">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search programs..."
                    className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-8 text-sm text-ink-900 placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:outline-none"
                  />
                  {query && (
                    <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </label>
                <button
                  type="button"
                  onClick={() => setFilterOpen((o) => !o)}
                  aria-expanded={filterOpen}
                  className={cn(
                    "inline-flex h-9 flex-none items-center gap-2 rounded-lg border px-3.5 text-sm font-medium transition",
                    activeFilterCount ? "border-brand-200 bg-brand-50 text-brand-700" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
                  )}
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  Filter
                  {activeFilterCount > 0 && <span className="rounded-full bg-brand-600 px-1.5 text-[11px] font-semibold text-white">{activeFilterCount}</span>}
                </button>
                {filterOpen && (
                  <FilterPopover
                    value={filters}
                    months={startMonths}
                    onApply={(f) => { setFilters(f); setFilterOpen(false); }}
                    onClose={() => setFilterOpen(false)}
                  />
                )}
              </div>
            </div>

            {(activeFilterCount > 0 || query) && (
              <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-5 py-2.5 text-xs">
                <span className="text-slate-400">Active filters:</span>
                {query && <Chip onRemove={() => setQuery("")}>Search: “{query}”</Chip>}
                {filters.categories.map((c) => (
                  <Chip key={c} onRemove={() => setFilters((f) => ({ ...f, categories: f.categories.filter((x) => x !== c) }))}>{c}</Chip>
                ))}
                {filters.startMonth && <Chip onRemove={() => setFilters((f) => ({ ...f, startMonth: "" }))}>Starts {fmtMonth(filters.startMonth)}</Chip>}
                {filters.enrollment !== "any" && <Chip onRemove={() => setFilters((f) => ({ ...f, enrollment: "any" }))}>{filters.enrollment === "with" ? "Has enrollments" : "No enrollments"}</Chip>}
                {filters.completion !== "any" && <Chip onRemove={() => setFilters((f) => ({ ...f, completion: "any" }))}>Completion {COMPLETION_LABEL[filters.completion]}</Chip>}
                <button type="button" onClick={() => { setFilters(NO_FILTERS); setQuery(""); }} className="ml-1 font-semibold text-brand-600 hover:underline">Clear all</button>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead>
                  <tr className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    <Th k="name" sort={sort} onSort={toggleSort} className="pl-5">Program Name</Th>
                    <Th k="category" sort={sort} onSort={toggleSort}>Category</Th>
                    <Th k="startDate" sort={sort} onSort={toggleSort}>Start Date</Th>
                    <Th k="endDate" sort={sort} onSort={toggleSort}>End Date</Th>
                    <Th k="enrolled" sort={sort} onSort={toggleSort}>Enrolled</Th>
                    <Th k="completion" sort={sort} onSort={toggleSort}>Completion</Th>
                    <Th k="status" sort={sort} onSort={toggleSort}>Status</Th>
                    <th className="px-3 py-3 pr-5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((p) => {
                    const t = tone(p);
                    const cs = categoryStyle(p.category);
                    return (
                      <tr key={p.id} className="border-t border-slate-100 transition hover:bg-slate-50/70">
                        <td className="py-3 pl-5 pr-3">
                          <button type="button" onClick={() => setModal({ kind: "view", id: p.id })} className="flex items-center gap-3 text-left">
                            <span className={cn("flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-gradient-to-br text-white shadow-sm", cs.tile)}>
                              <BookOpen className="h-[18px] w-[18px]" />
                            </span>
                            <span className="min-w-0">
                              <span className="block font-semibold text-ink-900 hover:text-brand-600">{p.name}</span>
                              <span className="block truncate text-xs text-slate-500">{p.description}</span>
                            </span>
                          </button>
                        </td>
                        <td className="px-3 py-3">
                          <button type="button" onClick={() => setFilters((f) => ({ ...f, categories: f.categories.includes(p.category) ? f.categories : [...f.categories, p.category] }))} title={`Filter by ${p.category}`} className={cn("whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium", cs.pill)}>
                            {p.category}
                          </button>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-slate-600">{fmtDate(p.startDate)}</td>
                        <td className="whitespace-nowrap px-3 py-3 text-slate-600">{fmtDate(p.endDate)}</td>
                        <td className="px-3 py-3 text-slate-700">{p.enrolled}</td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2.5">
                            <span className="w-9 text-slate-700">{p.completion}%</span>
                            <span className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                              <span className={cn("block h-full rounded-full", t.bar)} style={{ width: `${p.completion}%` }} />
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium", t.pill)}>
                            <span className={cn("h-1.5 w-1.5 rounded-full", t.dot)} />
                            {p.status}
                          </span>
                        </td>
                        <td className="relative px-3 py-3 pr-5 text-center">
                          <button type="button" aria-label={`Actions for ${p.name}`} onClick={() => setMenu((m) => (m === p.id ? null : p.id))} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-ink-900">
                            <MoreHorizontal className="h-4 w-4" />
                          </button>
                          {menu === p.id && (
                            <RowMenu
                              program={p}
                              onClose={() => setMenu(null)}
                              onView={() => setModal({ kind: "view", id: p.id })}
                              onEdit={() => setModal({ kind: "form", id: p.id })}
                              onDuplicate={() => duplicate(p)}
                              onStatus={(s, msg) => update(p.id, s === "Completed" ? { status: s, completion: p.enrolled ? 100 : p.completion } : { status: s }, msg)}
                              onDelete={() => setModal({ kind: "delete", id: p.id })}
                            />
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {pageRows.length === 0 && (
                    <tr>
                      <td colSpan={8} className="px-5 py-12 text-center text-sm text-slate-500">
                        No programs match the current filters.{" "}
                        <button type="button" onClick={() => { setFilters(NO_FILTERS); setQuery(""); setTab("All"); }} className="font-semibold text-brand-600 hover:underline">Reset filters</button>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <Pagination
              page={safePage}
              totalPages={totalPages}
              onPageChange={setPage}
              from={visible.length ? (safePage - 1) * ROWS_PER_PAGE + 1 : 0}
              to={Math.min(safePage * ROWS_PER_PAGE, visible.length)}
              total={visible.length}
              itemLabel="programs"
            />
          </div>
        </>
      )}

      {modal?.kind === "view" && current && (
        <ModalShell title={current.name} subtitle={current.description} onClose={() => setModal(null)}>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
            <Detail label="Category" value={current.category} />
            <Detail label="Status" value={current.status} />
            <Detail label="Start date" value={fmtDate(current.startDate)} />
            <Detail label="End date" value={fmtDate(current.endDate)} />
            <Detail label="Trainer" value={current.trainer} />
            <Detail label="Enrolled" value={`${current.enrolled} / ${current.capacity} seats`} />
            <Detail label="Completion" value={`${current.completion}%`} />
            <Detail label="Average rating" value={current.rating ? `${current.rating.toFixed(1)} / 5` : "Not rated yet"} />
          </dl>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
            <div className={cn("h-full rounded-full", tone(current).bar)} style={{ width: `${current.completion}%` }} />
          </div>
          <Footer>
            <button type="button" onClick={() => setModal({ kind: "form", id: current.id })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              <Pencil className="h-3.5 w-3.5" />Edit
            </button>
            <PrimaryButton onClick={() => setModal(null)}>Done</PrimaryButton>
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "form" && (
        <ProgramFormModal program={editing} onClose={() => setModal(null)} onSave={(v) => saveProgram(v, modal.id)} />
      )}

      {modal?.kind === "delete" && current && (
        <ModalShell title="Delete program?" subtitle={current.name} onClose={() => setModal(null)}>
          <p className="text-sm text-slate-600">
            This permanently removes <span className="font-semibold text-ink-900">{current.name}</span>
            {current.enrolled > 0 ? ` and its ${current.enrolled} enrollments` : ""}. This can’t be undone.
          </p>
          <Footer>
            <button type="button" onClick={() => setModal(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
            <button
              type="button"
              onClick={() => {
                setPrograms((list) => list.filter((p) => p.id !== current.id));
                setModal(null);
                setToast(`"${current.name}" deleted`);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            >
              <Trash2 className="h-3.5 w-3.5" />Delete
            </button>
          </Footer>
        </ModalShell>
      )}

      {toast && (
        <div role="status" className="fixed bottom-5 right-5 z-[60] flex max-w-sm items-center gap-2.5 rounded-xl bg-[#0f1b3d] px-4 py-3 text-xs font-semibold text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 flex-none text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}
    </TrainingProgramsShell>
  );
}

/* ------------------------------------------------------------------ */

function KpiCard({ icon, tone, value, label, trend, unit, onClick, hint }: { icon: ReactNode; tone: string; value: string; label: string; trend: number; unit: string; onClick: () => void; hint: string }) {
  const down = trend < 0;
  const [first, ...rest] = label.split(" ");
  return (
    <button type="button" onClick={onClick} title={hint} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-white p-5 text-left shadow-card transition hover:border-brand-200 hover:shadow-md">
      <span className="flex min-w-0 items-center gap-4">
        <span className={cn("flex h-12 w-12 flex-none items-center justify-center rounded-full", tone)}>{icon}</span>
        <span className="min-w-0">
          <span className="block text-2xl font-bold leading-tight text-ink-900">{value}</span>
          <span className="block text-sm leading-snug text-slate-500">{first}<br />{rest.join(" ")}</span>
        </span>
      </span>
      <span className="flex-none text-right">
        <span className={cn("flex items-center justify-end gap-1 whitespace-nowrap text-sm font-semibold", down ? "text-rose-600" : "text-emerald-600")}>
          {down ? <ArrowDown className="h-3.5 w-3.5" /> : <ArrowUp className="h-3.5 w-3.5" />}
          {Math.abs(trend)}{unit}
        </span>
        <span className="block whitespace-nowrap text-xs text-slate-400">vs last month</span>
      </span>
    </button>
  );
}

function Th({ k, sort, onSort, className, children }: { k: SortKey; sort: { key: SortKey; dir: "asc" | "desc" } | null; onSort: (k: SortKey) => void; className?: string; children: ReactNode }) {
  const active = sort?.key === k;
  const Icon = !active ? ChevronsUpDown : sort.dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <th className={cn("px-3 py-3", className)} aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
      <button type="button" onClick={() => onSort(k)} className={cn("group inline-flex items-center gap-1 uppercase", active ? "text-brand-600" : "hover:text-ink-900")}>
        {children}
        <Icon className={cn("h-3 w-3", active ? "opacity-100" : "opacity-0 group-hover:opacity-60")} />
      </button>
    </th>
  );
}

function Chip({ children, onRemove }: { children: ReactNode; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 py-0.5 pl-2.5 pr-1 font-medium text-brand-700">
      {children}
      <button type="button" onClick={onRemove} aria-label="Remove filter" className="rounded-full p-0.5 hover:bg-brand-100">
        <X className="h-3 w-3" />
      </button>
    </span>
  );
}

function useOutsideClose(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && onClose();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const t = setTimeout(() => document.addEventListener("mousedown", onDown));
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);
  return ref;
}

function RowMenu({ program, onClose, onView, onEdit, onDuplicate, onStatus, onDelete }: {
  program: OrgProgram;
  onClose: () => void;
  onView: () => void;
  onEdit: () => void;
  onDuplicate: () => void;
  onStatus: (s: ProgramStatus, message: string) => void;
  onDelete: () => void;
}) {
  const ref = useOutsideClose(onClose);
  const item = "flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] text-slate-700 hover:bg-slate-50";
  const run = (fn: () => void) => () => { onClose(); fn(); };
  return (
    <div ref={ref} role="menu" className="absolute right-5 top-11 z-30 w-48 overflow-hidden rounded-xl border border-slate-100 bg-white py-1 shadow-lg">
      <button type="button" role="menuitem" onClick={run(onView)} className={item}><Eye className="h-4 w-4 text-slate-400" />View details</button>
      <button type="button" role="menuitem" onClick={run(onEdit)} className={item}><Pencil className="h-4 w-4 text-slate-400" />Edit program</button>
      <button type="button" role="menuitem" onClick={run(onDuplicate)} className={item}><Copy className="h-4 w-4 text-slate-400" />Duplicate</button>
      <div className="my-1 border-t border-slate-100" />
      {program.status === "Draft" && (
        <button type="button" role="menuitem" onClick={run(() => onStatus("Upcoming", `"${program.name}" published`))} className={item}><Send className="h-4 w-4 text-slate-400" />Publish</button>
      )}
      {program.status === "Upcoming" && (
        <button type="button" role="menuitem" onClick={run(() => onStatus("Ongoing", `"${program.name}" started`))} className={item}><Play className="h-4 w-4 text-slate-400" />Start now</button>
      )}
      {program.status === "Ongoing" && (
        <button type="button" role="menuitem" onClick={run(() => onStatus("Completed", `"${program.name}" marked as completed`))} className={item}><CircleCheck className="h-4 w-4 text-slate-400" />Mark as completed</button>
      )}
      {program.status === "Completed" && (
        <button type="button" role="menuitem" onClick={run(() => onStatus("Ongoing", `"${program.name}" reopened`))} className={item}><RotateCcw className="h-4 w-4 text-slate-400" />Reopen</button>
      )}
      {program.status !== "Draft" && (
        <button type="button" role="menuitem" onClick={run(() => onStatus("Draft", `"${program.name}" moved to drafts`))} className={item}><FilePen className="h-4 w-4 text-slate-400" />Move to drafts</button>
      )}
      <div className="my-1 border-t border-slate-100" />
      <button type="button" role="menuitem" onClick={run(onDelete)} className={cn(item, "text-rose-600 hover:bg-rose-50")}><Trash2 className="h-4 w-4" />Delete</button>
    </div>
  );
}

const COMPLETION_LABEL: Record<Filters["completion"], string> = { any: "Any", low: "below 50%", mid: "50–79%", high: "80% and above" };

function FilterPopover({ value, months, onApply, onClose }: { value: Filters; months: string[]; onApply: (f: Filters) => void; onClose: () => void }) {
  const ref = useOutsideClose(onClose);
  const [draft, setDraft] = useState<Filters>(value);
  const select = "h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-[13px] text-ink-900 focus:border-brand-500 focus:outline-none";
  return (
    <div ref={ref} className="absolute right-0 top-11 z-30 w-80 rounded-xl border border-slate-100 bg-white p-4 shadow-lg">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-semibold text-ink-900">Filter programs</p>
        <button type="button" onClick={onClose} aria-label="Close filters" className="rounded p-1 text-slate-400 hover:bg-slate-100"><X className="h-4 w-4" /></button>
      </div>
      <p className="mb-1.5 text-xs font-medium text-slate-500">Category</p>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {PROGRAM_CATEGORIES.map((c) => {
          const on = draft.categories.includes(c);
          return (
            <button
              key={c}
              type="button"
              aria-pressed={on}
              onClick={() => setDraft((d) => ({ ...d, categories: on ? d.categories.filter((x) => x !== c) : [...d.categories, c] }))}
              className={cn("rounded-full border px-2.5 py-1 text-xs font-medium transition", on ? "border-brand-500 bg-brand-50 text-brand-700" : "border-slate-200 text-slate-600 hover:bg-slate-50")}
            >
              {c}
            </button>
          );
        })}
      </div>
      <label className="mb-3 block text-xs font-medium text-slate-500">
        Start month
        <span className="relative mt-1.5 block">
          <select value={draft.startMonth} onChange={(e) => setDraft((d) => ({ ...d, startMonth: e.target.value }))} className={cn(select, "appearance-none")}>
            <option value="">Any month</option>
            {months.map((m) => <option key={m} value={m}>{fmtMonth(m)}</option>)}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        </span>
      </label>
      <label className="mb-3 block text-xs font-medium text-slate-500">
        Enrollments
        <span className="relative mt-1.5 block">
          <select value={draft.enrollment} onChange={(e) => setDraft((d) => ({ ...d, enrollment: e.target.value as Filters["enrollment"] }))} className={cn(select, "appearance-none")}>
            <option value="any">Any</option>
            <option value="with">Has enrollments</option>
            <option value="without">No enrollments yet</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        </span>
      </label>
      <label className="mb-4 block text-xs font-medium text-slate-500">
        Completion
        <span className="relative mt-1.5 block">
          <select value={draft.completion} onChange={(e) => setDraft((d) => ({ ...d, completion: e.target.value as Filters["completion"] }))} className={cn(select, "appearance-none")}>
            {(Object.keys(COMPLETION_LABEL) as Filters["completion"][]).map((k) => <option key={k} value={k}>{COMPLETION_LABEL[k]}</option>)}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        </span>
      </label>
      <div className="flex justify-between gap-2">
        <button type="button" onClick={() => setDraft(NO_FILTERS)} className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100">Reset</button>
        <button type="button" onClick={() => onApply(draft)} className="rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700">Apply filters</button>
      </div>
    </div>
  );
}

type ProgramForm = Pick<OrgProgram, "name" | "description" | "category" | "startDate" | "endDate" | "status" | "trainer" | "capacity">;

function ProgramFormModal({ program, onClose, onSave }: { program?: OrgProgram; onClose: () => void; onSave: (v: ProgramForm) => void }) {
  const [v, setV] = useState<ProgramForm>(() =>
    program
      ? { name: program.name, description: program.description, category: program.category, startDate: program.startDate, endDate: program.endDate, status: program.status, trainer: program.trainer, capacity: program.capacity }
      : { name: "", description: "", category: PROGRAM_CATEGORIES[0], startDate: "2025-11-01", endDate: "2025-11-30", status: "Upcoming", trainer: "", capacity: 30 },
  );
  const [error, setError] = useState<string | null>(null);
  const input = "h-9 w-full rounded-lg border border-slate-200 px-2.5 text-[13px] text-ink-900 focus:border-brand-500 focus:outline-none";
  const set = <K extends keyof ProgramForm>(k: K, val: ProgramForm[K]) => setV((s) => ({ ...s, [k]: val }));

  return (
    <ModalShell title={program ? "Edit program" : "Create new program"} subtitle={program ? program.name : "Set up a training program for your organization"} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!v.name.trim()) return setError("Program name is required.");
          if (!v.startDate || !v.endDate) return setError("Start and end dates are required.");
          if (v.endDate < v.startDate) return setError("End date must be on or after the start date.");
          if (!(v.capacity > 0)) return setError("Capacity must be at least 1.");
          if (program && v.capacity < program.enrolled) return setError(`Capacity can’t be lower than the ${program.enrolled} learners already enrolled.`);
          onSave({ ...v, name: v.name.trim(), description: v.description.trim() || "No description yet", trainer: v.trainer.trim() || "To be assigned" });
        }}
        className="grid grid-cols-2 gap-3 text-xs font-medium text-slate-600"
      >
        <label className="col-span-2 flex flex-col gap-1">Program name<input autoFocus value={v.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Negotiation Skills" className={input} /></label>
        <label className="col-span-2 flex flex-col gap-1">Description<input value={v.description} onChange={(e) => set("description", e.target.value)} placeholder="One line about the program" className={input} /></label>
        <label className="flex flex-col gap-1">Category
          <select value={v.category} onChange={(e) => set("category", e.target.value)} className={input}>{PROGRAM_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        </label>
        <label className="flex flex-col gap-1">Status
          <select value={v.status} onChange={(e) => set("status", e.target.value as ProgramStatus)} className={input}>{(["Draft", "Upcoming", "Ongoing", "Completed"] as ProgramStatus[]).map((s) => <option key={s}>{s}</option>)}</select>
        </label>
        <label className="flex flex-col gap-1">Start date<input type="date" value={v.startDate} onChange={(e) => set("startDate", e.target.value)} className={input} /></label>
        <label className="flex flex-col gap-1">End date<input type="date" value={v.endDate} min={v.startDate} onChange={(e) => set("endDate", e.target.value)} className={input} /></label>
        <label className="flex flex-col gap-1">Trainer<input value={v.trainer} onChange={(e) => set("trainer", e.target.value)} placeholder="Trainer name" className={input} /></label>
        <label className="flex flex-col gap-1">Capacity<input type="number" min={1} value={v.capacity} onChange={(e) => set("capacity", Number(e.target.value))} className={input} /></label>
        {error && <p className="col-span-2 text-[12px] text-rose-600">{error}</p>}
        <div className="col-span-2 mt-2 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
          <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-700">
            {program ? <Pencil className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {program ? "Save changes" : "Create program"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
