"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Award,
  BookOpen,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Coins,
  Download,
  Eye,
  FileText,
  GraduationCap,
  LayoutGrid,
  MoreHorizontal,
  Play,
  Plus,
  Printer,
  Search,
  Settings2,
  ShieldCheck,
  Siren,
  Target,
  Undo2,
  Users,
  XCircle,
  Zap,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import { Detail, Empty, Footer, MenuItem, ModalShell, Pages, PersonAvatar, PrimaryButton, QuoteHero, Select, Small } from "@/components/org-admin/ui";
import { useSession } from "@/components/providers/SessionProvider";
import { combineStatus, usePlatformCollection } from "@/lib/usePlatformCollection";
import {
  APPROVAL_DEPARTMENTS,
  APPROVAL_NOW,
  DAY_MS,
  DEFAULT_SLA,
  HOUR_MS,
  MONTH_START,
  PEOPLE_PHOTOS,
  PREV_MONTH_START,
  PREV_WEEK_START,
  PRIORITIES,
  REQUEST_STATUSES,
  REQUEST_TYPES,
  TREND_WEEKS,
  WEEK_START,
  type ActivityKind,
  type ApprovalActivity,
  type ApprovalPolicy,
  type ApprovalRequest,
  type Priority,
  type RequestStatus,
  type RequestType,
} from "@/lib/data/orgApprovals";
import { cn } from "@/lib/utils";

const FOOTER: [string, string] = ["People develop people. Together.", "Learn · Grow · Perform"];
const ALL_TYPES = "All Request Types";
const ALL_DEPTS = "All Departments";
const ALL_STATUSES = "All Statuses";
const RANGES = ["Jan 2025 – Present", "Last 7 days", "Last 30 days", "Dec 2024", "All time"] as const;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const pctChange = (now: number, prev: number) => (prev ? Math.round(((now - prev) / prev) * 100) : now ? 100 : 0);
const fmtDate = (ms: number) => { const d = new Date(ms); return `${MONTHS[d.getMonth()]} ${String(d.getDate()).padStart(2, "0")}, ${d.getFullYear()}`; };
const fmtDateTime = (ms: number) => { const d = new Date(ms); const h = d.getHours() % 12 || 12; return `${fmtDate(ms)} ${h}:${String(d.getMinutes()).padStart(2, "0")} ${d.getHours() < 12 ? "AM" : "PM"}`; };
function ago(ms: number) {
  const a = APPROVAL_NOW - ms;
  if (a < 60_000) return "Just now";
  if (a < HOUR_MS) return `${Math.floor(a / 60_000)} min ago`;
  if (a < DAY_MS) return `${Math.floor(a / HOUR_MS)} hour${a >= 2 * HOUR_MS ? "s" : ""} ago`;
  const d = Math.floor(a / DAY_MS);
  return `${d} day${d > 1 ? "s" : ""} ago`;
}
const isOpen = (r: ApprovalRequest) => r.status === "Pending" || r.status === "Under Review";
const reviewed = (r: ApprovalRequest) => r.status === "Approved" || r.status === "Rejected";
const inRange = (ms: number | null, a: number, b: number) => ms !== null && ms >= a && ms < b;

const TYPE_ICON: Record<RequestType, ReactNode> = {
  "Course Enrollment": <GraduationCap className="h-4 w-4 fill-[#1d4ed8] text-[#1d4ed8]" strokeWidth={1.4} />,
  "External Training Budget": <Coins className="h-4 w-4 fill-[#f6b23a] text-[#d97706]" strokeWidth={1.6} />,
  "Trainer Onboarding": <Users className="h-4 w-4 fill-[#1d4ed8] text-[#1d4ed8]" />,
  "Learning Plan Assignment": <BookOpen className="h-4 w-4 fill-[#1d4ed8] text-[#1d4ed8]" strokeWidth={1.4} />,
  "Certificate Issuance": <Award className="h-4 w-4 fill-[#1d4ed8] text-white" strokeWidth={1.6} />,
  "Assessment Exception": <FileText className="h-4 w-4 fill-[#1d4ed8] text-white" strokeWidth={1.6} />,
  "Compliance Extension": <ShieldCheck className="h-4 w-4 fill-[#1d4ed8] text-white" strokeWidth={1.6} />,
  "Other Request": <MoreHorizontal className="h-4 w-4 rounded-full bg-[#1d4ed8] text-white" strokeWidth={3} />,
};
const CATEGORY_LABEL: Record<RequestType, string> = {
  "Course Enrollment": "Course Enrollments",
  "External Training Budget": "External Training Budget",
  "Trainer Onboarding": "Trainer Requests",
  "Learning Plan Assignment": "Learning Plan Assignments",
  "Certificate Issuance": "Certificate Issuance",
  "Assessment Exception": "Assessment Exceptions",
  "Compliance Extension": "Compliance Extensions",
  "Other Request": "Other Requests",
};
const STATUS_STYLE: Record<RequestStatus, { pill: string; color: string; icon: ReactNode; label: string }> = {
  Pending: { pill: "border-[#fde3b0] bg-[#fff7e6] text-[#b45309]", color: "#f6b23a", icon: <span className="h-2 w-2 rounded-full bg-[#f59e0b]" />, label: "Pending" },
  Approved: { pill: "border-[#c6efd5] bg-[#eafaf0] text-[#15803d]", color: "#14b8a6", icon: <CheckCircle2 className="h-3.5 w-3.5 fill-[#16a34a] text-white" />, label: "Approved" },
  Rejected: { pill: "border-[#fecdd3] bg-[#fff1f2] text-[#be123c]", color: "#ef4444", icon: <XCircle className="h-3.5 w-3.5 fill-[#e11d48] text-white" />, label: "Rejected" },
  "Under Review": { pill: "border-[#cfe0fd] bg-[#eef4ff] text-[#1a5cff]", color: "#3b82f6", icon: <span className="h-2 w-2 rounded-full bg-[#2563eb]" />, label: "Under Review" },
  Revoked: { pill: "border-[#e2d4fb] bg-[#f4eeff] text-[#7c3aed]", color: "#a855f7", icon: <Undo2 className="h-3 w-3" />, label: "Revoked" },
  Cancelled: { pill: "border-slate-200 bg-slate-50 text-slate-500", color: "#94a3b8", icon: <span className="h-2 w-2 rounded-full bg-slate-400" />, label: "Others" },
};
const PRIORITY_PILL: Record<Priority, string> = { High: "bg-[#ffecee] text-[#c0263b]", Medium: "bg-[#fff6e3] text-[#b45309]", Low: "bg-[#eafaf0] text-[#15803d]" };
const PRIORITY_DOT: Record<Priority, string> = { High: "bg-[#ef4444]", Medium: "bg-[#f59e0b]", Low: "bg-[#22c55e]" };
const ACTIVITY_ICON: Record<ActivityKind, ReactNode> = {
  approved: <CheckCircle2 className="h-5 w-5 fill-[#16a34a] text-white" />,
  rejected: <XCircle className="h-5 w-5 fill-[#ef4444] text-white" />,
  submitted: <FileText className="h-5 w-5 fill-[#1d4ed8] text-white" strokeWidth={1.6} />,
  review: <Eye className="h-5 w-5 text-[#1d4ed8]" />,
  revoked: <Undo2 className="h-5 w-5 text-[#7c3aed]" />,
  policy: <Settings2 className="h-5 w-5 text-[#1d4ed8]" />,
  escalated: <Siren className="h-5 w-5 text-[#ef4444]" />,
};

type Modal =
  | { kind: "view"; id: string }
  | { kind: "reject"; ids: string[] }
  | { kind: "queue" }
  | { kind: "bulk" }
  | { kind: "policy" }
  | { kind: "export" }
  | { kind: "status" }
  | { kind: "activity" }
  | { kind: "urgent" }
  | { kind: "trend" }
  | { kind: "categories" }
  | null;

export function OrgApprovalsScreen() {
  const { user } = useSession();
  const actor = user.name || "HR-L&D Manager";
  const [requests, setRequests, s1, r1] = usePlatformCollection<ApprovalRequest>("org.approvalRequests");
  const [activity, setActivity, s2, r2] = usePlatformCollection<ApprovalActivity>("org.approvalActivity");
  const [policies, setPolicies, s3, r3] = usePlatformCollection<ApprovalPolicy>("org.approvalPolicies");
  const status = combineStatus(s1, s2, s3);

  const [type, setType] = useState<string>(ALL_TYPES);
  const [dept, setDept] = useState<string>(ALL_DEPTS);
  const [statusFilter, setStatusFilter] = useState<string>(ALL_STATUSES);
  const [range, setRange] = useState<string>(RANGES[0]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(8);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [menu, setMenu] = useState<string | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => setPage(1), [type, dept, statusFilter, range, search, perPage]);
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

  const sla = policies.find((p) => p.kind === "sla")?.sla ?? DEFAULT_SLA;
  const dueAt = (r: ApprovalRequest) => r.submittedAt + sla[r.priority] * HOUR_MS;
  const hasFilters = type !== ALL_TYPES || dept !== ALL_DEPTS || statusFilter !== ALL_STATUSES || range !== RANGES[0] || !!search.trim();
  const resetFilters = () => { setType(ALL_TYPES); setDept(ALL_DEPTS); setStatusFilter(ALL_STATUSES); setRange(RANGES[0]); setSearch(""); };
  const rangeBounds = useMemo((): [number, number] => {
    switch (range) {
      case "Last 7 days": return [APPROVAL_NOW - 7 * DAY_MS, Infinity];
      case "Last 30 days": return [APPROVAL_NOW - 30 * DAY_MS, Infinity];
      case "Dec 2024": return [PREV_MONTH_START, MONTH_START];
      case "All time": return [-Infinity, Infinity];
      default: return [MONTH_START, Infinity];
    }
  }, [range]);

  // filters without the date range — used for the "previous" side of each comparison and the trend
  const scoped = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter((r) => (type === ALL_TYPES || r.type === type) && (dept === ALL_DEPTS || r.department === dept) && (statusFilter === ALL_STATUSES || r.status === statusFilter) && (!q || `${r.title} ${r.requester} ${r.department} ${r.type}`.toLowerCase().includes(q)));
  }, [requests, type, dept, statusFilter, search]);
  // every current figure on the screen
  const visible = useMemo(() => scoped.filter((r) => r.submittedAt >= rangeBounds[0] && r.submittedAt < rangeBounds[1]), [scoped, rangeBounds]);
  const visibleIds = useMemo(() => new Set(visible.map((r) => r.id)), [visible]);

  const kpi = useMemo(() => {
    const cut = WEEK_START;
    const avg = (l: ApprovalRequest[]) => (l.length ? l.reduce((s, r) => s + (r.decidedAt! - r.submittedAt), 0) / l.length / DAY_MS : null);
    const weekRev = visible.filter((r) => reviewed(r) && inRange(r.decidedAt, WEEK_START, Infinity));
    const prevRev = scoped.filter((r) => reviewed(r) && inRange(r.decidedAt, PREV_WEEK_START, WEEK_START));
    const within = (l: ApprovalRequest[]) => (l.length ? (l.filter((r) => r.decidedAt! <= dueAt(r)).length / l.length) * 100 : null);
    const monthRev = visible.filter((r) => reviewed(r) && inRange(r.decidedAt, MONTH_START, Infinity));
    const prevMonthRev = scoped.filter((r) => reviewed(r) && inRange(r.decidedAt, PREV_MONTH_START, MONTH_START));
    const pending = visible.filter((r) => r.status === "Pending").length;
    const pendingThen = scoped.filter((r) => r.submittedAt <= cut && (r.reviewStartedAt ?? r.decidedAt ?? Infinity) > cut).length;
    const urgent = visible.filter((r) => isOpen(r) && r.urgent).length;
    const urgentThen = scoped.filter((r) => r.urgent && r.submittedAt <= cut && (r.decidedAt ?? Infinity) > cut).length;
    const approved = weekRev.filter((r) => r.status === "Approved").length;
    const rejected = weekRev.filter((r) => r.status === "Rejected").length;
    const now = avg(weekRev);
    const before = avg(prevRev);
    const slaNow = within(monthRev);
    const slaBefore = within(prevMonthRev);
    return {
      pending, pendingTrend: pctChange(pending, pendingThen),
      urgent, urgentTrend: pctChange(urgent, urgentThen),
      approved, approvedTrend: pctChange(approved, prevRev.filter((r) => r.status === "Approved").length),
      rejected, rejectedTrend: pctChange(rejected, prevRev.filter((r) => r.status === "Rejected").length),
      review: now, reviewTrend: now !== null && before ? Math.round(((now - before) / before) * 100) : 0,
      sla: slaNow === null ? null : Math.round(slaNow), slaTrend: slaNow !== null && slaBefore !== null ? Math.round(slaNow) - Math.round(slaBefore) : 0,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, scoped, sla]);

  const distribution = useMemo(() => {
    const week = (s: RequestStatus) => visible.filter((r) => r.status === s && inRange(r.decidedAt, WEEK_START, Infinity)).length;
    const rows = [
      { status: "Pending" as RequestStatus, value: visible.filter((r) => r.status === "Pending").length },
      { status: "Approved" as RequestStatus, value: week("Approved") },
      { status: "Rejected" as RequestStatus, value: week("Rejected") },
      { status: "Under Review" as RequestStatus, value: visible.filter((r) => r.status === "Under Review").length },
      { status: "Revoked" as RequestStatus, value: week("Revoked") },
      { status: "Cancelled" as RequestStatus, value: week("Cancelled") },
    ];
    return { rows, total: rows.reduce((s, r) => s + r.value, 0) };
  }, [visible]);

  const urgentList = useMemo(() => visible.filter((r) => isOpen(r) && r.urgent).sort((a, b) => b.submittedAt - a.submittedAt), [visible]);
  const categories = useMemo(() => REQUEST_TYPES.filter((t) => t !== "Other Request").map((t) => ({ type: t, value: visible.filter((r) => r.status === "Pending" && r.type === t).length })), [visible]);
  const trend = useMemo(() => TREND_WEEKS.map((w) => ({
    label: (() => { const d = new Date(w); return `${MONTHS[d.getMonth()]} ${d.getDate()}`; })(),
    submitted: scoped.filter((r) => inRange(r.submittedAt, w, w + 7 * DAY_MS)).length,
    approved: scoped.filter((r) => r.status === "Approved" && inRange(r.decidedAt, w, w + 7 * DAY_MS)).length,
    rejected: scoped.filter((r) => r.status === "Rejected" && inRange(r.decidedAt, w, w + 7 * DAY_MS)).length,
  })), [scoped]);
  const feed = useMemo(() => activity.filter((a) => (a.requestId ? visibleIds.has(a.requestId) || !requests.some((r) => r.id === a.requestId) && !hasFilters : !hasFilters)).sort((a, b) => b.at - a.at), [activity, visibleIds, requests, hasFilters]);

  const totalPages = Math.max(1, Math.ceil(visible.length / perPage));
  const safePage = Math.min(page, totalPages);
  const pageRows = visible.slice((safePage - 1) * perPage, safePage * perPage);

  /* ---------------- mutations ---------------- */

  const log = (text: string, detail: string, kind: ActivityKind, requestId: string | null) =>
    setActivity((list) => [{ id: uid("aa"), actor, text, detail, kind, requestId, at: Math.max(APPROVAL_NOW, ...list.map((a) => a.at)) + 60_000 }, ...list]);
  const stamp = () => Math.max(APPROVAL_NOW, ...requests.map((r) => r.decidedAt ?? 0)) + 60_000;
  const decide = (ids: string[], next: "Approved" | "Rejected", reason?: string) => {
    const targets = requests.filter((r) => ids.includes(r.id) && isOpen(r));
    if (!targets.length) return setToast("Only pending or in-review requests can be decided.");
    const t = stamp();
    setRequests((list) => list.map((r) => (targets.some((x) => x.id === r.id) ? { ...r, status: next, decidedAt: t, decidedBy: actor, reviewStartedAt: r.reviewStartedAt ?? t, reason: next === "Rejected" ? reason ?? "Not approved" : null } : r)));
    targets.forEach((r) => log(next === "Approved" ? "approved" : "rejected", `${r.type} Request`, next === "Approved" ? "approved" : "rejected", r.id));
    setSelected(new Set());
    setToast(`${targets.length} request${targets.length > 1 ? "s" : ""} ${next.toLowerCase()}.`);
  };
  const startReview = (ids: string[]) => {
    const targets = requests.filter((r) => ids.includes(r.id) && r.status === "Pending");
    if (!targets.length) return setToast("Only pending requests can move to review.");
    const t = stamp();
    setRequests((list) => list.map((r) => (targets.some((x) => x.id === r.id) ? { ...r, status: "Under Review", reviewStartedAt: t } : r)));
    targets.forEach((r) => log("started reviewing", `${r.type} Request`, "review", r.id));
    setToast(`${targets.length} request${targets.length > 1 ? "s" : ""} moved to review.`);
  };
  const toggleUrgent = (r: ApprovalRequest) => {
    setRequests((list) => list.map((x) => (x.id === r.id ? { ...x, urgent: !x.urgent } : x)));
    log(r.urgent ? "removed urgency from" : "escalated", r.title, "escalated", r.id);
    setToast(r.urgent ? `${r.title} is no longer urgent.` : `${r.title} marked urgent.`);
  };
  const revoke = (r: ApprovalRequest) => {
    setRequests((list) => list.map((x) => (x.id === r.id ? { ...x, status: "Revoked", decidedAt: stamp(), decidedBy: actor } : x)));
    log("revoked", `${r.type} approval`, "revoked", r.id);
    setToast(`Approval for ${r.title} revoked.`);
  };
  const cancel = (r: ApprovalRequest) => {
    setRequests((list) => list.map((x) => (x.id === r.id ? { ...x, status: "Cancelled", decidedAt: stamp(), decidedBy: actor, reason: "Cancelled by HR-L&D" } : x)));
    log("cancelled", r.title, "rejected", r.id);
    setToast(`${r.title} cancelled.`);
  };
  const exportCsv = (rows: ApprovalRequest[], name: string) => {
    if (!rows.length) return setToast("Nothing to export.");
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const csv = ["Request,Type,Requested by,Department,Submitted,Priority,Urgent,Status,Decided,Decided by,Review days,Within SLA,Reason",
      ...rows.map((r) => [r.title, r.type, r.requester, r.department, fmtDateTime(r.submittedAt), r.priority, r.urgent ? "Yes" : "No", r.status, r.decidedAt ? fmtDateTime(r.decidedAt) : "", r.decidedBy ?? "", reviewed(r) ? ((r.decidedAt! - r.submittedAt) / DAY_MS).toFixed(1) : "", reviewed(r) ? (r.decidedAt! <= dueAt(r) ? "Yes" : "No") : "", r.reason ?? ""].map(esc).join(","))].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setToast(`Exported ${rows.length} request${rows.length > 1 ? "s" : ""}.`);
  };

  const shell = (children: ReactNode) => (
    <AppShell screenLabel="Screen 20" sidebarFooter={FOOTER} showHeaderTitle={false} searchPlaceholder="Search for employees, courses, trainers, or anything...">
      {children}
    </AppShell>
  );

  if (status !== "ready") return shell(<PlatformDataState status={status} onRetry={() => { void r1(); void r2(); void r3(); }} />);

  const selectedIds = [...selected].filter((id) => requests.some((r) => r.id === id));
  const viewing = modal?.kind === "view" ? requests.find((r) => r.id === modal.id) : undefined;

  return shell(
    <>
      <QuoteHero
        breadcrumb="Organization Admin / HR-L&D — Screen 20"
        title="Approval Center"
        description="Review, approve, reject, and track training, learning, and compliance requests across the organization."
        stats={[
          { icon: <Building2 className="h-4 w-4" />, label: "Acme Corp" },
          { icon: <Users className="h-4 w-4" />, label: "860 employees", href: "/employees" },
          { icon: <LayoutGrid className="h-4 w-4" />, label: "12 departments", href: "/departments" },
          { icon: <CalendarDays className="h-4 w-4" />, label: "A more skilled tomorrow, together." },
        ]}
        tagline={"Plan today\nBuild skills tomorrow\nStronger together"}
        backdrop="alpine"
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi icon={<FileText className="h-6 w-6 fill-[#1d4ed8] text-white" strokeWidth={1.6} />} tone="bg-[#e9f1ff]" label="Total Pending Approvals" value={String(kpi.pending)} trend={kpi.pendingTrend} period="last week" badUp onClick={() => setStatusFilter("Pending")} />
        <Kpi icon={<Siren className="h-6 w-6 fill-[#ef4444] text-[#ef4444]" strokeWidth={1.6} />} tone="bg-[#fff1f1]" label="Urgent Requests" value={String(kpi.urgent)} trend={kpi.urgentTrend} period="last week" badUp onClick={() => setModal({ kind: "urgent" })} />
        <Kpi icon={<CheckCircle2 className="h-7 w-7 fill-[#16a34a] text-white" />} tone="bg-[#e2f6ee]" label="Approved This Week" value={String(kpi.approved)} trend={kpi.approvedTrend} period="last week" onClick={() => setStatusFilter("Approved")} />
        <Kpi icon={<XCircle className="h-7 w-7 fill-[#ef4444] text-white" />} tone="bg-[#fff1f1]" label="Rejected This Week" value={String(kpi.rejected)} trend={kpi.rejectedTrend} period="last week" badUp onClick={() => setStatusFilter("Rejected")} />
        <Kpi icon={<Clock className="h-6 w-6 text-[#1d4ed8]" strokeWidth={2.4} />} tone="bg-[#e9f1ff]" label="Avg Review Time" value={kpi.review === null ? "—" : `${kpi.review.toFixed(1)} days`} trend={kpi.reviewTrend} period="last week" badUp onClick={() => setModal({ kind: "queue" })} />
        <Kpi icon={<Target className="h-6 w-6 text-[#1d4ed8]" strokeWidth={2.6} />} tone="bg-[#e9f1ff]" label="SLA Compliance" value={kpi.sla === null ? "—" : `${kpi.sla}%`} trend={kpi.slaTrend} period="last month" onClick={() => setModal({ kind: "policy" })} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-4">
          {/* DIRECTORY */}
          <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="flex flex-col gap-3 p-4 pb-3">
              <div>
                <h2 className="text-[17px] font-bold text-[#0f2a6b]">Approval Request Directory</h2>
                <p className="text-[12px] text-[#3b5998]">View, filter, and manage all learning and training related approval requests.</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Select value={type} onChange={setType} options={[ALL_TYPES, ...REQUEST_TYPES]} label="Request type" className="w-[140px] [&_select]:pl-2 [&_select]:pr-6 [&_select]:text-[11.5px]" />
                <Select value={dept} onChange={setDept} options={[ALL_DEPTS, ...APPROVAL_DEPARTMENTS]} label="Department" className="w-[126px] [&_select]:pl-2 [&_select]:pr-6 [&_select]:text-[11.5px]" />
                <Select value={statusFilter} onChange={setStatusFilter} options={[ALL_STATUSES, ...REQUEST_STATUSES]} label="Status" className="w-[110px] [&_select]:pl-2 [&_select]:pr-6 [&_select]:text-[11.5px]" />
                <div className="relative w-[150px]">
                  <CalendarDays className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a5cff]" />
                  <select value={range} onChange={(e) => setRange(e.target.value)} aria-label="Date range" className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-7 pr-6 text-[11.5px] font-medium text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none">{RANGES.map((r) => <option key={r}>{r}</option>)}</select>
                  <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                </div>
                <div className="relative min-w-[130px] flex-1">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a5cff]" strokeWidth={2.4} />
                  <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search requests..." className="h-9 w-full rounded-lg border border-slate-200 bg-[#f8fbff] pl-8 pr-2 text-[12px] placeholder:text-slate-500 focus:border-[#1a5cff] focus:outline-none" />
                </div>
                {hasFilters && <button type="button" onClick={resetFilters} className="h-9 rounded-lg bg-[#eef4ff] px-3 text-[12px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Reset</button>}
              </div>
              {selectedIds.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg bg-[#f5f8ff] px-3 py-2 text-[12px]">
                  <span className="font-semibold text-[#0f1b3d]">{selectedIds.length} selected</span>
                  <Small onClick={() => decide(selectedIds, "Approved")} icon={<CheckCircle2 className="h-3.5 w-3.5" />}>Approve</Small>
                  <Small onClick={() => setModal({ kind: "reject", ids: selectedIds })} icon={<XCircle className="h-3.5 w-3.5" />}>Reject</Small>
                  <Small onClick={() => startReview(selectedIds)} icon={<Eye className="h-3.5 w-3.5" />}>Start review</Small>
                  <Small onClick={() => exportCsv(requests.filter((r) => selected.has(r.id)), "selected-requests")} icon={<Download className="h-3.5 w-3.5" />}>Export</Small>
                  <button type="button" onClick={() => setSelected(new Set())} className="ml-auto text-slate-500 hover:text-slate-700">Clear</button>
                </div>
              )}
            </div>
            <div className="mx-4 overflow-x-auto rounded-lg border border-[#e3eaf5]">
              <table className="w-full min-w-[720px] text-[11px]">
                <thead>
                  <tr className="whitespace-nowrap bg-[#eef4ff] text-left text-[11px] font-semibold text-[#0f2a6b]">
                    <th className="w-7 py-2.5 pl-3"><input type="checkbox" aria-label="Select page" className="h-3.5 w-3.5 accent-[#1a5cff]" checked={pageRows.length > 0 && pageRows.every((r) => selected.has(r.id))} onChange={() => { const all = pageRows.every((r) => selected.has(r.id)); setSelected((prev) => { const n = new Set(prev); pageRows.forEach((r) => (all ? n.delete(r.id) : n.add(r.id))); return n; }); }} /></th>
                    <th className="px-2 py-2.5">Request Title</th>
                    <th className="px-1 py-2.5">Request Type</th>
                    <th className="px-1 py-2.5">Requested By</th>
                    <th className="px-1 py-2.5">Department</th>
                    <th className="px-1 py-2.5">Submitted Date</th>
                    <th className="px-1 py-2.5">Priority</th>
                    <th className="px-1 py-2.5">Status</th>
                    <th className="px-1 py-2.5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8eef7] text-[#1e3a6e]">
                  {pageRows.map((r) => (
                    <tr key={r.id} className={cn("hover:bg-[#f8fbff]", selected.has(r.id) && "bg-[#f5f8ff]")}>
                      <td className="py-2 pl-3"><input type="checkbox" aria-label={`Select ${r.title}`} className="h-3.5 w-3.5 accent-[#1a5cff]" checked={selected.has(r.id)} onChange={() => setSelected((prev) => { const n = new Set(prev); if (n.has(r.id)) n.delete(r.id); else n.add(r.id); return n; })} /></td>
                      <td className="max-w-[150px] px-2 py-2"><button type="button" onClick={() => setModal({ kind: "view", id: r.id })} className="text-left leading-snug text-[#1d4ed8] hover:underline">{r.title}{r.urgent && isOpen(r) && <Siren className="ml-1 inline h-3 w-3 text-rose-500" />}</button></td>
                      <td className="px-1 py-2"><button type="button" onClick={() => setType(r.type)} className="flex items-center gap-1.5 text-left leading-tight hover:text-[#1a5cff]"><span className="flex-none">{TYPE_ICON[r.type]}</span>{r.type}</button></td>
                      <td className="px-1 py-2"><span className="flex items-center gap-1.5 leading-tight"><PersonAvatar name={r.requester} url={PEOPLE_PHOTOS[r.requester]} size={24} />{r.requester}</span></td>
                      <td className="px-1 py-2 leading-tight"><button type="button" onClick={() => setDept(r.department)} className="text-left hover:text-[#1a5cff]">{r.department}</button></td>
                      <td className="whitespace-nowrap px-1 py-2">{fmtDate(r.submittedAt)}</td>
                      <td className="px-1 py-2"><span className={cn("inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10.5px] font-medium", PRIORITY_PILL[r.priority])}><span className={cn("h-1.5 w-1.5 rounded-full", PRIORITY_DOT[r.priority])} />{r.priority}</span></td>
                      <td className="px-1 py-2"><button type="button" onClick={() => setStatusFilter((s) => (s === r.status ? ALL_STATUSES : r.status))} className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-1.5 py-0.5 text-[10.5px] font-medium", STATUS_STYLE[r.status].pill)}>{STATUS_STYLE[r.status].icon}{r.status}</button></td>
                      <td className="px-1 py-2 text-center">
                        <div className="relative inline-block" data-menu={r.id}>
                          <button type="button" aria-label={`Actions for ${r.title}`} onClick={() => setMenu((m) => (m === r.id ? null : r.id))} className="rounded-md p-1 text-[#1a5cff] hover:bg-[#eef4ff]"><MoreHorizontal className="h-5 w-5" strokeWidth={2.6} /></button>
                          {menu === r.id && (
                            <div role="menu" className="absolute right-0 top-7 z-30 w-48 overflow-hidden rounded-xl border border-slate-100 bg-white py-1 text-left shadow-lg">
                              <MenuItem icon={<Eye className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "view", id: r.id }); }}>View details</MenuItem>
                              {isOpen(r) && <MenuItem icon={<CheckCircle2 className="h-4 w-4" />} onClick={() => { setMenu(null); decide([r.id], "Approved"); }}>Approve</MenuItem>}
                              {isOpen(r) && <MenuItem icon={<XCircle className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "reject", ids: [r.id] }); }}>Reject</MenuItem>}
                              {r.status === "Pending" && <MenuItem icon={<Play className="h-4 w-4" />} onClick={() => { setMenu(null); startReview([r.id]); }}>Start review</MenuItem>}
                              {isOpen(r) && <MenuItem icon={<Siren className="h-4 w-4" />} onClick={() => { setMenu(null); toggleUrgent(r); }}>{r.urgent ? "Remove urgency" : "Mark urgent"}</MenuItem>}
                              {r.status === "Approved" && <MenuItem icon={<Undo2 className="h-4 w-4" />} onClick={() => { setMenu(null); revoke(r); }}>Revoke approval</MenuItem>}
                              {isOpen(r) && <><div className="my-1 border-t border-slate-100" /><MenuItem danger icon={<XCircle className="h-4 w-4" />} onClick={() => { setMenu(null); cancel(r); }}>Cancel request</MenuItem></>}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!pageRows.length && <tr><td colSpan={9} className="px-4 py-10 text-center text-[12.5px] text-slate-500">No requests match these filters. <button type="button" onClick={resetFilters} className="font-semibold text-[#1a5cff] hover:underline">Reset filters</button></td></tr>}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[11.5px] text-[#3b5998]">
              <span>Showing {visible.length ? (safePage - 1) * perPage + 1 : 0}–{Math.min(safePage * perPage, visible.length)} of {visible.length} request{visible.length === 1 ? "" : "s"}</span>
              <Pages page={safePage} total={totalPages} onChange={setPage} edges />
              <Select value={`${perPage} per page`} onChange={(v) => setPerPage(Number(v.split(" ")[0]))} options={["8 per page", "10 per page", "25 per page"]} label="Rows per page" className="w-[110px] [&_select]:text-[11.5px]" />
            </div>
          </section>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)_minmax(0,0.85fr)]">
            <Card title="Urgent Requests" action="View All" onAction={() => setModal({ kind: "urgent" })}>
              {urgentList.length ? <ul className="divide-y divide-slate-100">{urgentList.slice(0, 5).map((r) => <UrgentRow key={r.id} r={r} onClick={() => setModal({ kind: "view", id: r.id })} />)}</ul> : <Empty>No urgent requests in this view.</Empty>}
            </Card>
            <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
              <div className="mb-1 flex items-center justify-between gap-2">
                <h2 className="min-w-0 text-[15px] font-bold leading-tight text-[#0f2a6b]">Approval Trend <span className="whitespace-nowrap text-[11px] font-medium text-[#3b5998]">(Last 6 Weeks)</span></h2>
                <button type="button" onClick={() => setModal({ kind: "trend" })} className="flex-none text-[12px] font-medium text-[#1a5cff] hover:underline">View Details</button>
              </div>
              <TrendChart rows={trend} />
            </section>
            <Card title="Quick Actions">
              <div className="flex flex-col gap-2">
                <QuickRow icon={<CheckCircle2 className="h-6 w-6 fill-[#1d4ed8] text-white" />} title="Review Requests" sub="View and act on pending approvals" onClick={() => setModal({ kind: "queue" })} badge={kpi.pending + visible.filter((r) => r.status === "Under Review").length} />
                <QuickRow icon={<Users className="h-6 w-6 fill-[#1d4ed8] text-[#1d4ed8]" />} title="Bulk Approve" sub="Approve multiple requests" onClick={() => setModal({ kind: "bulk" })} />
                <QuickRow icon={<Settings2 className="h-6 w-6 text-[#1d4ed8]" strokeWidth={2.4} />} title="Create Policy" sub="Set approval rules and workflows" onClick={() => setModal({ kind: "policy" })} />
                <QuickRow icon={<Download className="h-6 w-6 text-[#1d4ed8]" strokeWidth={2.6} />} title="Export Approval Report" sub="Download report (Excel / PDF)" onClick={() => setModal({ kind: "export" })} />
              </div>
            </Card>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="flex min-w-0 flex-col gap-4">
          <Card title="Approval Status Distribution" action="View Details" onAction={() => setModal({ kind: "status" })}>
            <div className="flex items-center gap-3">
              <StatusDonut rows={distribution.rows} total={distribution.total} pending={kpi.pending} onSelect={(s) => setStatusFilter((x) => (x === s ? ALL_STATUSES : s))} />
              <ul className="min-w-0 flex-1 space-y-1">
                {distribution.rows.map((r) => (
                  <li key={r.status}>
                    <button type="button" onClick={() => setStatusFilter((x) => (x === r.status ? ALL_STATUSES : r.status))} className={cn("flex w-full items-center justify-between gap-1 rounded px-1 py-0.5 text-[11.5px] hover:bg-slate-50", statusFilter === r.status && "bg-[#eef4ff]")}>
                      <span className="flex min-w-0 items-center gap-2 text-[#1e3a6e]"><span className="h-3 w-3 flex-none rounded-full" style={{ background: STATUS_STYLE[r.status].color }} />{STATUS_STYLE[r.status].label}</span>
                      <span className="whitespace-nowrap font-bold text-[#1d40d8]">{r.value} ({distribution.total ? Math.round((r.value / distribution.total) * 100) : 0}%)</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <p className="mt-1 text-[10px] text-slate-400">Open requests plus this week&apos;s decisions</p>
          </Card>

          <Card title="Recent Approval Activity" action="View All" onAction={() => setModal({ kind: "activity" })}>
            {feed.length ? <ul className="divide-y divide-slate-100">{feed.slice(0, 5).map((a) => <ActivityRow key={a.id} a={a} onClick={() => a.requestId && requests.some((r) => r.id === a.requestId) && setModal({ kind: "view", id: a.requestId })} />)}</ul> : <Empty>No activity for these requests.</Empty>}
          </Card>

          <Card title="Pending by Category" action="View All" onAction={() => setModal({ kind: "categories" })}>
            <ul className="divide-y divide-slate-100 rounded-lg border border-slate-100">
              {categories.map((c) => (
                <li key={c.type}>
                  <button type="button" onClick={() => { setType(c.type); setStatusFilter("Pending"); }} className="flex w-full items-center gap-2.5 px-2.5 py-1.5 text-left hover:bg-slate-50">
                    <span className="flex w-5 flex-none justify-center">{TYPE_ICON[c.type]}</span>
                    <span className="min-w-0 flex-1 truncate text-[11.5px] text-[#1e3a6e]">{CATEGORY_LABEL[c.type]}</span>
                    <span className="text-[12px] font-semibold text-[#0f2a6b]">{c.value}</span>
                    <ChevronRight className="h-4 w-4 flex-none text-[#1d4ed8]" />
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      {/* ---------------- modals ---------------- */}

      {viewing && (
        <ModalShell title={viewing.title} subtitle={`${viewing.type} · ${viewing.department}`} onClose={() => setModal(null)}>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className={cn("inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium", STATUS_STYLE[viewing.status].pill)}>{STATUS_STYLE[viewing.status].icon}{viewing.status}</span>
            <span className={cn("inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium", PRIORITY_PILL[viewing.priority])}>{viewing.priority} priority</span>
            {viewing.urgent && <span className="inline-flex items-center gap-1 rounded bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-600"><Siren className="h-3 w-3" />Urgent</span>}
          </div>
          <dl className="grid grid-cols-2 gap-3 text-xs">
            <Detail label="Requested by" value={viewing.requester} />
            <Detail label="Submitted" value={fmtDateTime(viewing.submittedAt)} />
            <Detail label="SLA due" value={`${fmtDateTime(dueAt(viewing))}${isOpen(viewing) && APPROVAL_NOW > dueAt(viewing) ? " (overdue)" : ""}`} />
            {viewing.reviewStartedAt && viewing.status === "Under Review" && <Detail label="Review started" value={fmtDateTime(viewing.reviewStartedAt)} />}
            {viewing.decidedAt && <Detail label={viewing.status} value={`${fmtDateTime(viewing.decidedAt)} by ${viewing.decidedBy}`} />}
            {reviewed(viewing) && <Detail label="Review time" value={`${((viewing.decidedAt! - viewing.submittedAt) / DAY_MS).toFixed(1)} days · ${viewing.decidedAt! <= dueAt(viewing) ? "within SLA" : "SLA missed"}`} />}
            {viewing.reason && <Detail label="Reason" value={viewing.reason} />}
          </dl>
          <Footer>
            {isOpen(viewing) && <button type="button" onClick={() => toggleUrgent(viewing)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Siren className="h-3.5 w-3.5" />{viewing.urgent ? "Remove urgency" : "Mark urgent"}</button>}
            {viewing.status === "Pending" && <button type="button" onClick={() => startReview([viewing.id])} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Play className="h-3.5 w-3.5" />Start review</button>}
            {isOpen(viewing) && <button type="button" onClick={() => setModal({ kind: "reject", ids: [viewing.id] })} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"><XCircle className="h-3.5 w-3.5" />Reject</button>}
            {isOpen(viewing) && <PrimaryButton onClick={() => { decide([viewing.id], "Approved"); setModal(null); }}><CheckCircle2 className="h-3.5 w-3.5" />Approve</PrimaryButton>}
            {viewing.status === "Approved" && <button type="button" onClick={() => { revoke(viewing); setModal(null); }} className="inline-flex items-center gap-1.5 rounded-lg border border-violet-200 px-3 py-2 text-xs font-semibold text-violet-600 hover:bg-violet-50"><Undo2 className="h-3.5 w-3.5" />Revoke</button>}
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "reject" && <RejectModal count={modal.ids.length} onClose={() => setModal(null)} onReject={(reason) => { decide(modal.ids, "Rejected", reason); setModal(null); }} />}

      {modal?.kind === "queue" && (
        <ModalShell title="Review queue" subtitle="Open requests, soonest SLA first" onClose={() => setModal(null)}>
          <ul className="max-h-[58vh] divide-y divide-slate-100 overflow-y-auto">
            {visible.filter(isOpen).sort((a, b) => dueAt(a) - dueAt(b)).map((r) => {
              const left = dueAt(r) - APPROVAL_NOW;
              return (
                <li key={r.id} className="flex items-center gap-2 py-2">
                  <span className="flex w-5 flex-none justify-center">{TYPE_ICON[r.type]}</span>
                  <button type="button" onClick={() => setModal({ kind: "view", id: r.id })} className="min-w-0 flex-1 text-left leading-snug"><span className="block truncate text-[12.5px] font-semibold text-[#0f2a6b]">{r.title}</span><span className="block text-[11px] text-slate-500">{r.requester} · {r.status}</span></button>
                  <span className={cn("w-[76px] flex-none rounded px-1.5 py-0.5 text-center text-[10.5px] font-medium", left < 0 ? "bg-rose-50 text-rose-600" : left < DAY_MS ? "bg-amber-50 text-amber-700" : "bg-slate-50 text-slate-500")}>{left < 0 ? `${Math.ceil(-left / HOUR_MS)}h overdue` : `${Math.floor(left / HOUR_MS)}h left`}</span>
                  <button type="button" onClick={() => setModal({ kind: "reject", ids: [r.id] })} className="rounded-md p-1 text-rose-500 hover:bg-rose-50" aria-label={`Reject ${r.title}`}><XCircle className="h-4 w-4" /></button>
                  <button type="button" onClick={() => decide([r.id], "Approved")} className="rounded-md bg-[#22b573] px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#1a9d62]">Approve</button>
                </li>
              );
            })}
            {!visible.some(isOpen) && <Empty>The queue is empty.</Empty>}
          </ul>
        </ModalShell>
      )}

      {modal?.kind === "bulk" && <BulkModal rows={visible.filter(isOpen)} onClose={() => setModal(null)} onApprove={(ids) => { decide(ids, "Approved"); setModal(null); }} />}

      {modal?.kind === "policy" && (
        <PolicyModal policies={policies} pendingMatches={(t, p) => requests.filter((r) => r.status === "Pending" && r.type === t && r.priority === p).length} onClose={() => setModal(null)}
          onSaveSla={(next) => { setPolicies((list) => list.map((p) => (p.kind === "sla" ? { ...p, sla: next } : p))); log("updated SLA targets", `High ${next.High}h · Medium ${next.Medium}h · Low ${next.Low}h`, "policy", null); setToast("SLA targets saved — compliance recalculated."); }}
          onAdd={(rule) => { setPolicies((list) => [...list, rule]); log("created policy", rule.name, "policy", null); setToast(`Policy "${rule.name}" created.`); }}
          onToggle={(id) => setPolicies((list) => list.map((p) => (p.id === id ? { ...p, active: !p.active } : p)))}
          onRemove={(id) => setPolicies((list) => list.filter((p) => p.id !== id))}
          onRun={(rule) => { const ids = requests.filter((r) => r.status === "Pending" && r.type === rule.requestType && r.priority === rule.priority).map((r) => r.id); if (!ids.length) return setToast("No pending requests match this rule."); decide(ids, "Approved"); }}
        />
      )}

      {modal?.kind === "export" && (
        <ModalShell title="Export approval report" subtitle={`${visible.length} requests in this view`} onClose={() => setModal(null)}>
          <p className="text-[12.5px] text-slate-600">The CSV opens in Excel. Use Print to save the screen as a PDF.</p>
          <Footer>
            <button type="button" onClick={() => { setModal(null); setTimeout(() => window.print(), 50); }} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Printer className="h-3.5 w-3.5" />Print / PDF</button>
            <PrimaryButton onClick={() => { exportCsv(visible, "approval-report"); setModal(null); }}><Download className="h-3.5 w-3.5" />Excel (CSV)</PrimaryButton>
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "status" && (
        <ModalShell title="Approval status" subtitle="Open requests and this week's decisions" onClose={() => setModal(null)}>
          <ul className="space-y-2.5">
            {distribution.rows.map((r) => (
              <li key={r.status}>
                <button type="button" onClick={() => { setStatusFilter(r.status); setModal(null); }} className="w-full text-left">
                  <div className="mb-1 flex justify-between text-[12.5px]"><span className="font-medium text-[#0f1b3d]">{r.status === "Cancelled" ? "Others (cancelled)" : r.status}</span><span className="text-slate-500">{r.value}</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${distribution.total ? (r.value / distribution.total) * 100 : 0}%`, background: STATUS_STYLE[r.status].color }} /></div>
                </button>
              </li>
            ))}
          </ul>
        </ModalShell>
      )}

      {modal?.kind === "activity" && (
        <ModalShell title="Approval activity" subtitle={`${feed.length} events`} onClose={() => setModal(null)}>
          <ul className="max-h-[58vh] divide-y divide-slate-100 overflow-y-auto">{feed.map((a) => <ActivityRow key={a.id} a={a} onClick={() => a.requestId && requests.some((r) => r.id === a.requestId) && setModal({ kind: "view", id: a.requestId })} />)}</ul>
        </ModalShell>
      )}

      {modal?.kind === "urgent" && (
        <ModalShell title="Urgent requests" subtitle={`${urgentList.length} open`} onClose={() => setModal(null)}>
          <ul className="max-h-[58vh] divide-y divide-slate-100 overflow-y-auto">{urgentList.map((r) => <UrgentRow key={r.id} r={r} onClick={() => setModal({ kind: "view", id: r.id })} />)}</ul>
          {urgentList.length > 0 && <Footer><PrimaryButton onClick={() => setModal({ kind: "queue" })}>Open review queue</PrimaryButton></Footer>}
        </ModalShell>
      )}

      {modal?.kind === "trend" && (
        <ModalShell title="Approval trend" subtitle="Weekly volume (weeks start on Sunday)" onClose={() => setModal(null)}>
          <table className="w-full text-[12px]">
            <thead><tr className="text-left text-slate-500"><th className="py-1">Week of</th><th className="py-1 text-right">Submitted</th><th className="py-1 text-right">Approved</th><th className="py-1 text-right">Rejected</th><th className="py-1 text-right">Approval rate</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{trend.map((t) => <tr key={t.label}><td className="py-1.5 font-medium text-[#0f1b3d]">{t.label}</td><td className="py-1.5 text-right">{t.submitted}</td><td className="py-1.5 text-right">{t.approved}</td><td className="py-1.5 text-right">{t.rejected}</td><td className="py-1.5 text-right">{t.approved + t.rejected ? Math.round((t.approved / (t.approved + t.rejected)) * 100) : 0}%</td></tr>)}</tbody>
          </table>
        </ModalShell>
      )}

      {modal?.kind === "categories" && (
        <ModalShell title="Open requests by category" onClose={() => setModal(null)}>
          <table className="w-full text-[12px]">
            <thead><tr className="text-left text-slate-500"><th className="py-1">Category</th><th className="py-1 text-right">Pending</th><th className="py-1 text-right">Under review</th><th className="py-1 text-right">Overdue</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {REQUEST_TYPES.map((t) => {
                const open = visible.filter((r) => r.type === t && isOpen(r));
                return <tr key={t} className="cursor-pointer hover:bg-slate-50" onClick={() => { setType(t); setStatusFilter(ALL_STATUSES); setModal(null); }}><td className="py-1.5 font-medium text-[#0f1b3d]">{CATEGORY_LABEL[t]}</td><td className="py-1.5 text-right">{open.filter((r) => r.status === "Pending").length}</td><td className="py-1.5 text-right">{open.filter((r) => r.status === "Under Review").length}</td><td className="py-1.5 text-right text-rose-600">{open.filter((r) => dueAt(r) < APPROVAL_NOW).length}</td></tr>;
              })}
            </tbody>
          </table>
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

function Kpi({ icon, tone, label, value, trend, period, badUp, onClick }: { icon: ReactNode; tone: string; label: string; value: string; trend: number; period: string; badUp?: boolean; onClick: () => void }) {
  const good = badUp ? trend <= 0 : trend >= 0;
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-2.5 rounded-2xl border border-[#e3ebf8] bg-white px-3 py-3 text-left shadow-[0_2px_8px_rgba(26,92,255,0.05)] transition-all hover:border-[#bfd6fd] hover:shadow-md">
      <span className={cn("flex h-10 w-10 flex-none items-center justify-center rounded-xl", tone)}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[10.5px] font-medium leading-tight text-[#1d3a8a]">{label}</span>
        <span className="mt-1 block whitespace-nowrap text-[23px] font-extrabold leading-none tracking-tight text-[#1d40d8]">{value}</span>
        <span className={cn("mt-1.5 flex items-center gap-1 whitespace-nowrap text-[10px] leading-tight", good ? "text-[#16a34a]" : "text-[#e11d48]")}>
          <svg viewBox="0 0 12 12" className={cn("h-3 w-3", trend < 0 && "rotate-180")} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 10.5V1.8M2.5 5.2 6 1.6l3.5 3.6" /></svg>
          <span>{Math.abs(trend)}%<span className="text-[#3b5998]"> vs. {period}</span></span>
        </span>
      </span>
    </button>
  );
}

function Card({ title, action, onAction, children }: { title: string; action?: string; onAction?: () => void; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="whitespace-nowrap text-[15px] font-bold text-[#0f2a6b]">{title}</h2>
        {action && <button type="button" onClick={onAction} className="flex-none text-[12px] font-medium text-[#1a5cff] hover:underline">{action}</button>}
      </div>
      {children}
    </section>
  );
}

function StatusDonut({ rows, total, pending, onSelect }: { rows: { status: RequestStatus; value: number }[]; total: number; pending: number; onSelect: (s: RequestStatus) => void }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="relative h-[136px] w-[136px] flex-none">
      <svg viewBox="0 0 130 130" className="h-full w-full -rotate-90">
        <circle cx="65" cy="65" r={r} fill="none" stroke="#eef2f8" strokeWidth="19" />
        {rows.map((x) => {
          if (!x.value || !total) return null;
          const len = (x.value / total) * c;
          const el = <circle key={x.status} cx="65" cy="65" r={r} fill="none" stroke={STATUS_STYLE[x.status].color} strokeWidth="19" strokeDasharray={`${Math.max(len - 1.2, 0.5)} ${c}`} strokeDashoffset={-offset} className="cursor-pointer" onClick={() => onSelect(x.status)}><title>{`${x.status}: ${x.value}`}</title></circle>;
          offset += len;
          return el;
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[28px] font-extrabold leading-none text-[#1d3a8a]">{pending}</span>
        <span className="mt-1 text-[12.5px] font-semibold text-[#1d3a8a]">Pending</span>
      </div>
    </div>
  );
}

function ActivityRow({ a, onClick }: { a: ApprovalActivity; onClick: () => void }) {
  return (
    <li>
      <button type="button" onClick={onClick} className="flex w-full items-center gap-2 py-1.5 text-left hover:bg-slate-50">
        <PersonAvatar name={a.actor} url={PEOPLE_PHOTOS[a.actor]} size={30} />
        <span className="flex-none">{ACTIVITY_ICON[a.kind]}</span>
        <span className="min-w-0 flex-1 text-[11px] leading-snug text-[#1e3a6e]"><b className="font-semibold text-[#0f2a6b]">{a.actor}</b> {a.text}<span className="block truncate text-[10.5px] text-[#3b5998]">{a.detail}</span></span>
        <span className="flex-none whitespace-nowrap text-[10px] text-[#3b5998]">{ago(a.at)}</span>
      </button>
    </li>
  );
}

function UrgentRow({ r, onClick }: { r: ApprovalRequest; onClick: () => void }) {
  return (
    <li>
      <button type="button" onClick={onClick} className="flex w-full items-center gap-2 py-1.5 text-left hover:bg-slate-50">
        <span className="flex w-5 flex-none justify-center">{TYPE_ICON[r.type]}</span>
        <span className="min-w-0 flex-1 leading-snug"><span className="block truncate text-[11px] text-[#0f2a6b]">{r.title}</span><span className="block truncate text-[10px] text-[#3b5998]">{r.department}</span></span>
        <span className={cn("inline-flex flex-none items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium", PRIORITY_PILL[r.priority])}><span className={cn("h-1.5 w-1.5 rounded-full", PRIORITY_DOT[r.priority])} />{r.priority}</span>
        <span className="w-[58px] flex-none text-right text-[10px] text-[#3b5998]">{ago(r.submittedAt)}</span>
      </button>
    </li>
  );
}

/** grouped weekly bars: submitted / approved / rejected */
function TrendChart({ rows }: { rows: { label: string; submitted: number; approved: number; rejected: number }[] }) {
  const W = 300;
  const H = 170;
  const L = 24;
  const T = 8;
  const B = 22;
  const plotH = H - T - B;
  const max = Math.max(10, Math.ceil(Math.max(...rows.flatMap((r) => [r.submitted, r.approved, r.rejected])) / 10) * 10);
  const step = (W - L - 4) / rows.length;
  const y = (v: number) => T + plotH - (v / max) * plotH;
  const series = [
    { key: "submitted" as const, color: "#3b82f6", label: "Submitted" },
    { key: "approved" as const, color: "#14b8a6", label: "Approved" },
    { key: "rejected" as const, color: "#f43f5e", label: "Rejected" },
  ];
  const bw = step * 0.2;
  return (
    <div>
      <div className="mb-1 flex items-center gap-3 text-[10px] text-[#2f4fa8]">{series.map((s) => <span key={s.key} className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />{s.label}</span>)}</div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Approval trend">
        {Array.from({ length: 5 }, (_, i) => Math.round((max / 4) * i)).map((t) => <g key={t}><line x1={L} x2={W - 4} y1={y(t)} y2={y(t)} stroke="#edf2fa" /><text x={L - 5} y={y(t) + 3} textAnchor="end" fontSize="9" fill="#2f4fa8">{t}</text></g>)}
        {rows.map((r, i) => {
          const x0 = L + step * i + step * 0.17;
          return (
            <g key={r.label}>
              {series.map((s, k) => r[s.key] > 0 && <rect key={s.key} x={x0 + k * (bw + 1)} y={y(r[s.key])} width={bw} height={T + plotH - y(r[s.key])} rx="1.5" fill={s.color}><title>{`${r.label} ${s.label}: ${r[s.key]}`}</title></rect>)}
              <text x={x0 + 1.5 * bw + 1} y={H - 7} textAnchor="middle" fontSize="9" fill="#2f4fa8">{r.label}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function QuickRow({ icon, title, sub, onClick, badge }: { icon: ReactNode; title: string; sub: string; onClick: () => void; badge?: number }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-2 rounded-xl border border-[#dbe6fb] bg-white px-2 py-2 text-left transition hover:border-[#bfd6fd] hover:bg-[#f5f8ff]">
      <span className="flex w-7 flex-none justify-center">{icon}</span>
      <span className="min-w-0 flex-1 leading-tight"><span className="block text-[11.5px] font-semibold text-[#0f2a6b]">{title}</span><span className="mt-0.5 block text-[9.5px] text-[#3b5998]">{sub}</span></span>
      {!!badge && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">{badge}</span>}
    </button>
  );
}

function RejectModal({ count, onClose, onReject }: { count: number; onClose: () => void; onReject: (reason: string) => void }) {
  const REASONS = ["Budget limit reached", "Outside policy", "Duplicate request", "Missing manager approval", "Other"];
  const [reason, setReason] = useState(REASONS[0]);
  const [note, setNote] = useState("");
  return (
    <ModalShell title={count > 1 ? `Reject ${count} requests` : "Reject request"} subtitle="The requester sees this reason" onClose={onClose}>
      <div className="flex flex-col gap-3 text-xs font-medium text-slate-600">
        <label className="flex flex-col gap-1">Reason<span className="relative block"><select value={reason} onChange={(e) => setReason(e.target.value)} className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none">{REASONS.map((r) => <option key={r}>{r}</option>)}</select><ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" /></span></label>
        <label className="flex flex-col gap-1">Note (optional)<textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className="rounded-lg border border-slate-200 px-2.5 py-2 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none" /></label>
      </div>
      <Footer>
        <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
        <button type="button" disabled={reason === "Other" && !note.trim()} onClick={() => onReject(note.trim() ? `${reason === "Other" ? "" : `${reason}: `}${note.trim()}` : reason)} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-40"><XCircle className="h-3.5 w-3.5" />Reject</button>
      </Footer>
    </ModalShell>
  );
}

function BulkModal({ rows, onClose, onApprove }: { rows: ApprovalRequest[]; onClose: () => void; onApprove: (ids: string[]) => void }) {
  const [picked, setPicked] = useState<Set<string>>(new Set(rows.filter((r) => r.priority !== "High" && !r.urgent).map((r) => r.id)));
  const [prio, setPrio] = useState("All priorities");
  const list = rows.filter((r) => prio === "All priorities" || r.priority === prio);
  return (
    <ModalShell title="Bulk approve" subtitle={`${picked.size} of ${rows.length} open requests selected — low and medium priority are pre-selected`} onClose={onClose}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <Select value={prio} onChange={setPrio} options={["All priorities", ...PRIORITIES]} label="Priority" className="w-[140px]" />
        <span className="flex gap-2 text-[11.5px]"><button type="button" onClick={() => setPicked(new Set(list.map((r) => r.id)))} className="font-semibold text-[#1a5cff] hover:underline">Select all</button><button type="button" onClick={() => setPicked(new Set())} className="text-slate-500 hover:underline">Clear</button></span>
      </div>
      <ul className="max-h-[46vh] divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-100">
        {list.map((r) => (
          <li key={r.id}>
            <label className="flex cursor-pointer items-center gap-2.5 px-2.5 py-1.5 text-[12px] hover:bg-slate-50">
              <input type="checkbox" className="h-3.5 w-3.5 accent-[#1a5cff]" checked={picked.has(r.id)} onChange={() => setPicked((s) => { const n = new Set(s); if (n.has(r.id)) n.delete(r.id); else n.add(r.id); return n; })} />
              <span className="min-w-0 flex-1 truncate text-[#0f2a6b]">{r.title}</span>
              <span className={cn("rounded px-1.5 py-0.5 text-[10px] font-medium", PRIORITY_PILL[r.priority])}>{r.priority}</span>
            </label>
          </li>
        ))}
        {!list.length && <Empty>No open requests.</Empty>}
      </ul>
      <Footer>
        <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
        <PrimaryButton disabled={!picked.size} onClick={() => onApprove([...picked])}><CheckCircle2 className="h-3.5 w-3.5" />Approve {picked.size}</PrimaryButton>
      </Footer>
    </ModalShell>
  );
}

function PolicyModal({ policies, pendingMatches, onClose, onSaveSla, onAdd, onToggle, onRemove, onRun }: { policies: ApprovalPolicy[]; pendingMatches: (t: RequestType, p: Priority) => number; onClose: () => void; onSaveSla: (s: Record<Priority, number>) => void; onAdd: (p: ApprovalPolicy) => void; onToggle: (id: string) => void; onRemove: (id: string) => void; onRun: (p: ApprovalPolicy) => void }) {
  const current = policies.find((p) => p.kind === "sla")?.sla ?? DEFAULT_SLA;
  const [sla, setSla] = useState<Record<Priority, string>>({ High: String(current.High), Medium: String(current.Medium), Low: String(current.Low) });
  const [ruleType, setRuleType] = useState<RequestType>("Course Enrollment");
  const [rulePrio, setRulePrio] = useState<Priority>("Low");
  const [error, setError] = useState<string | null>(null);
  const rules = policies.filter((p) => p.kind === "auto-approve");
  return (
    <ModalShell title="Approval policies" subtitle="SLA targets drive the SLA compliance KPI; auto-approval rules clear routine requests" onClose={onClose}>
      <p className="mb-1.5 text-[12px] font-semibold text-[#0f2a6b]">Review SLA (hours)</p>
      <div className="grid grid-cols-3 gap-2">
        {PRIORITIES.map((p) => <label key={p} className="flex flex-col gap-1 text-[11px] font-medium text-slate-600">{p}<input type="number" min={1} max={720} value={sla[p]} onChange={(e) => setSla((s) => ({ ...s, [p]: e.target.value }))} className="h-9 rounded-lg border border-slate-200 px-2 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none" /></label>)}
      </div>
      {error && <p className="mt-1 text-[11.5px] text-rose-600">{error}</p>}
      <div className="mt-2 flex justify-end"><button type="button" onClick={() => { const n = { High: Number(sla.High), Medium: Number(sla.Medium), Low: Number(sla.Low) }; if (PRIORITIES.some((p) => !(n[p] >= 1 && n[p] <= 720))) return setError("Each SLA must be between 1 and 720 hours."); if (!(n.High <= n.Medium && n.Medium <= n.Low)) return setError("Higher priority should have the shorter SLA."); setError(null); onSaveSla(n); }} className="rounded-lg bg-[#eef4ff] px-3 py-1.5 text-[11.5px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Save SLA targets</button></div>

      <p className="mb-1.5 mt-4 text-[12px] font-semibold text-[#0f2a6b]">Auto-approval rules</p>
      <ul className="divide-y divide-slate-100 rounded-lg border border-slate-100">
        {rules.map((r) => (
          <li key={r.id} className="flex items-center gap-2 px-2.5 py-2 text-[12px]">
            <Zap className={cn("h-4 w-4 flex-none", r.active ? "text-amber-500" : "text-slate-300")} />
            <span className="min-w-0 flex-1"><span className="block truncate text-[#0f2a6b]">{r.name}</span><span className="block text-[10.5px] text-slate-500">{pendingMatches(r.requestType!, r.priority!)} pending match{r.active ? " · active" : " · paused"}</span></span>
            <button type="button" onClick={() => onRun(r)} className="rounded-md bg-[#eef4ff] px-2 py-1 text-[10.5px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Run now</button>
            <button type="button" onClick={() => onToggle(r.id)} className="rounded-md border border-slate-200 px-2 py-1 text-[10.5px] font-semibold text-slate-600 hover:bg-slate-50">{r.active ? "Pause" : "Activate"}</button>
            <button type="button" onClick={() => onRemove(r.id)} aria-label={`Delete ${r.name}`} className="rounded p-1 text-rose-500 hover:bg-rose-50"><XCircle className="h-4 w-4" /></button>
          </li>
        ))}
        {!rules.length && <Empty>No rules yet.</Empty>}
      </ul>
      <div className="mt-2 grid grid-cols-[1fr_110px_auto] gap-2">
        <span className="relative block"><select value={ruleType} onChange={(e) => setRuleType(e.target.value as RequestType)} aria-label="Rule request type" className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white px-2 text-[12px] focus:border-[#1a5cff] focus:outline-none">{REQUEST_TYPES.map((t) => <option key={t}>{t}</option>)}</select><ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" /></span>
        <span className="relative block"><select value={rulePrio} onChange={(e) => setRulePrio(e.target.value as Priority)} aria-label="Rule priority" className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white px-2 text-[12px] focus:border-[#1a5cff] focus:outline-none">{PRIORITIES.map((p) => <option key={p}>{p}</option>)}</select><ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" /></span>
        <button type="button" onClick={() => { if (rules.some((r) => r.requestType === ruleType && r.priority === rulePrio)) return setError("That rule already exists."); setError(null); onAdd({ id: uid("ap"), name: `Auto-approve ${rulePrio.toLowerCase()}-priority ${ruleType.toLowerCase()}`, kind: "auto-approve", requestType: ruleType, priority: rulePrio, active: true, createdAt: APPROVAL_NOW }); }} className="inline-flex items-center gap-1 rounded-lg bg-[#1a5cff] px-3 text-[11.5px] font-semibold text-white hover:bg-[#1450e6]"><Plus className="h-3.5 w-3.5" />Add rule</button>
      </div>
    </ModalShell>
  );
}
