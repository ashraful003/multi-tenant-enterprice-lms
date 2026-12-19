"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  Award,
  BarChart3,
  BookOpen,
  Building2,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  ChevronRight,
  Filter,
  Globe,
  Info,
  Megaphone,
  Send,
  ShieldCheck,
  Star,
  Target,
  UserPlus,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { SessionName } from "@/components/common/SessionName";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import { useSession } from "@/components/providers/SessionProvider";
import { combineStatus, usePlatformCollection } from "@/lib/usePlatformCollection";
import { cn } from "@/lib/utils";
import { Card, Detail, Donut, Empty, Footer, FormModal, Initials, Kpi, ModalShell, OrgHero, PrimaryButton, QuickAction, Trend } from "@/components/org-admin/ui";
import { EMPLOYEE_DEPARTMENTS, ORG_NOW, type OrgEmployee } from "@/lib/data/orgEmployees";
import { CreateLoginModal, LoginCreatedModal, type LoginDone } from "@/components/org-admin/CreateLoginModal";
import type { LoginRole } from "@/lib/accounts";
import type {
  ApprovalType,
  OrgActivity,
  OrgAnnouncement,
  OrgApproval,
  OrgComplianceTraining,
  OrgDepartment,
  OrgSession,
} from "@/lib/data/orgDashboard";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const ALL = "All Departments";
const fmt = (n: number) => n.toLocaleString("en-US");
const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);
const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

const APPROVAL_META: Record<ApprovalType, { label: string; sub: string; icon: ReactNode; tone: string; href: string }> = {
  "Course enrollment": { label: "Course enrollment requests", sub: "Employees waiting for approval", icon: <Users className="h-4 w-4" />, tone: "bg-[#e8f0ff] text-[#1a5cff]", href: "/approvals" },
  "Learning plan": { label: "Learning plan approvals", sub: "Manager submissions", icon: <BookOpen className="h-4 w-4" />, tone: "bg-[#dcfce7] text-[#16a34a]", href: "/learning-plans" },
  "External training": { label: "External training nominations", sub: "Requires review", icon: <Globe className="h-4 w-4" />, tone: "bg-[#e8f0ff] text-[#1a5cff]", href: "/approvals" },
  "New course": { label: "New course requests", sub: "From department heads", icon: <BookOpen className="h-4 w-4" />, tone: "bg-[#ffe4e6] text-[#e11d48]", href: "/courses" },
};

function priorityOf(count: number) {
  return count >= 10 ? { label: "High", cls: "bg-[#ffe4e6] text-[#e11d48]" } : count >= 6 ? { label: "Medium", cls: "bg-[#fef3c7] text-[#b45309]" } : { label: "Low", cls: "bg-[#dcfce7] text-[#15803d]" };
}

const PLAN_ROWS = [
  { key: "completed", label: "Completed", color: "#22c55e" },
  { key: "inProgress", label: "In Progress", color: "#2563eb" },
  { key: "notStarted", label: "Not Started", color: "#f59e0b" },
  { key: "overdue", label: "Overdue", color: "#ef4444" },
] as const;

const ANNOUNCE_ICON: Record<OrgAnnouncement["icon"], { icon: ReactNode; tone: string }> = {
  megaphone: { icon: <Megaphone className="h-4 w-4" />, tone: "bg-[#ffe4e6] text-[#e11d48]" },
  book: { icon: <BookOpen className="h-4 w-4" />, tone: "bg-[#fef3c7] text-[#d97706]" },
  users: { icon: <Users className="h-4 w-4" />, tone: "bg-[#ede9fe] text-[#7c3aed]" },
  star: { icon: <Star className="h-4 w-4" />, tone: "bg-[#ffedd5] text-[#ea580c]" },
};

/** employee role → sign-in role (HR admins manage the organization) */
const DASH_LOGIN_ROLES: { role: LoginRole; label: string }[] = [{ role: "learner", label: "Employee" }, { role: "learner", label: "Manager" }, { role: "org_admin", label: "HR Admin" }];
const PLAN_OPTIONS = ["Leadership Development", "Data Literacy Path", "Compliance Essentials", "Sales Excellence Path", "Manager Readiness Path"];

type Modal =
  | { kind: "session"; session: OrgSession }
  | { kind: "approvals"; type: ApprovalType }
  | { kind: "compliance"; training: OrgComplianceTraining }
  | { kind: "announcement"; item: OrgAnnouncement }
  | { kind: "addEmployee" }
  | { kind: "assignPlan" }
  | { kind: "createSession" }
  | null;

/* ------------------------------------------------------------------ */
/* Screen                                                              */
/* ------------------------------------------------------------------ */

export function OrgDashboardScreen() {
  const { user } = useSession();
  const [departments, setDepartments, dStatus] = usePlatformCollection<OrgDepartment>("org.departments");
  const [compliance, setCompliance, cStatus] = usePlatformCollection<OrgComplianceTraining>("org.compliance");
  const [sessions, setSessions, sStatus] = usePlatformCollection<OrgSession>("org.sessions");
  const [approvals, setApprovals, aStatus] = usePlatformCollection<OrgApproval>("org.approvals");
  const [activity, setActivity, actStatus] = usePlatformCollection<OrgActivity>("org.activity");
  const [announcements, , nStatus] = usePlatformCollection<OrgAnnouncement>("org.announcements");
  const [, setEmployeeList] = usePlatformCollection<OrgEmployee>("org.employees");
  const [loginDone, setLoginDone] = useState<(LoginDone & { roleLabel: string }) | null>(null);
  const [newDept, setNewDept] = useState("");
  const dataStatus = combineStatus(dStatus, cStatus, sStatus, aStatus, actStatus, nStatus);

  const [dept, setDept] = useState(ALL);
  const [modal, setModal] = useState<Modal>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  /* ---------------- derived data (follows the department filter) ---------------- */

  const scope = useMemo(() => (dept === ALL ? departments : departments.filter((d) => d.name === dept)), [departments, dept]);
  const orgEmployees = departments.reduce((s, d) => s + d.employees, 0);

  const stats = useMemo(() => {
    const employees = scope.reduce((s, d) => s + d.employees, 0);
    const learners = scope.reduce((s, d) => s + d.activeLearners, 0);
    const weighted = (key: "completion" | "compliance") => (employees ? Math.round(scope.reduce((s, d) => s + d[key] * d.employees, 0) / employees) : 0);
    return {
      employees,
      learners,
      completion: weighted("completion"),
      compliance: weighted("compliance"),
      certificates: scope.reduce((s, d) => s + d.certificates, 0),
    };
  }, [scope]);

  const deptSessions = useMemo(() => (dept === ALL ? sessions : sessions.filter((s) => s.department === dept)), [sessions, dept]);
  const deptActivity = useMemo(
    () => [...(dept === ALL ? activity : activity.filter((a) => a.department === dept))].sort((a, b) => b.at - a.at),
    [activity, dept],
  );
  const pendingByType = useMemo(() => {
    const pending = approvals.filter((a) => a.status === "Pending" && (dept === ALL || a.department === dept));
    return (Object.keys(APPROVAL_META) as ApprovalType[]).map((type) => ({ type, items: pending.filter((a) => a.type === type) }));
  }, [approvals, dept]);

  const plans = useMemo(() => {
    const totals = { completed: 0, inProgress: 0, notStarted: 0, overdue: 0 };
    for (const d of scope) for (const k of Object.keys(totals) as (keyof typeof totals)[]) totals[k] += d.plans[k];
    return totals;
  }, [scope]);
  const planTotal = plans.completed + plans.inProgress + plans.notStarted + plans.overdue;

  // compliance completion shifts with the selected department's compliance score
  const complianceRows = useMemo(() => {
    const shift = dept === ALL ? 0 : stats.compliance - 92;
    return compliance.map((c) => {
      const completion = Math.max(0, Math.min(100, c.completion + shift));
      return { ...c, completion, status: completion >= 85 ? "On Track" : completion >= 70 ? "At Risk" : "Behind" };
    });
  }, [compliance, dept, stats.compliance]);

  const topDepartments = useMemo(
    () => [...departments].sort((a, b) => b.completion - a.completion).slice(0, 5),
    [departments],
  );

  /* ---------------- actions ---------------- */

  const notify = (t: string) => setToast(t);

  function logActivity(employee: string, department: string, act: string, item: string) {
    setActivity((prev) => [{ id: uid("a"), employee, department, activity: act, item, time: "Just now", at: Date.now() }, ...prev]);
  }

  function decide(id: string, approve: boolean) {
    const req = approvals.find((a) => a.id === id);
    if (!req) return;
    setApprovals((prev) => prev.map((a) => (a.id === id ? { ...a, status: approve ? "Approved" : "Rejected" } : a)));
    if (approve) logActivity(req.employee, req.department, req.type === "Course enrollment" ? "Enrolled in a course" : `${req.type} approved`, req.detail);
    notify(`${req.type} request from ${req.employee} ${approve ? "approved" : "rejected"}.`);
  }

  function sendReminder(training: OrgComplianceTraining) {
    setCompliance((prev) => prev.map((c) => (c.id === training.id ? { ...c, remindersSent: c.remindersSent + 1 } : c)));
    const target = dept === ALL ? "all employees" : dept;
    notify(`Reminder for "${training.name}" sent to ${target} who haven't completed it.`);
  }

  const welcomeOrg = user.tenant ?? "Acme Corp";

  if (dataStatus !== "ready") {
    return (
      <AppShell screenLabel="Screen 1" sidebarFooter={["People develop people. Together.", "Learn · Grow · Perform"]}>
        <PlatformDataState status={dataStatus} />
      </AppShell>
    );
  }

  return (
    <AppShell screenLabel="Screen 1" sidebarFooter={["People develop people. Together.", "Learn · Grow · Perform"]}>
      {/* HERO */}
      <OrgHero
        title={<>Welcome back, <SessionName /> <span aria-hidden>👋</span></>}
        description={<>Manage employee learning, compliance, and performance at {welcomeOrg} Learning Hub.</>}
        stats={[
          { icon: <Building2 className="h-4 w-4" />, label: welcomeOrg },
          { icon: <Users className="h-4 w-4" />, label: `${fmt(orgEmployees)} employees`, href: "/employees" },
          { icon: <BarChart3 className="h-4 w-4" />, label: `${EMPLOYEE_DEPARTMENTS.length} departments`, href: "/departments" },
          { icon: <Globe className="h-4 w-4" />, label: "Growing skills together" },
        ]}
      />

      {/* FILTER CHIP */}
      {dept !== ALL && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#bfd6fd] bg-[#f5f8ff] px-4 py-2 text-[13px]">
          <Filter className="h-4 w-4 text-[#1a5cff]" />
          Showing data for <span className="font-semibold text-[#0f1b3d]">{dept}</span>
          <button type="button" onClick={() => setDept(ALL)} className="ml-auto inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 text-xs font-semibold text-[#1a5cff] ring-1 ring-[#bfd6fd] hover:bg-[#eef4ff]">
            <X className="h-3.5 w-3.5" /> Clear filter
          </button>
        </div>
      )}

      {/* KPI CARDS */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi href="/employees" icon={<Users className="h-5 w-5" />} tone="bg-[#e8f0ff] text-[#1a5cff]" label="Total Employees" value={fmt(stats.employees)}
          sub={dept === ALL ? <Trend>+5% from last month</Trend> : <span className="text-slate-500">{pct(stats.employees, orgEmployees)}% of organization</span>} />
        <Kpi href="/employees" icon={<Users className="h-5 w-5" />} tone="bg-[#dcfce7] text-[#16a34a]" label="Active Learners" value={fmt(stats.learners)}
          sub={<span className="text-slate-500">{pct(stats.learners, stats.employees)}% of employees</span>} />
        <Kpi href="/courses" icon={<Target className="h-5 w-5" />} tone="bg-[#ede9fe] text-[#7c3aed]" label="Course Completion Rate" value={`${stats.completion}%`}
          sub={dept === ALL ? <Trend>+8% from last month</Trend> : <span className="text-slate-500">{stats.completion >= 80 ? "Above" : "Below"} 80% target</span>} />
        <Kpi href="/compliance" icon={<ShieldCheck className="h-5 w-5" />} tone="bg-[#dcfce7] text-[#16a34a]" label="Compliance Status" value={`${stats.compliance}%`}
          sub={dept === ALL ? <Trend>+4% from last month</Trend> : <span className="text-slate-500">{stats.compliance >= 90 ? "Compliant" : "Needs attention"}</span>} />
        <Kpi href="/sessions" icon={<Calendar className="h-5 w-5" />} tone="bg-[#e8f0ff] text-[#1a5cff]" label="Upcoming Sessions" value={String(deptSessions.length)}
          sub={<span className="text-slate-500">Next 30 days</span>} />
        <Kpi href="/certificates" icon={<Award className="h-5 w-5" />} tone="bg-[#e8f0ff] text-[#1a5cff]" label="Certificates Issued" value={fmt(stats.certificates)}
          sub={dept === ALL ? <Trend>+12% from last month</Trend> : <span className="text-slate-500">{pct(stats.certificates, departments.reduce((s, d) => s + d.certificates, 0))}% of all certificates</span>} />
      </div>

      {/* ROW 1 */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.18fr)_minmax(0,1.2fr)_minmax(0,1fr)]">
        <Card title="Department Learning Progress" href="/departments" hint="Click a department to filter the dashboard">
          <ul className="flex flex-col gap-1">
            {departments.map((d) => {
              const active = dept === d.name;
              return (
                <li key={d.id}>
                  <button type="button" onClick={() => setDept((cur) => (cur === d.name ? ALL : d.name))} aria-pressed={active}
                    className={cn("grid w-full grid-cols-[122px_minmax(0,1fr)_34px] items-center gap-3 rounded-lg px-1.5 py-[5px] text-left text-[12.5px] transition-colors hover:bg-slate-50",
                      active && "bg-[#eef4ff] ring-1 ring-[#bfd6fd]", dept !== ALL && !active && "opacity-50")}>
                    <span className="truncate text-[#334155]">{d.name}</span>
                    <span className="h-2.5 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-[#3b82f6]" style={{ width: `${d.completion}%` }} /></span>
                    <span className="text-right text-[12px] text-slate-600">{d.completion}%</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card title="Mandatory Compliance Training" href="/compliance">
          <table className="w-full text-[12px]">
            <thead>
              <tr className="bg-[#f8fafc] text-left font-medium text-slate-500">
                <th className="rounded-l-lg px-2 py-2 font-medium">Training Name</th>
                <th className="px-2 py-2 font-medium">Completion</th>
                <th className="px-2 py-2 font-medium">Status</th>
                <th className="rounded-r-lg px-2 py-2 font-medium">Due Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[#334155]">
              {complianceRows.map((c) => (
                <tr key={c.id} onClick={() => setModal({ kind: "compliance", training: c })} className="cursor-pointer hover:bg-slate-50/70">
                  <td className="px-2 py-2 leading-tight">{c.name}</td>
                  <td className="px-2 py-2">
                    <span className="block text-[11px] text-slate-500">{c.completion}%</span>
                    <span className="mt-0.5 block h-1.5 w-[72px] overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-[#1a5cff]" style={{ width: `${c.completion}%` }} /></span>
                  </td>
                  <td className="px-2 py-2">
                    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[11px] font-semibold",
                      c.status === "On Track" ? "bg-[#dcfce7] text-[#15803d]" : c.status === "At Risk" ? "bg-[#fef3c7] text-[#b45309]" : "bg-[#ffe4e6] text-[#e11d48]")}>
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />{c.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-2 py-2 text-slate-600">{c.dueDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card title="Learning Plan Overview" href="/learning-plans">
          <div className="flex items-center gap-4">
            <Donut rows={PLAN_ROWS.map((r) => ({ ...r, value: plans[r.key] }))} total={planTotal} />
            <ul className="flex min-w-0 flex-1 flex-col gap-2 text-[12px]">
              {PLAN_ROWS.map((r) => (
                <li key={r.key} className="grid grid-cols-[minmax(0,1fr)_30px_32px] items-center gap-1">
                  <span className="flex min-w-0 items-center gap-2 text-[#334155]"><span className="h-2.5 w-2.5 flex-none rounded-full" style={{ backgroundColor: r.color }} /><span className="truncate">{r.label}</span></span>
                  <span className="text-right font-semibold text-[#0f1b3d]">{plans[r.key]}</span>
                  <span className="text-right text-slate-500">{pct(plans[r.key], planTotal)}%</span>
                </li>
              ))}
            </ul>
          </div>
          <button type="button" onClick={() => setModal({ kind: "assignPlan" })} className="mt-4 flex w-full items-center gap-3 rounded-xl bg-[#f5f8ff] px-3 py-3 text-left hover:bg-[#eef4ff]">
            <Info className="h-5 w-5 flex-none text-[#1a5cff]" />
            <span className="flex-1 text-[12px] text-[#334155]">{Math.max(1, Math.round(plans.inProgress / 5))} new learning plan assignments this month</span>
            <span className="text-right"><span className="block text-[15px] font-bold text-emerald-600">+18%</span><span className="block text-[11px] text-slate-500">from last month</span></span>
          </button>
        </Card>
      </div>

      {/* ROW 2 */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.12fr)_minmax(0,1.08fr)_minmax(0,0.92fr)]">
        <Card title="Upcoming Training Sessions" href="/sessions">
          <table className="w-full text-[12px]">
            <thead>
              <tr className="bg-[#f8fafc] text-left font-medium text-slate-500">
                <th className="rounded-l-lg px-2 py-2 font-medium">Date &amp; Time</th>
                <th className="px-2 py-2 font-medium">Session Title</th>
                <th className="px-2 py-2 font-medium">Trainer</th>
                <th className="px-2 py-2 font-medium">Enrolled</th>
                <th className="w-5 rounded-r-lg px-1 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[#334155]">
              {deptSessions.slice(0, 4).map((s) => (
                <tr key={s.id} onClick={() => setModal({ kind: "session", session: s })} className="cursor-pointer hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-2 py-2 leading-tight">{s.date}<br /><span className="text-slate-500">{s.time}</span></td>
                  <td className="px-2 py-2 leading-tight">{s.title}</td>
                  <td className="px-2 py-2 leading-tight">{s.trainer}</td>
                  <td className="whitespace-nowrap px-2 py-2">{s.enrolled} / {s.capacity}</td>
                  <td className="px-1 py-2 text-slate-400"><ChevronRight className="h-4 w-4" /></td>
                </tr>
              ))}
            </tbody>
          </table>
          {deptSessions.length === 0 && <Empty>No upcoming sessions for {dept}.</Empty>}
        </Card>

        <Card title="Pending Approvals / Requests" href="/approvals">
          <ul className="flex flex-col">
            {pendingByType.map(({ type, items }) => {
              const meta = APPROVAL_META[type];
              const pr = priorityOf(items.length);
              return (
                <li key={type}>
                  <button type="button" onClick={() => setModal({ kind: "approvals", type })} className="grid w-full grid-cols-[32px_minmax(0,1fr)_24px_58px_14px] items-center gap-2 rounded-lg px-1 py-2.5 text-left hover:bg-slate-50">
                    <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", meta.tone)}>{meta.icon}</span>
                    <span className="min-w-0">
                      <span className="block truncate text-[12.5px] font-semibold text-[#0f1b3d]">{meta.label}</span>
                      <span className="block truncate text-[11px] text-slate-500">{meta.sub}</span>
                    </span>
                    <span className="text-right text-[16px] font-bold text-[#0f1b3d]">{items.length}</span>
                    <span className={cn("rounded-md py-0.5 text-center text-[11px] font-semibold", items.length ? pr.cls : "bg-slate-100 text-slate-500")}>{items.length ? pr.label : "None"}</span>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card title="Quick Actions">
          <div className="grid grid-cols-2 gap-3">
            <QuickAction tone="bg-[#e8f0ff] text-[#1a5cff]" icon={<UserPlus className="h-6 w-6" />} title="Add Employee" sub="Create new user account" onClick={() => setModal({ kind: "addEmployee" })} />
            <QuickAction tone="bg-[#e6f7ee] text-[#16a34a]" icon={<BookOpen className="h-6 w-6" />} title="Assign Learning Plan" sub="Assign to employees" onClick={() => setModal({ kind: "assignPlan" })} />
            <QuickAction tone="bg-[#f1ebfe] text-[#7c3aed]" icon={<CalendarPlus className="h-6 w-6" />} title="Create Session" sub="Schedule training session" onClick={() => setModal({ kind: "createSession" })} />
            <QuickAction tone="bg-[#e8f0ff] text-[#1a5cff]" icon={<BarChart3 className="h-6 w-6" />} title="View Reports" sub="Learning & compliance" href="/reports" />
          </div>
        </Card>
      </div>

      {/* ROW 3 */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1.1fr)_minmax(0,1fr)]">
        <Card title="Recent Employee Activity" href="/employees">
          <table className="w-full text-[12px]">
            <thead>
              <tr className="bg-[#f8fafc] text-left font-medium text-slate-500">
                <th className="rounded-l-lg px-2 py-2 font-medium">Employee</th>
                <th className="px-2 py-2 font-medium">Activity</th>
                <th className="px-2 py-2 font-medium">Course / Plan</th>
                <th className="rounded-r-lg px-2 py-2 font-medium">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[#334155]">
              {deptActivity.slice(0, 5).map((a) => (
                <tr key={a.id}>
                  <td className="whitespace-nowrap px-2 py-2">
                    <span className="flex items-center gap-2"><Initials name={a.employee} />{a.employee}</span>
                  </td>
                  <td className="px-2 py-2 leading-tight">{a.activity}</td>
                  <td className="px-2 py-2 leading-tight">{a.item}</td>
                  <td className="whitespace-nowrap px-2 py-2 text-slate-500">{a.time}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {deptActivity.length === 0 && <Empty>No recent activity in {dept}.</Empty>}
        </Card>

        <Card title="Top Performing Departments" href="/departments">
          <table className="w-full text-[12px]">
            <thead>
              <tr className="bg-[#f8fafc] text-left font-medium text-slate-500">
                <th className="w-7 rounded-l-lg px-2 py-2" />
                <th className="px-2 py-2 font-medium">Department</th>
                <th className="px-2 py-2 font-medium">Active Learners</th>
                <th className="rounded-r-lg px-2 py-2 font-medium">Completion Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[#334155]">
              {topDepartments.map((d, i) => (
                <tr key={d.id} onClick={() => setDept((cur) => (cur === d.name ? ALL : d.name))}
                  className={cn("cursor-pointer hover:bg-slate-50/70", dept === d.name && "bg-[#eef4ff]")}>
                  <td className="px-2 py-2"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#fef3c7] text-[10.5px] font-bold text-[#b45309]">{i + 1}</span></td>
                  <td className="whitespace-nowrap px-2 py-2 font-medium text-[#0f1b3d]">{d.name}</td>
                  <td className="whitespace-nowrap px-2 py-2">{d.activeLearners} / {d.employees}</td>
                  <td className="px-2 py-2">
                    <span className="flex items-center gap-2">
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-[#3b82f6]" style={{ width: `${d.completion}%` }} /></span>
                      <span className="w-8 text-right text-slate-600">{d.completion}%</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card title="Announcements" href="/announcements">
          <ul className="flex flex-col">
            {announcements.map((n) => (
              <li key={n.id}>
                <button type="button" onClick={() => setModal({ kind: "announcement", item: n })} className="flex w-full items-center gap-3 rounded-lg px-1 py-2 text-left hover:bg-slate-50">
                  <span className={cn("flex h-8 w-8 flex-none items-center justify-center rounded-lg", ANNOUNCE_ICON[n.icon].tone)}>{ANNOUNCE_ICON[n.icon].icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] font-semibold text-[#0f1b3d]">{n.title}</span>
                    <span className="block truncate text-[11.5px] text-slate-500">{n.body}</span>
                  </span>
                  <span className="flex-none text-[11px] text-slate-500">{n.time}</span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* ---------------- MODALS ---------------- */}

      {modal?.kind === "session" && (
        <ModalShell title={modal.session.title} subtitle={`${modal.session.date} · ${modal.session.time}`} onClose={() => setModal(null)}>
          <dl className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-xs">
            <Detail label="Trainer" value={modal.session.trainer} />
            <Detail label="Department" value={modal.session.department} />
            <Detail label="Location" value={modal.session.location} />
            <Detail label="Enrolled" value={`${modal.session.enrolled} / ${modal.session.capacity} (${modal.session.capacity - modal.session.enrolled} seats left)`} />
          </dl>
          <Footer>
            <Link href="/sessions" className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Open Sessions</Link>
            <PrimaryButton
              disabled={modal.session.enrolled >= modal.session.capacity}
              onClick={() => {
                const s = modal.session;
                setSessions((prev) => prev.map((x) => (x.id === s.id ? { ...x, enrolled: x.enrolled + 1 } : x)));
                setModal({ kind: "session", session: { ...s, enrolled: s.enrolled + 1 } });
                notify(`Seat reserved in "${s.title}".`);
              }}
            >
              <UserPlus className="h-3.5 w-3.5" /> Reserve a seat
            </PrimaryButton>
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "approvals" && (() => {
        const meta = APPROVAL_META[modal.type];
        const list = pendingByType.find((p) => p.type === modal.type)?.items ?? [];
        return (
          <ModalShell title={meta.label} subtitle={`${list.length} pending${dept !== ALL ? ` · ${dept}` : ""}`} onClose={() => setModal(null)}>
            <ul className="max-h-[55vh] divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
              {list.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
                  <Initials name={r.employee} />
                  <span className="min-w-[160px] flex-1">
                    <span className="block text-[12.5px] font-semibold text-[#0f1b3d]">{r.employee} · {r.detail}</span>
                    <span className="block text-[11px] text-slate-500">{r.department} · submitted {r.submitted}</span>
                  </span>
                  <button type="button" onClick={() => decide(r.id, false)} className="inline-flex items-center gap-1 rounded-md border border-rose-200 px-2 py-1 text-[11.5px] font-semibold text-rose-600 hover:bg-rose-50"><XCircle className="h-3.5 w-3.5" />Reject</button>
                  <button type="button" onClick={() => decide(r.id, true)} className="inline-flex items-center gap-1 rounded-md bg-[#1a5cff] px-2 py-1 text-[11.5px] font-semibold text-white hover:bg-[#1450e6]"><CheckCircle2 className="h-3.5 w-3.5" />Approve</button>
                </li>
              ))}
              {list.length === 0 && <li className="px-3 py-6 text-center text-xs text-slate-500">No pending requests.</li>}
            </ul>
            <Footer>
              <Link href={meta.href} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Open full list</Link>
              {list.length > 1 && (
                <PrimaryButton onClick={() => { list.forEach((r) => decide(r.id, true)); notify(`${list.length} requests approved.`); }}>
                  <CheckCircle2 className="h-3.5 w-3.5" /> Approve all
                </PrimaryButton>
              )}
            </Footer>
          </ModalShell>
        );
      })()}

      {modal?.kind === "compliance" && (
        <ModalShell title={modal.training.name} subtitle={`Due ${modal.training.dueDate}`} onClose={() => setModal(null)}>
          <p className="mb-3 text-[12.5px] text-slate-600">{modal.training.description}</p>
          <dl className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-xs">
            <Detail label="Completion" value={`${complianceRows.find((c) => c.id === modal.training.id)?.completion ?? modal.training.completion}%`} />
            <Detail label="Scope" value={dept} />
            <Detail label="Not completed" value={`${Math.round(stats.employees * (1 - (complianceRows.find((c) => c.id === modal.training.id)?.completion ?? 0) / 100))} employees`} />
            <Detail label="Reminders sent" value={String(compliance.find((c) => c.id === modal.training.id)?.remindersSent ?? 0)} />
          </dl>
          <Footer>
            <Link href="/compliance" className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Open Compliance</Link>
            <PrimaryButton onClick={() => sendReminder(modal.training)}><Send className="h-3.5 w-3.5" /> Send reminder</PrimaryButton>
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "announcement" && (
        <ModalShell title={modal.item.title} subtitle={modal.item.time} onClose={() => setModal(null)}>
          <p className="text-[13px] leading-relaxed text-slate-600">{modal.item.body}</p>
          <Footer>
            <Link href="/announcements" className="rounded-lg bg-[#1a5cff] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1450e6]">All announcements</Link>
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "addEmployee" && (
        <CreateLoginModal
          title="Add Employee"
          subtitle="Creates their sign-in account — they log in with this email and password"
          roles={DASH_LOGIN_ROLES}
          extra={
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-[#0f1b3d]">Department</span>
              <select value={newDept} onChange={(ev) => setNewDept(ev.target.value)} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none">{departments.map((d) => <option key={d.name}>{d.name}</option>)}</select>
            </label>
          }
          submitLabel="Create employee account"
          onClose={() => setModal(null)}
          onDone={(d) => {
            const department = newDept || departments[0]?.name || EMPLOYEE_DEPARTMENTS[0];
            if (d.created) {
              setDepartments((prev) => prev.map((x) => (x.name === department ? { ...x, employees: x.employees + 1 } : x)));
              setEmployeeList((prev) => {
                if (prev.some((e) => e.email === d.email)) return prev;
                const max = prev.reduce((m, e) => Math.max(m, Number(e.employeeId.slice(4)) || 0), 1000);
                const now = ORG_NOW;
                const emp: OrgEmployee = { id: `emp-${Date.now().toString(36)}`, employeeId: `EMP-${max + 1}`, name: d.name, email: d.email, department, role: d.roleLabel === "Manager" ? "Manager" : d.roleLabel === "HR Admin" ? "HR Admin" : "Employee", learningPlans: 0, status: "Invited", lastActiveAt: now, lastActivity: "Sign-in account created", joinedAt: now, onboarding: "Not started" };
                return [emp, ...prev];
              });
              logActivity(d.name, department, "Joined the organization", "Onboarding");
            }
            setModal(null);
            setLoginDone(d);
          }}
        />
      )}

      {loginDone && <LoginCreatedModal done={loginDone} onClose={() => setLoginDone(null)} />}

      {modal?.kind === "assignPlan" && (
        <FormModal
          title="Assign Learning Plan"
          subtitle="Assign a plan to a department's active learners"
          fields={[
            { name: "plan", label: "Learning plan", options: PLAN_OPTIONS },
            { name: "department", label: "Department", options: departments.map((d) => d.name), initial: dept !== ALL ? dept : departments[0]?.name },
            { name: "count", label: "Learners to assign", type: "number", initial: "5" },
          ]}
          submitLabel="Assign plan"
          onClose={() => setModal(null)}
          onSubmit={(v) => {
            const d = departments.find((x) => x.name === v.department);
            const n = Math.floor(Number(v.count));
            if (!d || !(n > 0)) return "Choose a department and a number of learners.";
            if (n > d.plans.notStarted + d.plans.completed) return `${d.name} has only ${d.plans.notStarted + d.plans.completed} learners without an active plan.`;
            // learners without an active plan move to "In Progress"
            const fromNotStarted = Math.min(n, d.plans.notStarted);
            const fromCompleted = n - fromNotStarted;
            setDepartments((prev) => prev.map((x) => (x.id === d.id
              ? { ...x, plans: { ...x.plans, inProgress: x.plans.inProgress + n, notStarted: x.plans.notStarted - fromNotStarted, completed: x.plans.completed - fromCompleted } }
              : x)));
            logActivity("HR-L&D Team", d.name, `Assigned to ${n} learners`, v.plan);
            setModal(null);
            notify(`"${v.plan}" assigned to ${n} learners in ${d.name}.`);
            return null;
          }}
        />
      )}

      {modal?.kind === "createSession" && (
        <FormModal
          title="Create Session"
          subtitle="Schedule a training session"
          fields={[
            { name: "title", label: "Session title", placeholder: "e.g. Time Management Essentials" },
            { name: "trainer", label: "Trainer", placeholder: "e.g. Dr. Sarah Khan" },
            { name: "date", label: "Date", type: "date", initial: "2024-06-30" },
            { name: "time", label: "Time", type: "time", initial: "10:00" },
            { name: "department", label: "Audience", options: departments.map((d) => d.name), initial: dept !== ALL ? dept : departments[0]?.name },
            { name: "capacity", label: "Capacity", type: "number", initial: "25" },
          ]}
          submitLabel="Create session"
          onClose={() => setModal(null)}
          onSubmit={(v) => {
            if (!v.title.trim() || !v.trainer.trim() || !v.date) return "Title, trainer and date are required.";
            const [y, m, d] = v.date.split("-").map(Number);
            const date = new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
            const [hh, mm] = (v.time || "10:00").split(":").map(Number);
            const time = `${hh % 12 || 12}:${String(mm).padStart(2, "0")} ${hh < 12 ? "AM" : "PM"}`;
            const session: OrgSession = { id: uid("s"), date, time, title: v.title.trim(), trainer: v.trainer.trim(), enrolled: 0, capacity: Math.max(1, Number(v.capacity) || 25), department: v.department, location: "To be confirmed" };
            setSessions((prev) => [...prev, session].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()));
            setModal(null);
            notify(`"${session.title}" scheduled for ${date}.`);
            return null;
          }}
        />
      )}

      {toast && (
        <div role="status" className="fixed bottom-5 right-5 z-[60] flex max-w-sm items-center gap-2.5 rounded-xl bg-[#0f1b3d] px-4 py-3 text-xs font-semibold text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 flex-none text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}
    </AppShell>
  );
}
