"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  BookOpen,
  Box,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronsUpDown,
  Clock,
  Copy,
  Crown,
  Download,
  Eye,
  FileText,
  Flag,
  GraduationCap,
  Layers,
  LayoutGrid,
  Minus,
  MoreHorizontal,
  Pencil,
  Plus,
  Power,
  Printer,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  User,
  UserPlus,
  Users,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import { Detail, Empty, Footer, MenuItem, ModalShell, Pages, PersonAvatar, PrimaryButton, QuoteHero, Select, Small } from "@/components/org-admin/ui";
import { useSession } from "@/components/providers/SessionProvider";
import { combineStatus, usePlatformCollection } from "@/lib/usePlatformCollection";
import {
  ACCESS_DEPARTMENTS,
  ACCESS_LAST_YEAR,
  ACCESS_NOW,
  ACCESS_PHOTOS,
  DAY_MS,
  HOUR_MS,
  KEY_PERMISSIONS,
  PERMISSION_CATEGORIES,
  PERMISSIONS,
  REVIEW_POLICY_DAYS,
  permissionId,
  type AccessRequest,
  type AccessRole,
  type AccessUser,
  type ChangeKind,
  type PermissionCategory,
  type PermissionGroup,
  type RoleAssignment,
  type RoleChange,
  type RoleIcon,
  type RoleScope,
} from "@/lib/data/orgRoles";
import { cn } from "@/lib/utils";

const FOOTER: [string, string] = ["People develop people. Together.", "Learn · Grow · Perform"];
const ALL_SCOPES = "All Scopes";
const ALL_STATUSES = "All Statuses";
const SCOPES: RoleScope[] = ["Organization", "Department"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const CAT_COLOR: Record<PermissionCategory, string> = { Admin: "#2563eb", Learning: "#16a34a", Reporting: "#fbbf24", Compliance: "#a855f7", Finance: "#f05a6a", Content: "#fb923c", Other: "#a3a9b5" };
const PREVIEW_ORDER = ["HR-L&D Manager", "Department Manager", "Trainer", "Reviewer", "Finance Approver"];
const MATRIX_LABEL: Record<string, string> = { "HR-L&D Manager": "HR-L&D Manager", "Department Manager": "Dept Manager", "Finance Approver": "Finance Approver" };
const REVIEW_MS = REVIEW_POLICY_DAYS * DAY_MS;
const KEY_IDS = KEY_PERMISSIONS.map((k) => permissionId(k));
const PERM_BY_ID = Object.fromEntries(PERMISSIONS.map((p) => [p.id, p]));

const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const fmtDate = (ms: number) => { const d = new Date(ms); return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`; };
const pct = (now: number, prev: number) => (prev ? Math.round(((now - prev) / prev) * 100) : 0);
function ago(ms: number) {
  const a = Math.max(0, ACCESS_NOW - ms);
  if (a < HOUR_MS) return "Just now";
  if (a < DAY_MS) return `${Math.floor(a / HOUR_MS)} hour${a >= 2 * HOUR_MS ? "s" : ""} ago`;
  const d = Math.floor(a / DAY_MS);
  return `${d} day${d > 1 ? "s" : ""} ago`;
}
const deptLabel = (d: string) => (d === "Content" ? "Content Team" : d === "IT" ? "IT Department" : `${d} Department`);
const compliantAt = (u: AccessUser, t: number) => u.accessReviews.some((r) => r <= t && t - r <= REVIEW_MS);

type Modal =
  | { kind: "role"; id: string }
  | { kind: "roleForm"; id?: string; copyFrom?: string }
  | { kind: "assign"; roleId?: string }
  | { kind: "queue" }
  | { kind: "request"; id: string }
  | { kind: "deny"; ids: string[] }
  | { kind: "requests" }
  | { kind: "changes" }
  | { kind: "category"; cat: PermissionCategory }
  | { kind: "distribution" }
  | { kind: "groups" }
  | { kind: "users" }
  | { kind: "sso" }
  | { kind: "compliance" }
  | { kind: "roles" }
  | { kind: "report" }
  | { kind: "deleteRole"; id: string }
  | null;

export function OrgRolesScreen() {
  const { user } = useSession();
  const actor = user.name || "HR-L&D Manager";
  const [roles, setRoles, s1, re1] = usePlatformCollection<AccessRole>("org.accessRoles");
  const [users, setUsers, s2, re2] = usePlatformCollection<AccessUser>("org.accessUsers");
  const [assignments, setAssignments, s3, re3] = usePlatformCollection<RoleAssignment>("org.roleAssignments");
  const [requests, setRequests, s4, re4] = usePlatformCollection<AccessRequest>("org.accessRequests");
  const [changes, setChanges, s5, re5] = usePlatformCollection<RoleChange>("org.roleChanges");
  const [groups, setGroups, s6, re6] = usePlatformCollection<PermissionGroup>("org.permissionGroups");
  const status = combineStatus(s1, s2, s3, s4, s5, s6);

  const [search, setSearch] = useState("");
  const [scope, setScope] = useState(ALL_SCOPES);
  const [stat, setStat] = useState(ALL_STATUSES);
  const [sort, setSort] = useState<{ key: "name" | "users" | "perms" | "updated" | null; dir: 1 | -1 }>({ key: null, dir: 1 });
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(8);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [menu, setMenu] = useState<string | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => setPage(1), [search, scope, stat, perPage, sort]);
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

  /* ---------------- derived ---------------- */

  const userById = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);
  const roleById = useMemo(() => new Map(roles.map((r) => [r.id, r])), [roles]);
  const activeAssign = useMemo(() => assignments.filter((a) => !a.removedAt), [assignments]);
  const userCount = useMemo(() => { const m = new Map<string, number>(); activeAssign.forEach((a) => m.set(a.roleId, (m.get(a.roleId) ?? 0) + 1)); return m; }, [activeAssign]);

  const hasFilters = !!search.trim() || scope !== ALL_SCOPES || stat !== ALL_STATUSES;
  const resetFilters = () => { setSearch(""); setScope(ALL_SCOPES); setStat(ALL_STATUSES); };
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = roles.filter((r) => (!q || `${r.name} ${r.description} ${r.scope}`.toLowerCase().includes(q)) && (scope === ALL_SCOPES || r.scope === scope) && (stat === ALL_STATUSES || r.status === stat));
    if (!sort.key) return list;
    const val = (r: AccessRole) => (sort.key === "name" ? r.name.toLowerCase() : sort.key === "users" ? userCount.get(r.id) ?? 0 : sort.key === "perms" ? r.permissionIds.length : r.updatedAt);
    return [...list].sort((a, b) => (val(a) < val(b) ? -sort.dir : val(a) > val(b) ? sort.dir : 0));
  }, [roles, search, scope, stat, sort, userCount]);
  const ids = useMemo(() => new Set(filtered.map((r) => r.id)), [filtered]);

  const kpi = useMemo(() => {
    const T = ACCESS_LAST_YEAR;
    const nowUsers = new Set(activeAssign.filter((a) => ids.has(a.roleId)).map((a) => a.userId));
    const thenUsers = new Set(assignments.filter((a) => ids.has(a.roleId) && a.assignedAt <= T && (a.removedAt ?? Infinity) > T).map((a) => a.userId));
    const nowList = [...nowUsers].map((id) => userById.get(id)).filter((u): u is AccessUser => !!u);
    const thenList = [...thenUsers].map((id) => userById.get(id)).filter((u): u is AccessUser => !!u);
    const sso = nowList.filter((u) => u.ssoEnabledAt !== null).length;
    const ssoThen = thenList.filter((u) => u.ssoEnabledAt !== null && u.ssoEnabledAt <= T).length;
    const compliant = nowList.filter((u) => compliantAt(u, Math.max(ACCESS_NOW, ...u.accessReviews))).length;
    const compliantThen = thenList.filter((u) => compliantAt(u, T)).length;
    const groupList = hasFilters ? groups.filter((g) => g.roleIds.some((r) => ids.has(r))) : groups;
    const reqs = requests.filter((q) => ids.has(q.roleId));
    const comp = nowList.length ? (compliant / nowList.length) * 100 : 0;
    const compThen = thenList.length ? (compliantThen / thenList.length) * 100 : 0;
    return {
      roles: filtered.length, rolesThen: filtered.filter((r) => r.createdAt <= T).length,
      users: nowList.length, usersThen: thenList.length, nowList,
      groups: groupList.length, groupsThen: groupList.filter((g) => g.createdAt <= T).length,
      pending: reqs.filter((q) => q.status === "Pending").length, pendingThen: reqs.filter((q) => q.requestedAt <= T && (q.decidedAt ?? Infinity) > T).length,
      sso, ssoThen, comp, compDelta: nowList.length && thenList.length ? Math.round(comp) - Math.round(compThen) : 0, overdue: nowList.length - compliant,
    };
  }, [activeAssign, assignments, ids, userById, groups, requests, filtered, hasFilters]);

  const distribution = useMemo(() => {
    const union = new Set(filtered.flatMap((r) => r.permissionIds));
    const rows = PERMISSION_CATEGORIES.map((c) => ({ key: c, value: PERMISSIONS.filter((p) => p.category === c && union.has(p.id)).length }));
    return { rows, total: union.size };
  }, [filtered]);
  const feedRequests = useMemo(() => requests.filter((q) => ids.has(q.roleId)).sort((a, b) => b.requestedAt - a.requestedAt), [requests, ids]);
  const feedChanges = useMemo(() => changes.filter((c) => ids.has(c.roleId)).sort((a, b) => b.at - a.at), [changes, ids]);
  const matrixRoles = useMemo(() => {
    const preferred = PREVIEW_ORDER.map((n) => filtered.find((r) => r.name === n)).filter((r): r is AccessRole => !!r);
    const rest = filtered.filter((r) => !preferred.includes(r));
    return [...preferred, ...rest].slice(0, 5);
  }, [filtered]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * perPage, safePage * perPage);

  /* ---------------- mutations ---------------- */

  const stamp = () => Math.max(ACCESS_NOW, ...changes.map((c) => c.at), ...requests.map((q) => q.decidedAt ?? q.requestedAt)) + 60_000;
  const log = (roleId: string, text: string, kind: ChangeKind, t: number, userId: string | null = null) => setChanges((l) => [{ id: uid("rc"), userId, roleId, text, kind, at: t }, ...l]);
  const roleName = (id: string) => roleById.get(id)?.name ?? "Role";

  const grant = (userId: string, roleId: string, t: number, via?: string) => {
    if (activeAssign.some((a) => a.userId === userId && a.roleId === roleId)) return false;
    setAssignments((l) => [...l, { id: uid("ra"), userId, roleId, assignedAt: t, removedAt: null }]);
    log(roleId, `Added to ${roleName(roleId)} role${via ? ` (${via})` : ""}`, "added", t, userId);
    return true;
  };
  const revoke = (a: RoleAssignment) => {
    const t = stamp();
    setAssignments((l) => l.map((x) => (x.id === a.id ? { ...x, removedAt: t } : x)));
    log(a.roleId, `Removed from ${roleName(a.roleId)}`, "removed", t, a.userId);
    setToast(`${userById.get(a.userId)?.name ?? "User"} removed from ${roleName(a.roleId)}.`);
  };
  const approve = (reqIds: string[]) => {
    const targets = requests.filter((q) => reqIds.includes(q.id) && q.status === "Pending");
    if (!targets.length) return setToast("Only pending requests can be approved.");
    const t = stamp();
    setRequests((l) => l.map((q) => (targets.some((x) => x.id === q.id) ? { ...q, status: "Approved", decidedAt: t, decidedBy: actor } : q)));
    targets.forEach((q, i) => grant(q.userId, q.roleId, t + i, "request approved"));
    setToast(`${targets.length} request${targets.length > 1 ? "s" : ""} approved — access granted.`);
  };
  const deny = (reqIds: string[], note: string) => {
    const targets = requests.filter((q) => reqIds.includes(q.id) && q.status === "Pending");
    if (!targets.length) return setToast("Only pending requests can be denied.");
    const t = stamp();
    setRequests((l) => l.map((q) => (targets.some((x) => x.id === q.id) ? { ...q, status: "Denied", decidedAt: t, decidedBy: actor, note } : q)));
    setToast(`${targets.length} request${targets.length > 1 ? "s" : ""} denied.`);
  };
  const togglePermission = (role: AccessRole, pid: string) => {
    const t = stamp();
    const has = role.permissionIds.includes(pid);
    const next = has ? role.permissionIds.filter((x) => x !== pid) : [...role.permissionIds, pid];
    setRoles((l) => l.map((r) => (r.id === role.id ? { ...r, permissionIds: PERMISSIONS.filter((p) => next.includes(p.id)).map((p) => p.id), updatedAt: t } : r)));
    log(role.id, `${PERM_BY_ID[pid]?.name ?? "Permission"} ${has ? "revoked from" : "granted to"} ${role.name}`, "permission", t);
    setToast(`${PERM_BY_ID[pid]?.name} ${has ? "revoked from" : "granted to"} ${role.name}.`);
  };
  const savePermissions = (role: AccessRole, next: string[]) => {
    const t = stamp();
    const added = next.filter((x) => !role.permissionIds.includes(x)).length;
    const removed = role.permissionIds.filter((x) => !next.includes(x)).length;
    if (!added && !removed) return;
    setRoles((l) => l.map((r) => (r.id === role.id ? { ...r, permissionIds: PERMISSIONS.filter((p) => next.includes(p.id)).map((p) => p.id), updatedAt: t } : r)));
    log(role.id, `${role.name} permissions updated (+${added} / −${removed})`, "permission", t);
    setToast(`${role.name}: ${added} granted, ${removed} revoked.`);
  };
  const saveRole = (d: Pick<AccessRole, "name" | "scope" | "description" | "icon">, id?: string, copyFrom?: string) => {
    const t = stamp();
    if (id) {
      setRoles((l) => l.map((r) => (r.id === id ? { ...r, ...d, updatedAt: t } : r)));
      log(id, `${d.name} details updated`, "role", t);
      setToast(`${d.name} updated.`);
      return id;
    }
    const nid = uid("role");
    const perms = copyFrom ? roleById.get(copyFrom)?.permissionIds ?? [] : [];
    setRoles((l) => [...l, { id: nid, ...d, status: "Active", permissionIds: perms, createdAt: t, updatedAt: t }]);
    log(nid, `${d.name} role created${copyFrom ? ` from ${roleName(copyFrom)}` : ""}`, "role", t);
    setToast(`${d.name} created${perms.length ? ` with ${perms.length} permissions` : " — add permissions next"}.`);
    return nid;
  };
  const setRoleStatus = (roleIds: string[], next: "Active" | "Inactive") => {
    const targets = roles.filter((r) => roleIds.includes(r.id) && r.status !== next);
    if (!targets.length) return setToast(`Already ${next.toLowerCase()}.`);
    const t = stamp();
    setRoles((l) => l.map((r) => (targets.some((x) => x.id === r.id) ? { ...r, status: next, updatedAt: t } : r)));
    targets.forEach((r) => log(r.id, `${r.name} ${next === "Active" ? "activated" : "deactivated"}`, "role", t));
    setSelected(new Set());
    setToast(`${targets.length} role${targets.length > 1 ? "s" : ""} ${next === "Active" ? "activated" : "deactivated"}.`);
  };
  const deleteRole = (role: AccessRole) => {
    setRoles((l) => l.filter((r) => r.id !== role.id));
    setGroups((l) => l.map((g) => ({ ...g, roleIds: g.roleIds.filter((x) => x !== role.id) })));
    setSelected((s) => { const n = new Set(s); n.delete(role.id); return n; });
    setModal(null);
    setToast(`${role.name} deleted.`);
  };
  const exportCsv = (data: string[][], name: string) => {
    if (data.length < 2) return setToast("Nothing to export.");
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const url = URL.createObjectURL(new Blob([data.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setToast(`Exported ${data.length - 1} row${data.length > 2 ? "s" : ""}.`);
  };
  const roleCsv = (l: AccessRole[]) => [["Role", "Scope", "Status", "Assigned users", "Permissions", "Last updated", "Description"], ...l.map((r) => [r.name, r.scope, r.status, String(userCount.get(r.id) ?? 0), String(r.permissionIds.length), fmtDate(r.updatedAt), r.description])];

  const shell = (children: ReactNode) => (
    <AppShell screenLabel="Screen 23" sidebarFooter={FOOTER} showHeaderTitle={false} searchPlaceholder="Search for employees, courses, trainers, or anything...">
      {children}
    </AppShell>
  );
  if (status !== "ready") return shell(<PlatformDataState status={status} onRetry={() => { void re1(); void re2(); void re3(); void re4(); void re5(); void re6(); }} />);

  const selectedIds = [...selected].filter((id) => roleById.has(id));
  const sortHead = (label: string, key: NonNullable<typeof sort.key>, cls = "") => (
    <th className={cn("px-2 py-2.5", cls)}>
      <button type="button" onClick={() => setSort((s) => (s.key === key ? (s.dir === 1 ? { key, dir: -1 } : { key: null, dir: 1 }) : { key, dir: 1 }))} className="inline-flex items-center gap-0.5 hover:text-[#1a5cff]">
        {label}{sort.key === key ? (sort.dir === 1 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />) : <ChevronsUpDown className="h-3 w-3 opacity-30" />}
      </button>
    </th>
  );

  return shell(
    <>
      <QuoteHero
        breadcrumb="Organization Admin / HR-L&D — Screen 23"
        title="Roles & Access Control"
        description="Manage organization-wide user roles, department admins, access groups, permission rules, and approval workflows."
        stats={[
          { icon: <Building2 className="h-4 w-4" />, label: "Acme Corp" },
          { icon: <Users className="h-4 w-4" />, label: "860 employees", href: "/employees" },
          { icon: <LayoutGrid className="h-4 w-4" />, label: "12 departments", href: "/departments" },
          { icon: <CalendarDays className="h-4 w-4" />, label: "A more skilled tomorrow, together." },
        ]}
        tagline={"Invest in\nPeople Today\nBuild a Stronger\nTomorrow"}
        backdrop="alpine"
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi icon={<Users className="h-8 w-8 fill-[#16a34a] text-[#16a34a]" />} label="Total Roles" value={String(kpi.roles)} trend={pct(kpi.roles, kpi.rolesThen)} onClick={() => setModal({ kind: "roles" })} />
        <Kpi icon={<Users className="h-8 w-8 fill-[#3b82f6] text-[#3b82f6]" />} label="Active Users with Access" value={kpi.users.toLocaleString("en-US")} trend={pct(kpi.users, kpi.usersThen)} onClick={() => setModal({ kind: "users" })} />
        <Kpi icon={<Layers className="h-8 w-8 fill-[#93c5fd] text-[#1d4ed8]" />} label="Custom Permission Groups" value={String(kpi.groups)} trend={pct(kpi.groups, kpi.groupsThen)} onClick={() => setModal({ kind: "groups" })} />
        <Kpi icon={<Clock className="h-8 w-8 text-[#ef4444]" strokeWidth={2.4} />} label="Pending Access Requests" value={String(kpi.pending)} trend={pct(kpi.pending, kpi.pendingThen)} badUp onClick={() => setModal({ kind: "queue" })} />
        <Kpi icon={<ShieldCheck className="h-8 w-8 fill-[#2563eb] text-white" />} label="SSO-Enabled Users" value={kpi.sso.toLocaleString("en-US")} trend={pct(kpi.sso, kpi.ssoThen)} onClick={() => setModal({ kind: "sso" })} />
        <Kpi icon={<CheckCircle2 className="h-8 w-8 fill-[#16a34a] text-white" />} label="Access Policy Compliance" value={`${Math.round(kpi.comp)}%`} trend={kpi.compDelta} onClick={() => setModal({ kind: "compliance" })} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        {/* DIRECTORY */}
        <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <div className="flex flex-col gap-3 p-4 pb-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-[17px] font-bold text-[#0f2a6b]">Role Directory</h2>
                <p className="text-[12px] text-[#3b5998]">View and manage organization roles, permissions, and access scope.</p>
              </div>
              <button type="button" onClick={() => setModal({ kind: "roleForm" })} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1a5cff] px-4 text-[12.5px] font-semibold text-white hover:bg-[#1450e6]"><Plus className="h-4 w-4" />Create Role</button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-[200px]">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a5cff]" strokeWidth={2.4} />
                <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search roles..." className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-2 text-[12px] placeholder:text-slate-500 focus:border-[#1a5cff] focus:outline-none" />
              </div>
              <Select value={scope} onChange={setScope} options={[ALL_SCOPES, ...SCOPES]} label="Scope" className="w-[160px] [&_select]:text-[11.5px]" />
              <Select value={stat} onChange={setStat} options={[ALL_STATUSES, "Active", "Inactive"]} label="Status" className="w-[150px] [&_select]:text-[11.5px]" />
              {hasFilters && <button type="button" onClick={resetFilters} className="h-9 rounded-lg bg-[#eef4ff] px-3 text-[12px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Reset</button>}
            </div>
            {selectedIds.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 rounded-lg bg-[#f5f8ff] px-3 py-2 text-[12px]">
                <span className="font-semibold text-[#0f1b3d]">{selectedIds.length} selected</span>
                <Small onClick={() => setRoleStatus(selectedIds, "Active")} icon={<Power className="h-3.5 w-3.5" />}>Activate</Small>
                <Small onClick={() => setRoleStatus(selectedIds, "Inactive")} icon={<Power className="h-3.5 w-3.5" />}>Deactivate</Small>
                <Small onClick={() => exportCsv(roleCsv(roles.filter((r) => selected.has(r.id))), "selected-roles")} icon={<Download className="h-3.5 w-3.5" />}>Export</Small>
                <button type="button" onClick={() => setSelected(new Set())} className="ml-auto text-slate-500 hover:text-slate-700">Clear</button>
              </div>
            )}
          </div>
          <div className="mx-4 overflow-x-auto rounded-lg border border-[#e3eaf5]">
            <table className="w-full min-w-[680px] text-[11.5px]">
              <thead>
                <tr className="whitespace-nowrap bg-[#eef4ff] text-left text-[11.5px] font-semibold text-[#0f2a6b]">
                  <th className="w-8 py-2.5 pl-3"><input type="checkbox" aria-label="Select page" className="h-3.5 w-3.5 accent-[#1a5cff]" checked={pageRows.length > 0 && pageRows.every((r) => selected.has(r.id))} onChange={() => { const all = pageRows.every((r) => selected.has(r.id)); setSelected((prev) => { const n = new Set(prev); pageRows.forEach((r) => (all ? n.delete(r.id) : n.add(r.id))); return n; }); }} /></th>
                  {sortHead("Role Name", "name")}
                  <th className="px-2 py-2.5">Scope</th>
                  {sortHead("Assigned Users", "users", "text-center")}
                  {sortHead("Permission Count", "perms", "text-center")}
                  <th className="px-2 py-2.5 text-center">Status</th>
                  {sortHead("Last Updated", "updated")}
                  <th className="px-2 py-2.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8eef7] text-[#1e3a6e]">
                {pageRows.map((r) => {
                  const n = userCount.get(r.id) ?? 0;
                  return (
                    <tr key={r.id} className={cn("hover:bg-[#f8fbff]", selected.has(r.id) && "bg-[#f5f8ff]")}>
                      <td className="py-2 pl-3"><input type="checkbox" aria-label={`Select ${r.name}`} className="h-3.5 w-3.5 accent-[#1a5cff]" checked={selected.has(r.id)} onChange={() => setSelected((prev) => { const s = new Set(prev); if (s.has(r.id)) s.delete(r.id); else s.add(r.id); return s; })} /></td>
                      <td className="px-2 py-2"><button type="button" onClick={() => setModal({ kind: "role", id: r.id })} className="flex items-center gap-2.5 text-left text-[#1d4ed8] hover:underline"><RoleGlyph icon={r.icon} />{r.name}</button></td>
                      <td className="px-2 py-2"><button type="button" onClick={() => setScope((s) => (s === r.scope ? ALL_SCOPES : r.scope))} className="hover:text-[#1a5cff]">{r.scope}</button></td>
                      <td className="px-2 py-2 text-center"><button type="button" onClick={() => setModal({ kind: "role", id: r.id })} className="hover:text-[#1a5cff]">{n}</button></td>
                      <td className="px-2 py-2 text-center">{r.permissionIds.length}</td>
                      <td className="px-2 py-2 text-center"><button type="button" onClick={() => setStat((s) => (s === r.status ? ALL_STATUSES : r.status))} className={cn("rounded px-2.5 py-0.5 text-[11px] font-medium", r.status === "Active" ? "bg-[#e8f8ee] text-[#16a34a]" : "bg-[#fff3d6] text-[#c2410c]")}>{r.status}</button></td>
                      <td className="whitespace-nowrap px-2 py-2">{fmtDate(r.updatedAt)}</td>
                      <td className="px-2 py-2 text-center">
                        <div className="relative inline-block" data-menu={r.id}>
                          <button type="button" aria-label={`Actions for ${r.name}`} onClick={() => setMenu((x) => (x === r.id ? null : r.id))} className="rounded-md p-1 text-[#1a5cff] hover:bg-[#eef4ff]"><MoreHorizontal className="h-5 w-5" strokeWidth={2.6} /></button>
                          {menu === r.id && (
                            <div role="menu" className="absolute right-0 top-7 z-30 w-48 overflow-hidden rounded-xl border border-slate-100 bg-white py-1 text-left shadow-lg">
                              <MenuItem icon={<Eye className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "role", id: r.id }); }}>View & edit permissions</MenuItem>
                              <MenuItem icon={<Pencil className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "roleForm", id: r.id }); }}>Edit details</MenuItem>
                              <MenuItem icon={<UserPlus className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "assign", roleId: r.id }); }}>Assign users</MenuItem>
                              <MenuItem icon={<Copy className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "roleForm", copyFrom: r.id }); }}>Duplicate role</MenuItem>
                              <MenuItem icon={<Power className="h-4 w-4" />} onClick={() => { setMenu(null); setRoleStatus([r.id], r.status === "Active" ? "Inactive" : "Active"); }}>{r.status === "Active" ? "Deactivate" : "Activate"}</MenuItem>
                              <div className="my-1 border-t border-slate-100" />
                              <MenuItem danger icon={<Trash2 className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "deleteRole", id: r.id }); }}>Delete role</MenuItem>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {!pageRows.length && <tr><td colSpan={8} className="px-4 py-10 text-center text-[12.5px] text-slate-500">No roles match these filters. <button type="button" onClick={resetFilters} className="font-semibold text-[#1a5cff] hover:underline">Reset filters</button></td></tr>}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[12px] text-[#3b5998]">
            <span>Showing {filtered.length ? (safePage - 1) * perPage + 1 : 0} - {Math.min(safePage * perPage, filtered.length)} of {filtered.length} role{filtered.length === 1 ? "" : "s"}</span>
            <Pages page={safePage} total={totalPages} onChange={setPage} edges />
            <Select value={`${perPage} per page`} onChange={(v) => setPerPage(Number(v.split(" ")[0]))} options={["8 per page", "10 per page", "25 per page"]} label="Rows per page" className="w-[110px] [&_select]:text-[11.5px]" />
          </div>
        </section>

        {/* RIGHT COLUMN */}
        <div className="flex min-w-0 flex-col gap-4">
          <Card title="Permission Distribution" action="View Details" onAction={() => setModal({ kind: "distribution" })}>
            <div className="flex items-center gap-3">
              <Donut rows={distribution.rows} total={distribution.total} onSelect={(c) => setModal({ kind: "category", cat: c })} />
              <ul className="min-w-0 flex-1 space-y-1">
                {distribution.rows.map((c) => (
                  <li key={c.key}>
                    <button type="button" onClick={() => setModal({ kind: "category", cat: c.key })} className="flex w-full items-center justify-between gap-1 rounded px-1 py-[3px] text-[11.5px] hover:bg-slate-50">
                      <span className="flex min-w-0 items-center gap-2 truncate text-[#1e3a6e]"><span className="h-3 w-3 flex-none rounded-full" style={{ background: CAT_COLOR[c.key] }} />{c.key}</span>
                      <span className="whitespace-nowrap font-bold text-[#1d40d8]">{distribution.total ? Math.round((c.value / distribution.total) * 100) : 0}% ({c.value})</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </Card>

          <Card title="Recent Access Requests" action="View All" onAction={() => setModal({ kind: "requests" })}>
            {feedRequests.length ? <ul className="divide-y divide-slate-100">{feedRequests.slice(0, 5).map((q) => <RequestRow key={q.id} q={q} u={userById.get(q.userId)} onClick={() => setModal({ kind: "request", id: q.id })} />)}</ul> : <Empty>No access requests for these roles.</Empty>}
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)_380px]">
        <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <h2 className="text-[15px] font-bold text-[#0f2a6b]">Permission Matrix Preview</h2>
          <p className="mb-3 text-[11.5px] text-[#3b5998]">Compare key permissions across roles. Click a cell to grant or revoke.</p>
          {matrixRoles.length ? (
            <div className="overflow-x-auto rounded-lg border border-[#e3eaf5]">
              <table className="w-full min-w-[380px] text-[11px]">
                <thead>
                  <tr className="bg-[#eef4ff] text-[11px] font-semibold text-[#0f2a6b]">
                    <th className="px-2 py-2 text-left">Module / Permission</th>
                    {matrixRoles.map((r) => <th key={r.id} className="px-1 py-2 text-center leading-tight"><button type="button" onClick={() => setModal({ kind: "role", id: r.id })} className="hover:text-[#1a5cff]">{MATRIX_LABEL[r.name] ?? r.name}</button></th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8eef7] text-[#1e3a6e]">
                  {KEY_PERMISSIONS.map((k, i) => (
                    <tr key={k}>
                      <td className="px-2 py-1.5">{k}</td>
                      {matrixRoles.map((r) => {
                        const on = r.permissionIds.includes(KEY_IDS[i]);
                        return <td key={r.id} className="px-1 py-1 text-center"><button type="button" aria-label={`${on ? "Revoke" : "Grant"} ${k} for ${r.name}`} onClick={() => togglePermission(r, KEY_IDS[i])} className="rounded p-0.5 hover:bg-slate-100">{on ? <Check className="h-4 w-4 text-[#16a34a]" strokeWidth={3} /> : <Minus className="h-4 w-4 text-slate-400" strokeWidth={2.4} />}</button></td>;
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <Empty>No roles match these filters.</Empty>}
          <div className="mt-3 flex items-center gap-5 text-[11px] text-[#3b5998]">
            <span className="flex items-center gap-1.5"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#16a34a]"><Check className="h-3 w-3 text-white" strokeWidth={3.4} /></span>Allowed</span>
            <span className="flex items-center gap-1.5"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100"><Minus className="h-3 w-3 text-slate-500" strokeWidth={3} /></span>Not Allowed</span>
          </div>
        </section>

        <Card title="Recent Role Changes" action="View All" onAction={() => setModal({ kind: "changes" })}>
          {feedChanges.length ? <ul className="divide-y divide-slate-100">{feedChanges.slice(0, 5).map((c) => <ChangeRow key={c.id} c={c} u={c.userId ? userById.get(c.userId) : undefined} onClick={() => setModal({ kind: "role", id: c.roleId })} />)}</ul> : <Empty>No changes for these roles.</Empty>}
        </Card>

        <Card title="Quick Actions">
          <div className="grid grid-cols-2 gap-2.5">
            <QuickTile icon={<Plus className="h-7 w-7 rounded-full bg-[#16a34a] p-1 text-white" strokeWidth={3} />} title="Create Role" sub="Define a new role with permissions" onClick={() => setModal({ kind: "roleForm" })} />
            <QuickTile icon={<Users className="h-7 w-7 rounded-full bg-[#2563eb] p-1.5 text-white" />} title="Assign Access" sub="Add users to roles or groups" onClick={() => setModal({ kind: "assign" })} />
            <QuickTile icon={<CheckCircle2 className="h-7 w-7 fill-[#a855f7] text-white" />} title="Review Requests" sub="Approve or deny access requests" onClick={() => setModal({ kind: "queue" })} badge={requests.filter((q) => q.status === "Pending").length} />
            <QuickTile icon={<Download className="h-7 w-7 rounded-full bg-[#2563eb] p-1.5 text-white" strokeWidth={2.6} />} title="Export Access Report" sub="Download role and permission data" onClick={() => setModal({ kind: "report" })} />
          </div>
        </Card>
      </div>

      {/* ---------------- modals ---------------- */}

      {modal?.kind === "role" && roleById.get(modal.id) && (
        <RoleModal
          role={roleById.get(modal.id)!} users={users} assignments={activeAssign.filter((a) => a.roleId === modal.id)} groups={groups.filter((g) => g.roleIds.includes(modal.id))} userById={userById}
          onClose={() => setModal(null)} onSavePerms={(next) => savePermissions(roleById.get(modal.id)!, next)} onRemove={revoke}
          onEdit={() => setModal({ kind: "roleForm", id: modal.id })} onAssign={() => setModal({ kind: "assign", roleId: modal.id })}
          onToggleStatus={() => setRoleStatus([modal.id], roleById.get(modal.id)!.status === "Active" ? "Inactive" : "Active")}
        />
      )}

      {modal?.kind === "roleForm" && (
        <RoleForm role={modal.id ? roleById.get(modal.id) : undefined} copyFrom={modal.copyFrom} roles={roles} names={roles.filter((r) => r.id !== modal.id).map((r) => r.name.toLowerCase())} onClose={() => setModal(null)}
          onSave={(d, copy) => { const id = saveRole(d, modal.id, copy); setModal({ kind: "role", id }); }} />
      )}

      {modal?.kind === "assign" && (
        <AssignForm users={users} roles={roles.filter((r) => r.status === "Active")} roleId={modal.roleId} activeAssign={activeAssign} onClose={() => setModal(null)}
          onSave={(userIds, roleId) => { const t = stamp(); let n = 0; userIds.forEach((u, i) => { if (grant(u, roleId, t + i)) n++; }); setToast(n ? `${n} user${n > 1 ? "s" : ""} added to ${roleName(roleId)}.` : "Those users already have this role."); setModal(null); }} />
      )}

      {modal?.kind === "queue" && (() => {
        const list = requests.filter((q) => q.status === "Pending" && (!hasFilters || ids.has(q.roleId))).sort((a, b) => a.requestedAt - b.requestedAt);
        return (
          <ModalShell title="Review access requests" subtitle={`${list.length} pending${hasFilters ? " for the filtered roles" : ""}`} onClose={() => setModal(null)}>
            <ul className="max-h-[58vh] divide-y divide-slate-100 overflow-y-auto">
              {list.map((q) => { const u = userById.get(q.userId); return (
                <li key={q.id} className="flex items-center gap-2.5 py-2">
                  <PersonAvatar name={u?.name ?? "?"} url={u ? ACCESS_PHOTOS[u.name] : undefined} size={30} />
                  <button type="button" onClick={() => setModal({ kind: "request", id: q.id })} className="min-w-0 flex-1 text-left leading-snug"><span className="block truncate text-[12.5px] font-semibold text-[#0f2a6b]">{u?.name} → {roleName(q.roleId)}</span><span className="block truncate text-[11px] text-slate-500">{u?.department} · {ago(q.requestedAt)} · {q.reason}</span></button>
                  <button type="button" onClick={() => setModal({ kind: "deny", ids: [q.id] })} aria-label={`Deny ${u?.name}`} className="rounded-md p-1 text-rose-500 hover:bg-rose-50"><XCircle className="h-4 w-4" /></button>
                  <button type="button" onClick={() => approve([q.id])} className="rounded-md bg-[#22b573] px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#1a9d62]">Approve</button>
                </li>
              ); })}
              {!list.length && <Empty>No pending requests.</Empty>}
            </ul>
            {list.length > 1 && <Footer><Small onClick={() => setModal({ kind: "deny", ids: list.map((q) => q.id) })} icon={<XCircle className="h-3.5 w-3.5" />}>Deny all</Small><PrimaryButton onClick={() => { approve(list.map((q) => q.id)); setModal(null); }}>Approve all ({list.length})</PrimaryButton></Footer>}
          </ModalShell>
        );
      })()}

      {modal?.kind === "request" && (() => {
        const q = requests.find((x) => x.id === modal.id);
        if (!q) return null;
        const u = userById.get(q.userId);
        const current = activeAssign.filter((a) => a.userId === q.userId).map((a) => roleName(a.roleId));
        return (
          <ModalShell title={`${u?.name ?? "User"} → ${roleName(q.roleId)}`} subtitle={u ? deptLabel(u.department) : undefined} onClose={() => setModal(null)}>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <Detail label="Status" value={q.status} />
              <Detail label="Requested" value={`${fmtDate(q.requestedAt)} (${ago(q.requestedAt)})`} />
              <Detail label="Reason" value={q.reason} />
              <Detail label="Current roles" value={current.length ? current.join(", ") : "None"} />
              <Detail label="SSO" value={u?.ssoEnabledAt ? "Enabled" : "Not enabled"} />
              {q.decidedAt && <Detail label={q.status} value={`${fmtDate(q.decidedAt)} by ${q.decidedBy}`} />}
              {q.note && <Detail label="Note" value={q.note} />}
            </dl>
            {q.status === "Pending" && (
              <Footer>
                <button type="button" onClick={() => setModal({ kind: "deny", ids: [q.id] })} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"><XCircle className="h-3.5 w-3.5" />Deny</button>
                <PrimaryButton onClick={() => { approve([q.id]); setModal(null); }}><CheckCircle2 className="h-3.5 w-3.5" />Approve & grant</PrimaryButton>
              </Footer>
            )}
          </ModalShell>
        );
      })()}

      {modal?.kind === "deny" && <DenyModal count={modal.ids.length} onClose={() => setModal(null)} onDeny={(note) => { deny(modal.ids, note); setModal(null); }} />}

      {modal?.kind === "requests" && <RequestList requests={feedRequests} userById={userById} roleName={roleName} onOpen={(id) => setModal({ kind: "request", id })} onClose={() => setModal(null)} />}

      {modal?.kind === "changes" && (
        <ModalShell title="Role change history" subtitle={`${feedChanges.length} changes`} onClose={() => setModal(null)}>
          <ul className="max-h-[60vh] divide-y divide-slate-100 overflow-y-auto">{feedChanges.slice(0, 150).map((c) => <ChangeRow key={c.id} c={c} u={c.userId ? userById.get(c.userId) : undefined} onClick={() => setModal({ kind: "role", id: c.roleId })} />)}</ul>
        </ModalShell>
      )}

      {(modal?.kind === "category" || modal?.kind === "distribution") && (
        <PermissionBrowser roles={filtered} initial={modal.kind === "category" ? modal.cat : null} onClose={() => setModal(null)} onOpenRole={(id) => setModal({ kind: "role", id })} />
      )}

      {modal?.kind === "groups" && (
        <GroupsModal groups={groups} roles={roles} highlight={hasFilters ? ids : null} onClose={() => setModal(null)}
          onCreate={(g) => { setGroups((l) => [...l, g]); g.roleIds.forEach((r) => log(r, `Permission group “${g.name}” attached`, "permission", stamp())); setToast(`Group “${g.name}” created.`); }}
          onDelete={(g) => { setGroups((l) => l.filter((x) => x.id !== g.id)); setToast(`Group “${g.name}” deleted.`); }}
          onToggleRole={(g, roleId) => setGroups((l) => l.map((x) => (x.id === g.id ? { ...x, roleIds: x.roleIds.includes(roleId) ? x.roleIds.filter((r) => r !== roleId) : [...x.roleIds, roleId] } : x)))} />
      )}

      {modal?.kind === "users" && (
        <ModalShell title="Users with access" subtitle={`${kpi.users} people hold ${hasFilters ? "the filtered" : "at least one"} role${hasFilters ? "s" : ""}`} onClose={() => setModal(null)}>
          <DeptTable rows={ACCESS_DEPARTMENTS.map((d) => { const l = kpi.nowList.filter((u) => u.department === d); return [d, l.length, users.filter((u) => u.department === d).length]; })} head={["Department", "With access", "Employees"]} />
          <Footer><PrimaryButton onClick={() => setModal({ kind: "assign" })}><UserPlus className="h-3.5 w-3.5" />Assign access</PrimaryButton></Footer>
        </ModalShell>
      )}

      {modal?.kind === "sso" && (
        <ModalShell title="SSO adoption" subtitle={`${kpi.sso} of ${kpi.users} users with access sign in with SSO`} onClose={() => setModal(null)}>
          <ul className="max-h-[58vh] divide-y divide-slate-100 overflow-y-auto">
            {ACCESS_DEPARTMENTS.map((d) => { const l = kpi.nowList.filter((u) => u.department === d); const on = l.filter((u) => u.ssoEnabledAt).length; return (
              <li key={d} className="flex items-center gap-3 py-2 text-[12px]">
                <span className="w-[130px] flex-none font-medium text-[#0f1b3d]">{d}</span>
                <span className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-[#2563eb]" style={{ width: `${l.length ? (on / l.length) * 100 : 0}%` }} /></span>
                <span className="w-[56px] text-right text-slate-500">{on}/{l.length}</span>
                <button type="button" disabled={on === l.length} onClick={() => { const t = stamp(); const set = new Set(l.filter((u) => !u.ssoEnabledAt).map((u) => u.id)); setUsers((all) => all.map((u) => (set.has(u.id) ? { ...u, ssoEnabledAt: t } : u))); setToast(`SSO enabled for ${set.size} ${d} user${set.size > 1 ? "s" : ""}.`); }} className="w-[74px] rounded-md bg-[#eef4ff] px-2 py-1 text-[11px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff] disabled:opacity-40">Enable all</button>
              </li>
            ); })}
          </ul>
        </ModalShell>
      )}

      {modal?.kind === "compliance" && (() => {
        const overdue = kpi.nowList.filter((u) => !compliantAt(u, Math.max(ACCESS_NOW, ...u.accessReviews)));
        return (
          <ModalShell title="Access policy compliance" subtitle={`Access must be re-reviewed every ${REVIEW_POLICY_DAYS} days · ${overdue.length} overdue`} onClose={() => setModal(null)}>
            <ul className="max-h-[52vh] divide-y divide-slate-100 overflow-y-auto">
              {overdue.map((u) => { const last = u.accessReviews[u.accessReviews.length - 1]; const roleList = activeAssign.filter((a) => a.userId === u.id).map((a) => roleName(a.roleId)); return (
                <li key={u.id} className="flex items-center gap-2 py-1.5 text-[12px]">
                  <span className="min-w-0 flex-1"><span className="block truncate font-medium text-[#0f2a6b]">{u.name}</span><span className="block truncate text-[11px] text-slate-500">{u.department} · {roleList.join(", ")} · last review {last ? fmtDate(last) : "never"}</span></span>
                  <button type="button" onClick={() => { const t = stamp(); setUsers((all) => all.map((x) => (x.id === u.id ? { ...x, accessReviews: [...x.accessReviews, t] } : x))); setToast(`${u.name}'s access reviewed.`); }} className="rounded-md bg-[#eef4ff] px-2 py-1 text-[11px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Mark reviewed</button>
                </li>
              ); })}
              {!overdue.length && <Empty>Everyone is within policy.</Empty>}
            </ul>
            {overdue.length > 0 && <Footer><PrimaryButton onClick={() => { const t = stamp(); const set = new Set(overdue.map((u) => u.id)); setUsers((all) => all.map((x) => (set.has(x.id) ? { ...x, accessReviews: [...x.accessReviews, t] } : x))); setToast(`Access review completed for ${set.size} users.`); }}>Review all {overdue.length}</PrimaryButton></Footer>}
          </ModalShell>
        );
      })()}

      {modal?.kind === "roles" && (
        <ModalShell title="Roles overview" onClose={() => setModal(null)}>
          <table className="w-full text-[12px]">
            <thead><tr className="text-left text-slate-500"><th className="py-1">Scope</th><th className="py-1 text-right">Active</th><th className="py-1 text-right">Inactive</th><th className="py-1 text-right">Users</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {SCOPES.map((s) => { const l = roles.filter((r) => r.scope === s); return <tr key={s} onClick={() => { setScope(s); setStat(ALL_STATUSES); setModal(null); }} className="cursor-pointer hover:bg-slate-50"><td className="py-1.5 font-medium text-[#0f1b3d]">{s}</td><td className="py-1.5 text-right">{l.filter((r) => r.status === "Active").length}</td><td className="py-1.5 text-right">{l.filter((r) => r.status === "Inactive").length}</td><td className="py-1.5 text-right">{l.reduce((n, r) => n + (userCount.get(r.id) ?? 0), 0)}</td></tr>; })}
            </tbody>
          </table>
          <p className="mt-2 text-[11px] text-slate-500">{roles.filter((r) => r.createdAt > ACCESS_LAST_YEAR).length} roles were created in the last 12 months. Click a scope to filter.</p>
        </ModalShell>
      )}

      {modal?.kind === "deleteRole" && (() => {
        const r = roleById.get(modal.id);
        if (!r) return null;
        const n = userCount.get(r.id) ?? 0;
        return (
          <ModalShell title={`Delete ${r.name}?`} onClose={() => setModal(null)}>
            <p className="text-[12.5px] text-slate-600">{n ? `${n} user${n > 1 ? "s are" : " is"} still assigned to this role. Remove them or move them to another role first, or deactivate the role instead.` : "This removes the role and its permission set. Change history is kept."}</p>
            <Footer>
              <button type="button" onClick={() => setModal(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
              {n ? <PrimaryButton onClick={() => setModal({ kind: "role", id: r.id })}>Manage users</PrimaryButton> : <button type="button" onClick={() => deleteRole(r)} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"><Trash2 className="h-3.5 w-3.5" />Delete</button>}
            </Footer>
          </ModalShell>
        );
      })()}

      {modal?.kind === "report" && (
        <ModalShell title="Export access report" subtitle={`${filtered.length} roles in this view`} onClose={() => setModal(null)}>
          <div className="grid grid-cols-1 gap-2">
            <ReportButton onClick={() => exportCsv(roleCsv(filtered), "roles")}>Roles (CSV)</ReportButton>
            <ReportButton onClick={() => exportCsv([["Permission", "Category", ...filtered.map((r) => r.name)], ...PERMISSIONS.map((p) => [p.name, p.category, ...filtered.map((r) => (r.permissionIds.includes(p.id) ? "Yes" : ""))])], "permission-matrix")}>Full permission matrix (CSV)</ReportButton>
            <ReportButton onClick={() => exportCsv([["User", "Email", "Department", "Role", "Assigned", "SSO", "Last access review"], ...activeAssign.filter((a) => ids.has(a.roleId)).map((a) => { const u = userById.get(a.userId); return [u?.name ?? "", u?.email ?? "", u?.department ?? "", roleName(a.roleId), fmtDate(a.assignedAt), u?.ssoEnabledAt ? "Yes" : "No", u?.accessReviews.length ? fmtDate(u.accessReviews[u.accessReviews.length - 1]) : ""]; })], "user-access")}>User access list (CSV)</ReportButton>
            <ReportButton onClick={() => exportCsv([["User", "Role", "Requested", "Status", "Decided", "Reason", "Note"], ...feedRequests.map((q) => [userById.get(q.userId)?.name ?? "", roleName(q.roleId), fmtDate(q.requestedAt), q.status, q.decidedAt ? fmtDate(q.decidedAt) : "", q.reason, q.note ?? ""])], "access-requests")}>Access requests (CSV)</ReportButton>
            <ReportButton print onClick={() => { setModal(null); setTimeout(() => window.print(), 50); }}>Print / save as PDF</ReportButton>
          </div>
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

function Kpi({ icon, label, value, trend, badUp, onClick }: { icon: ReactNode; label: string; value: string; trend: number; badUp?: boolean; onClick: () => void }) {
  const good = badUp ? trend <= 0 : trend >= 0;
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-3 rounded-2xl border border-[#e3ebf8] bg-white px-3 py-3 text-left shadow-[0_2px_8px_rgba(26,92,255,0.05)] transition-all hover:border-[#bfd6fd] hover:shadow-md">
      <span className="flex h-10 w-10 flex-none items-center justify-center">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-medium leading-tight text-[#1d3a8a]">{label}</span>
        <span className="mt-1 block whitespace-nowrap text-[22px] font-extrabold leading-none tracking-tight text-[#1d40d8]">{value}</span>
        <span className={cn("mt-1.5 flex items-center gap-1 whitespace-nowrap text-[10.5px] leading-tight", good ? "text-[#16a34a]" : "text-[#e11d48]")}>
          {trend >= 0 ? <ArrowUp className="h-3 w-3" strokeWidth={2.6} /> : <ArrowDown className="h-3 w-3" strokeWidth={2.6} />}
          <span className="font-semibold">{Math.abs(trend)}%<span className="font-normal text-[#3b5998]"> vs. last year</span></span>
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

function RoleGlyph({ icon, size = "h-5 w-5" }: { icon: RoleIcon; size?: string }) {
  switch (icon) {
    case "crown": return <Crown className={cn(size, "fill-[#fbbf24] text-[#f59e0b]")} />;
    case "users": return <Users className={cn(size, "fill-[#22c55e] text-[#16a34a]")} />;
    case "cap": return <GraduationCap className={cn(size, "fill-[#2563eb] text-[#1d4ed8]")} />;
    case "file": return <FileText className={cn(size, "fill-[#1e3a8a] text-white")} />;
    case "shield": return <ShieldCheck className={cn(size, "fill-[#2563eb] text-white")} />;
    case "people": return <Users className={cn(size, "fill-[#1d4ed8] text-[#1d4ed8]")} />;
    case "wallet": return <Wallet className={cn(size, "fill-[#fbbf24] text-[#d97706]")} />;
    case "cube": return <Box className={cn(size, "fill-[#3b82f6] text-[#1d4ed8]")} />;
    case "gear": return <Settings className={cn(size, "text-[#475569]")} />;
    case "flag": return <Flag className={cn(size, "fill-[#f97316] text-[#ea580c]")} />;
    case "chart": return <BarChart3 className={cn(size, "text-[#7c3aed]")} strokeWidth={2.6} />;
    default: return <BookOpen className={cn(size, "fill-[#bfdbfe] text-[#2563eb]")} />;
  }
}
const ICONS: RoleIcon[] = ["crown", "users", "cap", "file", "shield", "people", "wallet", "cube", "gear", "flag", "chart", "book"];

function Donut({ rows, total, onSelect }: { rows: { key: PermissionCategory; value: number }[]; total: number; onSelect: (c: PermissionCategory) => void }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="relative h-[140px] w-[140px] flex-none">
      <svg viewBox="0 0 130 130" className="h-full w-full -rotate-90">
        <circle cx="65" cy="65" r={r} fill="none" stroke="#eef2f8" strokeWidth="18" />
        {rows.map((x) => {
          if (!x.value || !total) return null;
          const len = (x.value / total) * c;
          const el = <circle key={x.key} cx="65" cy="65" r={r} fill="none" stroke={CAT_COLOR[x.key]} strokeWidth="18" strokeDasharray={`${Math.max(len - 1.5, 0.5)} ${c}`} strokeDashoffset={-offset} className="cursor-pointer" onClick={() => onSelect(x.key)}><title>{`${x.key}: ${x.value}`}</title></circle>;
          offset += len;
          return el;
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[26px] font-extrabold leading-none text-[#1d3a8a]">{total}</span>
        <span className="mt-1 text-[11.5px] font-semibold text-[#1d3a8a]">Permissions</span>
      </div>
    </div>
  );
}

const REQ_PILL: Record<AccessRequest["status"], string> = { Pending: "bg-[#fff3d6] text-[#c2410c]", Approved: "bg-[#e8f8ee] text-[#16a34a]", Denied: "bg-[#ffe4e6] text-[#be123c]" };
function RequestRow({ q, u, onClick }: { q: AccessRequest; u?: AccessUser; onClick: () => void }) {
  return (
    <li>
      <button type="button" onClick={onClick} className="grid w-full grid-cols-[32px_minmax(0,1fr)_74px_70px] items-center gap-2 py-1.5 text-left hover:bg-slate-50">
        <PersonAvatar name={u?.name ?? "?"} url={u ? ACCESS_PHOTOS[u.name] : undefined} size={32} />
        <span className="min-w-0 leading-snug"><span className="block truncate text-[12px] font-semibold text-[#1d3a8a]">{u?.name ?? "Unknown"}</span><span className="block truncate text-[10.5px] text-[#3b5998]">{u ? deptLabel(u.department) : ""}</span></span>
        <span className={cn("justify-self-start rounded px-2 py-0.5 text-[10.5px] font-medium", REQ_PILL[q.status])}>{q.status}</span>
        <span className="text-right text-[10px] text-[#3b5998]">{ago(q.requestedAt)}</span>
      </button>
    </li>
  );
}

function ChangeRow({ c, u, onClick }: { c: RoleChange; u?: AccessUser; onClick: () => void }) {
  const icon = c.kind === "removed" ? <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#ef4444]"><X className="h-3.5 w-3.5 text-white" strokeWidth={3} /></span>
    : c.kind === "added" ? <User className="h-5 w-5 fill-[#1d4ed8] text-[#1d4ed8]" />
      : c.kind === "updated" ? <User className="h-5 w-5 fill-[#1d4ed8] text-[#1d4ed8]" />
        : c.kind === "permission" ? <FileText className="h-5 w-5 fill-[#16a34a] text-white" strokeWidth={1.6} />
          : <FileText className="h-5 w-5 fill-[#f97316] text-white" strokeWidth={1.6} />;
  return (
    <li>
      <button type="button" onClick={onClick} className="flex w-full items-start gap-2.5 py-2 text-left hover:bg-slate-50">
        <span className="flex w-6 flex-none justify-center pt-0.5">{icon}</span>
        <span className="min-w-0 flex-1 leading-snug"><span className="block truncate text-[11.5px] font-semibold text-[#1d3a8a]">{u?.name ?? "Role update"}</span><span className="block truncate text-[10.5px] text-[#3b5998]">{c.text}</span></span>
        <span className="flex-none whitespace-nowrap text-[10px] text-[#3b5998]">{ago(c.at)}</span>
      </button>
    </li>
  );
}

function QuickTile({ icon, title, sub, onClick, badge }: { icon: ReactNode; title: string; sub: string; onClick: () => void; badge?: number }) {
  return (
    <button type="button" onClick={onClick} className="relative flex items-start gap-2.5 rounded-xl border border-[#dbe6fb] bg-white px-2.5 py-3 text-left transition hover:border-[#bfd6fd] hover:bg-[#f5f8ff]">
      <span className="flex-none">{icon}</span>
      <span className="min-w-0 leading-tight"><span className="block text-[12px] font-semibold text-[#1d4ed8]">{title}</span><span className="mt-1 block text-[10px] text-[#3b5998]">{sub}</span></span>
      {!!badge && <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">{badge}</span>}
    </button>
  );
}

function ReportButton({ children, onClick, print }: { children: ReactNode; onClick: () => void; print?: boolean }) {
  return <button type="button" onClick={onClick} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-left text-[12.5px] hover:bg-slate-50">{print ? <Printer className="h-4 w-4 text-[#1a5cff]" /> : <Download className="h-4 w-4 text-[#1a5cff]" />}{children}</button>;
}

function DeptTable({ rows, head }: { rows: (string | number)[][]; head: string[] }) {
  return (
    <table className="w-full text-[12px]">
      <thead><tr className="text-left text-slate-500">{head.map((h, i) => <th key={h} className={cn("py-1", i && "text-right")}>{h}</th>)}</tr></thead>
      <tbody className="divide-y divide-slate-100">{rows.map((r) => <tr key={String(r[0])}>{r.map((c, i) => <td key={i} className={cn("py-1.5", i ? "text-right" : "font-medium text-[#0f1b3d]")}>{c}</td>)}</tr>)}</tbody>
    </table>
  );
}

/* ---------------- modals ---------------- */

function RoleModal({ role, users, assignments, groups, userById, onClose, onSavePerms, onRemove, onEdit, onAssign, onToggleStatus }: {
  role: AccessRole; users: AccessUser[]; assignments: RoleAssignment[]; groups: PermissionGroup[]; userById: Map<string, AccessUser>;
  onClose: () => void; onSavePerms: (next: string[]) => void; onRemove: (a: RoleAssignment) => void; onEdit: () => void; onAssign: () => void; onToggleStatus: () => void;
}) {
  const [tab, setTab] = useState<"permissions" | "users">("permissions");
  const [draft, setDraft] = useState<Set<string>>(new Set(role.permissionIds));
  const [q, setQ] = useState("");
  useEffect(() => setDraft(new Set(role.permissionIds)), [role.permissionIds]);
  const dirty = draft.size !== role.permissionIds.length || role.permissionIds.some((p) => !draft.has(p));
  const members = assignments.map((a) => ({ a, u: userById.get(a.userId) })).filter((x) => x.u && `${x.u.name} ${x.u.department}`.toLowerCase().includes(q.trim().toLowerCase())).sort((x, y) => y.a.assignedAt - x.a.assignedAt);
  void users;
  return (
    <ModalShell title={role.name} subtitle={`${role.scope} scope · ${role.status} · updated ${fmtDate(role.updatedAt)}`} onClose={onClose}>
      <p className="mb-3 text-[12px] text-slate-600">{role.description}</p>
      {groups.length > 0 && <p className="mb-3 text-[11px] text-slate-500">Permission groups: {groups.map((g) => g.name).join(", ")}</p>}
      <div className="mb-3 flex gap-1 rounded-lg bg-slate-100 p-1 text-[12px] font-semibold">
        {(["permissions", "users"] as const).map((t) => <button key={t} type="button" onClick={() => setTab(t)} className={cn("flex-1 rounded-md py-1.5", tab === t ? "bg-white text-[#1a5cff] shadow-sm" : "text-slate-500")}>{t === "permissions" ? `Permissions (${draft.size})` : `Users (${assignments.length})`}</button>)}
      </div>
      {tab === "permissions" ? (
        <div className="max-h-[46vh] space-y-3 overflow-y-auto pr-1">
          {PERMISSION_CATEGORIES.map((c) => {
            const list = PERMISSIONS.filter((p) => p.category === c);
            const on = list.filter((p) => draft.has(p.id)).length;
            return (
              <div key={c}>
                <div className="mb-1 flex items-center justify-between text-[12px]"><span className="flex items-center gap-1.5 font-semibold text-[#0f2a6b]"><span className="h-2.5 w-2.5 rounded-full" style={{ background: CAT_COLOR[c] }} />{c} <span className="font-normal text-slate-400">{on}/{list.length}</span></span>
                  <button type="button" onClick={() => setDraft((d) => { const n = new Set(d); const all = list.every((p) => n.has(p.id)); list.forEach((p) => (all ? n.delete(p.id) : n.add(p.id))); return n; })} className="text-[11px] font-semibold text-[#1a5cff] hover:underline">{on === list.length ? "Clear" : "Select all"}</button></div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                  {list.map((p) => <label key={p.id} className="flex items-center gap-1.5 text-[11.5px] text-slate-700"><input type="checkbox" checked={draft.has(p.id)} onChange={() => setDraft((d) => { const n = new Set(d); if (n.has(p.id)) n.delete(p.id); else n.add(p.id); return n; })} className="h-3.5 w-3.5 accent-[#1a5cff]" /><span className={cn(KEY_PERMISSIONS.includes(p.name) && "font-semibold")}>{p.name}</span></label>)}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search assigned users..." className="mb-2 h-9 w-full rounded-lg border border-slate-200 px-3 text-[12.5px] focus:border-[#1a5cff] focus:outline-none" />
          <ul className="max-h-[40vh] divide-y divide-slate-100 overflow-y-auto">
            {members.slice(0, 200).map(({ a, u }) => (
              <li key={a.id} className="flex items-center gap-2 py-1.5 text-[12px]">
                <PersonAvatar name={u!.name} url={ACCESS_PHOTOS[u!.name]} size={26} />
                <span className="min-w-0 flex-1"><span className="block truncate font-medium text-[#0f2a6b]">{u!.name}</span><span className="block truncate text-[11px] text-slate-500">{u!.department} · since {fmtDate(a.assignedAt)}</span></span>
                <button type="button" onClick={() => onRemove(a)} className="rounded-md px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50">Remove</button>
              </li>
            ))}
            {!members.length && <Empty>No users.</Empty>}
          </ul>
          {members.length > 200 && <p className="mt-1 text-[11px] text-slate-400">Showing 200 of {members.length} — search to narrow down.</p>}
        </div>
      )}
      <Footer>
        <Small onClick={onToggleStatus} icon={<Power className="h-3.5 w-3.5" />}>{role.status === "Active" ? "Deactivate" : "Activate"}</Small>
        <Small onClick={onEdit} icon={<Pencil className="h-3.5 w-3.5" />}>Edit details</Small>
        <Small onClick={onAssign} icon={<UserPlus className="h-3.5 w-3.5" />}>Assign users</Small>
        {tab === "permissions" && <PrimaryButton disabled={!dirty} onClick={() => onSavePerms([...draft])}>Save permissions</PrimaryButton>}
      </Footer>
    </ModalShell>
  );
}

const inputCls = "h-9 rounded-lg border border-slate-200 px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none";
function NativeSelect({ value, onChange, options, labels }: { value: string; onChange: (v: string) => void; options: readonly string[]; labels?: Record<string, string> }) {
  return (
    <span className="relative block">
      <select value={value} onChange={(e) => onChange(e.target.value)} className={cn(inputCls, "w-full appearance-none bg-white pr-7")}>{options.map((o) => <option key={o} value={o}>{labels?.[o] ?? o}</option>)}</select>
      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
    </span>
  );
}

function RoleForm({ role, copyFrom, roles, names, onClose, onSave }: { role?: AccessRole; copyFrom?: string; roles: AccessRole[]; names: string[]; onClose: () => void; onSave: (d: Pick<AccessRole, "name" | "scope" | "description" | "icon">, copyFrom?: string) => void }) {
  const base = copyFrom ? roles.find((r) => r.id === copyFrom) : undefined;
  const [f, setF] = useState({ name: role?.name ?? (base ? `${base.name} (copy)` : ""), scope: role?.scope ?? base?.scope ?? ("Department" as RoleScope), description: role?.description ?? base?.description ?? "", icon: role?.icon ?? base?.icon ?? ("people" as RoleIcon), copy: copyFrom ?? "" });
  const dup = names.includes(f.name.trim().toLowerCase());
  const ok = f.name.trim().length >= 3 && !dup && f.description.trim().length >= 5;
  return (
    <ModalShell title={role ? `Edit ${role.name}` : base ? `Duplicate ${base.name}` : "Create role"} subtitle={role ? undefined : "New roles start active; fine-tune permissions after saving"} onClose={onClose}>
      <div className="grid grid-cols-2 gap-3 text-xs font-medium text-slate-600">
        <label className="col-span-2 flex flex-col gap-1">Role name<input value={f.name} maxLength={50} onChange={(e) => setF({ ...f, name: e.target.value })} className={inputCls} />{dup && <span className="text-[11px] text-rose-600">A role with this name already exists.</span>}</label>
        <label className="flex flex-col gap-1">Scope<NativeSelect value={f.scope} onChange={(v) => setF({ ...f, scope: v as RoleScope })} options={SCOPES} /></label>
        {!role && <label className="flex flex-col gap-1">Start from<NativeSelect value={f.copy} onChange={(v) => setF({ ...f, copy: v })} options={["", ...roles.map((r) => r.id)]} labels={{ "": "Blank (no permissions)", ...Object.fromEntries(roles.map((r) => [r.id, `${r.name} (${r.permissionIds.length})`])) }} /></label>}
        <label className="col-span-2 flex flex-col gap-1">Description<textarea value={f.description} maxLength={200} rows={2} onChange={(e) => setF({ ...f, description: e.target.value })} className="rounded-lg border border-slate-200 px-2.5 py-2 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none" /></label>
        <div className="col-span-2 flex flex-col gap-1">Icon<div className="flex flex-wrap gap-1.5">{ICONS.map((i) => <button key={i} type="button" aria-label={i} onClick={() => setF({ ...f, icon: i })} className={cn("flex h-8 w-8 items-center justify-center rounded-lg border", f.icon === i ? "border-[#1a5cff] bg-[#eef4ff]" : "border-slate-200 hover:bg-slate-50")}><RoleGlyph icon={i} /></button>)}</div></div>
      </div>
      <Footer>
        <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
        <PrimaryButton disabled={!ok} onClick={() => onSave({ name: f.name.trim(), scope: f.scope, description: f.description.trim(), icon: f.icon }, role ? undefined : f.copy || undefined)}>{role ? "Save changes" : "Create role"}</PrimaryButton>
      </Footer>
    </ModalShell>
  );
}

function AssignForm({ users, roles, roleId, activeAssign, onClose, onSave }: { users: AccessUser[]; roles: AccessRole[]; roleId?: string; activeAssign: RoleAssignment[]; onClose: () => void; onSave: (userIds: string[], roleId: string) => void }) {
  const [role, setRole] = useState(roleId && roles.some((r) => r.id === roleId) ? roleId : roles[0]?.id ?? "");
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("All departments");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const holders = useMemo(() => new Set(activeAssign.filter((a) => a.roleId === role).map((a) => a.userId)), [activeAssign, role]);
  const list = users.filter((u) => !holders.has(u.id) && (dept === "All departments" || u.department === dept) && (!q.trim() || `${u.name} ${u.email}`.toLowerCase().includes(q.trim().toLowerCase()))).slice(0, 60);
  return (
    <ModalShell title="Assign access" subtitle="Add people to a role" onClose={onClose}>
      <div className="grid grid-cols-2 gap-2 text-xs font-medium text-slate-600">
        <label className="flex flex-col gap-1">Role<NativeSelect value={role} onChange={(v) => { setRole(v); setPicked(new Set()); }} options={roles.map((r) => r.id)} labels={Object.fromEntries(roles.map((r) => [r.id, r.name]))} /></label>
        <label className="flex flex-col gap-1">Department<NativeSelect value={dept} onChange={setDept} options={["All departments", ...ACCESS_DEPARTMENTS]} /></label>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search people by name or email..." className={cn(inputCls, "col-span-2")} />
      </div>
      <ul className="mt-2 max-h-[38vh] divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-100">
        {list.map((u) => (
          <li key={u.id}><label className="flex cursor-pointer items-center gap-2.5 px-2.5 py-1.5 text-[12px] hover:bg-slate-50">
            <input type="checkbox" className="h-3.5 w-3.5 accent-[#1a5cff]" checked={picked.has(u.id)} onChange={() => setPicked((s) => { const n = new Set(s); if (n.has(u.id)) n.delete(u.id); else n.add(u.id); return n; })} />
            <span className="min-w-0 flex-1 truncate text-[#0f2a6b]">{u.name}</span><span className="text-[11px] text-slate-500">{u.department}</span>
          </label></li>
        ))}
        {!list.length && <Empty>No matching people without this role.</Empty>}
      </ul>
      <Footer>
        <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
        <PrimaryButton disabled={!role || !picked.size} onClick={() => onSave([...picked], role)}><UserPlus className="h-3.5 w-3.5" />Assign {picked.size || ""}</PrimaryButton>
      </Footer>
    </ModalShell>
  );
}

function DenyModal({ count, onClose, onDeny }: { count: number; onClose: () => void; onDeny: (note: string) => void }) {
  const NOTES = ["Not required for current responsibilities", "Needs manager approval first", "Use a narrower role instead", "Temporary access is not allowed", "Other"];
  const [note, setNote] = useState(NOTES[0]);
  const [text, setText] = useState("");
  return (
    <ModalShell title={count > 1 ? `Deny ${count} requests` : "Deny request"} subtitle="The requester sees this note" onClose={onClose}>
      <div className="flex flex-col gap-3 text-xs font-medium text-slate-600">
        <label className="flex flex-col gap-1">Reason<NativeSelect value={note} onChange={setNote} options={NOTES} /></label>
        <label className="flex flex-col gap-1">Details (optional)<textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={200} className="rounded-lg border border-slate-200 px-2.5 py-2 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none" /></label>
      </div>
      <Footer>
        <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
        <button type="button" disabled={note === "Other" && !text.trim()} onClick={() => onDeny(text.trim() ? `${note === "Other" ? "" : `${note}: `}${text.trim()}` : note)} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-40"><XCircle className="h-3.5 w-3.5" />Deny</button>
      </Footer>
    </ModalShell>
  );
}

function RequestList({ requests, userById, roleName, onOpen, onClose }: { requests: AccessRequest[]; userById: Map<string, AccessUser>; roleName: (id: string) => string; onOpen: (id: string) => void; onClose: () => void }) {
  const [tab, setTab] = useState<"All" | AccessRequest["status"]>("All");
  const list = requests.filter((q) => tab === "All" || q.status === tab);
  return (
    <ModalShell title="Access requests" subtitle={`${requests.length} requests for the roles in view`} onClose={onClose}>
      <div className="mb-2 flex gap-1 rounded-lg bg-slate-100 p-1 text-[12px] font-semibold">
        {(["All", "Pending", "Approved", "Denied"] as const).map((t) => <button key={t} type="button" onClick={() => setTab(t)} className={cn("flex-1 rounded-md py-1.5", tab === t ? "bg-white text-[#1a5cff] shadow-sm" : "text-slate-500")}>{t} ({t === "All" ? requests.length : requests.filter((q) => q.status === t).length})</button>)}
      </div>
      <ul className="max-h-[52vh] divide-y divide-slate-100 overflow-y-auto">
        {list.map((q) => { const u = userById.get(q.userId); return (
          <li key={q.id}><button type="button" onClick={() => onOpen(q.id)} className="flex w-full items-center gap-2.5 py-1.5 text-left hover:bg-slate-50">
            <PersonAvatar name={u?.name ?? "?"} url={u ? ACCESS_PHOTOS[u.name] : undefined} size={28} />
            <span className="min-w-0 flex-1 leading-snug"><span className="block truncate text-[12px] font-semibold text-[#0f2a6b]">{u?.name} → {roleName(q.roleId)}</span><span className="block truncate text-[11px] text-slate-500">{u?.department} · {fmtDate(q.requestedAt)}</span></span>
            <span className={cn("rounded px-2 py-0.5 text-[10.5px] font-medium", REQ_PILL[q.status])}>{q.status}</span>
          </button></li>
        ); })}
        {!list.length && <Empty>No requests.</Empty>}
      </ul>
    </ModalShell>
  );
}

function PermissionBrowser({ roles, initial, onClose, onOpenRole }: { roles: AccessRole[]; initial: PermissionCategory | null; onClose: () => void; onOpenRole: (id: string) => void }) {
  const [cat, setCat] = useState<PermissionCategory | "All">(initial ?? "All");
  const [q, setQ] = useState("");
  const list = PERMISSIONS.filter((p) => (cat === "All" || p.category === cat) && (!q.trim() || p.name.toLowerCase().includes(q.trim().toLowerCase())));
  return (
    <ModalShell title={cat === "All" ? "Permission catalogue" : `${cat} permissions`} subtitle={`Which of the ${roles.length} roles in view grant each permission`} onClose={onClose}>
      <div className="mb-2 grid grid-cols-2 gap-2">
        <NativeSelect value={cat} onChange={(v) => setCat(v as PermissionCategory | "All")} options={["All", ...PERMISSION_CATEGORIES]} />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search permissions..." className={inputCls} />
      </div>
      <ul className="max-h-[52vh] divide-y divide-slate-100 overflow-y-auto">
        {list.map((p) => { const holders = roles.filter((r) => r.permissionIds.includes(p.id)); return (
          <li key={p.id} className="py-1.5 text-[12px]">
            <div className="flex items-center justify-between gap-2"><span className="flex items-center gap-1.5 font-medium text-[#0f2a6b]"><span className="h-2 w-2 rounded-full" style={{ background: CAT_COLOR[p.category] }} />{p.name}</span><span className="text-[11px] text-slate-400">{holders.length} role{holders.length === 1 ? "" : "s"}</span></div>
            <div className="mt-0.5 flex flex-wrap gap-1">{holders.map((r) => <button key={r.id} type="button" onClick={() => onOpenRole(r.id)} className="rounded bg-[#eef4ff] px-1.5 py-0.5 text-[10.5px] text-[#1a5cff] hover:bg-[#e0ebff]">{r.name}</button>)}{!holders.length && <span className="text-[10.5px] text-slate-400">Not granted by any role in view</span>}</div>
          </li>
        ); })}
      </ul>
    </ModalShell>
  );
}

function GroupsModal({ groups, roles, highlight, onClose, onCreate, onDelete, onToggleRole }: { groups: PermissionGroup[]; roles: AccessRole[]; highlight: Set<string> | null; onClose: () => void; onCreate: (g: PermissionGroup) => void; onDelete: (g: PermissionGroup) => void; onToggleRole: (g: PermissionGroup, roleId: string) => void }) {
  const [creating, setCreating] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [f, setF] = useState({ name: "", description: "", cat: "Learning" as PermissionCategory, perms: new Set<string>(), roles: new Set<string>() });
  const list = highlight ? groups.filter((g) => g.roleIds.some((r) => highlight.has(r))) : groups;
  const ok = f.name.trim().length >= 3 && !groups.some((g) => g.name.toLowerCase() === f.name.trim().toLowerCase()) && f.perms.size > 0;
  if (creating) {
    return (
      <ModalShell title="New permission group" subtitle="A reusable bundle of permissions you can attach to roles" onClose={onClose}>
        <div className="grid grid-cols-2 gap-2 text-xs font-medium text-slate-600">
          <label className="flex flex-col gap-1">Name<input value={f.name} maxLength={50} onChange={(e) => setF({ ...f, name: e.target.value })} className={inputCls} /></label>
          <label className="flex flex-col gap-1">Description<input value={f.description} maxLength={100} onChange={(e) => setF({ ...f, description: e.target.value })} className={inputCls} /></label>
          <label className="col-span-2 flex flex-col gap-1">Permissions from<NativeSelect value={f.cat} onChange={(v) => setF({ ...f, cat: v as PermissionCategory })} options={PERMISSION_CATEGORIES} /></label>
        </div>
        <div className="mt-2 grid max-h-[24vh] grid-cols-2 gap-x-3 gap-y-1 overflow-y-auto rounded-lg border border-slate-100 p-2">
          {PERMISSIONS.filter((p) => p.category === f.cat).map((p) => <label key={p.id} className="flex items-center gap-1.5 text-[11.5px]"><input type="checkbox" checked={f.perms.has(p.id)} onChange={() => setF((s) => { const n = new Set(s.perms); if (n.has(p.id)) n.delete(p.id); else n.add(p.id); return { ...s, perms: n }; })} className="h-3.5 w-3.5 accent-[#1a5cff]" />{p.name}</label>)}
        </div>
        <p className="mt-2 text-[11.5px] font-medium text-slate-600">Attach to roles</p>
        <div className="mt-1 flex flex-wrap gap-1.5">{roles.map((r) => <button key={r.id} type="button" onClick={() => setF((s) => { const n = new Set(s.roles); if (n.has(r.id)) n.delete(r.id); else n.add(r.id); return { ...s, roles: n }; })} className={cn("rounded-full border px-2 py-0.5 text-[11px]", f.roles.has(r.id) ? "border-[#1a5cff] bg-[#eef4ff] text-[#1a5cff]" : "border-slate-200 text-slate-600")}>{r.name}</button>)}</div>
        <Footer>
          <button type="button" onClick={() => setCreating(false)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Back</button>
          <PrimaryButton disabled={!ok} onClick={() => { onCreate({ id: uid("pg"), name: f.name.trim(), description: f.description.trim() || `${f.perms.size} permissions`, permissionIds: [...f.perms], roleIds: [...f.roles], createdAt: ACCESS_NOW + 60_000 }); setCreating(false); setF({ name: "", description: "", cat: "Learning", perms: new Set(), roles: new Set() }); }}>Create group ({f.perms.size})</PrimaryButton>
        </Footer>
      </ModalShell>
    );
  }
  return (
    <ModalShell title="Custom permission groups" subtitle={`${list.length} group${list.length === 1 ? "" : "s"}${highlight ? " attached to the filtered roles" : ""}`} onClose={onClose}>
      <ul className="max-h-[54vh] divide-y divide-slate-100 overflow-y-auto">
        {list.map((g) => (
          <li key={g.id} className="py-2 text-[12px]">
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setOpen((o) => (o === g.id ? null : g.id))} className="min-w-0 flex-1 text-left"><span className="block truncate font-semibold text-[#0f2a6b]">{g.name}</span><span className="block truncate text-[11px] text-slate-500">{g.description} · {g.permissionIds.length} permissions · {g.roleIds.length} roles · created {fmtDate(g.createdAt)}</span></button>
              <button type="button" onClick={() => onDelete(g)} aria-label={`Delete ${g.name}`} className="rounded p-1 text-rose-500 hover:bg-rose-50"><Trash2 className="h-4 w-4" /></button>
            </div>
            {open === g.id && <div className="mt-1.5 flex flex-wrap gap-1.5">{roles.map((r) => <button key={r.id} type="button" onClick={() => onToggleRole(g, r.id)} className={cn("rounded-full border px-2 py-0.5 text-[11px]", g.roleIds.includes(r.id) ? "border-[#1a5cff] bg-[#eef4ff] text-[#1a5cff]" : "border-slate-200 text-slate-500")}>{r.name}</button>)}</div>}
          </li>
        ))}
        {!list.length && <Empty>No groups.</Empty>}
      </ul>
      <Footer><PrimaryButton onClick={() => setCreating(true)}><Plus className="h-3.5 w-3.5" />New group</PrimaryButton></Footer>
    </ModalShell>
  );
}
