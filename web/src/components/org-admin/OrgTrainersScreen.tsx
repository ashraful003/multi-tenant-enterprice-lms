"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  KeyRound,
  BarChart3,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileText,
  Mail,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  User,
  UserCheck,
  UserCog,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import { ActionRow, BigDonut, Detail, Empty, Footer, FormModal, MenuItem, ModalShell, Pages, PersonAvatar, PillKpi, PrimaryButton, QuoteHero, Select, SortHead, type SortState } from "@/components/org-admin/ui";
import { combineStatus, usePlatformCollection } from "@/lib/usePlatformCollection";
import { CreateLoginModal, LoginCreatedModal, type LoginDone } from "@/components/org-admin/CreateLoginModal";
import {
  DAY_MS,
  TRAINER_EXPERTISE,
  TRAINERS_MONTH_START,
  TRAINERS_NOW,
  type OrgTrainer,
  type OrgTrainerApplication,
  type OrgTrainerSession,
  type OrgTrainerUpdate,
  type SessionMode,
  type TrainerStatus,
  type TrainerType,
  type TrainerUpdateIcon,
} from "@/lib/data/orgTrainers";
import { cn } from "@/lib/utils";

const ALL_TYPES = "All Types";
const ALL_STATUSES = "All Statuses";
const ALL_EXPERTISE = "All Expertise";
const TYPES: TrainerType[] = ["Internal", "External", "Guest"];
const STATUSES: TrainerStatus[] = ["Active", "Inactive", "On Leave"];
const ROWS_PER_PAGE = 5;
const FOOTER: [string, string] = ["People develop people. Together.", "Learn · Grow · Perform"];

const fmt = (n: number) => n.toLocaleString("en-US");
const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);
const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const dateMs = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).getTime();
};
const isoLocal = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const TODAY = dateMs(isoLocal(TRAINERS_NOW));
const isUpcoming = (s: OrgTrainerSession) => dateMs(s.date) >= TODAY;
const inNext30 = (s: OrgTrainerSession) => isUpcoming(s) && dateMs(s.date) <= TODAY + 30 * DAY_MS;
const inPast30 = (s: OrgTrainerSession) => dateMs(s.date) < TODAY && dateMs(s.date) >= TODAY - 30 * DAY_MS;
const fmtDay = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${MONTHS[m - 1].charAt(0)}${MONTHS[m - 1].slice(1).toLowerCase()} ${d}, ${y}`;
};

function ago(ms: number) {
  const h = Math.floor(Math.max(0, TRAINERS_NOW - ms) / 3600_000);
  if (h < 1) return "Just now";
  if (h < 24) return `${h} hour${h > 1 ? "s" : ""} ago`;
  const d = Math.floor(h / 24);
  return d < 7 ? `${d} day${d > 1 ? "s" : ""} ago` : `${Math.floor(d / 7)} week${d >= 14 ? "s" : ""} ago`;
}

const TYPE_PILL: Record<TrainerType, string> = {
  Internal: "bg-[#e8f0ff] text-[#1a5cff]",
  External: "bg-[#fff1e6] text-[#ea580c]",
  Guest: "bg-[#f3eaff] text-[#7c3aed]",
};
const TYPE_COLOR: Record<TrainerType, string> = { Internal: "#3a86f7", External: "#f59e0b", Guest: "#a78bfa" };
const STATUS_PILL: Record<TrainerStatus, string> = {
  Active: "bg-[#dcfce7] text-[#15803d]",
  Inactive: "bg-slate-100 text-slate-500",
  "On Leave": "bg-[#fef3c7] text-[#b45309]",
};
const UPDATE_ICON: Record<TrainerUpdateIcon, { icon: ReactNode; tone: string }> = {
  session: { icon: <CalendarDays className="h-3 w-3" />, tone: "bg-emerald-500" },
  course: { icon: <FileText className="h-3 w-3" />, tone: "bg-blue-500" },
  rating: { icon: <Star className="h-3 w-3" />, tone: "bg-amber-400" },
  join: { icon: <UserPlus className="h-3 w-3" />, tone: "bg-violet-500" },
  profile: { icon: <Pencil className="h-3 w-3" />, tone: "bg-sky-500" },
  status: { icon: <UserCog className="h-3 w-3" />, tone: "bg-slate-500" },
};

type SortKey = "name" | "type" | "assignedCourses" | "upcoming" | "rating" | "status";

type Modal =
  | { kind: "view"; id: string }
  | { kind: "form"; id: string | null }
  /** step 2 of adding a trainer (or approving an application): their sign-in password */
  | { kind: "trainerLogin"; pending: OrgTrainer; appId?: string }
  | { kind: "login"; id: string }
  | { kind: "session"; trainerId?: string }
  | { kind: "remove"; id: string }
  | { kind: "applications" }
  | { kind: "sessions" }
  | { kind: "top" }
  | { kind: "updates" }
  | null;

export function OrgTrainersScreen() {
  const [trainers, setTrainers, s1, r1] = usePlatformCollection<OrgTrainer>("org.trainers");
  const [sessions, setSessions, s2, r2] = usePlatformCollection<OrgTrainerSession>("org.trainerSessions");
  const [applications, setApplications, s3, r3] = usePlatformCollection<OrgTrainerApplication>("org.trainerApplications");
  const [updates, setUpdates, s4, r4] = usePlatformCollection<OrgTrainerUpdate>("org.trainerUpdates");
  const status = combineStatus(s1, s2, s3, s4);

  const [search, setSearch] = useState("");
  const [type, setType] = useState<string>(ALL_TYPES);
  const [statusFilter, setStatusFilter] = useState<string>(ALL_STATUSES);
  const [expertise, setExpertise] = useState<string>(ALL_EXPERTISE);
  const [sort, setSort] = useState<SortState<SortKey>>(null);
  const [page, setPage] = useState(1);
  const [menu, setMenu] = useState<string | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [loginDone, setLoginDone] = useState<(LoginDone & { roleLabel: string }) | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const tableRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3400);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => setPage(1), [search, type, statusFilter, expertise, sort]);
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => !(e.target as HTMLElement).closest(`[data-menu="${menu}"]`) && setMenu(null);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  const hasFilters = !!search.trim() || type !== ALL_TYPES || statusFilter !== ALL_STATUSES || expertise !== ALL_EXPERTISE;
  const resetFilters = () => {
    setSearch("");
    setType(ALL_TYPES);
    setStatusFilter(ALL_STATUSES);
    setExpertise(ALL_EXPERTISE);
  };
  const scrollToTable = () => tableRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  // every widget on the screen is built from these filtered lists
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return trainers.filter(
      (t) =>
        (type === ALL_TYPES || t.type === type) &&
        (statusFilter === ALL_STATUSES || t.status === statusFilter) &&
        (expertise === ALL_EXPERTISE || t.expertise.includes(expertise)) &&
        (!q || [t.name, t.title, t.email, ...t.expertise, ...t.courses].some((v) => v.toLowerCase().includes(q))),
    );
  }, [trainers, search, type, statusFilter, expertise]);
  const ids = useMemo(() => new Set(filtered.map((t) => t.id)), [filtered]);
  const byId = useMemo(() => new Map(trainers.map((t) => [t.id, t])), [trainers]);
  const viewSessions = useMemo(() => sessions.filter((s) => ids.has(s.trainerId)), [sessions, ids]);
  const upcomingCount = useMemo(() => {
    const m = new Map<string, number>();
    sessions.filter(isUpcoming).forEach((s) => m.set(s.trainerId, (m.get(s.trainerId) ?? 0) + 1));
    return m;
  }, [sessions]);
  const viewApplications = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter(
      (a) =>
        (type === ALL_TYPES || a.type === type) &&
        (expertise === ALL_EXPERTISE || a.expertise.includes(expertise)) &&
        (!q || [a.name, a.title, ...a.expertise].some((v) => v.toLowerCase().includes(q))),
    );
  }, [applications, search, type, expertise]);

  const sorted = useMemo(() => {
    if (!sort) return filtered;
    const order: Record<TrainerStatus, number> = { Active: 0, "On Leave": 1, Inactive: 2 };
    const val = (t: OrgTrainer) => (sort.key === "upcoming" ? upcomingCount.get(t.id) ?? 0 : sort.key === "status" ? order[t.status] : t[sort.key]);
    return [...filtered].sort((a, b) => {
      const x = val(a);
      const y = val(b);
      const r = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
      return sort.dir === "asc" ? r : -r;
    });
  }, [filtered, sort, upcomingCount]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / ROWS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pageRows = sorted.slice((safePage - 1) * ROWS_PER_PAGE, safePage * ROWS_PER_PAGE);

  const kpi = useMemo(() => {
    const before = filtered.filter((t) => t.createdAt < TRAINERS_MONTH_START);
    const change = (now: number, prev: number) => (prev ? Math.round(((now - prev) / prev) * 100) : now ? 100 : 0);
    const active = filtered.filter((t) => t.status === "Active");
    // trainers without ratings yet (new joiners) are left out of the average
    const rated = (active.length ? active : filtered).filter((t) => t.rating > 0);
    const prevRated = before.filter((t) => t.prevStatus === "Active");
    const external = filtered.filter((t) => t.type === "External").length;
    const next30 = viewSessions.filter(inNext30).length;
    const pending = viewApplications.filter((a) => a.status === "Pending").length;
    const prevPending = viewApplications.filter((a) => a.appliedAt < TRAINERS_MONTH_START && (a.status === "Pending" || (a.decidedAt ?? 0) >= TRAINERS_MONTH_START)).length;
    const rating = mean(rated.map((t) => t.rating));
    return {
      total: filtered.length,
      totalTrend: change(filtered.length, before.length),
      active: active.length,
      activeTrend: change(active.length, prevRated.length),
      external,
      externalTrend: change(external, before.filter((t) => t.type === "External").length),
      rating: rated.length ? rating.toFixed(1) : "—",
      ratingDelta: prevRated.length && rated.length ? Math.round((rating - mean(prevRated.map((t) => t.prevRating))) * 10) / 10 : 0,
      upcoming: next30,
      upcomingTrend: change(next30, viewSessions.filter(inPast30).length),
      pending,
      pendingTrend: change(pending, prevPending),
    };
  }, [filtered, viewSessions, viewApplications]);

  const distribution = useMemo(() => TYPES.map((t) => ({ key: t, label: `${t} Trainers`, color: TYPE_COLOR[t], value: filtered.filter((x) => x.type === t).length })), [filtered]);
  const top = useMemo(() => [...filtered].filter((t) => t.status !== "Inactive").sort((a, b) => b.score - a.score || b.rating - a.rating), [filtered]);
  const nextSessions = useMemo(() => viewSessions.filter(isUpcoming).sort((a, b) => dateMs(a.date) - dateMs(b.date) || a.start.localeCompare(b.start)), [viewSessions]);
  const names = useMemo(() => new Set(filtered.map((t) => t.name)), [filtered]);
  const feed = useMemo(() => updates.filter((u) => names.has(u.trainerName)).sort((a, b) => b.at - a.at), [updates, names]);
  const pendingApps = applications.filter((a) => a.status === "Pending");

  /* ---------------- mutations ---------------- */

  const log = (trainerName: string, text: string, icon: TrainerUpdateIcon) =>
    setUpdates((list) => [{ id: uid("tu"), trainerName, text, icon, at: Date.now() }, ...list]);

  const setTrainerStatus = (t: OrgTrainer, next: TrainerStatus) => {
    setTrainers((list) => list.map((x) => (x.id === t.id ? { ...x, status: next } : x)));
    log(t.name, next === "Active" ? "Reactivated as a trainer" : next === "On Leave" ? "Marked as on leave" : "Marked as inactive", "status");
    setToast(`${t.name} is now ${next.toLowerCase()}`);
  };

  const decide = (a: OrgTrainerApplication, approve: boolean) => {
    if (!approve) {
      setApplications((list) => list.map((x) => (x.id === a.id ? { ...x, status: "Rejected", decidedAt: Date.now() } : x)));
      setToast(`${a.name}'s application rejected`);
      return;
    }
    {
      const trainer: OrgTrainer = {
        id: uid("tr"), name: a.name, title: a.title, type: a.type, expertise: a.expertise, assignedCourses: 0, rating: 0, score: 0, status: "Active",
        email: a.email, bio: a.experience, department: a.type === "Internal" ? "Learning & Development" : a.type === "External" ? "External Partner" : "Guest Faculty",
        courses: [], hoursTaught: 0, prevRating: 0, prevStatus: null, createdAt: Date.now(),
      };
      // approved once their sign-in account exists
      setModal({ kind: "trainerLogin", pending: trainer, appId: a.id });
    }
  };

  const exportCsv = (rows: OrgTrainer[]) => {
    if (!rows.length) return setToast("Nothing to export.");
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const csv = [
      "Name,Title,Type,Expertise,Assigned Courses,Upcoming Sessions,Rating,Satisfaction,Status,Email",
      ...rows.map((t) => [t.name, t.title, t.type, t.expertise.join("; "), t.assignedCourses, upcomingCount.get(t.id) ?? 0, t.rating.toFixed(1), `${t.score}%`, t.status, t.email].map(esc).join(",")),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "trainers.csv";
    link.click();
    URL.revokeObjectURL(url);
    setToast(`Exported ${rows.length} trainer${rows.length > 1 ? "s" : ""}.`);
  };

  const shell = (children: ReactNode) => (
    <AppShell screenLabel="Screen 7" sidebarFooter={FOOTER} showHeaderTitle={false} searchPlaceholder="Search for employees, courses, trainers, or anything...">
      {children}
    </AppShell>
  );

  if (status !== "ready") return shell(<PlatformDataState status={status} onRetry={() => { void r1(); void r2(); void r3(); void r4(); }} />);

  const viewing = modal?.kind === "view" ? byId.get(modal.id) : undefined;
  const editing = modal?.kind === "form" && modal.id ? byId.get(modal.id) : undefined;
  const removing = modal?.kind === "remove" ? byId.get(modal.id) : undefined;
  const toggle = (set: (fn: (v: string) => string) => void, all: string, value: string) => set((v) => (v === value ? all : value));

  return shell(
    <>
      <QuoteHero
        breadcrumb="Organization Admin / HR-L&D — Screen 7"
        title="Trainers"
        description="Manage internal trainers, external instructors, expertise, session assignments, and trainer performance across the organization."
        quote={["Better People", "A Brighter Tomorrow"]}
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <PillKpi onClick={() => { resetFilters(); setSort(null); scrollToTable(); }} icon={<Users className="h-5 w-5" />} tone="bg-[#e8f0ff] text-[#1a5cff]" label="Total Trainers" value={fmt(kpi.total)} trend={kpi.totalTrend} suffix="%" sub="Across the organization" />
        <PillKpi active={statusFilter === "Active"} onClick={() => { toggle(setStatusFilter, ALL_STATUSES, "Active"); scrollToTable(); }} icon={<User className="h-5 w-5" />} tone="bg-[#dcfce7] text-[#16a34a]" label="Active Trainers" value={fmt(kpi.active)} trend={kpi.activeTrend} suffix="%" sub="Currently active" />
        <PillKpi active={type === "External"} onClick={() => { toggle(setType, ALL_TYPES, "External"); scrollToTable(); }} icon={<User className="h-5 w-5" />} tone="bg-[#ffedd5] text-[#ea580c]" label="External Trainers" value={fmt(kpi.external)} trend={kpi.externalTrend} suffix="%" sub="External / guest instructors" />
        <PillKpi active={sort?.key === "rating"} onClick={() => { setSort({ key: "rating", dir: "desc" }); scrollToTable(); }} icon={<Star className="h-5 w-5 fill-current" />} tone="bg-[#fef3c7] text-[#f59e0b]" label="Average Rating" value={kpi.rating} trend={kpi.ratingDelta} suffix="" decimals sub="Out of 5.0" />
        <PillKpi onClick={() => setModal({ kind: "sessions" })} icon={<CalendarDays className="h-5 w-5" />} tone="bg-[#e0f2fe] text-[#0284c7]" label="Upcoming Sessions" value={fmt(kpi.upcoming)} trend={kpi.upcomingTrend} suffix="%" sub="In next 30 days" />
        <PillKpi onClick={() => setModal({ kind: "applications" })} icon={<Clock className="h-5 w-5" />} tone="bg-[#ffe4e6] text-[#e11d48]" label="Pending Approvals" value={fmt(kpi.pending)} trend={kpi.pendingTrend} suffix="%" sub="Trainer applications" invert />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_372px]">
        <div className="flex min-w-0 flex-col gap-4">
          {/* DIRECTORY */}
          <section ref={tableRef} className="scroll-mt-5 rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="flex flex-col gap-3 p-4 pb-3">
              <h2 className="text-[17px] font-bold text-[#0f1b3d]">Trainer Directory</h2>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-[200px] flex-1">
                  <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search trainers by name, expertise, or course..."
                    className="h-9 w-full rounded-lg border border-slate-200 pl-3 pr-9 text-[12.5px] placeholder:text-slate-400 focus:border-[#1a5cff] focus:outline-none" />
                  <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                </div>
                <Select value={type} onChange={setType} options={[ALL_TYPES, ...TYPES]} label="Trainer type" className="w-[110px]" />
                <Select value={statusFilter} onChange={setStatusFilter} options={[ALL_STATUSES, ...STATUSES]} label="Status" className="w-[118px]" />
                <Select value={expertise} onChange={setExpertise} options={[ALL_EXPERTISE, ...TRAINER_EXPERTISE]} label="Expertise" className="w-[130px]" />
                <button type="button" onClick={() => setModal({ kind: "form", id: null })} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1a5cff] px-3.5 text-[12.5px] font-semibold text-white hover:bg-[#1450e6]">
                  <Plus className="h-4 w-4" />Add Trainer
                </button>
              </div>
              {hasFilters && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-slate-500">{filtered.length} of {trainers.length} trainers</span>
                  <button type="button" onClick={resetFilters} className="rounded-full bg-[#eef4ff] px-2.5 py-1 font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Clear filters</button>
                  <button type="button" onClick={() => exportCsv(filtered)} className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-2.5 py-1 font-semibold text-slate-600 hover:bg-slate-50"><Download className="h-3 w-3" />Export view</button>
                </div>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-[11.5px]">
                <thead>
                  <tr className="whitespace-nowrap border-y border-slate-100 bg-[#f8fafc] text-left text-[11px] font-semibold text-[#334155]">
                    <th className="py-2.5 pl-3 pr-1"><SortHead label="Trainer Name" k="name" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5"><SortHead label="Type" k="type" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5">Expertise</th>
                    <th className="px-1 py-2.5 text-center"><SortHead label="Assigned Courses" k="assignedCourses" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5 text-center"><SortHead label="Upcoming Sessions" k="upcoming" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5"><SortHead label="Rating" k="rating" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5"><SortHead label="Status" k="status" sort={sort} setSort={setSort} /></th>
                    <th className="py-2.5 pl-1 pr-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[#334155]">
                  {pageRows.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/70">
                      <td className="py-2 pl-3 pr-1">
                        <button type="button" onClick={() => setModal({ kind: "view", id: t.id })} className="flex items-center gap-2 text-left">
                          <PersonAvatar name={t.name} url={t.avatarUrl} size={34} />
                          <span className="min-w-0">
                            <span className="block max-w-[138px] truncate whitespace-nowrap font-semibold text-[#0f1b3d] hover:text-[#1a5cff]" title={t.name}>{t.name}</span>
                            <span className="block max-w-[138px] truncate text-[11px] text-slate-500" title={t.title}>{t.title}</span>
                          </span>
                        </button>
                      </td>
                      <td className="px-1 py-2">
                        <button type="button" onClick={() => setType(t.type)} title={`Show ${t.type.toLowerCase()} trainers`} className={cn("rounded-md px-2 py-1 text-[11px] font-semibold", TYPE_PILL[t.type])}>{t.type}</button>
                      </td>
                      <td className="px-1 py-2 leading-snug">
                        {t.expertise.map((e) => (
                          <button key={e} type="button" onClick={() => setExpertise(e)} title={`Show ${e} trainers`} className="block max-w-[128px] truncate whitespace-nowrap text-left hover:text-[#1a5cff]">{e}</button>
                        ))}
                      </td>
                      <td className="px-1 py-2 text-center">{t.assignedCourses}</td>
                      <td className="px-1 py-2 text-center">{upcomingCount.get(t.id) ?? 0}</td>
                      <td className="px-1 py-2">
                        <span className="inline-flex items-center gap-1 font-semibold text-[#0f1b3d]"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{t.rating ? t.rating.toFixed(1) : "New"}</span>
                      </td>
                      <td className="px-1 py-2">
                        <button type="button" onClick={() => setStatusFilter(t.status)} title={`Show ${t.status.toLowerCase()} trainers`} className={cn("whitespace-nowrap rounded-md px-1.5 py-0.5 text-[11px] font-semibold", STATUS_PILL[t.status])}>{t.status}</button>
                      </td>
                      <td className="py-2 pl-1 pr-3 text-center">
                        <div className="relative inline-block" data-menu={t.id}>
                          <button type="button" aria-label={`Actions for ${t.name}`} onClick={() => setMenu((m) => (m === t.id ? null : t.id))} className="rounded-md p-1 text-slate-600 hover:bg-slate-100"><MoreHorizontal className="h-4 w-4" /></button>
                          {menu === t.id && (
                            <div role="menu" className="absolute right-0 top-7 z-30 w-48 overflow-hidden rounded-xl border border-slate-100 bg-white py-1 text-left shadow-lg">
                              <MenuItem icon={<Eye className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "view", id: t.id }); }}>View profile</MenuItem>
                              <MenuItem icon={<Pencil className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "form", id: t.id }); }}>Edit trainer</MenuItem>
                              {t.status === "Active" && <MenuItem icon={<CalendarPlus className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "session", trainerId: t.id }); }}>Assign session</MenuItem>}
                              <MenuItem icon={<KeyRound className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "login", id: t.id }); }}>Set sign-in password</MenuItem>
                              <MenuItem icon={<Mail className="h-4 w-4" />} onClick={() => { setMenu(null); void navigator.clipboard?.writeText(t.email).catch(() => undefined); setToast(`Copied ${t.email}`); }}>Copy email</MenuItem>
                              <div className="my-1 border-t border-slate-100" />
                              {t.status !== "Active" && <MenuItem icon={<UserCheck className="h-4 w-4" />} onClick={() => { setMenu(null); setTrainerStatus(t, "Active"); }}>Reactivate</MenuItem>}
                              {t.status === "Active" && <MenuItem icon={<Clock className="h-4 w-4" />} onClick={() => { setMenu(null); setTrainerStatus(t, "On Leave"); }}>Set on leave</MenuItem>}
                              {t.status !== "Inactive" && <MenuItem icon={<UserMinus className="h-4 w-4" />} onClick={() => { setMenu(null); setTrainerStatus(t, "Inactive"); }}>Deactivate</MenuItem>}
                              <MenuItem danger icon={<Trash2 className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "remove", id: t.id }); }}>Remove</MenuItem>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {pageRows.length === 0 && (
                    <tr>
                      <td colSpan={8} className="px-4 py-10 text-center text-[12.5px] text-slate-500">
                        No trainers match the current filters.{" "}
                        <button type="button" onClick={resetFilters} className="font-semibold text-[#1a5cff] hover:underline">Reset filters</button>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 text-[12.5px] text-slate-600 sm:flex-row sm:items-center sm:justify-between">
              <span>Showing {sorted.length ? (safePage - 1) * ROWS_PER_PAGE + 1 : 0}–{Math.min(safePage * ROWS_PER_PAGE, sorted.length)} of {sorted.length} trainers</span>
              <Pages page={safePage} total={totalPages} onChange={setPage} edges />
            </div>
          </section>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* TOP PERFORMING */}
            <Card title="Top Performing Trainers" onViewAll={() => setModal({ kind: "top" })}>
              {top.length ? <ul className="space-y-1">{top.slice(0, 5).map((t) => <TopRow key={t.id} t={t} onClick={() => setModal({ kind: "view", id: t.id })} />)}</ul> : <Empty>No trainers in this view.</Empty>}
            </Card>

            {/* UPCOMING SESSIONS */}
            <Card title="Upcoming Trainer Sessions" onViewAll={() => setModal({ kind: "sessions" })}>
              {nextSessions.length ? (
                <ul className="space-y-1">{nextSessions.slice(0, 4).map((s) => <SessionRow key={s.id} s={s} trainer={byId.get(s.trainerId)?.name ?? "Unknown"} onClick={() => setModal({ kind: "view", id: s.trainerId })} />)}</ul>
              ) : <Empty>No upcoming sessions for these trainers.</Empty>}
            </Card>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          {/* DISTRIBUTION */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[16px] font-bold text-[#0f1b3d]">Trainer Distribution</h2>
              <div className="relative" data-menu="distribution">
                <button type="button" aria-label="Distribution options" onClick={() => setMenu((m) => (m === "distribution" ? null : "distribution"))} className="rounded-md p-1 text-slate-500 hover:bg-slate-100"><MoreHorizontal className="h-4 w-4" /></button>
                {menu === "distribution" && (
                  <div role="menu" className="absolute right-0 top-7 z-30 w-48 overflow-hidden rounded-xl border border-slate-100 bg-white py-1 shadow-lg">
                    {TYPES.map((t) => <MenuItem key={t} icon={<span className="block h-2.5 w-2.5 rounded-full" style={{ background: TYPE_COLOR[t] }} />} onClick={() => { setMenu(null); setType(t); scrollToTable(); }}>Show {t.toLowerCase()} only</MenuItem>)}
                    {type !== ALL_TYPES && <MenuItem icon={<X className="h-4 w-4" />} onClick={() => { setMenu(null); setType(ALL_TYPES); }}>Show all types</MenuItem>}
                    <div className="my-1 border-t border-slate-100" />
                    <MenuItem icon={<Download className="h-4 w-4" />} onClick={() => { setMenu(null); exportCsv(filtered); }}>Export trainers (CSV)</MenuItem>
                  </div>
                )}
              </div>
            </div>
            {kpi.total ? (
              <div className="flex items-center gap-5 py-1">
                <BigDonut rows={distribution} total={kpi.total} active={type === ALL_TYPES ? null : type} centerLabel="Trainers" size={136} stroke={19} gap={0} large onSelect={(k) => toggle(setType, ALL_TYPES, k)} />
                <ul className="min-w-0 flex-1 space-y-3.5">
                  {distribution.map((r) => (
                    <li key={r.key}>
                      <button type="button" onClick={() => toggle(setType, ALL_TYPES, r.key)} className={cn("flex w-full items-center justify-between gap-2 rounded px-1 py-0.5 text-[12.5px] hover:bg-slate-50", type === r.key && "bg-[#eef4ff]")}>
                        <span className="flex items-center gap-2 text-[#334155]"><span className="h-3 w-3 rounded-full" style={{ background: r.color }} />{r.label}</span>
                        <span className="font-semibold text-[#0f1b3d]">{r.value} ({pct(r.value, kpi.total)}%)</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : <Empty>No trainers in this view.</Empty>}
          </section>

          {/* RECENT UPDATES */}
          <Card title="Recent Trainer Updates" onViewAll={() => setModal({ kind: "updates" })}>
            {feed.length ? <ul className="space-y-1">{feed.slice(0, 5).map((u) => <UpdateRow key={u.id} u={u} trainer={trainers.find((t) => t.name === u.trainerName)} onClick={(id) => setModal({ kind: "view", id })} />)}</ul> : <Empty>No recent updates for these trainers.</Empty>}
          </Card>

          {/* QUICK ACTIONS */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <h2 className="mb-3 text-[16px] font-bold text-[#0f1b3d]">Quick Actions</h2>
            <div className="space-y-2">
              <ActionRow icon={<UserPlus className="h-4 w-4" />} tone="bg-[#1a5cff]" title="Add Trainer" sub="Add internal, external or guest trainer" onClick={() => setModal({ kind: "form", id: null })} />
              <ActionRow icon={<CalendarPlus className="h-4 w-4" />} tone="bg-[#8b5cf6]" title="Assign Session" sub="Assign trainers to upcoming sessions" onClick={() => setModal({ kind: "session" })} />
              <ActionRow icon={<FileText className="h-4 w-4" />} tone="bg-[#a78bfa]" title="Review Applications" sub="Manage pending trainer applications" badge={pendingApps.length} onClick={() => setModal({ kind: "applications" })} />
              <ActionRow icon={<BarChart3 className="h-4 w-4" />} tone="bg-[#2563eb]" title="View Performance Reports" sub="Analyze trainer performance and feedback" href="/reports" />
            </div>
          </section>
        </div>
      </div>

      {/* ---------------- modals ---------------- */}

      {viewing && (
        <ModalShell title={viewing.name} subtitle={viewing.title} onClose={() => setModal(null)}>
          <div className="mb-4 flex items-center gap-3">
            <PersonAvatar name={viewing.name} url={viewing.avatarUrl} size={52} />
            <p className="text-[12.5px] leading-relaxed text-slate-600">{viewing.bio}</p>
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
            <Detail label="Type" value={viewing.type} />
            <Detail label="Status" value={viewing.status} />
            <Detail label="Email" value={viewing.email} />
            <Detail label="Department" value={viewing.department} />
            <Detail label="Expertise" value={viewing.expertise.join(", ")} />
            <Detail label="Rating" value={viewing.rating ? `${viewing.rating.toFixed(1)} / 5` : "Not rated yet"} />
            <Detail label="Learner satisfaction" value={viewing.score ? `${viewing.score}%` : "—"} />
            <Detail label="Hours taught" value={fmt(viewing.hoursTaught)} />
          </dl>
          {viewing.courses.length > 0 && (
            <>
              <p className="mb-1 mt-4 text-xs font-semibold text-[#0f1b3d]">Courses ({viewing.assignedCourses} assigned)</p>
              <div className="flex flex-wrap gap-1.5">{viewing.courses.map((c) => <span key={c} className="rounded-md bg-slate-100 px-2 py-0.5 text-[11.5px] text-slate-600">{c}</span>)}</div>
            </>
          )}
          <p className="mb-1 mt-4 text-xs font-semibold text-[#0f1b3d]">Upcoming sessions</p>
          {sessions.filter((s) => s.trainerId === viewing.id && isUpcoming(s)).length ? (
            <ul className="space-y-1">{sessions.filter((s) => s.trainerId === viewing.id && isUpcoming(s)).sort((a, b) => dateMs(a.date) - dateMs(b.date)).map((s) => <SessionRow key={s.id} s={s} trainer={viewing.name} />)}</ul>
          ) : <Empty>No sessions scheduled.</Empty>}
          <Footer>
            <button type="button" onClick={() => setModal({ kind: "login", id: viewing.id })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><KeyRound className="h-3.5 w-3.5" />Sign-in password</button>
            <button type="button" onClick={() => setModal({ kind: "form", id: viewing.id })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Pencil className="h-3.5 w-3.5" />Edit</button>
            {viewing.status === "Active" && <button type="button" onClick={() => setModal({ kind: "session", trainerId: viewing.id })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><CalendarPlus className="h-3.5 w-3.5" />Assign session</button>}
            <PrimaryButton onClick={() => setModal(null)}>Done</PrimaryButton>
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "form" && (
        <FormModal
          title={editing ? "Edit trainer" : "Add trainer"}
          subtitle={editing ? editing.name : "Step 1 of 2 — trainer details"}
          submitLabel={editing ? "Save changes" : "Next: set sign-in password"}
          onClose={() => setModal(null)}
          fields={[
            { name: "name", label: "Full name", placeholder: "e.g. Dr. Maya Rahman", initial: editing?.name ?? "" },
            { name: "title", label: "Title", placeholder: "e.g. Leadership Coach", initial: editing?.title ?? "" },
            { name: "type", label: "Trainer type", options: TYPES, initial: editing?.type },
            { name: "primary", label: "Primary expertise", options: TRAINER_EXPERTISE, initial: editing?.expertise[0] },
            { name: "secondary", label: "Secondary expertise", options: ["—", ...TRAINER_EXPERTISE], initial: editing?.expertise[1] ?? "—" },
            { name: "email", label: "Email", type: "email", placeholder: "name@company.com", initial: editing?.email ?? "" },
            { name: "courses", label: "Assigned courses", type: "number", initial: String(editing?.assignedCourses ?? 0) },
          ]}
          onSubmit={(v) => {
            const name = v.name.trim();
            const courses = Number(v.courses);
            if (!name) return "Name is required.";
            if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) return "Enter a valid email address.";
            if (trainers.some((t) => t.email.toLowerCase() === v.email.trim().toLowerCase() && t.id !== editing?.id)) return "Another trainer already uses this email.";
            if (!Number.isInteger(courses) || courses < 0 || courses > 30) return "Assigned courses must be between 0 and 30.";
            const expertiseList = [v.primary, ...(v.secondary !== "—" && v.secondary !== v.primary ? [v.secondary] : [])];
            const fields = { name, title: v.title.trim() || "Trainer", type: v.type as TrainerType, expertise: expertiseList, email: v.email.trim(), assignedCourses: courses };
            if (editing) {
              setTrainers((list) => list.map((t) => (t.id === editing.id ? { ...t, ...fields } : t)));
              if (editing.name !== name) setUpdates((list) => list.map((u) => (u.trainerName === editing.name ? { ...u, trainerName: name } : u)));
              log(name, "Trainer profile updated", "profile");
              setToast(`${name} updated`);
            } else {
              const t = fields.type;
              const pending: OrgTrainer = { id: uid("tr"), ...fields, rating: 0, score: 0, status: "Active", bio: `${fields.title} focused on ${expertiseList.join(" and ").toLowerCase()}.`, department: t === "Internal" ? "Learning & Development" : t === "External" ? "External Partner" : "Guest Faculty", courses: [], hoursTaught: 0, prevRating: 0, prevStatus: null, createdAt: Date.now() };
              setModal({ kind: "trainerLogin", pending });
              return null;
            }
            setModal(null);
            return null;
          }}
        />
      )}

      {modal?.kind === "trainerLogin" && (
        <CreateLoginModal
          title={modal.appId ? `Approve ${modal.pending.name}` : "Add trainer"}
          subtitle={`${modal.pending.name} signs in to Trainer Studio with this email and password`}
          step={modal.appId ? undefined : "Step 2 of 2 — sign-in password"}
          initialName={modal.pending.name}
          initialEmail={modal.pending.email}
          lockIdentity
          roles={[{ role: "trainer", label: "Trainer" }]}
          submitLabel={modal.appId ? "Approve & create account" : "Create trainer account"}
          onClose={() => setModal(null)}
          onDone={(d) => {
            const pending = modal.pending;
            setTrainers((list) => (list.some((x) => x.email.toLowerCase() === pending.email.toLowerCase()) ? list : [pending, ...list]));
            if (modal.appId) setApplications((list) => list.map((x) => (x.id === modal.appId ? { ...x, status: "Approved", decidedAt: Date.now() } : x)));
            log(pending.name, `Joined as ${pending.type === "Internal" ? "an internal" : pending.type === "External" ? "an external" : "a guest"} trainer`, "join");
            setSort(null);
            setModal(null);
            setLoginDone(d);
          }}
        />
      )}

      {modal?.kind === "login" && (() => {
        const target = trainers.find((x) => x.id === modal.id);
        if (!target) return null;
        return (
          <CreateLoginModal
            title="Set sign-in password"
            subtitle={`${target.name} signs in with ${target.email}. The account is created if it doesn't exist yet.`}
            initialName={target.name}
            initialEmail={target.email}
            lockIdentity
            mode="set-password"
            roles={[{ role: "trainer", label: "Trainer" }]}
            onClose={() => setModal(null)}
            onDone={(d) => { log(target.name, d.created ? "Sign-in account created" : "Sign-in password reset", "profile"); setModal(null); setLoginDone(d); }}
          />
        );
      })()}

      {loginDone && <LoginCreatedModal done={loginDone} onClose={() => setLoginDone(null)} />}

      {modal?.kind === "session" && (
        <FormModal
          title="Assign session"
          subtitle="Schedule a training session and assign a trainer"
          submitLabel="Assign session"
          onClose={() => setModal(null)}
          fields={[
            { name: "title", label: "Session title", placeholder: "e.g. Coaching for Managers" },
            { name: "trainer", label: "Trainer", options: trainers.filter((t) => t.status === "Active").map((t) => t.name), initial: byId.get(modal.trainerId ?? "")?.name },
            { name: "mode", label: "Mode", options: ["Virtual", "In-person"] },
            { name: "date", label: "Date", type: "date", initial: isoLocal(TRAINERS_NOW + 7 * DAY_MS) },
            { name: "start", label: "Start time", type: "time", initial: "10:00" },
            { name: "hours", label: "Duration (hours)", options: ["1", "2", "3", "4"], initial: "2" },
            { name: "location", label: "Room / link", placeholder: "e.g. Training Room A or Zoom" },
          ]}
          onSubmit={(v) => {
            const t = trainers.find((x) => x.name === v.trainer);
            if (!v.title.trim()) return "Session title is required.";
            if (!t) return "Choose a trainer.";
            if (!v.date || dateMs(v.date) < TODAY) return "Pick a date from today onwards.";
            if (!v.start) return "Choose a start time.";
            const [h, m] = v.start.split(":").map(Number);
            const label = (hh: number) => `${((hh + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${hh % 24 < 12 ? "AM" : "PM"}`;
            if (sessions.some((s) => s.trainerId === t.id && s.date === v.date && s.start === label(h))) return `${t.name} already has a session at that time.`;
            setSessions((list) => [...list, { id: uid("ts"), trainerId: t.id, title: v.title.trim(), date: v.date, start: label(h), end: label(h + Number(v.hours)), mode: v.mode as SessionMode, location: v.location.trim() || (v.mode === "Virtual" ? "Zoom" : "Training Room A"), attendees: 0 }]);
            log(t.name, `New session scheduled for ${v.title.trim()}`, "session");
            setToast(`${v.title.trim()} assigned to ${t.name}`);
            setModal(null);
            return null;
          }}
        />
      )}

      {removing && (
        <ModalShell title="Remove trainer?" subtitle={removing.name} onClose={() => setModal(null)}>
          <p className="text-sm text-slate-600">
            {removing.name} will be removed from the directory
            {sessions.filter((s) => s.trainerId === removing.id && isUpcoming(s)).length ? ` and their ${sessions.filter((s) => s.trainerId === removing.id && isUpcoming(s)).length} upcoming sessions will be cancelled` : ""}. Deactivate instead to keep their history.
          </p>
          <Footer>
            <button type="button" onClick={() => setModal(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
            <button type="button" onClick={() => {
              setTrainers((list) => list.filter((t) => t.id !== removing.id));
              setSessions((list) => list.filter((s) => !(s.trainerId === removing.id && isUpcoming(s))));
              setToast(`${removing.name} removed`);
              setModal(null);
            }} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"><Trash2 className="h-3.5 w-3.5" />Remove</button>
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "applications" && (
        <ModalShell title="Trainer applications" subtitle={`${pendingApps.length} pending`} onClose={() => setModal(null)}>
          {applications.length ? (
            <ul className="space-y-2">
              {[...applications].sort((a, b) => (a.status === "Pending" ? 0 : 1) - (b.status === "Pending" ? 0 : 1) || b.appliedAt - a.appliedAt).map((a) => (
                <li key={a.id} className="rounded-xl border border-slate-100 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[#0f1b3d]">{a.name} <span className={cn("ml-1 rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold", TYPE_PILL[a.type])}>{a.type}</span></p>
                      <p className="text-[11.5px] text-slate-500">{a.title} · applied {ago(a.appliedAt)}</p>
                      <p className="mt-1 text-[11.5px] text-slate-600">{a.experience}. {a.notes}</p>
                      <p className="mt-1 text-[11px] text-slate-400">{a.expertise.join(" · ")}</p>
                    </div>
                    {a.status === "Pending" ? (
                      <div className="flex flex-none gap-1.5">
                        <button type="button" onClick={() => decide(a, false)} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11.5px] font-semibold text-slate-700 hover:bg-slate-50">Reject</button>
                        <button type="button" onClick={() => decide(a, true)} className="rounded-lg bg-[#1a5cff] px-2.5 py-1.5 text-[11.5px] font-semibold text-white hover:bg-[#1450e6]">Approve</button>
                      </div>
                    ) : (
                      <span className={cn("flex-none rounded-md px-2 py-0.5 text-[11px] font-semibold", a.status === "Approved" ? "bg-[#dcfce7] text-[#15803d]" : "bg-slate-100 text-slate-500")}>{a.status}</span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ) : <Empty>No applications.</Empty>}
        </ModalShell>
      )}

      {modal?.kind === "sessions" && (
        <ModalShell title="Upcoming trainer sessions" subtitle={`${nextSessions.length} scheduled · ${kpi.upcoming} in the next 30 days`} onClose={() => setModal(null)}>
          {nextSessions.length ? <ul className="space-y-1">{nextSessions.map((s) => <SessionRow key={s.id} s={s} trainer={byId.get(s.trainerId)?.name ?? "Unknown"} onClick={() => setModal({ kind: "view", id: s.trainerId })} />)}</ul> : <Empty>No upcoming sessions.</Empty>}
          <Footer><PrimaryButton onClick={() => setModal({ kind: "session" })}><CalendarPlus className="h-3.5 w-3.5" />Assign session</PrimaryButton></Footer>
        </ModalShell>
      )}

      {modal?.kind === "top" && (
        <ModalShell title="Top performing trainers" subtitle="Ranked by learner satisfaction" onClose={() => setModal(null)}>
          {top.length ? <ul className="space-y-1">{top.map((t) => <TopRow key={t.id} t={t} onClick={() => setModal({ kind: "view", id: t.id })} />)}</ul> : <Empty>No trainers.</Empty>}
        </ModalShell>
      )}

      {modal?.kind === "updates" && (
        <ModalShell title="Recent trainer updates" subtitle={`${feed.length} updates`} onClose={() => setModal(null)}>
          {feed.length ? <ul className="space-y-1">{feed.map((u) => <UpdateRow key={u.id} u={u} trainer={trainers.find((t) => t.name === u.trainerName)} onClick={(id) => setModal({ kind: "view", id })} />)}</ul> : <Empty>No updates.</Empty>}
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

function TopRow({ t, onClick }: { t: OrgTrainer; onClick: () => void }) {
  return (
    <li>
      <button type="button" onClick={onClick} className="grid w-full grid-cols-[28px_minmax(0,1fr)_44px_minmax(60px,140px)_34px] items-center gap-2.5 rounded-md px-1 py-1.5 text-left text-[12px] hover:bg-slate-50">
        <PersonAvatar name={t.name} url={t.avatarUrl} size={28} />
        <span className="truncate font-medium text-[#0f1b3d]">{t.name}</span>
        <span className="inline-flex items-center gap-1 text-slate-700"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{t.rating ? t.rating.toFixed(1) : "—"}</span>
        <span className="h-2 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-[#2563eb]" style={{ width: `${t.score}%` }} /></span>
        <span className="text-right text-slate-600">{t.score}%</span>
      </button>
    </li>
  );
}

function SessionRow({ s, trainer, onClick }: { s: OrgTrainerSession; trainer: string; onClick?: () => void }) {
  const [, m, d] = s.date.split("-").map(Number);
  const body = (
    <>
      <span className="flex w-9 flex-none flex-col items-center leading-none">
        <span className="text-[10px] font-semibold text-slate-500">{MONTHS[m - 1]}</span>
        <span className="mt-0.5 text-[17px] font-extrabold text-[#0f1b3d]">{d}</span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12.5px] font-semibold text-[#0f1b3d]">{s.title}</span>
        <span className="block truncate text-[11.5px] text-slate-500">By {trainer}</span>
      </span>
      <span className="hidden flex-none items-center gap-1 whitespace-nowrap text-[11px] text-slate-600 sm:inline-flex"><CalendarDays className="h-3.5 w-3.5 text-[#1a5cff]" />{s.start} – {s.end}</span>
      <span className={cn("flex-none rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold", s.mode === "Virtual" ? "bg-[#e8f0ff] text-[#1a5cff]" : "bg-[#fff1e6] text-[#ea580c]")}>{s.mode}</span>
    </>
  );
  return (
    <li title={`${fmtDay(s.date)} · ${s.location} · ${s.attendees} registered`}>
      {onClick ? <button type="button" onClick={onClick} className="flex w-full items-center gap-3 rounded-lg px-1 py-1.5 text-left hover:bg-slate-50">{body}</button> : <div className="flex items-center gap-3 px-1 py-1.5">{body}</div>}
    </li>
  );
}

function UpdateRow({ u, trainer, onClick }: { u: OrgTrainerUpdate; trainer?: OrgTrainer; onClick: (id: string) => void }) {
  const icon = UPDATE_ICON[u.icon];
  return (
    <li>
      <button type="button" onClick={() => trainer && onClick(trainer.id)} className="flex w-full items-center gap-3 rounded-lg px-1 py-1.5 text-left hover:bg-slate-50">
        <span className="relative flex-none">
          <PersonAvatar name={u.trainerName} url={trainer?.avatarUrl} size={32} />
          <span className={cn("absolute -bottom-0.5 -right-1 flex h-4 w-4 items-center justify-center rounded-full text-white ring-2 ring-white", icon.tone)}>{icon.icon}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[12.5px] font-semibold text-[#0f1b3d]">{u.trainerName}</span>
          <span className="block truncate text-[11.5px] text-slate-500">{u.text}</span>
        </span>
        <span className="flex-none self-start text-[10.5px] text-slate-400">{ago(u.at)}</span>
      </button>
    </li>
  );
}

