"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Ban,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Database,
  Download,
  Eye,
  FileJson,
  FileText,
  Filter,
  MoreHorizontal,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserRound,
  Building2,
  UserCog,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { cn } from "@/lib/utils";
import { combineStatus, usePlatformCollection, usePlatformDoc } from "@/lib/usePlatformCollection";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";

interface AuditState {
  reviewed: string[];
  blocked: string[];
  lastReview: { time: number; by: string };
}

const DEFAULT_AUDIT_STATE: AuditState = { reviewed: [], blocked: [], lastReview: { time: new Date(2024, 10, 1, 9, 0).getTime(), by: "System" } };
import {
  AUDIT_DATA_START,
  AUDIT_EVENT_GROUPS,
  AUDIT_NOW,
  AUDIT_ORGANIZATIONS,
  DAY_MS,
  groupOfCategory,
  type AuditEventGroup,
  type AuditSeverity,
  type PlatformAuditLogEntry,
} from "@/lib/data/platformAuditLogs";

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

function fmtDateTime(ms: number) {
  const d = new Date(ms);
  return `${fmtDate(ms)} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function toInputValue(ms: number) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function fromInputValue(value: string) {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d).getTime();
}

function relativeTime(ms: number) {
  const diff = Math.max(0, AUDIT_NOW - ms);
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase();
}

const AVATAR_TONES = [
  "bg-violet-100 text-violet-700",
  "bg-sky-100 text-sky-700",
  "bg-emerald-100 text-emerald-700",
  "bg-pink-100 text-pink-700",
  "bg-indigo-100 text-indigo-700",
  "bg-amber-100 text-amber-700",
  "bg-rose-100 text-rose-700",
  "bg-teal-100 text-teal-700",
];

function avatarTone(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return AVATAR_TONES[h % AVATAR_TONES.length];
}

function downloadFile(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

const SEVERITY_RANK: Record<AuditSeverity, number> = { Low: 1, Medium: 2, High: 3 };

const SEVERITY_STYLE: Record<AuditSeverity, string> = {
  Low: "bg-[#e8f0ff] text-[#2563eb]",
  Medium: "bg-[#fff4d6] text-[#b45309]",
  High: "bg-[#ffe4e6] text-[#e11d48]",
};

const STATUS_STYLE = {
  Success: "bg-[#dcfce7] text-[#15803d]",
  Failed: "bg-[#ffe4e6] text-[#e11d48]",
} as const;

/* ------------------------------------------------------------------ */
/* Filter model                                                        */
/* ------------------------------------------------------------------ */

type RangePreset = "today" | "7d" | "14d" | "30d" | "custom";

interface DateRange {
  preset: RangePreset;
  /** start of first day */
  from: number;
  /** start of last day (inclusive) */
  to: number;
}

const PRESET_LABEL: Record<RangePreset, string> = {
  today: "Today",
  "7d": "Last 7 days",
  "14d": "Last 14 days",
  "30d": "Last 30 days",
  custom: "Custom range",
};

const LAST_DAY = startOfDay(AUDIT_NOW);

function presetRange(preset: Exclude<RangePreset, "custom">): DateRange {
  const days = preset === "today" ? 1 : preset === "7d" ? 7 : preset === "14d" ? 14 : 30;
  return { preset, from: LAST_DAY - (days - 1) * DAY_MS, to: LAST_DAY };
}

type QuickFilter = "admin" | "failed-logins" | "exports" | "logins" | "suspicious";

const QUICK_LABEL: Record<QuickFilter, string> = {
  admin: "Admin actions",
  "failed-logins": "Failed logins",
  exports: "Data exports",
  logins: "Login activity",
  suspicious: "Suspicious activity",
};

const isAdminAction = (e: PlatformAuditLogEntry) =>
  e.user !== "System" && !e.isLogin && e.category !== "Authentication";

const QUICK_TEST: Record<QuickFilter, (e: PlatformAuditLogEntry) => boolean> = {
  admin: isAdminAction,
  "failed-logins": (e) => e.isLogin && e.status === "Failed",
  exports: (e) => e.isExport,
  logins: (e) => e.isLogin,
  suspicious: (e) => e.suspicious,
};

type SortKey = "time" | "severity";

const ALL_TYPES = "All Event Types";
const ALL_SEVERITY = "All Severity";
const ALL_ORGS = "All Organizations";

/* ------------------------------------------------------------------ */
/* Screen                                                              */
/* ------------------------------------------------------------------ */

export function PlatformAuditLogsScreen() {
  const [range, setRange] = useState<DateRange>(() => presetRange("7d"));
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState<string>(ALL_TYPES);
  const [severity, setSeverity] = useState<string>(ALL_SEVERITY);
  const [org, setOrg] = useState<string>(ALL_ORGS);
  const [quick, setQuick] = useState<QuickFilter | null>(null);
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({ key: "time", dir: "desc" });
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [selected, setSelected] = useState<PlatformAuditLogEntry | null>(null);
  const [complianceOpen, setComplianceOpen] = useState(false);
  const [platformAuditLogEntries, , entriesStatus] = usePlatformCollection<PlatformAuditLogEntry>("audit.entries");
  const [auditState, setAuditState, stateStatus] = usePlatformDoc<AuditState>("audit.state", DEFAULT_AUDIT_STATE);
  const dataStatus = combineStatus(entriesStatus, stateStatus);
  const reviewedIds = useMemo(() => new Set(auditState.reviewed), [auditState.reviewed]);
  const blockedIps = useMemo(() => new Set(auditState.blocked), [auditState.blocked]);
  const lastReview = auditState.lastReview;
  const setReviewedIds = (update: (prev: Set<string>) => Set<string>) =>
    setAuditState((st) => ({ ...st, reviewed: Array.from(update(new Set(st.reviewed))) }));
  const setBlockedIps = (update: (prev: Set<string>) => Set<string>) =>
    setAuditState((st) => ({ ...st, blocked: Array.from(update(new Set(st.blocked))) }));
  const setLastReview = (value: { time: number; by: string }) => setAuditState((st) => ({ ...st, lastReview: value }));
  const [toast, setToast] = useState<string | null>(null);

  const tableRef = useRef<HTMLDivElement>(null);

  function notify(message: string) {
    setToast(message);
  }

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // close any open dropdown when clicking elsewhere
  useEffect(() => {
    if (!openMenu) return;
    function onDown(e: MouseEvent) {
      const el = (e.target as HTMLElement).closest("[data-menu]");
      if (!el || el.getAttribute("data-menu") !== openMenu) setOpenMenu(null);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpenMenu(null);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [openMenu]);

  // any filter change brings the table back to the first page
  useEffect(() => {
    setPage(1);
  }, [range, search, group, severity, org, quick, perPage, sort]);

  /* ---------------- derived data ---------------- */

  const matchesNonDate = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (e: PlatformAuditLogEntry) => {
      if (group !== ALL_TYPES && groupOfCategory(e.category) !== group) return false;
      if (severity !== ALL_SEVERITY && e.severity !== severity) return false;
      if (org !== ALL_ORGS && e.organization !== org) return false;
      if (quick && !QUICK_TEST[quick](e)) return false;
      if (q) {
        const hay = `${e.user} ${e.email} ${e.action} ${e.ipAddress} ${e.organization} ${e.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    };
  }, [search, group, severity, org, quick]);

  const rangeEnd = range.to + DAY_MS;
  const rangeLen = rangeEnd - range.from;

  const filtered = useMemo(
    () => platformAuditLogEntries.filter((e) => e.time >= range.from && e.time < rangeEnd && matchesNonDate(e)),
    [platformAuditLogEntries, range.from, rangeEnd, matchesNonDate],
  );

  const previous = useMemo(
    () =>
      platformAuditLogEntries.filter(
        (e) => e.time >= range.from - rangeLen && e.time < range.from && matchesNonDate(e),
      ),
    [platformAuditLogEntries, range.from, rangeLen, matchesNonDate],
  );

  const sorted = useMemo(() => {
    const list = [...filtered];
    const dir = sort.dir === "asc" ? 1 : -1;
    list.sort((a, b) => {
      if (sort.key === "severity") {
        const d = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
        if (d !== 0) return d * dir;
        return b.time - a.time;
      }
      return (a.time - b.time) * dir;
    });
    return list;
  }, [filtered, sort]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / perPage));
  const safePage = Math.min(page, totalPages);
  const pageRows = sorted.slice((safePage - 1) * perPage, safePage * perPage);
  const showingFrom = sorted.length === 0 ? 0 : (safePage - 1) * perPage + 1;
  const showingTo = Math.min(safePage * perPage, sorted.length);

  const stats = useMemo(() => {
    const count = (list: PlatformAuditLogEntry[], test: (e: PlatformAuditLogEntry) => boolean) =>
      list.reduce((n, e) => (test(e) ? n + 1 : n), 0);
    const lastDayStart = range.to;
    const inLastDay = filtered.filter((e) => e.time >= lastDayStart);
    const dayBefore = platformAuditLogEntries.filter(
      (e) => e.time >= lastDayStart - DAY_MS && e.time < lastDayStart && matchesNonDate(e),
    );
    return {
      total: [filtered.length, previous.length],
      alerts: [count(filtered, (e) => e.severity === "High"), count(previous, (e) => e.severity === "High")],
      admin: [count(inLastDay, isAdminAction), count(dayBefore, isAdminAction)],
      failed: [count(filtered, QUICK_TEST["failed-logins"]), count(previous, QUICK_TEST["failed-logins"])],
      exports: [count(filtered, QUICK_TEST.exports), count(previous, QUICK_TEST.exports)],
    };
  }, [platformAuditLogEntries, filtered, previous, range.to, matchesNonDate]);

  const distribution = useMemo(() => {
    const counts = new Map<AuditEventGroup, number>();
    for (const e of filtered) {
      const g = groupOfCategory(e.category);
      counts.set(g, (counts.get(g) ?? 0) + 1);
    }
    return AUDIT_EVENT_GROUPS.map((g) => {
      const value = counts.get(g.id) ?? 0;
      return { ...g, value, percent: filtered.length ? (value / filtered.length) * 100 : 0 };
    });
  }, [filtered]);

  const criticalEvents = useMemo(() => filtered.filter((e) => e.severity === "High").slice(0, 5), [filtered]);
  const loginActivity = useMemo(() => filtered.filter((e) => e.isLogin).slice(0, 5), [filtered]);
  const suspiciousActivity = useMemo(() => filtered.filter((e) => e.suspicious).slice(0, 5), [filtered]);

  const rangeLabel =
    range.from === range.to ? fmtDate(range.from) : `${fmtDate(range.from)} - ${fmtDate(range.to)}`;
  const periodHelper =
    range.preset === "today"
      ? "vs. yesterday"
      : range.preset === "7d"
        ? "vs. last 7 days"
        : `vs. previous ${Math.round(rangeLen / DAY_MS)} days`;

  const hasFilters =
    search.trim() !== "" ||
    group !== ALL_TYPES ||
    severity !== ALL_SEVERITY ||
    org !== ALL_ORGS ||
    quick !== null ||
    range.preset !== "7d";

  /* ---------------- actions ---------------- */

  function resetFilters() {
    setSearch("");
    setGroup(ALL_TYPES);
    setSeverity(ALL_SEVERITY);
    setOrg(ALL_ORGS);
    setQuick(null);
    setRange(presetRange("7d"));
    setSort({ key: "time", dir: "desc" });
    setPerPage(10);
  }

  function scrollToTable() {
    requestAnimationFrame(() => tableRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function toggleSort(key: SortKey) {
    setSort((prev) => (prev.key === key ? { key, dir: prev.dir === "asc" ? "desc" : "asc" } : { key, dir: "desc" }));
  }

  function toggleQuick(next: QuickFilter) {
    setQuick((prev) => (prev === next ? null : next));
    scrollToTable();
  }

  function exportCsv() {
    if (sorted.length === 0) {
      notify("Nothing to export — no entries match the current filters.");
      return;
    }
    const header = ["Timestamp", "User", "Email", "Organization", "Action", "Category", "IP Address", "Location", "Severity", "Status"];
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const lines = sorted.map((e) =>
      [fmtDateTime(e.time), e.user, e.email, e.organization, e.action, e.category, e.ipAddress, e.location, e.severity, e.status]
        .map(esc)
        .join(","),
    );
    downloadFile(
      `audit-logs_${toInputValue(range.from)}_to_${toInputValue(range.to)}.csv`,
      [header.join(","), ...lines].join("\n"),
      "text/csv;charset=utf-8",
    );
    notify(`Exported ${sorted.length.toLocaleString("en-US")} audit entries to CSV.`);
  }

  function exportEntry(e: PlatformAuditLogEntry) {
    downloadFile(
      `audit-entry-${e.id}.json`,
      JSON.stringify({ ...e, timestamp: fmtDateTime(e.time) }, null, 2),
      "application/json",
    );
    notify(`Downloaded entry ${e.id}.`);
  }

  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      notify(`${label} copied to clipboard.`);
    } catch {
      notify(`Could not copy ${label.toLowerCase()}.`);
    }
  }

  function markReviewed(e: PlatformAuditLogEntry) {
    setReviewedIds((prev) => {
      const next = new Set(prev);
      if (next.has(e.id)) next.delete(e.id);
      else next.add(e.id);
      return next;
    });
    notify(reviewedIds.has(e.id) ? "Entry marked as not reviewed." : "Entry marked as reviewed.");
  }

  function toggleBlockIp(ip: string) {
    const blocked = blockedIps.has(ip);
    setBlockedIps((prev) => {
      const next = new Set(prev);
      if (blocked) next.delete(ip);
      else next.add(ip);
      return next;
    });
    notify(blocked ? `IP ${ip} unblocked.` : `IP ${ip} blocked across the platform.`);
  }

  /* ---------------- render ---------------- */

  if (dataStatus !== "ready") {
    return (
      <AppShell
        screenLabel="Screen 12"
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
      screenLabel="Screen 12"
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
          <p className="text-[13px] font-medium text-[#33476b]">Platform Admin — Screen 12</p>
          <h1 className="mt-1.5 text-[30px] font-extrabold leading-tight tracking-[-0.02em] text-[#0a1636]">Audit Logs</h1>
          <p className="mt-1 text-sm text-[#33476b]">
            Track administrative actions, security events, and system activity across the platform.
          </p>
        </div>
        <div className="relative min-h-[96px] w-full overflow-hidden rounded-2xl border border-[#dce9fd] bg-[linear-gradient(90deg,#e6f0ff_0%,#eaf3ff_45%,#dbeafe_100%)] px-6 py-4 lg:max-w-[575px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/studio-hero-blank.jpg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 h-full w-[70%] select-none object-cover object-[42%_100%]"
            style={{ filter: "saturate(0.62) brightness(1.08)", WebkitMaskImage: "linear-gradient(to right, transparent 0%, black 45%)",
              maskImage: "linear-gradient(to right, transparent 0%, black 45%)",
            }}
          />
          <div className="relative z-10">
            <p className="text-[17px] font-bold leading-snug text-[#1a5cff]">
              Greater transparency.
              <br />A safer learning platform.
            </p>
            <p className="mt-1.5 text-xs text-[#33476b]">People. Platforms. Progress. Together.</p>
          </div>
        </div>
      </section>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard
          label="Total Events"
          icon={<FileText className="h-5 w-5" />}
          iconClass="bg-[#eef4ff] text-[#1a5cff]"
          value={stats.total[0]}
          prev={stats.total[1]}
          helper={periodHelper}
          onClick={() => {
            resetFilters();
            notify("Showing all events for the last 7 days.");
            scrollToTable();
          }}
        />
        <KpiCard
          label="Security Alerts"
          icon={<ShieldAlert className="h-5 w-5" />}
          iconClass="bg-[#fff1f2] text-[#e11d48]"
          value={stats.alerts[0]}
          prev={stats.alerts[1]}
          helper={periodHelper}
          lowerIsBetter
          active={severity === "High"}
          onClick={() => {
            setSeverity((s) => (s === "High" ? ALL_SEVERITY : "High"));
            scrollToTable();
          }}
        />
        <KpiCard
          label={range.to === LAST_DAY ? "Admin Actions Today" : `Admin Actions (${fmtDate(range.to).replace(/, \d+$/, "")})`}
          icon={<UserCog className="h-5 w-5" />}
          iconClass="bg-[#eef4ff] text-[#1a5cff]"
          value={stats.admin[0]}
          prev={stats.admin[1]}
          helper="vs. yesterday"
          active={quick === "admin"}
          onClick={() => toggleQuick("admin")}
        />
        <KpiCard
          label="Failed Login Attempts"
          icon={<AlertTriangle className="h-5 w-5" />}
          iconClass="bg-[#fff1f2] text-[#e11d48]"
          value={stats.failed[0]}
          prev={stats.failed[1]}
          helper={periodHelper}
          lowerIsBetter
          active={quick === "failed-logins"}
          onClick={() => toggleQuick("failed-logins")}
        />
        <KpiCard
          label="Data Export Events"
          icon={<Download className="h-5 w-5" />}
          iconClass="bg-[#eef4ff] text-[#1a5cff]"
          value={stats.exports[0]}
          prev={stats.exports[1]}
          helper={periodHelper}
          active={quick === "exports"}
          onClick={() => toggleQuick("exports")}
        />
      </div>

      {/* MAIN GRID */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-5">
          {/* AUDIT LOG ENTRIES */}
          <section ref={tableRef} className="scroll-mt-5 rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="flex flex-col gap-3.5 p-4 pb-3 sm:p-5 sm:pb-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[17px] font-bold text-[#0f1b3d]">Audit Log Entries</h2>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={exportCsv}
                    className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-[13px] font-medium text-[#0f1b3d] transition-colors hover:bg-slate-50"
                  >
                    <Download className="h-4 w-4" />
                    Export
                  </button>
                  <DateRangePicker
                    range={range}
                    label={rangeLabel}
                    open={openMenu === "date"}
                    onToggle={() => setOpenMenu((m) => (m === "date" ? null : "date"))}
                    onApply={(r) => {
                      setRange(r);
                      setOpenMenu(null);
                    }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative min-w-[170px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by user, action, IP address..."
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-[13px] text-slate-700 placeholder:text-slate-400 focus:border-[#1a5cff] focus:outline-none"
                  />
                </div>
                <FilterSelect
                  value={group}
                  onChange={setGroup}
                  options={[ALL_TYPES, ...AUDIT_EVENT_GROUPS.map((g) => g.id)]}
                  ariaLabel="Filter by event type"
                  className="w-[142px]"
                />
                <FilterSelect
                  value={severity}
                  onChange={setSeverity}
                  options={[ALL_SEVERITY, "Low", "Medium", "High"]}
                  ariaLabel="Filter by severity"
                  className="w-[118px]"
                />
                <FilterSelect
                  value={org}
                  onChange={setOrg}
                  options={[ALL_ORGS, ...AUDIT_ORGANIZATIONS]}
                  ariaLabel="Filter by organization"
                  className="w-[150px]"
                />
                <button
                  type="button"
                  onClick={() => {
                    resetFilters();
                    notify("Filters reset.");
                  }}
                  disabled={!hasFilters}
                  className="h-9 rounded-lg bg-[#eef4ff] px-4 text-[13px] font-semibold text-[#1a5cff] transition-colors hover:bg-[#e0ebff] disabled:cursor-default disabled:opacity-60"
                >
                  Reset
                </button>
              </div>

              {quick && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <Filter className="h-3.5 w-3.5" /> Quick filter:
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef4ff] py-1 pl-2.5 pr-1.5 font-semibold text-[#1a5cff]">
                    {QUICK_LABEL[quick]}
                    <button
                      type="button"
                      onClick={() => setQuick(null)}
                      aria-label="Remove quick filter"
                      className="rounded-full p-0.5 hover:bg-[#dbe7ff]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                </div>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] border-collapse text-[11px]">
                <thead>
                  <tr className="border-y border-slate-100 bg-[#f8fafc] text-left text-[11.5px] font-semibold text-[#334155]">
                    <th className="py-2.5 pl-4 pr-1.5">
                      <SortHeader label="Timestamp" active={sort.key === "time"} dir={sort.dir} onClick={() => toggleSort("time")} />
                    </th>
                    <th className="px-1.5 py-2.5">User / Actor</th>
                    <th className="px-1.5 py-2.5">Organization</th>
                    <th className="px-1.5 py-2.5">Action</th>
                    <th className="px-1.5 py-2.5">Category</th>
                    <th className="px-1.5 py-2.5">IP Address</th>
                    <th className="px-1.5 py-2.5">
                      <SortHeader label="Severity" active={sort.key === "severity"} dir={sort.dir} onClick={() => toggleSort("severity")} />
                    </th>
                    <th className="px-1.5 py-2.5">Status</th>
                    <th className="py-2.5 pl-1 pr-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pageRows.length === 0 && (
                    <tr>
                      <td colSpan={9} className="px-5 py-12 text-center text-sm text-slate-500">
                        No audit entries match the current filters.
                        <button type="button" onClick={resetFilters} className="ml-1.5 font-semibold text-[#1a5cff] hover:underline">
                          Reset filters
                        </button>
                      </td>
                    </tr>
                  )}
                  {pageRows.map((e) => (
                    <tr key={e.id} className="text-[#334155] transition-colors hover:bg-slate-50/70">
                      <td className="whitespace-nowrap py-[9px] pl-4 pr-1.5">{fmtDateTime(e.time)}</td>
                      <td className="px-1.5 py-[9px]">
                        <button
                          type="button"
                          onClick={() => setSearch(e.user)}
                          title={`Filter by ${e.user}`}
                          className="flex items-center gap-2 whitespace-nowrap text-left font-medium text-[#0f1b3d] hover:text-[#1a5cff]"
                        >
                          <InitialsAvatar name={e.user} small />
                          {e.user}
                          {reviewedIds.has(e.id) && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" aria-label="Reviewed" />}
                        </button>
                      </td>
                      <td className="px-1.5 py-[9px] leading-tight">{e.organization}</td>
                      <td className="px-1.5 py-[9px] leading-tight">{e.action}</td>
                      <td className="px-1.5 py-[9px] leading-tight">{e.category}</td>
                      <td className="whitespace-nowrap px-1.5 py-[9px]">
                        <span className={cn(blockedIps.has(e.ipAddress) && "text-rose-600 line-through")}>{e.ipAddress}</span>
                      </td>
                      <td className="px-1.5 py-[9px]">
                        <Pill className={SEVERITY_STYLE[e.severity]}>{e.severity}</Pill>
                      </td>
                      <td className="px-1.5 py-[9px]">
                        <Pill className={STATUS_STYLE[e.status]}>{e.status}</Pill>
                      </td>
                      <td className="py-[9px] pl-1 pr-3 text-center">
                        <RowMenu
                          id={`row-${e.id}`}
                          open={openMenu === `row-${e.id}`}
                          onToggle={() => setOpenMenu((m) => (m === `row-${e.id}` ? null : `row-${e.id}`))}
                          items={[
                            { icon: <Eye className="h-4 w-4" />, label: "View details", onClick: () => setSelected(e) },
                            { icon: <UserRound className="h-4 w-4" />, label: "Filter by this user", onClick: () => setSearch(e.user) },
                            { icon: <Building2 className="h-4 w-4" />, label: "Filter by organization", onClick: () => setOrg(e.organization) },
                            { icon: <Copy className="h-4 w-4" />, label: "Copy IP address", onClick: () => copyText(e.ipAddress, "IP address") },
                            {
                              icon: <CheckCircle2 className="h-4 w-4" />,
                              label: reviewedIds.has(e.id) ? "Mark as not reviewed" : "Mark as reviewed",
                              onClick: () => markReviewed(e),
                            },
                            { icon: <FileJson className="h-4 w-4" />, label: "Download entry (JSON)", onClick: () => exportEntry(e) },
                          ]}
                          onSelect={() => setOpenMenu(null)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
              <PageButtons page={safePage} totalPages={totalPages} onChange={setPage} />
              <div className="flex items-center gap-4 text-[12px] text-slate-500">
                <span>
                  Showing {showingFrom.toLocaleString("en-US")}–{showingTo.toLocaleString("en-US")} of{" "}
                  {sorted.length.toLocaleString("en-US")} entries
                </span>
                <FilterSelect
                  value={`${perPage} per page`}
                  onChange={(v) => setPerPage(parseInt(v, 10))}
                  options={["10 per page", "25 per page", "50 per page"]}
                  ariaLabel="Rows per page"
                  className="w-[120px]"
                />
              </div>
            </div>
          </section>

          {/* BOTTOM ROW */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Panel
              title="Recent Login Activity"
              actionLabel="View All"
              onAction={() => {
                setQuick("logins");
                scrollToTable();
              }}
            >
              <div className="overflow-x-auto">
                <table className="w-full min-w-[440px] text-[12px]">
                  <thead>
                    <tr className="bg-[#f8fafc] text-left font-semibold text-[#334155]">
                      <th className="rounded-l-lg px-2.5 py-2">Time</th>
                      <th className="px-2 py-2">User</th>
                      <th className="px-2 py-2">Organization</th>
                      <th className="px-2 py-2">IP Address</th>
                      <th className="rounded-r-lg px-2 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-[#334155]">
                    {loginActivity.map((e) => (
                      <tr key={e.id} onClick={() => setSelected(e)} className="cursor-pointer hover:bg-slate-50/70">
                        <td className="whitespace-nowrap px-2.5 py-2.5">{relativeTime(e.time)}</td>
                        <td className="px-2 py-2.5">
                          <span className="flex items-center gap-2 whitespace-nowrap">
                            <InitialsAvatar name={e.user} small />
                            {e.user}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-2 py-2.5">{e.organization}</td>
                        <td className="whitespace-nowrap px-2 py-2.5">{e.ipAddress}</td>
                        <td className="px-2 py-2.5">
                          <Pill className={STATUS_STYLE[e.status]}>{e.status}</Pill>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {loginActivity.length === 0 && <EmptyNote>No login activity in this view.</EmptyNote>}
              </div>
            </Panel>

            <Panel
              title="Suspicious Activity"
              actionLabel="View All"
              onAction={() => {
                setQuick("suspicious");
                scrollToTable();
              }}
            >
              <div className="overflow-x-auto">
                <table className="w-full min-w-[400px] text-[12px]">
                  <thead>
                    <tr className="bg-[#f8fafc] text-left font-semibold text-[#334155]">
                      <th className="rounded-l-lg px-2.5 py-2">Time</th>
                      <th className="px-2 py-2">Event</th>
                      <th className="rounded-r-lg px-2 py-2">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-[#334155]">
                    {suspiciousActivity.map((e) => (
                      <tr key={e.id} onClick={() => setSelected(e)} className="cursor-pointer hover:bg-slate-50/70">
                        <td className="whitespace-nowrap px-2.5 py-2.5">{relativeTime(e.time)}</td>
                        <td className="px-2 py-2.5">
                          <span className="flex items-center gap-1.5 whitespace-nowrap font-medium text-[#0f1b3d]">
                            <AlertTriangle className="h-3.5 w-3.5 flex-none fill-[#e11d48] text-white" />
                            {shortEventName(e.action)}
                          </span>
                        </td>
                        <td className="px-2 py-2.5">
                          <p className="whitespace-nowrap">{e.detail}</p>
                          {e.detailSub && <p className="whitespace-nowrap text-slate-500">{e.detailSub}</p>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {suspiciousActivity.length === 0 && <EmptyNote>No suspicious activity in this view.</EmptyNote>}
              </div>
            </Panel>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="flex min-w-0 flex-col gap-5">
          <Panel
            title="Event Distribution"
            action={
              <FilterSelect
                value={PRESET_LABEL[range.preset]}
                onChange={(v) => {
                  const preset = (Object.keys(PRESET_LABEL) as RangePreset[]).find((k) => PRESET_LABEL[k] === v);
                  if (preset && preset !== "custom") setRange(presetRange(preset));
                }}
                options={
                  range.preset === "custom"
                    ? ["Custom range", "Today", "Last 7 days", "Last 14 days", "Last 30 days"]
                    : ["Today", "Last 7 days", "Last 14 days", "Last 30 days"]
                }
                ariaLabel="Event distribution period"
                className="w-[118px]"
              />
            }
          >
            <EventDonut
              data={distribution}
              total={filtered.length}
              activeGroup={group === ALL_TYPES ? null : (group as AuditEventGroup)}
              onSelect={(g) => {
                setGroup((cur) => (cur === g ? ALL_TYPES : g));
              }}
            />
          </Panel>

          <Panel
            title="Recent Critical Events"
            actionLabel="View All"
            onAction={() => {
              setSeverity("High");
              scrollToTable();
            }}
          >
            <ul className="flex flex-col">
              {criticalEvents.map((e) => (
                <li key={e.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(e)}
                    className="flex w-full items-center gap-3 rounded-lg px-1 py-2 text-left transition-colors hover:bg-slate-50"
                  >
                    <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-[#fff1f2]">
                      <AlertTriangle className="h-4 w-4 text-[#e11d48]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] font-semibold text-[#0f1b3d]">{e.action}</span>
                      <span className="block truncate text-[12px] text-slate-500">
                        {e.context === "email" ? e.email : e.context === "org" ? e.organization : e.ipAddress}
                      </span>
                    </span>
                    <span className="flex-none whitespace-nowrap text-[11.5px] text-slate-500">{relativeTime(e.time)}</span>
                  </button>
                </li>
              ))}
            </ul>
            {criticalEvents.length === 0 && <EmptyNote>No critical events in this view.</EmptyNote>}
          </Panel>

          <Panel title="Compliance Snapshot" actionLabel="View Details" onAction={() => setComplianceOpen(true)}>
            <ComplianceList exports={stats.exports[0]} rangeLabel={PRESET_LABEL[range.preset]} lastReview={lastReview} />
          </Panel>
        </div>
      </div>

      {/* ENTRY DETAIL MODAL */}
      {selected && (
        <Modal onClose={() => setSelected(null)}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "flex h-10 w-10 flex-none items-center justify-center rounded-full",
                  selected.severity === "High" ? "bg-[#fff1f2] text-[#e11d48]" : "bg-[#eef4ff] text-[#1a5cff]",
                )}
              >
                {selected.severity === "High" ? <AlertTriangle className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
              </span>
              <div>
                <h3 className="text-base font-bold text-[#0f1b3d]">{selected.action}</h3>
                <p className="text-xs text-slate-500">{fmtDateTime(selected.time)} · {relativeTime(selected.time)}</p>
              </div>
            </div>
            <button type="button" onClick={() => setSelected(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Close">
              <X className="h-5 w-5" />
            </button>
          </div>

          <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl bg-slate-50 p-4 text-xs">
            <DetailItem label="User / Actor" value={selected.user} />
            <DetailItem label="Email" value={selected.email} />
            <DetailItem label="Organization" value={selected.organization} />
            <DetailItem label="Category" value={selected.category} />
            <DetailItem label="IP Address" value={`${selected.ipAddress}${blockedIps.has(selected.ipAddress) ? " (blocked)" : ""}`} />
            <DetailItem label="Location" value={selected.location} />
            <div>
              <dt className="text-slate-400">Severity</dt>
              <dd className="mt-1"><Pill className={SEVERITY_STYLE[selected.severity]}>{selected.severity}</Pill></dd>
            </div>
            <div>
              <dt className="text-slate-400">Status</dt>
              <dd className="mt-1"><Pill className={STATUS_STYLE[selected.status]}>{selected.status}</Pill></dd>
            </div>
            {selected.suspicious && (
              <div className="col-span-2">
                <dt className="text-slate-400">Details</dt>
                <dd className="mt-0.5 font-semibold text-[#0f1b3d]">
                  {selected.detail}
                  {selected.detailSub ? ` — ${selected.detailSub}` : ""}
                </dd>
              </div>
            )}
            <DetailItem label="Entry ID" value={selected.id} />
            <DetailItem label="Review" value={reviewedIds.has(selected.id) ? "Reviewed" : "Not reviewed"} />
          </dl>

          <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
            {(selected.suspicious || selected.severity === "High") && (
              <button
                type="button"
                onClick={() => toggleBlockIp(selected.ipAddress)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
              >
                <Ban className="h-3.5 w-3.5" />
                {blockedIps.has(selected.ipAddress) ? "Unblock IP" : "Block IP"}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setSearch(selected.user);
                setSelected(null);
                scrollToTable();
              }}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              View user&apos;s activity
            </button>
            <button
              type="button"
              onClick={() => markReviewed(selected)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1a5cff] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1450e6]"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {reviewedIds.has(selected.id) ? "Mark not reviewed" : "Mark as reviewed"}
            </button>
          </div>
        </Modal>
      )}

      {/* COMPLIANCE MODAL */}
      {complianceOpen && (
        <Modal onClose={() => setComplianceOpen(false)}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#0f1b3d]">Compliance Snapshot</h3>
              <p className="text-xs text-slate-500">Audit controls for {rangeLabel}</p>
            </div>
            <button type="button" onClick={() => setComplianceOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Close">
              <X className="h-5 w-5" />
            </button>
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl bg-slate-50 p-4 text-xs">
            <DetailItem label="Events in range" value={stats.total[0].toLocaleString("en-US")} />
            <DetailItem label="High-severity events" value={String(stats.alerts[0])} />
            <DetailItem label="Failed logins" value={String(stats.failed[0])} />
            <DetailItem label="Data exports" value={String(stats.exports[0])} />
            <DetailItem label="Entries reviewed" value={String(reviewedIds.size)} />
            <DetailItem label="Blocked IPs" value={blockedIps.size ? Array.from(blockedIps).join(", ") : "None"} />
            <DetailItem label="Retention policy" value="365 days (Compliant)" />
            <DetailItem label="Last audit review" value={`${fmtDate(lastReview.time)} by ${lastReview.by}`} />
          </dl>
          <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export evidence (CSV)
            </button>
            <button
              type="button"
              onClick={() => {
                setLastReview({ time: AUDIT_NOW, by: "Platform Admin" });
                notify("Audit review recorded for today.");
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1a5cff] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1450e6]"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Run audit review now
            </button>
          </div>
        </Modal>
      )}

      {toast && (
        <div role="status" className="fixed bottom-5 right-5 z-[60] flex items-center gap-2.5 rounded-xl bg-[#0f1b3d] px-4 py-3 text-xs font-semibold text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}
    </AppShell>
  );
}

function shortEventName(action: string) {
  if (action === "Multiple failed login attempts") return "Multiple failed logins";
  if (action === "Suspicious login from new location") return "New location login";
  if (action === "Mass user export detected") return "Unusual data export";
  if (action === "Unauthorized access attempt") return "Unknown IP access";
  return action;
}

/* ------------------------------------------------------------------ */
/* Sub-components                                                      */
/* ------------------------------------------------------------------ */

function KpiCard({
  label,
  icon,
  iconClass,
  value,
  prev,
  helper,
  lowerIsBetter,
  active,
  onClick,
}: {
  label: string;
  icon: ReactNode;
  iconClass: string;
  value: number;
  prev: number;
  helper: string;
  lowerIsBetter?: boolean;
  active?: boolean;
  onClick: () => void;
}) {
  const pct = prev > 0 ? Math.round(((value - prev) / prev) * 100) : null;
  const up = pct !== null && pct >= 0;
  const good = pct === null ? true : lowerIsBetter ? !up || pct === 0 : up;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex items-start gap-3 rounded-2xl border bg-white px-3.5 py-4 text-left shadow-[0_1px_3px_rgba(15,27,61,0.04)] transition-all hover:border-[#bfd6fd] hover:shadow-md",
        active ? "border-[#1a5cff] ring-1 ring-[#1a5cff]/20" : "border-slate-200/80",
      )}
    >
      <span className={cn("flex h-10 w-10 flex-none items-center justify-center rounded-full", iconClass)}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-medium leading-tight text-[#334155]">{label}</span>
        <span className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="text-[24px] font-extrabold leading-none tracking-tight text-[#0f1b3d]">{value.toLocaleString("en-US")}</span>
          {pct !== null ? (
            <span className={cn("inline-flex items-center gap-0.5 text-[12px] font-semibold", good ? "text-emerald-600" : "text-rose-600")}>
              {up ? <ArrowUp className="h-3.5 w-3.5 stroke-[2.5]" /> : <ArrowDown className="h-3.5 w-3.5 stroke-[2.5]" />}
              {pct > 0 ? `+${pct}` : pct}%
            </span>
          ) : (
            <span className="text-[12px] font-semibold text-slate-400">—</span>
          )}
        </span>
        <span className="mt-1.5 block text-[11.5px] text-slate-500">{helper}</span>
      </span>
    </button>
  );
}

function Panel({
  title,
  action,
  actionLabel,
  onAction,
  children,
}: {
  title: string;
  action?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)] sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-[17px] font-bold text-[#0f1b3d]">{title}</h2>
        {action}
        {actionLabel && (
          <button type="button" onClick={onAction} className="text-[12.5px] font-semibold text-[#1a5cff] hover:underline">
            {actionLabel}
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

function FilterSelect({
  value,
  onChange,
  options,
  ariaLabel,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  options: readonly string[];
  ariaLabel: string;
  className?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={ariaLabel}
        className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-3 pr-8 text-[12.5px] font-medium text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
    </div>
  );
}

function DateRangePicker({
  range,
  label,
  open,
  onToggle,
  onApply,
}: {
  range: DateRange;
  label: string;
  open: boolean;
  onToggle: () => void;
  onApply: (r: DateRange) => void;
}) {
  const [from, setFrom] = useState(toInputValue(range.from));
  const [to, setTo] = useState(toInputValue(range.to));

  useEffect(() => {
    if (open) {
      setFrom(toInputValue(range.from));
      setTo(toInputValue(range.to));
    }
  }, [open, range.from, range.to]);

  const min = toInputValue(AUDIT_DATA_START);
  const max = toInputValue(LAST_DAY);
  const invalid = !from || !to || from > to;

  return (
    <div className="relative" data-menu="date">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-[13px] font-medium text-[#0f1b3d] transition-colors hover:bg-slate-50"
      >
        <Calendar className="h-4 w-4 text-slate-600" />
        {label}
        <ChevronDown className={cn("h-4 w-4 text-slate-500 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="absolute right-0 top-11 z-30 w-[300px] rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
          <div className="grid grid-cols-2 gap-1.5">
            {(["today", "7d", "14d", "30d"] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => onApply(presetRange(p))}
                className={cn(
                  "rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors",
                  range.preset === p ? "border-[#1a5cff] bg-[#eef4ff] text-[#1a5cff]" : "border-slate-200 text-slate-700 hover:bg-slate-50",
                )}
              >
                {PRESET_LABEL[p]}
              </button>
            ))}
          </div>
          <p className="mb-1.5 mt-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Custom range</p>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 text-[11px] font-medium text-slate-500">
              From
              <input
                type="date"
                value={from}
                min={min}
                max={max}
                onChange={(e) => setFrom(e.target.value)}
                className="h-8 rounded-md border border-slate-200 px-2 text-xs text-slate-700 focus:border-[#1a5cff] focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1 text-[11px] font-medium text-slate-500">
              To
              <input
                type="date"
                value={to}
                min={min}
                max={max}
                onChange={(e) => setTo(e.target.value)}
                className="h-8 rounded-md border border-slate-200 px-2 text-xs text-slate-700 focus:border-[#1a5cff] focus:outline-none"
              />
            </label>
          </div>
          {invalid && from && to && <p className="mt-1.5 text-[11px] text-rose-600">Start date must be before end date.</p>}
          <div className="mt-3 flex justify-end gap-2">
            <button type="button" onClick={onToggle} className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50">
              Cancel
            </button>
            <button
              type="button"
              disabled={invalid}
              onClick={() => onApply({ preset: "custom", from: fromInputValue(from), to: fromInputValue(to) })}
              className="rounded-lg bg-[#1a5cff] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1450e6] disabled:opacity-50"
            >
              Apply
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function SortHeader({ label, active, dir, onClick }: { label: string; active: boolean; dir: "asc" | "desc"; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={cn("inline-flex items-center gap-1 font-semibold", active ? "text-[#1a5cff]" : "text-[#334155] hover:text-[#1a5cff]")}>
      {label}
      {active ? (
        dir === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
      ) : (
        <ArrowUpDown className="h-3 w-3 text-slate-400" />
      )}
    </button>
  );
}

function RowMenu({
  id,
  open,
  onToggle,
  items,
  onSelect,
}: {
  id: string;
  open: boolean;
  onToggle: () => void;
  items: { icon: ReactNode; label: string; onClick: () => void }[];
  onSelect: () => void;
}) {
  return (
    <div className="relative inline-block" data-menu={id}>
      <button
        type="button"
        onClick={onToggle}
        aria-label="Row actions"
        aria-expanded={open}
        className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-[#0f1b3d]"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open && (
        <div className="absolute right-0 top-7 z-30 w-52 rounded-xl border border-slate-200 bg-white py-1.5 text-left shadow-xl">
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                item.onClick();
                onSelect();
              }}
              className="flex w-full items-center gap-2.5 px-3 py-2 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50 hover:text-[#1a5cff]"
            >
              <span className="text-slate-400">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function PageButtons({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (p: number) => void }) {
  const items: (number | "gap")[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) items.push(i);
  } else {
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
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        aria-label="Previous page"
        className={cn(base, "border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40")}
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      {items.map((it, i) =>
        it === "gap" ? (
          <span key={`gap-${i}`} className="px-1 text-slate-400">
            …
          </span>
        ) : (
          <button
            key={it}
            type="button"
            onClick={() => onChange(it)}
            aria-current={it === page ? "page" : undefined}
            className={cn(base, it === page ? "bg-[#1a5cff] text-white" : "text-slate-700 hover:bg-slate-100")}
          >
            {it}
          </button>
        ),
      )}
      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page >= totalPages}
        aria-label="Next page"
        className={cn(base, "border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40")}
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

function EventDonut({
  data,
  total,
  activeGroup,
  onSelect,
}: {
  data: { id: AuditEventGroup; color: string; value: number; percent: number }[];
  total: number;
  activeGroup: AuditEventGroup | null;
  onSelect: (g: AuditEventGroup) => void;
}) {
  const r = 58;
  const c = 2 * Math.PI * r;
  const gap = data.filter((d) => d.value > 0).length > 1 ? 2 : 0;
  let offset = 0;
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
      <div className="relative h-[150px] w-[150px] flex-none">
        <svg viewBox="0 0 150 150" className="h-full w-full -rotate-90">
          <circle cx="75" cy="75" r={r} fill="none" stroke="#f1f5f9" strokeWidth="20" />
          {total > 0 &&
            data.map((d) => {
              if (d.value === 0) return null;
              const len = (d.value / total) * c;
              const seg = (
                <circle
                  key={d.id}
                  cx="75"
                  cy="75"
                  r={r}
                  fill="none"
                  stroke={d.color}
                  strokeWidth="20"
                  strokeDasharray={`${Math.max(len - gap, 0.5)} ${c}`}
                  strokeDashoffset={-offset}
                  className="cursor-pointer transition-opacity"
                  opacity={activeGroup && activeGroup !== d.id ? 0.3 : 1}
                  onClick={() => onSelect(d.id)}
                >
                  <title>{`${d.id}: ${d.value.toLocaleString("en-US")} (${d.percent.toFixed(1)}%)`}</title>
                </circle>
              );
              offset += len;
              return seg;
            })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[20px] font-extrabold leading-none text-[#0f1b3d]">{total.toLocaleString("en-US")}</span>
          <span className="mt-1 text-[11px] text-slate-500">Total Events</span>
        </div>
      </div>
      <ul className="flex w-full flex-col gap-0.5">
        {data.map((d) => (
          <li key={d.id}>
            <button
              type="button"
              onClick={() => onSelect(d.id)}
              aria-pressed={activeGroup === d.id}
              className={cn(
                "flex w-full items-center gap-2 rounded-md px-1.5 py-[3px] text-[12px] transition-colors hover:bg-slate-50",
                activeGroup && activeGroup !== d.id ? "opacity-50" : "",
                activeGroup === d.id && "bg-[#eef4ff]",
              )}
            >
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

function ComplianceList({
  exports,
  rangeLabel,
  lastReview,
}: {
  exports: number;
  rangeLabel: string;
  lastReview: { time: number; by: string };
}) {
  const items = [
    { icon: <Database className="h-5 w-5" />, title: "Audit Log Retention", value: "365 days", sub: "retention period", status: "Compliant" },
    {
      icon: <FileText className="h-5 w-5" />,
      title: "Data Export Monitoring",
      value: `${exports} event${exports === 1 ? "" : "s"}`,
      sub: rangeLabel === "Custom range" ? "in selected range" : `in ${rangeLabel.toLowerCase()}`,
      status: "Active",
    },
    { icon: <ShieldCheck className="h-5 w-5" />, title: "Security Event Coverage", value: "100%", sub: "All critical events logged", status: "Healthy" },
    { icon: <Clock className="h-5 w-5" />, title: "Last Audit Review", value: fmtDate(lastReview.time), sub: `By ${lastReview.by}`, status: "Up to date" },
  ];
  return (
    <ul className="flex flex-col gap-3.5">
      {items.map((it) => (
        <li key={it.title} className="flex items-center gap-3">
          <span className="flex h-9 w-9 flex-none items-center justify-center text-[#1a5cff]">{it.icon}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12.5px] font-medium text-[#334155]">{it.title}</span>
            <span className="block truncate text-[12px] text-slate-500">
              <span className="text-[14px] font-bold text-[#0f1b3d]">{it.value}</span> {it.sub}
            </span>
          </span>
          <span className="flex-none rounded-md bg-[#dcfce7] px-2.5 py-1 text-[11.5px] font-semibold text-[#15803d]">{it.status}</span>
        </li>
      ))}
    </ul>
  );
}

function InitialsAvatar({ name, small }: { name: string; small?: boolean }) {
  return (
    <span
      className={cn(
        "flex flex-none items-center justify-center rounded-full font-bold",
        small ? "h-6 w-6 text-[9.5px]" : "h-7 w-7 text-[10px]",
        avatarTone(name),
      )}
    >
      {initials(name)}
    </span>
  );
}

function Pill({ className, children }: { className: string; children: ReactNode }) {
  return <span className={cn("inline-flex min-w-[52px] justify-center rounded-md px-1.5 py-[3px] text-[11px] font-semibold", className)}>{children}</span>;
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-slate-400">{label}</dt>
      <dd className="mt-0.5 break-words font-semibold text-[#0f1b3d]">{value}</dd>
    </div>
  );
}

function EmptyNote({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-xs text-slate-500">{children}</p>;
}

function Modal({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div role="dialog" aria-modal="true" className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-100 bg-white p-6 shadow-xl">
        {children}
      </div>
    </div>
  );
}
