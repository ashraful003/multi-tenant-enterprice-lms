// Screen 23 — Roles & Access Control. "Today" is Oct 14, 2025 (the latest role edit is Oct 10).

export type RoleScope = "Organization" | "Department";
export type RoleStatus = "Active" | "Inactive";
export type PermissionCategory = "Admin" | "Learning" | "Reporting" | "Compliance" | "Finance" | "Content" | "Other";
export type RequestStatus = "Pending" | "Approved" | "Denied";
export type ChangeKind = "added" | "updated" | "removed" | "permission" | "role";
export type RoleIcon = "crown" | "users" | "cap" | "file" | "shield" | "people" | "wallet" | "cube" | "gear" | "flag" | "chart" | "book";

export interface Permission {
  id: string;
  name: string;
  category: PermissionCategory;
}

export interface AccessRole {
  id: string;
  name: string;
  scope: RoleScope;
  description: string;
  icon: RoleIcon;
  status: RoleStatus;
  permissionIds: string[];
  createdAt: number;
  updatedAt: number;
}

export interface AccessUser {
  id: string;
  name: string;
  email: string;
  department: string;
  ssoEnabledAt: number | null;
  /** completed access reviews (attestations) */
  accessReviews: number[];
}

export interface RoleAssignment {
  id: string;
  userId: string;
  roleId: string;
  assignedAt: number;
  removedAt: number | null;
}

export interface AccessRequest {
  id: string;
  userId: string;
  roleId: string;
  reason: string;
  requestedAt: number;
  status: RequestStatus;
  decidedAt: number | null;
  decidedBy: string | null;
  note: string | null;
}

export interface RoleChange {
  id: string;
  userId: string | null;
  roleId: string;
  text: string;
  kind: ChangeKind;
  at: number;
}

export interface PermissionGroup {
  id: string;
  name: string;
  description: string;
  permissionIds: string[];
  roleIds: string[];
  createdAt: number;
}

const at = (y: number, m: number, d: number, h = 10, min = 0) => new Date(y, m - 1, d, h, min).getTime();
export const HOUR_MS = 3_600_000;
export const DAY_MS = 24 * HOUR_MS;
export const ACCESS_NOW = at(2025, 10, 14, 16);
export const ACCESS_LAST_YEAR = at(2024, 10, 14, 16);
/** an access review older than this breaks the access policy */
export const REVIEW_POLICY_DAYS = 180;

export const PERMISSION_CATEGORIES: PermissionCategory[] = ["Admin", "Learning", "Reporting", "Compliance", "Finance", "Content", "Other"];
export const ACCESS_DEPARTMENTS = ["Marketing", "Sales", "Content", "Finance", "IT", "HR", "Operations", "Engineering", "Customer Success", "Product", "Legal & Compliance", "Data & Analytics"];

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(2323);
const between = (a: number, b: number) => Math.round(a + rng() * (b - a));
function shuffle<T>(l: T[]): T[] {
  const a = l.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* ---------------- permission catalogue (142) ---------------- */

export const KEY_PERMISSIONS = ["Manage Users", "Manage Learning Plans", "Approve Enrollments", "View Reports", "Manage Budget & Spend", "Manage Content"];
const CATALOGUE: [PermissionCategory, number, string[], string[], string[]][] = [
  ["Admin", 31, ["Manage Users"], ["View", "Create", "Edit", "Delete", "Export"], ["Users", "Roles", "Departments", "Org Settings", "SSO", "Audit Log", "Integrations", "Branding"]],
  ["Learning", 34, ["Manage Learning Plans", "Approve Enrollments"], ["View", "Create", "Edit", "Delete", "Assign"], ["Courses", "Learning Plans", "Enrollments", "Sessions", "Assessments", "Certificates", "Trainers", "Calendar"]],
  ["Reporting", 23, ["View Reports"], ["View", "Create", "Edit", "Export", "Share"], ["Reports", "Dashboards", "Analytics", "Scheduled Reports", "Data Exports"]],
  ["Compliance", 20, [], ["View", "Create", "Edit", "Approve", "Export"], ["Policies", "Compliance Training", "Attestations", "Audits"]],
  ["Finance", 14, ["Manage Budget & Spend"], ["View", "Create", "Approve", "Export"], ["Budgets", "Expenses", "Vendors", "Invoices"]],
  ["Content", 11, ["Manage Content"], ["View", "Upload", "Edit", "Publish"], ["Content Library", "Media", "Announcements"]],
  ["Other", 9, [], ["View", "Edit", "Manage"], ["Feedback", "Skills", "Career Paths"]],
];
export const PERMISSIONS: Permission[] = CATALOGUE.flatMap(([category, n, keys, actions, modules]) => {
  const names = [...keys];
  for (const m of modules) for (const a of actions) if (names.length < n && !names.includes(`${a} ${m}`)) names.push(`${a} ${m}`);
  return names.map((name) => ({ id: `perm-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, name, category }));
});
export const permissionId = (name: string) => PERMISSIONS.find((p) => p.name === name)!.id;

/* ---------------- roles ---------------- */

type W = Partial<Record<PermissionCategory, number>>;
interface RoleSeed { name: string; scope: RoleScope; icon: RoleIcon; status: RoleStatus; users: number; perms: number; keys: number[]; w: W; created: number; updated: number; description: string }
const ROLE_SEEDS: RoleSeed[] = [
  { name: "HR-L&D Manager", scope: "Organization", icon: "crown", status: "Active", users: 6, perms: 48, keys: [1, 1, 1, 1, 1, 1], w: { Admin: 2, Learning: 3, Reporting: 2, Compliance: 1, Finance: 1, Content: 1, Other: 1 }, created: at(2022, 3, 1), updated: at(2025, 10, 10, 11), description: "Owns learning strategy, budgets and approvals across the organization." },
  { name: "Department Manager", scope: "Department", icon: "users", status: "Active", users: 48, perms: 32, keys: [1, 1, 1, 1, 0, 0], w: { Learning: 3, Reporting: 2, Admin: 1, Other: 1 }, created: at(2022, 3, 1), updated: at(2025, 9, 28, 15), description: "Manages learning, enrollments and reporting for one department." },
  { name: "Trainer", scope: "Department", icon: "cap", status: "Active", users: 72, perms: 28, keys: [0, 1, 0, 1, 0, 1], w: { Learning: 4, Content: 3, Reporting: 1 }, created: at(2022, 3, 1), updated: at(2025, 9, 15, 10), description: "Delivers sessions, builds courses and grades assessments." },
  { name: "Reviewer", scope: "Department", icon: "file", status: "Active", users: 36, perms: 20, keys: [0, 0, 1, 1, 0, 1], w: { Learning: 3, Reporting: 2, Content: 2 }, created: at(2022, 6, 12), updated: at(2025, 8, 30, 14), description: "Reviews submissions, enrollments and content before release." },
  { name: "Compliance Lead", scope: "Organization", icon: "shield", status: "Active", users: 4, perms: 38, keys: [0, 0, 0, 1, 0, 0], w: { Compliance: 5, Reporting: 2, Admin: 1, Learning: 1 }, created: at(2022, 9, 5), updated: at(2025, 9, 22, 9), description: "Runs compliance training, policy attestations and audits." },
  { name: "Learning Coordinator", scope: "Department", icon: "people", status: "Active", users: 58, perms: 26, keys: [0, 1, 1, 1, 0, 0], w: { Learning: 5, Reporting: 1, Other: 1 }, created: at(2023, 1, 16), updated: at(2025, 9, 12, 16), description: "Schedules sessions and manages learner enrollments." },
  { name: "Finance Approver", scope: "Organization", icon: "wallet", status: "Active", users: 8, perms: 22, keys: [1, 0, 0, 1, 1, 0], w: { Finance: 5, Reporting: 2, Admin: 1 }, created: at(2024, 11, 18), updated: at(2025, 8, 25, 12), description: "Approves training budgets, expenses and vendor invoices." },
  { name: "Content Moderator", scope: "Organization", icon: "cube", status: "Inactive", users: 10, perms: 24, keys: [0, 0, 0, 0, 0, 1], w: { Content: 5, Learning: 2, Other: 1 }, created: at(2025, 1, 20), updated: at(2025, 7, 18, 10), description: "Moderates community posts and published learning content." },
  { name: "System Administrator", scope: "Organization", icon: "gear", status: "Active", users: 3, perms: 64, keys: [1, 0, 0, 1, 0, 0], w: { Admin: 5, Other: 2, Compliance: 1, Reporting: 1, Finance: 1, Content: 1, Learning: 1 }, created: at(2022, 3, 1), updated: at(2025, 6, 30, 10), description: "Configures SSO, integrations, security and platform settings." },
  { name: "Team Lead", scope: "Department", icon: "flag", status: "Active", users: 120, perms: 18, keys: [0, 0, 1, 1, 0, 0], w: { Learning: 3, Reporting: 2, Other: 1 }, created: at(2023, 4, 3), updated: at(2025, 5, 20, 11), description: "Tracks team progress and approves team enrollments." },
  { name: "Report Viewer", scope: "Organization", icon: "chart", status: "Active", users: 40, perms: 12, keys: [0, 0, 0, 1, 0, 0], w: { Reporting: 5, Other: 1 }, created: at(2023, 8, 21), updated: at(2025, 4, 8, 15), description: "Read-only access to dashboards and scheduled reports." },
  { name: "Learner", scope: "Organization", icon: "book", status: "Active", users: 600, perms: 10, keys: [0, 0, 0, 0, 0, 0], w: { Learning: 4, Other: 2, Content: 1 }, created: at(2022, 3, 1), updated: at(2025, 3, 3, 10), description: "Default employee access to courses, plans and certificates." },
];
const KEY_IDS = KEY_PERMISSIONS.map((n) => permissionId(n));

function buildRolePermissions(): string[][] {
  const sets = ROLE_SEEDS.map((r) => {
    const set = new Set(KEY_IDS.filter((_, k) => r.keys[k]));
    const pool = PERMISSIONS.filter((p) => !KEY_IDS.includes(p.id) && (r.w[p.category] ?? 0) > 0);
    while (set.size < r.perms) {
      const total = pool.filter((p) => !set.has(p.id)).reduce((s, p) => s + r.w[p.category]!, 0);
      let x = rng() * total;
      for (const p of pool) {
        if (set.has(p.id)) continue;
        x -= r.w[p.category]!;
        if (x <= 0) { set.add(p.id); break; }
      }
    }
    return set;
  });
  // every permission is granted by at least one role: swap uncovered ones in for duplicates
  const covered = () => { const c = new Map<string, number>(); sets.forEach((s) => s.forEach((id) => c.set(id, (c.get(id) ?? 0) + 1))); return c; };
  for (const p of PERMISSIONS) {
    const c = covered();
    if (c.get(p.id)) continue;
    const order = ROLE_SEEDS.map((r, i) => ({ i, w: r.w[p.category] ?? 0 })).filter((x) => x.w > 0).sort((a, b) => b.w - a.w);
    for (const { i } of order) {
      const out = [...sets[i]].find((id) => !KEY_IDS.includes(id) && (c.get(id) ?? 0) >= 2 && PERMISSIONS.find((q) => q.id === id)!.category === p.category)
        ?? [...sets[i]].find((id) => !KEY_IDS.includes(id) && (c.get(id) ?? 0) >= 2);
      if (out) { sets[i].delete(out); sets[i].add(p.id); break; }
    }
  }
  return sets.map((s) => PERMISSIONS.filter((p) => s.has(p.id)).map((p) => p.id));
}
const ROLE_PERMS = buildRolePermissions();
const rid = (i: number) => `role-${i + 1}`;
const ROLE_INDEX = Object.fromEntries(ROLE_SEEDS.map((r, i) => [r.name, i]));

export const ACCESS_ROLES: AccessRole[] = ROLE_SEEDS.map((r, i) => ({
  id: rid(i), name: r.name, scope: r.scope, description: r.description, icon: r.icon, status: r.status, permissionIds: ROLE_PERMS[i], createdAt: r.created, updatedAt: r.updated,
}));

/* ---------------- people ---------------- */

const FIRST = ["Rafiq", "Nadia", "Imran", "Farzana", "Arif", "Shirin", "Kamal", "Tahmina", "Jamal", "Rumana", "Sabbir", "Lamia", "Hasan", "Sumaiya", "Omar", "Maliha", "Zahid", "Nabila", "Rashed", "Tania", "Daniel", "Emily", "Ryan", "Sophia", "Liam", "Olivia", "Noah", "Ava", "Ethan", "Mia", "Arjun", "Priya", "Rohan", "Ananya", "Vikram", "Meera", "Ali", "Hina", "Bilal", "Zara"];
const LAST = ["Hossain", "Rahman", "Chowdhury", "Ahmed", "Islam", "Karim", "Haque", "Sarker", "Akter", "Begum", "Miah", "Siddiqui", "Smith", "Johnson", "Brown", "Taylor", "Lee", "Martin", "Clark", "Patel", "Sharma", "Gupta", "Khan", "Malik", "Das", "Roy"];
const PINNED: [string, string][] = [
  ["Rahim Uddin", "Marketing"], ["Sarah Khan", "Sales"], ["Tanvir Ahmed", "Content"], ["Nusrat Jahan", "Finance"], ["Kevin Chen", "IT"],
  ["Ayesha Rahman", "Operations"], ["Mohammad Ali", "Engineering"], ["Fatima Noor", "Customer Success"], ["James Wilson", "Content"], ["Sadia Islam", "Legal & Compliance"],
];
export const ACCESS_PHOTOS: Record<string, string> = {
  "Rahim Uddin": "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80",
  "Sarah Khan": "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80",
  "Tanvir Ahmed": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
  "Nusrat Jahan": "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&auto=format&fit=crop&q=80",
  "Kevin Chen": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
};

const USER_COUNT = 860;
const names: [string, string][] = [...PINNED];
const used = new Set(names.map((n) => n[0]));
const DEPT_W = [7, 9, 4, 5, 8, 4, 10, 14, 9, 7, 3, 5];
const pickDept = () => { let x = rng() * DEPT_W.reduce((a, b) => a + b, 0); for (let i = 0; i < DEPT_W.length; i++) { x -= DEPT_W[i]; if (x <= 0) return ACCESS_DEPARTMENTS[i]; } return ACCESS_DEPARTMENTS[0]; };
while (names.length < USER_COUNT) {
  let n = `${FIRST[Math.floor(rng() * FIRST.length)]} ${LAST[Math.floor(rng() * LAST.length)]}`;
  if (used.has(n)) n = `${n} ${String.fromCharCode(65 + Math.floor(rng() * 26))}.`;
  if (used.has(n)) continue;
  used.add(n);
  names.push([n, pickDept()]);
}
const uidx = (i: number) => `usr-${i + 1}`;
const P = Object.fromEntries(PINNED.map(([n], i) => [n, i])); // pinned name -> user index

/* ---------------- assignments ---------------- */

const T = ACCESS_LAST_YEAR;
const learnerIdx = ROLE_INDEX["Learner"];
const order = shuffle(Array.from({ length: USER_COUNT - PINNED.length }, (_, k) => k + PINNED.length));
const A = [...PINNED.map((_, i) => i), ...order.slice(0, 600 - PINNED.length)]; // learners
const B = order.slice(600 - PINNED.length, 600 - PINNED.length + 142); // staff without the learner role
const members: Set<number>[] = ROLE_SEEDS.map(() => new Set<number>());
A.forEach((u) => members[learnerIdx].add(u));
const pin: [string, string][] = [["Ayesha Rahman", "Department Manager"], ["Mohammad Ali", "Trainer"], ["Fatima Noor", "Reviewer"], ["Sarah Khan", "Reviewer"], ["Sadia Islam", "Compliance Lead"], ["Kevin Chen", "Report Viewer"]];
pin.forEach(([u, r]) => members[ROLE_INDEX[r]].add(P[u]));
const learnerOnly = new Set(["Finance Approver", "Content Moderator"]);
const staffRoles = ROLE_SEEDS.map((r, i) => ({ r, i })).filter(({ r }) => r.name !== "Learner" && !learnerOnly.has(r.name));
for (const u of B) {
  const target = staffRoles.filter(({ r, i }) => members[i].size < r.users).sort((a, b) => (b.r.users - members[b.i].size) - (a.r.users - members[a.i].size))[0];
  members[target.i].add(u);
}
ROLE_SEEDS.forEach((r, i) => {
  if (i === learnerIdx) return;
  const pool = shuffle(learnerOnly.has(r.name) ? A.slice(PINNED.length) : [...A.slice(PINNED.length), ...B]);
  for (const u of pool) { if (members[i].size >= r.users) break; members[i].add(u); }
});
const union = new Set<number>(members.flatMap((s) => [...s]));
const late = new Set(shuffle([...union].filter((u) => u >= PINNED.length)).slice(0, 79));

const assignments: RoleAssignment[] = [];
let an = 0;
const pinnedAt: Record<string, number> = {
  "Ayesha Rahman|Department Manager": ACCESS_NOW - 3 * HOUR_MS, "Mohammad Ali|Trainer": ACCESS_NOW - 26 * HOUR_MS, "Fatima Noor|Reviewer": ACCESS_NOW - 28 * HOUR_MS,
  "Sarah Khan|Reviewer": ACCESS_NOW - 5 * HOUR_MS, "Sadia Islam|Compliance Lead": ACCESS_NOW - 3 * DAY_MS - 2 * HOUR_MS, "Kevin Chen|Report Viewer": ACCESS_NOW - 2 * DAY_MS - HOUR_MS,
};
const accessSince = new Map<number, number>();
for (const u of union) accessSince.set(u, late.has(u) ? between(T + 3 * DAY_MS, ACCESS_NOW - 6 * DAY_MS) : between(at(2022, 4, 1), T - 20 * DAY_MS));
for (const u of union) {
  const roles = members.map((s, i) => (s.has(u) ? i : -1)).filter((i) => i >= 0);
  const since = accessSince.get(u)!;
  // the first role a user got must exist by then
  const first = roles.find((i) => i === learnerIdx) ?? roles.find((i) => ROLE_SEEDS[i].created <= since) ?? roles[0];
  roles.forEach((i) => {
    const key = `${names[u][0]}|${ROLE_SEEDS[i].name}`;
    const created = ROLE_SEEDS[i].created;
    let when = pinnedAt[key] ?? (i === first ? Math.max(since, created + DAY_MS) : between(Math.max(since, created + DAY_MS), ACCESS_NOW - 4 * DAY_MS));
    if (!pinnedAt[key] && late.has(u)) when = Math.max(when, since);
    assignments.push({ id: `ra-${++an}`, userId: uidx(u), roleId: rid(i), assignedAt: when, removedAt: null });
  });
}
// role moves behind the "Recent Role Changes"
assignments.push({ id: `ra-${++an}`, userId: uidx(P["Ayesha Rahman"]), roleId: rid(ROLE_INDEX["Team Lead"]), assignedAt: at(2023, 6, 5), removedAt: ACCESS_NOW - 3 * HOUR_MS });
assignments.push({ id: `ra-${++an}`, userId: uidx(P["Fatima Noor"]), roleId: rid(ROLE_INDEX["Learning Coordinator"]), assignedAt: at(2024, 2, 12), removedAt: ACCESS_NOW - 28 * HOUR_MS });
assignments.push({ id: `ra-${++an}`, userId: uidx(P["James Wilson"]), roleId: rid(ROLE_INDEX["Content Moderator"]), assignedAt: at(2025, 2, 3), removedAt: ACCESS_NOW - 2 * DAY_MS - 3 * HOUR_MS });
export const ROLE_ASSIGNMENTS: RoleAssignment[] = assignments;

/* ---------------- SSO and access reviews ---------------- */

const atT = [...union].filter((u) => !late.has(u));
const ssoThen = new Set(shuffle(atT).slice(0, 484));
const ssoLater = new Set(shuffle([...union].filter((u) => !ssoThen.has(u))).slice(0, 620 - 484));
const compliantNow = new Set(shuffle([...union]).slice(0, 727));
const compliantThen = new Set(shuffle(atT).slice(0, 637));

export const ACCESS_USERS: AccessUser[] = names.map(([name, department], u) => {
  const reviews: number[] = [];
  if (union.has(u)) {
    if (!late.has(u)) reviews.push(compliantThen.has(u) ? between(T - 170 * DAY_MS, T - DAY_MS) : between(T - 330 * DAY_MS, T - 200 * DAY_MS));
    if (compliantNow.has(u)) reviews.push(between(Math.max(accessSince.get(u)!, ACCESS_NOW - 170 * DAY_MS), ACCESS_NOW - DAY_MS));
  }
  return {
    id: uidx(u), name, department, email: `${name.toLowerCase().replace(/[^a-z]+/g, ".").replace(/\.+$/, "")}@acme.com`,
    ssoEnabledAt: ssoThen.has(u) ? between(at(2023, 1, 10), T - DAY_MS) : ssoLater.has(u) ? between(T + DAY_MS, ACCESS_NOW - DAY_MS) : null,
    accessReviews: reviews.sort((a, b) => a - b),
  };
});

/* ---------------- access requests ---------------- */

const REASONS = ["Needs to approve team enrollments", "Taking over coordination for the department", "Running quarterly compliance training", "Covering for a colleague on leave", "New responsibilities after promotion", "Needs report access for planning"];
const REQUESTABLE = ["Learning Coordinator", "Reviewer", "Trainer", "Report Viewer", "Team Lead", "Department Manager", "Finance Approver", "Compliance Lead"];
const requests: AccessRequest[] = [];
let rq = 0;
const req = (u: number, role: string, requestedAt: number, status: RequestStatus, decidedAt: number | null, note: string | null = null) =>
  requests.push({ id: `ar-${++rq}`, userId: uidx(u), roleId: rid(ROLE_INDEX[role]), reason: REASONS[Math.floor(rng() * REASONS.length)], requestedAt, status, decidedAt, decidedBy: decidedAt ? "HR-L&D Manager" : null, note });
req(P["Rahim Uddin"], "Learning Coordinator", ACCESS_NOW - 2 * HOUR_MS, "Pending", null);
req(P["Sarah Khan"], "Reviewer", ACCESS_NOW - 6 * HOUR_MS, "Approved", ACCESS_NOW - 5 * HOUR_MS);
req(P["Tanvir Ahmed"], "Trainer", ACCESS_NOW - 25 * HOUR_MS, "Pending", null);
req(P["Nusrat Jahan"], "Finance Approver", ACCESS_NOW - 30 * HOUR_MS, "Denied", ACCESS_NOW - 27 * HOUR_MS, "Finance approvals are limited to budget owners");
req(P["Kevin Chen"], "Report Viewer", ACCESS_NOW - 2 * DAY_MS - 4 * HOUR_MS, "Approved", ACCESS_NOW - 2 * DAY_MS - HOUR_MS);
const someone = () => Math.floor(rng() * (USER_COUNT - PINNED.length)) + PINNED.length;
const role = () => REQUESTABLE[Math.floor(rng() * REQUESTABLE.length)];
for (let k = 0; k < 16; k++) req(someone(), role(), between(ACCESS_NOW - 20 * DAY_MS, ACCESS_NOW - 3 * DAY_MS), "Pending", null);
for (let k = 0; k < 12; k++) { const t = between(T - 25 * DAY_MS, T - DAY_MS); req(someone(), role(), t, rng() < 0.75 ? "Approved" : "Denied", between(T + DAY_MS, T + 20 * DAY_MS)); }
for (let k = 0; k < 14; k++) { const t = between(T - 200 * DAY_MS, T - 40 * DAY_MS); req(someone(), role(), t, rng() < 0.75 ? "Approved" : "Denied", t + between(DAY_MS, 7 * DAY_MS)); }
for (let k = 0; k < 44; k++) { const t = between(T + 2 * DAY_MS, ACCESS_NOW - 4 * DAY_MS); req(someone(), role(), t, rng() < 0.78 ? "Approved" : "Denied", Math.min(t + between(HOUR_MS * 4, 6 * DAY_MS), ACCESS_NOW - 3 * DAY_MS)); }
requests.forEach((r) => { if (r.status === "Denied" && !r.note) r.note = "Not required for current responsibilities"; });
export const ACCESS_REQUESTS: AccessRequest[] = requests.sort((a, b) => b.requestedAt - a.requestedAt);

/* ---------------- change log ---------------- */

const changes: RoleChange[] = [
  { id: "rc-1", userId: uidx(P["Ayesha Rahman"]), roleId: rid(ROLE_INDEX["Department Manager"]), text: "Role updated to Department Manager", kind: "updated", at: ACCESS_NOW - 3 * HOUR_MS },
  { id: "rc-2", userId: uidx(P["Mohammad Ali"]), roleId: rid(ROLE_INDEX["Trainer"]), text: "Added to Trainer role", kind: "added", at: ACCESS_NOW - 26 * HOUR_MS },
  { id: "rc-3", userId: uidx(P["Fatima Noor"]), roleId: rid(ROLE_INDEX["Reviewer"]), text: "Role updated to Reviewer", kind: "updated", at: ACCESS_NOW - 28 * HOUR_MS },
  { id: "rc-4", userId: uidx(P["James Wilson"]), roleId: rid(ROLE_INDEX["Content Moderator"]), text: "Removed from Content Moderator", kind: "removed", at: ACCESS_NOW - 2 * DAY_MS - 3 * HOUR_MS },
  { id: "rc-5", userId: uidx(P["Sadia Islam"]), roleId: rid(ROLE_INDEX["Compliance Lead"]), text: "Added to Compliance Lead", kind: "added", at: ACCESS_NOW - 3 * DAY_MS - 2 * HOUR_MS },
];
let cn = changes.length;
const pinnedUsers = new Set(Object.values(P).map(uidx));
for (const a of assignments) {
  if (a.removedAt || pinnedUsers.has(a.userId) || a.assignedAt < ACCESS_NOW - 45 * DAY_MS || a.roleId === rid(learnerIdx)) continue;
  changes.push({ id: `rc-${++cn}`, userId: a.userId, roleId: a.roleId, text: `Added to ${ROLE_SEEDS[Number(a.roleId.split("-")[1]) - 1].name} role`, kind: "added", at: a.assignedAt });
}
ACCESS_ROLES.forEach((r) => changes.push({ id: `rc-${++cn}`, userId: null, roleId: r.id, text: `${r.name} permissions updated`, kind: "permission", at: r.updatedAt }));
export const ROLE_CHANGES: RoleChange[] = changes.sort((a, b) => b.at - a.at);

/* ---------------- custom permission groups ---------------- */

const byCat = (c: PermissionCategory, n: number) => PERMISSIONS.filter((p) => p.category === c).slice(0, n).map((p) => p.id);
const group = (k: number, name: string, description: string, perms: string[], roles: string[], createdAt: number): PermissionGroup => ({ id: `pg-${k}`, name, description, permissionIds: perms, roleIds: roles.map((r) => rid(ROLE_INDEX[r])), createdAt });
export const PERMISSION_GROUPS: PermissionGroup[] = [
  group(1, "Learning Admins Pack", "Full control of courses, plans and enrollments", byCat("Learning", 18), ["HR-L&D Manager", "Learning Coordinator"], at(2023, 2, 6)),
  group(2, "Compliance Essentials", "Policies, attestations and audit exports", byCat("Compliance", 12), ["Compliance Lead", "HR-L&D Manager"], at(2023, 5, 15)),
  group(3, "Reporting Read-only", "View and export dashboards", byCat("Reporting", 8), ["Report Viewer", "Department Manager", "Team Lead"], at(2023, 8, 21)),
  group(4, "Budget Controls", "Budgets, expenses and invoice approvals", byCat("Finance", 10), ["Finance Approver", "HR-L&D Manager"], at(2024, 1, 22)),
  group(5, "Content Publishing", "Upload, edit and publish content", byCat("Content", 8), ["Trainer", "Content Moderator"], at(2024, 3, 11)),
  group(6, "Enrollment Approvals", "Approve and assign enrollments", [permissionId("Approve Enrollments"), ...byCat("Learning", 24).slice(14, 20)], ["Team Lead", "Reviewer", "Department Manager"], at(2024, 6, 3)),
  group(7, "Department Insights", "Department-level analytics", byCat("Reporting", 14).slice(6), ["Department Manager"], at(2025, 2, 17)),
  group(8, "SSO & Security Admin", "Identity, SSO and audit log", byCat("Admin", 31).slice(18), ["System Administrator"], at(2025, 6, 9)),
];
