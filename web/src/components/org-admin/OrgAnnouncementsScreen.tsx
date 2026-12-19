"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  BarChart3,
  Building2,
  ChevronDown,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  FileClock,
  FileText,
  Globe,
  Info,
  LayoutGrid,
  LayoutTemplate,
  Mail,
  Megaphone,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Send,
  Smartphone,
  Timer,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import { ActionRow, Detail, Empty, Footer, MenuItem, ModalShell, Pages, PillKpi, PrimaryButton, QuoteHero, Select, Small, SortHead, type SortState } from "@/components/org-admin/ui";
import { combineStatus, usePlatformCollection } from "@/lib/usePlatformCollection";
import {
  ANNOUNCEMENT_CHANNELS,
  ANNOUNCEMENT_STATUSES,
  ANNOUNCEMENT_TYPES,
  ANNOUNCEMENTS_NOW,
  AUDIENCE_GROUPS,
  AUDIENCES,
  DAY_MS,
  ORG_HEADCOUNT,
  TOP_MIN_RECIPIENTS,
  TREND_MONTHS,
  type AnnouncementChannel,
  type AnnouncementStatus,
  type AnnouncementType,
  type AnnouncementUpdateKind,
  type OrgAnnouncement,
  type OrgAnnouncementTemplate,
  type OrgAnnouncementUpdate,
} from "@/lib/data/orgAnnouncements";
import { cn } from "@/lib/utils";

const ALL_AUDIENCES = "All Audiences";
const ALL_STATUSES = "All Statuses";
const ALL_CHANNELS = "All Channels";
const ALL_DATES = "All Dates";
const DATE_OPTIONS = [ALL_DATES, "This month", "Last 30 days", "Next 30 days", "Last 90 days", "Older than 90 days"] as const;
const FOOTER: [string, string] = ["People develop people. Together.", "Learn · Grow · Perform"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const CURRENT_MONTH = TREND_MONTHS[TREND_MONTHS.length - 1].key;
const PREVIOUS_MONTH = TREND_MONTHS[TREND_MONTHS.length - 2].key;

const fmt = (n: number) => n.toLocaleString("en-US");
const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);
const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
/** % change, halves rounded away from zero (-12.5 → -13) */
const change = (now: number, prev: number) => {
  if (!prev) return now ? 100 : 0;
  const v = ((now - prev) / prev) * 100;
  return Math.sign(v) * Math.round(Math.abs(v));
};
const isoLocal = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const dateMs = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d, 12).getTime();
};
const TODAY = isoLocal(ANNOUNCEMENTS_NOW);
const daysFromToday = (iso: string) => Math.round((dateMs(iso) - dateMs(TODAY)) / DAY_MS);
const fmtDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${MONTHS[m - 1]} ${String(d).padStart(2, "0")}, ${y}`;
};
const sent = (a: OrgAnnouncement) => a.status === "Published" || a.status === "Expired";
/** engagement for something published today is still coming in, so it stays out of the rates until the first opens land */
const measured = (a: OrgAnnouncement) => sent(a) && !(a.publishDate === TODAY && a.opened === 0);
const openRate = (a: OrgAnnouncement) => (sent(a) ? pct(a.opened, a.recipients) : 0);

function ago(ms: number) {
  const h = Math.floor(Math.max(0, ANNOUNCEMENTS_NOW - ms) / 3600_000);
  if (h < 1) return "Just now";
  if (h < 24) return `${h} hour${h > 1 ? "s" : ""} ago`;
  const d = Math.floor(h / 24);
  return d < 7 ? `${d} day${d > 1 ? "s" : ""} ago` : `${Math.floor(d / 7)} week${d >= 14 ? "s" : ""} ago`;
}

const TYPE_COLOR: Record<AnnouncementType, string> = {
  "Course Launch": "#3a86f7",
  Reminder: "#1ec27f",
  Event: "#fbbf3a",
  "Policy Update": "#a855f7",
  Recognition: "#ec4899",
  "General Notice": "#94a3b8",
};
const STATUS_PILL: Record<AnnouncementStatus, string> = {
  Published: "border-[#c6efd5] bg-[#eafaf0] text-[#15803d]",
  Scheduled: "border-[#cfe0fd] bg-[#eef4ff] text-[#1a5cff]",
  Draft: "border-slate-200 bg-slate-50 text-slate-500",
  Expired: "border-[#fecdd3] bg-[#fff1f2] text-[#be123c]",
};
const STATUS_ICON: Record<AnnouncementStatus, ReactNode> = {
  Published: <CheckCircle2 className="h-3.5 w-3.5 fill-[#16a34a] text-white" />,
  Scheduled: <Info className="h-3.5 w-3.5 fill-[#1a5cff] text-white" />,
  Draft: <FileText className="h-3.5 w-3.5" />,
  Expired: <XCircle className="h-3.5 w-3.5 fill-[#e11d48] text-white" />,
};
const UPDATE_ICON: Record<AnnouncementUpdateKind, { icon: ReactNode; tone: string; verb: string }> = {
  published: { icon: <Megaphone className="h-4 w-4" />, tone: "bg-emerald-50 text-emerald-600", verb: "Published" },
  scheduled: { icon: <CalendarClock className="h-4 w-4" />, tone: "bg-violet-50 text-violet-600", verb: "Scheduled" },
  updated: { icon: <FileText className="h-4 w-4" />, tone: "bg-emerald-50 text-emerald-600", verb: "Updated" },
  created: { icon: <Plus className="h-4 w-4" />, tone: "bg-blue-50 text-blue-600", verb: "Created" },
  expired: { icon: <FileClock className="h-4 w-4" />, tone: "bg-amber-50 text-amber-600", verb: "Expired" },
};

function ChannelLabel({ channel }: { channel: AnnouncementChannel }) {
  const icon = channel === "In-App" ? <Smartphone className="h-4 w-4" strokeWidth={2.2} /> : channel === "Email" ? <Mail className="h-4 w-4" strokeWidth={2.2} /> : <><Mail className="h-4 w-4" strokeWidth={2.2} /><Smartphone className="-ml-0.5 h-4 w-4" strokeWidth={2.2} /></>;
  return <span className="inline-flex items-center gap-2 whitespace-nowrap"><span className="flex text-[#1a5cff]">{icon}</span>{channel}</span>;
}

/** union reach: anything sent to all employees reaches everyone; otherwise the distinct audiences add up */
function reachOf(list: OrgAnnouncement[]) {
  const labels = new Set(list.map((a) => a.audience));
  if (labels.has("All Employees")) return ORG_HEADCOUNT;
  return Math.min(ORG_HEADCOUNT, [...labels].reduce((s, l) => s + (AUDIENCES.find((a) => a.label === l)?.recipients ?? 0), 0));
}

type SortKey = "title" | "audience" | "channel" | "publishDate" | "status" | "engagement";

type Modal =
  | { kind: "view"; id: string }
  | { kind: "form"; id: string | null; mode?: "schedule"; template?: OrgAnnouncementTemplate }
  | { kind: "delete"; ids: string[] }
  | { kind: "templates" }
  | { kind: "analytics" }
  | { kind: "types" }
  | { kind: "upcoming" }
  | { kind: "top" }
  | { kind: "updates" }
  | null;

export function OrgAnnouncementsScreen() {
  const [items, setItems, s1, r1] = usePlatformCollection<OrgAnnouncement>("org.announcementRecords");
  const [templates, setTemplates, s2, r2] = usePlatformCollection<OrgAnnouncementTemplate>("org.announcementTemplates");
  const [updates, setUpdates, s3, r3] = usePlatformCollection<OrgAnnouncementUpdate>("org.announcementUpdates");
  const status = combineStatus(s1, s2, s3);

  const [search, setSearch] = useState("");
  const [audience, setAudience] = useState<string>(ALL_AUDIENCES);
  const [statusFilter, setStatusFilter] = useState<string>(ALL_STATUSES);
  const [channel, setChannel] = useState<string>(ALL_CHANNELS);
  const [dates, setDates] = useState<string>(ALL_DATES);
  const [type, setType] = useState<AnnouncementType | null>(null);
  const [sort, setSort] = useState<SortState<SortKey>>(null);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(6);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [menu, setMenu] = useState<string | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3400);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => setPage(1), [search, audience, statusFilter, channel, dates, type, sort, perPage]);
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => !(e.target as HTMLElement).closest(`[data-menu="${menu}"]`) && setMenu(null);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  const hasFilters = !!search.trim() || audience !== ALL_AUDIENCES || statusFilter !== ALL_STATUSES || channel !== ALL_CHANNELS || dates !== ALL_DATES || type !== null;
  const resetFilters = () => {
    setSearch("");
    setAudience(ALL_AUDIENCES);
    setStatusFilter(ALL_STATUSES);
    setChannel(ALL_CHANNELS);
    setDates(ALL_DATES);
    setType(null);
  };

  // every widget on the screen is built from `filtered`; `scoped` skips the status filter so the status KPIs keep a fair baseline
  const scoped = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((a) => {
      if (audience !== ALL_AUDIENCES && a.audienceGroup !== audience) return false;
      if (channel !== ALL_CHANNELS && a.channel !== channel) return false;
      if (type && a.type !== type) return false;
      if (dates !== ALL_DATES) {
        const d = daysFromToday(a.publishDate);
        if (dates === "This month" && !a.publishDate.startsWith(CURRENT_MONTH)) return false;
        if (dates === "Last 30 days" && !(d <= 0 && d >= -30)) return false;
        if (dates === "Next 30 days" && !(d > 0 && d <= 30)) return false;
        if (dates === "Last 90 days" && !(d <= 0 && d >= -90)) return false;
        if (dates === "Older than 90 days" && !(d < -90)) return false;
      }
      return !q || [a.title, a.type, a.audience, a.author, a.message].some((v) => v.toLowerCase().includes(q));
    });
  }, [items, search, audience, channel, dates, type]);
  const filtered = useMemo(() => (statusFilter === ALL_STATUSES ? scoped : scoped.filter((a) => a.status === statusFilter)), [scoped, statusFilter]);

  const sorted = useMemo(() => {
    if (!sort) return filtered;
    const order = ANNOUNCEMENT_STATUSES;
    const val = (a: OrgAnnouncement) => (sort.key === "engagement" ? openRate(a) : sort.key === "status" ? order.indexOf(a.status) : a[sort.key]);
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
      TREND_MONTHS.map(({ key, label }) => {
        const list = filtered.filter((a) => measured(a) && a.publishDate.startsWith(key));
        const recipients = list.reduce((s, a) => s + a.recipients, 0);
        return { key, label, open: recipients ? (list.reduce((s, a) => s + a.opened, 0) / recipients) * 100 : null, click: recipients ? (list.reduce((s, a) => s + a.clicked, 0) / recipients) * 100 : null, count: list.length };
      }),
    [filtered],
  );

  const kpi = useMemo(() => {
    const cut = ANNOUNCEMENTS_NOW - 30 * DAY_MS;
    const shown = (s: AnnouncementStatus) => statusFilter === ALL_STATUSES || statusFilter === s;
    const count = (s: AnnouncementStatus) => (shown(s) ? scoped.filter((a) => a.status === s).length : 0);
    const prevCount = (s: AnnouncementStatus) => (shown(s) ? scoped.filter((a) => a.prevStatus === s).length : 0);
    const live = filtered.filter((a) => a.status === "Published" || a.status === "Scheduled");
    const liveBefore = filtered.filter((a) => a.prevStatus === "Published" || a.prevStatus === "Scheduled");
    const open = trend.find((t) => t.key === CURRENT_MONTH)?.open ?? null;
    const prevOpen = trend.find((t) => t.key === PREVIOUS_MONTH)?.open ?? null;
    return {
      total: filtered.length,
      totalTrend: change(filtered.length, filtered.filter((a) => a.createdAt < cut).length),
      published: count("Published"),
      publishedTrend: change(count("Published"), prevCount("Published")),
      scheduled: count("Scheduled"),
      scheduledTrend: change(count("Scheduled"), prevCount("Scheduled")),
      drafts: count("Draft"),
      draftsTrend: change(count("Draft"), prevCount("Draft")),
      reach: reachOf(live),
      reachTrend: change(reachOf(live), reachOf(liveBefore)),
      open,
      openTrend: open !== null && prevOpen ? change(open, prevOpen) : 0,
    };
  }, [filtered, scoped, statusFilter, trend]);

  const types = useMemo(() => ANNOUNCEMENT_TYPES.map((t) => ({ key: t, label: t, color: TYPE_COLOR[t], value: filtered.filter((a) => a.type === t).length })), [filtered]);
  const upcoming = useMemo(() => filtered.filter((a) => a.status === "Scheduled").sort((a, b) => a.publishDate.localeCompare(b.publishDate)), [filtered]);
  const top = useMemo(() => filtered.filter((a) => measured(a) && a.recipients >= TOP_MIN_RECIPIENTS).sort((a, b) => openRate(b) - openRate(a)), [filtered]);
  const titles = useMemo(() => new Set(filtered.map((a) => a.title)), [filtered]);
  const feed = useMemo(() => updates.filter((u) => titles.has(u.title) || [...titles].some((t) => t.startsWith(u.title))).sort((a, b) => b.at - a.at), [updates, titles]);

  /* ---------------- mutations ---------------- */

  const log = (title: string, actor: string, kind: AnnouncementUpdateKind) =>
    setUpdates((list) => [{ id: uid("au"), title, actor, kind, at: ANNOUNCEMENTS_NOW + (Date.now() % 1000) }, ...list]);
  const patch = (ids: string[], fn: (a: OrgAnnouncement) => Partial<OrgAnnouncement>) =>
    setItems((list) => list.map((a) => (ids.includes(a.id) ? { ...a, ...fn(a) } : a)));

  const publishNow = (ids: string[]) => {
    const targets = items.filter((a) => ids.includes(a.id) && (a.status === "Scheduled" || a.status === "Draft"));
    patch(targets.map((a) => a.id), () => ({ status: "Published", publishDate: TODAY }));
    targets.forEach((a) => log(a.title, "HR-L&D Manager", "published"));
    setToast(targets.length ? `${targets.length} announcement${targets.length > 1 ? "s" : ""} published to their audience` : "Only drafts and scheduled announcements can be published");
  };
  const expire = (ids: string[]) => {
    const targets = items.filter((a) => ids.includes(a.id) && a.status === "Published");
    patch(targets.map((a) => a.id), () => ({ status: "Expired" }));
    targets.forEach((a) => log(a.title, "HR-L&D Manager", "expired"));
    setToast(targets.length ? `${targets.length} announcement${targets.length > 1 ? "s" : ""} expired` : "Only published announcements can be expired");
  };
  const duplicate = (a: OrgAnnouncement) => {
    let title = `${a.title} (Copy)`;
    for (let n = 2; items.some((x) => x.title === title); n++) title = `${a.title} (Copy ${n})`;
    setItems((list) => [{ ...a, id: uid("ann"), title, status: "Draft", opened: 0, clicked: 0, publishDate: isoLocal(ANNOUNCEMENTS_NOW + 7 * DAY_MS), createdAt: ANNOUNCEMENTS_NOW, prevStatus: null, author: "HR-L&D Manager" }, ...list]);
    log(title, "HR-L&D Manager", "created");
    setToast(`${title} saved as a draft`);
  };
  const exportCsv = (rows: OrgAnnouncement[]) => {
    if (!rows.length) return setToast("Nothing to export.");
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const csv = [
      "Title,Type,Audience,Recipients,Channel,Publish Date,Status,Opened,Clicked,Open Rate,Author",
      ...rows.map((a) => [a.title, a.type, a.audience, a.recipients, a.channel, a.publishDate, a.status, a.opened, a.clicked, `${openRate(a)}%`, a.author].map(esc).join(",")),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "announcements.csv";
    link.click();
    URL.revokeObjectURL(url);
    setToast(`Exported ${rows.length} announcement${rows.length > 1 ? "s" : ""}.`);
  };

  const shell = (children: ReactNode) => (
    <AppShell screenLabel="Screen 12" sidebarFooter={FOOTER} showHeaderTitle={false} searchPlaceholder="Search for employees, courses, trainers, or anything...">
      {children}
    </AppShell>
  );

  if (status !== "ready") return shell(<PlatformDataState status={status} onRetry={() => { void r1(); void r2(); void r3(); }} />);

  const selectedIds = Array.from(selected).filter((id) => items.some((a) => a.id === id));
  const viewing = modal?.kind === "view" ? items.find((a) => a.id === modal.id) : undefined;
  const toggleStatus = (value: string) => setStatusFilter((v) => (v === value ? ALL_STATUSES : value));

  return shell(
    <>
      <QuoteHero
        breadcrumb="Organization Admin / HR-L&D — Screen 12"
        title="Announcements"
        description="Create, schedule, publish, and track company-wide learning announcements, updates, reminders, and internal communications across the organization."
        stats={[
          { icon: <Building2 className="h-4 w-4" />, label: "Acme Corp" },
          { icon: <Users className="h-4 w-4" />, label: "860 employees", href: "/employees" },
          { icon: <LayoutGrid className="h-4 w-4" />, label: "12 departments", href: "/departments" },
          { icon: <Globe className="h-4 w-4" />, label: "Stronger communication, stronger learning culture" },
        ]}
        tagline="Insights today for a brighter tomorrow."
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <PillKpi onClick={() => { resetFilters(); setSort(null); }} icon={<Megaphone className="h-5 w-5" />} tone="bg-[#e8f0ff] text-[#1a5cff]" label="Total Announcements" value={fmt(kpi.total)} trend={kpi.totalTrend} suffix="%" sub="from last month" />
        <PillKpi active={statusFilter === "Published"} onClick={() => toggleStatus("Published")} icon={<CheckCircle2 className="h-5 w-5" />} tone="bg-[#dcfce7] text-[#16a34a]" label="Published" value={fmt(kpi.published)} trend={kpi.publishedTrend} suffix="%" sub="vs. previous period" />
        <PillKpi active={statusFilter === "Scheduled"} onClick={() => toggleStatus("Scheduled")} icon={<CalendarDays className="h-5 w-5" />} tone="bg-[#e8f0ff] text-[#1a5cff]" label="Scheduled" value={fmt(kpi.scheduled)} trend={kpi.scheduledTrend} suffix="%" sub="vs. previous period" />
        <PillKpi active={statusFilter === "Draft"} invert onClick={() => toggleStatus("Draft")} icon={<FileText className="h-5 w-5" />} tone="bg-[#e8f0ff] text-[#1a5cff]" label="Drafts" value={fmt(kpi.drafts)} trend={kpi.draftsTrend} suffix="%" sub="vs. previous period" />
        <PillKpi onClick={() => setModal({ kind: "analytics" })} icon={<Users className="h-5 w-5" />} tone="bg-[#f3eaff] text-[#7c3aed]" label="Target Reach" value={fmt(kpi.reach)} trend={kpi.reachTrend} suffix="%" sub="employees" />
        <PillKpi onClick={() => setModal({ kind: "analytics" })} icon={<Mail className="h-5 w-5" />} tone="bg-[#e8f0ff] text-[#1a5cff]" label="Open Rate" value={kpi.open === null ? "—" : `${Math.round(kpi.open)}%`} trend={kpi.openTrend} suffix="%" sub="vs. previous period" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* DIRECTORY */}
        <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <div className="flex flex-col gap-3 p-4 pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[17px] font-bold text-[#0f2a6b]">Announcement Directory</h2>
              <button type="button" onClick={() => setModal({ kind: "form", id: null })} className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#1a5cff] px-4 text-[12.5px] font-medium text-white shadow-sm hover:bg-[#1450e6]"><Plus className="h-[18px] w-[18px]" strokeWidth={2.4} />Create Announcement</button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[160px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a5cff]" strokeWidth={2.4} />
                <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search announcements..." className="h-9 w-full rounded-lg border border-slate-200 bg-[#f8fbff] pl-9 pr-3 text-[12.5px] placeholder:text-slate-500 focus:border-[#1a5cff] focus:outline-none" />
              </div>
              <Select value={audience} onChange={setAudience} options={[ALL_AUDIENCES, ...AUDIENCE_GROUPS]} label="Audience" className="w-[124px]" />
              <Select value={statusFilter} onChange={setStatusFilter} options={[ALL_STATUSES, ...ANNOUNCEMENT_STATUSES]} label="Status" className="w-[106px]" />
              <Select value={channel} onChange={setChannel} options={[ALL_CHANNELS, ...ANNOUNCEMENT_CHANNELS]} label="Channel" className="w-[112px]" />
              <div className="relative w-[128px]">
                <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a5cff]" />
                <select value={dates} onChange={(e) => setDates(e.target.value)} aria-label="Dates" className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-8 pr-7 text-[12.5px] font-medium text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none">
                  {DATE_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              </div>
              {hasFilters && <button type="button" onClick={resetFilters} className="h-9 rounded-lg bg-[#eef4ff] px-3 text-[12.5px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Reset</button>}
            </div>
            {type && (
              <div className="flex items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef4ff] py-1 pl-2.5 pr-2 font-semibold text-[#1a5cff]">
                  Type: {type}
                  <button type="button" aria-label="Remove type filter" onClick={() => setType(null)} className="rounded-full px-1 hover:bg-[#dbe7ff]">×</button>
                </span>
              </div>
            )}
            {selectedIds.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 rounded-lg bg-[#f5f8ff] px-3 py-2 text-[12px]">
                <span className="font-semibold text-[#0f1b3d]">{selectedIds.length} selected</span>
                <Small onClick={() => publishNow(selectedIds)} icon={<Send className="h-3.5 w-3.5" />}>Publish now</Small>
                <Small onClick={() => expire(selectedIds)} icon={<FileClock className="h-3.5 w-3.5" />}>Expire</Small>
                <Small onClick={() => exportCsv(items.filter((a) => selected.has(a.id)))} icon={<Download className="h-3.5 w-3.5" />}>Export</Small>
                <Small onClick={() => setModal({ kind: "delete", ids: selectedIds })} icon={<Trash2 className="h-3.5 w-3.5" />}>Delete</Small>
                <button type="button" onClick={() => setSelected(new Set())} className="ml-auto text-slate-500 hover:text-slate-700">Clear</button>
              </div>
            )}
          </div>

          <div className="mx-4 overflow-x-auto rounded-lg border border-[#e3eaf5]">
            <table className="w-full min-w-[720px] text-[11.5px] [&_td:last-child]:border-r-0 [&_td]:border-r [&_td]:border-[#e8eef7] [&_th:last-child]:border-r-0 [&_th]:border-r [&_th]:border-[#dfe7f3]">
              <thead>
                <tr className="whitespace-nowrap bg-[#eef4ff] text-left text-[11.5px] font-semibold text-[#0f2a6b] [&_button]:font-semibold">
                  <th className="w-8 py-2.5 pl-3">
                    <input type="checkbox" aria-label="Select page" className="h-3.5 w-3.5 accent-[#1a5cff]" checked={pageRows.length > 0 && pageRows.every((a) => selected.has(a.id))}
                      onChange={() => { const all = pageRows.every((a) => selected.has(a.id)); setSelected((prev) => { const n = new Set(prev); pageRows.forEach((a) => (all ? n.delete(a.id) : n.add(a.id))); return n; }); }} />
                  </th>
                  <th className="px-1.5 py-2.5"><SortHead label="Announcement Title" k="title" sort={sort} setSort={setSort} /></th>
                  <th className="px-1.5 py-2.5"><SortHead label="Audience" k="audience" sort={sort} setSort={setSort} /></th>
                  <th className="px-1.5 py-2.5"><SortHead label="Channel" k="channel" sort={sort} setSort={setSort} /></th>
                  <th className="px-1.5 py-2.5"><SortHead label="Publish Date" k="publishDate" sort={sort} setSort={setSort} /></th>
                  <th className="px-1.5 py-2.5"><SortHead label="Status" k="status" sort={sort} setSort={setSort} /></th>
                  <th className="px-1.5 py-2.5"><SortHead label="Engagement" k="engagement" sort={sort} setSort={setSort} /></th>
                  <th className="px-1.5 py-2.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8eef7] text-[#1e3a6e]">
                {pageRows.map((a) => (
                  <tr key={a.id} className={cn("hover:bg-[#f8fbff]", selected.has(a.id) && "bg-[#f5f8ff]")}>
                    <td className="py-3 pl-3">
                      <input type="checkbox" aria-label={`Select ${a.title}`} className="h-3.5 w-3.5 accent-[#1a5cff]" checked={selected.has(a.id)}
                        onChange={() => setSelected((prev) => { const n = new Set(prev); if (n.has(a.id)) n.delete(a.id); else n.add(a.id); return n; })} />
                    </td>
                    <td className="px-1.5 py-3"><button type="button" onClick={() => setModal({ kind: "view", id: a.id })} className="max-w-[170px] text-left font-medium leading-snug text-[#1d4ed8] hover:underline">{a.title}</button></td>
                    <td className="px-1.5 py-3"><button type="button" onClick={() => setAudience(a.audienceGroup)} className="flex max-w-[112px] items-center gap-2 text-left leading-tight text-[#1e3a6e] hover:text-[#1a5cff]"><Users className="h-4 w-4 flex-none text-[#1a5cff]" fill="currentColor" strokeWidth={1.6} />{a.audience}</button></td>
                    <td className="px-1.5 py-3"><button type="button" onClick={() => setChannel(a.channel)} className="text-[#1e3a6e] hover:text-[#1a5cff]"><ChannelLabel channel={a.channel} /></button></td>
                    <td className="whitespace-nowrap px-1.5 py-3 text-[#1e3a6e]">{fmtDate(a.publishDate)}</td>
                    <td className="px-1.5 py-3"><button type="button" onClick={() => toggleStatus(a.status)} className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-1 text-[11px] font-medium", STATUS_PILL[a.status])}>{STATUS_ICON[a.status]}{a.status}</button></td>
                    <td className="px-1.5 py-3">
                      {sent(a) && !measured(a) ? <span className="text-[11px] italic text-slate-400" title="Engagement data arrives after delivery">Pending</span> : <span className="flex items-center gap-2"><span className="w-8 text-[12px] font-semibold text-[#0f2a6b]">{openRate(a)}%</span><span className="h-[9px] w-[58px] overflow-hidden rounded-[3px] bg-[#e6edf9]"><span className="block h-full rounded-[3px] bg-[#2f6bf0]" style={{ width: `${openRate(a)}%` }} /></span></span>}
                    </td>
                    <td className="px-1 py-3 text-center">
                      <div className="relative inline-block" data-menu={a.id}>
                        <button type="button" aria-label={`Actions for ${a.title}`} onClick={() => setMenu((m) => (m === a.id ? null : a.id))} className="rounded-md p-1 text-[#1a5cff] hover:bg-[#eef4ff]"><MoreHorizontal className="h-5 w-5" strokeWidth={2.6} /></button>
                        {menu === a.id && (
                          <div role="menu" className="absolute right-0 top-7 z-30 w-48 overflow-hidden rounded-xl border border-slate-100 bg-white py-1 text-left shadow-lg">
                            <MenuItem icon={<Eye className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "view", id: a.id }); }}>View details</MenuItem>
                            {(a.status === "Draft" || a.status === "Scheduled") && <MenuItem icon={<Pencil className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "form", id: a.id }); }}>Edit</MenuItem>}
                            {(a.status === "Draft" || a.status === "Scheduled") && <MenuItem icon={<Send className="h-4 w-4" />} onClick={() => { setMenu(null); publishNow([a.id]); }}>Publish now</MenuItem>}
                            {a.status === "Draft" && <MenuItem icon={<CalendarClock className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "form", id: a.id, mode: "schedule" }); }}>Schedule</MenuItem>}
                            {a.status === "Published" && <MenuItem icon={<FileClock className="h-4 w-4" />} onClick={() => { setMenu(null); expire([a.id]); }}>Expire now</MenuItem>}
                            <MenuItem icon={<Copy className="h-4 w-4" />} onClick={() => { setMenu(null); duplicate(a); }}>Duplicate</MenuItem>
                            <div className="my-1 border-t border-slate-100" />
                            <MenuItem danger icon={<Trash2 className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "delete", ids: [a.id] }); }}>Delete</MenuItem>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {pageRows.length === 0 && (
                  <tr><td colSpan={8} className="px-4 py-10 text-center text-[12.5px] text-slate-500">No announcements match the current filters. <button type="button" onClick={resetFilters} className="font-semibold text-[#1a5cff] hover:underline">Reset filters</button></td></tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col gap-3 px-4 py-3 text-[12.5px] text-slate-600 md:flex-row md:items-center md:justify-between">
            <span>Showing {sorted.length ? (safePage - 1) * perPage + 1 : 0}–{Math.min(safePage * perPage, sorted.length)} of {sorted.length} announcements</span>
            <Pages page={safePage} total={totalPages} onChange={setPage} edges />
            <label className="flex items-center gap-2">Rows per page<Select value={String(perPage)} onChange={(v) => setPerPage(Number(v))} options={["6", "12", "24"]} label="Rows per page" className="w-[64px]" /></label>
          </div>
        </section>

        <div className="flex min-w-0 flex-col gap-4">
          {/* TYPE DISTRIBUTION */}
          <Card title="Announcement Type Distribution" titleClass="whitespace-nowrap text-[15.5px]" action="View Details" onAction={() => setModal({ kind: "types" })}>
            {kpi.total ? (
              <div className="flex items-center gap-5 py-1">
                <TypeDonut rows={types} total={kpi.total} active={type} onSelect={(k) => setType((t) => (t === k ? null : k))} />
                <ul className="min-w-0 flex-1 space-y-[7px]">
                  {types.map((r) => (
                    <li key={r.key}>
                      <button type="button" onClick={() => setType((t) => (t === r.key ? null : r.key))} title={`${r.value} announcements`}
                        className={cn("flex w-full items-center justify-between gap-2 rounded-md px-1.5 py-[3px] text-[12.5px] transition-colors hover:bg-slate-50", type === r.key && "bg-[#eef4ff]", type && type !== r.key && "opacity-50")}>
                        <span className="flex min-w-0 items-center gap-2.5 text-[#1e3a6e]"><span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: r.color }} /><span className="truncate">{r.label}</span></span>
                        <span className="font-medium text-[#1e3a6e]">{pct(r.value, kpi.total)}%</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : <Empty>No announcements in this view.</Empty>}
          </Card>

          {/* RECENT UPDATES */}
          <Card title="Recent Announcement Updates" action="View All" onAction={() => setModal({ kind: "updates" })}>
            {feed.length ? <ul className="space-y-1">{feed.slice(0, 5).map((u) => <UpdateRow key={u.id} u={u} onClick={() => { const a = items.find((x) => x.title === u.title || x.title.startsWith(u.title)); if (a) setModal({ kind: "view", id: a.id }); }} />)}</ul> : <Empty>No recent updates for these announcements.</Empty>}
          </Card>
        </div>
      </div>

      {/* ROW 2 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="Upcoming Scheduled Announcements" action="View All" onAction={() => setModal({ kind: "upcoming" })}>
          {upcoming.length ? <UpcomingTable rows={upcoming.slice(0, 5)} onOpen={(id) => setModal({ kind: "view", id })} /> : <Empty>Nothing scheduled in this view.</Empty>}
        </Card>
        <Card title="Engagement Trend" action="View Details" onAction={() => setModal({ kind: "analytics" })}>
          {trend.some((t) => t.open !== null) ? <EngagementChart rows={trend} /> : <Empty>No sent announcements in this view.</Empty>}
        </Card>
        <Card title="Top Performing Announcements" action="View All" onAction={() => setModal({ kind: "top" })}>
          {top.length ? <TopTable rows={top.slice(0, 5)} onOpen={(id) => setModal({ kind: "view", id })} /> : <Empty>No large broadcasts ({TOP_MIN_RECIPIENTS}+ recipients) in this view.</Empty>}
        </Card>
      </div>

      {/* QUICK ACTIONS */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
        <h2 className="mb-3 text-[16px] font-bold text-[#0f1b3d]">Quick Actions</h2>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
          <ActionRow icon={<Plus className="h-4 w-4" />} tone="bg-[#1a5cff]" title="Create Announcement" sub="Write and publish a new announcement" onClick={() => setModal({ kind: "form", id: null })} />
          <ActionRow icon={<CalendarClock className="h-4 w-4" />} tone="bg-[#1a5cff]" title="Schedule Announcement" sub="Set date and time for future delivery" onClick={() => setModal({ kind: "form", id: null, mode: "schedule" })} />
          <ActionRow icon={<LayoutTemplate className="h-4 w-4" />} tone="bg-[#1a5cff]" title="Manage Templates" sub="Use and edit saved templates" onClick={() => setModal({ kind: "templates" })} />
          <ActionRow icon={<BarChart3 className="h-4 w-4" />} tone="bg-[#1a5cff]" title="View Analytics" sub="Track engagement and performance" onClick={() => setModal({ kind: "analytics" })} />
        </div>
      </section>

      {/* ---------------- modals ---------------- */}

      {viewing && (
        <ModalShell title={viewing.title} subtitle={`${viewing.type} · by ${viewing.author}`} onClose={() => setModal(null)}>
          <p className="mb-4 rounded-lg bg-slate-50 px-3 py-2 text-[12.5px] text-slate-700">{viewing.message}</p>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
            <Detail label="Audience" value={`${viewing.audience} (${fmt(viewing.recipients)} employees)`} />
            <Detail label="Channel" value={viewing.channel} />
            <Detail label={viewing.status === "Scheduled" ? "Goes out on" : "Publish date"} value={fmtDate(viewing.publishDate)} />
            <Detail label="Status" value={viewing.status} />
            <Detail label="Opened" value={sent(viewing) ? `${fmt(viewing.opened)} (${openRate(viewing)}%)` : "Not sent yet"} />
            <Detail label="Clicked" value={sent(viewing) ? `${fmt(viewing.clicked)} (${pct(viewing.clicked, viewing.recipients)}%)` : "Not sent yet"} />
          </dl>
          <Footer>
            {(viewing.status === "Draft" || viewing.status === "Scheduled") && <button type="button" onClick={() => { publishNow([viewing.id]); setModal(null); }} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Send className="h-3.5 w-3.5" />Publish now</button>}
            <PrimaryButton onClick={() => setModal(null)}>Done</PrimaryButton>
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "form" && (
        <AnnouncementForm
          existing={modal.id ? items.find((a) => a.id === modal.id) : undefined}
          template={modal.template}
          scheduleMode={modal.mode === "schedule"}
          titles={items.map((a) => a.title)}
          onClose={() => setModal(null)}
          onSave={(draft, editingId) => {
            if (editingId) {
              patch([editingId], () => draft);
              log(draft.title ?? "", "HR-L&D Manager", draft.status === "Scheduled" ? "scheduled" : "updated");
              setToast(`${draft.title} updated`);
              if (draft.status === "Published") {
                fetch("/api/notifications", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    kind: "announcement",
                    category: "announcements",
                    title: draft.title || "Announcement Update",
                    body: draft.message || draft.title || "Announcement updated",
                    targetRole: "all",
                    targetTenant: "Acme Corp",
                    actionUrl: "/announcements",
                    actionLabel: "View Announcements",
                  }),
                }).catch(() => {});
              }
            } else {
              const aud = AUDIENCES.find((a) => a.label === draft.audience) ?? AUDIENCES[0];
              const full: OrgAnnouncement = { id: uid("ann"), title: draft.title ?? "", type: draft.type ?? "General Notice", audience: aud.label, audienceGroup: aud.group, recipients: aud.recipients, channel: draft.channel ?? "Email", publishDate: draft.publishDate ?? TODAY, status: draft.status ?? "Draft", opened: 0, clicked: 0, author: "HR-L&D Manager", message: draft.message ?? "", createdAt: ANNOUNCEMENTS_NOW, prevStatus: null };
              setItems((list) => [full, ...list]);
              log(full.title, "HR-L&D Manager", full.status === "Published" ? "published" : full.status === "Scheduled" ? "scheduled" : "created");
              setSort(null);
              setToast(full.status === "Published" ? `"${full.title}" sent to ${fmt(full.recipients)} employees` : full.status === "Scheduled" ? `"${full.title}" scheduled for ${fmtDate(full.publishDate)}` : `"${full.title}" saved as a draft`);
              if (full.status === "Published") {
                const targetRole = aud.group === "Managers" ? "org_admin" : aud.group === "New Hires" ? "learner" : "all";
                fetch("/api/notifications", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    kind: "announcement",
                    category: "announcements",
                    title: full.title,
                    body: full.message || full.title,
                    targetRole,
                    targetTenant: "Acme Corp",
                    actionUrl: "/announcements",
                    actionLabel: "View Announcements",
                    meta: { "Audience": aud.label, "Channel": full.channel, "Author": full.author },
                  }),
                }).catch(() => {});
              }
            }
            setModal(null);
          }}
        />
      )}

      {modal?.kind === "delete" && (
        <ModalShell title={modal.ids.length > 1 ? `Delete ${modal.ids.length} announcements?` : "Delete announcement?"} onClose={() => setModal(null)}>
          <p className="text-sm text-slate-600">{items.filter((a) => modal.ids.includes(a.id)).map((a) => a.title).join(", ")} will be removed along with their engagement data. Expire instead to keep the history.</p>
          <Footer>
            <button type="button" onClick={() => setModal(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
            <button type="button" onClick={() => { const n = modal.ids.length; setItems((list) => list.filter((a) => !modal.ids.includes(a.id))); setSelected((prev) => { const next = new Set(prev); modal.ids.forEach((id) => next.delete(id)); return next; }); setToast(`${n} announcement${n > 1 ? "s" : ""} deleted`); setModal(null); }} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"><Trash2 className="h-3.5 w-3.5" />Delete</button>
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "templates" && (
        <TemplatesModal
          templates={templates}
          onClose={() => setModal(null)}
          onUse={(t) => setModal({ kind: "form", id: null, template: t })}
          onAdd={(t) => { setTemplates((list) => [...list, t]); setToast(`Template "${t.name}" saved`); }}
          onRemove={(id) => setTemplates((list) => list.filter((t) => t.id !== id))}
        />
      )}

      {modal?.kind === "analytics" && (
        <ModalShell title="Announcement analytics" subtitle={`${filtered.filter(measured).length} measured announcements${hasFilters ? " in the current view" : ""}`} onClose={() => setModal(null)}>
          <EngagementChart rows={trend} />
          <AnalyticsTable title="By type" rows={ANNOUNCEMENT_TYPES.map((t) => [t, filtered.filter((a) => measured(a) && a.type === t)] as const)} />
          <AnalyticsTable title="By channel" rows={ANNOUNCEMENT_CHANNELS.map((c) => [c, filtered.filter((a) => measured(a) && a.channel === c)] as const)} />
          <p className="mt-3 text-[11.5px] text-slate-500">Target reach: {fmt(kpi.reach)} of {fmt(ORG_HEADCOUNT)} employees ({pct(kpi.reach, ORG_HEADCOUNT)}%) are covered by published or scheduled announcements.</p>
        </ModalShell>
      )}

      {modal?.kind === "types" && (
        <ModalShell title="Announcement types" subtitle={`${kpi.total} announcements`} onClose={() => setModal(null)}>
          <AnalyticsTable title="" rows={ANNOUNCEMENT_TYPES.map((t) => [t, filtered.filter((a) => a.type === t)] as const)} showCount onPick={(t) => { setType(t as AnnouncementType); setModal(null); }} />
        </ModalShell>
      )}
      {modal?.kind === "upcoming" && (
        <ModalShell title="Scheduled announcements" subtitle={`${upcoming.length} scheduled`} onClose={() => setModal(null)}>
          {upcoming.length ? <UpcomingTable rows={upcoming} onOpen={(id) => setModal({ kind: "view", id })} /> : <Empty>Nothing scheduled.</Empty>}
          <Footer><PrimaryButton onClick={() => setModal({ kind: "form", id: null, mode: "schedule" })}><CalendarClock className="h-3.5 w-3.5" />Schedule announcement</PrimaryButton></Footer>
        </ModalShell>
      )}
      {modal?.kind === "top" && (
        <ModalShell title="Top performing announcements" subtitle={`Highest open rate among broadcasts to ${TOP_MIN_RECIPIENTS}+ employees`} onClose={() => setModal(null)}>
          {top.length ? <TopTable rows={top} onOpen={(id) => setModal({ kind: "view", id })} /> : <Empty>No large broadcasts.</Empty>}
        </ModalShell>
      )}
      {modal?.kind === "updates" && (
        <ModalShell title="Recent announcement updates" subtitle={`${feed.length} updates`} onClose={() => setModal(null)}>
          {feed.length ? <ul className="space-y-1">{feed.map((u) => <UpdateRow key={u.id} u={u} onClick={() => { const a = items.find((x) => x.title === u.title || x.title.startsWith(u.title)); if (a) setModal({ kind: "view", id: a.id }); }} />)}</ul> : <Empty>No updates.</Empty>}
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

/** ring split by white gaps, starting at 12 o'clock; clicking a segment filters by that type */
function TypeDonut({ rows, total, active, onSelect }: { rows: { key: AnnouncementType; label: string; color: string; value: number }[]; total: number; active: AnnouncementType | null; onSelect: (k: AnnouncementType) => void }) {
  const r = 55;
  const c = 2 * Math.PI * r;
  const gap = rows.filter((row) => row.value).length > 1 ? 2.2 : 0;
  let offset = 0;
  return (
    <div className="relative h-[138px] w-[138px] flex-none">
      <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
        {rows.map((row) => {
          if (!row.value) return null;
          const len = (row.value / total) * c;
          const el = (
            <circle key={row.key} cx="70" cy="70" r={r} fill="none" stroke={row.color} strokeWidth="21" strokeDasharray={`${Math.max(len - gap, 0.5)} ${c}`} strokeDashoffset={-offset}
              opacity={active && active !== row.key ? 0.3 : 1} className="cursor-pointer transition-opacity" onClick={() => onSelect(row.key)}>
              <title>{`${row.label}: ${row.value} (${pct(row.value, total)}%)`}</title>
            </circle>
          );
          offset += len;
          return el;
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[26px] font-bold leading-none text-[#1e3a6e]">{fmt(total)}</span>
        <span className="mt-1 text-[10px] font-medium text-[#1e3a6e]">Announcements</span>
      </div>
    </div>
  );
}

function Card({ title, titleClass, action, onAction, children }: { title: string; titleClass?: string; action: string; onAction: () => void; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className={cn("text-[16px] font-bold text-[#0f1b3d]", titleClass)}>{title}</h2>
        <button type="button" onClick={onAction} className="flex-none text-[12px] font-semibold text-[#1a5cff] hover:underline">{action}</button>
      </div>
      {children}
    </section>
  );
}

function UpdateRow({ u, onClick }: { u: OrgAnnouncementUpdate; onClick: () => void }) {
  const icon = UPDATE_ICON[u.kind];
  return (
    <li>
      <button type="button" onClick={onClick} className="flex w-full items-start gap-3 rounded-lg px-1 py-1.5 text-left hover:bg-slate-50">
        <span className={cn("flex h-8 w-8 flex-none items-center justify-center rounded-lg", icon.tone)}>{icon.icon}</span>
        <span className="min-w-0 flex-1 leading-snug">
          <span className="block truncate text-[12px] font-semibold text-[#0f1b3d]">{u.title}</span>
          <span className="block truncate text-[11px] text-slate-500">{icon.verb} by {u.actor}</span>
        </span>
        <span className="flex-none text-[10.5px] text-slate-400">{ago(u.at)}</span>
      </button>
    </li>
  );
}

function UpcomingTable({ rows, onOpen }: { rows: OrgAnnouncement[]; onOpen: (id: string) => void }) {
  return (
    <table className="w-full text-[11.5px]">
      <thead><tr className="bg-[#f8fafc] text-left text-[11px] font-medium text-[#334155]"><th className="rounded-l-md px-2 py-1.5">Date</th><th className="px-1 py-1.5">Announcement Title</th><th className="rounded-r-md px-1 py-1.5">Audience</th></tr></thead>
      <tbody className="divide-y divide-slate-100">
        {rows.map((a) => (
          <tr key={a.id} onClick={() => onOpen(a.id)} className="cursor-pointer hover:bg-slate-50" title={`${daysFromToday(a.publishDate)} day(s) from now · ${a.channel}`}>
            <td className="whitespace-nowrap px-2 py-1.5 text-slate-600"><span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5 text-[#1a5cff]" />{fmtDate(a.publishDate)}</span></td>
            <td className="px-1 py-1.5 leading-snug text-[#1a3a8f]">{a.title}</td>
            <td className="px-1 py-1.5 text-slate-600">{a.audience}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function TopTable({ rows, onOpen }: { rows: OrgAnnouncement[]; onOpen: (id: string) => void }) {
  return (
    <table className="w-full text-[11.5px]">
      <thead><tr className="bg-[#f8fafc] text-left text-[11px] font-medium text-[#334155]"><th className="rounded-l-md px-2 py-1.5">#</th><th className="px-1 py-1.5">Announcement Title</th><th className="rounded-r-md px-2 py-1.5 text-right">Engagement Rate</th></tr></thead>
      <tbody className="divide-y divide-slate-100">
        {rows.map((a, i) => (
          <tr key={a.id} onClick={() => onOpen(a.id)} className="cursor-pointer hover:bg-slate-50">
            <td className="px-2 py-1.5 text-slate-600">{i + 1}</td>
            <td className="px-1 py-1.5 leading-snug text-[#1a3a8f]">{a.title}</td>
            <td className="px-2 py-1.5 text-right font-semibold text-[#0f1b3d]">{openRate(a)}%</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** open rate and click rate per month, with values at each point */
function EngagementChart({ rows }: { rows: { label: string; open: number | null; click: number | null }[] }) {
  const W = 360;
  const H = 180;
  const L = 34;
  const R = 14;
  const T = 26;
  const B = 22;
  const PAD = 16;
  const x = (i: number) => L + PAD + (i * (W - L - R - 2 * PAD)) / (rows.length - 1);
  const y = (v: number) => T + ((100 - v) * (H - T - B)) / 100;
  const series = [
    { key: "open" as const, color: "#1a5cff", label: "Open Rate", dy: -8 },
    { key: "click" as const, color: "#10b981", label: "Click Rate", dy: -8 },
  ];
  return (
    <div>
      <div className="mb-1 flex items-center justify-center gap-5 text-[11.5px] text-[#1e3a6e]">
        {series.map((s) => <span key={s.key} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />{s.label}</span>)}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Engagement trend">
        {[0, 20, 40, 60, 80, 100].map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#f1f5f9" />
            <text x={L - 6} y={y(v) + 3.5} textAnchor="end" fontSize="9.5" fill="#1e3a6e">{v}%</text>
          </g>
        ))}
        {rows.map((r, i) => <text key={r.label} x={x(i)} y={H - 6} textAnchor="middle" fontSize="10" fill="#1e3a6e">{r.label}</text>)}
        {series.map((s) => {
          const pts = rows.map((r, i) => (r[s.key] === null ? null : { i, v: r[s.key] as number })).filter((p): p is { i: number; v: number } => p !== null);
          return (
            <g key={s.key}>
              <path d={pts.map((p, k) => `${k ? "L" : "M"}${x(p.i)},${y(p.v)}`).join(" ")} fill="none" stroke={s.color} strokeWidth="2.2" strokeLinejoin="round" />
              {pts.map((p) => (
                <g key={p.i}>
                  <circle cx={x(p.i)} cy={y(p.v)} r="4" fill="#fff" stroke={s.color} strokeWidth="2.2" />
                  <text x={x(p.i)} y={y(p.v) + s.dy} textAnchor="middle" fontSize="10" fontWeight="700" fill={s.color === "#10b981" ? "#059669" : "#1e3a6e"}>{Math.round(p.v)}%</text>
                  <title>{`${rows[p.i].label} ${s.label}: ${Math.round(p.v)}%`}</title>
                </g>
              ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function AnalyticsTable({ title, rows, showCount, onPick }: { title: string; rows: (readonly [string, OrgAnnouncement[]])[]; showCount?: boolean; onPick?: (k: string) => void }) {
  return (
    <div className="mt-3">
      {title && <p className="mb-1 text-xs font-semibold text-[#0f1b3d]">{title}</p>}
      <table className="w-full text-[12px]">
        <thead><tr className="text-left text-slate-500"><th className="py-1">{title ? title.charAt(3).toUpperCase() + title.slice(4) : "Type"}</th>{showCount && <th className="py-1 text-right">Count</th>}<th className="py-1 text-right">Open rate</th><th className="py-1 text-right">Click rate</th></tr></thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map(([k, list]) => {
            const sentList = list.filter(measured);
            const rec = sentList.reduce((s, a) => s + a.recipients, 0);
            return (
              <tr key={k} onClick={onPick ? () => onPick(k) : undefined} className={onPick ? "cursor-pointer hover:bg-slate-50" : undefined}>
                <td className="py-1.5 font-medium text-[#0f1b3d]">{k}</td>
                {showCount && <td className="py-1.5 text-right text-slate-600">{list.length}</td>}
                <td className="py-1.5 text-right text-slate-600">{rec ? `${pct(sentList.reduce((s, a) => s + a.opened, 0), rec)}%` : "—"}</td>
                <td className="py-1.5 text-right text-slate-600">{rec ? `${pct(sentList.reduce((s, a) => s + a.clicked, 0), rec)}%` : "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function AnnouncementForm({ existing, template, scheduleMode, titles, onClose, onSave }: {
  existing?: OrgAnnouncement;
  template?: OrgAnnouncementTemplate;
  scheduleMode: boolean;
  titles: string[];
  onClose: () => void;
  onSave: (draft: Partial<OrgAnnouncement>, editingId: string | null) => void;
}) {
  const [title, setTitle] = useState(existing?.title ?? template?.title ?? "");
  const [type, setType] = useState<AnnouncementType>(existing?.type ?? template?.type ?? "General Notice");
  const [audience, setAudience] = useState(existing?.audience ?? "All Employees");
  const [channel, setChannel] = useState<AnnouncementChannel>(existing?.channel ?? "Email + In-App");
  const [mode, setMode] = useState<"Publish now" | "Schedule" | "Save as draft">(scheduleMode ? "Schedule" : existing?.status === "Scheduled" ? "Schedule" : existing ? "Save as draft" : "Publish now");
  const [date, setDate] = useState(existing && existing.publishDate > TODAY ? existing.publishDate : isoLocal(ANNOUNCEMENTS_NOW + 7 * DAY_MS));
  const [message, setMessage] = useState(existing?.message ?? template?.message ?? "");
  const [error, setError] = useState<string | null>(null);
  const input = "h-9 w-full rounded-lg border border-slate-200 px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none";
  const recipients = AUDIENCES.find((a) => a.label === audience)?.recipients ?? 0;
  return (
    <ModalShell title={existing ? "Edit announcement" : mode === "Schedule" ? "Schedule announcement" : "Create announcement"} subtitle={template ? `From template "${template.name}"` : "Write once, deliver by email and in the app"} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const t = title.trim();
          if (!t) return setError("Give the announcement a title.");
          if (titles.some((x) => x.toLowerCase() === t.toLowerCase() && x !== existing?.title)) return setError("An announcement with this title already exists.");
          if (!message.trim()) return setError("Write the message employees will receive.");
          if (/\{\{.+?\}\}/.test(t + message)) return setError("Replace the {{placeholders}} from the template first.");
          if (mode === "Schedule" && (!date || date <= TODAY)) return setError("Pick a delivery date after today.");
          const status: AnnouncementStatus = mode === "Publish now" ? "Published" : mode === "Schedule" ? "Scheduled" : "Draft";
          onSave({ title: t, type, audience, channel, message: message.trim(), status, publishDate: mode === "Publish now" ? TODAY : date, ...(existing ? { audienceGroup: AUDIENCES.find((a) => a.label === audience)?.group, recipients } : {}) }, existing?.id ?? null);
        }}
        className="grid grid-cols-2 gap-3 text-xs font-medium text-slate-600"
      >
        <label className="col-span-2 flex flex-col gap-1">Title<input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. New course: Presentation Skills" className={input} /></label>
        <label className="flex flex-col gap-1">Type<select value={type} onChange={(e) => setType(e.target.value as AnnouncementType)} className={input}>{ANNOUNCEMENT_TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
        <label className="flex flex-col gap-1">Channel<select value={channel} onChange={(e) => setChannel(e.target.value as AnnouncementChannel)} className={input}>{ANNOUNCEMENT_CHANNELS.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className="flex flex-col gap-1">Audience<select value={audience} onChange={(e) => setAudience(e.target.value)} className={input}>{AUDIENCES.map((a) => <option key={a.label} value={a.label}>{a.label} ({a.recipients})</option>)}</select></label>
        <label className="flex flex-col gap-1">Delivery<select value={mode} onChange={(e) => setMode(e.target.value as typeof mode)} className={input}>{(existing ? ["Schedule", "Save as draft", "Publish now"] : ["Publish now", "Schedule", "Save as draft"]).map((m) => <option key={m}>{m}</option>)}</select></label>
        {mode === "Schedule" && <label className="flex flex-col gap-1">Delivery date<input type="date" value={date} min={isoLocal(ANNOUNCEMENTS_NOW + DAY_MS)} onChange={(e) => setDate(e.target.value)} className={input} /></label>}
        <label className="col-span-2 flex flex-col gap-1">Message<textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={4} placeholder="What should employees know?" className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none" /></label>
        <p className="col-span-2 text-[11px] text-slate-500"><Timer className="mr-1 inline h-3.5 w-3.5" />Reaches {fmt(recipients)} employees via {channel}.</p>
        {error && <p className="col-span-2 text-[11.5px] text-rose-600">{error}</p>}
        <div className="col-span-2 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
          <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-[#1a5cff] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1450e6]">{mode === "Publish now" ? <Send className="h-3.5 w-3.5" /> : mode === "Schedule" ? <CalendarClock className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5" />}{mode === "Publish now" ? "Publish" : mode === "Schedule" ? "Schedule" : "Save draft"}</button>
        </div>
      </form>
    </ModalShell>
  );
}

function TemplatesModal({ templates, onClose, onUse, onAdd, onRemove }: { templates: OrgAnnouncementTemplate[]; onClose: () => void; onUse: (t: OrgAnnouncementTemplate) => void; onAdd: (t: OrgAnnouncementTemplate) => void; onRemove: (id: string) => void }) {
  const [name, setName] = useState("");
  const [type, setType] = useState<AnnouncementType>("General Notice");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const input = "h-9 w-full rounded-lg border border-slate-200 px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none";
  return (
    <ModalShell title="Announcement templates" subtitle={`${templates.length} saved templates`} onClose={onClose}>
      <ul className="max-h-[36vh] space-y-1.5 overflow-y-auto">
        {templates.map((t) => (
          <li key={t.id} className="flex items-center gap-3 rounded-lg border border-slate-100 px-2.5 py-2">
            <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: TYPE_COLOR[t.type] }} />
            <span className="min-w-0 flex-1 leading-snug"><span className="block truncate text-[12.5px] font-semibold text-[#0f1b3d]">{t.name}</span><span className="block truncate text-[11px] text-slate-500">{t.title}</span></span>
            <button type="button" onClick={() => onUse(t)} className="rounded-md bg-[#eef4ff] px-2 py-1 text-[11px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Use</button>
            <button type="button" onClick={() => onRemove(t.id)} aria-label={`Delete ${t.name}`} className="rounded-md p-1 text-rose-500 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" /></button>
          </li>
        ))}
        {!templates.length && <Empty>No templates yet.</Empty>}
      </ul>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim() || !title.trim() || !message.trim()) return setError("Name, title and message are required.");
          if (templates.some((t) => t.name.toLowerCase() === name.trim().toLowerCase())) return setError("A template with this name already exists.");
          onAdd({ id: uid("atpl"), name: name.trim(), type, title: title.trim(), message: message.trim() });
          setName(""); setTitle(""); setMessage(""); setError(null);
        }}
        className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs font-medium text-slate-600"
      >
        <p className="col-span-2 text-xs font-semibold text-[#0f1b3d]">New template <span className="font-normal text-slate-500">(use {"{{placeholders}}"} for the parts that change)</span></p>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Template name" className={input} />
        <select value={type} onChange={(e) => setType(e.target.value as AnnouncementType)} className={input}>{ANNOUNCEMENT_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title, e.g. Welcome {{name}}" className={cn(input, "col-span-2")} />
        <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={2} placeholder="Message" className="col-span-2 rounded-lg border border-slate-200 px-2.5 py-2 text-[12.5px] focus:border-[#1a5cff] focus:outline-none" />
        {error && <p className="col-span-2 text-[11.5px] text-rose-600">{error}</p>}
        <div className="col-span-2 flex justify-end"><button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-[#1a5cff] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1450e6]"><Plus className="h-3.5 w-3.5" />Save template</button></div>
      </form>
    </ModalShell>
  );
}
