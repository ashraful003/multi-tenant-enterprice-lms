"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Building2,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cloud,
  Database,
  Download,
  Eye,
  FileDown,
  FileSpreadsheet,
  FileText,
  Flag,
  HeartPulse,
  LayoutGrid,
  Loader2,
  MoreHorizontal,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Search,
  Server,
  Share2,
  ShieldCheck,
  Timer,
  Trash2,
  User,
  Users,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import { Detail, Empty, Footer, MenuItem, ModalShell, Pages, PersonAvatar, PrimaryButton, QuoteHero, Select, Small } from "@/components/org-admin/ui";
import { useSession } from "@/components/providers/SessionProvider";
import { combineStatus, usePlatformCollection } from "@/lib/usePlatformCollection";
import {
  AUDIT_CATEGORIES,
  AUDIT_DEPARTMENTS,
  AUDIT_NOW,
  AUDIT_PHOTOS,
  DAY_MS,
  EVENT_STATUSES,
  HOUR_MS,
  SEVERITIES,
  USER_ROLES,
  VERIFY_WINDOW_DAYS,
  getBaseAuditEvents,
  type AuditCategory,
  type AuditEvent,
  type ComplianceShare,
  type ExportFormat,
  type ExportJob,
  type FlaggedEvent,
  type FlagStatus,
  type RetentionDataset,
  type RetentionSettings,
  type ScheduledReport,
  type Severity,
} from "@/lib/data/orgAudit";
import { SectionTabs } from "@/components/org-admin/SectionTabs";
import { cn } from "@/lib/utils";

const FOOTER: [string, string] = ["People develop people. Together.", "Learn · Grow · Perform"];
const ALL_DEPTS = "All Departments";
const ALL_TYPES = "All Event Types";
const ALL_ROLES = "All User Roles";
const ALL_SEVS = "All Severities";
const ALL_STATUSES = "All Statuses";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const d0 = (m: number, d = 1) => new Date(2025, m, d).getTime();
interface Range { a: number; b: number; pa: number; pb: number; prev: string }
const RANGES: Record<string, Range> = {
  "Oct 1, 2025 – Oct 31, 2025": { a: d0(9), b: d0(10), pa: d0(8), pb: d0(9), prev: "last month" },
  "Last 7 days": { a: AUDIT_NOW - 7 * DAY_MS, b: Infinity, pa: AUDIT_NOW - 14 * DAY_MS, pb: AUDIT_NOW - 7 * DAY_MS, prev: "previous 7 days" },
  "Last 30 days": { a: AUDIT_NOW - 30 * DAY_MS, b: Infinity, pa: AUDIT_NOW - 60 * DAY_MS, pb: AUDIT_NOW - 30 * DAY_MS, prev: "previous 30 days" },
  "Sep 1, 2025 – Sep 30, 2025": { a: d0(8), b: d0(9), pa: d0(7), pb: d0(8), prev: "August" },
  "Aug 1, 2025 – Aug 31, 2025": { a: d0(7), b: d0(8), pa: d0(6), pb: d0(7), prev: "July" },
};
const RANGE_NAMES = Object.keys(RANGES);
const CAT_COLOR: Record<AuditCategory, string> = { "User Actions": "#2563eb", "Learning Content": "#14b8a6", Compliance: "#fbbf24", "Access Control": "#a855f7", "Imports/Exports": "#fb7a3c", Other: "#a3a9b5" };
const SEV_PILL: Record<Severity, string> = { Low: "bg-[#e8f8ee] text-[#16a34a]", Medium: "bg-[#fff3d6] text-[#c2410c]", High: "bg-[#ffe4e6] text-[#e11d48]" };
const JOB_PILL: Record<ExportJob["status"], string> = { Completed: "bg-[#e8f8ee] text-[#16a34a]", Processing: "bg-[#fff3d6] text-[#c2410c]", Failed: "bg-[#ffe4e6] text-[#e11d48]" };
const FLAG_PILL: Record<FlagStatus, string> = { Open: "bg-[#ffe4e6] text-[#e11d48]", Investigating: "bg-[#fff3d6] text-[#c2410c]", Resolved: "bg-[#e8f8ee] text-[#16a34a]", Dismissed: "bg-slate-100 text-slate-500" };
const VERIFY_MS = VERIFY_WINDOW_DAYS * DAY_MS;

const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const fmtDate = (ms: number) => { const d = new Date(ms); return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`; };
const fmtTime = (ms: number) => { const d = new Date(ms); const h = d.getHours() % 12 || 12; return `${fmtDate(ms)} ${String(h).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")} ${d.getHours() < 12 ? "AM" : "PM"}`; };
const toInput = (ms: number) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const fromInput = (s: string, h = 6) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d, h).getTime(); };
const pct = (now: number, prev: number) => (prev ? Math.round(((now - prev) / prev) * 100) : 0);
function ago(ms: number) {
  const a = Math.max(0, AUDIT_NOW - ms);
  if (a < HOUR_MS) return "Just now";
  if (a < DAY_MS) return `${Math.floor(a / HOUR_MS)} hour${a >= 2 * HOUR_MS ? "s" : ""} ago`;
  const d = Math.floor(a / DAY_MS);
  return `${d} day${d > 1 ? "s" : ""} ago`;
}
const healthyAt = (d: RetentionDataset, t: number) => d.verifications.some((v) => v <= t && t - v <= VERIFY_MS);
const nextRunAfter = (s: ScheduledReport, from: number) => {
  const d = new Date(s.nextRun);
  while (d.getTime() <= from) {
    if (s.frequency === "Daily") d.setDate(d.getDate() + 1);
    else if (s.frequency === "Weekly") d.setDate(d.getDate() + 7);
    else d.setMonth(d.getMonth() + 1);
  }
  return d.getTime();
};

/* ---------------- file output ---------------- */

function download(content: string, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
const html = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
/** writes rows as CSV, an Excel workbook (HTML table) or a printable PDF view */
function writeFile(rows: string[][], base: string, format: ExportFormat, title: string) {
  if (format === "CSV") return download(rows.map((r) => r.map(esc).join(",")).join("\n"), `${base}.csv`, "text/csv;charset=utf-8");
  const table = `<table border="1" cellspacing="0" cellpadding="4"><thead><tr>${rows[0].map((c) => `<th>${html(c)}</th>`).join("")}</tr></thead><tbody>${rows.slice(1).map((r) => `<tr>${r.map((c) => `<td>${html(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  if (format === "XLSX") return download(`<html><head><meta charset="utf-8"></head><body>${table}</body></html>`, `${base}.xls`, "application/vnd.ms-excel");
  const w = window.open("", "_blank");
  if (!w) return download(rows.map((r) => r.map(esc).join(",")).join("\n"), `${base}.csv`, "text/csv;charset=utf-8");
  w.document.write(`<html><head><title>${html(title)}</title><style>body{font:12px sans-serif;padding:16px}table{border-collapse:collapse;width:100%}th{background:#eef4ff;text-align:left}td,th{border:1px solid #dbe3f0;padding:4px 6px}</style></head><body><h2>${html(title)}</h2><p>Generated ${html(fmtTime(AUDIT_NOW))} · ${rows.length - 1} rows</p>${table}</body></html>`);
  w.document.close();
  w.focus();
  w.print();
}
const eventRows = (l: AuditEvent[]) => [["Timestamp", "User", "Role", "Department", "Module", "Action", "Target", "Category", "Severity", "Status", "Evidence", "IP"], ...l.map((e) => [fmtTime(e.at), e.user, e.role, e.department, e.module, e.action, e.target, e.category, e.severity, e.status, e.evidence ? "Yes" : "No", e.ip])];
const flagRows = (l: FlaggedEvent[]) => [["Timestamp", "User", "Event", "Detail", "Department", "Severity", "Status", "Resolved", "Note"], ...l.map((f) => [fmtTime(f.at), f.actor, f.event, f.detail, f.department, f.severity, f.status, f.resolvedAt ? fmtTime(f.resolvedAt) : "", f.note ?? ""])];

type Modal =
  | { kind: "event"; id: string }
  | { kind: "export"; dataset?: string; format?: ExportFormat }
  | { kind: "jobs" }
  | { kind: "job"; id: string }
  | { kind: "flags"; tab?: "Open" | "All" }
  | { kind: "flag"; id: string }
  | { kind: "flagEvents"; ids: string[] }
  | { kind: "schedules" }
  | { kind: "schedule"; id?: string }
  | { kind: "retention"; which: "policy" | "consent" | "archive" | "review" | "datasets" }
  | { kind: "evidence" }
  | { kind: "categories" }
  | { kind: "share" }
  | null;

export function OrgAuditScreen() {
  const { user } = useSession();
  const actor = user.name || "HR-L&D Manager";
  const [stored, setStored, s1, re1] = usePlatformCollection<AuditEvent>("org.auditEvents");
  const [jobs, setJobs, s2, re2] = usePlatformCollection<ExportJob>("org.exportJobs");
  const [flags, setFlags, s3, re3] = usePlatformCollection<FlaggedEvent>("org.auditFlags");
  const [schedules, setSchedules, s4, re4] = usePlatformCollection<ScheduledReport>("org.auditSchedules");
  const [datasets, setDatasets, s5, re5] = usePlatformCollection<RetentionDataset>("org.retentionDatasets");
  const [settingsList, setSettingsList, s6, re6] = usePlatformCollection<RetentionSettings>("org.retentionSettings");
  const [shares, setShares, s7, re7] = usePlatformCollection<ComplianceShare>("org.complianceShares");
  const status = combineStatus(s1, s2, s3, s4, s5, s6, s7);

  const [range, setRange] = useState(RANGE_NAMES[0]);
  const [dept, setDept] = useState(ALL_DEPTS);
  const [cat, setCat] = useState(ALL_TYPES);
  const [role, setRole] = useState(ALL_ROLES);
  const [sev, setSev] = useState(ALL_SEVS);
  const [stat, setStat] = useState(ALL_STATUSES);
  const [search, setSearch] = useState("");
  const [asc, setAsc] = useState(false);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(8);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [menu, setMenu] = useState<string | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => setPage(1), [range, dept, cat, role, sev, stat, search, perPage, asc]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3800);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => !(e.target as HTMLElement).closest(`[data-menu="${menu}"]`) && setMenu(null);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  /* ---------------- derived ---------------- */

  const allEvents = useMemo(() => [...stored, ...getBaseAuditEvents()].sort((a, b) => b.at - a.at), [stored]);
  const r = RANGES[range];
  const hasFilters = range !== RANGE_NAMES[0] || dept !== ALL_DEPTS || cat !== ALL_TYPES || role !== ALL_ROLES || sev !== ALL_SEVS || stat !== ALL_STATUSES || !!search.trim();
  const resetFilters = () => { setRange(RANGE_NAMES[0]); setDept(ALL_DEPTS); setCat(ALL_TYPES); setRole(ALL_ROLES); setSev(ALL_SEVS); setStat(ALL_STATUSES); setSearch(""); };
  const q = search.trim().toLowerCase();
  const matchEvent = (e: AuditEvent, ignoreCat = false) =>
    (dept === ALL_DEPTS || e.department === dept) && (ignoreCat || cat === ALL_TYPES || e.category === cat) && (role === ALL_ROLES || e.role === role) && (sev === ALL_SEVS || e.severity === sev) && (stat === ALL_STATUSES || e.status === stat)
    && (!q || `${e.user} ${e.target} ${e.action} ${e.module} ${e.department} ${e.ip}`.toLowerCase().includes(q));
  const matchFlag = (f: FlaggedEvent) => (dept === ALL_DEPTS || f.department === dept) && (cat === ALL_TYPES || f.category === cat) && (role === ALL_ROLES || f.role === role) && (sev === ALL_SEVS || f.severity === sev) && (!q || `${f.actor} ${f.event} ${f.detail} ${f.department}`.toLowerCase().includes(q));

  const view = useMemo(() => {
    const scoped = allEvents.filter((e) => matchEvent(e, true));
    const cur = scoped.filter((e) => e.at >= r.a && e.at < r.b);
    const prev = scoped.filter((e) => e.at >= r.pa && e.at < r.pb);
    const inCat = (l: AuditEvent[]) => (cat === ALL_TYPES ? l : l.filter((e) => e.category === cat));
    const rows = inCat(cur);
    const prevRows = inCat(prev);
    return {
      rows: asc ? [...rows].reverse() : rows,
      count: rows.length, prevCount: prevRows.length,
      evidence: rows.filter((e) => e.evidence).length, prevEvidence: prevRows.filter((e) => e.evidence).length,
      cats: AUDIT_CATEGORIES.map((c) => ({ key: c, value: cur.filter((e) => e.category === c).length })),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allEvents, range, dept, cat, role, sev, stat, q, asc]);
  const catTotal = view.cats.reduce((s, c) => s + c.value, 0);

  const jobView = useMemo(() => {
    const cur = jobs.filter((j) => j.createdAt >= r.a && j.createdAt < r.b).sort((a, b) => b.createdAt - a.createdAt);
    return { cur, prev: jobs.filter((j) => j.createdAt >= r.pa && j.createdAt < r.pb).length };
  }, [jobs, r]);
  const flagView = useMemo(() => {
    const all = flags.filter(matchFlag);
    return { cur: all.filter((f) => f.at >= r.a && f.at < r.b).sort((a, b) => b.at - a.at), prev: all.filter((f) => f.at >= r.pa && f.at < r.pb).length, all: all.sort((a, b) => b.at - a.at) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flags, range, dept, cat, role, sev, q]);
  const monthAgo = AUDIT_NOW - 30 * DAY_MS;
  const health = datasets.length ? (datasets.filter((d) => healthyAt(d, Math.max(AUDIT_NOW, ...d.verifications))).length / datasets.length) * 100 : 0;
  const healthThen = datasets.length ? (datasets.filter((d) => healthyAt(d, monthAgo)).length / datasets.length) * 100 : 0;
  const settings = settingsList[0];

  const totalPages = Math.max(1, Math.ceil(view.rows.length / perPage));
  const safePage = Math.min(page, totalPages);
  const pageRows = view.rows.slice((safePage - 1) * perPage, safePage * perPage);
  const filterSummary = [range, dept !== ALL_DEPTS && dept, cat !== ALL_TYPES && cat, role !== ALL_ROLES && role, sev !== ALL_SEVS && `${sev} severity`, stat !== ALL_STATUSES && stat, q && `“${search.trim()}”`].filter(Boolean).join(" · ");

  /* ---------------- mutations ---------------- */

  const stamp = () => Math.max(AUDIT_NOW, ...stored.map((e) => e.at), ...jobs.map((j) => j.createdAt), ...flags.map((f) => f.resolvedAt ?? f.at)) + 60_000;
  const audit = (module: string, action: string, target: string, category: AuditCategory, t: number, severity: Severity = "Low") =>
    setStored((l) => [{ id: uid("ae"), at: t, user: actor, role: "HR Admin", department: "HR", module, action, target, category, severity, status: "Success", evidence: category === "Compliance", ip: "10.12.4.21" }, ...l]);
  const runExport = (rows: string[][], base: string, format: ExportFormat, title: string, scope: string) => {
    if (rows.length < 2) return setToast("Nothing to export with these filters.");
    const t = stamp();
    writeFile(rows, base, format, title);
    setJobs((l) => [{ id: uid("ej"), fileName: base, format, initiatedBy: actor, status: "Completed", createdAt: t, rows: rows.length - 1, scope }, ...l]);
    audit("Reports", "Report Exported", `${base}.${format === "XLSX" ? "xls" : format.toLowerCase()}`, "Imports/Exports", t);
    setToast(`${base} exported as ${format} — ${(rows.length - 1).toLocaleString("en-US")} rows.`);
  };
  const exportEvents = (format: ExportFormat, list = view.rows) => runExport(eventRows(list), `audit-log-${toInput(AUDIT_NOW)}`, format, "Audit log", filterSummary);
  const raiseFlags = (events: AuditEvent[], reason: string) => {
    const t = stamp();
    setFlags((l) => [...events.map((e, i) => ({ id: uid("fe"), at: t + i, actor: e.user, event: reason, detail: `${e.action} · ${e.target} (${fmtTime(e.at)})`, department: e.department, category: e.category, role: e.role, severity: (e.severity === "Low" ? "Medium" : e.severity) as Severity, status: "Open" as FlagStatus, resolvedAt: null, note: null })), ...l]);
    audit("Audit", "Event Flagged", `${events.length} event${events.length > 1 ? "s" : ""}`, "Other", t, "Medium");
    setSelected(new Set());
    setToast(`${events.length} event${events.length > 1 ? "s" : ""} flagged for review.`);
  };
  const setFlagStatus = (f: FlaggedEvent, next: FlagStatus, note?: string) => {
    const t = stamp();
    setFlags((l) => l.map((x) => (x.id === f.id ? { ...x, status: next, resolvedAt: next === "Resolved" || next === "Dismissed" ? t : null, note: note ?? x.note } : x)));
    audit("Audit", `Flag ${next}`, f.event, "Other", t);
    setToast(`“${f.event}” marked ${next.toLowerCase()}.`);
  };
  const runSchedule = (s: ScheduledReport) => {
    const t = stamp();
    const failed = false;
    setJobs((l) => [{ id: uid("ej"), fileName: `${s.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${toInput(AUDIT_NOW)}`, format: s.format, initiatedBy: actor, status: failed ? "Failed" : "Completed", createdAt: t, rows: view.count, scope: `Scheduled report · sent to ${s.recipients}` }, ...l]);
    setSchedules((l) => l.map((x) => (x.id === s.id ? { ...x, lastRun: t } : x)));
    audit("Reports", "Scheduled Report Run", s.name, "Imports/Exports", t);
    setToast(`${s.name} generated and sent to ${s.recipients}.`);
  };
  const saveSchedule = (s: Omit<ScheduledReport, "id" | "createdAt" | "lastRun">, id?: string) => {
    const t = stamp();
    if (id) setSchedules((l) => l.map((x) => (x.id === id ? { ...x, ...s } : x)));
    else setSchedules((l) => [...l, { ...s, id: uid("sr"), createdAt: t, lastRun: null }]);
    audit("Reports", id ? "Schedule Updated" : "Schedule Created", s.name, "Other", t);
    setToast(id ? `${s.name} updated.` : `${s.name} scheduled — next run ${fmtDate(s.nextRun)}.`);
  };
  const toggleSchedule = (s: ScheduledReport) => {
    const t = stamp();
    const next = s.status === "Active" ? "Paused" : "Active";
    setSchedules((l) => l.map((x) => (x.id === s.id ? { ...x, status: next, nextRun: next === "Active" ? nextRunAfter(x, AUDIT_NOW) : x.nextRun } : x)));
    audit("Reports", next === "Active" ? "Schedule Resumed" : "Schedule Paused", s.name, "Other", t);
    setToast(`${s.name} ${next === "Active" ? "resumed" : "paused"}.`);
  };
  const verify = (ids: string[]) => {
    const t = stamp();
    setDatasets((l) => l.map((d) => (ids.includes(d.id) ? { ...d, verifications: [...d.verifications, t] } : d)));
    audit("Compliance", "Retention Verified", `${ids.length} data set${ids.length > 1 ? "s" : ""}`, "Compliance", t);
    setToast(`Retention verified for ${ids.length} data set${ids.length > 1 ? "s" : ""}.`);
  };
  const updateSettings = (patch: Partial<RetentionSettings>, action: string, target: string) => {
    const t = stamp();
    setSettingsList((l) => l.map((x) => (x.id === "retention" ? { ...x, ...Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, v === -1 ? t : v])) } : x)));
    audit("Compliance", action, target, "Compliance", t);
  };

  const shell = (children: ReactNode) => (
    <AppShell screenLabel="Screen 24" sidebarFooter={FOOTER} showHeaderTitle={false} searchPlaceholder="Search for employees, courses, trainers, or anything...">
      {children}
    </AppShell>
  );
  if (status !== "ready" || !settings) return shell(<PlatformDataState status={status === "ready" ? "loading" : status} onRetry={() => { void re1(); void re2(); void re3(); void re4(); void re5(); void re6(); void re7(); }} />);

  const selectedEvents = view.rows.filter((e) => selected.has(e.id));
  const consentOk = AUDIT_NOW - settings.consentCheckedAt <= 7 * DAY_MS || settings.consentCheckedAt > AUDIT_NOW;
  const archiveOk = AUDIT_NOW - settings.archiveSyncedAt <= DAY_MS || settings.archiveSyncedAt > AUDIT_NOW;
  const reviewDays = Math.ceil((settings.policyReviewDue - AUDIT_NOW) / DAY_MS);

  return shell(
    <>
      <QuoteHero
        breadcrumb="Organization Admin / HR-L&D — Screen 24"
        title="Audit Reports & Exports"
        description="Review audit logs, content actions, employee activity, compliance evidence, and export reports in CSV, PDF, or XLSX."
        stats={[
          { icon: <Building2 className="h-4 w-4" />, label: "Acme Corp" },
          { icon: <Users className="h-4 w-4" />, label: "860 employees", href: "/employees" },
          { icon: <LayoutGrid className="h-4 w-4" />, label: "12 departments", href: "/departments" },
          { icon: <CalendarDays className="h-4 w-4" />, label: "A more skilled tomorrow, together." },
        ]}
        tagline={"Invest in\nPeople Today\nBuild a Stronger\nTomorrow"}
        backdrop="alpine"
      />
      <SectionTabs group="reports" />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi icon={<FileText className="h-8 w-8 text-[#2563eb]" strokeWidth={2} />} label="Total Audit Events" value={view.count.toLocaleString("en-US")} trend={pct(view.count, view.prevCount)} period={r.prev} onClick={() => document.getElementById("audit-log")?.scrollIntoView({ behavior: "smooth" })} />
        <Kpi icon={<Download className="h-8 w-8 text-[#2563eb]" strokeWidth={2.4} />} label="Export Jobs This Month" value={String(jobView.cur.length)} trend={pct(jobView.cur.length, jobView.prev)} period={r.prev} onClick={() => setModal({ kind: "jobs" })} />
        <Kpi icon={<AlertTriangle className="h-8 w-8 fill-[#ef4444] text-white" />} label="Flagged Activities" value={String(flagView.cur.length)} trend={pct(flagView.cur.length, flagView.prev)} period={r.prev} badUp onClick={() => setModal({ kind: "flags", tab: "All" })} />
        <Kpi icon={<ShieldCheck className="h-8 w-8 fill-[#2563eb] text-white" />} label="Compliance Evidence Records" value={view.evidence.toLocaleString("en-US")} trend={pct(view.evidence, view.prevEvidence)} period={r.prev} onClick={() => setModal({ kind: "evidence" })} />
        <Kpi icon={<CalendarClock className="h-8 w-8 text-[#2563eb]" strokeWidth={2.2} />} label="Scheduled Reports" value={String(schedules.length)} trend={pct(schedules.length, schedules.filter((s) => s.createdAt <= monthAgo).length)} period="last month" onClick={() => setModal({ kind: "schedules" })} />
        <Kpi icon={<HeartPulse className="h-8 w-8 fill-[#14b8a6] text-white" />} label="Data Retention Health" value={`${Math.round(health)}%`} trend={Math.round(health) - Math.round(healthThen)} period="last month" points onClick={() => setModal({ kind: "retention", which: "datasets" })} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_370px]">
        <div className="flex min-w-0 flex-col gap-4">
          {/* DIRECTORY */}
          <section id="audit-log" className="min-w-0 scroll-mt-4 rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="flex flex-col gap-2.5 p-4 pb-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-[17px] font-bold text-[#0f2a6b]">Audit Log Directory</h2>
                  <p className="text-[12px] text-[#3b5998]">Search and filter audit logs across all modules and activities.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => exportEvents("CSV")} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1a5cff] px-3.5 text-[12px] font-semibold text-white hover:bg-[#1450e6]"><FileSpreadsheet className="h-4 w-4" />Export CSV</button>
                  <button type="button" onClick={() => exportEvents("PDF")} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#bcd0f7] bg-[#f3f7ff] px-3.5 text-[12px] font-semibold text-[#1a3a8a] hover:bg-[#e8f0ff]"><FileDown className="h-4 w-4" />Export PDF</button>
                  <button type="button" onClick={() => setModal({ kind: "schedule" })} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#bcd0f7] bg-[#f3f7ff] px-3.5 text-[12px] font-semibold text-[#1a3a8a] hover:bg-[#e8f0ff]"><CalendarClock className="h-4 w-4" />Schedule Export</button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a5cff]" />
                  <select value={range} onChange={(e) => setRange(e.target.value)} aria-label="Date range" className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-7 pr-6 text-[11.5px] font-medium text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none">{RANGE_NAMES.map((n) => <option key={n}>{n}</option>)}</select>
                  <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                </div>
                <Select value={dept} onChange={setDept} options={[ALL_DEPTS, ...AUDIT_DEPARTMENTS]} label="Department" className="[&_select]:text-[11.5px]" />
                <Select value={cat} onChange={setCat} options={[ALL_TYPES, ...AUDIT_CATEGORIES]} label="Event type" className="[&_select]:text-[11.5px]" />
                <Select value={role} onChange={setRole} options={[ALL_ROLES, ...USER_ROLES]} label="User role" className="[&_select]:text-[11.5px]" />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-[200px] flex-1 lg:max-w-[296px]">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a5cff]" strokeWidth={2.4} />
                  <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search audit logs..." className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-2 text-[12px] placeholder:text-slate-500 focus:border-[#1a5cff] focus:outline-none" />
                </div>
                <Select value={sev} onChange={setSev} options={[ALL_SEVS, ...SEVERITIES]} label="Severity" className="w-[138px] [&_select]:text-[11.5px]" />
                <Select value={stat} onChange={setStat} options={[ALL_STATUSES, ...EVENT_STATUSES]} label="Status" className="w-[128px] [&_select]:text-[11.5px]" />
                {hasFilters && <button type="button" onClick={resetFilters} className="h-9 rounded-lg bg-[#eef4ff] px-3 text-[12px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Reset</button>}
              </div>
              {selectedEvents.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg bg-[#f5f8ff] px-3 py-2 text-[12px]">
                  <span className="font-semibold text-[#0f1b3d]">{selectedEvents.length} selected</span>
                  <Small onClick={() => exportEvents("CSV", selectedEvents)} icon={<Download className="h-3.5 w-3.5" />}>Export</Small>
                  <Small onClick={() => setModal({ kind: "flagEvents", ids: selectedEvents.map((e) => e.id) })} icon={<Flag className="h-3.5 w-3.5" />}>Flag for review</Small>
                  <button type="button" onClick={() => setSelected(new Set())} className="ml-auto text-slate-500 hover:text-slate-700">Clear</button>
                </div>
              )}
            </div>
            <div className="mx-4 overflow-x-auto rounded-lg border border-[#e3eaf5]">
              <table className="w-full min-w-[680px] text-[10.5px]">
                <thead>
                  <tr className="whitespace-nowrap bg-[#eef4ff] text-left text-[11px] font-semibold text-[#0f2a6b]">
                    <th className="w-7 py-2.5 pl-3"><input type="checkbox" aria-label="Select page" className="h-3.5 w-3.5 accent-[#1a5cff]" checked={pageRows.length > 0 && pageRows.every((e) => selected.has(e.id))} onChange={() => { const all = pageRows.every((e) => selected.has(e.id)); setSelected((p) => { const n = new Set(p); pageRows.forEach((e) => (all ? n.delete(e.id) : n.add(e.id))); return n; }); }} /></th>
                    <th className="px-1 py-2.5"><button type="button" onClick={() => setAsc((a) => !a)} className="inline-flex items-center gap-0.5 hover:text-[#1a5cff]">Timestamp {asc ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}</button></th>
                    <th className="px-1 py-2.5">User</th>
                    <th className="px-1 py-2.5">Department</th>
                    <th className="px-1 py-2.5">Module</th>
                    <th className="px-1 py-2.5">Action</th>
                    <th className="px-1 py-2.5">Target</th>
                    <th className="px-1 py-2.5 text-center">Severity</th>
                    <th className="px-1 py-2.5 text-center">Status</th>
                    <th className="px-1 py-2.5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8eef7] text-[#1e3a6e]">
                  {pageRows.map((e) => (
                    <tr key={e.id} className={cn("hover:bg-[#f8fbff]", selected.has(e.id) && "bg-[#f5f8ff]")}>
                      <td className="py-1.5 pl-3"><input type="checkbox" aria-label={`Select event ${e.id}`} className="h-3.5 w-3.5 accent-[#1a5cff]" checked={selected.has(e.id)} onChange={() => setSelected((p) => { const n = new Set(p); if (n.has(e.id)) n.delete(e.id); else n.add(e.id); return n; })} /></td>
                      <td className="whitespace-nowrap px-1 py-1.5"><button type="button" onClick={() => setModal({ kind: "event", id: e.id })} className="hover:text-[#1a5cff]">{fmtTime(e.at)}</button></td>
                      <td className="px-1 py-1.5"><button type="button" onClick={() => setSearch(e.user)} className="flex items-center gap-1.5 text-left leading-tight hover:text-[#1a5cff]">{e.role === "System" ? <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-slate-100"><Server className="h-3 w-3 text-slate-500" /></span> : <PersonAvatar name={e.user} url={AUDIT_PHOTOS[e.user]} size={22} />}{e.user}</button></td>
                      <td className="px-1 py-1.5"><button type="button" onClick={() => setDept(e.department)} className="text-left leading-tight hover:text-[#1a5cff]">{e.department}</button></td>
                      <td className="px-1 py-1.5 leading-tight">{e.module}</td>
                      <td className="px-1 py-1.5 leading-tight">{e.action}</td>
                      <td className="max-w-[104px] truncate px-1 py-1.5" title={e.target}>{e.target}</td>
                      <td className="px-1 py-1.5 text-center"><button type="button" onClick={() => setSev((s) => (s === e.severity ? ALL_SEVS : e.severity))} className={cn("rounded px-2 py-0.5 text-[10.5px] font-medium", SEV_PILL[e.severity])}>{e.severity}</button></td>
                      <td className="px-1 py-1.5 text-center"><button type="button" onClick={() => setStat((s) => (s === e.status ? ALL_STATUSES : e.status))} className={cn("rounded px-2 py-0.5 text-[10.5px] font-medium", e.status === "Success" ? "bg-[#e8f8ee] text-[#16a34a]" : "bg-[#ffe4e6] text-[#e11d48]")}>{e.status}</button></td>
                      <td className="px-1 py-1.5 text-center">
                        <div className="relative inline-block" data-menu={e.id}>
                          <button type="button" aria-label={`Actions for event ${e.id}`} onClick={() => setMenu((m) => (m === e.id ? null : e.id))} className="rounded-md p-1 text-[#1a5cff] hover:bg-[#eef4ff]"><MoreHorizontal className="h-5 w-5" strokeWidth={2.6} /></button>
                          {menu === e.id && (
                            <div role="menu" className="absolute right-0 top-7 z-30 w-48 overflow-hidden rounded-xl border border-slate-100 bg-white py-1 text-left shadow-lg">
                              <MenuItem icon={<Eye className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "event", id: e.id }); }}>View details</MenuItem>
                              <MenuItem icon={<User className="h-4 w-4" />} onClick={() => { setMenu(null); setSearch(e.user); }}>All activity by {e.user.split(" ")[0]}</MenuItem>
                              <MenuItem icon={<Flag className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "flagEvents", ids: [e.id] }); }}>Flag for review</MenuItem>
                              <MenuItem icon={<Download className="h-4 w-4" />} onClick={() => { setMenu(null); exportEvents("CSV", [e]); }}>Export event</MenuItem>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!pageRows.length && <tr><td colSpan={10} className="px-4 py-10 text-center text-[12.5px] text-slate-500">No audit events match these filters. <button type="button" onClick={resetFilters} className="font-semibold text-[#1a5cff] hover:underline">Reset filters</button></td></tr>}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[12px] text-[#3b5998]">
              <span>Showing {view.rows.length ? (safePage - 1) * perPage + 1 : 0} - {Math.min(safePage * perPage, view.rows.length)} of {view.rows.length.toLocaleString("en-US")} event{view.rows.length === 1 ? "" : "s"}</span>
              <Pages page={safePage} total={totalPages} onChange={setPage} edges />
              <Select value={`${perPage} per page`} onChange={(v) => setPerPage(Number(v.split(" ")[0]))} options={["8 per page", "10 per page", "25 per page", "50 per page"]} label="Rows per page" className="w-[110px] [&_select]:text-[11.5px]" />
            </div>
          </section>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
            <Card title="Scheduled Reports" sub="Automate and manage your recurring exports and reports." action="View All" onAction={() => setModal({ kind: "schedules" })}>
              <div className="overflow-x-auto rounded-lg border border-[#e3eaf5]">
                <table className="w-full min-w-[400px] text-[10px]">
                  <thead><tr className="bg-[#eef4ff] text-left text-[10.5px] font-semibold text-[#0f2a6b]"><th className="px-2 py-2">Report Name</th><th className="px-1 py-2">Frequency</th><th className="px-1 py-2">Next Run</th><th className="px-1 py-2">Format</th><th className="px-1 py-2">Recipient Group</th><th className="px-1 py-2 text-center">Status</th></tr></thead>
                  <tbody className="divide-y divide-[#e8eef7] text-[#1e3a6e]">
                    {schedules.slice(0, 6).map((s) => (
                      <tr key={s.id} onClick={() => setModal({ kind: "schedule", id: s.id })} className="cursor-pointer hover:bg-[#f8fbff]">
                        <td className="px-2 py-1.5">{s.name}</td><td className="px-1 py-1.5">{s.frequency}</td><td className="whitespace-nowrap px-1 py-1.5">{fmtDate(s.nextRun)}</td><td className="px-1 py-1.5">{s.format}</td><td className="px-1 py-1.5">{s.recipients}</td>
                        <td className="px-1 py-1.5 text-center"><button type="button" onClick={(ev) => { ev.stopPropagation(); toggleSchedule(s); }} title={s.status === "Active" ? "Pause" : "Resume"} className={cn("rounded px-2 py-0.5 text-[10.5px] font-medium", s.status === "Active" ? "bg-[#e8f8ee] text-[#16a34a]" : "bg-[#fff3d6] text-[#c2410c]")}>{s.status}</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
            <Card title="Retention & Compliance Snapshot">
              <div className="flex flex-col gap-2">
                <SnapRow icon={<Database className="h-5 w-5 text-white" />} tone="bg-[#16a34a]" title={`${settings.auditYears}-year retention policy`} sub={`Audit logs retained for ${settings.auditYears} years`} pill="Active" pillCls="bg-[#e8f8ee] text-[#16a34a]" onClick={() => setModal({ kind: "retention", which: "policy" })} />
                <SnapRow icon={<ShieldCheck className="h-5 w-5 text-white" />} tone="bg-[#16a34a]" title="Consent logs" sub={consentOk ? "User consent records up to date" : `Last checked ${fmtDate(settings.consentCheckedAt)}`} pill={consentOk ? "Complete" : "Check due"} pillCls={consentOk ? "bg-[#e8f8ee] text-[#16a34a]" : "bg-[#fff3d6] text-[#c2410c]"} onClick={() => setModal({ kind: "retention", which: "consent" })} />
                <SnapRow icon={<Cloud className="h-5 w-5 fill-white text-white" />} tone="bg-[#2563eb]" title="Certificate archive" sub={archiveOk ? "All certificates backed up" : `Last synced ${fmtDate(settings.archiveSyncedAt)}`} pill={archiveOk ? "Synced" : "Stale"} pillCls={archiveOk ? "bg-[#e6efff] text-[#1a5cff]" : "bg-[#fff3d6] text-[#c2410c]"} onClick={() => setModal({ kind: "retention", which: "archive" })} />
                <SnapRow icon={<Timer className="h-5 w-5 text-white" />} tone="bg-[#fb923c]" title="Policy review due" sub={`Next review: ${fmtDate(settings.policyReviewDue)}`} pill={reviewDays < 0 ? `${-reviewDays} days overdue` : `In ${reviewDays} days`} pillCls={reviewDays <= 14 ? "bg-[#fff3d6] text-[#c2410c]" : "bg-[#e8f8ee] text-[#16a34a]"} onClick={() => setModal({ kind: "retention", which: "review" })} />
              </div>
            </Card>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="flex min-w-0 flex-col gap-4">
          <Card title="Audit Category Distribution" action="View Details" onAction={() => setModal({ kind: "categories" })}>
            <div className="flex items-center gap-3">
              <Donut rows={view.cats} total={catTotal} active={cat === ALL_TYPES ? null : cat} onSelect={(c) => setCat((x) => (x === c ? ALL_TYPES : c))} />
              <ul className="min-w-0 flex-1 space-y-1">
                {view.cats.map((c) => (
                  <li key={c.key}>
                    <button type="button" onClick={() => setCat((x) => (x === c.key ? ALL_TYPES : c.key))} className={cn("flex w-full items-center justify-between gap-1 rounded px-1 py-[3px] text-[11px] hover:bg-slate-50", cat === c.key && "bg-[#eef4ff]", cat !== ALL_TYPES && cat !== c.key && "opacity-45")}>
                      <span className="flex min-w-0 items-center gap-2 truncate text-[#1e3a6e]"><span className="h-3 w-3 flex-none rounded-full" style={{ background: CAT_COLOR[c.key] }} />{c.key}</span>
                      <span className="whitespace-nowrap font-bold text-[#1d40d8]">{catTotal ? Math.round((c.value / catTotal) * 100) : 0}% ({c.value.toLocaleString("en-US")})</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </Card>

          <Card title="Recent Export Jobs" action="View All" onAction={() => setModal({ kind: "jobs" })}>
            <MiniTable head={["File Name", "Format", "Initiated By", "Status", "Time"]} cols="grid-cols-[minmax(0,1.5fr)_44px_minmax(0,1fr)_74px_62px]" empty="No export jobs in this period.">
              {jobView.cur.slice(0, 5).map((j) => (
                <button key={j.id} type="button" onClick={() => setModal({ kind: "job", id: j.id })} className="grid w-full grid-cols-[minmax(0,1.5fr)_44px_minmax(0,1fr)_74px_62px] items-center gap-1 px-2 py-1.5 text-left text-[10.5px] text-[#1e3a6e] hover:bg-[#f8fbff]">
                  <span className="truncate">{j.fileName}</span><span>{j.format}</span><span className="truncate">{j.initiatedBy}</span>
                  <span><span className={cn("rounded px-1.5 py-0.5 text-[10px] font-medium", JOB_PILL[j.status])}>{j.status}</span></span><span className="text-right text-[10px] text-[#3b5998]">{ago(j.createdAt)}</span>
                </button>
              ))}
            </MiniTable>
          </Card>

          <Card title="Flagged Events" action="View All" onAction={() => setModal({ kind: "flags", tab: "All" })}>
            <MiniTable head={["Timestamp", "User", "Event", "Severity"]} cols="grid-cols-[112px_minmax(0,0.9fr)_minmax(0,1.3fr)_58px]" empty="No flagged events for these filters.">
              {flagView.cur.slice(0, 5).map((f) => (
                <button key={f.id} type="button" onClick={() => setModal({ kind: "flag", id: f.id })} className="grid w-full grid-cols-[112px_minmax(0,0.9fr)_minmax(0,1.3fr)_58px] items-center gap-1 px-2 py-1.5 text-left text-[10.5px] text-[#1e3a6e] hover:bg-[#f8fbff]">
                  <span className="whitespace-nowrap">{fmtTime(f.at)}</span><span className="truncate">{f.actor}</span><span className="truncate">{f.event}</span>
                  <span className="text-center"><span className={cn("rounded px-1.5 py-0.5 text-[10px] font-medium", SEV_PILL[f.severity])}>{f.severity}</span></span>
                </button>
              ))}
            </MiniTable>
          </Card>

          <Card title="Quick Actions">
            <div className="grid grid-cols-2 gap-2">
              <QuickTile icon={<Plus className="h-7 w-7 rounded-full bg-[#16a34a] p-1 text-white" strokeWidth={3} />} title="Create Export" sub="Generate a custom report in CSV, PDF, or XLSX" onClick={() => setModal({ kind: "export" })} />
              <QuickTile icon={<Download className="h-7 w-7 rounded-full bg-[#2563eb] p-1.5 text-white" strokeWidth={2.6} />} title="Download Audit Pack" sub="Get complete audit data for compliance review" onClick={() => {
                const evidence = view.rows.filter((e) => e.evidence);
                const sections = [["# Compliance evidence", `${evidence.length} records`], ...eventRows(evidence), [""], ["# Flagged events", `${flagView.cur.length} records`], ...flagRows(flagView.cur), [""], ["# Retention data sets"], ["Data set", "Owner", "Retention (years)", "Records", "Last verified", "Healthy"], ...datasets.map((d) => [d.name, d.owner, String(d.retentionYears), String(d.records), d.verifications.length ? fmtDate(d.verifications[d.verifications.length - 1]) : "", healthyAt(d, Math.max(AUDIT_NOW, ...d.verifications)) ? "Yes" : "No"])];
                runExport(sections, `audit-pack-${toInput(AUDIT_NOW)}`, "CSV", "Audit pack", `Audit pack · ${filterSummary}`);
              }} />
              <QuickTile icon={<Share2 className="h-7 w-7 rounded-full bg-[#a855f7] p-1.5 text-white" />} title="Share Compliance Report" sub="Share with internal or external stakeholders" onClick={() => setModal({ kind: "share" })} />
              <QuickTile icon={<AlertTriangle className="h-7 w-7 fill-[#ef4444] text-white" />} title="Review Flagged Events" sub="Investigate and resolve suspicious activities" onClick={() => setModal({ kind: "flags", tab: "Open" })} badge={flags.filter((f) => f.status === "Open" || f.status === "Investigating").length} />
            </div>
          </Card>
        </div>
      </div>

      {/* ---------------- modals ---------------- */}

      {modal?.kind === "event" && (() => {
        const e = allEvents.find((x) => x.id === modal.id);
        if (!e) return null;
        return (
          <ModalShell title={`${e.action} · ${e.target}`} subtitle={`${fmtTime(e.at)} · ${e.category}`} onClose={() => setModal(null)}>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <Detail label="User" value={`${e.user} (${e.role})`} /><Detail label="Department" value={e.department} />
              <Detail label="Module" value={e.module} /><Detail label="Severity / status" value={`${e.severity} · ${e.status}`} />
              <Detail label="IP address" value={e.ip} /><Detail label="Compliance evidence" value={e.evidence ? "Yes" : "No"} />
              <Detail label="Event ID" value={e.id} />
            </dl>
            <Footer>
              <Small onClick={() => { setSearch(e.user); setModal(null); }} icon={<User className="h-3.5 w-3.5" />}>User activity</Small>
              <Small onClick={() => exportEvents("CSV", [e])} icon={<Download className="h-3.5 w-3.5" />}>Export</Small>
              <PrimaryButton onClick={() => setModal({ kind: "flagEvents", ids: [e.id] })}><Flag className="h-3.5 w-3.5" />Flag for review</PrimaryButton>
            </Footer>
          </ModalShell>
        );
      })()}

      {modal?.kind === "flagEvents" && <FlagForm count={modal.ids.length} onClose={() => setModal(null)} onSave={(reason) => { raiseFlags(allEvents.filter((e) => modal.ids.includes(e.id)), reason); setModal(null); }} />}

      {modal?.kind === "export" && (
        <ExportForm summary={filterSummary} counts={{ events: view.count, evidence: view.evidence, flags: flagView.cur.length, jobs: jobView.cur.length, schedules: schedules.length }} onClose={() => setModal(null)}
          onRun={(dataset, format, name) => {
            const rows = dataset === "events" ? eventRows(view.rows) : dataset === "evidence" ? eventRows(view.rows.filter((e) => e.evidence)) : dataset === "flags" ? flagRows(flagView.cur)
              : dataset === "jobs" ? [["File", "Format", "Initiated by", "Status", "Created", "Rows", "Scope"], ...jobView.cur.map((j) => [j.fileName, j.format, j.initiatedBy, j.status, fmtTime(j.createdAt), String(j.rows), j.scope])]
                : [["Report", "Frequency", "Next run", "Format", "Recipients", "Status", "Last run"], ...schedules.map((s) => [s.name, s.frequency, fmtDate(s.nextRun), s.format, s.recipients, s.status, s.lastRun ? fmtTime(s.lastRun) : ""])];
            runExport(rows, name, format, name, `${dataset} · ${filterSummary}`);
            setModal(null);
          }} />
      )}

      {modal?.kind === "jobs" && <JobList jobs={[...jobs].sort((a, b) => b.createdAt - a.createdAt)} onOpen={(id) => setModal({ kind: "job", id })} onClose={() => setModal(null)} />}

      {modal?.kind === "job" && (() => {
        const j = jobs.find((x) => x.id === modal.id);
        if (!j) return null;
        const finish = (ok: boolean) => { setJobs((l) => l.map((x) => (x.id === j.id ? { ...x, status: ok ? "Completed" : "Failed", rows: ok ? (x.rows || view.count) : 0 } : x))); };
        return (
          <ModalShell title={`${j.fileName}.${j.format === "XLSX" ? "xlsx" : j.format.toLowerCase()}`} subtitle={`${j.format} · by ${j.initiatedBy}`} onClose={() => setModal(null)}>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <Detail label="Status" value={j.status} /><Detail label="Created" value={`${fmtTime(j.createdAt)} (${ago(j.createdAt)})`} />
              <Detail label="Rows" value={j.rows ? j.rows.toLocaleString("en-US") : "—"} /><Detail label="Scope" value={j.scope} />
            </dl>
            <Footer>
              <button type="button" onClick={() => { setJobs((l) => l.filter((x) => x.id !== j.id)); setModal(null); setToast(`${j.fileName} removed from history.`); }} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" />Delete</button>
              {j.status === "Processing" && <PrimaryButton onClick={() => { finish(true); setToast(`${j.fileName} finished processing.`); }}><RefreshCw className="h-3.5 w-3.5" />Check status</PrimaryButton>}
              {j.status === "Failed" && <PrimaryButton onClick={() => { setJobs((l) => l.map((x) => (x.id === j.id ? { ...x, status: "Processing" } : x))); setToast(`Retrying ${j.fileName}…`); setTimeout(() => { finish(true); setToast(`${j.fileName} completed on retry.`); }, 1500); }}><RefreshCw className="h-3.5 w-3.5" />Retry</PrimaryButton>}
              {j.status === "Completed" && <PrimaryButton onClick={() => { exportEvents(j.format); setModal(null); }}><Download className="h-3.5 w-3.5" />Download again (current filters)</PrimaryButton>}
            </Footer>
          </ModalShell>
        );
      })()}

      {modal?.kind === "flags" && <FlagList flags={flagView.all} initial={modal.tab ?? "All"} onOpen={(id) => setModal({ kind: "flag", id })} onExport={(l) => runExport(flagRows(l), "flagged-events", "CSV", "Flagged events", filterSummary)} onClose={() => setModal(null)} />}

      {modal?.kind === "flag" && (() => {
        const f = flags.find((x) => x.id === modal.id);
        if (!f) return null;
        return <FlagModal f={f} onClose={() => setModal(null)} onStatus={(s, note) => { setFlagStatus(f, s, note); setModal(null); }} onRelated={() => { setSearch(f.actor.split(" ")[0]); setRange("Last 30 days"); setModal(null); }} />;
      })()}

      {modal?.kind === "schedules" && (
        <ModalShell title="Scheduled reports" subtitle={`${schedules.filter((s) => s.status === "Active").length} active · ${schedules.filter((s) => s.status === "Paused").length} paused`} onClose={() => setModal(null)}>
          <ul className="max-h-[56vh] divide-y divide-slate-100 overflow-y-auto">
            {schedules.map((s) => (
              <li key={s.id} className="flex items-center gap-2 py-2 text-[12px]">
                <button type="button" onClick={() => setModal({ kind: "schedule", id: s.id })} className="min-w-0 flex-1 text-left"><span className="block truncate font-semibold text-[#0f2a6b]">{s.name}</span><span className="block truncate text-[11px] text-slate-500">{s.frequency} · {s.format} · {s.recipients} · next {fmtDate(s.nextRun)}{s.lastRun ? ` · last ${fmtDate(s.lastRun)}` : ""}</span></button>
                <button type="button" onClick={() => runSchedule(s)} className="rounded-md bg-[#eef4ff] px-2 py-1 text-[11px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Run now</button>
                <button type="button" onClick={() => toggleSchedule(s)} aria-label={s.status === "Active" ? `Pause ${s.name}` : `Resume ${s.name}`} className="rounded-md border border-slate-200 p-1 text-slate-600 hover:bg-slate-50">{s.status === "Active" ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}</button>
              </li>
            ))}
          </ul>
          <Footer><PrimaryButton onClick={() => setModal({ kind: "schedule" })}><Plus className="h-3.5 w-3.5" />New schedule</PrimaryButton></Footer>
        </ModalShell>
      )}

      {modal?.kind === "schedule" && (
        <ScheduleForm schedule={schedules.find((s) => s.id === modal.id)} defaultName={hasFilters ? `Audit log — ${filterSummary}` : "Audit log export"} onClose={() => setModal(null)}
          onSave={(s) => { saveSchedule(s, modal.id); setModal(null); }}
          onRun={modal.id ? () => { runSchedule(schedules.find((x) => x.id === modal.id)!); setModal(null); } : undefined}
          onDelete={modal.id ? () => { const s = schedules.find((x) => x.id === modal.id)!; setSchedules((l) => l.filter((x) => x.id !== s.id)); audit("Reports", "Schedule Deleted", s.name, "Other", stamp()); setToast(`${s.name} deleted.`); setModal(null); } : undefined} />
      )}

      {modal?.kind === "retention" && modal.which === "datasets" && (
        <ModalShell title="Data retention health" subtitle={`Each data set must be verified every ${VERIFY_WINDOW_DAYS} days · ${Math.round(health)}% healthy`} onClose={() => setModal(null)}>
          <ul className="max-h-[54vh] divide-y divide-slate-100 overflow-y-auto">
            {[...datasets].sort((a, b) => Number(healthyAt(a, Math.max(AUDIT_NOW, ...a.verifications))) - Number(healthyAt(b, Math.max(AUDIT_NOW, ...b.verifications)))).map((d) => {
              const ok = healthyAt(d, Math.max(AUDIT_NOW, ...d.verifications));
              const last = d.verifications[d.verifications.length - 1];
              return (
                <li key={d.id} className="flex items-center gap-2 py-1.5 text-[12px]">
                  <span className={cn("h-2.5 w-2.5 flex-none rounded-full", ok ? "bg-emerald-500" : "bg-rose-500")} />
                  <span className="min-w-0 flex-1"><span className="block truncate font-medium text-[#0f2a6b]">{d.name}</span><span className="block truncate text-[11px] text-slate-500">{d.owner} · keep {d.retentionYears} yr · {d.records.toLocaleString("en-US")} records · verified {last ? fmtDate(last) : "never"}</span></span>
                  <button type="button" onClick={() => verify([d.id])} className="rounded-md bg-[#eef4ff] px-2 py-1 text-[11px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Verify</button>
                </li>
              );
            })}
          </ul>
          <Footer><PrimaryButton onClick={() => verify(datasets.map((d) => d.id))}><CheckCircle2 className="h-3.5 w-3.5" />Verify all {datasets.length}</PrimaryButton></Footer>
        </ModalShell>
      )}

      {modal?.kind === "retention" && modal.which !== "datasets" && (
        <RetentionModal which={modal.which} settings={settings} datasets={datasets} onClose={() => setModal(null)}
          onYears={(y) => { updateSettings({ auditYears: y }, "Retention Policy Updated", `Audit logs kept ${y} years`); setDatasets((l) => l.map((d) => (d.name.startsWith("Audit log") ? { ...d, retentionYears: y } : d))); setToast(`Audit log retention set to ${y} years.`); setModal(null); }}
          onConsent={() => { updateSettings({ consentCheckedAt: -1 }, "Consent Check Completed", "Consent records"); setToast("Consent records checked — all up to date."); setModal(null); }}
          onSync={() => { updateSettings({ archiveSyncedAt: -1 }, "Certificate Archive Synced", "Certificate archive"); setToast("Certificate archive synced."); setModal(null); }}
          onReviewed={() => { const t = stamp(); updateSettings({ policyReviewedAt: t, policyReviewDue: t + 182 * DAY_MS }, "Policy Review Completed", "Retention policy"); setToast(`Policy reviewed — next review ${fmtDate(t + 182 * DAY_MS)}.`); setModal(null); }} />
      )}

      {modal?.kind === "evidence" && (() => {
        const ev = view.rows.filter((e) => e.evidence);
        const groups = [...new Set(ev.map((e) => e.action))].map((a) => ({ a, n: ev.filter((e) => e.action === a).length })).sort((x, y) => y.n - x.n);
        return (
          <ModalShell title="Compliance evidence" subtitle={`${ev.length.toLocaleString("en-US")} records · ${filterSummary}`} onClose={() => setModal(null)}>
            <table className="w-full text-[12px]"><thead><tr className="text-left text-slate-500"><th className="py-1">Evidence type</th><th className="py-1 text-right">Records</th></tr></thead>
              <tbody className="divide-y divide-slate-100">{groups.map((g) => <tr key={g.a}><td className="py-1.5 font-medium text-[#0f1b3d]">{g.a}</td><td className="py-1.5 text-right">{g.n.toLocaleString("en-US")}</td></tr>)}</tbody></table>
            {!groups.length && <Empty>No evidence records for these filters.</Empty>}
            <Footer>
              <Small onClick={() => runExport(eventRows(ev), "compliance-evidence", "PDF", "Compliance evidence", filterSummary)} icon={<FileDown className="h-3.5 w-3.5" />}>PDF</Small>
              <PrimaryButton onClick={() => runExport(eventRows(ev), "compliance-evidence", "CSV", "Compliance evidence", filterSummary)}><Download className="h-3.5 w-3.5" />Export CSV</PrimaryButton>
            </Footer>
          </ModalShell>
        );
      })()}

      {modal?.kind === "categories" && (
        <ModalShell title="Audit events by category" subtitle={filterSummary} onClose={() => setModal(null)}>
          <table className="w-full text-[12px]">
            <thead><tr className="text-left text-slate-500"><th className="py-1">Category</th><th className="py-1 text-right">Events</th><th className="py-1 text-right">Medium/High</th><th className="py-1 text-right">Failed</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {AUDIT_CATEGORIES.map((c) => { const l = allEvents.filter((e) => e.category === c && e.at >= r.a && e.at < r.b && matchEvent(e, true)); return (
                <tr key={c} onClick={() => { setCat(c); setModal(null); }} className="cursor-pointer hover:bg-slate-50"><td className="py-1.5 font-medium text-[#0f1b3d]">{c}</td><td className="py-1.5 text-right">{l.length.toLocaleString("en-US")}</td><td className="py-1.5 text-right">{l.filter((e) => e.severity !== "Low").length}</td><td className="py-1.5 text-right text-rose-600">{l.filter((e) => e.status === "Failed").length}</td></tr>
              ); })}
            </tbody>
          </table>
        </ModalShell>
      )}

      {modal?.kind === "share" && (
        <ShareForm shares={shares} onClose={() => setModal(null)} onShare={(recipients, report) => {
          const t = stamp();
          setShares((l) => [{ id: uid("cs"), recipients, report, at: t, by: actor }, ...l]);
          audit("Compliance", "Report Shared", `${report} → ${recipients}`, "Compliance", t, "Medium");
          setToast(`${report} shared with ${recipients.split(",").length} recipient${recipients.split(",").length > 1 ? "s" : ""}.`);
          setModal(null);
        }} />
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

function Kpi({ icon, label, value, trend, period, badUp, onClick }: { icon: ReactNode; label: string; value: string; trend: number; period: string; badUp?: boolean; points?: boolean; onClick: () => void }) {
  const good = badUp ? trend <= 0 : trend >= 0;
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-3 rounded-2xl border border-[#e3ebf8] bg-white px-3 py-3 text-left shadow-[0_2px_8px_rgba(26,92,255,0.05)] transition-all hover:border-[#bfd6fd] hover:shadow-md">
      <span className="flex h-10 w-10 flex-none items-center justify-center">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-medium leading-tight text-[#1d3a8a]">{label}</span>
        <span className="mt-1 block whitespace-nowrap text-[22px] font-extrabold leading-none tracking-tight text-[#1d40d8]">{value}</span>
        <span className={cn("mt-1.5 flex items-center gap-1 whitespace-nowrap text-[10.5px] leading-tight", good ? "text-[#16a34a]" : "text-[#e11d48]")}>
          {trend >= 0 ? <ArrowUp className="h-3 w-3" strokeWidth={2.6} /> : <ArrowDown className="h-3 w-3" strokeWidth={2.6} />}
          <span className="font-semibold">{Math.abs(trend)}%<span className="font-normal text-[#3b5998]"> vs. {period}</span></span>
        </span>
      </span>
    </button>
  );
}

function Card({ title, sub, action, onAction, children }: { title: string; sub?: string; action?: string; onAction?: () => void; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0"><h2 className="whitespace-nowrap text-[15px] font-bold text-[#0f2a6b]">{title}</h2>{sub && <p className="text-[11px] text-[#3b5998]">{sub}</p>}</div>
        {action && <button type="button" onClick={onAction} className="flex-none text-[12px] font-medium text-[#1a5cff] hover:underline">{action}</button>}
      </div>
      {children}
    </section>
  );
}

function MiniTable({ head, cols, empty, children }: { head: string[]; cols: string; empty: string; children: ReactNode[] }) {
  return (
    <div className="overflow-hidden rounded-lg border border-[#e3eaf5]">
      <div className={cn("grid gap-1 bg-[#eef4ff] px-2 py-2 text-[10.5px] font-semibold text-[#0f2a6b]", cols)}>{head.map((h, i) => <span key={h} className={cn(i === head.length - 1 && "text-right", h === "Severity" && "text-center")}>{h}</span>)}</div>
      <div className="divide-y divide-[#e8eef7]">{children.length ? children : <p className="px-2 py-6 text-center text-[12px] text-slate-500">{empty}</p>}</div>
    </div>
  );
}

function SnapRow({ icon, tone, title, sub, pill, pillCls, onClick }: { icon: ReactNode; tone: string; title: string; sub: string; pill: string; pillCls: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-3 rounded-xl border border-[#e3ebf8] px-3 py-2.5 text-left transition hover:border-[#bfd6fd] hover:bg-[#f8fbff]">
      <span className={cn("flex h-9 w-9 flex-none items-center justify-center rounded-full", tone)}>{icon}</span>
      <span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-[12.5px] font-semibold text-[#0f2a6b]">{title}</span><span className="mt-0.5 block truncate text-[10.5px] text-[#3b5998]">{sub}</span></span>
      <span className={cn("flex-none whitespace-nowrap rounded px-2 py-0.5 text-[10.5px] font-medium", pillCls)}>{pill}</span>
      <ChevronRight className="h-4 w-4 flex-none text-[#1a5cff]" />
    </button>
  );
}

function QuickTile({ icon, title, sub, onClick, badge }: { icon: ReactNode; title: string; sub: string; onClick: () => void; badge?: number }) {
  return (
    <button type="button" onClick={onClick} className="relative flex items-start gap-2 rounded-xl border border-[#dbe6fb] bg-white px-2.5 py-2.5 text-left transition hover:border-[#bfd6fd] hover:bg-[#f5f8ff]">
      <span className="flex-none">{icon}</span>
      <span className="min-w-0 leading-tight"><span className="block text-[11.5px] font-semibold text-[#1d4ed8]">{title}</span><span className="mt-0.5 block text-[9.5px] text-[#3b5998]">{sub}</span></span>
      {!!badge && <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">{badge}</span>}
    </button>
  );
}

function Donut({ rows, total, active, onSelect }: { rows: { key: AuditCategory; value: number }[]; total: number; active: string | null; onSelect: (c: AuditCategory) => void }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  let offset = 0;
  const shown = active ? rows.find((x) => x.key === active)?.value ?? 0 : total;
  return (
    <div className="relative h-[146px] w-[146px] flex-none">
      <svg viewBox="0 0 130 130" className="h-full w-full -rotate-90">
        <circle cx="65" cy="65" r={r} fill="none" stroke="#eef2f8" strokeWidth="18" />
        {rows.map((x) => {
          if (!x.value || !total) return null;
          const len = (x.value / total) * c;
          const el = <circle key={x.key} cx="65" cy="65" r={r} fill="none" stroke={CAT_COLOR[x.key]} strokeWidth={active === x.key ? 22 : 18} strokeDasharray={`${Math.max(len - 1.5, 0.5)} ${c}`} strokeDashoffset={-offset} opacity={active && active !== x.key ? 0.3 : 1} className="cursor-pointer" onClick={() => onSelect(x.key)}><title>{`${x.key}: ${x.value}`}</title></circle>;
          offset += len;
          return el;
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[22px] font-extrabold leading-none text-[#1d3a8a]">{shown.toLocaleString("en-US")}</span>
        <span className="mt-1 text-[12px] font-semibold text-[#1d3a8a]">Events</span>
      </div>
    </div>
  );
}

/* ---------------- modals ---------------- */

const inputCls = "h-9 rounded-lg border border-slate-200 px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none";
function NativeSelect({ value, onChange, options, labels }: { value: string; onChange: (v: string) => void; options: readonly string[]; labels?: Record<string, string> }) {
  return (
    <span className="relative block">
      <select value={value} onChange={(e) => onChange(e.target.value)} className={cn(inputCls, "w-full appearance-none bg-white pr-7")}>{options.map((o) => <option key={o} value={o}>{labels?.[o] ?? o}</option>)}</select>
      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
    </span>
  );
}
function Cancel({ onClick, label = "Cancel" }: { onClick: () => void; label?: string }) {
  return <button type="button" onClick={onClick} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">{label}</button>;
}

function FlagForm({ count, onClose, onSave }: { count: number; onClose: () => void; onSave: (reason: string) => void }) {
  const REASONS = ["Suspicious activity", "Possible policy violation", "Unexpected data export", "Unauthorised access attempt", "Needs manager follow-up"];
  const [reason, setReason] = useState(REASONS[0]);
  return (
    <ModalShell title={count > 1 ? `Flag ${count} events` : "Flag event for review"} subtitle="Flagged events appear in the review queue" onClose={onClose}>
      <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">Reason<NativeSelect value={reason} onChange={setReason} options={REASONS} /></label>
      <Footer><Cancel onClick={onClose} /><PrimaryButton onClick={() => onSave(reason)}><Flag className="h-3.5 w-3.5" />Flag</PrimaryButton></Footer>
    </ModalShell>
  );
}

const DATASETS: Record<string, string> = { events: "Audit log (filtered)", evidence: "Compliance evidence", flags: "Flagged events", jobs: "Export job history", schedules: "Scheduled reports" };
function ExportForm({ summary, counts, onClose, onRun }: { summary: string; counts: Record<string, number>; onClose: () => void; onRun: (dataset: string, format: ExportFormat, name: string) => void }) {
  const [dataset, setDataset] = useState("events");
  const [format, setFormat] = useState<ExportFormat>("CSV");
  const [name, setName] = useState("audit-export");
  const ok = /^[a-z0-9][a-z0-9-_]{1,60}$/i.test(name.trim()) && counts[dataset] > 0;
  return (
    <ModalShell title="Create export" subtitle={`Uses the current filters: ${summary}`} onClose={onClose}>
      <div className="grid grid-cols-2 gap-3 text-xs font-medium text-slate-600">
        <label className="col-span-2 flex flex-col gap-1">Data<NativeSelect value={dataset} onChange={(v) => { setDataset(v); setName(v === "events" ? "audit-export" : v === "evidence" ? "compliance-evidence" : v === "flags" ? "flagged-events" : v === "jobs" ? "export-jobs" : "scheduled-reports"); }} options={Object.keys(DATASETS)} labels={Object.fromEntries(Object.entries(DATASETS).map(([k, v]) => [k, `${v} (${counts[k].toLocaleString("en-US")})`]))} /></label>
        <label className="flex flex-col gap-1">File name<input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} className={inputCls} /></label>
        <div className="flex flex-col gap-1">Format<div className="flex gap-1">{(["CSV", "PDF", "XLSX"] as ExportFormat[]).map((f) => <button key={f} type="button" onClick={() => setFormat(f)} className={cn("h-9 flex-1 rounded-lg border text-[12px] font-semibold", format === f ? "border-[#1a5cff] bg-[#eef4ff] text-[#1a5cff]" : "border-slate-200 text-slate-600")}>{f}</button>)}</div></div>
      </div>
      <p className="mt-2 text-[11px] text-slate-500">PDF opens a print-ready view; XLSX downloads an Excel workbook.</p>
      <Footer><Cancel onClick={onClose} /><PrimaryButton disabled={!ok} onClick={() => onRun(dataset, format, name.trim())}><Download className="h-3.5 w-3.5" />Export</PrimaryButton></Footer>
    </ModalShell>
  );
}

function JobList({ jobs, onOpen, onClose }: { jobs: ExportJob[]; onOpen: (id: string) => void; onClose: () => void }) {
  const [status, setStatus] = useState("All statuses");
  const [format, setFormat] = useState("All formats");
  const list = jobs.filter((j) => (status === "All statuses" || j.status === status) && (format === "All formats" || j.format === format));
  return (
    <ModalShell title="Export jobs" subtitle={`${list.length} jobs`} onClose={onClose}>
      <div className="mb-2 grid grid-cols-2 gap-2"><NativeSelect value={status} onChange={setStatus} options={["All statuses", "Completed", "Processing", "Failed"]} /><NativeSelect value={format} onChange={setFormat} options={["All formats", "CSV", "PDF", "XLSX"]} /></div>
      <ul className="max-h-[52vh] divide-y divide-slate-100 overflow-y-auto">
        {list.slice(0, 200).map((j) => (
          <li key={j.id}><button type="button" onClick={() => onOpen(j.id)} className="flex w-full items-center gap-2 py-1.5 text-left text-[12px] hover:bg-slate-50">
            <span className="min-w-0 flex-1"><span className="block truncate font-medium text-[#0f2a6b]">{j.fileName}.{j.format.toLowerCase()}</span><span className="block truncate text-[11px] text-slate-500">{j.initiatedBy} · {fmtTime(j.createdAt)} · {j.rows ? `${j.rows.toLocaleString("en-US")} rows` : "—"}</span></span>
            <span className={cn("rounded px-2 py-0.5 text-[10.5px] font-medium", JOB_PILL[j.status])}>{j.status === "Processing" ? <Loader2 className="inline h-3 w-3 animate-spin" /> : null} {j.status}</span>
          </button></li>
        ))}
        {!list.length && <Empty>No jobs.</Empty>}
      </ul>
    </ModalShell>
  );
}

function FlagList({ flags, initial, onOpen, onExport, onClose }: { flags: FlaggedEvent[]; initial: "Open" | "All"; onOpen: (id: string) => void; onExport: (l: FlaggedEvent[]) => void; onClose: () => void }) {
  const [tab, setTab] = useState<"Open" | "All" | "Resolved">(initial);
  const list = flags.filter((f) => (tab === "All" ? true : tab === "Open" ? f.status === "Open" || f.status === "Investigating" : f.status === "Resolved" || f.status === "Dismissed"));
  return (
    <ModalShell title="Flagged events" subtitle="Matching the current filters, all dates" onClose={onClose}>
      <div className="mb-2 flex gap-1 rounded-lg bg-slate-100 p-1 text-[12px] font-semibold">
        {(["Open", "Resolved", "All"] as const).map((t) => <button key={t} type="button" onClick={() => setTab(t)} className={cn("flex-1 rounded-md py-1.5", tab === t ? "bg-white text-[#1a5cff] shadow-sm" : "text-slate-500")}>{t === "Open" ? "Needs review" : t}</button>)}
      </div>
      <ul className="max-h-[50vh] divide-y divide-slate-100 overflow-y-auto">
        {list.map((f) => (
          <li key={f.id}><button type="button" onClick={() => onOpen(f.id)} className="flex w-full items-center gap-2 py-1.5 text-left text-[12px] hover:bg-slate-50">
            <span className={cn("rounded px-1.5 py-0.5 text-[10px] font-medium", SEV_PILL[f.severity])}>{f.severity}</span>
            <span className="min-w-0 flex-1"><span className="block truncate font-medium text-[#0f2a6b]">{f.event} — {f.actor}</span><span className="block truncate text-[11px] text-slate-500">{fmtTime(f.at)} · {f.department} · {f.detail}</span></span>
            <span className={cn("rounded px-2 py-0.5 text-[10.5px] font-medium", FLAG_PILL[f.status])}>{f.status}</span>
          </button></li>
        ))}
        {!list.length && <Empty>Nothing here.</Empty>}
      </ul>
      <Footer><PrimaryButton onClick={() => onExport(list)}><Download className="h-3.5 w-3.5" />Export list</PrimaryButton></Footer>
    </ModalShell>
  );
}

function FlagModal({ f, onClose, onStatus, onRelated }: { f: FlaggedEvent; onClose: () => void; onStatus: (s: FlagStatus, note?: string) => void; onRelated: () => void }) {
  const [note, setNote] = useState("");
  const open = f.status === "Open" || f.status === "Investigating";
  return (
    <ModalShell title={f.event} subtitle={`${f.actor} · ${fmtTime(f.at)}`} onClose={onClose}>
      <dl className="grid grid-cols-2 gap-3 text-xs">
        <Detail label="Detail" value={f.detail} /><Detail label="Department" value={f.department} />
        <Detail label="Severity" value={f.severity} /><Detail label="Status" value={f.status} />
        <Detail label="Category" value={f.category} />{f.resolvedAt && <Detail label="Closed" value={fmtTime(f.resolvedAt)} />}
        {f.note && <Detail label="Note" value={f.note} />}
      </dl>
      {open && <label className="mt-3 flex flex-col gap-1 text-xs font-medium text-slate-600">Resolution note<textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={200} className="rounded-lg border border-slate-200 px-2.5 py-2 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none" /></label>}
      <Footer>
        <Small onClick={onRelated} icon={<Search className="h-3.5 w-3.5" />}>Related events</Small>
        {f.status === "Open" && <Small onClick={() => onStatus("Investigating")} icon={<Eye className="h-3.5 w-3.5" />}>Investigate</Small>}
        {open && <Small onClick={() => onStatus("Dismissed", note.trim() || "False positive")} icon={<XCircle className="h-3.5 w-3.5" />}>Dismiss</Small>}
        {open ? <PrimaryButton disabled={note.trim().length < 3} onClick={() => onStatus("Resolved", note.trim())}><CheckCircle2 className="h-3.5 w-3.5" />Resolve</PrimaryButton> : <PrimaryButton onClick={() => onStatus("Open")}>Reopen</PrimaryButton>}
      </Footer>
    </ModalShell>
  );
}

function ScheduleForm({ schedule, defaultName, onClose, onSave, onRun, onDelete }: { schedule?: ScheduledReport; defaultName: string; onClose: () => void; onSave: (s: Omit<ScheduledReport, "id" | "createdAt" | "lastRun">) => void; onRun?: () => void; onDelete?: () => void }) {
  const [f, setF] = useState({ name: schedule?.name ?? defaultName.slice(0, 70), frequency: schedule?.frequency ?? ("Weekly" as ScheduledReport["frequency"]), next: toInput(schedule?.nextRun ?? AUDIT_NOW + DAY_MS), format: schedule?.format ?? ("CSV" as ExportFormat), recipients: schedule?.recipients ?? "HR-L&D Team", status: schedule?.status ?? ("Active" as ScheduledReport["status"]) });
  const next = f.next ? fromInput(f.next) : NaN;
  const ok = f.name.trim().length >= 3 && next > AUDIT_NOW && f.recipients.trim().length >= 2;
  return (
    <ModalShell title={schedule ? schedule.name : "Schedule export"} subtitle={schedule ? `Created ${fmtDate(schedule.createdAt)}${schedule.lastRun ? ` · last run ${fmtTime(schedule.lastRun)}` : ""}` : "Recurring export delivered to a recipient group"} onClose={onClose}>
      <div className="grid grid-cols-2 gap-3 text-xs font-medium text-slate-600">
        <label className="col-span-2 flex flex-col gap-1">Report name<input value={f.name} maxLength={80} onChange={(e) => setF({ ...f, name: e.target.value })} className={inputCls} /></label>
        <label className="flex flex-col gap-1">Frequency<NativeSelect value={f.frequency} onChange={(v) => setF({ ...f, frequency: v as ScheduledReport["frequency"] })} options={["Daily", "Weekly", "Monthly"]} /></label>
        <label className="flex flex-col gap-1">Next run<input type="date" value={f.next} min={toInput(AUDIT_NOW + DAY_MS)} onChange={(e) => setF({ ...f, next: e.target.value })} className={inputCls} /></label>
        <label className="flex flex-col gap-1">Format<NativeSelect value={f.format} onChange={(v) => setF({ ...f, format: v as ExportFormat })} options={["CSV", "PDF", "XLSX"]} /></label>
        <label className="flex flex-col gap-1">Recipient group<input list="audit-recipients" value={f.recipients} maxLength={60} onChange={(e) => setF({ ...f, recipients: e.target.value })} className={inputCls} /></label>
        <datalist id="audit-recipients">{["HR-L&D Team", "Compliance Team", "Department Admins", "L&D Managers", "IT Security", "Executives"].map((x) => <option key={x} value={x} />)}</datalist>
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.status === "Active"} onChange={(e) => setF({ ...f, status: e.target.checked ? "Active" : "Paused" })} className="h-3.5 w-3.5 accent-[#1a5cff]" />Active</label>
      </div>
      <Footer>
        {onDelete && <button type="button" onClick={onDelete} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" />Delete</button>}
        {onRun && <Small onClick={onRun} icon={<Play className="h-3.5 w-3.5" />}>Run now</Small>}
        <Cancel onClick={onClose} />
        <PrimaryButton disabled={!ok} onClick={() => onSave({ name: f.name.trim(), frequency: f.frequency, nextRun: next, format: f.format, recipients: f.recipients.trim(), status: f.status })}>{schedule ? <><Pencil className="h-3.5 w-3.5" />Save</> : <><CalendarClock className="h-3.5 w-3.5" />Schedule</>}</PrimaryButton>
      </Footer>
    </ModalShell>
  );
}

function RetentionModal({ which, settings, datasets, onClose, onYears, onConsent, onSync, onReviewed }: { which: "policy" | "consent" | "archive" | "review"; settings: RetentionSettings; datasets: RetentionDataset[]; onClose: () => void; onYears: (y: number) => void; onConsent: () => void; onSync: () => void; onReviewed: () => void }) {
  const [years, setYears] = useState(String(settings.auditYears));
  if (which === "policy") {
    const audit = datasets.filter((d) => d.name.startsWith("Audit log"));
    const n = Number(years);
    return (
      <ModalShell title="Audit log retention policy" subtitle={`${audit.reduce((s, d) => s + d.records, 0).toLocaleString("en-US")} audit records across ${audit.length} stores`} onClose={onClose}>
        <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">Keep audit logs for (years)<input type="number" min={1} max={10} value={years} onChange={(e) => setYears(e.target.value)} className={inputCls} /></label>
        <p className="mt-2 text-[11px] text-slate-500">Regulations commonly require 5–7 years. Shorter periods delete older logs at the next purge.</p>
        <Footer><Cancel onClick={onClose} /><PrimaryButton disabled={!(Number.isInteger(n) && n >= 1 && n <= 10) || n === settings.auditYears} onClick={() => onYears(n)}>Save policy</PrimaryButton></Footer>
      </ModalShell>
    );
  }
  if (which === "consent") {
    const ds = datasets.filter((d) => d.name.startsWith("Consent"));
    return (
      <ModalShell title="Consent logs" subtitle={`Last checked ${fmtTime(settings.consentCheckedAt)}`} onClose={onClose}>
        <p className="text-[12.5px] text-slate-600">{ds.reduce((s, d) => s + d.records, 0).toLocaleString("en-US")} consent records across {ds.length} stores. A check confirms every active employee has a current consent record.</p>
        <Footer><Cancel onClick={onClose} label="Close" /><PrimaryButton onClick={onConsent}><ShieldCheck className="h-3.5 w-3.5" />Run consent check</PrimaryButton></Footer>
      </ModalShell>
    );
  }
  if (which === "archive") {
    const ds = datasets.filter((d) => d.name.startsWith("Certificates"));
    return (
      <ModalShell title="Certificate archive" subtitle={`Last synced ${fmtTime(settings.archiveSyncedAt)}`} onClose={onClose}>
        <p className="text-[12.5px] text-slate-600">{(ds[0]?.records ?? 0).toLocaleString("en-US")} certificates are backed up to {ds.length} locations and kept for {ds[0]?.retentionYears ?? 10} years.</p>
        <Footer><Cancel onClick={onClose} label="Close" /><PrimaryButton onClick={onSync}><Cloud className="h-3.5 w-3.5" />Sync now</PrimaryButton></Footer>
      </ModalShell>
    );
  }
  return (
    <ModalShell title="Retention policy review" subtitle={`Last reviewed ${fmtDate(settings.policyReviewedAt)} · due ${fmtDate(settings.policyReviewDue)}`} onClose={onClose}>
      <p className="text-[12.5px] text-slate-600">Reviews happen every 6 months. Marking the review complete records an audit event and schedules the next review.</p>
      <Footer><Cancel onClick={onClose} label="Close" /><PrimaryButton onClick={onReviewed}><CheckCircle2 className="h-3.5 w-3.5" />Mark review complete</PrimaryButton></Footer>
    </ModalShell>
  );
}

function ShareForm({ shares, onClose, onShare }: { shares: ComplianceShare[]; onClose: () => void; onShare: (recipients: string, report: string) => void }) {
  const REPORTS = ["Compliance evidence summary", "Audit log summary", "Flagged activity report", "Retention status report"];
  const [report, setReport] = useState(REPORTS[0]);
  const [to, setTo] = useState("");
  const emails = to.split(/[,;\s]+/).map((s) => s.trim()).filter(Boolean);
  const ok = emails.length > 0 && emails.length <= 20 && emails.every((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
  return (
    <ModalShell title="Share compliance report" subtitle="Recipients get a link to the generated report" onClose={onClose}>
      <div className="flex flex-col gap-3 text-xs font-medium text-slate-600">
        <label className="flex flex-col gap-1">Report<NativeSelect value={report} onChange={setReport} options={REPORTS} /></label>
        <label className="flex flex-col gap-1">Recipient emails (comma separated)<input value={to} onChange={(e) => setTo(e.target.value)} placeholder="auditor@firm.com, cfo@acme.com" className={inputCls} />{to && !ok && <span className="text-[11px] text-rose-600">Enter valid email addresses (up to 20).</span>}</label>
      </div>
      {shares.length > 0 && <><p className="mb-1 mt-3 text-[11.5px] font-semibold text-slate-600">Recently shared</p><ul className="space-y-1 text-[11.5px] text-slate-500">{shares.slice(0, 3).map((s) => <li key={s.id}>{s.report} → {s.recipients} · {fmtDate(s.at)}</li>)}</ul></>}
      <Footer><Cancel onClick={onClose} /><PrimaryButton disabled={!ok} onClick={() => onShare(emails.join(", "), report)}><Share2 className="h-3.5 w-3.5" />Share</PrimaryButton></Footer>
    </ModalShell>
  );
}
