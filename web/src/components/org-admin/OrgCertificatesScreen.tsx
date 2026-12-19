"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Award,
  BadgeCheck,
  BarChart3,
  Building2,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  Download,
  Eye,
  FileBadge,
  FileText,
  Globe,
  LayoutGrid,
  MoreHorizontal,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  ShieldX,
  Trash2,
  UserRound,
  Users,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import {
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
  Quick,
  QuoteHero,
  Select,
  Small,
  SortHead,
  TargetLineChart,
  type SortState,
} from "@/components/org-admin/ui";
import { combineStatus, usePlatformCollection } from "@/lib/usePlatformCollection";
import {
  CERT_DEPARTMENTS,
  CERTIFICATE_STATUSES,
  CERTIFICATE_TYPES,
  CERTS_MONTH_START,
  CERTS_NOW,
  DAY_MS,
  DEPARTMENT_HEADCOUNT,
  EXPIRY_WINDOW_DAYS,
  PEOPLE_PHOTOS,
  TRENDS,
  isoToMs,
  type CertificateStatus,
  type CertificateType,
  type CertificateUpdateKind,
  type OrgCertificate,
  type OrgCertificateTemplate,
  type OrgCertificateUpdate,
  type VerificationStatus,
} from "@/lib/data/orgCertificates";
import { cn } from "@/lib/utils";

const ALL_STATUSES = "All Statuses";
const ALL_DEPTS = "All Departments";
const ALL_TYPES = "All Certificate Types";
const FOOTER: [string, string] = ["People develop people. Together.", "Learn · Grow · Perform"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const fmt = (n: number) => n.toLocaleString("en-US");
const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);
const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const isoLocal = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const TODAY_ISO = isoLocal(CERTS_NOW);
const daysLeft = (iso: string) => Math.round((isoToMs(iso) - isoToMs(TODAY_ISO)) / DAY_MS);
const fmtDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${MONTHS[m - 1]} ${String(d).padStart(2, "0")}, ${y}`;
};
const addMonths = (iso: string, months: number) => {
  const [y, m, d] = iso.split("-").map(Number);
  return isoLocal(new Date(y, m - 1 + months, d, 12).getTime());
};
/** lifecycle status that follows from the expiry date (pending/revoked keep theirs) */
function statusForExpiry(expiry: string, current: CertificateStatus): CertificateStatus {
  if (current === "Pending" || current === "Revoked") return current;
  const d = daysLeft(expiry);
  return d < 0 ? "Expired" : d <= EXPIRY_WINDOW_DAYS ? "Expiring Soon" : "Active";
}

function ago(ms: number) {
  const h = Math.floor(Math.max(0, CERTS_NOW - ms) / 3600_000);
  if (h < 1) return "Just now";
  if (h < 24) return `${h} hour${h > 1 ? "s" : ""} ago`;
  const d = Math.floor(h / 24);
  return d < 7 ? `${d} day${d > 1 ? "s" : ""} ago` : `${Math.floor(d / 7)} week${d >= 14 ? "s" : ""} ago`;
}

const STATUS_COLOR: Record<CertificateStatus, string> = { Active: "#1ec27f", Pending: "#fbbf3a", "Expiring Soon": "#f97316", Revoked: "#ef4444", Expired: "#a855f7" };
const STATUS_PILL: Record<CertificateStatus, string> = {
  Active: "bg-[#dcfce7] text-[#15803d]",
  Pending: "bg-[#fef3c7] text-[#b45309]",
  "Expiring Soon": "bg-[#fff1e6] text-[#ea580c]",
  Expired: "bg-[#ffe4e6] text-[#be123c]",
  Revoked: "bg-[#ffe4e6] text-[#be123c]",
};
const VERIFY_PILL: Record<VerificationStatus, { cls: string; icon: ReactNode }> = {
  Verified: { cls: "bg-[#dcfce7] text-[#15803d]", icon: <CheckCircle2 className="h-3 w-3" /> },
  Pending: { cls: "bg-[#fef3c7] text-[#b45309]", icon: <Clock className="h-3 w-3" /> },
  Invalid: { cls: "bg-[#ffe4e6] text-[#be123c]", icon: <XCircle className="h-3 w-3" /> },
};

type SortKey = "employee" | "course" | "certId" | "issueDate" | "expiryDate" | "verification" | "status";

type Modal =
  | { kind: "view"; id: string }
  | { kind: "issue" }
  | { kind: "revoke"; ids: string[] }
  | { kind: "delete"; ids: string[] }
  | { kind: "template" }
  | { kind: "templates" }
  | { kind: "verify"; result?: { certId: string; found?: string } }
  | { kind: "expirations" }
  | { kind: "trend" }
  | { kind: "statuses" }
  | { kind: "departments" }
  | { kind: "updates" }
  | null;

export function OrgCertificatesScreen() {
  const [certs, setCerts, s1, r1] = usePlatformCollection<OrgCertificate>("org.certificates");
  const [templates, setTemplates, s2, r2] = usePlatformCollection<OrgCertificateTemplate>("org.certificateTemplates");
  const [updates, setUpdates, s3, r3] = usePlatformCollection<OrgCertificateUpdate>("org.certificateUpdates");
  const status = combineStatus(s1, s2, s3);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>(ALL_STATUSES);
  const [dept, setDept] = useState<string>(ALL_DEPTS);
  const [type, setType] = useState<string>(ALL_TYPES);
  const [quick, setQuick] = useState<null | "verified" | "revokedExpired">(null);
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
  useEffect(() => setPage(1), [search, statusFilter, dept, type, quick, sort, perPage]);
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => !(e.target as HTMLElement).closest(`[data-menu="${menu}"]`) && setMenu(null);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  const hasFilters = !!search.trim() || statusFilter !== ALL_STATUSES || dept !== ALL_DEPTS || type !== ALL_TYPES || quick !== null;
  const resetFilters = () => {
    setSearch("");
    setStatusFilter(ALL_STATUSES);
    setDept(ALL_DEPTS);
    setType(ALL_TYPES);
    setQuick(null);
  };
  const scrollToTable = () => tableRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  const templateById = useMemo(() => new Map(templates.map((t) => [t.id, t])), [templates]);

  // every widget on the screen is built from this filtered list
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return certs.filter((c) => {
      if (statusFilter !== ALL_STATUSES && c.status !== statusFilter) return false;
      if (dept !== ALL_DEPTS && c.department !== dept) return false;
      if (type !== ALL_TYPES && c.type !== type) return false;
      if (quick === "verified" && c.verification !== "Verified") return false;
      if (quick === "revokedExpired" && c.status !== "Revoked" && c.status !== "Expired") return false;
      return !q || [c.employee, c.course, c.certId, c.department].some((v) => v.toLowerCase().includes(q));
    });
  }, [certs, search, statusFilter, dept, type, quick]);

  const sorted = useMemo(() => {
    if (!sort) return filtered;
    return [...filtered].sort((a, b) => {
      const r = String(a[sort.key]).localeCompare(String(b[sort.key]));
      return sort.dir === "asc" ? r : -r;
    });
  }, [filtered, sort]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / perPage));
  const safePage = Math.min(page, totalPages);
  const pageRows = sorted.slice((safePage - 1) * perPage, safePage * perPage);

  const kpi = useMemo(() => {
    const change = (now: number, prev: number) => (prev ? Math.round(((now - prev) / prev) * 100) : now ? 100 : 0);
    const activeTemplates = templates.filter((t) => t.active && (type === ALL_TYPES || t.type === type));
    const verified = filtered.filter((c) => c.verification === "Verified").length;
    const expiring = filtered.filter((c) => c.status === "Expiring Soon").length;
    const pending = filtered.filter((c) => c.status === "Pending").length;
    const revoked = filtered.filter((c) => c.status === "Revoked" || c.status === "Expired").length;
    return {
      total: filtered.length,
      totalTrend: change(filtered.length, filtered.filter((c) => isoToMs(c.issueDate) < CERTS_MONTH_START).length),
      templates: activeTemplates.length,
      templatesTrend: change(activeTemplates.length, activeTemplates.filter((t) => t.createdAt < CERTS_MONTH_START).length),
      verified,
      verifiedTrend: change(verified, filtered.filter((c) => c.wasVerified).length),
      expiring,
      expiringTrend: change(expiring, filtered.filter((c) => c.wasExpiringSoon).length),
      pending,
      pendingTrend: change(pending, filtered.filter((c) => c.wasPending).length),
      revoked,
      revokedTrend: change(revoked, filtered.filter((c) => c.wasRevokedOrExpired).length),
    };
  }, [filtered, templates, type]);

  const statuses = useMemo(() => CERTIFICATE_STATUSES.map((s) => ({ key: s, label: s, color: STATUS_COLOR[s], value: filtered.filter((c) => c.status === s).length })), [filtered]);
  const trend = useMemo(() => TRENDS.map((m) => ({ ...m, value: filtered.filter((c) => c.issueDate.startsWith(m.key)).length, sessions: undefined })), [filtered]);
  const expirations = useMemo(
    () => filtered.filter((c) => (c.status === "Active" || c.status === "Expiring Soon") && daysLeft(c.expiryDate) >= 0).sort((a, b) => isoToMs(a.expiryDate) - isoToMs(b.expiryDate)),
    [filtered],
  );
  const departments = useMemo(
    () =>
      CERT_DEPARTMENTS.map((d) => {
        const list = filtered.filter((c) => c.department === d);
        const people = new Set(list.filter((c) => c.status !== "Revoked").map((c) => c.employeeId)).size;
        return { name: d, certificates: list.length, share: pct(people, DEPARTMENT_HEADCOUNT[d]) };
      })
        .filter((d) => d.certificates > 0)
        .sort((a, b) => b.certificates - a.certificates),
    [filtered],
  );
  const people = useMemo(() => new Set(filtered.map((c) => c.employee)), [filtered]);
  const feed = useMemo(() => updates.filter((u) => people.has(u.employee) || u.kind === "template").sort((a, b) => b.at - a.at), [updates, people]);

  /* ---------------- mutations ---------------- */

  const log = (employee: string, text: string, kind: CertificateUpdateKind) =>
    setUpdates((list) => [{ id: uid("cu"), employee, text, kind, at: Date.now() }, ...list]);
  const patch = (ids: string[], fn: (c: OrgCertificate) => Partial<OrgCertificate>) =>
    setCerts((list) => list.map((c) => (ids.includes(c.id) ? { ...c, ...fn(c) } : c)));

  const verify = (ids: string[]) => {
    const targets = certs.filter((c) => ids.includes(c.id) && c.verification === "Pending" && c.status !== "Pending");
    patch(targets.map((c) => c.id), () => ({ verification: "Verified" }));
    targets.forEach((c) => log(c.employee, `Certificate verified for ${c.course}`, "verified"));
    setToast(targets.length ? `${targets.length} certificate${targets.length > 1 ? "s" : ""} verified` : "Nothing to verify (pending issuance must be approved first)");
  };

  const approve = (ids: string[]) => {
    const targets = certs.filter((c) => ids.includes(c.id) && c.status === "Pending");
    patch(targets.map((c) => c.id), (c) => ({ status: statusForExpiry(c.expiryDate, "Active"), issueDate: c.issueDate > TODAY_ISO ? TODAY_ISO : c.issueDate }));
    targets.forEach((c) => log(c.employee, `Certificate issued for ${c.course}`, "issued"));
    setToast(targets.length ? `${targets.length} certificate${targets.length > 1 ? "s" : ""} issued` : "No pending certificates selected");
  };

  const renew = (c: OrgCertificate) => {
    const months = templateById.get(c.templateId)?.validityMonths || 12;
    const expiryDate = addMonths(c.expiryDate > TODAY_ISO ? c.expiryDate : TODAY_ISO, months);
    patch([c.id], () => ({ expiryDate, status: statusForExpiry(expiryDate, "Active"), verification: c.verification === "Invalid" ? "Pending" : c.verification }));
    log(c.employee, `Certificate renewed for ${c.course}`, "renewed");
    setToast(`${c.certId} renewed until ${fmtDate(expiryDate)}`);
  };

  const reinstate = (c: OrgCertificate) => {
    patch([c.id], () => ({ status: statusForExpiry(c.expiryDate, "Active"), verification: "Pending" }));
    log(c.employee, `Certificate reinstated for ${c.course}`, "approved");
    setToast(`${c.certId} reinstated — verify it again`);
  };

  const nextCertId = () => {
    const year = TODAY_ISO.slice(0, 4);
    const nums = certs.filter((c) => c.certId.startsWith(`CERT-${year}-`)).map((c) => Number(c.certId.slice(10)) || 0);
    return `CERT-${year}-${String(Math.max(0, ...nums) + 1).padStart(3, "0")}`;
  };

  const exportCsv = (rows: OrgCertificate[], name = "certificates.csv") => {
    if (!rows.length) return setToast("Nothing to export.");
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const csv = [
      "Certificate ID,Employee,Department,Course / Program,Type,Issue Date,Expiry Date,Verification,Status",
      ...rows.map((c) => [c.certId, c.employee, c.department, c.course, c.type, c.issueDate, c.expiryDate, c.verification, c.status].map(esc).join(",")),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
    setToast(`Exported ${rows.length} certificate${rows.length > 1 ? "s" : ""}.`);
  };

  const shell = (children: ReactNode) => (
    <AppShell screenLabel="Screen 10" sidebarFooter={FOOTER} showHeaderTitle={false} searchPlaceholder="Search for employees, courses, trainers, or anything...">
      {children}
    </AppShell>
  );

  if (status !== "ready") return shell(<PlatformDataState status={status} onRetry={() => { void r1(); void r2(); void r3(); }} />);

  const selectedIds = Array.from(selected).filter((id) => certs.some((c) => c.id === id));
  const viewing = modal?.kind === "view" ? certs.find((c) => c.id === modal.id) : undefined;
  const toggle = (set: (fn: (v: string) => string) => void, all: string, value: string) => set((v) => (v === value ? all : value));
  const activeTemplates = templates.filter((t) => t.active);

  return shell(
    <>
      <QuoteHero
        breadcrumb="Organization Admin / HR-L&D — Screen 10"
        title="Certificates"
        description="Manage certificate templates, issued certificates, verification status, expiries, and employee recognition across the organization."
        stats={[
          { icon: <Building2 className="h-4 w-4" />, label: "Acme Corp" },
          { icon: <Users className="h-4 w-4" />, label: "860 employees", href: "/employees" },
          { icon: <LayoutGrid className="h-4 w-4" />, label: "12 departments", href: "/departments" },
          { icon: <Globe className="h-4 w-4" />, label: "Stronger teams, brighter tomorrow" },
        ]}
        tagline="Recognizing people today for a brighter tomorrow."
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <PillKpi onClick={() => { resetFilters(); setSort(null); scrollToTable(); }} icon={<FileText className="h-5 w-5" />} tone="bg-[#e8f0ff] text-[#1a5cff]" label="Total Certificates Issued" value={fmt(kpi.total)} trend={kpi.totalTrend} suffix="%" sub="from last month" />
        <PillKpi onClick={() => setModal({ kind: "templates" })} icon={<FileBadge className="h-5 w-5" />} tone="bg-[#dcfce7] text-[#16a34a]" label="Active Templates" value={fmt(kpi.templates)} trend={kpi.templatesTrend} suffix="%" sub="currently active" />
        <PillKpi active={quick === "verified"} onClick={() => { setQuick((q) => (q === "verified" ? null : "verified")); scrollToTable(); }} icon={<ShieldCheck className="h-5 w-5" />} tone="bg-[#e8f0ff] text-[#1a5cff]" label="Verified Certificates" value={fmt(kpi.verified)} trend={kpi.verifiedTrend} suffix="%" sub="successfully verified" />
        <PillKpi active={statusFilter === "Expiring Soon"} onClick={() => { toggle(setStatusFilter, ALL_STATUSES, "Expiring Soon"); scrollToTable(); }} icon={<Clock className="h-5 w-5" />} tone="bg-[#ffedd5] text-[#ea580c]" label="Expiring Soon" value={fmt(kpi.expiring)} trend={kpi.expiringTrend} suffix="%" sub={`within ${EXPIRY_WINDOW_DAYS} days`} />
        <PillKpi active={statusFilter === "Pending"} invert onClick={() => { toggle(setStatusFilter, ALL_STATUSES, "Pending"); scrollToTable(); }} icon={<UserRound className="h-5 w-5" />} tone="bg-[#f3eaff] text-[#7c3aed]" label="Pending Issuance" value={fmt(kpi.pending)} trend={kpi.pendingTrend} suffix="%" sub="awaiting issuance" />
        <PillKpi active={quick === "revokedExpired"} invert onClick={() => { setQuick((q) => (q === "revokedExpired" ? null : "revokedExpired")); scrollToTable(); }} icon={<XCircle className="h-5 w-5" />} tone="bg-[#ffe4e6] text-[#e11d48]" label="Revoked / Expired" value={fmt(kpi.revoked)} trend={kpi.revokedTrend} suffix="%" sub="revoked or expired" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-4">
          {/* DIRECTORY */}
          <section ref={tableRef} className="scroll-mt-5 rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="flex flex-col gap-3 p-4 pb-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[17px] font-bold text-[#0f1b3d]">Certificate Directory</h2>
                <button type="button" onClick={() => setModal({ kind: "issue" })} className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#1a5cff] px-4 text-[12.5px] font-semibold text-white hover:bg-[#1450e6]">
                  <Plus className="h-4 w-4" />Issue Certificate
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-[200px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by employee name, course, or certificate ID..."
                    className="h-9 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-[12.5px] placeholder:text-slate-400 focus:border-[#1a5cff] focus:outline-none" />
                </div>
                <Select value={statusFilter} onChange={setStatusFilter} options={[ALL_STATUSES, ...CERTIFICATE_STATUSES]} label="Certificate status" className="w-[120px]" />
                <Select value={dept} onChange={setDept} options={[ALL_DEPTS, ...CERT_DEPARTMENTS]} label="Department" className="w-[136px]" />
                <Select value={type} onChange={setType} options={[ALL_TYPES, ...CERTIFICATE_TYPES]} label="Certificate type" className="w-[160px]" />
                {hasFilters && (
                  <button type="button" onClick={resetFilters} className="h-9 rounded-lg bg-[#eef4ff] px-3 text-[12.5px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Reset</button>
                )}
              </div>
              {quick && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef4ff] py-1 pl-2.5 pr-1.5 font-semibold text-[#1a5cff]">
                    {quick === "verified" ? "Verified certificates" : "Revoked or expired"}
                    <button type="button" aria-label="Remove filter" onClick={() => setQuick(null)} className="rounded-full p-0.5 hover:bg-[#dbe7ff]"><XCircle className="h-3 w-3" /></button>
                  </span>
                </div>
              )}
              {selectedIds.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg bg-[#f5f8ff] px-3 py-2 text-[12px]">
                  <span className="font-semibold text-[#0f1b3d]">{selectedIds.length} selected</span>
                  <Small onClick={() => approve(selectedIds)} icon={<Award className="h-3.5 w-3.5" />}>Issue pending</Small>
                  <Small onClick={() => verify(selectedIds)} icon={<BadgeCheck className="h-3.5 w-3.5" />}>Verify</Small>
                  <Small onClick={() => setModal({ kind: "revoke", ids: selectedIds })} icon={<ShieldX className="h-3.5 w-3.5" />}>Revoke</Small>
                  <Small onClick={() => exportCsv(certs.filter((c) => selected.has(c.id)), "certificates-selected.csv")} icon={<Download className="h-3.5 w-3.5" />}>Export</Small>
                  <Small onClick={() => setModal({ kind: "delete", ids: selectedIds })} icon={<Trash2 className="h-3.5 w-3.5" />}>Delete</Small>
                  <button type="button" onClick={() => setSelected(new Set())} className="ml-auto text-slate-500 hover:text-slate-700">Clear</button>
                </div>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-[11px]">
                <thead>
                  <tr className="whitespace-nowrap border-y border-slate-100 bg-[#f8fafc] text-left text-[10.5px] font-semibold text-[#334155]">
                    <th className="w-7 py-2.5 pl-3">
                      <input type="checkbox" aria-label="Select page" className="h-3.5 w-3.5 accent-[#1a5cff]" checked={pageRows.length > 0 && pageRows.every((c) => selected.has(c.id))}
                        onChange={() => { const all = pageRows.every((c) => selected.has(c.id)); setSelected((prev) => { const n = new Set(prev); pageRows.forEach((c) => (all ? n.delete(c.id) : n.add(c.id))); return n; }); }} />
                    </th>
                    <th className="px-1 py-2.5"><SortHead label="Employee Name" k="employee" sort={sort} setSort={setSort} idleIcon /></th>
                    <th className="px-1 py-2.5"><SortHead label="Course / Program" k="course" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5"><SortHead label="Certificate ID" k="certId" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5"><SortHead label="Issue Date" k="issueDate" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5"><SortHead label="Expiry Date" k="expiryDate" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5"><SortHead label="Verification Status" k="verification" sort={sort} setSort={setSort} /></th>
                    <th className="px-1 py-2.5"><SortHead label="Certificate Status" k="status" sort={sort} setSort={setSort} /></th>
                    <th className="py-2.5 pl-1 pr-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[#334155]">
                  {pageRows.map((c) => {
                    const v = VERIFY_PILL[c.verification];
                    return (
                      <tr key={c.id} className={cn("hover:bg-slate-50/70", selected.has(c.id) && "bg-[#f5f8ff]")}>
                        <td className="py-2 pl-3">
                          <input type="checkbox" aria-label={`Select ${c.certId}`} className="h-3.5 w-3.5 accent-[#1a5cff]" checked={selected.has(c.id)}
                            onChange={() => setSelected((prev) => { const n = new Set(prev); if (n.has(c.id)) n.delete(c.id); else n.add(c.id); return n; })} />
                        </td>
                        <td className="px-1 py-2">
                          <button type="button" onClick={() => setModal({ kind: "view", id: c.id })} className="flex items-center gap-2 whitespace-nowrap text-left font-medium text-[#0f1b3d] hover:text-[#1a5cff]">
                            <PersonAvatar name={c.employee} size={24} />
                            <span className="max-w-[96px] truncate" title={c.employee}>{c.employee}</span>
                          </button>
                        </td>
                        <td className="px-1 py-2"><span className="block max-w-[120px] truncate text-[#1a5cff]" title={c.course}>{c.course}</span></td>
                        <td className="whitespace-nowrap px-1 py-2 font-mono text-[10.5px] text-slate-600">{c.certId}</td>
                        <td className="whitespace-nowrap px-1 py-2 text-slate-600">{fmtDate(c.issueDate)}</td>
                        <td className={cn("whitespace-nowrap px-1 py-2", c.status === "Expired" ? "font-medium text-rose-600" : c.status === "Expiring Soon" ? "font-medium text-orange-600" : "text-slate-600")}>{fmtDate(c.expiryDate)}</td>
                        <td className="px-1 py-2"><span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold", v.cls)}>{v.icon}{c.verification}</span></td>
                        <td className="px-1 py-2">
                          <button type="button" onClick={() => setStatusFilter(c.status)} className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold", STATUS_PILL[c.status])}>
                            <span className="h-1.5 w-1.5 rounded-full bg-current" />{c.status}
                          </button>
                        </td>
                        <td className="py-2 pl-1 pr-3 text-center">
                          <div className="relative inline-block" data-menu={c.id}>
                            <button type="button" aria-label={`Actions for ${c.certId}`} onClick={() => setMenu((m) => (m === c.id ? null : c.id))} className="rounded-md p-1 text-slate-600 hover:bg-slate-100"><MoreHorizontal className="h-4 w-4" /></button>
                            {menu === c.id && (
                              <div role="menu" className="absolute right-0 top-7 z-30 w-48 overflow-hidden rounded-xl border border-slate-100 bg-white py-1 text-left shadow-lg">
                                <MenuItem icon={<Eye className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "view", id: c.id }); }}>View certificate</MenuItem>
                                {c.status === "Pending" && <MenuItem icon={<Award className="h-4 w-4" />} onClick={() => { setMenu(null); approve([c.id]); }}>Approve &amp; issue</MenuItem>}
                                {c.verification === "Pending" && c.status !== "Pending" && <MenuItem icon={<BadgeCheck className="h-4 w-4" />} onClick={() => { setMenu(null); verify([c.id]); }}>Mark verified</MenuItem>}
                                {(c.status === "Active" || c.status === "Expiring Soon" || c.status === "Expired") && <MenuItem icon={<RefreshCw className="h-4 w-4" />} onClick={() => { setMenu(null); renew(c); }}>Renew</MenuItem>}
                                {c.status === "Revoked" && <MenuItem icon={<RotateCcw className="h-4 w-4" />} onClick={() => { setMenu(null); reinstate(c); }}>Reinstate</MenuItem>}
                                <MenuItem icon={<ClipboardCopy className="h-4 w-4" />} onClick={() => { setMenu(null); void navigator.clipboard?.writeText(c.certId).catch(() => undefined); setToast(`Copied ${c.certId}`); }}>Copy certificate ID</MenuItem>
                                <div className="my-1 border-t border-slate-100" />
                                {c.status !== "Revoked" && c.status !== "Pending" && <MenuItem danger icon={<ShieldX className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "revoke", ids: [c.id] }); }}>Revoke</MenuItem>}
                                <MenuItem danger icon={<Trash2 className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "delete", ids: [c.id] }); }}>Delete record</MenuItem>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {pageRows.length === 0 && (
                    <tr>
                      <td colSpan={9} className="px-4 py-10 text-center text-[12.5px] text-slate-500">
                        No certificates match the current filters.{" "}
                        <button type="button" onClick={resetFilters} className="font-semibold text-[#1a5cff] hover:underline">Reset filters</button>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 text-[12.5px] text-slate-600 md:flex-row md:items-center md:justify-between">
              <span>Showing {sorted.length ? (safePage - 1) * perPage + 1 : 0}–{Math.min(safePage * perPage, sorted.length)} of {fmt(sorted.length)} certificates</span>
              <Pages page={safePage} total={totalPages} onChange={setPage} edges />
              <label className="flex items-center gap-2">
                Rows per page
                <Select value={String(perPage)} onChange={(v) => setPerPage(Number(v))} options={["10", "25", "50"]} label="Rows per page" className="w-[64px]" />
              </label>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* UPCOMING EXPIRATIONS */}
            <Card title="Upcoming Expirations" onViewAll={() => setModal({ kind: "expirations" })}>
              {expirations.length ? <ExpiryTable rows={expirations.slice(0, 5)} onOpen={(id) => setModal({ kind: "view", id })} /> : <Empty>No upcoming expirations in this view.</Empty>}
            </Card>

            {/* ISSUANCE TREND */}
            <Card title="Certificate Issuance Trend" onViewAll={() => setModal({ kind: "trend" })}>
              {trend.some((t) => t.value) ? <TargetLineChart points={trend} seriesLabel="Certificates Issued" targetLabel="Target" ariaLabel="Certificate issuance trend" max={200} unit="" /> : <Empty>No certificates issued in this view.</Empty>}
            </Card>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          {/* STATUS DISTRIBUTION */}
          <Card title="Certificate Status Distribution" onViewAll={() => setModal({ kind: "statuses" })}>
            {kpi.total ? (
              <div className="flex items-center gap-4 py-1">
                <BigDonut rows={statuses} total={kpi.total} active={statusFilter === ALL_STATUSES ? null : statusFilter} centerLabel="Certificates" size={134} stroke={19} gap={0} large onSelect={(k) => toggle(setStatusFilter, ALL_STATUSES, k)} />
                <ul className="min-w-0 flex-1 space-y-2.5">
                  {statuses.map((r) => (
                    <li key={r.key}>
                      <button type="button" onClick={() => toggle(setStatusFilter, ALL_STATUSES, r.key)} className={cn("flex w-full items-center justify-between gap-1 rounded px-1 py-0.5 text-[11.5px] hover:bg-slate-50", statusFilter === r.key && "bg-[#eef4ff]")}>
                        <span className="flex min-w-0 items-center gap-2 text-[#334155]"><span className="h-3 w-3 flex-none rounded-full" style={{ background: r.color }} /><span className="truncate">{r.label}</span></span>
                        <span className="whitespace-nowrap"><b className="text-[#0f1b3d]">{fmt(r.value)}</b> <span className="text-slate-500">({pct(r.value, kpi.total)}%)</span></span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : <Empty>No certificates in this view.</Empty>}
          </Card>

          {/* RECENT UPDATES */}
          <Card title="Recent Certificate Updates" onViewAll={() => setModal({ kind: "updates" })}>
            {feed.length ? <ul className="space-y-1">{feed.slice(0, 5).map((u) => <UpdateRow key={u.id} u={u} onClick={() => { setSearch(u.employee); scrollToTable(); }} />)}</ul> : <Empty>No recent updates for these certificates.</Empty>}
          </Card>

          {/* TOP CERTIFIED DEPARTMENTS */}
          <Card title="Top Certified Departments" onViewAll={() => setModal({ kind: "departments" })}>
            {departments.length ? <DeptTable rows={departments.slice(0, 5)} onPick={(d) => setDept((v) => (v === d ? ALL_DEPTS : d))} active={dept} /> : <Empty>No certificates in this view.</Empty>}
          </Card>

          {/* QUICK ACTIONS */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <h2 className="mb-3 text-[16px] font-bold text-[#0f1b3d]">Quick Actions</h2>
            <div className="grid grid-cols-2 gap-2.5">
              <Quick icon={<span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1a5cff] text-white"><Plus className="h-4 w-4" /></span>} tone="bg-[#eef4ff]" title="Create Template" sub="Design a new certificate" onClick={() => setModal({ kind: "template" })} />
              <Quick icon={<FileBadge className="h-7 w-7 text-[#16a34a]" />} tone="bg-[#ecfdf3]" title="Issue Certificate" sub="Generate & send to employees" onClick={() => setModal({ kind: "issue" })} />
              <Quick icon={<ShieldCheck className="h-7 w-7 text-[#7c3aed]" />} tone="bg-[#f5f0ff]" title="Verify Certificate" sub="Check authenticity" onClick={() => setModal({ kind: "verify" })} />
              <Quick icon={<BarChart3 className="h-7 w-7 text-[#f97316]" />} tone="bg-[#fff7ed]" title="Download Certificate Report" sub="Export records & analytics" onClick={() => exportCsv(filtered, "certificate-report.csv")} />
            </div>
          </section>
        </div>
      </div>

      {/* ---------------- modals ---------------- */}

      {viewing && (
        <ModalShell title={viewing.certId} subtitle={`${viewing.employee} · ${viewing.course}`} onClose={() => setModal(null)}>
          <div className="mb-4 rounded-xl border-2 border-[#dbe7ff] bg-[linear-gradient(135deg,#f8fbff,#eef4ff)] px-5 py-4 text-center">
            <Award className="mx-auto h-7 w-7 text-[#1a5cff]" />
            <p className="mt-1 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-slate-500">Certificate of {viewing.type === "Achievement" ? "Achievement" : "Completion"}</p>
            <p className="mt-1 text-[18px] font-extrabold text-[#0f1b3d]">{viewing.employee}</p>
            <p className="text-[12px] text-slate-600">{viewing.course}</p>
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
            <Detail label="Department" value={viewing.department} />
            <Detail label="Template" value={templateById.get(viewing.templateId)?.name ?? viewing.type} />
            <Detail label="Issue date" value={fmtDate(viewing.issueDate)} />
            <Detail label="Expiry date" value={`${fmtDate(viewing.expiryDate)} (${daysLeft(viewing.expiryDate) >= 0 ? `${daysLeft(viewing.expiryDate)} days left` : "expired"})`} />
            <Detail label="Verification" value={viewing.verification} />
            <Detail label="Status" value={viewing.status} />
          </dl>
          <Footer>
            {viewing.verification === "Pending" && viewing.status !== "Pending" && <button type="button" onClick={() => { verify([viewing.id]); setModal(null); }} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><BadgeCheck className="h-3.5 w-3.5" />Mark verified</button>}
            {viewing.status === "Pending" && <button type="button" onClick={() => { approve([viewing.id]); setModal(null); }} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Award className="h-3.5 w-3.5" />Approve &amp; issue</button>}
            <PrimaryButton onClick={() => setModal(null)}>Done</PrimaryButton>
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "issue" && (
        <FormModal
          title="Issue certificate"
          subtitle="Generate a certificate for an employee"
          submitLabel="Issue certificate"
          onClose={() => setModal(null)}
          fields={[
            { name: "name", label: "Employee name", placeholder: "e.g. Ayesha Rahman" },
            { name: "department", label: "Department", options: CERT_DEPARTMENTS },
            { name: "course", label: "Course / program", placeholder: "e.g. Leadership Essentials" },
            { name: "template", label: "Template", options: activeTemplates.map((t) => t.name) },
            { name: "mode", label: "Issue", options: ["Send for approval", "Issue now"] },
            { name: "issueDate", label: "Issue date", type: "date", initial: TODAY_ISO },
          ]}
          onSubmit={(v) => {
            const name = v.name.trim();
            const course = v.course.trim();
            const tpl = activeTemplates.find((t) => t.name === v.template);
            if (!name) return "Enter the employee's name.";
            if (!course) return "Enter the course or program.";
            if (!tpl) return "Choose an active template.";
            if (!v.issueDate || v.issueDate > TODAY_ISO) return "The issue date can't be in the future.";
            if (certs.some((c) => c.employee.toLowerCase() === name.toLowerCase() && c.course.toLowerCase() === course.toLowerCase() && (c.status === "Active" || c.status === "Pending"))) return `${name} already holds an active or pending certificate for ${course}.`;
            const expiryDate = tpl.validityMonths ? addMonths(v.issueDate, tpl.validityMonths) : addMonths(v.issueDate, 1200);
            const existing = certs.find((c) => c.employee.toLowerCase() === name.toLowerCase() && c.department === v.department);
            const now = v.mode === "Issue now";
            const cert: OrgCertificate = {
              id: uid("crt"), certId: nextCertId(), employee: name, employeeId: existing?.employeeId ?? uid("emp"), department: v.department, course, templateId: tpl.id, type: tpl.type,
              issueDate: v.issueDate, expiryDate, verification: "Pending", status: now ? statusForExpiry(expiryDate, "Active") : "Pending",
              wasVerified: false, wasExpiringSoon: false, wasPending: false, wasRevokedOrExpired: false,
            };
            setCerts((list) => [cert, ...list]);
            log(name, now ? `Certificate issued for ${course}` : `Certificate requested for ${course}`, "issued");
            setSort(null);
            setToast(now ? `${cert.certId} issued to ${name} — awaiting verification` : `${cert.certId} sent for approval`);
            setModal(null);
            return null;
          }}
        />
      )}

      {modal?.kind === "template" && (
        <FormModal
          title="Create template"
          subtitle="Design a new certificate template"
          submitLabel="Create template"
          onClose={() => setModal(null)}
          fields={[
            { name: "name", label: "Template name", placeholder: "e.g. Sales Excellence" },
            { name: "type", label: "Certificate type", options: CERTIFICATE_TYPES },
            { name: "validity", label: "Valid for", options: ["12 months", "24 months", "36 months", "No expiry"], initial: "24 months" },
          ]}
          onSubmit={(v) => {
            const name = v.name.trim();
            if (!name) return "Template name is required.";
            if (templates.some((t) => t.name.toLowerCase() === name.toLowerCase())) return "A template with this name already exists.";
            setTemplates((list) => [...list, { id: uid("tpl"), name, type: v.type as CertificateType, validityMonths: v.validity === "No expiry" ? 0 : Number(v.validity.split(" ")[0]), active: true, createdAt: Date.now() }]);
            log("HR-L&D Manager", `Template created: ${name}`, "template");
            setToast(`Template "${name}" created and active`);
            setModal(null);
            return null;
          }}
        />
      )}

      {modal?.kind === "templates" && (
        <ModalShell title="Certificate templates" subtitle={`${activeTemplates.length} active of ${templates.length}`} onClose={() => setModal(null)}>
          <ul className="max-h-[60vh] space-y-1 overflow-y-auto">
            {templates.map((t) => {
              const used = certs.filter((c) => c.templateId === t.id).length;
              return (
                <li key={t.id} className="flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-slate-50">
                  <FileBadge className={cn("h-4 w-4 flex-none", t.active ? "text-[#1a5cff]" : "text-slate-300")} />
                  <span className="min-w-0 flex-1">
                    <span className={cn("block truncate text-[12.5px] font-medium", t.active ? "text-[#0f1b3d]" : "text-slate-400")}>{t.name}</span>
                    <span className="block text-[11px] text-slate-500">{t.type} · {t.validityMonths ? `${t.validityMonths} months` : "no expiry"} · {fmt(used)} issued</span>
                  </span>
                  <button type="button" onClick={() => { setTemplates((list) => list.map((x) => (x.id === t.id ? { ...x, active: !x.active } : x))); setToast(`${t.name} ${t.active ? "deactivated" : "activated"}`); }}
                    className={cn("flex-none rounded-md px-2 py-1 text-[11px] font-semibold", t.active ? "bg-slate-100 text-slate-600 hover:bg-slate-200" : "bg-[#e8f0ff] text-[#1a5cff] hover:bg-[#dbe7ff]")}>
                    {t.active ? "Deactivate" : "Activate"}
                  </button>
                </li>
              );
            })}
          </ul>
          <Footer><PrimaryButton onClick={() => setModal({ kind: "template" })}><Plus className="h-3.5 w-3.5" />New template</PrimaryButton></Footer>
        </ModalShell>
      )}

      {modal?.kind === "verify" && (
        <VerifyModal
          result={modal.result}
          onClose={() => setModal(null)}
          onCheck={(certId) => setModal({ kind: "verify", result: { certId, found: certs.find((c) => c.certId.toLowerCase() === certId.trim().toLowerCase())?.id } })}
          lookup={(id) => certs.find((c) => c.id === id)}
          onMarkVerified={(id) => { verify([id]); setModal(null); }}
        />
      )}

      {modal?.kind === "revoke" && (
        <ModalShell title={modal.ids.length > 1 ? `Revoke ${modal.ids.length} certificates?` : "Revoke certificate?"} onClose={() => setModal(null)}>
          <p className="text-sm text-slate-600">
            {certs.filter((c) => modal.ids.includes(c.id)).map((c) => `${c.certId} (${c.employee})`).join(", ")} will stop being valid. Anyone checking it will see it as invalid. You can reinstate it later.
          </p>
          <Footer>
            <button type="button" onClick={() => setModal(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
            <button type="button" onClick={() => {
              const targets = certs.filter((c) => modal.ids.includes(c.id) && c.status !== "Revoked");
              patch(targets.map((c) => c.id), () => ({ status: "Revoked", verification: "Invalid" }));
              targets.forEach((c) => log(c.employee, `Certificate revoked for ${c.course}`, "revoked"));
              setToast(`${targets.length} certificate${targets.length === 1 ? "" : "s"} revoked`);
              setModal(null);
            }} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"><ShieldX className="h-3.5 w-3.5" />Revoke</button>
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "delete" && (
        <ModalShell title={modal.ids.length > 1 ? `Delete ${modal.ids.length} records?` : "Delete certificate record?"} onClose={() => setModal(null)}>
          <p className="text-sm text-slate-600">The certificate record{modal.ids.length > 1 ? "s" : ""} will be removed permanently. Revoke instead to keep an audit trail.</p>
          <Footer>
            <button type="button" onClick={() => setModal(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
            <button type="button" onClick={() => {
              const n = modal.ids.length;
              setCerts((list) => list.filter((c) => !modal.ids.includes(c.id)));
              setSelected((prev) => { const next = new Set(prev); modal.ids.forEach((id) => next.delete(id)); return next; });
              setToast(`${n} record${n > 1 ? "s" : ""} deleted`);
              setModal(null);
            }} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"><Trash2 className="h-3.5 w-3.5" />Delete</button>
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "expirations" && (
        <ModalShell title="Upcoming expirations" subtitle={`${expirations.length} valid certificates · ${kpi.expiring} within ${EXPIRY_WINDOW_DAYS} days`} onClose={() => setModal(null)}>
          <div className="max-h-[60vh] overflow-y-auto"><ExpiryTable rows={expirations.slice(0, 60)} onOpen={(id) => setModal({ kind: "view", id })} /></div>
          <Footer><button type="button" onClick={() => exportCsv(expirations.filter((c) => c.status === "Expiring Soon"), "expiring-certificates.csv")} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Download className="h-3.5 w-3.5" />Export expiring soon</button></Footer>
        </ModalShell>
      )}

      {modal?.kind === "trend" && (
        <ModalShell title="Certificate issuance trend" subtitle="Certificates issued per month, against the target" onClose={() => setModal(null)}>
          <TargetLineChart points={trend} seriesLabel="Certificates Issued" targetLabel="Target" ariaLabel="Certificate issuance trend detail" max={200} unit="" />
          <table className="mt-3 w-full text-[12px]">
            <thead><tr className="text-left text-slate-500"><th className="py-1">Month</th><th className="py-1 text-right">Issued</th><th className="py-1 text-right">Target</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {trend.map((t) => (
                <tr key={t.key}>
                  <td className="py-1.5 font-medium text-[#0f1b3d]">{t.label}</td>
                  <td className={cn("py-1.5 text-right font-semibold", t.value >= t.target ? "text-emerald-600" : "text-rose-600")}>{t.value}</td>
                  <td className="py-1.5 text-right text-slate-500">{t.target}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </ModalShell>
      )}

      {modal?.kind === "statuses" && (
        <ModalShell title="Certificate status" subtitle={`${fmt(kpi.total)} certificates${hasFilters ? " in the current view" : ""}`} onClose={() => setModal(null)}>
          <ul className="space-y-1.5">
            {statuses.map((r) => (
              <li key={r.key}>
                <button type="button" onClick={() => { setStatusFilter(r.key); setModal(null); scrollToTable(); }} className="grid w-full grid-cols-[1fr_120px_60px] items-center gap-3 rounded px-1 py-1.5 text-left text-[12.5px] hover:bg-slate-50">
                  <span className="flex items-center gap-2 font-medium text-[#0f1b3d]"><span className="h-3 w-3 rounded-full" style={{ background: r.color }} />{r.label}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full" style={{ width: `${Math.max(1, pct(r.value, kpi.total))}%`, background: r.color }} /></span>
                  <span className="text-right font-semibold">{fmt(r.value)}</span>
                </button>
              </li>
            ))}
          </ul>
        </ModalShell>
      )}

      {modal?.kind === "departments" && (
        <ModalShell title="Certified departments" subtitle="Certificates and share of employees holding one" onClose={() => setModal(null)}>
          <DeptTable rows={departments} onPick={(d) => { setDept(d); setModal(null); scrollToTable(); }} active={dept} />
        </ModalShell>
      )}

      {modal?.kind === "updates" && (
        <ModalShell title="Recent certificate updates" subtitle={`${feed.length} updates`} onClose={() => setModal(null)}>
          {feed.length ? <ul className="space-y-1">{feed.map((u) => <UpdateRow key={u.id} u={u} onClick={() => { setSearch(u.employee); setModal(null); scrollToTable(); }} />)}</ul> : <Empty>No updates.</Empty>}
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

function ExpiryTable({ rows, onOpen }: { rows: OrgCertificate[]; onOpen: (id: string) => void }) {
  const tone = (d: number) => (d <= 30 ? "bg-rose-50 text-rose-600" : d <= 50 ? "bg-orange-50 text-orange-600" : d <= EXPIRY_WINDOW_DAYS - 30 ? "bg-amber-50 text-amber-600" : "bg-blue-50 text-blue-600");
  return (
    <table className="w-full text-[11.5px]">
      <thead>
        <tr className="bg-[#f8fafc] text-left text-[11px] font-medium text-slate-500">
          <th className="rounded-l-md px-2 py-1.5">Expiry Date</th>
          <th className="px-1 py-1.5">Employee</th>
          <th className="px-1 py-1.5">Course / Program</th>
          <th className="rounded-r-md px-1 py-1.5 text-right">Days Left</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {rows.map((c) => {
          const [, m, d] = c.expiryDate.split("-").map(Number);
          const left = daysLeft(c.expiryDate);
          return (
            <tr key={c.id} onClick={() => onOpen(c.id)} className="cursor-pointer hover:bg-slate-50">
              <td className="px-2 py-1.5">
                <span className="flex w-9 flex-col items-center rounded-md bg-slate-50 py-0.5 leading-none">
                  <span className="text-[9px] font-semibold uppercase text-slate-500">{MONTHS[m - 1]}</span>
                  <span className="mt-0.5 text-[15px] font-extrabold text-[#0f1b3d]">{String(d).padStart(2, "0")}</span>
                </span>
              </td>
              <td className="px-1 py-1.5"><span className="flex items-center gap-2 whitespace-nowrap text-[#0f1b3d]"><PersonAvatar name={c.employee} url={PEOPLE_PHOTOS[c.employee]} size={24} />{c.employee}</span></td>
              <td className="px-1 py-1.5 text-[#1a5cff]">{c.course}</td>
              <td className="px-1 py-1.5 text-right"><span className={cn("whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-semibold", tone(left))}>{left} days</span></td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function DeptTable({ rows, onPick, active }: { rows: { name: string; certificates: number; share: number }[]; onPick: (d: string) => void; active: string }) {
  return (
    <>
      <div className="grid grid-cols-[20px_1fr_44px_70px_32px] gap-2 rounded-md bg-[#f8fafc] px-2 py-1.5 text-[10.5px] font-medium text-slate-500"><span>#</span><span>Department</span><span className="text-right">Certs</span><span /><span className="text-right">% Emp.</span></div>
      <ol className="mt-1">
        {rows.map((r, i) => (
          <li key={r.name}>
            <button type="button" onClick={() => onPick(r.name)} title={`Show ${r.name}`} className={cn("grid w-full grid-cols-[20px_1fr_44px_70px_32px] items-center gap-2 rounded-md px-2 py-1.5 text-left text-[11.5px] hover:bg-slate-50", active === r.name && "bg-[#eef4ff]")}>
              <span className={cn("flex h-5 w-5 items-center justify-center rounded-full text-[10.5px] font-bold", i === 0 ? "bg-amber-100 text-amber-700" : i === 1 ? "bg-orange-50 text-orange-600" : "bg-slate-100 text-slate-600")}>{i + 1}</span>
              <span className="truncate text-[#0f1b3d]">{r.name}</span>
              <span className="text-right text-slate-700">{fmt(r.certificates)}</span>
              <span className="h-2 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-[#2563eb]" style={{ width: `${Math.min(100, r.share)}%` }} /></span>
              <span className="text-right text-slate-600">{r.share}%</span>
            </button>
          </li>
        ))}
      </ol>
    </>
  );
}

function UpdateRow({ u, onClick }: { u: OrgCertificateUpdate; onClick: () => void }) {
  return (
    <li>
      <button type="button" onClick={onClick} className="flex w-full items-start gap-3 rounded-lg px-1 py-1.5 text-left hover:bg-slate-50">
        <PersonAvatar name={u.employee} url={PEOPLE_PHOTOS[u.employee]} size={32} />
        <span className="min-w-0 flex-1 leading-snug">
          <span className="block text-[12px] font-semibold text-[#0f1b3d]">{u.employee}</span>
          <span className="block text-[11px] text-slate-600">{u.text}</span>
        </span>
        <span className="flex-none text-[10.5px] text-slate-400">{ago(u.at)}</span>
      </button>
    </li>
  );
}

function VerifyModal({ result, onClose, onCheck, lookup, onMarkVerified }: {
  result?: { certId: string; found?: string };
  onClose: () => void;
  onCheck: (certId: string) => void;
  lookup: (id: string) => OrgCertificate | undefined;
  onMarkVerified: (id: string) => void;
}) {
  const [value, setValue] = useState(result?.certId ?? "");
  const cert = result?.found ? lookup(result.found) : undefined;
  const valid = cert && cert.verification === "Verified" && (cert.status === "Active" || cert.status === "Expiring Soon");
  return (
    <ModalShell title="Verify certificate" subtitle="Check a certificate ID for authenticity" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (value.trim()) onCheck(value); }} className="flex gap-2">
        <input autoFocus value={value} onChange={(e) => setValue(e.target.value)} placeholder="e.g. CERT-2025-001" className="h-9 flex-1 rounded-lg border border-slate-200 px-3 font-mono text-[12.5px] uppercase focus:border-[#1a5cff] focus:outline-none" />
        <button type="submit" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1a5cff] px-3.5 text-xs font-semibold text-white hover:bg-[#1450e6]"><ShieldCheck className="h-4 w-4" />Check</button>
      </form>
      {result && (
        <div className={cn("mt-4 rounded-xl px-4 py-3 text-[12.5px]", !cert ? "bg-rose-50 text-rose-700" : valid ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800")}>
          {!cert ? (
            <p className="flex items-center gap-2 font-semibold"><XCircle className="h-4 w-4" />No certificate with ID “{result.certId.trim().toUpperCase()}” exists.</p>
          ) : (
            <>
              <p className="flex items-center gap-2 font-semibold">
                {valid ? <CheckCircle2 className="h-4 w-4" /> : <ShieldX className="h-4 w-4" />}
                {valid ? "Authentic and valid" : cert.status === "Revoked" ? "Revoked — not valid" : cert.status === "Expired" ? "Expired — not valid" : cert.status === "Pending" ? "Not issued yet (pending approval)" : "Issued, but not verified yet"}
              </p>
              <p className="mt-1">{cert.certId} · {cert.employee} · {cert.course}</p>
              <p className="text-[11.5px] opacity-80">Issued {fmtDate(cert.issueDate)} · expires {fmtDate(cert.expiryDate)}</p>
              {cert.verification === "Pending" && cert.status !== "Pending" && (
                <button type="button" onClick={() => onMarkVerified(cert.id)} className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#1a5cff] shadow-sm hover:bg-slate-50"><BadgeCheck className="h-3.5 w-3.5" />Mark as verified</button>
              )}
            </>
          )}
        </div>
      )}
    </ModalShell>
  );
}
