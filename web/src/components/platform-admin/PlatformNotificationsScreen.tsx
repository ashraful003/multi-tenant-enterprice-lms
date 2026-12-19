"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Bell,
  BellRing,
  Building2,
  Calendar,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Database,
  Download,
  Eye,
  FileText,
  Film,
  Filter,
  Headphones,
  Link2,
  Mail,
  Megaphone,
  MessageSquare,
  MoreHorizontal,
  Plus,
  Search,
  Send,
  Server,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
  EyeOff,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { cn } from "@/lib/utils";
import { combineStatus, usePlatformCollection, usePlatformDoc } from "@/lib/usePlatformCollection";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import {
  DAY_MS,
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_CHANNELS,
  NOTIFICATION_GROUPS,
  NOTIFICATION_ORGS,
  NOTIFICATION_PRIORITIES,
  NOTIF_DATA_START,
  NOTIF_NOW,
  groupOfNotification,
  DEFAULT_ALERT_CHANNELS,
  type AlertRule,
  type NotificationCategory,
  type NotificationChannel,
  type NotificationGroup,
  type NotificationPriority,
  type PlatformNotification,
} from "@/lib/data/notificationsAlerts";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const pad = (n: number) => String(n).padStart(2, "0");

function startOfDay(ms: number) {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}
function fmtDate(ms: number) {
  const d = new Date(ms);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}
function fmtShort(ms: number) {
  const d = new Date(ms);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}
function fmtDateTime(ms: number) {
  const d = new Date(ms);
  return `${fmtDate(ms)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function toInputValue(ms: number) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function fromInputValue(v: string) {
  const [y, m, d] = v.split("-").map(Number);
  return new Date(y, m - 1, d).getTime();
}
function relativeTime(ms: number) {
  const mins = Math.floor(Math.max(0, NOTIF_NOW - ms) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
  const d = Math.floor(h / 24);
  return `${d} day${d === 1 ? "" : "s"} ago`;
}
function downloadFile(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
const fmtN = (n: number) => n.toLocaleString("en-US");

const PRIORITY_STYLE: Record<NotificationPriority, { pill: string; icon?: ReactNode }> = {
  Critical: { pill: "bg-[#ffe4e6] text-[#e11d48]", icon: <AlertTriangle className="h-3 w-3" /> },
  High: { pill: "bg-[#ffedd5] text-[#ea580c]" },
  Medium: { pill: "bg-[#fef3c7] text-[#b45309]", icon: <AlertTriangle className="h-3 w-3" /> },
  Low: { pill: "bg-[#e8f0ff] text-[#2563eb]" },
};
const PRIORITY_RANK: Record<NotificationPriority, number> = { Low: 1, Medium: 2, High: 3, Critical: 4 };

const CATEGORY_ICON: Record<NotificationCategory, { icon: ReactNode; cls: string }> = {
  Security: { icon: <AlertTriangle className="h-3.5 w-3.5" />, cls: "bg-[#ffe4e6] text-[#e11d48]" },
  Subscription: { icon: <CreditCard className="h-3.5 w-3.5" />, cls: "bg-[#e8f0ff] text-[#2563eb]" },
  Approval: { icon: <CheckCircle2 className="h-3.5 w-3.5" />, cls: "bg-[#dcfce7] text-[#16a34a]" },
  Support: { icon: <Headphones className="h-3.5 w-3.5" />, cls: "bg-[#ffe4e6] text-[#e11d48]" },
  Transcoding: { icon: <Film className="h-3.5 w-3.5" />, cls: "bg-[#e8f0ff] text-[#2563eb]" },
  Infrastructure: { icon: <Server className="h-3.5 w-3.5" />, cls: "bg-[#ffe4e6] text-[#e11d48]" },
  Reports: { icon: <FileText className="h-3.5 w-3.5" />, cls: "bg-[#e8f0ff] text-[#2563eb]" },
  Organization: { icon: <Building2 className="h-3.5 w-3.5" />, cls: "bg-[#dcfce7] text-[#16a34a]" },
  "Data Export": { icon: <Database className="h-3.5 w-3.5" />, cls: "bg-[#e8f0ff] text-[#2563eb]" },
  Announcement: { icon: <Megaphone className="h-3.5 w-3.5" />, cls: "bg-[#f3e8ff] text-[#7c3aed]" },
};

const CHANNEL_ICON: Record<NotificationChannel, ReactNode> = {
  Email: <Mail className="h-4 w-4" />,
  "In-App": <Bell className="h-4 w-4" />,
  SMS: <MessageSquare className="h-4 w-4" />,
  Webhook: <Link2 className="h-4 w-4" />,
};

/* ------------------------------------------------------------------ */
/* Filter model                                                        */
/* ------------------------------------------------------------------ */

type RangePreset = "today" | "7d" | "14d" | "30d" | "custom";
interface DateRange {
  preset: RangePreset;
  from: number;
  to: number; // start of last (inclusive) day
}
const PRESET_LABEL: Record<RangePreset, string> = {
  today: "Today",
  "7d": "Last 7 days",
  "14d": "Last 14 days",
  "30d": "Last 30 days",
  custom: "Custom range",
};
const LAST_DAY = startOfDay(NOTIF_NOW);
const presetDays = (p: Exclude<RangePreset, "custom">) => (p === "today" ? 1 : p === "7d" ? 7 : p === "14d" ? 14 : 30);
function presetRange(p: Exclude<RangePreset, "custom">, end = LAST_DAY): DateRange {
  return { preset: p, from: end - (presetDays(p) - 1) * DAY_MS, to: end };
}

const ALL_TYPES = "All Types";
const ALL_PRIORITIES = "All Severities";
const ALL_ORGS = "All Organizations";
const ALL_STATUSES = "All Statuses";
const STATUS_OPTIONS = [ALL_STATUSES, "Unread", "Read", "Resolved", "Unresolved"];

type QuickFilter = "pending-approvals";
const QUICK_LABEL: Record<QuickFilter, string> = { "pending-approvals": "Pending approvals" };

const uid = (p: string) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

/* ------------------------------------------------------------------ */
/* Screen                                                              */
/* ------------------------------------------------------------------ */

export function PlatformNotificationsScreen() {
  const [items, setItems, itemsStatus] = usePlatformCollection<PlatformNotification>("notifications.items");
  const [range, setRange] = useState<DateRange>(() => presetRange("7d"));
  const [search, setSearch] = useState("");
  const [type, setType] = useState(ALL_TYPES);
  const [priority, setPriority] = useState(ALL_PRIORITIES);
  const [org, setOrg] = useState(ALL_ORGS);
  const [status, setStatus] = useState(ALL_STATUSES);
  const [quick, setQuick] = useState<QuickFilter | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [sortKey, setSortKey] = useState<"time" | "priority">("time");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [trendDays, setTrendDays] = useState(14);
  const [channelDays, setChannelDays] = useState(7);

  const [channelsOn, setChannelsOn, channelsStatus] = usePlatformDoc<Record<NotificationChannel, boolean>>("notifications.channels", DEFAULT_ALERT_CHANNELS);
  const [rules, setRules, rulesStatus] = usePlatformCollection<AlertRule>("notifications.rules");
  const dataStatus = combineStatus(itemsStatus, channelsStatus, rulesStatus);

  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [detail, setDetail] = useState<PlatformNotification | null>(null);
  const [modal, setModal] = useState<"rule" | "prefs" | "announce" | null>(null);
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);
  const clockRef = useRef(0);
  const tableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.undo ? 6000 : 3200);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!openMenu) return;
    function onDown(e: MouseEvent) {
      const el = (e.target as HTMLElement).closest("[data-menu]");
      if (!el || el.getAttribute("data-menu") !== openMenu) setOpenMenu(null);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [openMenu]);

  useEffect(() => {
    setPage(1);
    setSelected(new Set());
  }, [range, search, type, priority, org, status, quick, perPage, sortDir, sortKey]);

  // keep the open detail modal in sync with item updates
  useEffect(() => {
    if (detail) {
      const fresh = items.find((i) => i.id === detail.id);
      if (fresh && fresh !== detail) setDetail(fresh);
    }
  }, [items, detail]);

  /* ---------------- derived data ---------------- */

  const matches = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (n: PlatformNotification) => {
      if (type !== ALL_TYPES && n.category !== type) return false;
      if (priority !== ALL_PRIORITIES && n.priority !== priority) return false;
      if (org !== ALL_ORGS && n.organization !== org) return false;
      if (status === "Unread" && n.status !== "Unread") return false;
      if (status === "Read" && n.status !== "Read") return false;
      if (status === "Resolved" && !n.resolvedAt) return false;
      if (status === "Unresolved" && (!n.resolvable || n.resolvedAt)) return false;
      if (quick === "pending-approvals" && n.approval !== "Pending") return false;
      if (q && !`${n.title} ${n.message} ${n.organization} ${n.category}`.toLowerCase().includes(q)) return false;
      return true;
    };
  }, [search, type, priority, org, status, quick]);

  const rangeEnd = range.to + DAY_MS;
  const rangeLen = rangeEnd - range.from;
  const inRange = (n: PlatformNotification, from: number, to: number) => n.time >= from && n.time < to;

  const filtered = useMemo(() => items.filter((n) => inRange(n, range.from, rangeEnd) && matches(n)), [items, range.from, rangeEnd, matches]);
  const previous = useMemo(() => items.filter((n) => inRange(n, range.from - rangeLen, range.from) && matches(n)), [items, range.from, rangeLen, matches]);

  const sorted = useMemo(() => {
    const dir = sortDir === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) =>
      sortKey === "priority" ? (PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]) * dir || b.time - a.time : (a.time - b.time) * dir,
    );
  }, [filtered, sortDir, sortKey]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / perPage));
  const safePage = Math.min(page, totalPages);
  const pageRows = sorted.slice((safePage - 1) * perPage, safePage * perPage);

  const stats = useMemo(() => {
    const count = (l: PlatformNotification[], f: (n: PlatformNotification) => boolean) => l.reduce((s, n) => (f(n) ? s + 1 : s), 0);
    const dayStart = range.to;
    const resolvedOn = (from: number) =>
      items.filter((n) => n.resolvedAt !== null && n.resolvedAt >= from && n.resolvedAt < from + DAY_MS && matches(n)).length;
    return {
      total: [filtered.length, previous.length],
      unread: [count(filtered, (n) => n.status === "Unread"), count(previous, (n) => n.status === "Unread")],
      critical: [count(filtered, (n) => n.priority === "Critical"), count(previous, (n) => n.priority === "Critical")],
      approvals: [count(filtered, (n) => n.approval === "Pending"), count(filtered, (n) => n.category === "Approval")],
      resolved: [resolvedOn(dayStart), resolvedOn(dayStart - DAY_MS)],
    };
  }, [filtered, previous, items, range.to, matches]);

  const distribution = useMemo(() => {
    const counts = new Map<NotificationGroup, number>();
    for (const n of filtered) counts.set(groupOfNotification(n.category), (counts.get(groupOfNotification(n.category)) ?? 0) + 1);
    return NOTIFICATION_GROUPS.map((g) => ({ ...g, value: counts.get(g.id) ?? 0, percent: filtered.length ? ((counts.get(g.id) ?? 0) / filtered.length) * 100 : 0 }));
  }, [filtered]);

  const trend = useMemo(() => {
    const days: { day: number; total: number; critical: number }[] = [];
    for (let i = trendDays - 1; i >= 0; i--) days.push({ day: range.to - i * DAY_MS, total: 0, critical: 0 });
    const start = days[0].day;
    for (const n of items) {
      if (n.time < start || n.time >= rangeEnd || !matches(n)) continue;
      const idx = Math.floor((startOfDay(n.time) - start) / DAY_MS);
      if (idx >= 0 && idx < days.length) {
        days[idx].total++;
        if (n.priority === "Critical") days[idx].critical++;
      }
    }
    return days;
  }, [items, trendDays, range.to, rangeEnd, matches]);

  const channelStats = useMemo(() => {
    const from = rangeEnd - channelDays * DAY_MS;
    return NOTIFICATION_CHANNELS.map((ch) => {
      const list = items.filter((n) => n.channel === ch && n.time >= from && n.time < rangeEnd && matches(n));
      const delivered = list.filter((n) => n.delivered).length;
      return { channel: ch, sent: list.length, delivered, rate: list.length ? (delivered / list.length) * 100 : 0 };
    });
  }, [items, channelDays, rangeEnd, matches]);

  const criticalAlerts = useMemo(() => filtered.filter((n) => n.priority === "Critical").slice(0, 5), [filtered]);
  const pendingApprovals = useMemo(() => filtered.filter((n) => n.approval === "Pending").slice(0, 4), [filtered]);
  const recentlyResolved = useMemo(
    () => filtered.filter((n) => n.resolvedAt).sort((a, b) => (b.resolvedAt ?? 0) - (a.resolvedAt ?? 0)).slice(0, 4),
    [filtered],
  );

  const rangeLabel = range.from === range.to ? fmtDate(range.from) : `${fmtDate(range.from)} - ${fmtDate(range.to)}`;
  const helper = range.preset === "today" || rangeLen === DAY_MS ? "vs. previous day" : range.preset === "7d" ? "vs. last 7 days" : `vs. previous ${Math.round(rangeLen / DAY_MS)} days`;
  const hasFilters =
    search.trim() !== "" || type !== ALL_TYPES || priority !== ALL_PRIORITIES || org !== ALL_ORGS || status !== ALL_STATUSES || quick !== null || range.preset !== "7d";

  /* ---------------- actions ---------------- */

  const notify = (text: string, undo?: () => void) => setToast({ text, undo });
  const scrollToTable = () => requestAnimationFrame(() => tableRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));

  function resetFilters() {
    setSearch("");
    setType(ALL_TYPES);
    setPriority(ALL_PRIORITIES);
    setOrg(ALL_ORGS);
    setStatus(ALL_STATUSES);
    setQuick(null);
    setRange(presetRange("7d"));
    setSortKey("time");
    setSortDir("desc");
  }

  function patchItems(ids: Set<string> | string[], patch: (n: PlatformNotification) => PlatformNotification) {
    const set = ids instanceof Set ? ids : new Set(ids);
    setItems((prev) => prev.map((n) => (set.has(n.id) ? patch(n) : n)));
  }

  function snapshotUndo(ids: string[]) {
    const before = new Map(items.filter((n) => ids.includes(n.id)).map((n) => [n.id, n]));
    return () => {
      setItems((prev) => {
        const restored = prev.map((n) => before.get(n.id) ?? n);
        // re-add removed entries
        const present = new Set(restored.map((n) => n.id));
        const missing = Array.from(before.values()).filter((n) => !present.has(n.id));
        return missing.length ? [...restored, ...missing].sort((a, b) => b.time - a.time) : restored;
      });
      setToast({ text: "Change undone." });
    };
  }

  function markRead(ids: string[], read: boolean) {
    const target = ids.filter((id) => items.find((n) => n.id === id)?.status !== (read ? "Read" : "Unread"));
    if (!target.length) {
      notify(read ? "Already marked as read." : "Already unread.");
      return;
    }
    const undo = snapshotUndo(target);
    patchItems(target, (n) => ({ ...n, status: read ? "Read" : "Unread" }));
    notify(`${fmtN(target.length)} notification${target.length === 1 ? "" : "s"} marked as ${read ? "read" : "unread"}.`, undo);
  }

  function resolve(ids: string[]) {
    const target = ids.filter((id) => {
      const n = items.find((x) => x.id === id);
      return n?.resolvable && !n.resolvedAt;
    });
    if (!target.length) {
      notify("Nothing to resolve — only open alerts can be resolved.");
      return;
    }
    const undo = snapshotUndo(target);
    const at = NOTIF_NOW + ++clockRef.current;
    patchItems(target, (n) => ({ ...n, resolvedAt: at, resolution: "Resolved by admin", status: "Read" }));
    notify(`${target.length} alert${target.length === 1 ? "" : "s"} resolved.`, undo);
  }

  function dismiss(ids: string[]) {
    const undo = snapshotUndo(ids);
    const set = new Set(ids);
    setItems((prev) => prev.filter((n) => !set.has(n.id)));
    setSelected(new Set());
    if (detail && set.has(detail.id)) setDetail(null);
    notify(`${ids.length} notification${ids.length === 1 ? "" : "s"} dismissed.`, undo);
  }

  function decideApproval(n: PlatformNotification, approve: boolean) {
    const undo = snapshotUndo([n.id]);
    patchItems([n.id], (x) => ({ ...x, approval: approve ? "Approved" : "Rejected", status: "Read" }));
    notify(`${n.title} for ${n.organization} ${approve ? "approved" : "rejected"}.`, undo);
  }

  function markAllRead() {
    const ids = filtered.filter((n) => n.status === "Unread").map((n) => n.id);
    if (!ids.length) {
      notify("All notifications in this view are already read.");
      return;
    }
    markRead(ids, true);
  }

  function exportCsv() {
    if (!sorted.length) {
      notify("Nothing to export — no notifications match the filters.");
      return;
    }
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const header = "Time,Title,Category,Organization,Priority,Status,Channel,Delivered,Resolved,Approval";
    const lines = sorted.map((n) =>
      [fmtDateTime(n.time), n.title, n.category, n.organization, n.priority, n.status, n.channel, n.delivered ? "Yes" : "No", n.resolvedAt ? fmtDateTime(n.resolvedAt) : "", n.approval ?? ""]
        .map(esc)
        .join(","),
    );
    downloadFile(`notifications_${toInputValue(range.from)}_to_${toInputValue(range.to)}.csv`, [header, ...lines].join("\n"), "text/csv;charset=utf-8");
    notify(`Exported ${fmtN(sorted.length)} notifications to CSV.`);
  }

  function toggleSelectPage() {
    const allSelected = pageRows.every((n) => selected.has(n.id));
    setSelected((prev) => {
      const next = new Set(prev);
      pageRows.forEach((n) => (allSelected ? next.delete(n.id) : next.add(n.id)));
      return next;
    });
  }

  const selectedIds = Array.from(selected);

  /* ---------------- render ---------------- */

  if (dataStatus !== "ready") {
    return (
      <AppShell
        screenLabel="Screen 14"
        searchPlaceholder="Search organizations, users, sessions, or anything..."
        navVariant="platform"
        showHeaderTitle={false}
        sidebarFooter={["Better learning for a brighter tomorrow.", "Proshikhon powers organizations to learn, grow and perform."]}
        user={{ name: "Platform Admin", org: "Super Administrator", avatarUrl: "/images/platform-admin-avatar.png" }}
        notificationCount={8}
      >
        <PlatformDataState status={dataStatus} />
      </AppShell>
    );
  }

  return (
    <AppShell
      screenLabel="Screen 14"
      searchPlaceholder="Search organizations, users, sessions, or anything..."
      navVariant="platform"
      showHeaderTitle={false}
      sidebarFooter={["Better learning for a brighter tomorrow.", "Proshikhon powers organizations to learn, grow and perform."]}
      user={{ name: "Platform Admin", org: "Super Administrator", avatarUrl: "/images/platform-admin-avatar.png" }}
      notificationCount={8}
    >
      {/* HERO */}
      <section className="flex flex-col gap-4 lg:flex-row lg:items-stretch lg:justify-between">
        <div className="pt-1">
          <p className="text-[13px] font-medium text-[#33476b]">Platform Admin — Screen 14</p>
          <h1 className="mt-1.5 text-[30px] font-extrabold leading-tight tracking-[-0.02em] text-[#0a1636]">Notifications &amp; Alerts</h1>
          <p className="mt-1 text-sm text-[#33476b]">Monitor platform-wide notifications, incidents, reminders, approvals, and operational alerts.</p>
        </div>
        <div className="relative min-h-[96px] w-full overflow-hidden rounded-2xl border border-[#dce9fd] bg-[linear-gradient(90deg,#e6f0ff_0%,#eaf3ff_45%,#dbeafe_100%)] px-6 py-4 lg:max-w-[575px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/studio-hero-blank.jpg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 h-full w-[70%] select-none object-cover object-[42%_100%]"
            style={{ filter: "saturate(0.62) brightness(1.08)", WebkitMaskImage: "linear-gradient(to right, transparent 0%, black 45%)", maskImage: "linear-gradient(to right, transparent 0%, black 45%)" }}
          />
          <div className="relative z-10">
            <p className="text-[17px] font-bold leading-snug text-[#1a5cff]">
              Timely alerts.
              <br />
              Stronger operations.
            </p>
            <p className="mt-1.5 text-xs text-[#33476b]">People. Platforms. Progress. Together.</p>
          </div>
        </div>
      </section>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard label="Total Notifications" icon={<Bell className="h-5 w-5" />} iconClass="bg-[#eef4ff] text-[#1a5cff]" value={stats.total[0]} prev={stats.total[1]} helper={helper}
          onClick={() => { resetFilters(); notify("Showing all notifications for the last 7 days."); scrollToTable(); }} />
        <KpiCard label="Unread Alerts" icon={<Mail className="h-5 w-5" />} iconClass="bg-[#eef4ff] text-[#1a5cff]" value={stats.unread[0]} prev={stats.unread[1]} helper={helper} lowerIsBetter active={status === "Unread"}
          onClick={() => { setStatus((s) => (s === "Unread" ? ALL_STATUSES : "Unread")); scrollToTable(); }} />
        <KpiCard label="Critical Incidents" icon={<AlertTriangle className="h-5 w-5" />} iconClass="bg-[#fff1f2] text-[#e11d48]" value={stats.critical[0]} prev={stats.critical[1]} helper={helper} lowerIsBetter active={priority === "Critical"}
          onClick={() => { setPriority((p) => (p === "Critical" ? ALL_PRIORITIES : "Critical")); scrollToTable(); }} />
        <KpiCard label="Approval Requests" icon={<FileText className="h-5 w-5" />} iconClass="bg-[#eef4ff] text-[#1a5cff]" value={stats.approvals[0]} prev={-1}
          helper={`pending of ${fmtN(stats.approvals[1])} requests`} active={quick === "pending-approvals"}
          onClick={() => { setQuick((q) => (q === "pending-approvals" ? null : "pending-approvals")); scrollToTable(); }} />
        <KpiCard label={range.to === LAST_DAY ? "Resolved Today" : `Resolved ${fmtShort(range.to)}`} icon={<CheckCircle2 className="h-5 w-5" />} iconClass="bg-[#dcfce7] text-[#16a34a]" value={stats.resolved[0]} prev={stats.resolved[1]} helper="vs. yesterday" active={status === "Resolved"}
          onClick={() => { setStatus((s) => (s === "Resolved" ? ALL_STATUSES : "Resolved")); scrollToTable(); }} />
      </div>

      {/* MAIN GRID */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-4">
          {/* TABLE CARD */}
          <section ref={tableRef} className="scroll-mt-5 rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="flex flex-col gap-3 p-4 pb-3">
              <h2 className="text-[16px] font-bold text-[#0f1b3d]">Notifications &amp; Alerts</h2>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-[180px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search notifications, keywords, or organization..."
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-[12.5px] text-slate-700 placeholder:text-slate-400 focus:border-[#1a5cff] focus:outline-none" />
                </div>
                <DateRangePicker range={range} label={rangeLabel} open={openMenu === "date"} onToggle={() => setOpenMenu((m) => (m === "date" ? null : "date"))}
                  onApply={(r) => { setRange(r); setOpenMenu(null); }} />
                <button type="button" onClick={exportCsv} className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-[12.5px] font-medium text-[#0f1b3d] hover:bg-slate-50">
                  <Download className="h-4 w-4" /> Export
                </button>
                <button type="button" onClick={markAllRead} className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#1a5cff] px-3.5 text-[12.5px] font-semibold text-white hover:bg-[#1450e6]">
                  <CheckCheck className="h-4 w-4" /> Mark All Read
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 md:grid-cols-[repeat(4,minmax(0,1fr))_auto]">
                <FilterSelect value={type} onChange={setType} options={[ALL_TYPES, ...NOTIFICATION_CATEGORIES]} ariaLabel="Filter by type" />
                <FilterSelect value={priority} onChange={setPriority} options={[ALL_PRIORITIES, ...NOTIFICATION_PRIORITIES]} ariaLabel="Filter by severity" />
                <FilterSelect value={org} onChange={setOrg} options={[ALL_ORGS, ...NOTIFICATION_ORGS]} ariaLabel="Filter by organization" />
                <FilterSelect value={status} onChange={setStatus} options={STATUS_OPTIONS} ariaLabel="Filter by status" />
                <button type="button" disabled={!hasFilters} onClick={() => { resetFilters(); notify("Filters reset."); }}
                  className="h-9 rounded-lg bg-[#eef4ff] px-5 text-[12.5px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff] disabled:opacity-60">
                  Reset
                </button>
              </div>
              {quick && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 text-slate-500"><Filter className="h-3.5 w-3.5" /> Quick filter:</span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef4ff] py-1 pl-2.5 pr-1.5 font-semibold text-[#1a5cff]">
                    {QUICK_LABEL[quick]}
                    <button type="button" onClick={() => setQuick(null)} aria-label="Remove quick filter" className="rounded-full p-0.5 hover:bg-[#dbe7ff]"><X className="h-3 w-3" /></button>
                  </span>
                </div>
              )}
              {selected.size > 0 && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg bg-[#f5f8ff] px-3 py-2 text-[12px]">
                  <span className="font-semibold text-[#0f1b3d]">{selected.size} selected</span>
                  <BulkButton onClick={() => markRead(selectedIds, true)} icon={<CheckCheck className="h-3.5 w-3.5" />}>Mark read</BulkButton>
                  <BulkButton onClick={() => markRead(selectedIds, false)} icon={<EyeOff className="h-3.5 w-3.5" />}>Mark unread</BulkButton>
                  <BulkButton onClick={() => resolve(selectedIds)} icon={<CheckCircle2 className="h-3.5 w-3.5" />}>Resolve</BulkButton>
                  <BulkButton onClick={() => dismiss(selectedIds)} icon={<Trash2 className="h-3.5 w-3.5" />} danger>Dismiss</BulkButton>
                  <button type="button" onClick={() => setSelected(new Set())} className="ml-auto text-slate-500 hover:text-slate-700">Clear</button>
                </div>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-[11.5px]">
                <thead>
                  <tr className="border-y border-slate-100 bg-[#f8fafc] text-left font-semibold text-[#334155]">
                    <th className="w-9 py-2.5 pl-4">
                      <input type="checkbox" aria-label="Select page" checked={pageRows.length > 0 && pageRows.every((n) => selected.has(n.id))} onChange={toggleSelectPage} className="h-3.5 w-3.5 accent-[#1a5cff]" />
                    </th>
                    <th className="px-1.5 py-2.5">Title</th>
                    <th className="px-1.5 py-2.5">Category</th>
                    <th className="px-1.5 py-2.5">Organization</th>
                    <th className="px-1.5 py-2.5">
                      <SortHeader label="Priority" active={sortKey === "priority"} dir={sortDir} onClick={() => { if (sortKey === "priority") setSortDir((d) => (d === "asc" ? "desc" : "asc")); else { setSortKey("priority"); setSortDir("desc"); } }} />
                    </th>
                    <th className="px-1.5 py-2.5">
                      <SortHeader label="Time" active={sortKey === "time"} dir={sortDir} onClick={() => { if (sortKey === "time") setSortDir((d) => (d === "asc" ? "desc" : "asc")); else { setSortKey("time"); setSortDir("desc"); } }} />
                    </th>
                    <th className="px-1.5 py-2.5">Status</th>
                    <th className="py-2.5 pl-1 pr-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[#334155]">
                  {pageRows.length === 0 && (
                    <tr><td colSpan={8} className="px-4 py-12 text-center text-sm text-slate-500">
                      No notifications match the current filters.
                      <button type="button" onClick={resetFilters} className="ml-1.5 font-semibold text-[#1a5cff] hover:underline">Reset filters</button>
                    </td></tr>
                  )}
                  {pageRows.map((n) => (
                    <tr key={n.id} className={cn("transition-colors hover:bg-slate-50/70", selected.has(n.id) && "bg-[#f5f8ff]")}>
                      <td className="py-[7px] pl-4">
                        <input type="checkbox" aria-label={`Select ${n.title}`} checked={selected.has(n.id)}
                          onChange={() => setSelected((prev) => { const next = new Set(prev); if (next.has(n.id)) next.delete(n.id); else next.add(n.id); return next; })}
                          className="h-3.5 w-3.5 accent-[#1a5cff]" />
                      </td>
                      <td className="px-1.5 py-[7px]">
                        <button type="button" onClick={() => { setDetail(n); if (n.status === "Unread") patchItems([n.id], (x) => ({ ...x, status: "Read" })); }}
                          className={cn("flex items-center gap-2 text-left hover:text-[#1a5cff]", n.status === "Unread" ? "font-semibold text-[#0f1b3d]" : "text-[#334155]")}>
                          <span className={cn("flex h-6 w-6 flex-none items-center justify-center rounded-full", CATEGORY_ICON[n.category].cls)}>{CATEGORY_ICON[n.category].icon}</span>
                          <span className="leading-tight">{n.title}</span>
                        </button>
                      </td>
                      <td className="whitespace-nowrap px-1.5 py-[7px]">{n.category}</td>
                      <td className="px-1.5 py-[7px] leading-tight">{n.organization}</td>
                      <td className="px-1.5 py-[7px]"><PriorityPill p={n.priority} /></td>
                      <td className="whitespace-nowrap px-1.5 py-[7px]" title={fmtDateTime(n.time)}>{relativeTime(n.time)}</td>
                      <td className="px-1.5 py-[7px]"><StatusPill n={n} /></td>
                      <td className="py-[7px] pl-1 pr-4 text-center">
                        <RowMenu id={`row-${n.id}`} open={openMenu === `row-${n.id}`} onToggle={() => setOpenMenu((m) => (m === `row-${n.id}` ? null : `row-${n.id}`))} onSelect={() => setOpenMenu(null)}
                          items={[
                            { icon: <Eye className="h-4 w-4" />, label: "View details", onClick: () => setDetail(n) },
                            n.status === "Unread"
                              ? { icon: <CheckCheck className="h-4 w-4" />, label: "Mark as read", onClick: () => markRead([n.id], true) }
                              : { icon: <EyeOff className="h-4 w-4" />, label: "Mark as unread", onClick: () => markRead([n.id], false) },
                            ...(n.resolvable && !n.resolvedAt ? [{ icon: <CheckCircle2 className="h-4 w-4" />, label: "Resolve alert", onClick: () => resolve([n.id]) }] : []),
                            ...(n.approval === "Pending"
                              ? [
                                  { icon: <ShieldCheck className="h-4 w-4" />, label: "Approve request", onClick: () => decideApproval(n, true) },
                                  { icon: <XCircle className="h-4 w-4" />, label: "Reject request", onClick: () => decideApproval(n, false) },
                                ]
                              : []),
                            { icon: <Building2 className="h-4 w-4" />, label: "Filter by organization", onClick: () => setOrg(n.organization) },
                            { icon: <Trash2 className="h-4 w-4" />, label: "Dismiss", onClick: () => dismiss([n.id]) },
                          ]} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <PageButtons page={safePage} totalPages={totalPages} onChange={setPage} />
              <div className="flex items-center gap-3 text-[12px] text-slate-500">
                <span>Showing {sorted.length ? fmtN((safePage - 1) * perPage + 1) : 0}–{fmtN(Math.min(safePage * perPage, sorted.length))} of {fmtN(sorted.length)} entries</span>
                <FilterSelect value={`${perPage} per page`} onChange={(v) => setPerPage(parseInt(v, 10))} options={["10 per page", "25 per page", "50 per page"]} ariaLabel="Rows per page" className="w-[116px]" />
              </div>
            </div>
          </section>

          {/* TREND + CHANNELS */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Panel title="Notification Activity Trend"
              action={<FilterSelect value={`Last ${trendDays} days`} onChange={(v) => setTrendDays(parseInt(v.replace(/\D/g, ""), 10))} options={["Last 7 days", "Last 14 days", "Last 30 days"]} ariaLabel="Trend period" className="w-[118px]" />}>
              <TrendChart data={trend} onPick={(day) => { setRange({ preset: "custom", from: day, to: day }); notify(`Showing notifications for ${fmtDate(day)}.`); scrollToTable(); }} />
            </Panel>

            <Panel title="Delivery Channels Performance"
              action={<FilterSelect value={`Last ${channelDays} days`} onChange={(v) => setChannelDays(parseInt(v.replace(/\D/g, ""), 10))} options={["Last 7 days", "Last 14 days", "Last 30 days"]} ariaLabel="Channel period" className="w-[118px]" />}>
              <table className="w-full text-[11.5px]">
                <thead>
                  <tr className="bg-[#f8fafc] text-left font-semibold text-[#334155]">
                    <th className="rounded-l-lg px-2 py-2">Channel</th>
                    <th className="px-2 py-2 text-right">Sent</th>
                    <th className="px-2 py-2 text-right">Delivered</th>
                    <th className="rounded-r-lg px-2 py-2">Success Rate</th>
                  </tr>
                </thead>
                <tbody className="text-[#334155]">
                  {channelStats.map((c) => (
                    <tr key={c.channel}>
                      <td className="px-2 py-2">
                        <span className="flex items-center gap-2 whitespace-nowrap">
                          <span className="text-[#1a5cff]">{CHANNEL_ICON[c.channel]}</span>
                          {c.channel}
                          {!channelsOn[c.channel] && <span className="rounded bg-slate-100 px-1.5 text-[10px] font-semibold text-slate-500">Paused</span>}
                        </span>
                      </td>
                      <td className="px-2 py-2 text-right">{fmtN(c.sent)}</td>
                      <td className="px-2 py-2 text-right">{fmtN(c.delivered)}</td>
                      <td className="px-2 py-2">
                        <span className="flex items-center gap-2">
                          <span className={cn("w-11 text-right font-semibold", c.rate >= 95 ? "text-emerald-600" : c.rate >= 90 ? "text-amber-600" : "text-rose-600")}>{c.sent ? `${c.rate.toFixed(1)}%` : "—"}</span>
                          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                            <span className={cn("block h-full rounded-full", c.rate >= 95 ? "bg-emerald-500" : c.rate >= 90 ? "bg-amber-500" : "bg-rose-500")} style={{ width: `${c.rate}%` }} />
                          </span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Panel>
          </div>

          {/* RESOLVED + QUICK ACTIONS */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <Panel title="Recently Resolved Alerts" actionLabel="View All" onAction={() => { setStatus("Resolved"); setSortKey("time"); scrollToTable(); }}>
              <div className="overflow-x-auto">
                <table className="w-full text-[11.5px]">
                  <thead>
                    <tr className="bg-[#f8fafc] text-left font-semibold text-[#334155]">
                      <th className="rounded-l-lg px-2 py-2">Time</th>
                      <th className="px-2 py-2">Title</th>
                      <th className="px-2 py-2">Organization</th>
                      <th className="px-2 py-2">Severity</th>
                      <th className="rounded-r-lg px-2 py-2">Resolution</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-[#334155]">
                    {recentlyResolved.map((n) => (
                      <tr key={n.id} onClick={() => setDetail(n)} className="cursor-pointer hover:bg-slate-50/70">
                        <td className="whitespace-nowrap px-2 py-2">{relativeTime(n.resolvedAt ?? n.time)}</td>
                        <td className="px-2 py-2 leading-tight">{n.title}</td>
                        <td className="px-2 py-2 leading-tight">{n.organization}</td>
                        <td className="px-2 py-2"><PriorityPill p={n.priority} plain /></td>
                        <td className="px-2 py-2 leading-tight">{n.resolution}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {recentlyResolved.length === 0 && <EmptyNote>No resolved alerts in this view.</EmptyNote>}
              </div>
            </Panel>

            <Panel title="Quick Actions">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                <QuickAction primary icon={<Plus className="h-5 w-5" />} title="Create Alert Rule" subtitle="Set up custom alerts" onClick={() => setModal("rule")} />
                <QuickAction icon={<Settings className="h-5 w-5" />} title="Configure Preferences" subtitle="Manage notification settings" onClick={() => setModal("prefs")} />
                <QuickAction icon={<ShieldAlert className="h-5 w-5" />} title="View Incident Center" subtitle="Browse active incidents"
                  onClick={() => { setPriority("Critical"); setStatus("Unresolved"); notify("Showing open critical incidents."); scrollToTable(); }} />
                <QuickAction icon={<Send className="h-5 w-5" />} title="Send Announcement" subtitle="Notify all organizations" onClick={() => setModal("announce")} />
              </div>
            </Panel>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="flex min-w-0 flex-col gap-4">
          <Panel title="Notification Category Distribution"
            action={
              <FilterSelect value={PRESET_LABEL[range.preset]}
                onChange={(v) => { const p = (Object.keys(PRESET_LABEL) as RangePreset[]).find((k) => PRESET_LABEL[k] === v); if (p && p !== "custom") setRange(presetRange(p)); }}
                options={range.preset === "custom" ? ["Custom range", "Today", "Last 7 days", "Last 14 days", "Last 30 days"] : ["Today", "Last 7 days", "Last 14 days", "Last 30 days"]}
                ariaLabel="Distribution period" className="w-[120px] flex-none" />
            }>
            <Donut data={distribution} total={filtered.length}
              active={type === ALL_TYPES ? null : groupOfNotification(type as NotificationCategory)}
              onSelect={(g) => {
                const cat: Record<NotificationGroup, string | null> = { Security: "Security", Subscription: "Subscription", Approvals: "Approval", Support: "Support", Infrastructure: "Infrastructure", Reports: "Reports", Transcoding: "Transcoding", Others: null };
                const c = cat[g];
                if (!c) { notify("“Others” groups Organization, Data Export and Announcement — pick one from the type filter."); return; }
                setType((t) => (t === c ? ALL_TYPES : c));
              }} />
          </Panel>

          <Panel title="Recent Critical Alerts" actionLabel="View All" onAction={() => { setPriority("Critical"); scrollToTable(); }}>
            <ul className="flex flex-col">
              {criticalAlerts.map((n) => (
                <li key={n.id}>
                  <button type="button" onClick={() => setDetail(n)} className="flex w-full items-center gap-3 rounded-lg px-1 py-1.5 text-left hover:bg-slate-50">
                    <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-[#fff1f2]"><AlertTriangle className="h-4 w-4 text-[#e11d48]" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] font-semibold text-[#0f1b3d]">{n.title}</span>
                      <span className="block truncate text-[11.5px] text-slate-500">{n.organization}{n.resolvedAt ? " · resolved" : ""}</span>
                    </span>
                    <span className="flex-none whitespace-nowrap text-[11px] text-slate-500">{relativeTime(n.time)}</span>
                  </button>
                </li>
              ))}
            </ul>
            {criticalAlerts.length === 0 && <EmptyNote>No critical alerts in this view.</EmptyNote>}
          </Panel>

          <Panel title="Pending Approvals" actionLabel="View All" onAction={() => { setQuick("pending-approvals"); scrollToTable(); }}>
            <ul className="flex flex-col">
              {pendingApprovals.map((n) => (
                <li key={n.id}>
                  <button type="button" onClick={() => setDetail(n)} className="flex w-full items-center gap-3 rounded-lg px-1 py-1.5 text-left hover:bg-slate-50">
                    <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-[#eef4ff] text-[#1a5cff]"><FileText className="h-4 w-4" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] font-semibold text-[#0f1b3d]">{n.title}</span>
                      <span className="block truncate text-[11.5px] text-slate-500">{n.organization}</span>
                    </span>
                    <span className="flex-none whitespace-nowrap text-[11px] text-slate-500">{relativeTime(n.time)}</span>
                  </button>
                </li>
              ))}
            </ul>
            {pendingApprovals.length === 0 && <EmptyNote>No pending approvals in this view.</EmptyNote>}
          </Panel>

          <Panel title="Alert Preferences Snapshot" actionLabel="Manage" onAction={() => setModal("prefs")}>
            <ul className="flex flex-col gap-1.5">
              {NOTIFICATION_CHANNELS.map((c) => (
                <li key={c} className="flex items-center gap-3">
                  <span className="text-[#1a5cff]">{CHANNEL_ICON[c]}</span>
                  <span className="flex-1 text-[12.5px] text-[#334155]">{c === "SMS" ? "SMS Alerts" : `${c} Notifications`}</span>
                  <button type="button" onClick={() => { setChannelsOn((p) => ({ ...p, [c]: !p[c] })); notify(`${c} notifications ${channelsOn[c] ? "disabled" : "enabled"}.`); }}
                    title="Click to toggle"
                    className={cn("w-[84px] rounded-md py-1 text-[11.5px] font-semibold transition-colors", channelsOn[c] ? "bg-[#dcfce7] text-[#15803d] hover:bg-[#c9f5d8]" : "bg-slate-100 text-slate-500 hover:bg-slate-200")}>
                    {channelsOn[c] ? "Enabled" : "Disabled"}
                  </button>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>

      {/* DETAIL */}
      {detail && (
        <Modal title={detail.title} subtitle={`${fmtDateTime(detail.time)} · ${relativeTime(detail.time)}`} onClose={() => setDetail(null)}>
          <p className="mb-3 rounded-xl bg-slate-50 p-3 text-[12.5px] text-slate-600">{detail.message}</p>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
            <Detail label="Category" value={detail.category} />
            <Detail label="Organization" value={detail.organization} />
            <div><dt className="text-slate-400">Priority</dt><dd className="mt-1"><PriorityPill p={detail.priority} /></dd></div>
            <div><dt className="text-slate-400">Status</dt><dd className="mt-1"><StatusPill n={detail} /></dd></div>
            <Detail label="Channel" value={`${detail.channel} · ${detail.delivered ? "Delivered" : "Delivery failed"}`} />
            <Detail label="Resolution" value={detail.resolvedAt ? `${detail.resolution} (${relativeTime(detail.resolvedAt)})` : detail.resolvable ? "Open" : "Not applicable"} />
            {detail.approval && <Detail label="Approval" value={detail.approval} />}
          </dl>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => { setOrg(detail.organization); setDetail(null); scrollToTable(); }} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              View {detail.organization}
            </button>
            <button type="button" onClick={() => markRead([detail.id], detail.status === "Unread")} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              Mark as {detail.status === "Unread" ? "read" : "unread"}
            </button>
            {detail.approval === "Pending" && (
              <>
                <button type="button" onClick={() => decideApproval(detail, false)} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50">Reject</button>
                <PrimaryButton onClick={() => decideApproval(detail, true)}><ShieldCheck className="h-3.5 w-3.5" /> Approve</PrimaryButton>
              </>
            )}
            {detail.resolvable && !detail.resolvedAt && <PrimaryButton onClick={() => resolve([detail.id])}><CheckCircle2 className="h-3.5 w-3.5" /> Resolve</PrimaryButton>}
          </div>
        </Modal>
      )}

      {modal === "rule" && (
        <RuleModal channelsOn={channelsOn} onClose={() => setModal(null)}
          onSave={(rule) => { setRules((r) => [...r, rule]); setModal(null); notify(`Alert rule “${rule.name}” created.`); }} />
      )}

      {modal === "prefs" && (
        <Modal title="Notification Preferences" subtitle="Delivery channels and alert rules for the platform" onClose={() => setModal(null)}>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Channels</p>
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {NOTIFICATION_CHANNELS.map((c) => (
              <li key={c} className="flex items-center justify-between px-3 py-2.5">
                <span className="flex items-center gap-2 text-[12.5px] font-medium text-[#0f1b3d]"><span className="text-[#1a5cff]">{CHANNEL_ICON[c]}</span>{c}</span>
                <Toggle checked={channelsOn[c]} onChange={(v) => setChannelsOn((p) => ({ ...p, [c]: v }))} />
              </li>
            ))}
          </ul>
          <div className="mb-2 mt-4 flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Alert rules ({rules.length})</p>
            <button type="button" onClick={() => setModal("rule")} className="text-xs font-semibold text-[#1a5cff] hover:underline">+ New rule</button>
          </div>
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {rules.map((r) => (
              <li key={r.id} className="flex items-center gap-3 px-3 py-2.5">
                <BellRing className="h-4 w-4 flex-none text-[#1a5cff]" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[12.5px] font-semibold text-[#0f1b3d]">{r.name}</span>
                  <span className="block text-[11px] text-slate-500">{r.category} · {r.minPriority}+ · {r.channels.join(", ")}</span>
                </span>
                <button type="button" aria-label="Delete rule" onClick={() => { setRules((x) => x.filter((y) => y.id !== r.id)); notify(`Rule “${r.name}” deleted.`); }} className="rounded-md p-1 text-rose-600 hover:bg-rose-50">
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
            {rules.length === 0 && <li className="px-3 py-4 text-center text-xs text-slate-500">No alert rules yet.</li>}
          </ul>
          <div className="mt-5 flex justify-end"><PrimaryButton onClick={() => { setModal(null); notify("Preferences updated."); }}>Done</PrimaryButton></div>
        </Modal>
      )}

      {modal === "announce" && (
        <AnnouncementModal channelsOn={channelsOn} onClose={() => setModal(null)}
          onSend={({ title, message, target, priority: p, channel }) => {
            const orgs = target === ALL_ORGS ? [...NOTIFICATION_ORGS] : [target];
            const created: PlatformNotification[] = orgs.map((o) => ({
              id: uid("nt"), time: NOTIF_NOW + ++clockRef.current, title, message, category: "Announcement", organization: o, priority: p,
              status: "Unread", channel, delivered: true, resolvable: false, resolvedAt: null, resolution: null, approval: null,
            }));
            setItems((prev) => [...created.reverse(), ...prev]);
            setModal(null);
            notify(`Announcement sent to ${orgs.length === 1 ? orgs[0] : `${orgs.length} organizations`} via ${channel}.`);
            fetch("/api/notifications", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                kind: "announcement",
                category: "announcements",
                title,
                body: message,
                targetTenant: target === ALL_ORGS ? "all" : target,
                targetRole: "all",
                actionUrl: "/notifications",
                actionLabel: "View Details",
                meta: { Priority: p, Channel: channel, Organization: target },
              }),
            }).catch(() => {});
          }} />
      )}

      {toast && (
        <div role="status" className="fixed bottom-5 right-5 z-[60] flex max-w-sm items-center gap-3 rounded-xl bg-[#0f1b3d] px-4 py-3 text-xs font-semibold text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 flex-none text-emerald-400" />
          <span>{toast.text}</span>
          {toast.undo && <button type="button" onClick={toast.undo} className="ml-1 rounded-md bg-white/10 px-2 py-1 text-[11px] font-bold text-white hover:bg-white/20">Undo</button>}
        </div>
      )}
    </AppShell>
  );
}

/* ------------------------------------------------------------------ */
/* Sub-components                                                      */
/* ------------------------------------------------------------------ */

function KpiCard({ label, icon, iconClass, value, prev, helper, lowerIsBetter, active, onClick }: {
  label: string; icon: ReactNode; iconClass: string; value: number; prev: number; helper: string; lowerIsBetter?: boolean; active?: boolean; onClick: () => void;
}) {
  const pct = prev > 0 ? Math.round(((value - prev) / prev) * 100) : null;
  const up = pct !== null && pct >= 0;
  const good = pct === null || pct === 0 ? true : lowerIsBetter ? !up : up;
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={cn("flex items-start gap-3 rounded-2xl border bg-white px-3.5 py-4 text-left shadow-[0_1px_3px_rgba(15,27,61,0.04)] transition-all hover:border-[#bfd6fd] hover:shadow-md",
        active ? "border-[#1a5cff] ring-1 ring-[#1a5cff]/20" : "border-slate-200/80")}>
      <span className={cn("flex h-10 w-10 flex-none items-center justify-center rounded-full", iconClass)}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-medium leading-tight text-[#334155]">{label}</span>
        <span className="mt-1 flex flex-wrap items-baseline gap-x-3">
          <span className="text-[24px] font-extrabold leading-none text-[#0f1b3d]">{fmtN(value)}</span>
          {pct !== null ? (
            <span className={cn("inline-flex items-center gap-0.5 text-[12px] font-semibold", good ? "text-emerald-600" : "text-rose-600")}>
              {up ? <ArrowUp className="h-3.5 w-3.5 stroke-[2.5]" /> : <ArrowDown className="h-3.5 w-3.5 stroke-[2.5]" />}{pct > 0 ? `+${pct}` : pct}%
            </span>
          ) : prev < 0 ? null : <span className="text-[12px] text-slate-400">—</span>}
        </span>
        <span className="mt-1.5 block text-[11.5px] text-slate-500">{helper}</span>
      </span>
    </button>
  );
}

function Panel({ title, action, actionLabel, onAction, children }: { title: string; action?: ReactNode; actionLabel?: string; onAction?: () => void; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-[15.5px] font-bold leading-tight text-[#0f1b3d]">{title}</h2>
        {action}
        {actionLabel && <button type="button" onClick={onAction} className="flex-none text-[12.5px] font-semibold text-[#1a5cff] hover:underline">{actionLabel}</button>}
      </div>
      {children}
    </section>
  );
}

function FilterSelect({ value, onChange, options, ariaLabel, className }: { value: string; onChange: (v: string) => void; options: readonly string[]; ariaLabel: string; className?: string }) {
  return (
    <div className={cn("relative", className)}>
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={ariaLabel}
        className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-3 pr-8 text-[12.5px] font-medium text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none">
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
    </div>
  );
}

function PriorityPill({ p, plain }: { p: NotificationPriority; plain?: boolean }) {
  return (
    <span className={cn("inline-flex min-w-[64px] items-center justify-center gap-1 rounded-md px-1.5 py-[3px] text-[11px] font-semibold", PRIORITY_STYLE[p].pill)}>
      {!plain && (PRIORITY_STYLE[p].icon ?? <span className="h-1.5 w-1.5 rounded-full bg-current" />)}
      {p}
    </span>
  );
}

function StatusPill({ n }: { n: PlatformNotification }) {
  if (n.resolvedAt) return <span className="inline-flex min-w-[64px] items-center justify-center gap-1 rounded-md bg-[#dcfce7] px-1.5 py-[3px] text-[11px] font-semibold text-[#15803d]"><CheckCircle2 className="h-3 w-3" />Resolved</span>;
  return n.status === "Unread" ? (
    <span className="inline-flex min-w-[64px] items-center justify-center gap-1 rounded-md bg-[#e8f0ff] px-1.5 py-[3px] text-[11px] font-semibold text-[#2563eb]"><span className="h-1.5 w-1.5 rounded-full bg-current" />Unread</span>
  ) : (
    <span className="inline-flex min-w-[64px] items-center justify-center gap-1 rounded-md bg-slate-100 px-1.5 py-[3px] text-[11px] font-semibold text-slate-500"><span className="h-1.5 w-1.5 rounded-full bg-current" />Read</span>
  );
}

function BulkButton({ children, onClick, icon, danger }: { children: ReactNode; onClick: () => void; icon: ReactNode; danger?: boolean }) {
  return (
    <button type="button" onClick={onClick} className={cn("inline-flex items-center gap-1 rounded-md border bg-white px-2 py-1 font-semibold", danger ? "border-rose-200 text-rose-600 hover:bg-rose-50" : "border-slate-200 text-slate-700 hover:bg-slate-50")}>
      {icon}{children}
    </button>
  );
}

function SortHeader({ label, active, dir, onClick }: { label: string; active: boolean; dir: "asc" | "desc"; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={cn("inline-flex items-center gap-1 font-semibold", active ? "text-[#1a5cff]" : "text-[#334155] hover:text-[#1a5cff]")}>
      {label}
      {active ? (dir === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />) : <ArrowUpDown className="h-3 w-3 text-slate-400" />}
    </button>
  );
}

function RowMenu({ id, open, onToggle, items, onSelect }: { id: string; open: boolean; onToggle: () => void; items: { icon: ReactNode; label: string; onClick: () => void }[]; onSelect: () => void }) {
  return (
    <div className="relative inline-block" data-menu={id}>
      <button type="button" onClick={onToggle} aria-label="Row actions" aria-expanded={open} className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-[#0f1b3d]">
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open && (
        <div className="absolute right-0 top-7 z-30 w-48 rounded-xl border border-slate-200 bg-white py-1.5 text-left shadow-xl">
          {items.map((it) => (
            <button key={it.label} type="button" onClick={() => { it.onClick(); onSelect(); }}
              className={cn("flex w-full items-center gap-2.5 px-3 py-2 text-[12.5px] font-medium hover:bg-slate-50", it.label === "Dismiss" ? "text-rose-600" : "text-slate-700 hover:text-[#1a5cff]")}>
              <span className={it.label === "Dismiss" ? "text-rose-400" : "text-slate-400"}>{it.icon}</span>{it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function PageButtons({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (p: number) => void }) {
  const items: (number | "gap")[] = [];
  if (totalPages <= 7) for (let i = 1; i <= totalPages; i++) items.push(i);
  else {
    const start = page <= 4 ? 1 : Math.min(page - 2, totalPages - 5);
    const end = Math.min(start + 4, totalPages - 1);
    if (start > 1) items.push(1, "gap");
    for (let i = start; i <= end; i++) items.push(i);
    if (end < totalPages - 1) items.push("gap");
    items.push(totalPages);
  }
  const base = "flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-[12px] font-semibold transition-colors";
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => onChange(page - 1)} className={cn(base, "border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40")}><ChevronLeft className="h-4 w-4" /></button>
      {items.map((it, i) => it === "gap" ? <span key={`g${i}`} className="px-1 text-slate-400">…</span> : (
        <button key={it} type="button" onClick={() => onChange(it)} aria-current={it === page ? "page" : undefined} className={cn(base, it === page ? "bg-[#1a5cff] text-white" : "text-slate-700 hover:bg-slate-100")}>{it}</button>
      ))}
      <button type="button" aria-label="Next page" disabled={page >= totalPages} onClick={() => onChange(page + 1)} className={cn(base, "border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40")}><ChevronRight className="h-4 w-4" /></button>
    </div>
  );
}

function DateRangePicker({ range, label, open, onToggle, onApply }: { range: DateRange; label: string; open: boolean; onToggle: () => void; onApply: (r: DateRange) => void }) {
  const [from, setFrom] = useState(toInputValue(range.from));
  const [to, setTo] = useState(toInputValue(range.to));
  useEffect(() => { if (open) { setFrom(toInputValue(range.from)); setTo(toInputValue(range.to)); } }, [open, range.from, range.to]);
  const min = toInputValue(NOTIF_DATA_START);
  const max = toInputValue(LAST_DAY);
  const invalid = !from || !to || from > to;
  return (
    <div className="relative" data-menu="date">
      <button type="button" onClick={onToggle} aria-expanded={open} className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-[12.5px] font-medium text-[#0f1b3d] hover:bg-slate-50">
        <Calendar className="h-4 w-4 text-slate-600" />{label}<ChevronDown className={cn("h-4 w-4 text-slate-500 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="absolute right-0 top-11 z-30 w-[300px] rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
          <div className="grid grid-cols-2 gap-1.5">
            {(["today", "7d", "14d", "30d"] as const).map((p) => (
              <button key={p} type="button" onClick={() => onApply(presetRange(p))}
                className={cn("rounded-lg border px-2.5 py-1.5 text-xs font-semibold", range.preset === p ? "border-[#1a5cff] bg-[#eef4ff] text-[#1a5cff]" : "border-slate-200 text-slate-700 hover:bg-slate-50")}>
                {PRESET_LABEL[p]}
              </button>
            ))}
          </div>
          <p className="mb-1.5 mt-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Custom range</p>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 text-[11px] font-medium text-slate-500">From
              <input type="date" value={from} min={min} max={max} onChange={(e) => setFrom(e.target.value)} className="h-8 rounded-md border border-slate-200 px-2 text-xs text-slate-700 focus:border-[#1a5cff] focus:outline-none" />
            </label>
            <label className="flex flex-col gap-1 text-[11px] font-medium text-slate-500">To
              <input type="date" value={to} min={min} max={max} onChange={(e) => setTo(e.target.value)} className="h-8 rounded-md border border-slate-200 px-2 text-xs text-slate-700 focus:border-[#1a5cff] focus:outline-none" />
            </label>
          </div>
          {invalid && from && to && <p className="mt-1.5 text-[11px] text-rose-600">Start date must be before end date.</p>}
          <div className="mt-3 flex justify-end gap-2">
            <button type="button" onClick={onToggle} className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
            <button type="button" disabled={invalid} onClick={() => onApply({ preset: "custom", from: fromInputValue(from), to: fromInputValue(to) })} className="rounded-lg bg-[#1a5cff] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1450e6] disabled:opacity-50">Apply</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Donut({ data, total, active, onSelect }: { data: { id: NotificationGroup; color: string; value: number; percent: number }[]; total: number; active: NotificationGroup | null; onSelect: (g: NotificationGroup) => void }) {
  const r = 56;
  const c = 2 * Math.PI * r;
  const gap = data.filter((d) => d.value > 0).length > 1 ? 2 : 0;
  let offset = 0;
  return (
    <div className="flex items-center gap-4">
      <div className="relative h-[140px] w-[140px] flex-none">
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
          <circle cx="70" cy="70" r={r} fill="none" stroke="#f1f5f9" strokeWidth="20" />
          {total > 0 && data.map((d) => {
            if (!d.value) return null;
            const len = (d.value / total) * c;
            const el = (
              <circle key={d.id} cx="70" cy="70" r={r} fill="none" stroke={d.color} strokeWidth="20" strokeDasharray={`${Math.max(len - gap, 0.5)} ${c}`} strokeDashoffset={-offset}
                opacity={active && active !== d.id ? 0.3 : 1} className="cursor-pointer" onClick={() => onSelect(d.id)}>
                <title>{`${d.id}: ${fmtN(d.value)} (${d.percent.toFixed(1)}%)`}</title>
              </circle>
            );
            offset += len;
            return el;
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[20px] font-extrabold leading-none text-[#0f1b3d]">{fmtN(total)}</span>
          <span className="mt-1 text-[11px] text-slate-500">Total</span>
        </div>
      </div>
      <ul className="flex min-w-0 flex-1 flex-col gap-0.5">
        {data.map((d) => (
          <li key={d.id}>
            <button type="button" onClick={() => onSelect(d.id)} className={cn("flex w-full items-center gap-2 rounded-md px-1.5 py-[2px] text-[12px] hover:bg-slate-50", active && active !== d.id && "opacity-50", active === d.id && "bg-[#eef4ff]")}>
              <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ backgroundColor: d.color }} />
              <span className="flex-1 truncate text-left text-[#334155]">{d.id}</span>
              <span className="font-semibold text-[#0f1b3d]">{Math.round(d.percent)}%</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TrendChart({ data, onPick }: { data: { day: number; total: number; critical: number }[]; onPick: (day: number) => void }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 520, H = 170, L = 34, R = 10, T = 10, B = 24;
  const maxRaw = Math.max(10, ...data.map((d) => d.total));
  const step = maxRaw > 400 ? 200 : maxRaw > 200 ? 100 : maxRaw > 100 ? 50 : maxRaw > 40 ? 20 : 10;
  const max = Math.ceil(maxRaw / step) * step;
  const x = (i: number) => L + (data.length === 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (data.length - 1));
  const y = (v: number) => T + (H - T - B) * (1 - v / max);
  const ticks = Array.from({ length: max / step + 1 }, (_, i) => i * step);
  const labelEvery = Math.ceil(data.length / 7);
  const line = (key: "total" | "critical") => data.map((d, i) => `${i ? "L" : "M"}${x(i)},${y(d[key])}`).join(" ");
  const h = hover !== null ? data[hover] : null;
  return (
    <div>
      <div className="mb-1 flex gap-4 text-[11.5px] text-[#334155]">
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#2563eb]" />Total Notifications</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#e11d48]" />Critical Alerts</span>
      </div>
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" onMouseLeave={() => setHover(null)}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#eef2f7" />
              <text x={L - 6} y={y(t) + 3} textAnchor="end" fontSize="9" fill="#64748b">{t}</text>
            </g>
          ))}
          {data.map((d, i) => (i % labelEvery === 0 || i === data.length - 1) && (
            <text key={d.day} x={x(i)} y={H - 6} textAnchor="middle" fontSize="9" fill="#64748b">{fmtShort(d.day)}</text>
          ))}
          {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} stroke="#cbd5e1" strokeDasharray="3 3" />}
          <path d={line("total")} fill="none" stroke="#2563eb" strokeWidth="2" />
          <path d={line("critical")} fill="none" stroke="#e11d48" strokeWidth="2" />
          {data.map((d, i) => (
            <g key={`p${d.day}`}>
              <circle cx={x(i)} cy={y(d.total)} r={hover === i ? 4 : 2.6} fill="#2563eb" />
              <circle cx={x(i)} cy={y(d.critical)} r={hover === i ? 3.5 : 2.2} fill="#e11d48" />
              <rect x={x(i) - (W - L - R) / data.length / 2} y={T} width={(W - L - R) / data.length} height={H - T - B} fill="transparent" className="cursor-pointer"
                onMouseEnter={() => setHover(i)} onClick={() => onPick(d.day)} />
            </g>
          ))}
        </svg>
        {h && hover !== null && (
          <div className="pointer-events-none absolute top-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] shadow-md"
            style={{ left: `${(x(hover) / W) * 100}%`, transform: `translateX(${hover > data.length / 2 ? "-105%" : "5%"})` }}>
            <p className="font-semibold text-[#0f1b3d]">{fmtDate(h.day)}</p>
            <p className="flex items-center gap-1.5 text-slate-600"><span className="h-1.5 w-1.5 rounded-full bg-[#2563eb]" />Notifications <b className="ml-auto pl-2 text-[#0f1b3d]">{h.total}</b></p>
            <p className="flex items-center gap-1.5 text-slate-600"><span className="h-1.5 w-1.5 rounded-full bg-[#e11d48]" />Critical <b className="ml-auto pl-2 text-[#0f1b3d]">{h.critical}</b></p>
            <p className="mt-0.5 text-[10px] text-slate-400">Click to filter this day</p>
          </div>
        )}
      </div>
    </div>
  );
}

function QuickAction({ icon, title, subtitle, onClick, primary }: { icon: ReactNode; title: string; subtitle: string; onClick: () => void; primary?: boolean }) {
  return (
    <button type="button" onClick={onClick}
      className={cn("flex items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-all", primary ? "border-[#1a5cff] bg-[#1a5cff] hover:bg-[#1450e6]" : "border-slate-200 bg-white hover:border-[#bfd6fd] hover:bg-[#f8fbff]")}>
      <span className={cn("flex-none", primary ? "text-white" : "text-[#1a5cff]")}>{icon}</span>
      <span className="min-w-0">
        <span className={cn("block text-[12.5px] font-semibold", primary ? "text-white" : "text-[#0f1b3d]")}>{title}</span>
        <span className={cn("block truncate text-[11px]", primary ? "text-blue-100" : "text-slate-500")}>{subtitle}</span>
      </span>
    </button>
  );
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className={cn("relative h-[22px] w-10 flex-none rounded-full transition-colors", checked ? "bg-[#1a5cff]" : "bg-slate-300")}>
      <span className={cn("absolute top-[3px] h-4 w-4 rounded-full bg-white shadow transition-all", checked ? "left-[21px]" : "left-[3px]")} />
    </button>
  );
}

function PrimaryButton({ children, onClick, disabled }: { children: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="inline-flex items-center gap-1.5 rounded-lg bg-[#1a5cff] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1450e6] disabled:opacity-50">
      {children}
    </button>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-slate-400">{label}</dt>
      <dd className="mt-0.5 break-words font-semibold text-[#0f1b3d]">{value}</dd>
    </div>
  );
}

function EmptyNote({ children }: { children: ReactNode }) {
  return <p className="py-5 text-center text-xs text-slate-500">{children}</p>;
}

function Modal({ title, subtitle, onClose, children }: { title: string; subtitle?: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-100 bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#0f1b3d]">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

const inputCls = "h-9 w-full rounded-lg border border-slate-200 px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none";

function ChannelPicker({ channelsOn, value, onChange, multi }: { channelsOn: Record<NotificationChannel, boolean>; value: NotificationChannel[]; onChange: (v: NotificationChannel[]) => void; multi?: boolean }) {
  return (
    <div className="flex flex-wrap gap-2">
      {NOTIFICATION_CHANNELS.map((c) => {
        const on = value.includes(c);
        return (
          <button key={c} type="button" disabled={!channelsOn[c]} title={channelsOn[c] ? undefined : "Channel is disabled in preferences"}
            onClick={() => onChange(multi ? (on ? value.filter((x) => x !== c) : [...value, c]) : [c])}
            className={cn("inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40",
              on ? "border-[#1a5cff] bg-[#eef4ff] text-[#1a5cff]" : "border-slate-200 text-slate-600 hover:bg-slate-50")}>
            {CHANNEL_ICON[c]}{c}
          </button>
        );
      })}
    </div>
  );
}

function RuleModal({ channelsOn, onClose, onSave }: { channelsOn: Record<NotificationChannel, boolean>; onClose: () => void; onSave: (r: AlertRule) => void }) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Security");
  const [minPriority, setMinPriority] = useState<NotificationPriority>("High");
  const [channels, setChannels] = useState<NotificationChannel[]>(NOTIFICATION_CHANNELS.filter((c) => channelsOn[c]).slice(0, 1));
  const ok = name.trim() && channels.length;
  return (
    <Modal title="Create Alert Rule" subtitle="Get notified when matching events occur" onClose={onClose}>
      <div className="flex flex-col gap-3 text-xs font-medium text-slate-600">
        <label className="flex flex-col gap-1">Rule name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Payment failures" className={inputCls} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">Category<FilterSelect value={category} onChange={setCategory} options={["Any category", ...NOTIFICATION_CATEGORIES]} ariaLabel="Rule category" /></label>
          <label className="flex flex-col gap-1">Minimum priority<FilterSelect value={minPriority} onChange={(v) => setMinPriority(v as NotificationPriority)} options={NOTIFICATION_PRIORITIES} ariaLabel="Minimum priority" /></label>
        </div>
        <div className="flex flex-col gap-1">Deliver via<ChannelPicker channelsOn={channelsOn} value={channels} onChange={setChannels} multi /></div>
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
        <PrimaryButton disabled={!ok} onClick={() => onSave({ id: uid("rule"), name: name.trim(), category, minPriority, channels })}><Plus className="h-3.5 w-3.5" /> Create rule</PrimaryButton>
      </div>
    </Modal>
  );
}

function AnnouncementModal({ channelsOn, onClose, onSend }: {
  channelsOn: Record<NotificationChannel, boolean>; onClose: () => void;
  onSend: (a: { title: string; message: string; target: string; priority: NotificationPriority; channel: NotificationChannel }) => void;
}) {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [target, setTarget] = useState(ALL_ORGS);
  const [priority, setPriority] = useState<NotificationPriority>("Low");
  const [channels, setChannels] = useState<NotificationChannel[]>(NOTIFICATION_CHANNELS.filter((c) => channelsOn[c]).slice(0, 1));
  const ok = title.trim() && message.trim() && channels.length;
  return (
    <Modal title="Send Announcement" subtitle="Broadcast a message to tenant organizations" onClose={onClose}>
      <div className="flex flex-col gap-3 text-xs font-medium text-slate-600">
        <label className="flex flex-col gap-1">Title<input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Scheduled maintenance on Saturday" className={inputCls} /></label>
        <label className="flex flex-col gap-1">Message
          <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">Audience<FilterSelect value={target} onChange={setTarget} options={[ALL_ORGS, ...NOTIFICATION_ORGS]} ariaLabel="Audience" /></label>
          <label className="flex flex-col gap-1">Priority<FilterSelect value={priority} onChange={(v) => setPriority(v as NotificationPriority)} options={NOTIFICATION_PRIORITIES} ariaLabel="Announcement priority" /></label>
        </div>
        <div className="flex flex-col gap-1">Channel<ChannelPicker channelsOn={channelsOn} value={channels} onChange={setChannels} /></div>
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
        <PrimaryButton disabled={!ok} onClick={() => onSend({ title: title.trim(), message: message.trim(), target, priority, channel: channels[0] })}><Send className="h-3.5 w-3.5" /> Send</PrimaryButton>
      </div>
    </Modal>
  );
}
