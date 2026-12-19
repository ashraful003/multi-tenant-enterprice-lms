"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { UserProfile } from "@/lib/profile";
import {
  KeyRound,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BarChart3,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Filter,
  Globe,
  Mail,
  Megaphone,
  MoreHorizontal,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Upload,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  UserX,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import { useSession } from "@/components/providers/SessionProvider";
import { Card, Detail, Donut, Empty, Footer, FormModal, Initials, Kpi, ModalShell, OrgHero, PrimaryButton, QuickAction, Trend } from "@/components/org-admin/ui";
import { SessionName } from "@/components/common/SessionName";
import { CreateLoginModal, LoginCreatedModal, type LoginDone } from "@/components/org-admin/CreateLoginModal";
import { fetchLoginStatus, type LoginRole } from "@/lib/accounts";
import { combineStatus, usePlatformCollection } from "@/lib/usePlatformCollection";
import { cn } from "@/lib/utils";
import { EMPLOYEE_DEPARTMENTS, ORG_NOW, type EmployeeStatus, type OrgEmployee, type OrgInvitation } from "@/lib/data/orgEmployees";
import type { OrgActivity, OrgAnnouncement } from "@/lib/data/orgDashboard";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const ALL_DEPTS = "All Departments";
const ALL_ROLES = "All Roles";
const ALL_STATUSES = "All Statuses";
const fmt = (n: number) => n.toLocaleString("en-US");
const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);
const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

function ago(ms: number) {
  const h = Math.floor(Math.max(0, ORG_NOW - ms) / 3600_000);
  if (h < 1) return "Just now";
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return d < 7 ? `${d}d ago` : `${Math.floor(d / 7)}w ago`;
}

const STATUS_ROWS: { key: EmployeeStatus; label: string; color: string; pill: string }[] = [
  { key: "Active", label: "Active", color: "#22c55e", pill: "bg-[#dcfce7] text-[#15803d]" },
  { key: "Invited", label: "Invited", color: "#f59e0b", pill: "bg-[#fef3c7] text-[#b45309]" },
  { key: "Inactive", label: "Inactive", color: "#2563eb", pill: "bg-slate-100 text-slate-500" },
  { key: "Deactivated", label: "Deactivated", color: "#ef4444", pill: "bg-[#ffe4e6] text-[#e11d48]" },
  { key: "On Leave", label: "Others", color: "#94a3b8", pill: "bg-slate-100 text-slate-600" },
];
const STATUS_PILL = Object.fromEntries(STATUS_ROWS.map((s) => [s.key, s.pill])) as Record<EmployeeStatus, string>;

const WEEKS = [
  { label: "Jun 1-7", from: new Date(2024, 5, 1).getTime(), to: new Date(2024, 5, 8).getTime() },
  { label: "Jun 8-14", from: new Date(2024, 5, 8).getTime(), to: new Date(2024, 5, 15).getTime() },
  { label: "Jun 15-21", from: new Date(2024, 5, 15).getTime(), to: new Date(2024, 5, 22).getTime() },
  { label: "Jun 22-30", from: new Date(2024, 5, 22).getTime(), to: new Date(2024, 6, 1).getTime() },
];
const MONTH_START = WEEKS[0].from;
const NEW_LAST_MONTH = 18;
const PLAN_OPTIONS = ["Leadership Development", "Data Literacy Path", "Compliance Essentials", "Sales Excellence Path", "Manager Readiness Path"];

/** employee role → sign-in role (managers learn too; HR admins manage the organization) */
const EMPLOYEE_LOGIN_ROLES: { role: LoginRole; label: string }[] = [{ role: "learner", label: "Employee" }, { role: "learner", label: "Manager" }, { role: "org_admin", label: "HR Admin" }];

type SortKey = "default" | "name" | "plans" | "activity";
type Quick = { kind: "month" } | { kind: "week"; index: number } | { kind: "onboarding"; value: OrgEmployee["onboarding"] } | null;

type Modal =
  | { kind: "profile"; id: string }
  | { kind: "add" }
  | { kind: "login"; id: string }
  | { kind: "assign"; ids?: string[] }
  | { kind: "announce" }
  | { kind: "invitations" }
  | { kind: "import"; rows: { name: string; email: string; department: string; role: string }[]; errors: string[] }
  | null;

/* ------------------------------------------------------------------ */
/* Screen                                                              */
/* ------------------------------------------------------------------ */

export function OrgEmployeesScreen() {
  const { user } = useSession();
  const [loginDone, setLoginDone] = useState<(LoginDone & { roleLabel: string }) | null>(null);
  const [newDept, setNewDept] = useState(EMPLOYEE_DEPARTMENTS[0]);
  const [profileLogin, setProfileLogin] = useState<{ email: string; role: string | null } | null>(null);
  const [employees, setEmployees, eStatus] = usePlatformCollection<OrgEmployee>("org.employees");
  const [invitations, setInvitations, iStatus] = usePlatformCollection<OrgInvitation>("org.invitations");
  const [, setActivity, aStatus] = usePlatformCollection<OrgActivity>("org.activity");
  const [, setAnnouncements, nStatus] = usePlatformCollection<OrgAnnouncement>("org.announcements");
  const dataStatus = combineStatus(eStatus, iStatus, aStatus, nStatus);

  const [search, setSearch] = useState("");
  const [dept, setDept] = useState(ALL_DEPTS);
  const [role, setRole] = useState(ALL_ROLES);
  const [status, setStatus] = useState(ALL_STATUSES);
  const [quick, setQuick] = useState<Quick>(null);
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({ key: "default", dir: "asc" });
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [toast, setToast] = useState<string | null>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const tableRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3400);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    setPage(1);
    setSelected(new Set());
  }, [search, dept, role, status, quick, perPage, sort]);

  // can the person in the open profile sign in? (re-checked after a password is set)
  const profileEmail = modal?.kind === "profile" ? employees.find((e) => e.id === modal.id)?.email ?? null : null;
  const [employeeProfileData, setEmployeeProfileData] = useState<UserProfile | null>(null);
  useEffect(() => {
    if (!profileEmail) {
      setEmployeeProfileData(null);
      return;
    }
    let live = true;
    fetch(`/api/account/profile?email=${encodeURIComponent(profileEmail)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (live) setEmployeeProfileData(data);
      })
      .catch(() => {});
    return () => { live = false; };
  }, [profileEmail]);

  useEffect(() => {
    if (!profileEmail) return;
    let live = true;
    void fetchLoginStatus([profileEmail]).then((m) => { if (live) setProfileLogin({ email: profileEmail, role: m[profileEmail] ?? null }); });
    return () => { live = false; };
  }, [profileEmail, loginDone]);

  useEffect(() => {
    if (!openMenu) return;
    const onDown = (e: MouseEvent) => {
      const el = (e.target as HTMLElement).closest("[data-menu]");
      if (!el || el.getAttribute("data-menu") !== openMenu) setOpenMenu(null);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [openMenu]);

  /* ---------------- filtering ---------------- */

  // department / role / search scope every widget; the status filter narrows the directory
  const scoped = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter(
      (e) =>
        (dept === ALL_DEPTS || e.department === dept) &&
        (role === ALL_ROLES || e.role === role) &&
        (!q || `${e.name} ${e.email} ${e.employeeId} ${e.department}`.toLowerCase().includes(q)),
    );
  }, [employees, dept, role, search]);

  const directory = useMemo(() => {
    let list = status === ALL_STATUSES ? scoped : scoped.filter((e) => e.status === status);
    if (quick?.kind === "month") list = list.filter((e) => e.joinedAt >= MONTH_START);
    if (quick?.kind === "week") list = list.filter((e) => e.joinedAt >= WEEKS[quick.index].from && e.joinedAt < WEEKS[quick.index].to);
    if (quick?.kind === "onboarding") list = list.filter((e) => e.joinedAt >= MONTH_START && e.onboarding === quick.value);
    if (sort.key === "default") return list;
    const dir = sort.dir === "asc" ? 1 : -1;
    return [...list].sort((a, b) =>
      sort.key === "name" ? a.name.localeCompare(b.name) * dir : sort.key === "plans" ? (a.learningPlans - b.learningPlans) * dir : (b.lastActiveAt - a.lastActiveAt) * dir,
    );
  }, [scoped, status, quick, sort]);

  const totalPages = Math.max(1, Math.ceil(directory.length / perPage));
  const safePage = Math.min(page, totalPages);
  const pageRows = directory.slice((safePage - 1) * perPage, safePage * perPage);

  const counts = useMemo(() => {
    const by = (s: EmployeeStatus) => scoped.filter((e) => e.status === s).length;
    return {
      total: scoped.length,
      active: by("Active"),
      invited: by("Invited"),
      inactive: by("Inactive"),
      deactivated: by("Deactivated"),
      onLeave: by("On Leave"),
      managers: scoped.filter((e) => e.role === "Manager").length,
    };
  }, [scoped]);

  const newThisMonth = useMemo(() => scoped.filter((e) => e.joinedAt >= MONTH_START), [scoped]);
  const weekly = WEEKS.map((w) => newThisMonth.filter((e) => e.joinedAt >= w.from && e.joinedAt < w.to).length);
  const onboarding = {
    completed: newThisMonth.filter((e) => e.onboarding === "Completed").length,
    inProgress: newThisMonth.filter((e) => e.onboarding === "In progress").length,
    notStarted: newThisMonth.filter((e) => e.onboarding === "Not started").length,
  };

  const recentInvites = useMemo(
    () => [...invitations].filter((i) => dept === ALL_DEPTS || i.department === dept).sort((a, b) => b.at - a.at),
    [invitations, dept],
  );
  const recentlyActive = useMemo(
    () => scoped.filter((e) => e.status === "Active").sort((a, b) => b.lastActiveAt - a.lastActiveAt).slice(0, 5),
    [scoped],
  );

  const hasFilters = search !== "" || dept !== ALL_DEPTS || role !== ALL_ROLES || status !== ALL_STATUSES || quick !== null;
  const orgName = user.tenant ?? "Acme Corp";

  /* ---------------- actions ---------------- */

  const notify = (t: string) => setToast(t);
  const scrollToTable = () => requestAnimationFrame(() => tableRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));

  function resetFilters() {
    setSearch("");
    setDept(ALL_DEPTS);
    setRole(ALL_ROLES);
    setStatus(ALL_STATUSES);
    setQuick(null);
  }

  function log(employee: string, department: string, activity: string, item: string) {
    setActivity((prev) => [{ id: uid("a"), employee, department, activity, item, time: "Just now", at: Date.now() }, ...prev]);
  }

  function patchEmployees(ids: string[], patch: (e: OrgEmployee) => OrgEmployee) {
    const set = new Set(ids);
    setEmployees((prev) => prev.map((e) => (set.has(e.id) ? patch(e) : e)));
  }

  function setStatusFor(ids: string[], next: EmployeeStatus) {
    const target = employees.filter((e) => ids.includes(e.id) && e.status !== next);
    if (!target.length) return notify(`Already ${next.toLowerCase()}.`);
    patchEmployees(target.map((e) => e.id), (e) => ({ ...e, status: next, lastActivity: next === "Active" ? "Account activated" : `Account ${next.toLowerCase()}` }));
    notify(target.length === 1 ? `${target[0].name} is now ${next.toLowerCase()}.` : `${target.length} employees set to ${next.toLowerCase()}.`);
    setSelected(new Set());
  }

  function addEmployee(v: { name: string; email: string; department: string; role: string }) {
    const max = employees.reduce((m, e) => Math.max(m, Number(e.employeeId.slice(4)) || 0), 1000);
    const emp: OrgEmployee = {
      id: uid("emp"),
      employeeId: `EMP-${max + 1}`,
      name: v.name.trim(),
      email: v.email.trim().toLowerCase(),
      department: v.department,
      role: v.role === "Manager" ? "Manager" : v.role === "HR Admin" ? "HR Admin" : "Employee",
      learningPlans: 0,
      status: "Invited",
      lastActiveAt: ORG_NOW,
      lastActivity: "Sign-in account created",
      joinedAt: ORG_NOW,
      onboarding: "Not started",
    };
    setEmployees((prev) => [emp, ...prev]);
    setInvitations((prev) => [{ id: uid("inv"), name: emp.name, email: emp.email, department: emp.department, kind: "Invitation sent", status: "Pending", at: ORG_NOW + 1 }, ...prev]);
    log(emp.name, emp.department, "Invited to the organization", "Onboarding");
    return emp;
  }

  // resending moves the invitation to "just now" (it stays pending until accepted)
  function resendInvitation(inv: OrgInvitation) {
    setInvitations((prev) => prev.map((i) => (i.id === inv.id ? { ...i, kind: "Invitation sent", at: ORG_NOW + 1 } : i)));
    notify(`Invitation resent to ${inv.email}.`);
  }

  function approveInvitation(inv: OrgInvitation) {
    setInvitations((prev) => prev.map((i) => (i.id === inv.id ? { ...i, status: "Approved", kind: "Account activated" } : i)));
    const emp = employees.find((e) => e.email === inv.email);
    if (emp) patchEmployees([emp.id], (e) => ({ ...e, status: "Active", lastActivity: "Account activated", lastActiveAt: ORG_NOW, onboarding: e.onboarding === "Not started" ? "In progress" : e.onboarding }));
    log(inv.name, inv.department, "Account activated", "Onboarding");
    notify(`${inv.name}'s account is now active.`);
  }

  function exportCsv(rows: OrgEmployee[], name: string) {
    if (!rows.length) return notify("Nothing to export.");
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = rows.map((e) => [e.employeeId, e.name, e.email, e.department, e.role, e.learningPlans, e.status, ago(e.lastActiveAt), new Date(e.joinedAt).toISOString().slice(0, 10)].map(esc).join(","));
    const csv = ["Employee ID,Name,Email,Department,Role,Learning Plans,Status,Last Activity,Joined", ...lines].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Exported ${fmt(rows.length)} employees.`);
  }

  function onImportFile(file: File | undefined) {
    if (!file) return;
    file.text().then((text) => {
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const header = lines[0]?.toLowerCase() ?? "";
      const body = header.includes("email") ? lines.slice(1) : lines;
      const rows: { name: string; email: string; department: string; role: string }[] = [];
      const errors: string[] = [];
      const known = new Set(employees.map((e) => e.email));
      body.forEach((line, i) => {
        const [name = "", email = "", department = "", r = ""] = line.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
        if (!name || !/^\S+@\S+\.\S+$/.test(email)) errors.push(`Row ${i + 1}: needs a name and a valid email`);
        else if (known.has(email.toLowerCase())) errors.push(`Row ${i + 1}: ${email} already exists`);
        else rows.push({ name, email, department: EMPLOYEE_DEPARTMENTS.includes(department) ? department : EMPLOYEE_DEPARTMENTS[0], role: /manager/i.test(r) ? "Manager" : "Employee" });
      });
      setModal({ kind: "import", rows, errors });
    });
  }

  if (dataStatus !== "ready") {
    return (
      <AppShell screenLabel="Screen 2" sidebarFooter={["People develop people. Together.", "Learn · Grow · Perform"]}>
        <PlatformDataState status={dataStatus} />
      </AppShell>
    );
  }

  const selectedIds = Array.from(selected);
  const profile = modal?.kind === "profile" ? employees.find((e) => e.id === modal.id) : undefined;

  return (
    <AppShell screenLabel="Screen 2" sidebarFooter={["People develop people. Together.", "Learn · Grow · Perform"]}>
      {/* HERO */}
      <OrgHero
        title={<>Welcome back, <SessionName /> <span aria-hidden>👋</span></>}
        description={<>Manage employee learning, compliance, and performance at {orgName} Learning Hub.</>}
        stats={[
          { icon: <Building2 className="h-4 w-4" />, label: orgName },
          { icon: <Users className="h-4 w-4" />, label: `${fmt(employees.length)} employees`, onClick: resetFilters },
          { icon: <BarChart3 className="h-4 w-4" />, label: `${EMPLOYEE_DEPARTMENTS.length} departments`, href: "/departments" },
          { icon: <Globe className="h-4 w-4" />, label: "Growing skills together" },
        ]}
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <Kpi onClick={() => { setStatus(ALL_STATUSES); scrollToTable(); }} icon={<Users className="h-5 w-5" />} tone="bg-[#e8f0ff] text-[#1a5cff]" label="Total Employees" value={fmt(counts.total)}
          sub={hasFilters ? <span className="text-slate-500">{pct(counts.total, employees.length)}% of organization</span> : <Trend>+5% from last month</Trend>} />
        <Kpi active={status === "Active"} onClick={() => { setStatus((s) => (s === "Active" ? ALL_STATUSES : "Active")); scrollToTable(); }} icon={<UserCheck className="h-5 w-5" />} tone="bg-[#dcfce7] text-[#16a34a]" label="Active Learners" value={fmt(counts.active)}
          sub={<span className="text-slate-500">{pct(counts.active, counts.total)}% of employees</span>} />
        <Kpi active={status === "Invited"} onClick={() => { setStatus((s) => (s === "Invited" ? ALL_STATUSES : "Invited")); scrollToTable(); }} icon={<Send className="h-5 w-5" />} tone="bg-[#fef3c7] text-[#d97706]" label="Pending Invitations" value={fmt(counts.invited)}
          sub={hasFilters ? <span className="text-slate-500">awaiting acceptance</span> : <span className="inline-flex items-center gap-1 font-medium text-amber-600"><ArrowDown className="h-3.5 w-3.5 stroke-[2.5]" />-12% from last month</span>} />
        <Kpi active={role === "Manager"} onClick={() => { setRole((r) => (r === "Manager" ? ALL_ROLES : "Manager")); scrollToTable(); }} icon={<UserCog className="h-5 w-5" />} tone="bg-[#e8f0ff] text-[#1a5cff]" label="Managers" value={fmt(counts.managers)}
          sub={<span className="text-slate-500">{pct(counts.managers, counts.total)}% of employees</span>} />
        <Kpi active={status === "Deactivated"} onClick={() => { setStatus((s) => (s === "Deactivated" ? ALL_STATUSES : "Deactivated")); scrollToTable(); }} icon={<UserX className="h-5 w-5" />} tone="bg-[#ffe4e6] text-[#e11d48]" label="Deactivated Users" value={fmt(counts.deactivated)}
          sub={<span className="text-slate-500">{pct(counts.deactivated, counts.total)}% of total accounts</span>} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_330px]">
        <div className="flex min-w-0 flex-col gap-4">
          {/* DIRECTORY */}
          <section ref={tableRef} className="scroll-mt-5 rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="flex flex-col gap-3 p-4 pb-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[17px] font-bold text-[#0f1b3d]">Employee Directory</h2>
                <div className="flex gap-2">
                  <button type="button" onClick={() => exportCsv(directory, "employees.csv")} className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3.5 text-[12.5px] font-semibold text-[#1a5cff] hover:bg-[#f5f8ff]"><Download className="h-4 w-4" />Export</button>
                  <button type="button" onClick={() => setModal({ kind: "add" })} className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#1a5cff] px-3.5 text-[12.5px] font-semibold text-white hover:bg-[#1450e6]"><Plus className="h-4 w-4" />Add Employee</button>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-[180px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, email, or employee ID..."
                    className="h-9 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-[12.5px] placeholder:text-slate-400 focus:border-[#1a5cff] focus:outline-none" />
                </div>
                <Select value={dept} onChange={setDept} options={[ALL_DEPTS, ...EMPLOYEE_DEPARTMENTS]} label="Department" className="w-[150px]" />
                <Select value={role} onChange={setRole} options={[ALL_ROLES, "Employee", "Manager", "HR Admin"]} label="Role" className="w-[120px]" />
                <Select value={status} onChange={setStatus} options={[ALL_STATUSES, ...STATUS_ROWS.map((s) => s.key)]} label="Status" className="w-[130px]" />
                {hasFilters && (
                  <button type="button" onClick={resetFilters} className="h-9 rounded-lg bg-[#eef4ff] px-3 text-[12.5px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Reset</button>
                )}
              </div>
              {quick && (
                <div className="flex items-center gap-2 text-xs">
                  <Filter className="h-3.5 w-3.5 text-slate-500" />
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef4ff] py-1 pl-2.5 pr-1.5 font-semibold text-[#1a5cff]">
                    {quick.kind === "month" ? "Joined this month" : quick.kind === "week" ? `Joined ${WEEKS[quick.index].label}` : `Onboarding: ${quick.value}`}
                    <button type="button" aria-label="Remove filter" onClick={() => setQuick(null)} className="rounded-full p-0.5 hover:bg-[#dbe7ff]"><X className="h-3 w-3" /></button>
                  </span>
                </div>
              )}
              {selected.size > 0 && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg bg-[#f5f8ff] px-3 py-2 text-[12px]">
                  <span className="font-semibold text-[#0f1b3d]">{selected.size} selected</span>
                  <Small onClick={() => setStatusFor(selectedIds, "Active")} icon={<UserCheck className="h-3.5 w-3.5" />}>Activate</Small>
                  <Small onClick={() => setStatusFor(selectedIds, "Deactivated")} icon={<UserX className="h-3.5 w-3.5" />}>Deactivate</Small>
                  <Small onClick={() => setModal({ kind: "assign", ids: selectedIds })} icon={<BookOpen className="h-3.5 w-3.5" />}>Assign plan</Small>
                  <Small onClick={() => exportCsv(employees.filter((e) => selected.has(e.id)), "employees_selected.csv")} icon={<Download className="h-3.5 w-3.5" />}>Export</Small>
                  <button type="button" onClick={() => setSelected(new Set())} className="ml-auto text-slate-500 hover:text-slate-700">Clear</button>
                </div>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-[11.5px]">
                <thead>
                  <tr className="whitespace-nowrap border-y border-slate-100 bg-[#f8fafc] text-left font-semibold text-[#334155]">
                    <th className="w-8 py-2.5 pl-3">
                      <input type="checkbox" aria-label="Select page" className="h-3.5 w-3.5 accent-[#1a5cff]" checked={pageRows.length > 0 && pageRows.every((e) => selected.has(e.id))}
                        onChange={() => { const all = pageRows.every((e) => selected.has(e.id)); setSelected((prev) => { const n = new Set(prev); pageRows.forEach((e) => (all ? n.delete(e.id) : n.add(e.id))); return n; }); }} />
                    </th>
                    <th className="px-1.5 py-2.5"><SortHead label="Employee" k="name" sort={sort} setSort={setSort} /></th>
                    <th className="px-1.5 py-2.5">Email</th>
                    <th className="px-1.5 py-2.5">Department</th>
                    <th className="px-1.5 py-2.5">Role</th>
                    <th className="px-1.5 py-2.5 text-center"><SortHead label="Learning Plans" k="plans" sort={sort} setSort={setSort} /></th>
                    <th className="px-1.5 py-2.5">Status</th>
                    <th className="px-1.5 py-2.5"><SortHead label="Last Activity" k="activity" sort={sort} setSort={setSort} /></th>
                    <th className="py-2.5 pl-1 pr-2 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[#334155]">
                  {pageRows.map((e) => (
                    <tr key={e.id} className={cn("whitespace-nowrap hover:bg-slate-50/70", selected.has(e.id) && "bg-[#f5f8ff]")}>
                      <td className="py-2 pl-3">
                        <input type="checkbox" aria-label={`Select ${e.name}`} className="h-3.5 w-3.5 accent-[#1a5cff]" checked={selected.has(e.id)}
                          onChange={() => setSelected((prev) => { const n = new Set(prev); if (n.has(e.id)) n.delete(e.id); else n.add(e.id); return n; })} />
                      </td>
                      <td className="px-1.5 py-2">
                        <button type="button" onClick={() => setModal({ kind: "profile", id: e.id })} className="flex items-center gap-2 font-semibold text-[#0f1b3d] hover:text-[#1a5cff]">
                          {e.avatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={e.avatarUrl} alt={e.name} className="h-6 w-6 rounded-full object-cover" />
                          ) : (
                            <Initials name={e.name} />
                          )}
                          {e.name}
                        </button>
                      </td>
                      <td className="max-w-[150px] truncate px-1.5 py-2 text-[#1a5cff]" title={e.email}>{e.email}</td>
                      <td className="px-1.5 py-2">{e.department}</td>
                      <td className="px-1.5 py-2">{e.role}</td>
                      <td className="px-1.5 py-2 text-center">{e.learningPlans}</td>
                      <td className="px-1.5 py-2"><span className={cn("inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-semibold", STATUS_PILL[e.status])}><span className="h-1.5 w-1.5 rounded-full bg-current" />{e.status}</span></td>
                      <td className="px-1.5 py-2 text-slate-500" title={e.lastActivity}>{ago(e.lastActiveAt)}</td>
                      <td className="py-2 pl-1 pr-2 text-center">
                        <div className="relative inline-block" data-menu={e.id}>
                          <button type="button" aria-label="Row actions" onClick={() => setOpenMenu((m) => (m === e.id ? null : e.id))} className="rounded-md p-1 text-slate-500 hover:bg-slate-100"><MoreHorizontal className="h-4 w-4" /></button>
                          {openMenu === e.id && (
                            <div className="absolute right-0 top-7 z-30 w-48 rounded-xl border border-slate-200 bg-white py-1.5 text-left shadow-xl">
                              {[
                                { icon: <Eye className="h-4 w-4" />, label: "View profile", run: () => setModal({ kind: "profile", id: e.id }) },
                                { icon: <BookOpen className="h-4 w-4" />, label: "Assign learning plan", run: () => setModal({ kind: "assign", ids: [e.id] }) },
                                { icon: <KeyRound className="h-4 w-4" />, label: "Set sign-in password", run: () => setModal({ kind: "login", id: e.id }) },
                                { icon: <UserCog className="h-4 w-4" />, label: e.role === "Manager" ? "Change role to Employee" : "Promote to Manager", run: () => { patchEmployees([e.id], (x) => ({ ...x, role: x.role === "Manager" ? "Employee" : "Manager" })); notify(`${e.name} is now ${e.role === "Manager" ? "an Employee" : "a Manager"}.`); } },
                                ...(e.status === "Invited" ? [{ icon: <Mail className="h-4 w-4" />, label: "Resend invitation", run: () => notify(`Invitation resent to ${e.email}.`) }] : []),
                                e.status === "Active"
                                  ? { icon: <UserX className="h-4 w-4" />, label: "Deactivate", run: () => setStatusFor([e.id], "Deactivated") }
                                  : { icon: <UserCheck className="h-4 w-4" />, label: "Activate", run: () => setStatusFor([e.id], "Active") },
                              ].map((it) => (
                                <button key={it.label} type="button" onClick={() => { it.run(); setOpenMenu(null); }} className="flex w-full items-center gap-2.5 px-3 py-2 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50 hover:text-[#1a5cff]">
                                  <span className="text-slate-400">{it.icon}</span>{it.label}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {directory.length === 0 && (
                <Empty>No employees match these filters. <button type="button" onClick={resetFilters} className="font-semibold text-[#1a5cff] hover:underline">Reset filters</button></Empty>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[12px] text-slate-500">
              <span>Showing {directory.length ? fmt((safePage - 1) * perPage + 1) : 0}–{fmt(Math.min(safePage * perPage, directory.length))} of {fmt(directory.length)} employees</span>
              <Pages page={safePage} total={totalPages} onChange={setPage} />
              <span className="flex items-center gap-2">Rows per page
                <Select value={String(perPage)} onChange={(v) => setPerPage(Number(v))} options={["10", "25", "50"]} label="Rows per page" className="w-[70px]" />
              </span>
            </div>
          </section>

          {/* BOTTOM ROW */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)_minmax(0,0.85fr)]">
            <Card title="New Employees This Month" onAction={() => { setQuick({ kind: "month" }); scrollToTable(); }}>
              <p className="flex items-baseline gap-3"><span className="text-[26px] font-extrabold text-[#0f1b3d]">{newThisMonth.length}</span>
                {!hasFilters && <Trend>{`+${pct(newThisMonth.length - NEW_LAST_MONTH, NEW_LAST_MONTH)}% from last month`}</Trend>}</p>
              <WeekBars values={weekly} labels={WEEKS.map((w) => w.label)} active={quick?.kind === "week" ? quick.index : null}
                onPick={(i) => { setQuick((q) => (q?.kind === "week" && q.index === i ? null : { kind: "week", index: i })); scrollToTable(); }} />
            </Card>

            <Card title="Onboarding Progress" onAction={() => { setQuick({ kind: "onboarding", value: "In progress" }); scrollToTable(); }}>
              <div className="flex items-center gap-3">
                <ul className="flex flex-1 flex-col gap-2.5 text-[12px]">
                  <OnbRow icon={<Users className="h-3.5 w-3.5" />} tone="bg-[#e8f0ff] text-[#1a5cff]" value={newThisMonth.length} label="New employees this month" onClick={() => { setQuick({ kind: "month" }); scrollToTable(); }} />
                  <OnbRow icon={<ShieldCheck className="h-3.5 w-3.5" />} tone="bg-[#dcfce7] text-[#16a34a]" value={onboarding.completed} label="Completed onboarding" onClick={() => { setQuick({ kind: "onboarding", value: "Completed" }); scrollToTable(); }} />
                  <OnbRow icon={<CheckCircle2 className="h-3.5 w-3.5" />} tone="bg-[#fef3c7] text-[#d97706]" value={onboarding.inProgress} label="In progress" onClick={() => { setQuick({ kind: "onboarding", value: "In progress" }); scrollToTable(); }} />
                  <OnbRow icon={<X className="h-3.5 w-3.5" />} tone="bg-[#ffe4e6] text-[#e11d48]" value={onboarding.notStarted} label="Not started" onClick={() => { setQuick({ kind: "onboarding", value: "Not started" }); scrollToTable(); }} />
                </ul>
                <Ring value={pct(onboarding.completed, newThisMonth.length)} />
              </div>
            </Card>

            <Card title="Quick Actions">
              <div className="grid grid-cols-2 gap-2.5">
                <QuickAction tone="bg-[#e8f0ff] text-[#1a5cff]" icon={<UserPlus className="h-5 w-5" />} title="Add Employee" sub="Create new user account" onClick={() => setModal({ kind: "add" })} />
                <QuickAction tone="bg-[#e6f7ee] text-[#16a34a]" icon={<Upload className="h-5 w-5" />} title="Bulk Import" sub="Import via CSV file" onClick={() => importRef.current?.click()} />
                <QuickAction tone="bg-[#e6f7ee] text-[#16a34a]" icon={<BookOpen className="h-5 w-5" />} title="Assign Learning Plan" sub="Assign to employees" onClick={() => setModal({ kind: "assign" })} />
                <QuickAction tone="bg-[#f1ebfe] text-[#7c3aed]" icon={<Megaphone className="h-5 w-5" />} title="Send Announcement" sub="Notify employees" onClick={() => setModal({ kind: "announce" })} />
              </div>
              <input ref={importRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => { onImportFile(e.target.files?.[0]); e.target.value = ""; }} />
            </Card>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="flex min-w-0 flex-col gap-4">
          <Card title="Employee Status Distribution" onAction={() => { setStatus(ALL_STATUSES); scrollToTable(); }}>
            <div className="flex items-center gap-4">
              <Donut centerLabel="Employees" total={counts.total}
                rows={STATUS_ROWS.map((s) => ({ key: s.key, label: s.label, color: s.color, value: scoped.filter((e) => e.status === s.key).length }))}
                active={status === ALL_STATUSES ? null : status}
                onSelect={(k) => { setStatus((cur) => (cur === k ? ALL_STATUSES : k)); scrollToTable(); }} />
              <ul className="flex min-w-0 flex-1 flex-col gap-1 text-[12px]">
                {STATUS_ROWS.map((s) => {
                  const n = scoped.filter((e) => e.status === s.key).length;
                  return (
                    <li key={s.key}>
                      <button type="button" onClick={() => setStatus((cur) => (cur === s.key ? ALL_STATUSES : s.key))}
                        className={cn("grid w-full grid-cols-[minmax(0,1fr)_34px_30px] items-center gap-1 rounded-md px-1 py-[3px] text-left hover:bg-slate-50", status === s.key && "bg-[#eef4ff]")}>
                        <span className="flex min-w-0 items-center gap-2 text-[#334155]"><span className="h-2.5 w-2.5 flex-none rounded-full" style={{ backgroundColor: s.color }} /><span className="truncate">{s.label}</span></span>
                        <span className="text-right font-semibold text-[#0f1b3d]">{n}</span>
                        <span className="text-right text-slate-500">{pct(n, counts.total)}%</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </Card>

          <Card title="Recent Invitations / Approvals" onAction={() => setModal({ kind: "invitations" })}>
            <ul className="flex flex-col">
              {recentInvites.slice(0, 5).map((inv) => (
                <li key={inv.id} className="grid grid-cols-[28px_minmax(0,1fr)_auto_70px] items-center gap-2.5 py-1.5">
                  <Initials name={inv.name} />
                  <span className="min-w-0">
                    <span className="block truncate text-[12.5px] font-semibold text-[#0f1b3d]">{inv.name}</span>
                    <span className="block truncate text-[11px] text-slate-500">{inv.kind}</span>
                  </span>
                  <span className="text-[11px] text-slate-500">{ago(inv.at)}</span>
                  {inv.status === "Pending" ? (
                    <button type="button" onClick={() => approveInvitation(inv)} title="Mark as accepted" className="rounded-md bg-[#fef3c7] py-1 text-center text-[11px] font-semibold text-[#b45309] hover:bg-[#fde68a]">Pending</button>
                  ) : (
                    <span className="rounded-md bg-[#dcfce7] py-1 text-center text-[11px] font-semibold text-[#15803d]">Approved</span>
                  )}
                </li>
              ))}
            </ul>
            {recentInvites.length === 0 && <Empty>No invitations for {dept}.</Empty>}
          </Card>

          <Card title="Recently Active Employees" onAction={() => { setStatus("Active"); setSort({ key: "activity", dir: "asc" }); scrollToTable(); }}>
            <ul className="flex flex-col">
              {recentlyActive.map((e) => (
                <li key={e.id}>
                  <button type="button" onClick={() => setModal({ kind: "profile", id: e.id })} className="grid w-full grid-cols-[24px_minmax(0,1fr)_minmax(0,1.1fr)_52px] items-center gap-2 rounded-lg px-1 py-1.5 text-left text-[12px] hover:bg-slate-50">
                    <Initials name={e.name} />
                    <span className="truncate font-semibold text-[#0f1b3d]">{e.name}</span>
                    <span className="truncate text-slate-500">{e.lastActivity}</span>
                    <span className="text-right text-[11px] text-slate-500">{ago(e.lastActiveAt)}</span>
                  </button>
                </li>
              ))}
            </ul>
            {recentlyActive.length === 0 && <Empty>No recent activity.</Empty>}
          </Card>
        </div>
      </div>

      {/* ---------------- MODALS ---------------- */}

      {profile && (
        <ModalShell title={employeeProfileData?.fullName || profile.name} subtitle={`${profile.employeeId} · ${profile.email}`} onClose={() => setModal(null)}>
          <div className="mb-4 flex items-center gap-3">
            {employeeProfileData?.avatarUrl || profile.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={employeeProfileData?.avatarUrl || profile.avatarUrl || ""}
                alt={profile.name}
                className="h-12 w-12 rounded-full object-cover border border-slate-200"
              />
            ) : (
              <Initials name={profile.name} />
            )}
            <div>
              <h4 className="font-semibold text-slate-900 text-sm">{employeeProfileData?.fullName || profile.name}</h4>
              <p className="text-xs text-slate-500">{employeeProfileData?.bio || `${employeeProfileData?.department || profile.department} · ${profile.role}`}</p>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-xs">
            <Detail label="Department" value={employeeProfileData?.department || profile.department} />
            <Detail label="Role" value={profile.role} />
            <Detail label="Status" value={profile.status} />
            <Detail label="Phone" value={employeeProfileData?.phone || "—"} />
            <Detail label="Location" value={employeeProfileData?.location || "—"} />
            <Detail label="Learning plans" value={String(profile.learningPlans)} />
            <Detail label="Last activity" value={`${profile.lastActivity} · ${ago(profile.lastActiveAt)}`} />
            <Detail label="Joined" value={new Date(profile.joinedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} />
            <Detail label="Onboarding" value={profile.onboarding} />
            <Detail label="Sign-in" value={profileLogin?.email !== profile.email ? "Checking…" : profileLogin.role ? "Can sign in with this email" : "No sign-in account yet"} />
          </dl>
          {employeeProfileData?.skills && employeeProfileData.skills.length > 0 && (
            <div className="mt-3">
              <p className="text-xs font-semibold text-slate-700 mb-1">Skills & Expertise</p>
              <div className="flex flex-wrap gap-1">
                {employeeProfileData.skills.map((s) => (
                  <span key={s.name} className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700">
                    {s.name}
                  </span>
                ))}
              </div>
            </div>
          )}
          <Footer>
            <button type="button" onClick={() => setModal({ kind: "login", id: profile.id })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><KeyRound className="h-3.5 w-3.5" />{profileLogin?.email === profile.email && profileLogin.role ? "Reset password" : "Create sign-in"}</button>
            <button type="button" onClick={() => setModal({ kind: "assign", ids: [profile.id] })} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Assign learning plan</button>
            {profile.status === "Active" ? (
              <button type="button" onClick={() => setStatusFor([profile.id], "Deactivated")} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50">Deactivate</button>
            ) : (
              <PrimaryButton onClick={() => setStatusFor([profile.id], "Active")}><UserCheck className="h-3.5 w-3.5" />Activate</PrimaryButton>
            )}
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "add" && (
        <CreateLoginModal
          title="Add Employee"
          subtitle="Creates their sign-in account — they log in with this email and password"
          roles={EMPLOYEE_LOGIN_ROLES}
          extra={
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-[#0f1b3d]">Department</span>
              <select value={newDept} onChange={(ev) => setNewDept(ev.target.value)} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none">{EMPLOYEE_DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}</select>
            </label>
          }
          submitLabel="Create employee account"
          onClose={() => setModal(null)}
          onDone={(d) => {
            const existing = employees.filter((e) => e.email === d.email);
            if (existing.length) patchEmployees(existing.map((e) => e.id), (e) => ({ ...e, lastActivity: "Sign-in password set" }));
            else addEmployee({ name: d.name, email: d.email, department: newDept, role: d.roleLabel });
            setModal(null);
            setLoginDone(d);
          }}
        />
      )}

      {modal?.kind === "login" && (() => {
        const target = employees.find((e) => e.id === modal.id);
        if (!target) return null;
        return (
          <CreateLoginModal
            title="Set sign-in password"
            subtitle={`${target.name} signs in with ${target.email}. The account is created if it doesn't exist yet.`}
            initialName={target.name}
            initialEmail={target.email}
            lockIdentity
            mode="set-password"
            roles={EMPLOYEE_LOGIN_ROLES.filter((r) => r.label === target.role)}
            onClose={() => setModal(null)}
            onDone={(d) => { patchEmployees([target.id], (e) => ({ ...e, lastActivity: d.created ? "Sign-in account created" : "Sign-in password reset" })); setModal(null); setLoginDone(d); }}
          />
        );
      })()}

      {loginDone && <LoginCreatedModal done={loginDone} onClose={() => setLoginDone(null)} />}

      {modal?.kind === "assign" && (
        <FormModal
          title="Assign Learning Plan"
          subtitle={modal.ids ? `${modal.ids.length} selected employee${modal.ids.length === 1 ? "" : "s"}` : "Assign to every active employee in a department"}
          fields={[
            { name: "plan", label: "Learning plan", options: PLAN_OPTIONS },
            ...(modal.ids ? [] : [{ name: "department", label: "Department", options: EMPLOYEE_DEPARTMENTS, initial: dept !== ALL_DEPTS ? dept : EMPLOYEE_DEPARTMENTS[0] }]),
          ]}
          submitLabel="Assign plan"
          onClose={() => setModal(null)}
          onSubmit={(v) => {
            const ids = modal.ids ?? employees.filter((e) => e.department === v.department && e.status === "Active").map((e) => e.id);
            if (!ids.length) return "No active employees to assign.";
            patchEmployees(ids, (e) => ({ ...e, learningPlans: e.learningPlans + 1, lastActivity: "Assigned a learning plan", lastActiveAt: ORG_NOW }));
            const first = employees.find((e) => e.id === ids[0]);
            log(ids.length === 1 && first ? first.name : "HR-L&D Team", first?.department ?? v.department, ids.length === 1 ? "Started a learning plan" : `Assigned to ${ids.length} learners`, v.plan);
            setSelected(new Set());
            setModal(null);
            notify(`"${v.plan}" assigned to ${ids.length} employee${ids.length === 1 ? "" : "s"}.`);
            return null;
          }}
        />
      )}

      {modal?.kind === "announce" && (
        <FormModal
          title="Send Announcement"
          subtitle="Shown on the dashboard and sent to employees"
          fields={[
            { name: "title", label: "Title", placeholder: "e.g. New mentoring program" },
            { name: "body", label: "Message", placeholder: "What should employees know?" },
            { name: "audience", label: "Audience", options: [ALL_DEPTS, ...EMPLOYEE_DEPARTMENTS], initial: dept },
          ]}
          submitLabel="Send"
          onClose={() => setModal(null)}
          onSubmit={(v) => {
            if (!v.title.trim() || !v.body.trim()) return "Title and message are required.";
            setAnnouncements((prev) => [{ id: uid("n"), title: v.title.trim(), body: v.body.trim(), time: "Just now", icon: "megaphone" }, ...prev]);
            const n = v.audience === ALL_DEPTS ? employees.length : employees.filter((e) => e.department === v.audience).length;
            setModal(null);
            notify(`Announcement sent to ${fmt(n)} employees.`);
            return null;
          }}
        />
      )}

      {modal?.kind === "invitations" && (
        <ModalShell title="Invitations & Approvals" subtitle={`${recentInvites.filter((i) => i.status === "Pending").length} pending`} onClose={() => setModal(null)}>
          <ul className="max-h-[55vh] divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
            {recentInvites.map((inv) => (
              <li key={inv.id} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
                <Initials name={inv.name} />
                <span className="min-w-[150px] flex-1"><span className="block text-[12.5px] font-semibold text-[#0f1b3d]">{inv.name}</span><span className="block text-[11px] text-slate-500">{inv.email} · {inv.department}</span></span>
                <span className="text-[11px] text-slate-500">{ago(inv.at)}</span>
                {inv.status === "Pending" ? (
                  <>
                    <Small onClick={() => resendInvitation(inv)} icon={<Mail className="h-3.5 w-3.5" />}>Resend</Small>
                    <Small onClick={() => approveInvitation(inv)} icon={<UserCheck className="h-3.5 w-3.5" />}>Mark accepted</Small>
                  </>
                ) : (
                  <span className="rounded-md bg-[#dcfce7] px-2 py-0.5 text-[11px] font-semibold text-[#15803d]">Approved</span>
                )}
              </li>
            ))}
          </ul>
        </ModalShell>
      )}

      {modal?.kind === "import" && (
        <ModalShell title="Bulk Import" subtitle={`${modal.rows.length} employees ready to import`} onClose={() => setModal(null)}>
          <p className="mb-2 text-[11.5px] text-slate-500">Expected columns: name, email, department, role.</p>
          <ul className="max-h-[40vh] divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 text-[12px]">
            {modal.rows.map((r) => <li key={r.email} className="flex justify-between gap-3 px-3 py-2"><span className="font-semibold text-[#0f1b3d]">{r.name}</span><span className="text-slate-500">{r.email} · {r.department} · {r.role}</span></li>)}
            {modal.rows.length === 0 && <li className="px-3 py-4 text-center text-slate-500">No valid rows found.</li>}
          </ul>
          {modal.errors.length > 0 && <ul className="mt-2 list-disc pl-5 text-[11.5px] text-rose-600">{modal.errors.slice(0, 5).map((e) => <li key={e}>{e}</li>)}</ul>}
          <Footer>
            <button type="button" onClick={() => setModal(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
            <PrimaryButton disabled={!modal.rows.length} onClick={() => { modal.rows.forEach((r) => addEmployee(r)); setModal(null); notify(`${modal.rows.length} employees imported and invited.`); }}>
              <Upload className="h-3.5 w-3.5" />Import {modal.rows.length}
            </PrimaryButton>
          </Footer>
        </ModalShell>
      )}

      {toast && (
        <div role="status" className="fixed bottom-5 right-5 z-[60] flex max-w-sm items-center gap-2.5 rounded-xl bg-[#0f1b3d] px-4 py-3 text-xs font-semibold text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 flex-none text-emerald-400" /><span>{toast}</span>
        </div>
      )}
    </AppShell>
  );
}

/* ------------------------------------------------------------------ */
/* Local pieces                                                        */
/* ------------------------------------------------------------------ */

function Select({ value, onChange, options, label, className }: { value: string; onChange: (v: string) => void; options: readonly string[]; label: string; className?: string }) {
  return (
    <div className={cn("relative", className)}>
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-2.5 pr-7 text-[12.5px] font-medium text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none">
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
    </div>
  );
}

function SortHead({ label, k, sort, setSort }: { label: string; k: SortKey; sort: { key: SortKey; dir: "asc" | "desc" }; setSort: (s: { key: SortKey; dir: "asc" | "desc" }) => void }) {
  const active = sort.key === k;
  return (
    <button type="button" onClick={() => setSort({ key: k, dir: active && sort.dir === "asc" ? "desc" : "asc" })} className={cn("inline-flex items-center gap-1 font-semibold", active ? "text-[#1a5cff]" : "hover:text-[#1a5cff]")}>
      {label}{active ? (sort.dir === "asc" ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />) : <ArrowUpDown className="h-3 w-3 text-slate-400" />}
    </button>
  );
}

function Pages({ page, total, onChange }: { page: number; total: number; onChange: (p: number) => void }) {
  const items: (number | "gap")[] = [];
  if (total <= 7) for (let i = 1; i <= total; i++) items.push(i);
  else {
    const start = page <= 4 ? 1 : Math.min(page - 2, total - 5);
    const end = Math.min(start + 4, total - 1);
    if (start > 1) items.push(1, "gap");
    for (let i = start; i <= end; i++) items.push(i);
    if (end < total - 1) items.push("gap");
    items.push(total);
  }
  const base = "flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-[12px] font-semibold";
  return (
    <div className="flex items-center gap-1">
      <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => onChange(page - 1)} className={cn(base, "border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40")}><ChevronLeft className="h-4 w-4" /></button>
      {items.map((it, i) => it === "gap" ? <span key={`g${i}`} className="px-1">…</span> : (
        <button key={it} type="button" onClick={() => onChange(it)} className={cn(base, it === page ? "bg-[#1a5cff] text-white" : "text-slate-700 hover:bg-slate-100")}>{it}</button>
      ))}
      <button type="button" aria-label="Next page" disabled={page >= total} onClick={() => onChange(page + 1)} className={cn(base, "border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40")}><ChevronRight className="h-4 w-4" /></button>
    </div>
  );
}

function Small({ children, onClick, icon }: { children: ReactNode; onClick: () => void; icon: ReactNode }) {
  return <button type="button" onClick={onClick} className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11.5px] font-semibold text-slate-700 hover:bg-slate-50">{icon}{children}</button>;
}

function WeekBars({ values, labels, active, onPick }: { values: number[]; labels: string[]; active: number | null; onPick: (i: number) => void }) {
  const max = Math.max(1, ...values);
  return (
    <div className="mt-3 grid grid-cols-4 items-end gap-3" style={{ height: 120 }}>
      {values.map((v, i) => (
        <button key={labels[i]} type="button" onClick={() => onPick(i)} title={`Show employees who joined ${labels[i]}`} className="flex h-full flex-col items-center justify-end gap-1">
          <span className="text-[12px] font-semibold text-[#0f1b3d]">{v}</span>
          <span className={cn("w-full rounded-t-md transition-colors", active === i ? "bg-[#1a5cff]" : active === null ? "bg-[#3b82f6] hover:bg-[#1a5cff]" : "bg-[#bfd6fd] hover:bg-[#3b82f6]")} style={{ height: `${Math.max(4, (v / max) * 80)}px` }} />
          <span className="whitespace-nowrap text-[10.5px] text-slate-500">{labels[i]}</span>
        </button>
      ))}
    </div>
  );
}

function OnbRow({ icon, tone, value, label, onClick }: { icon: ReactNode; tone: string; value: number; label: string; onClick: () => void }) {
  return (
    <li>
      <button type="button" onClick={onClick} className="flex w-full items-center gap-2.5 rounded-md text-left hover:bg-slate-50">
        <span className={cn("flex h-7 w-7 flex-none items-center justify-center rounded-full", tone)}>{icon}</span>
        <span className="text-[14px] font-bold text-[#0f1b3d]">{value}</span>
        <span className="text-[11.5px] leading-tight text-slate-500">{label}</span>
      </button>
    </li>
  );
}

function Ring({ value }: { value: number }) {
  const r = 46;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-[112px] w-[112px] flex-none">
      <svg viewBox="0 0 112 112" className="h-full w-full -rotate-90">
        <circle cx="56" cy="56" r={r} fill="none" stroke="#e2f5ea" strokeWidth="10" />
        <circle cx="56" cy="56" r={r} fill="none" stroke="#22c55e" strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(value / 100) * c} ${c}`} />
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[20px] font-extrabold leading-none text-[#0f1b3d]">{value}%</span>
        <span className="mt-1 text-[10px] leading-tight text-slate-500">Onboarding<br />Completed</span>
      </div>
    </div>
  );
}

