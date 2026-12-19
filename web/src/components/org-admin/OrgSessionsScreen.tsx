"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  BarChart3,
  BookOpen,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  Download,
  Eye,
  Monitor,
  MoreHorizontal,
  Pencil,
  PlayCircle,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserCog,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import {
  ActionRow,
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
  QuoteHero,
  Select,
  Small,
  SortHead,
  TargetLineChart,
  type SortState,
} from "@/components/org-admin/ui";
import { combineStatus, usePlatformCollection } from "@/lib/usePlatformCollection";
import {
  DAY_MS,
  SESSION_FORMATS,
  SESSION_STATUSES,
  SESSION_TRAINERS,
  SESSION_TYPES,
  SESSIONS_NOW,
  TRAINER_PHOTOS,
  TREND,
  attendanceRate,
  type OrgSessionRecord,
  type OrgSessionUpdate,
  type SessionFormat,
  type SessionStatus,
  type SessionType,
  type SessionUpdateKind,
} from "@/lib/data/orgSessions";
import { cn } from "@/lib/utils";

const ALL_TYPES = "All Session Types";
const ALL_TRAINERS = "All Trainers";
const ALL_STATUSES = "All Statuses";
const ALL_FORMATS = "All Formats";
const ALL_DATES = "All Dates";
const DATE_OPTIONS = [ALL_DATES, "Next 7 days", "Next 30 days", "Later than 30 days", "Past 30 days", "Older"] as const;
const FOOTER: [string, string] = ["People develop people. Together.", "Learn · Grow · Perform"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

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
const TODAY = dateMs(isoLocal(SESSIONS_NOW));
const MONTH_KEY = isoLocal(SESSIONS_NOW).slice(0, 7);
const PREV_MONTH_KEY = TREND[TREND.length - 2].key;
const daysFromToday = (iso: string) => Math.round((dateMs(iso) - TODAY) / DAY_MS);
const fmtDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${MONTHS[m - 1]} ${String(d).padStart(2, "0")}, ${y}`;
};
/** "10:00" + 2 h → ["10:00 AM", "12:00 PM"] */
const toSlot = (hhmm: string, hours: number): [string, string] => {
  const [h, m] = hhmm.split(":").map(Number);
  const label = (hh: number) => `${((hh + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${hh % 24 < 12 ? "AM" : "PM"}`;
  return [label(h), label(h + hours)];
};

function ago(ms: number) {
  const h = Math.floor(Math.max(0, SESSIONS_NOW - ms) / 3600_000);
  if (h < 1) return "Just now";
  if (h < 24) return `${h} hour${h > 1 ? "s" : ""} ago`;
  const d = Math.floor(h / 24);
  return d < 7 ? `${d} day${d > 1 ? "s" : ""} ago` : `${Math.floor(d / 7)} week${d >= 14 ? "s" : ""} ago`;
}

const FORMAT_PILL: Record<SessionFormat, string> = {
  Virtual: "bg-[#e8f0ff] text-[#1a5cff]",
  "In-person": "bg-[#fff1e6] text-[#ea580c]",
  Hybrid: "bg-[#f3eaff] text-[#7c3aed]",
  Other: "bg-[#dcfce7] text-[#15803d]",
};
const FORMAT_COLOR: Record<SessionFormat, string> = { Virtual: "#3a86f7", "In-person": "#f59e0b", Hybrid: "#a78bfa", Other: "#22c55e" };
const STATUS_PILL: Record<SessionStatus, string> = {
  Completed: "bg-[#dcfce7] text-[#15803d]",
  Upcoming: "bg-[#e8f0ff] text-[#1a5cff]",
  Scheduled: "bg-[#f3eaff] text-[#7c3aed]",
  Pending: "bg-[#fff1e6] text-[#ea580c]",
};
const TYPE_ICON: Record<SessionType, { icon: ReactNode; tone: string }> = {
  Workshop: { icon: <ShieldCheck className="h-3.5 w-3.5" />, tone: "bg-emerald-50 text-emerald-600" },
  Webinar: { icon: <Monitor className="h-3.5 w-3.5" />, tone: "bg-blue-50 text-blue-600" },
  Classroom: { icon: <Users className="h-3.5 w-3.5" />, tone: "bg-violet-50 text-violet-600" },
  Coaching: { icon: <UserCog className="h-3.5 w-3.5" />, tone: "bg-amber-50 text-amber-600" },
  Onboarding: { icon: <BookOpen className="h-3.5 w-3.5" />, tone: "bg-sky-50 text-sky-600" },
};

type SortKey = "title" | "course" | "trainer" | "date" | "format" | "enrolled" | "attendance" | "status";

type Modal =
  | { kind: "view"; id: string }
  | { kind: "form"; id: string | null }
  | { kind: "trainer"; id?: string }
  | { kind: "attendance"; id?: string }
  | { kind: "delete"; ids: string[] }
  | { kind: "upcoming" }
  | { kind: "trend" }
  | { kind: "formats" }
  | { kind: "updates" }
  | null;

export function OrgSessionsScreen() {
  const [sessions, setSessions, s1, r1] = usePlatformCollection<OrgSessionRecord>("org.sessionDirectory");
  const [updates, setUpdates, s2, r2] = usePlatformCollection<OrgSessionUpdate>("org.sessionUpdates");
  const status = combineStatus(s1, s2);

  const [search, setSearch] = useState("");
  const [type, setType] = useState<string>(ALL_TYPES);
  const [trainer, setTrainer] = useState<string>(ALL_TRAINERS);
  const [statusFilter, setStatusFilter] = useState<string>(ALL_STATUSES);
  const [format, setFormat] = useState<string>(ALL_FORMATS);
  const [dates, setDates] = useState<string>(ALL_DATES);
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
  useEffect(() => setPage(1), [search, type, trainer, statusFilter, format, dates, sort, perPage]);
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => !(e.target as HTMLElement).closest(`[data-menu="${menu}"]`) && setMenu(null);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  const hasFilters = !!search.trim() || type !== ALL_TYPES || trainer !== ALL_TRAINERS || statusFilter !== ALL_STATUSES || format !== ALL_FORMATS || dates !== ALL_DATES;
  const resetFilters = () => {
    setSearch("");
    setType(ALL_TYPES);
    setTrainer(ALL_TRAINERS);
    setStatusFilter(ALL_STATUSES);
    setFormat(ALL_FORMATS);
    setDates(ALL_DATES);
  };
  const scrollToTable = () => tableRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  const trainers = useMemo(() => [...new Set([...SESSION_TRAINERS, ...sessions.map((s) => s.trainer)])], [sessions]);

  // every widget on the screen is built from this filtered list
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sessions.filter((s) => {
      if (type !== ALL_TYPES && s.type !== type) return false;
      if (trainer !== ALL_TRAINERS && s.trainer !== trainer) return false;
      if (statusFilter !== ALL_STATUSES && s.status !== statusFilter) return false;
      if (format !== ALL_FORMATS && s.format !== format) return false;
      if (dates !== ALL_DATES) {
        const d = daysFromToday(s.date);
        if (dates === "Next 7 days" && !(d >= 0 && d <= 7)) return false;
        if (dates === "Next 30 days" && !(d >= 0 && d <= 30)) return false;
        if (dates === "Later than 30 days" && !(d > 30)) return false;
        if (dates === "Past 30 days" && !(d < 0 && d >= -30)) return false;
        if (dates === "Older" && !(d < -30)) return false;
      }
      return !q || [s.title, s.course, s.trainer, s.type, s.location].some((v) => v.toLowerCase().includes(q));
    });
  }, [sessions, search, type, trainer, statusFilter, format, dates]);

  const sorted = useMemo(() => {
    if (!sort) return filtered;
    const order = SESSION_STATUSES;
    const val = (s: OrgSessionRecord) =>
      sort.key === "date" ? dateMs(s.date) + (s.start.includes("PM") ? 12 : 0) * 3600_000 : sort.key === "attendance" ? attendanceRate(s) ?? -1 : sort.key === "status" ? order.indexOf(s.status) : s[sort.key];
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

  const trend = useMemo(
    () =>
      TREND.map((m) => {
        const list = filtered.filter((s) => s.status === "Completed" && s.date.startsWith(m.key));
        const rates = list.map((s) => attendanceRate(s)).filter((v): v is number => v !== null);
        return { ...m, value: rates.length ? Math.round(mean(rates)) : null, sessions: rates.length };
      }),
    [filtered],
  );

  const kpi = useMemo(() => {
    const cut = SESSIONS_NOW - 30 * DAY_MS;
    const change = (now: number, prev: number) => (prev ? Math.round(((now - prev) / prev) * 100) : now ? 100 : 0);
    const total = filtered.length;
    const upcoming = filtered.filter((s) => (s.status === "Upcoming" || s.status === "Scheduled") && daysFromToday(s.date) >= 0 && daysFromToday(s.date) <= 30).length;
    const completed = filtered.filter((s) => s.status === "Completed").length;
    const virtual = filtered.filter((s) => s.format === "Virtual").length;
    const pending = filtered.filter((s) => s.status === "Pending").length;
    const att = trend.find((t) => t.key === MONTH_KEY)?.value ?? null;
    const prevAtt = trend.find((t) => t.key === PREV_MONTH_KEY)?.value ?? null;
    return {
      total,
      totalTrend: change(total, filtered.filter((s) => s.createdAt < cut).length),
      upcoming,
      upcomingTrend: change(upcoming, filtered.filter((s) => s.wasUpcoming).length),
      completed,
      completedTrend: change(completed, filtered.filter((s) => s.status === "Completed" && dateMs(s.date) < cut).length),
      attendance: att,
      attendanceTrend: att !== null && prevAtt ? Math.round(((att - prevAtt) / prevAtt) * 100) : 0,
      virtual,
      virtualTrend: change(virtual, filtered.filter((s) => s.format === "Virtual" && s.createdAt < cut).length),
      pending,
      pendingTrend: change(pending, filtered.filter((s) => s.wasPending).length),
    };
  }, [filtered, trend]);

  const formats = useMemo(() => SESSION_FORMATS.map((f) => ({ key: f, label: f, color: FORMAT_COLOR[f], value: filtered.filter((s) => s.format === f).length })), [filtered]);
  // the next sessions on the calendar (everything not waiting for approval)
  const next = useMemo(
    () => filtered.filter((s) => s.status !== "Pending" && daysFromToday(s.date) >= 0).sort((a, b) => dateMs(a.date) - dateMs(b.date) || a.start.localeCompare(b.start)),
    [filtered],
  );
  const titles = useMemo(() => new Set(filtered.map((s) => s.title)), [filtered]);
  const feed = useMemo(() => updates.filter((u) => titles.has(u.session)).sort((a, b) => b.at - a.at), [updates, titles]);

  /* ---------------- mutations ---------------- */

  const log = (who: string, text: string, session: string, kind: SessionUpdateKind) =>
    setUpdates((list) => [{ id: uid("su"), trainer: who, text, session, kind, at: Date.now() }, ...list]);

  const patch = (ids: string[], fn: (s: OrgSessionRecord) => Partial<OrgSessionRecord>) =>
    setSessions((list) => list.map((s) => (ids.includes(s.id) ? { ...s, ...fn(s) } : s)));

  const approve = (ids: string[]) => {
    const targets = sessions.filter((s) => ids.includes(s.id) && s.status === "Pending");
    patch(targets.map((s) => s.id), (s) => ({ status: daysFromToday(s.date) <= 14 ? "Upcoming" : "Scheduled" }));
    targets.forEach((s) => log(s.trainer, "Session approved", s.title, "approved"));
    setToast(targets.length ? `${targets.length} session${targets.length > 1 ? "s" : ""} approved` : "No pending sessions selected");
  };

  const reschedule = (s: OrgSessionRecord, days: number) => {
    const date = isoLocal(dateMs(s.date) + days * DAY_MS);
    patch([s.id], () => ({ date }));
    log(s.trainer, "Updated session schedule", s.title, "updated");
    setToast(`${s.title} moved to ${fmtDate(date)}`);
  };

  const duplicate = (s: OrgSessionRecord) => {
    const copy: OrgSessionRecord = { ...s, id: uid("ses"), date: isoLocal(Math.max(dateMs(s.date), TODAY) + 7 * DAY_MS), status: "Pending", attended: null, createdAt: Date.now(), wasUpcoming: false, wasPending: false };
    setSessions((list) => [copy, ...list]);
    log(s.trainer, "New session created", s.title, "created");
    setToast(`Copy of ${s.title} created for ${fmtDate(copy.date)} (pending approval)`);
  };

  const exportCsv = (rows: OrgSessionRecord[]) => {
    if (!rows.length) return setToast("Nothing to export.");
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const csv = [
      "Session Title,Course,Type,Trainer,Date,Start,End,Format,Location,Enrolled,Attended,Attendance %,Status",
      ...rows.map((s) => [s.title, s.course, s.type, s.trainer, s.date, s.start, s.end, s.format, s.location, s.enrolled, s.attended ?? "", attendanceRate(s) ?? "", s.status].map(esc).join(",")),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "sessions.csv";
    a.click();
    URL.revokeObjectURL(url);
    setToast(`Exported ${rows.length} session${rows.length > 1 ? "s" : ""}.`);
  };

  const shell = (children: ReactNode) => (
    <AppShell screenLabel="Screen 8" sidebarFooter={FOOTER} showHeaderTitle={false} searchPlaceholder="Search for employees, courses, trainers, or anything...">
      {children}
    </AppShell>
  );

  if (status !== "ready") return shell(<PlatformDataState status={status} onRetry={() => { void r1(); void r2(); }} />);

  const selectedIds = Array.from(selected).filter((id) => sessions.some((s) => s.id === id));
  const viewing = modal?.kind === "view" ? sessions.find((s) => s.id === modal.id) : undefined;
  const editing = modal?.kind === "form" && modal.id ? sessions.find((s) => s.id === modal.id) : undefined;
  const toggle = (set: (fn: (v: string) => string) => void, all: string, value: string) => set((v) => (v === value ? all : value));
  const attendanceTargets = sessions.filter((s) => daysFromToday(s.date) <= 0 && s.status !== "Pending");

  return shell(
    <>
      <QuoteHero
        breadcrumb="Organization Admin / HR-L&D — Screen 8"
        title="Sessions"
        description="Manage training sessions, schedules, attendance, delivery mode, and facilitators across the organization."
        quote={["People Learn", "A Brighter Tomorrow"]}
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <PillKpi onClick={() => { resetFilters(); setSort(null); scrollToTable(); }} icon={<CalendarDays className="h-5 w-5" />} tone="bg-[#e8f0ff] text-[#1a5cff]" label="Total Sessions" value={fmt(kpi.total)} trend={kpi.totalTrend} suffix="%" sub="from last month" />
        <PillKpi active={dates === "Next 30 days"} onClick={() => { toggle(setDates, ALL_DATES, "Next 30 days"); scrollToTable(); }} icon={<PlayCircle className="h-5 w-5" />} tone="bg-[#dcfce7] text-[#16a34a]" label="Upcoming Sessions" value={fmt(kpi.upcoming)} trend={kpi.upcomingTrend} suffix="%" sub="Next 30 days" />
        <PillKpi active={statusFilter === "Completed"} onClick={() => { toggle(setStatusFilter, ALL_STATUSES, "Completed"); scrollToTable(); }} icon={<CheckCircle2 className="h-5 w-5" />} tone="bg-[#dcfce7] text-[#16a34a]" label="Completed Sessions" value={fmt(kpi.completed)} trend={kpi.completedTrend} suffix="%" sub="from last month" />
        <PillKpi onClick={() => setModal({ kind: "trend" })} icon={<Users className="h-5 w-5" />} tone="bg-[#ffedd5] text-[#ea580c]" label="Average Attendance Rate" value={kpi.attendance === null ? "—" : `${kpi.attendance}%`} trend={kpi.attendanceTrend} suffix="%" sub="across this month's sessions" />
        <PillKpi active={format === "Virtual"} onClick={() => { toggle(setFormat, ALL_FORMATS, "Virtual"); scrollToTable(); }} icon={<Monitor className="h-5 w-5" />} tone="bg-[#f3eaff] text-[#7c3aed]" label="Virtual Sessions" value={fmt(kpi.virtual)} trend={kpi.virtualTrend} suffix="%" sub={`${pct(kpi.virtual, kpi.total)}% of total`} />
        <PillKpi active={statusFilter === "Pending"} invert onClick={() => { toggle(setStatusFilter, ALL_STATUSES, "Pending"); scrollToTable(); }} icon={<Clock className="h-5 w-5" />} tone="bg-[#ffe4e6] text-[#e11d48]" label="Pending Approvals" value={fmt(kpi.pending)} trend={kpi.pendingTrend} suffix="%" sub="Require attention" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_330px]">
        <div className="flex min-w-0 flex-col gap-4">
          {/* DIRECTORY */}
          <section ref={tableRef} className="scroll-mt-5 rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="flex flex-col gap-3 p-4 pb-3">
              <h2 className="text-[17px] font-bold text-[#0f1b3d]">Sessions Directory</h2>
              <div className="flex flex-wrap items-start gap-2">
                <div className="relative min-w-[220px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search sessions by title, course, trainer, or keyword..."
                    className="h-9 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-[12.5px] placeholder:text-slate-400 focus:border-[#1a5cff] focus:outline-none" />
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-[124px_124px_100px_auto]">
                  <Select value={type} onChange={setType} options={[ALL_TYPES, ...SESSION_TYPES]} label="Session type" />
                  <Select value={trainer} onChange={setTrainer} options={[ALL_TRAINERS, ...trainers]} label="Trainer" />
                  <Select value={statusFilter} onChange={setStatusFilter} options={[ALL_STATUSES, ...SESSION_STATUSES]} label="Status" />
                  <button type="button" onClick={() => setModal({ kind: "form", id: null })} className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#1a5cff] px-3.5 text-[12.5px] font-semibold text-white hover:bg-[#1450e6]">
                    <Plus className="h-4 w-4" />Add Session
                  </button>
                  <Select value={format} onChange={setFormat} options={[ALL_FORMATS, ...SESSION_FORMATS]} label="Format" />
                  <Select value={dates} onChange={setDates} options={DATE_OPTIONS} label="Dates" />
                  {hasFilters && (
                    <button type="button" onClick={resetFilters} className="h-9 rounded-lg bg-[#eef4ff] px-3 text-[12.5px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Reset</button>
                  )}
                </div>
              </div>
              {selectedIds.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg bg-[#f5f8ff] px-3 py-2 text-[12px]">
                  <span className="font-semibold text-[#0f1b3d]">{selectedIds.length} selected</span>
                  <Small onClick={() => approve(selectedIds)} icon={<CheckCircle2 className="h-3.5 w-3.5" />}>Approve</Small>
                  <Small onClick={() => exportCsv(sessions.filter((s) => selected.has(s.id)))} icon={<Download className="h-3.5 w-3.5" />}>Export</Small>
                  <Small onClick={() => setModal({ kind: "delete", ids: selectedIds })} icon={<Trash2 className="h-3.5 w-3.5" />}>Delete</Small>
                  <button type="button" onClick={() => setSelected(new Set())} className="ml-auto text-slate-500 hover:text-slate-700">Clear</button>
                </div>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-[11px]">
                <thead>
                  <tr className="whitespace-nowrap border-y border-slate-100 bg-[#f8fafc] text-left font-semibold text-[#334155]">
                    <th className="w-7 py-2.5 pl-3">
                      <input type="checkbox" aria-label="Select page" className="h-3.5 w-3.5 accent-[#1a5cff]" checked={pageRows.length > 0 && pageRows.every((s) => selected.has(s.id))}
                        onChange={() => { const all = pageRows.every((s) => selected.has(s.id)); setSelected((prev) => { const n = new Set(prev); pageRows.forEach((s) => (all ? n.delete(s.id) : n.add(s.id))); return n; }); }} />
                    </th>
                    <th className="px-1 py-2.5"><SortHead label="Session Title" k="title" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5"><SortHead label="Course" k="course" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5"><SortHead label="Trainer" k="trainer" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5"><SortHead label="Date & Time" k="date" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5"><SortHead label="Format" k="format" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5"><SortHead label="Enrolled" k="enrolled" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5"><SortHead label="Attendance" k="attendance" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5"><SortHead label="Status" k="status" sort={sort} setSort={setSort} /></th>
                    <th className="py-2.5 pl-1 pr-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[#334155]">
                  {pageRows.map((s) => {
                    const ic = TYPE_ICON[s.type];
                    const rate = attendanceRate(s);
                    return (
                      <tr key={s.id} className={cn("hover:bg-slate-50/70", selected.has(s.id) && "bg-[#f5f8ff]")}>
                        <td className="py-2 pl-3">
                          <input type="checkbox" aria-label={`Select ${s.title}`} className="h-3.5 w-3.5 accent-[#1a5cff]" checked={selected.has(s.id)}
                            onChange={() => setSelected((prev) => { const n = new Set(prev); if (n.has(s.id)) n.delete(s.id); else n.add(s.id); return n; })} />
                        </td>
                        <td className="px-1 py-2">
                          <button type="button" onClick={() => setModal({ kind: "view", id: s.id })} className="flex items-center gap-2 text-left font-medium text-[#0f1b3d] hover:text-[#1a5cff]">
                            <span className={cn("flex h-6 w-6 flex-none items-center justify-center rounded-md", ic.tone)}>{ic.icon}</span>
                            <span className="max-w-[118px] leading-tight">{s.title}</span>
                          </button>
                        </td>
                        <td className="max-w-[100px] truncate px-1 py-2 text-slate-500" title={s.course}>{s.course}</td>
                        <td className="px-1 py-2">
                          <button type="button" onClick={() => setTrainer(s.trainer)} title={`Show ${s.trainer}'s sessions`} className="flex items-center gap-1.5 whitespace-nowrap text-left hover:text-[#1a5cff]">
                            <PersonAvatar name={s.trainer} url={TRAINER_PHOTOS[s.trainer]} size={22} />{s.trainer}
                          </button>
                        </td>
                        <td className="whitespace-nowrap px-1 py-2 leading-tight"><span className="block text-[#0f1b3d]">{fmtDate(s.date)}</span><span className="text-[10.5px] text-slate-500">{s.start} – {s.end}</span></td>
                        <td className="px-1 py-2"><button type="button" onClick={() => setFormat(s.format)} className={cn("whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-semibold", FORMAT_PILL[s.format])}>{s.format}</button></td>
                        <td className="px-1 py-2 text-center">{s.enrolled}</td>
                        <td className="whitespace-nowrap px-1 py-2 text-center">{rate === null ? "-" : `${s.attended} (${rate}%)`}</td>
                        <td className="px-1 py-2"><button type="button" onClick={() => setStatusFilter(s.status)} className={cn("whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-semibold", STATUS_PILL[s.status])}>{s.status}</button></td>
                        <td className="py-2 pl-1 pr-3 text-center">
                          <div className="relative inline-block" data-menu={s.id}>
                            <button type="button" aria-label={`Actions for ${s.title}`} onClick={() => setMenu((m) => (m === s.id ? null : s.id))} className="rounded-md p-1 text-slate-600 hover:bg-slate-100"><MoreHorizontal className="h-4 w-4" /></button>
                            {menu === s.id && (
                              <div role="menu" className="absolute right-0 top-7 z-30 w-48 overflow-hidden rounded-xl border border-slate-100 bg-white py-1 text-left shadow-lg">
                                <MenuItem icon={<Eye className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "view", id: s.id }); }}>View details</MenuItem>
                                <MenuItem icon={<Pencil className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "form", id: s.id }); }}>Edit session</MenuItem>
                                <MenuItem icon={<UserCog className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "trainer", id: s.id }); }}>Assign trainer</MenuItem>
                                {s.status === "Pending" && <MenuItem icon={<CheckCircle2 className="h-4 w-4" />} onClick={() => { setMenu(null); approve([s.id]); }}>Approve</MenuItem>}
                                {daysFromToday(s.date) <= 0 && s.status !== "Pending" && <MenuItem icon={<ClipboardCheck className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "attendance", id: s.id }); }}>{s.status === "Completed" ? "Update attendance" : "Record attendance"}</MenuItem>}
                                {s.status !== "Completed" && <MenuItem icon={<CalendarClock className="h-4 w-4" />} onClick={() => { setMenu(null); reschedule(s, 7); }}>Postpone 1 week</MenuItem>}
                                <MenuItem icon={<Copy className="h-4 w-4" />} onClick={() => { setMenu(null); duplicate(s); }}>Duplicate</MenuItem>
                                <div className="my-1 border-t border-slate-100" />
                                <MenuItem danger icon={<Trash2 className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "delete", ids: [s.id] }); }}>{s.status === "Completed" ? "Delete" : "Cancel session"}</MenuItem>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {pageRows.length === 0 && (
                    <tr>
                      <td colSpan={10} className="px-4 py-10 text-center text-[12.5px] text-slate-500">
                        No sessions match the current filters.{" "}
                        <button type="button" onClick={resetFilters} className="font-semibold text-[#1a5cff] hover:underline">Reset filters</button>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 text-[12.5px] text-slate-600 md:flex-row md:items-center md:justify-between">
              <span>Showing {sorted.length ? (safePage - 1) * perPage + 1 : 0}–{Math.min(safePage * perPage, sorted.length)} of {sorted.length} sessions</span>
              <Pages page={safePage} total={totalPages} onChange={setPage} edges />
              <label className="flex items-center gap-2">
                Rows per page
                <Select value={String(perPage)} onChange={(v) => setPerPage(Number(v))} options={["8", "16", "32"]} label="Rows per page" className="w-[64px]" />
              </label>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            {/* UPCOMING */}
            <Card title="Upcoming Sessions" onViewAll={() => setModal({ kind: "upcoming" })}>
              {next.length ? <ul className="divide-y divide-slate-100">{next.slice(0, 5).map((s) => <UpcomingRow key={s.id} s={s} onClick={() => setModal({ kind: "view", id: s.id })} />)}</ul> : <Empty>No upcoming sessions in this view.</Empty>}
            </Card>

            {/* ATTENDANCE TREND */}
            <Card title="Attendance Trend" onViewAll={() => setModal({ kind: "trend" })}>
              {trend.some((t) => t.value !== null) ? <TargetLineChart points={trend} seriesLabel="Attendance Rate" targetLabel="Target Rate" ariaLabel="Attendance trend" /> : <Empty>No completed sessions in this view.</Empty>}
            </Card>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          {/* FORMAT DISTRIBUTION */}
          <Card title="Session Format Distribution" onViewAll={() => setModal({ kind: "formats" })}>
            {kpi.total ? (
              <div className="flex items-center gap-4 py-1">
                <BigDonut rows={formats} total={kpi.total} active={format === ALL_FORMATS ? null : format} centerLabel="Sessions" size={134} stroke={19} gap={0} large onSelect={(k) => toggle(setFormat, ALL_FORMATS, k)} />
                <ul className="min-w-0 flex-1 space-y-3">
                  {formats.map((r) => (
                    <li key={r.key}>
                      <button type="button" onClick={() => toggle(setFormat, ALL_FORMATS, r.key)} className={cn("flex w-full items-center justify-between gap-2 rounded px-1 py-0.5 text-[12px] hover:bg-slate-50", format === r.key && "bg-[#eef4ff]")}>
                        <span className="flex items-center gap-2 text-[#334155]"><span className="h-3 w-3 rounded-full" style={{ background: r.color }} />{r.label}</span>
                        <span className="whitespace-nowrap font-semibold text-[#0f1b3d]">{r.value} ({pct(r.value, kpi.total)}%)</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : <Empty>No sessions in this view.</Empty>}
          </Card>

          {/* RECENT UPDATES */}
          <Card title="Recent Session Updates" onViewAll={() => setModal({ kind: "updates" })}>
            {feed.length ? <ul className="space-y-1">{feed.slice(0, 5).map((u) => <UpdateRow key={u.id} u={u} onClick={() => { const s = sessions.find((x) => x.title === u.session); if (s) setModal({ kind: "view", id: s.id }); }} />)}</ul> : <Empty>No recent updates for these sessions.</Empty>}
          </Card>

          {/* QUICK ACTIONS */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <h2 className="mb-3 text-[16px] font-bold text-[#0f1b3d]">Quick Actions</h2>
            <div className="space-y-2">
              <ActionRow icon={<CalendarPlus className="h-4 w-4" />} tone="bg-[#1a5cff]" title="Create Session" sub="Schedule a new training session" onClick={() => setModal({ kind: "form", id: null })} />
              <ActionRow icon={<UserCog className="h-4 w-4" />} tone="bg-[#8b5cf6]" title="Assign Trainer" sub="Assign a trainer or facilitator" onClick={() => setModal({ kind: "trainer" })} />
              <ActionRow icon={<Users className="h-4 w-4" />} tone="bg-[#16a34a]" title="Manage Attendance" sub="View and update session attendance" onClick={() => setModal({ kind: "attendance" })} />
              <ActionRow icon={<BarChart3 className="h-4 w-4" />} tone="bg-[#f97316]" title="View Session Reports" sub="Analyze session performance and feedback" href="/reports" />
            </div>
          </section>
        </div>
      </div>

      {/* ---------------- modals ---------------- */}

      {viewing && (
        <ModalShell title={viewing.title} subtitle={`${viewing.course} · ${viewing.type}`} onClose={() => setModal(null)}>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
            <Detail label="Trainer" value={viewing.trainer} />
            <Detail label="Status" value={viewing.status} />
            <Detail label="Date" value={fmtDate(viewing.date)} />
            <Detail label="Time" value={`${viewing.start} – ${viewing.end}`} />
            <Detail label="Format" value={viewing.format} />
            <Detail label="Location" value={viewing.location} />
            <Detail label="Enrolled" value={fmt(viewing.enrolled)} />
            <Detail label="Attendance" value={attendanceRate(viewing) === null ? "Not recorded yet" : `${viewing.attended} of ${viewing.enrolled} (${attendanceRate(viewing)}%)`} />
          </dl>
          <Footer>
            <button type="button" onClick={() => setModal({ kind: "form", id: viewing.id })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Pencil className="h-3.5 w-3.5" />Edit</button>
            {viewing.status === "Pending" && <button type="button" onClick={() => { approve([viewing.id]); setModal(null); }} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><CheckCircle2 className="h-3.5 w-3.5" />Approve</button>}
            {daysFromToday(viewing.date) <= 0 && viewing.status !== "Pending" && <button type="button" onClick={() => setModal({ kind: "attendance", id: viewing.id })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><ClipboardCheck className="h-3.5 w-3.5" />Attendance</button>}
            <PrimaryButton onClick={() => setModal(null)}>Done</PrimaryButton>
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "form" && (
        <FormModal
          title={editing ? "Edit session" : "Create session"}
          subtitle={editing ? editing.title : "Schedule a new training session (it starts as pending approval)"}
          submitLabel={editing ? "Save changes" : "Create session"}
          onClose={() => setModal(null)}
          fields={[
            { name: "title", label: "Session title", placeholder: "e.g. Coaching for New Managers", initial: editing?.title ?? "" },
            { name: "course", label: "Course", placeholder: "e.g. Leadership Essentials", initial: editing?.course ?? "" },
            { name: "type", label: "Session type", options: SESSION_TYPES, initial: editing?.type },
            { name: "trainer", label: "Trainer", options: trainers, initial: editing?.trainer },
            { name: "date", label: "Date", type: "date", initial: editing?.date ?? isoLocal(SESSIONS_NOW + 7 * DAY_MS) },
            { name: "start", label: "Start time", type: "time", initial: "10:00" },
            { name: "hours", label: "Duration (hours)", options: ["1", "2", "3", "4"], initial: "2" },
            { name: "format", label: "Format", options: SESSION_FORMATS, initial: editing?.format },
            { name: "enrolled", label: "Seats / enrolled", type: "number", initial: String(editing?.enrolled ?? 20) },
            { name: "location", label: "Room / link", placeholder: "e.g. Training Room A or Zoom", initial: editing?.location ?? "" },
          ]}
          onSubmit={(v) => {
            const title = v.title.trim();
            const enrolled = Number(v.enrolled);
            if (!title) return "Session title is required.";
            if (!v.date) return "Choose a date.";
            if (!editing && dateMs(v.date) < TODAY) return "New sessions must be scheduled from today onwards.";
            if (!v.start) return "Choose a start time.";
            if (!Number.isInteger(enrolled) || enrolled < 1 || enrolled > 500) return "Seats must be between 1 and 500.";
            const [start, end] = toSlot(v.start, Number(v.hours));
            const clash = sessions.find((s) => s.trainer === v.trainer && s.date === v.date && s.start === start && s.id !== editing?.id);
            if (clash) return `${v.trainer} already runs "${clash.title}" at that time.`;
            const fields = { title, course: v.course.trim() || title, type: v.type as SessionType, trainer: v.trainer, date: v.date, start, end, format: v.format as SessionFormat, enrolled, location: v.location.trim() || (v.format === "Virtual" ? "Zoom" : "Training Room A") };
            if (editing) {
              setSessions((list) => list.map((s) => (s.id === editing.id ? { ...s, ...fields, attended: s.attended === null ? null : Math.min(s.attended, enrolled) } : s)));
              if (editing.title !== title) setUpdates((list) => list.map((u) => (u.session === editing.title ? { ...u, session: title } : u)));
              log(v.trainer, editing.date !== v.date || editing.start !== start ? "Updated session schedule" : "Session details updated", title, "updated");
              setToast(`${title} updated`);
            } else {
              setSessions((list) => [{ id: uid("ses"), ...fields, attended: null, status: "Pending", createdAt: Date.now(), wasUpcoming: false, wasPending: false }, ...list]);
              log(v.trainer, "New session created", title, "created");
              setSort(null);
              setToast(`${title} created — waiting for approval`);
            }
            setModal(null);
            return null;
          }}
        />
      )}

      {modal?.kind === "trainer" && (
        <FormModal
          title="Assign trainer"
          subtitle="Choose a session and the trainer who will run it"
          submitLabel="Assign"
          onClose={() => setModal(null)}
          fields={[
            { name: "session", label: "Session", options: sessions.filter((s) => s.status !== "Completed").sort((a, b) => dateMs(a.date) - dateMs(b.date)).map((s) => `${s.title} · ${fmtDate(s.date)}`), initial: (() => { const s = sessions.find((x) => x.id === modal.id); return s ? `${s.title} · ${fmtDate(s.date)}` : undefined; })() },
            { name: "trainer", label: "Trainer", options: trainers },
          ]}
          onSubmit={(v) => {
            const s = sessions.find((x) => `${x.title} · ${fmtDate(x.date)}` === v.session);
            if (!s) return "Choose a session.";
            if (s.trainer === v.trainer) return `${v.trainer} already runs this session.`;
            const clash = sessions.find((x) => x.trainer === v.trainer && x.date === s.date && x.start === s.start && x.id !== s.id);
            if (clash) return `${v.trainer} already runs "${clash.title}" at that time.`;
            patch([s.id], () => ({ trainer: v.trainer }));
            log(v.trainer, `Assigned as trainer (was ${s.trainer})`, s.title, "trainer");
            setToast(`${v.trainer} now runs ${s.title}`);
            setModal(null);
            return null;
          }}
        />
      )}

      {modal?.kind === "attendance" && (
        <FormModal
          title="Manage attendance"
          subtitle="Record how many enrolled learners attended — the session is marked completed"
          submitLabel="Save attendance"
          onClose={() => setModal(null)}
          fields={[
            { name: "session", label: "Session (held today or earlier)", options: attendanceTargets.sort((a, b) => dateMs(b.date) - dateMs(a.date)).map((s) => `${s.title} · ${fmtDate(s.date)}`), initial: (() => { const s = sessions.find((x) => x.id === modal.id); return s ? `${s.title} · ${fmtDate(s.date)}` : undefined; })() },
            { name: "attended", label: "Learners attended", type: "number", initial: String(sessions.find((x) => x.id === modal.id)?.attended ?? "") },
          ]}
          onSubmit={(v) => {
            const s = attendanceTargets.find((x) => `${x.title} · ${fmtDate(x.date)}` === v.session);
            const n = Number(v.attended);
            if (!s) return "Choose a session.";
            if (!Number.isInteger(n) || n < 0 || n > s.enrolled) return `Attendance must be between 0 and ${s.enrolled} (enrolled).`;
            patch([s.id], () => ({ attended: n, status: "Completed" }));
            log(s.trainer, s.status === "Completed" ? "Attendance updated" : "Marked session as completed", s.title, s.status === "Completed" ? "attendance" : "completed");
            setToast(`${s.title}: ${n} of ${s.enrolled} attended (${pct(n, s.enrolled)}%)`);
            setModal(null);
            return null;
          }}
        />
      )}

      {modal?.kind === "delete" && (
        <ModalShell title={modal.ids.length > 1 ? `Remove ${modal.ids.length} sessions?` : "Cancel session?"} onClose={() => setModal(null)}>
          <p className="text-sm text-slate-600">
            {sessions.filter((s) => modal.ids.includes(s.id)).map((s) => s.title).join(", ")} will be removed from the schedule and enrolled learners released.
          </p>
          <Footer>
            <button type="button" onClick={() => setModal(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Keep</button>
            <button type="button" onClick={() => {
              const n = modal.ids.length;
              setSessions((list) => list.filter((s) => !modal.ids.includes(s.id)));
              setSelected((prev) => { const next = new Set(prev); modal.ids.forEach((id) => next.delete(id)); return next; });
              setToast(`${n} session${n > 1 ? "s" : ""} removed`);
              setModal(null);
            }} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"><Trash2 className="h-3.5 w-3.5" />Remove</button>
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "upcoming" && (
        <ModalShell title="Upcoming sessions" subtitle={`${next.length} on the calendar · ${kpi.upcoming} in the next 30 days`} onClose={() => setModal(null)}>
          {next.length ? <ul className="divide-y divide-slate-100">{next.map((s) => <UpcomingRow key={s.id} s={s} onClick={() => setModal({ kind: "view", id: s.id })} />)}</ul> : <Empty>No upcoming sessions.</Empty>}
        </ModalShell>
      )}

      {modal?.kind === "trend" && (
        <ModalShell title="Attendance trend" subtitle="Average attendance of completed sessions per month, against the target" onClose={() => setModal(null)}>
          <TargetLineChart points={trend} seriesLabel="Attendance Rate" targetLabel="Target Rate" ariaLabel="Attendance trend" />
          <table className="mt-3 w-full text-[12px]">
            <thead><tr className="text-left text-slate-500"><th className="py-1">Month</th><th className="py-1 text-right">Attendance</th><th className="py-1 text-right">Target</th><th className="py-1 text-right">Sessions</th></tr></thead>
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

      {modal?.kind === "formats" && (
        <ModalShell title="Session formats" subtitle={`${fmt(kpi.total)} sessions${hasFilters ? " in the current view" : ""}`} onClose={() => setModal(null)}>
          <ul className="space-y-1.5">
            {formats.map((r) => {
              const list = filtered.filter((s) => s.format === r.key);
              const rates = list.map((s) => attendanceRate(s)).filter((x): x is number => x !== null);
              return (
                <li key={r.key}>
                  <button type="button" onClick={() => { setFormat(r.key); setModal(null); scrollToTable(); }} className="grid w-full grid-cols-[1fr_90px_36px_110px] items-center gap-3 rounded px-1 py-1.5 text-left text-[12.5px] hover:bg-slate-50">
                    <span className="flex items-center gap-2 font-medium text-[#0f1b3d]"><span className="h-3 w-3 rounded-full" style={{ background: r.color }} />{r.label}</span>
                    <span className="h-2 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full" style={{ width: `${pct(r.value, kpi.total)}%`, background: r.color }} /></span>
                    <span className="text-right font-semibold">{r.value}</span>
                    <span className="text-right text-slate-500">{rates.length ? `${Math.round(mean(rates))}% attendance` : "no attendance yet"}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </ModalShell>
      )}

      {modal?.kind === "updates" && (
        <ModalShell title="Recent session updates" subtitle={`${feed.length} updates`} onClose={() => setModal(null)}>
          {feed.length ? <ul className="space-y-1">{feed.map((u) => <UpdateRow key={u.id} u={u} onClick={() => { const s = sessions.find((x) => x.title === u.session); if (s) setModal({ kind: "view", id: s.id }); }} />)}</ul> : <Empty>No updates.</Empty>}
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

function UpcomingRow({ s, onClick }: { s: OrgSessionRecord; onClick: () => void }) {
  const [, m, d] = s.date.split("-").map(Number);
  return (
    <li>
      <button type="button" onClick={onClick} title={`${s.location} · ${s.enrolled} enrolled`} className="flex w-full items-center gap-3 px-1 py-2 text-left hover:bg-slate-50">
        <span className="flex w-9 flex-none flex-col items-center rounded-md bg-slate-50 py-0.5 leading-none">
          <span className="text-[9.5px] font-semibold uppercase text-slate-500">{MONTHS[m - 1]}</span>
          <span className="mt-0.5 text-[16px] font-extrabold text-[#0f1b3d]">{String(d).padStart(2, "0")}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[12.5px] font-semibold text-[#0f1b3d]">{s.title}</span>
          <span className="block truncate text-[11px] text-slate-500">By {s.trainer}</span>
        </span>
        <span className="hidden flex-none items-center gap-1 whitespace-nowrap text-[11px] text-slate-600 sm:inline-flex"><CalendarDays className="h-3.5 w-3.5 text-[#1a5cff]" />{s.start} – {s.end}</span>
        <span className={cn("w-[62px] flex-none rounded-md py-0.5 text-center text-[10.5px] font-semibold", FORMAT_PILL[s.format])}>{s.format}</span>
      </button>
    </li>
  );
}

function UpdateRow({ u, onClick }: { u: OrgSessionUpdate; onClick: () => void }) {
  return (
    <li>
      <button type="button" onClick={onClick} className="flex w-full items-start gap-3 rounded-lg px-1 py-1.5 text-left hover:bg-slate-50">
        <PersonAvatar name={u.trainer} url={TRAINER_PHOTOS[u.trainer]} size={32} />
        <span className="min-w-0 flex-1 leading-snug">
          <span className="block text-[12px] font-semibold text-[#0f1b3d]">{u.trainer}</span>
          <span className="block text-[11px] text-slate-600">{u.text}</span>
          <span className="block truncate text-[11px] text-slate-500">{u.session}</span>
        </span>
        <span className="flex-none text-[10.5px] text-slate-400">{ago(u.at)}</span>
      </button>
    </li>
  );
}
