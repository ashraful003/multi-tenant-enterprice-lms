"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Award,
  BarChart3,
  BookOpen,
  Building2,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  ChevronDown,
  Eye,
  FileText,
  Flame,
  Globe,
  GraduationCap,
  HardHat,
  HeartPulse,
  Info,
  LayoutGrid,
  Lock,
  Monitor,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  Scale,
  Search,
  Send,
  Shield,
  ShieldCheck,
  Trash2,
  TriangleAlert,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import { Detail, Empty, Footer, MenuItem, ModalShell, Pages, PrimaryButton, QuoteHero, Select } from "@/components/org-admin/ui";
import { combineStatus, usePlatformCollection } from "@/lib/usePlatformCollection";
import {
  AT_RISK_BELOW,
  AUDIENCES,
  COMPLIANCE_NOW,
  DAY_MS,
  DEPARTMENT_NAMES,
  EXPIRY_WINDOW_DAYS,
  TODAY_ISO,
  TRAINING_STATUSES,
  TRAINING_TYPES,
  type ComplianceCertificate,
  type ComplianceDepartment,
  type CompliancePolicy,
  type ComplianceTraining,
  type ComplianceUpdate,
  type ComplianceUpdateKind,
  type DeptCell,
  type TrainingIcon,
  type TrainingStatus,
  type TrainingType,
} from "@/lib/data/orgCompliance";
import { cn } from "@/lib/utils";

const FOOTER: [string, string] = ["People develop people. Together.", "Learn · Grow · Perform"];
const ALL_DEPTS = "All Departments";
const ALL_STATUSES = "All Statuses";
const ALL_TYPES = "All Training Types";
const PAGE_SIZE = 8;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);
const dateMs = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d, 12).getTime();
};
const isoOf = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const daysUntil = (iso: string) => Math.round((dateMs(iso) - dateMs(TODAY_ISO)) / DAY_MS);
const fmtDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${MONTHS[m - 1]} ${String(d).padStart(2, "0")}, ${y}`;
};
function fmtWhen(ms: number) {
  const age = COMPLIANCE_NOW - ms;
  if (age < 60_000) return "Just now";
  if (age < 3600_000) return `${Math.floor(age / 60_000)} min ago`;
  if (age < 2.25 * 3600_000) return `${Math.floor(age / 3600_000)} hour${age >= 2 * 3600_000 ? "s" : ""} ago`;
  const d = new Date(ms);
  const h = d.getHours() % 12 || 12;
  return `${fmtDate(isoOf(ms))} ${String(h).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")} ${d.getHours() < 12 ? "AM" : "PM"}`;
}

const EMPTY: DeptCell = { assigned: 0, completed: 0, prevCompleted: 0, overdue: 0 };
const addCells = (cells: DeptCell[]) => cells.reduce((s, c) => ({ assigned: s.assigned + c.assigned, completed: s.completed + c.completed, prevCompleted: s.prevCompleted + c.prevCompleted, overdue: s.overdue + c.overdue }), { ...EMPTY });

const TYPE_ICON: Record<TrainingType, TrainingIcon> = {
  Safety: "helmet",
  "Data & Privacy": "lock",
  Security: "shield",
  "Conduct & Ethics": "document",
  "Diversity & Inclusion": "diversity",
  "Emergency Preparedness": "alert",
  Regulatory: "scale",
  "Health & Wellness": "heart",
};

function TrainingGlyph({ icon }: { icon: TrainingIcon }) {
  const c = "h-[18px] w-[18px]";
  switch (icon) {
    case "helmet": return <HardHat className={cn(c, "fill-[#fbbf24] text-[#d97706]")} />;
    case "lock": return <Lock className={cn(c, "fill-[#1d4ed8] text-[#1d4ed8]")} />;
    case "shield": return <Shield className={cn(c, "fill-[#1d4ed8] text-[#1d4ed8]")} />;
    case "people": return <Users className={cn(c, "fill-[#1d4ed8] text-[#1d4ed8]")} />;
    case "diversity": return <span className="flex"><Users className="h-[18px] w-[18px] fill-[#22a06b] text-[#22a06b]" /></span>;
    case "document": return <FileText className={cn(c, "text-[#1d4ed8]")} strokeWidth={2.4} />;
    case "alert": return <TriangleAlert className={cn(c, "fill-[#ef4444] text-white")} />;
    case "monitor": return <Monitor className={cn(c, "text-[#1d4ed8]")} strokeWidth={2.4} />;
    case "fire": return <Flame className={cn(c, "fill-[#f97316] text-[#ea580c]")} />;
    case "heart": return <HeartPulse className={cn(c, "text-[#e11d48]")} strokeWidth={2.2} />;
    case "scale": return <Scale className={cn(c, "text-[#1d4ed8]")} strokeWidth={2.2} />;
    case "badge": return <Award className={cn(c, "text-[#1d4ed8]")} strokeWidth={2.2} />;
  }
}

const STATUS_PILL: Record<TrainingStatus, { cls: string; icon: ReactNode }> = {
  "On Track": { cls: "border-[#c6efd5] bg-[#eafaf0] text-[#15803d]", icon: <CheckCircle2 className="h-3.5 w-3.5 fill-[#16a34a] text-white" /> },
  "At Risk": { cls: "border-[#fde3b0] bg-[#fff7e6] text-[#b45309]", icon: <Info className="h-3.5 w-3.5 rotate-180 fill-[#f59e0b] text-white" /> },
  Overdue: { cls: "border-[#fecdd3] bg-[#fff1f2] text-[#be123c]", icon: <XCircle className="h-3.5 w-3.5 fill-[#e11d48] text-white" /> },
};

const UPDATE_ICON: Record<ComplianceUpdateKind, ReactNode> = {
  completed: <CheckCircle2 className="h-5 w-5 fill-[#16a34a] text-white" />,
  updated: <FileText className="h-5 w-5 text-[#1d4ed8]" strokeWidth={2.2} />,
  assigned: <Users className="h-5 w-5 fill-[#1d4ed8] text-[#1d4ed8]" />,
  policy: <CheckCircle2 className="h-5 w-5 fill-[#16a34a] text-white" />,
  info: <Info className="h-5 w-5 fill-[#1d4ed8] text-white" />,
  reminder: <Send className="h-5 w-5 fill-[#1d4ed8] text-[#1d4ed8]" />,
};

const STANDING = [
  { key: "completed", label: "Completed", color: "#1fae6b" },
  { key: "inProgress", label: "In Progress", color: "#2563eb" },
  { key: "overdue", label: "Overdue", color: "#ef4444" },
  { key: "notStarted", label: "Not Started", color: "#a3a9b5" },
] as const;

type Modal =
  | { kind: "assign" }
  | { kind: "edit"; id: string }
  | { kind: "view"; id: string }
  | { kind: "remove"; id: string }
  | { kind: "distribution" }
  | { kind: "updates" }
  | { kind: "departments" }
  | { kind: "deadlines" }
  | { kind: "acks" }
  | { kind: "certs" }
  | { kind: "overdue" }
  | null;

export function OrgComplianceScreen() {
  const [trainings, setTrainings, s1, r1] = usePlatformCollection<ComplianceTraining>("org.complianceTrainings");
  const [departments, , s2, r2] = usePlatformCollection<ComplianceDepartment>("org.complianceDepartments");
  const [policies, setPolicies, s3, r3] = usePlatformCollection<CompliancePolicy>("org.compliancePolicies");
  const [certs, setCerts, s4, r4] = usePlatformCollection<ComplianceCertificate>("org.complianceCertificates");
  const [updates, setUpdates, s5, r5] = usePlatformCollection<ComplianceUpdate>("org.complianceUpdates");
  const status = combineStatus(s1, s2, s3, s4, s5);

  const [search, setSearch] = useState("");
  const [dept, setDept] = useState<string>(ALL_DEPTS);
  const [statusFilter, setStatusFilter] = useState<string>(ALL_STATUSES);
  const [type, setType] = useState<string>(ALL_TYPES);
  const [page, setPage] = useState(1);
  const [menu, setMenu] = useState<string | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => setPage(1), [search, dept, statusFilter, type]);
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

  const deptScope = dept === ALL_DEPTS ? null : dept;
  const trainingFilters = !!search.trim() || statusFilter !== ALL_STATUSES || type !== ALL_TYPES;
  const hasFilters = trainingFilters || !!deptScope;
  const resetFilters = () => {
    setSearch("");
    setDept(ALL_DEPTS);
    setStatusFilter(ALL_STATUSES);
    setType(ALL_TYPES);
  };

  /** the training's numbers inside the department filter */
  const cellOf = (t: ComplianceTraining): DeptCell => (deptScope ? t.byDept[deptScope] ?? EMPTY : addCells(Object.values(t.byDept)));

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return trainings.filter((t) => {
      if (deptScope && !t.departments.includes(deptScope)) return false;
      if (statusFilter !== ALL_STATUSES && t.status !== statusFilter) return false;
      if (type !== ALL_TYPES && t.type !== type) return false;
      return !q || `${t.name} ${t.type} ${t.audience}`.toLowerCase().includes(q);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trainings, search, deptScope, statusFilter, type]);
  const visibleIds = useMemo(() => new Set(visible.map((t) => t.id)), [visible]);
  const scopedDepts = useMemo(() => departments.filter((d) => !deptScope || d.name === deptScope), [departments, deptScope]);

  const deptRates = useMemo(
    () =>
      DEPARTMENT_NAMES.filter((d) => !deptScope || d === deptScope)
        .map((d) => {
          const c = addCells(visible.map((t) => t.byDept[d]).filter(Boolean));
          return { name: d, rate: c.assigned ? (c.completed / c.assigned) * 100 : null, cell: c };
        })
        .filter((d): d is { name: string; rate: number; cell: DeptCell } => d.rate !== null)
        .sort((a, b) => a.rate - b.rate),
    [visible, deptScope],
  );

  const kpi = useMemo(() => {
    const total = addCells(visible.map(cellOf));
    const rate = total.assigned ? (total.completed / total.assigned) * 100 : 0;
    const prev = total.assigned ? (total.prevCompleted / total.assigned) * 100 : 0;
    const sum = (k: keyof ComplianceDepartment) => scopedDepts.reduce((s, d) => s + (d[k] as number), 0);
    const head = sum("headcount");
    const overdue = sum("overdue");
    const prevOverdue = sum("prevOverdue");
    const expiring = certs.filter((c) => (!deptScope || c.department === deptScope) && daysUntil(c.expiresOn) >= 0 && daysUntil(c.expiresOn) <= EXPIRY_WINDOW_DAYS).length;
    const ack = head ? 100 - (sum("ackPending") / head) * 100 : 0;
    const prevAck = head ? 100 - (sum("prevAckPending") / head) * 100 : 0;
    return {
      required: visible.length,
      rate: Math.round(rate),
      rateTrend: Math.round(rate) - Math.round(prev),
      overdue,
      overdueTrend: prevOverdue ? Math.round(((overdue - prevOverdue) / prevOverdue) * 100) : 0,
      atRisk: deptRates.filter((d) => Math.round(d.rate) < AT_RISK_BELOW).length,
      expiring,
      ack: Math.round(ack),
      ackTrend: Math.round(ack) - Math.round(prevAck),
      head,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, scopedDepts, certs, deptScope, deptRates]);

  const standing = useMemo(() => {
    const head = scopedDepts.reduce((s, d) => s + d.headcount, 0);
    const rows = STANDING.map((s) => ({ ...s, value: scopedDepts.reduce((sum, d) => sum + d[s.key], 0) }));
    const compliant = head ? Math.round(((rows[0].value + rows[1].value) / head) * 100) : 0;
    return { head, rows, compliant };
  }, [scopedDepts]);

  // the five trainings with the most learners behind, in date order
  const deadlines = useMemo(() => {
    const future = visible.map((t) => ({ t, cell: cellOf(t) })).filter(({ t, cell }) => daysUntil(t.dueDate) >= 0 && cell.overdue > 0);
    return { top: [...future].sort((a, b) => b.cell.overdue - a.cell.overdue).slice(0, 5).sort((a, b) => a.t.dueDate.localeCompare(b.t.dueDate)), all: [...future].sort((a, b) => a.t.dueDate.localeCompare(b.t.dueDate)) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, deptScope]);

  const pendingAcks = useMemo(
    () => policies.map((p) => ({ p, pending: Object.entries(p.pendingByDept).reduce((s, [d, n]) => s + (!deptScope || d === deptScope ? n : 0), 0) })).filter((x) => x.pending > 0).sort((a, b) => b.pending - a.pending),
    [policies, deptScope],
  );

  const feed = useMemo(() => updates.filter((u) => (u.trainingId ? visibleIds.has(u.trainingId) : !trainingFilters)).sort((a, b) => b.at - a.at), [updates, visibleIds, trainingFilters]);

  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = visible.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  /* ---------------- mutations ---------------- */

  const log = (text: string, kind: ComplianceUpdateKind, trainingId: string | null) =>
    setUpdates((list) => [{ id: uid("cu"), text, kind, trainingId, at: Math.max(COMPLIANCE_NOW, ...list.map((u) => u.at)) + 60_000 }, ...list]);

  const remind = (t: ComplianceTraining) => {
    const pending = cellOf(t).assigned - cellOf(t).completed;
    if (!pending) return setToast(`${t.name} is already complete${deptScope ? ` in ${deptScope}` : ""}.`);
    setTrainings((list) => list.map((x) => (x.id === t.id ? { ...x, remindersSent: x.remindersSent + 1 } : x)));
    log(`Reminder sent to ${pending} ${t.name} learners${deptScope ? ` in ${deptScope}` : ""}`, "reminder", t.id);
    setToast(`Reminder sent to ${pending} learner${pending > 1 ? "s" : ""} who haven't completed ${t.name}.`);
  };
  const remindOverdue = () => {
    const targets = visible.filter((t) => cellOf(t).overdue > 0);
    if (!targets.length) return setToast("No overdue learners in this view.");
    setTrainings((list) => list.map((x) => (targets.some((t) => t.id === x.id) ? { ...x, remindersSent: x.remindersSent + 1 } : x)));
    log(`Reminder sent to ${kpi.overdue} overdue employees across ${targets.length} trainings`, "reminder", null);
    setToast(`Reminders sent to ${kpi.overdue} overdue employees across ${targets.length} trainings.`);
  };
  const extend = (t: ComplianceTraining) => {
    const next = isoOf(Math.max(dateMs(t.dueDate), dateMs(TODAY_ISO)) + 14 * DAY_MS);
    const nextStatus: TrainingStatus = t.status === "Overdue" ? "At Risk" : "On Track";
    setTrainings((list) => list.map((x) => (x.id === t.id ? { ...x, dueDate: next, status: nextStatus } : x)));
    log(`${t.name} deadline extended to ${fmtDate(next)}`, "info", t.id);
    setToast(`${t.name} now due ${fmtDate(next)}.`);
  };
  const remindPolicy = (p: CompliancePolicy, pending: number) => {
    setPolicies((list) => list.map((x) => (x.id === p.id ? { ...x, lastReminderAt: COMPLIANCE_NOW } : x)));
    log(`Acknowledgement reminder sent for ${p.name} (${pending} employees)`, "policy", null);
    setToast(`Reminder sent to ${pending} employee${pending > 1 ? "s" : ""} to acknowledge the ${p.name}.`);
  };
  const renewCert = (c: ComplianceCertificate) => {
    const [y, m, d] = c.expiresOn.split("-");
    const next = `${Number(y) + 1}-${m}-${d}`;
    setCerts((list) => list.map((x) => (x.id === c.id ? { ...x, expiresOn: next } : x)));
    log(`${c.certificate} renewed for ${c.employee}`, "completed", null);
    setToast(`${c.employee}'s ${c.certificate} renewed until ${fmtDate(next)}.`);
  };
  const exportReport = () => {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = [
      `Compliance report${deptScope ? ` — ${deptScope}` : ""} (${fmtDate(TODAY_ISO)})`,
      `Required trainings,${kpi.required}`, `Completion rate,${kpi.rate}%`, `Overdue employees,${kpi.overdue}`, `At-risk departments,${kpi.atRisk}`, `Certificates expiring (${EXPIRY_WINDOW_DAYS} days),${kpi.expiring}`, `Policy acknowledgement rate,${kpi.ack}%`, "",
      "Training,Type,Audience,Assigned,Completed,Completion,Overdue learners,Due date,Status",
      ...visible.map((t) => { const c = cellOf(t); return [t.name, t.type, deptScope ?? t.audience, c.assigned, c.completed, `${pct(c.completed, c.assigned)}%`, c.overdue, t.dueDate, t.status].map(esc).join(","); }),
      "", "Department,Completion,Overdue employees",
      ...deptRates.map((d) => [d.name, `${Math.round(d.rate)}%`, departments.find((x) => x.name === d.name)?.overdue ?? 0].map(esc).join(",")),
    ];
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `compliance-report${deptScope ? `-${deptScope.toLowerCase().replace(/\W+/g, "-")}` : ""}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setToast(`Compliance report downloaded (${visible.length} trainings).`);
  };

  const shell = (children: ReactNode) => (
    <AppShell screenLabel="Screen 14" sidebarFooter={FOOTER} showHeaderTitle={false} searchPlaceholder="Search for employees, courses, trainers, or anything...">
      {children}
    </AppShell>
  );

  if (status !== "ready") return shell(<PlatformDataState status={status} onRetry={() => { void r1(); void r2(); void r3(); void r4(); void r5(); }} />);

  const viewing = modal?.kind === "view" ? trainings.find((t) => t.id === modal.id) : undefined;

  return shell(
    <>
      <QuoteHero
        breadcrumb="Organization Admin / HR-L&D — Screen 14"
        title="Compliance & Mandatory Training"
        description="Monitor policy compliance, required learning, and readiness across the organization."
        stats={[
          { icon: <Building2 className="h-4 w-4" />, label: "Acme Corp" },
          { icon: <Users className="h-4 w-4" />, label: "860 employees", href: "/employees" },
          { icon: <LayoutGrid className="h-4 w-4" />, label: "12 departments", href: "/departments" },
          { icon: <Globe className="h-4 w-4" />, label: "A more skilled workforce for a brighter tomorrow" },
        ]}
        tagline="Better compliance builds safer people, stronger organizations."
        backdrop="alpine"
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi icon={<BookOpen className="h-6 w-6 fill-[#1d4ed8] text-[#1d4ed8]" />} tone="bg-[#e9f1ff]" label="Required Trainings" value={String(kpi.required)} sub="Mandatory courses" onClick={() => document.getElementById("training-directory")?.scrollIntoView({ behavior: "smooth", block: "start" })} />
        <Kpi icon={<PieGlyph />} tone="bg-[#e3f7f1]" label="Completion Rate" value={`${kpi.rate}%`} trend={kpi.rateTrend} trendSuffix="% vs. last month" onClick={() => setModal({ kind: "departments" })} />
        <Kpi icon={<Users className="h-6 w-6 fill-[#1d4ed8] text-[#1d4ed8]" />} tone="bg-[#e9f1ff]" label="Overdue Employees" value={String(kpi.overdue)} valueTone="text-[#e11d48]" trend={kpi.overdueTrend} trendSuffix="% vs. last month" badUp onClick={() => setModal({ kind: "overdue" })} />
        <Kpi icon={<TriangleAlert className="h-7 w-7 fill-[#ef4444] text-white" />} tone="bg-[#fff1f1]" label="At-Risk Departments" value={String(kpi.atRisk)} valueTone={kpi.atRisk ? "text-[#e11d48]" : "text-[#16a34a]"} sub={kpi.atRisk ? "Require immediate attention" : "No department below 75%"} onClick={() => setModal({ kind: "departments" })} />
        <Kpi icon={<CertGlyph />} tone="bg-[#e9f1ff]" label="Certificates Expiring Soon" value={String(kpi.expiring)} sub={`Within next ${EXPIRY_WINDOW_DAYS} days`} onClick={() => setModal({ kind: "certs" })} />
        <Kpi icon={<ShieldCheck className="h-6 w-6 fill-[#22a06b] text-white" />} tone="bg-[#e2f6ee]" label="Policy Acknowledgement Rate" value={`${kpi.ack}%`} trend={kpi.ackTrend} trendSuffix="% vs. last month" onClick={() => setModal({ kind: "acks" })} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-4">
          {/* DIRECTORY */}
          <section id="training-directory" className="min-w-0 scroll-mt-20 rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="flex flex-col gap-3 p-4 pb-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-[17px] font-bold text-[#0f2a6b]">Mandatory Training Directory</h2>
                  <p className="text-[12px] text-[#3b5998]">View and manage all organization-wide mandatory trainings.</p>
                </div>
                <button type="button" onClick={() => setModal({ kind: "assign" })} className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#1a5cff] px-4 text-[12.5px] font-medium text-white shadow-sm hover:bg-[#1450e6]"><Plus className="h-[18px] w-[18px]" strokeWidth={2.4} />Assign Training</button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-[170px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a5cff]" strokeWidth={2.4} />
                  <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search training name..." className="h-9 w-full rounded-lg border border-slate-200 bg-[#f8fbff] pl-9 pr-3 text-[12.5px] placeholder:text-slate-500 focus:border-[#1a5cff] focus:outline-none" />
                </div>
                <Select value={dept} onChange={setDept} options={[ALL_DEPTS, ...DEPARTMENT_NAMES]} label="Department" className="w-[150px]" />
                <Select value={statusFilter} onChange={setStatusFilter} options={[ALL_STATUSES, ...TRAINING_STATUSES]} label="Status" className="w-[140px]" />
                <Select value={type} onChange={setType} options={[ALL_TYPES, ...TRAINING_TYPES]} label="Training type" className="w-[150px]" />
                {hasFilters && <button type="button" onClick={resetFilters} className="h-9 rounded-lg bg-[#eef4ff] px-3 text-[12.5px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Reset</button>}
              </div>
            </div>

            <div className="mx-4 overflow-x-auto rounded-lg border border-[#e3eaf5]">
              <table className="w-full min-w-[700px] text-[11.5px]">
                <thead>
                  <tr className="whitespace-nowrap bg-[#eef4ff] text-left text-[11.5px] font-semibold text-[#0f2a6b]">
                    <th className="py-2.5 pl-3 pr-2">Training Name</th>
                    <th className="px-2 py-2.5">{deptScope ? "Department" : "Audience / Department"}</th>
                    <th className="px-2 py-2.5">Assigned</th>
                    <th className="px-2 py-2.5">Completion</th>
                    <th className="px-2 py-2.5">Due Date</th>
                    <th className="px-2 py-2.5">Status</th>
                    <th className="px-2 py-2.5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8eef7] text-[#1e3a6e]">
                  {pageRows.map((t) => {
                    const c = cellOf(t);
                    const rate = pct(c.completed, c.assigned);
                    const pill = STATUS_PILL[t.status];
                    return (
                      <tr key={t.id} className="hover:bg-[#f8fbff]">
                        <td className="py-2.5 pl-3 pr-2">
                          <button type="button" onClick={() => setModal({ kind: "view", id: t.id })} className="flex items-center gap-2.5 text-left leading-snug hover:text-[#1a5cff]">
                            <span className="flex w-5 flex-none justify-center"><TrainingGlyph icon={t.icon} /></span>{t.name}
                          </button>
                        </td>
                        <td className="max-w-[130px] px-2 py-2.5 leading-snug">{deptScope ?? t.audience}</td>
                        <td className="px-2 py-2.5">{c.assigned}</td>
                        <td className="px-2 py-2.5">
                          <span className="flex items-center gap-2"><span className="h-[9px] w-[70px] overflow-hidden rounded-full bg-[#e6edf9]"><span className={cn("block h-full rounded-full", rate >= 90 ? "bg-[#22b573]" : "bg-[#2f6bf0]")} style={{ width: `${rate}%` }} /></span><span className="w-8">{rate}%</span></span>
                        </td>
                        <td className="whitespace-nowrap px-2 py-2.5">{fmtDate(t.dueDate)}</td>
                        <td className="px-2 py-2.5"><button type="button" onClick={() => setStatusFilter((s) => (s === t.status ? ALL_STATUSES : t.status))} className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-1 text-[11px] font-medium", pill.cls)}>{pill.icon}{t.status}</button></td>
                        <td className="px-2 py-2.5 text-center">
                          <div className="relative inline-block" data-menu={t.id}>
                            <button type="button" aria-label={`Actions for ${t.name}`} onClick={() => setMenu((m) => (m === t.id ? null : t.id))} className="rounded-md p-1 text-[#1a5cff] hover:bg-[#eef4ff]"><MoreHorizontal className="h-5 w-5" strokeWidth={2.6} /></button>
                            {menu === t.id && (
                              <div role="menu" className="absolute right-0 top-7 z-30 w-48 overflow-hidden rounded-xl border border-slate-100 bg-white py-1 text-left shadow-lg">
                                <MenuItem icon={<Eye className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "view", id: t.id }); }}>View details</MenuItem>
                                <MenuItem icon={<Send className="h-4 w-4" />} onClick={() => { setMenu(null); remind(t); }}>Send reminder</MenuItem>
                                <MenuItem icon={<CalendarPlus className="h-4 w-4" />} onClick={() => { setMenu(null); extend(t); }}>Extend deadline 14 days</MenuItem>
                                <MenuItem icon={<Pencil className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "edit", id: t.id }); }}>Edit</MenuItem>
                                <div className="my-1 border-t border-slate-100" />
                                <MenuItem danger icon={<Trash2 className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "remove", id: t.id }); }}>Remove</MenuItem>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {!pageRows.length && <tr><td colSpan={7} className="px-4 py-10 text-center text-[12.5px] text-slate-500">No trainings match these filters. <button type="button" onClick={resetFilters} className="font-semibold text-[#1a5cff] hover:underline">Reset filters</button></td></tr>}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[12px] text-[#3b5998]">
              <span>Showing {visible.length ? (safePage - 1) * PAGE_SIZE + 1 : 0}–{Math.min(safePage * PAGE_SIZE, visible.length)} of {visible.length} trainings</span>
              <Pages page={safePage} total={totalPages} onChange={setPage} />
            </div>
          </section>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
            {/* AT-RISK DEPARTMENTS */}
            <Card title="At-Risk Departments" action="View All" onAction={() => setModal({ kind: "departments" })}>
              {deptRates.length ? <DeptTable rows={deptRates.slice(0, 5)} onPick={(d) => setDept(d)} /> : <Empty>No departments in this view.</Empty>}
            </Card>
            {/* UPCOMING DEADLINES */}
            <Card title="Upcoming Deadlines" action="View All" onAction={() => setModal({ kind: "deadlines" })}>
              {deadlines.top.length ? <DeadlineTable rows={deadlines.top} deptScope={deptScope} onOpen={(id) => setModal({ kind: "view", id })} /> : <Empty>No upcoming deadlines with learners behind.</Empty>}
            </Card>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="flex min-w-0 flex-col gap-4">
          <Card title="Compliance Status Distribution" action="View Details" onAction={() => setModal({ kind: "distribution" })}>
            <div className="flex items-center gap-4 py-1">
              <StandingDonut rows={standing.rows} total={standing.head} compliant={standing.compliant} />
              <ul className="min-w-0 flex-1 space-y-2.5">
                {standing.rows.map((r) => (
                  <li key={r.key} className="flex items-start gap-2.5">
                    <span className="mt-0.5 h-3.5 w-3.5 flex-none rounded-full" style={{ background: r.color }} />
                    <span className="leading-tight"><span className="block text-[11.5px] text-[#3b5998]">{r.label}</span><span className="block text-[12.5px] font-bold text-[#0f2a6b]">{r.value} ({pct(r.value, standing.head)}%)</span></span>
                  </li>
                ))}
              </ul>
            </div>
          </Card>

          <Card title="Recent Compliance Updates" action="View All" onAction={() => setModal({ kind: "updates" })}>
            {feed.length ? <ul className="divide-y divide-slate-100">{feed.slice(0, 5).map((u) => <UpdateRow key={u.id} u={u} onClick={() => u.trainingId && trainings.some((t) => t.id === u.trainingId) && setModal({ kind: "view", id: u.trainingId })} />)}</ul> : <Empty>No updates for these trainings.</Empty>}
          </Card>

          <Card title="Pending Acknowledgements" action="View All" onAction={() => setModal({ kind: "acks" })}>
            {pendingAcks.length ? (
              <ul className="divide-y divide-slate-100">
                {pendingAcks.slice(0, 4).map(({ p, pending }) => <AckRow key={p.id} p={p} pending={pending} onRemind={() => remindPolicy(p, pending)} />)}
              </ul>
            ) : <Empty>Every policy is acknowledged.</Empty>}
          </Card>

          <Card title="Quick Actions">
            <div className="grid grid-cols-2 gap-2.5">
              <QuickTile icon={<GraduationCap className="h-6 w-6 fill-[#1d4ed8] text-[#1d4ed8]" strokeWidth={1.4} />} title="Assign Mandatory Training" sub="Assign to employees or departments" onClick={() => setModal({ kind: "assign" })} />
              <QuickTile icon={<Send className="h-5 w-5 fill-[#1d4ed8] text-[#1d4ed8]" strokeWidth={1.4} />} title="Send Reminder" sub="Notify overdue learners" onClick={remindOverdue} />
              <QuickTile icon={<BarChart3 className="h-5 w-5 text-[#1d4ed8]" strokeWidth={3} />} title="Download Compliance Report" sub="Get full compliance summary" onClick={exportReport} />
              <QuickTile icon={<CertGlyph />} title="View Expiring Certificates" sub="Check certificates expiring soon" onClick={() => setModal({ kind: "certs" })} />
            </div>
          </Card>
        </div>
      </div>

      {/* ---------------- modals ---------------- */}

      {viewing && (() => {
        const c = cellOf(viewing);
        const rows = Object.entries(viewing.byDept).filter(([d]) => !deptScope || d === deptScope).sort((a, b) => pct(a[1].completed, a[1].assigned) - pct(b[1].completed, b[1].assigned));
        return (
          <ModalShell title={viewing.name} subtitle={`${viewing.type} · ${viewing.audience} · due ${fmtDate(viewing.dueDate)}`} onClose={() => setModal(null)}>
            <dl className="mb-4 grid grid-cols-3 gap-3 text-xs">
              <Detail label="Completion" value={`${pct(c.completed, c.assigned)}% (${c.completed}/${c.assigned})`} />
              <Detail label="Behind schedule" value={`${c.overdue} learners`} />
              <Detail label="Status" value={viewing.status} />
            </dl>
            <div className="max-h-[40vh] overflow-y-auto rounded-lg border border-slate-100">
              <table className="w-full text-[12px]">
                <thead><tr className="bg-[#f5f8ff] text-left text-[#0f2a6b]"><th className="px-3 py-2">Department</th><th className="px-2 py-2 text-right">Assigned</th><th className="px-2 py-2 text-right">Completed</th><th className="px-3 py-2 text-right">Overdue</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map(([d, x]) => <tr key={d}><td className="px-3 py-1.5">{d}</td><td className="px-2 py-1.5 text-right">{x.assigned}</td><td className="px-2 py-1.5 text-right">{pct(x.completed, x.assigned)}%</td><td className="px-3 py-1.5 text-right text-rose-600">{x.overdue}</td></tr>)}
                </tbody>
              </table>
            </div>
            <Footer>
              <button type="button" onClick={() => extend(viewing)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><CalendarPlus className="h-3.5 w-3.5" />Extend 14 days</button>
              <PrimaryButton onClick={() => remind(viewing)}><Send className="h-3.5 w-3.5" />Send reminder</PrimaryButton>
            </Footer>
          </ModalShell>
        );
      })()}

      {(modal?.kind === "assign" || modal?.kind === "edit") && (
        <TrainingForm
          existing={modal.kind === "edit" ? trainings.find((t) => t.id === modal.id) : undefined}
          names={trainings.map((t) => t.name)}
          onClose={() => setModal(null)}
          onSave={(draft, id) => {
            if (id) {
              setTrainings((list) => list.map((t) => (t.id === id ? { ...t, ...draft } : t)));
              log(`${draft.name} updated`, "updated", id);
              setToast(`${draft.name} updated.`);
            } else {
              const departmentsFor = AUDIENCES[draft.audience];
              const byDept = Object.fromEntries(departmentsFor.map((d) => [d, { assigned: departments.find((x) => x.name === d)?.headcount ?? 0, completed: 0, prevCompleted: 0, overdue: 0 }]));
              const t: ComplianceTraining = { id: uid("ct"), name: draft.name, type: draft.type, audience: draft.audience, departments: departmentsFor, dueDate: draft.dueDate, status: "On Track", icon: TYPE_ICON[draft.type], byDept, remindersSent: 0, createdAt: COMPLIANCE_NOW };
              setTrainings((list) => [t, ...list]);
              log(`${t.name} assigned to ${t.audience}`, "assigned", t.id);
              const n = Object.values(byDept).reduce((s, c) => s + c.assigned, 0);
              setToast(`${t.name} assigned to ${n} employees (${t.audience}).`);
            }
            setModal(null);
          }}
        />
      )}

      {modal?.kind === "remove" && (() => {
        const t = trainings.find((x) => x.id === modal.id);
        if (!t) return null;
        return (
          <ModalShell title={`Remove ${t.name}?`} onClose={() => setModal(null)}>
            <p className="text-sm text-slate-600">It stops being mandatory for {t.audience}. Completion records already earned are kept in learners&apos; transcripts.</p>
            <Footer>
              <button type="button" onClick={() => setModal(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
              <button type="button" onClick={() => { setTrainings((list) => list.filter((x) => x.id !== t.id)); log(`${t.name} removed from mandatory trainings`, "info", null); setToast(`${t.name} removed.`); setModal(null); }} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"><Trash2 className="h-3.5 w-3.5" />Remove</button>
            </Footer>
          </ModalShell>
        );
      })()}

      {modal?.kind === "distribution" && (
        <ModalShell title="Compliance status by department" subtitle={`${standing.compliant}% compliant (completed or in progress on schedule)`} onClose={() => setModal(null)}>
          <div className="max-h-[55vh] overflow-y-auto rounded-lg border border-slate-100">
            <table className="w-full text-[12px]">
              <thead><tr className="bg-[#f5f8ff] text-left text-[#0f2a6b]"><th className="px-3 py-2">Department</th>{STANDING.map((s) => <th key={s.key} className="px-2 py-2 text-right">{s.label}</th>)}</tr></thead>
              <tbody className="divide-y divide-slate-100">
                {scopedDepts.map((d) => (
                  <tr key={d.id} className="cursor-pointer hover:bg-slate-50" onClick={() => { setDept(d.name); setModal(null); }}>
                    <td className="px-3 py-1.5 font-medium text-[#0f2a6b]">{d.name}</td>
                    <td className="px-2 py-1.5 text-right">{d.completed}</td><td className="px-2 py-1.5 text-right">{d.inProgress}</td><td className="px-2 py-1.5 text-right text-rose-600">{d.overdue}</td><td className="px-2 py-1.5 text-right">{d.notStarted}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">Click a department to filter the screen.</p>
        </ModalShell>
      )}

      {modal?.kind === "overdue" && (
        <ModalShell title="Overdue employees" subtitle={`${kpi.overdue} employees have at least one overdue mandatory training`} onClose={() => setModal(null)}>
          <ul className="divide-y divide-slate-100">
            {[...scopedDepts].sort((a, b) => b.overdue - a.overdue).filter((d) => d.overdue > 0).map((d) => (
              <li key={d.id} className="flex items-center justify-between py-2 text-[12.5px]">
                <button type="button" onClick={() => { setDept(d.name); setModal(null); }} className="font-medium text-[#0f2a6b] hover:text-[#1a5cff]">{d.name}</button>
                <span className="text-rose-600">{d.overdue} <span className="text-slate-400">({d.overdue - d.prevOverdue >= 0 ? "+" : ""}{d.overdue - d.prevOverdue} vs. last month)</span></span>
              </li>
            ))}
          </ul>
          <Footer><PrimaryButton onClick={() => { remindOverdue(); setModal(null); }}><Send className="h-3.5 w-3.5" />Remind overdue learners</PrimaryButton></Footer>
        </ModalShell>
      )}

      {modal?.kind === "departments" && (
        <ModalShell title="Department completion" subtitle={`${kpi.rate}% overall · below ${AT_RISK_BELOW}% is at risk`} onClose={() => setModal(null)}>
          <div className="max-h-[55vh] overflow-y-auto"><DeptTable rows={deptRates} onPick={(d) => { setDept(d); setModal(null); }} /></div>
        </ModalShell>
      )}

      {modal?.kind === "deadlines" && (
        <ModalShell title="Upcoming deadlines" subtitle={`${deadlines.all.length} trainings due with learners behind`} onClose={() => setModal(null)}>
          <div className="max-h-[55vh] overflow-y-auto"><DeadlineTable rows={deadlines.all} deptScope={deptScope} onOpen={(id) => setModal({ kind: "view", id })} /></div>
        </ModalShell>
      )}

      {modal?.kind === "updates" && (
        <ModalShell title="Recent compliance updates" subtitle={`${feed.length} updates`} onClose={() => setModal(null)}>
          <ul className="max-h-[55vh] divide-y divide-slate-100 overflow-y-auto">{feed.map((u) => <UpdateRow key={u.id} u={u} onClick={() => u.trainingId && trainings.some((t) => t.id === u.trainingId) && setModal({ kind: "view", id: u.trainingId })} />)}</ul>
        </ModalShell>
      )}

      {modal?.kind === "acks" && (
        <ModalShell title="Pending acknowledgements" subtitle={`${kpi.ack}% of ${deptScope ?? "all"} employees have acknowledged every policy`} onClose={() => setModal(null)}>
          {pendingAcks.length ? <ul className="divide-y divide-slate-100">{pendingAcks.map(({ p, pending }) => <AckRow key={p.id} p={p} pending={pending} onRemind={() => remindPolicy(p, pending)} />)}</ul> : <Empty>Every policy is acknowledged.</Empty>}
        </ModalShell>
      )}

      {modal?.kind === "certs" && <CertsModal certs={certs.filter((c) => !deptScope || c.department === deptScope)} deptScope={deptScope} onClose={() => setModal(null)} onRenew={renewCert} onRemind={(c) => { log(`Renewal reminder sent to ${c.employee} (${c.certificate})`, "reminder", null); setToast(`Renewal reminder sent to ${c.employee}.`); }} />}

      {toast && (
        <div role="status" className="fixed bottom-5 right-5 z-[60] flex max-w-sm items-center gap-2.5 rounded-xl bg-[#0f1b3d] px-4 py-3 text-xs font-semibold text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 flex-none text-emerald-400" /><span>{toast}</span>
        </div>
      )}
    </>,
  );
}

/* ------------------------------------------------------------------ */

function PieGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" fill="#14b8a6" />
      <path d="M12 12V2.5A9.5 9.5 0 0 1 21.5 12Z" fill="#1d4ed8" />
    </svg>
  );
}
function CertGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
      <path d="M5 2.5h10l4 4v9.5H5Z" fill="#1d4ed8" />
      <path d="M8 8h6M8 11h7" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="16" cy="16.5" r="4.2" fill="#fff" stroke="#1d4ed8" strokeWidth="1.8" />
      <path d="M14.4 20.2 13.6 23l2.4-1.2 2.4 1.2-.8-2.8" fill="#1d4ed8" />
    </svg>
  );
}

function Kpi({ icon, tone, label, value, valueTone, sub, trend, trendSuffix, badUp, onClick }: { icon: ReactNode; tone: string; label: string; value: string; valueTone?: string; sub?: string; trend?: number; trendSuffix?: string; badUp?: boolean; onClick: () => void }) {
  const good = trend === undefined ? true : badUp ? trend <= 0 : trend >= 0;
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-2.5 rounded-2xl border border-[#e3ebf8] bg-white px-3 py-3 text-left shadow-[0_2px_8px_rgba(26,92,255,0.05)] transition-all hover:border-[#bfd6fd] hover:shadow-md">
      <span className={cn("flex h-10 w-10 flex-none items-center justify-center rounded-xl", tone)}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[10.5px] font-medium leading-tight text-[#1d3a8a]">{label}</span>
        <span className={cn("mt-1 block text-[25px] font-extrabold leading-none tracking-tight text-[#1d40d8]", valueTone)}>{value}</span>
        {trend !== undefined ? (
          <span className={cn("mt-1.5 flex items-center gap-1 whitespace-nowrap text-[10px] leading-tight", good ? "text-[#16a34a]" : "text-[#e11d48]")}>
            <svg viewBox="0 0 12 12" className={cn("h-3 w-3", trend < 0 && "rotate-180")} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 10.5V1.8M2.5 5.2 6 1.6l3.5 3.6" /></svg>
            <span>{Math.abs(trend)}<span className="text-[#3b5998]">{trendSuffix}</span></span>
          </span>
        ) : <span className="mt-1.5 block text-[10px] leading-tight text-[#3b5998]">{sub}</span>}
      </span>
    </button>
  );
}

function Card({ title, action, onAction, children }: { title: string; action?: string; onAction?: () => void; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-[15.5px] font-bold text-[#0f2a6b]">{title}</h2>
        {action && <button type="button" onClick={onAction} className="flex-none text-[12px] font-medium text-[#1a5cff] hover:underline">{action}</button>}
      </div>
      {children}
    </section>
  );
}

function StandingDonut({ rows, total, compliant }: { rows: { key: string; label: string; color: string; value: number }[]; total: number; compliant: number }) {
  const r = 53;
  const c = 2 * Math.PI * r;
  const sum = rows.reduce((s, x) => s + x.value, 0) || 1;
  let offset = 0;
  return (
    <div className="relative h-[140px] w-[140px] flex-none">
      <svg viewBox="0 0 130 130" className="h-full w-full -rotate-90" role="img" aria-label={`${compliant}% compliant of ${total} employees`}>
        {rows.map((x) => {
          if (!x.value) return null;
          const len = (x.value / sum) * c;
          const el = <circle key={x.key} cx="65" cy="65" r={r} fill="none" stroke={x.color} strokeWidth="19" strokeDasharray={`${Math.max(len - 1.2, 0.5)} ${c}`} strokeDashoffset={-offset}><title>{`${x.label}: ${x.value}`}</title></circle>;
          offset += len;
          return el;
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[26px] font-extrabold leading-none text-[#1d3a8a]">{compliant}%</span>
        <span className="mt-1 text-[12.5px] font-semibold text-[#1d3a8a]">Compliant</span>
      </div>
    </div>
  );
}

function UpdateRow({ u, onClick }: { u: ComplianceUpdate; onClick: () => void }) {
  return (
    <li>
      <button type="button" onClick={onClick} className="flex w-full items-center gap-2.5 py-2 text-left hover:bg-slate-50">
        <span className="flex w-5 flex-none justify-center">{UPDATE_ICON[u.kind]}</span>
        <span className="min-w-0 flex-1 text-[11.5px] leading-snug text-[#1e3a6e]">{u.text}</span>
        <span className="flex-none whitespace-nowrap text-[10.5px] text-[#3b5998]">{fmtWhen(u.at)}</span>
      </button>
    </li>
  );
}

function AckRow({ p, pending, onRemind }: { p: CompliancePolicy; pending: number; onRemind: () => void }) {
  const reminded = p.lastReminderAt !== null && COMPLIANCE_NOW - p.lastReminderAt < DAY_MS;
  return (
    <li className="flex items-center gap-2.5 py-2">
      <FileText className="h-5 w-5 flex-none fill-[#1d4ed8] text-white" strokeWidth={1.6} />
      <span className="min-w-0 flex-1 truncate text-[11px] text-[#1e3a6e]" title={p.name}>{p.name}</span>
      <span className="w-[74px] flex-none text-[10.5px] text-[#3b5998]">{pending} employees</span>
      {reminded ? <span className="w-[78px] flex-none text-right text-[10.5px] text-emerald-600">Reminded</span> : <button type="button" onClick={onRemind} className="w-[78px] flex-none text-right text-[10.5px] font-semibold text-[#1a5cff] underline underline-offset-2 hover:text-[#1450e6]">Send Reminder</button>}
    </li>
  );
}

function QuickTile({ icon, title, sub, onClick }: { icon: ReactNode; title: string; sub: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-[58px] items-center gap-2 rounded-xl border border-[#dbe6fb] bg-white px-2.5 py-2.5 text-left transition hover:border-[#bfd6fd] hover:bg-[#f5f8ff]">
      <span className="flex flex-none items-center justify-center">{icon}</span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block text-[11px] font-semibold text-[#0f2a6b]">{title}</span>
        <span className="mt-0.5 block text-[10px] text-[#3b5998]">{sub}</span>
      </span>
    </button>
  );
}

function DeptTable({ rows, onPick }: { rows: { name: string; rate: number }[]; onPick: (d: string) => void }) {
  return (
    <table className="w-full text-[11.5px]">
      <thead><tr className="bg-[#eef4ff] text-left text-[11px] font-semibold text-[#0f2a6b]"><th className="rounded-l-md px-2 py-2">#</th><th className="px-1 py-2">Department</th><th className="rounded-r-md px-2 py-2 text-right">Completion Rate</th></tr></thead>
      <tbody className="divide-y divide-slate-100">
        {rows.map((d, i) => {
          const r = Math.round(d.rate);
          const color = r < 70 ? "#ef4444" : r < 80 ? "#f59e0b" : "#2563eb";
          return (
            <tr key={d.name} onClick={() => onPick(d.name)} className="cursor-pointer hover:bg-slate-50" title={`Filter the screen to ${d.name}`}>
              <td className="px-2 py-2 text-[#1e3a6e]">{i + 1}</td>
              <td className="px-1 py-2 text-[#1e3a6e]">{d.name}</td>
              <td className="px-2 py-2">
                <span className="flex items-center justify-end gap-2"><span className="h-[8px] w-[72px] overflow-hidden rounded-full bg-[#e6edf9]"><span className="block h-full rounded-full" style={{ width: `${r}%`, background: color }} /></span><span className="w-8 text-right font-semibold" style={{ color }}>{r}%</span></span>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function DeadlineTable({ rows, deptScope, onOpen }: { rows: { t: ComplianceTraining; cell: DeptCell }[]; deptScope: string | null; onOpen: (id: string) => void }) {
  return (
    <table className="w-full text-[11.5px]">
      <thead><tr className="bg-[#eef4ff] text-left text-[11px] font-semibold text-[#0f2a6b]"><th className="rounded-l-md px-2 py-2">Date</th><th className="px-1 py-2">Training</th><th className="px-1 py-2">Audience</th><th className="rounded-r-md px-2 py-2 text-right" title="Learners behind their deadline">Learners</th></tr></thead>
      <tbody className="divide-y divide-slate-100">
        {rows.map(({ t, cell }) => {
          const days = daysUntil(t.dueDate);
          const tone = t.status === "Overdue" ? "bg-[#ffe4e6] text-[#be123c]" : t.status === "At Risk" || days <= 31 ? "bg-[#fff1dc] text-[#c2410c]" : "bg-[#e6efff] text-[#1d4ed8]";
          return (
            <tr key={t.id} onClick={() => onOpen(t.id)} className="cursor-pointer hover:bg-slate-50">
              <td className="whitespace-nowrap px-2 py-1.5"><span className={cn("rounded-md px-2 py-1 text-[11px] font-medium", tone)} title={`${days} day${days === 1 ? "" : "s"} left`}>{fmtDate(t.dueDate)}</span></td>
              <td className="px-1 py-1.5 leading-snug text-[#1e3a6e]">{t.name}</td>
              <td className="px-1 py-1.5 leading-snug text-[#1e3a6e]">{deptScope ?? t.audience}</td>
              <td className="px-2 py-1.5 text-right font-semibold text-[#e11d48]">{cell.overdue}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function CertsModal({ certs, deptScope, onClose, onRenew, onRemind }: { certs: ComplianceCertificate[]; deptScope: string | null; onClose: () => void; onRenew: (c: ComplianceCertificate) => void; onRemind: (c: ComplianceCertificate) => void }) {
  const [windowDays, setWindowDays] = useState(String(EXPIRY_WINDOW_DAYS));
  const [q, setQ] = useState("");
  const rows = certs
    .filter((c) => { const d = daysUntil(c.expiresOn); return d >= 0 && d <= Number(windowDays); })
    .filter((c) => !q.trim() || `${c.employee} ${c.certificate} ${c.department}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => a.expiresOn.localeCompare(b.expiresOn));
  return (
    <ModalShell title="Expiring certificates" subtitle={`${rows.length} expiring within ${windowDays} days${deptScope ? ` · ${deptScope}` : ""}`} onClose={onClose}>
      <div className="mb-3 flex flex-wrap gap-2">
        <div className="relative min-w-[150px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a5cff]" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search employee or certificate..." className="h-9 w-full rounded-lg border border-slate-200 pl-8 pr-2 text-[12.5px] focus:border-[#1a5cff] focus:outline-none" />
        </div>
        <Select value={windowDays} onChange={setWindowDays} options={["30", "60", "90", "120"]} label="Window (days)" className="w-[86px]" />
      </div>
      <ul className="max-h-[50vh] divide-y divide-slate-100 overflow-y-auto">
        {rows.map((c) => {
          const d = daysUntil(c.expiresOn);
          return (
            <li key={c.id} className="flex items-center gap-3 py-2">
              <span className="min-w-0 flex-1 leading-snug"><span className="block text-[12.5px] font-semibold text-[#0f2a6b]">{c.employee}</span><span className="block truncate text-[11px] text-slate-500">{c.certificate} · {c.department}</span></span>
              <span className={cn("flex-none text-[11px] font-medium", d <= 14 ? "text-rose-600" : d <= 30 ? "text-amber-600" : "text-slate-500")}>{fmtDate(c.expiresOn)}</span>
              <button type="button" onClick={() => onRemind(c)} aria-label={`Remind ${c.employee}`} className="rounded-md p-1.5 text-[#1a5cff] hover:bg-[#eef4ff]"><Send className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={() => onRenew(c)} className="inline-flex items-center gap-1 rounded-md bg-[#eef4ff] px-2 py-1 text-[11px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]"><RefreshCw className="h-3 w-3" />Renew</button>
            </li>
          );
        })}
        {!rows.length && <Empty>No certificates expire in this window.</Empty>}
      </ul>
    </ModalShell>
  );
}

function TrainingForm({ existing, names, onClose, onSave }: { existing?: ComplianceTraining; names: string[]; onClose: () => void; onSave: (draft: { name: string; type: TrainingType; audience: string; dueDate: string; status: TrainingStatus }, id: string | null) => void }) {
  const [name, setName] = useState(existing?.name ?? "");
  const [type, setType] = useState<TrainingType>(existing?.type ?? "Safety");
  const [audience, setAudience] = useState(existing?.audience ?? "All Employees");
  const [due, setDue] = useState(existing?.dueDate ?? isoOf(dateMs(TODAY_ISO) + 30 * DAY_MS));
  const [status, setStatus] = useState<TrainingStatus>(existing?.status ?? "On Track");
  const [error, setError] = useState<string | null>(null);
  const input = "h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none";
  return (
    <ModalShell title={existing ? "Edit mandatory training" : "Assign mandatory training"} subtitle={existing ? existing.audience : "Every employee in the audience gets it on their learning plan"} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const n = name.trim();
          if (!n) return setError("Enter the training name.");
          if (names.some((x) => x.toLowerCase() === n.toLowerCase() && x !== existing?.name)) return setError("A mandatory training with this name already exists.");
          if (!existing && due <= TODAY_ISO) return setError("Pick a due date after today.");
          onSave({ name: n, type, audience: existing?.audience ?? audience, dueDate: due, status }, existing?.id ?? null);
        }}
        className="grid grid-cols-2 gap-3 text-xs font-medium text-slate-600"
      >
        <label className="col-span-2 flex flex-col gap-1">Training name<input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Chemical Handling Safety" className={input} /></label>
        <label className="flex flex-col gap-1">Type<span className="relative"><select value={type} onChange={(e) => setType(e.target.value as TrainingType)} className={input}>{TRAINING_TYPES.map((t) => <option key={t}>{t}</option>)}</select><ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" /></span></label>
        {existing ? (
          <label className="flex flex-col gap-1">Status<span className="relative"><select value={status} onChange={(e) => setStatus(e.target.value as TrainingStatus)} className={input}>{TRAINING_STATUSES.map((t) => <option key={t}>{t}</option>)}</select><ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" /></span></label>
        ) : (
          <label className="flex flex-col gap-1">Audience<span className="relative"><select value={audience} onChange={(e) => setAudience(e.target.value)} className={input}>{Object.keys(AUDIENCES).map((a) => <option key={a}>{a}</option>)}</select><ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" /></span></label>
        )}
        <label className="flex flex-col gap-1">Due date<input type="date" value={due} min={existing ? undefined : isoOf(dateMs(TODAY_ISO) + DAY_MS)} onChange={(e) => setDue(e.target.value)} className={input} /></label>
        <p className="col-span-2 flex items-center gap-1.5 text-[11px] text-slate-500"><CalendarClock className="h-3.5 w-3.5" />{existing ? `Assigned to ${existing.audience}.` : `Covers: ${AUDIENCES[audience].join(", ")}.`}</p>
        {error && <p className="col-span-2 text-[11.5px] text-rose-600">{error}</p>}
        <div className="col-span-2 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
          <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-[#1a5cff] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1450e6]">{existing ? <Pencil className="h-3.5 w-3.5" /> : <UserPlus className="h-3.5 w-3.5" />}{existing ? "Save" : "Assign"}</button>
        </div>
      </form>
    </ModalShell>
  );
}
