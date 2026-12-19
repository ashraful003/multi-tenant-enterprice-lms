/**
 * Organization Admin — Screen 18 (Career Development Paths).
 *
 * Paths, the employees mapped to them (one record per employee, one per path assignment), critical roles with
 * their successors, and an update log. KPIs, distribution, succession readiness, the progress trend and the
 * directory are all computed from these, so the department / status / type filters reach every widget.
 */

export type PathStatus = "Active" | "In Progress" | "Planning" | "On Hold";
export type PathType = "Leadership" | "Technical" | "Operations" | "Sales" | "Support" | "Other";
export type CareerUpdateKind = "updated" | "assigned" | "ready" | "created" | "status" | "succession";

export interface CareerPath {
  id: string;
  name: string;
  department: string;
  targetRole: string;
  type: PathType;
  status: PathStatus;
  prevStatus: PathStatus | null;
  createdAt: number;
  /** percentage points vs today, Aug → Dec (trend chart) */
  completionDelta: number[];
}

export interface MappedEmployee {
  id: string;
  name: string;
  department: string;
  /** ISO date of the first path assignment */
  mappedOn: string;
  /** reached the final stage of a path */
  lateStageOn: string | null;
  promotionReadyOn: string | null;
}

export interface PathAssignment {
  id: string;
  employeeId: string;
  pathId: string;
  progress: number;
  assignedOn: string;
}

export interface CriticalRole {
  id: string;
  role: string;
  department: string;
  readiness: number | null;
  prevReadiness: number | null;
  successors: string[];
  prevCovered: boolean;
}

export interface CareerUpdate {
  id: string;
  person: string;
  text: string;
  detail: string;
  kind: CareerUpdateKind;
  pathId: string | null;
  department: string;
  at: number;
}

export const CAREER_NOW = new Date(2025, 0, 28, 15, 0).getTime();
export const TODAY_ISO = "2025-01-28";
export const MONTH_AGO_ISO = "2024-12-29";
export const DAY_MS = 24 * 3600_000;
export const ELIGIBLE_EMPLOYEES = 832;
export const PATH_STATUSES: PathStatus[] = ["Active", "In Progress", "Planning", "On Hold"];
export const PATH_TYPES: PathType[] = ["Leadership", "Technical", "Operations", "Sales", "Support", "Other"];
export const LIVE_STATUSES: PathStatus[] = ["Active", "In Progress"];
export const TREND_MONTHS = [
  { label: "Aug", end: "2024-08-31" }, { label: "Sep", end: "2024-09-30" }, { label: "Oct", end: "2024-10-31" },
  { label: "Nov", end: "2024-11-30" }, { label: "Dec", end: "2024-12-31" }, { label: "Jan", end: TODAY_ISO },
];
export const SHORT_DEPT: Record<string, string> = {
  "Sales & Business Dev.": "Sales",
  "Finance & Accounting": "Finance",
  "Product & Engineering": "Product",
  "Data & Analytics": "Data",
  "Legal & Compliance": "Legal",
};

/* [name, department, target role, type, status, prevStatus, assigned, completion %, days since created] — first ten match the design */
type Row = [string, string, string, PathType, PathStatus, PathStatus | null, number, number, number];
const ROWS: Row[] = [
  ["Technical Leadership", "Engineering", "Engineering Manager", "Leadership", "Active", "Active", 124, 78, 420],
  ["Data Science Track", "Data & Analytics", "Senior Data Scientist", "Technical", "Active", "Active", 86, 65, 380],
  ["Sales Leadership", "Sales & Business Dev.", "Sales Director", "Sales", "Active", "Active", 102, 71, 400],
  ["Operations Management", "Operations", "Operations Manager", "Operations", "In Progress", "In Progress", 64, 52, 210],
  ["People Management", "Human Resources", "HR Business Partner", "Leadership", "Active", "Active", 58, 69, 360],
  ["Finance Leadership", "Finance & Accounting", "Finance Manager", "Leadership", "In Progress", "In Progress", 46, 48, 190],
  ["Customer Success", "Customer Support", "Customer Success Lead", "Support", "Active", "Active", 72, 61, 300],
  ["Product Management", "Product & Engineering", "Product Manager", "Technical", "In Progress", "In Progress", 69, 55, 240],
  ["Marketing Leadership", "Marketing", "Marketing Manager", "Leadership", "Active", "Active", 51, 67, 330],
  ["General Management", "Leadership", "Director", "Leadership", "Planning", "Planning", 36, 44, 150],
  ["Executive Leadership Program", "Leadership", "VP / Executive", "Leadership", "Active", "Active", 28, 82, 450],
  ["First-time Manager", "Operations", "Team Lead", "Leadership", "Active", "Active", 44, 80, 280],
  ["Software Engineering Ladder", "Engineering", "Staff Engineer", "Technical", "Active", "Active", 92, 84, 500],
  ["Cloud & DevOps Track", "Engineering", "Cloud Architect", "Technical", "In Progress", null, 30, 40, 24],
  ["Cybersecurity Specialist", "Engineering", "Security Engineer", "Technical", "Planning", null, 0, 0, 12],
  ["UX Design Career Path", "Product & Engineering", "Design Lead", "Technical", "Active", "Active", 26, 86, 260],
  ["Account Management", "Sales & Business Dev.", "Key Account Manager", "Sales", "Active", "Active", 38, 80, 310],
  ["Sales Development", "Sales & Business Dev.", "Sales Manager", "Sales", "In Progress", null, 24, 38, 20],
  ["Supply Chain Management", "Operations", "Supply Chain Manager", "Operations", "Active", "Active", 33, 79, 270],
  ["Quality & Process Excellence", "Operations", "Quality Manager", "Operations", "Planning", "Planning", 0, 0, 90],
  ["Facilities & Safety Lead", "Operations", "Facilities Manager", "Operations", "On Hold", "Active", 12, 70, 200],
  ["Technical Support Ladder", "Customer Support", "Support Team Lead", "Support", "Active", null, 40, 85, 26],
  ["L&D Specialist", "Human Resources", "L&D Manager", "Other", "Planning", null, 0, 0, 8],
  ["Legal & Compliance Track", "Legal & Compliance", "Compliance Manager", "Other", "On Hold", "On Hold", 8, 72, 160],
];
export const CAREER_DEPARTMENTS = [...new Set(ROWS.map((r) => r[1]))].sort();
const COMPLETION_DELTA = [-20, -15, -11, -7, -4];

/* month-end targets for the trend: employees mapped, in the final stage, promotion-ready */
const MAPPED_BY = [458, 483, 516, 549, 578, 682];
const LATE_BY = [140, 152, 166, 180, 194, 209];
const READY_BY = [38, 45, 52, 60, 68, 96];

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const isoOf = (ms: number) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const msOf = (iso: string) => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d, 12).getTime(); };
/** a day inside (from, to] */
const between = (rnd: () => number, from: string, to: string) => isoOf(msOf(from) + Math.ceil(rnd() * Math.max(1, (msOf(to) - msOf(from)) / DAY_MS)) * DAY_MS);

const FIRST = ["Aarav", "Abir", "Adnan", "Aisha", "Alex", "Alina", "Amir", "Ana", "Anika", "Arif", "Asif", "Ben", "Carla", "Chloe", "Daniela", "Dev", "Diego", "Elena", "Emma", "Ethan", "Farah", "Fiona", "Grace", "Hana", "Hasan", "Ian", "Imran", "Isha", "Ivy", "Jamal", "Jin", "Joy", "Kabir", "Kamal", "Karim", "Laila", "Leo", "Lina", "Lucas", "Maya", "Mehedi", "Mina", "Nabil", "Nadia", "Noah", "Nora", "Omar", "Priyanka", "Rafi", "Rahul", "Rania", "Ravi", "Rina", "Rohan", "Ruby", "Sadia", "Samir", "Sara", "Shuvo", "Sofia", "Sumi", "Tahmid", "Tara", "Tomas", "Yara", "Yusuf", "Zain", "Zara"];
const LAST = ["Ahmed", "Akter", "Ali", "Begum", "Bose", "Chen", "Chowdhury", "Das", "Dutta", "Garcia", "Gomez", "Haque", "Hossain", "Islam", "Jahan", "Kabir", "Karim", "Khan", "Kim", "Lopez", "Malik", "Mitra", "Molla", "Nguyen", "Park", "Patel", "Rahman", "Roy", "Saha", "Sarkar", "Sen", "Singh", "Smith", "Sultana", "Talukder", "Wong"];

function build() {
  const rnd = mulberry32(1818);
  const paths: CareerPath[] = ROWS.map(([name, department, targetRole, type, status, prevStatus, , , days], i) => ({
    id: `cp-${i + 1}`, name, department, targetRole, type, status, prevStatus, createdAt: CAREER_NOW - days * DAY_MS, completionDelta: COMPLETION_DELTA,
  }));

  /* employees and their first-mapping dates, hitting the month-end totals */
  const names = new Set<string>();
  const newName = () => { let n: string; do n = `${FIRST[Math.floor(rnd() * FIRST.length)]} ${LAST[Math.floor(rnd() * LAST.length)]}`; while (names.has(n)); names.add(n); return n; };
  const bounds = ["2024-03-01", ...TREND_MONTHS.map((m) => m.end)];
  const mappedOn: string[] = [];
  MAPPED_BY.forEach((target, k) => {
    const prior = k ? MAPPED_BY[k - 1] : 0;
    const to = k === 4 ? MONTH_AGO_ISO : bounds[k + 1];
    const from = k === 5 ? MONTH_AGO_ISO : bounds[k];
    for (let n = prior; n < target; n++) mappedOn.push(between(rnd, k === 0 ? "2024-03-01" : from, to));
  });

  /* one slot per path assignment; each employee's first slot is a path that already existed on their mapping date */
  const slots = paths.flatMap((p, i) => Array.from({ length: ROWS[i][6] }, () => p));
  for (let k = slots.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [slots[k], slots[j]] = [slots[j], slots[k]]; }
  const order = mappedOn.map((d, i) => ({ d, i })).sort((a, b) => b.d.localeCompare(a.d)); // newest first get the newest paths
  const pathDate = (p: CareerPath) => isoOf(p.createdAt);
  const used = new Array(slots.length).fill(false);
  const employees: MappedEmployee[] = [];
  const assignments: PathAssignment[] = [];
  const onPath = new Map<string, Set<string>>();
  for (const { d, i } of order) {
    let k = slots.findIndex((p, s) => !used[s] && pathDate(p) <= d && msOf(pathDate(p)) > CAREER_NOW - 40 * DAY_MS);
    if (k < 0) k = slots.findIndex((p, s) => !used[s] && pathDate(p) <= d);
    used[k] = true;
    const emp: MappedEmployee = { id: `me-${i + 1}`, name: newName(), department: slots[k].department, mappedOn: d, lateStageOn: null, promotionReadyOn: null };
    employees.push(emp);
    onPath.set(emp.id, new Set([slots[k].id]));
    assignments.push({ id: `pa-${assignments.length + 1}`, employeeId: emp.id, pathId: slots[k].id, progress: 0, assignedOn: d });
  }
  slots.forEach((p, s) => {
    if (used[s]) return;
    let e: MappedEmployee;
    let guard = 0;
    do e = employees[Math.floor(rnd() * employees.length)]; while ((onPath.get(e.id)!.has(p.id) || (guard < 200 && e.mappedOn > TODAY_ISO)) && guard++ < 400);
    onPath.get(e.id)!.add(p.id);
    const from = [e.mappedOn, pathDate(p)].sort()[1];
    assignments.push({ id: `pa-${assignments.length + 1}`, employeeId: e.id, pathId: p.id, progress: 0, assignedOn: from >= TODAY_ISO ? TODAY_ISO : between(rnd, from, TODAY_ISO) });
  });

  /* progress: spread around each path's completion and corrected to the exact mean */
  paths.forEach((p, i) => {
    const list = assignments.filter((a) => a.pathId === p.id);
    if (!list.length) return;
    const target = ROWS[i][7];
    list.forEach((a) => (a.progress = Math.max(0, Math.min(100, Math.round(target + (rnd() - 0.5) * 50)))));
    let diff = target * list.length - list.reduce((s, a) => s + a.progress, 0);
    for (let guard = 0; diff !== 0 && guard < 20000; guard++) {
      const a = list[Math.floor(rnd() * list.length)];
      if (diff > 0 && a.progress < 100) { a.progress++; diff--; } else if (diff < 0 && a.progress > 0) { a.progress--; diff++; }
    }
  });

  /* final stage and promotion readiness, picked from the furthest-along employees */
  const best = new Map<string, number>();
  assignments.forEach((a) => best.set(a.employeeId, Math.max(best.get(a.employeeId) ?? 0, a.progress)));
  const ranked = [...employees].sort((a, b) => (best.get(b.id)! - best.get(a.id)!) || a.mappedOn.localeCompare(b.mappedOn));
  const late = ranked.filter((e) => e.mappedOn <= "2024-12-31").slice(0, LATE_BY[4]).concat(ranked.filter((e) => e.mappedOn > "2024-12-31").slice(0, LATE_BY[5] - LATE_BY[4]));
  const stage = (list: MappedEmployee[], targets: number[], key: "lateStageOn" | "promotionReadyOn") => {
    let n = 0;
    targets.forEach((target, k) => {
      const from = k === 0 ? "2024-04-01" : TREND_MONTHS[k - 1].end;
      const to = k === 4 && key === "promotionReadyOn" ? MONTH_AGO_ISO : TREND_MONTHS[k].end;
      for (; n < target; n++) {
        const e = list[n];
        const start = [e.mappedOn, k === 5 && key === "promotionReadyOn" ? MONTH_AGO_ISO : from].sort()[1];
        e[key] = start >= to ? to : between(rnd, start, to);
        if (key === "promotionReadyOn" && e.lateStageOn && e[key]! < e.lateStageOn) e[key] = e.lateStageOn;
      }
    });
  };
  late.sort((a, b) => a.mappedOn.localeCompare(b.mappedOn));
  stage(late, LATE_BY, "lateStageOn");
  const ready = [...late].sort((a, b) => a.lateStageOn!.localeCompare(b.lateStageOn!));
  stage(ready, READY_BY, "promotionReadyOn");

  return { paths, employees: employees.sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true })), assignments };
}

const BUILT = build();
export const CAREER_PATHS: CareerPath[] = BUILT.paths;
export const MAPPED_EMPLOYEES: MappedEmployee[] = BUILT.employees;
export const PATH_ASSIGNMENTS: PathAssignment[] = BUILT.assignments;

type RoleRow = [string, string, number | null, number | null, string[], boolean];
const ROLES: RoleRow[] = [
  ["Chief Technology Officer", "Engineering", 78, 69, ["Rohan Das", "Nadia Islam"], true],
  ["Head of Sales", "Sales & Business Dev.", 62, 55, ["Tanvir Ahmed"], true],
  ["Operations Director", "Operations", 48, 42, ["Meher Afroz"], true],
  ["Finance Director", "Finance & Accounting", 71, 64, ["Aminul Hasan", "Sumi Akter"], true],
  ["CHRO", "Human Resources", 56, 49, ["Sarah Khan"], true],
  ["VP Product", "Product & Engineering", 82, 74, ["Imran Hossain", "Lina Chowdhury"], true],
  ["Head of Data", "Data & Analytics", 80, null, ["Priya Sharma"], false],
  ["Head of Customer Success", "Customer Support", 75, 68, ["Fatima Ali"], true],
  ["Chief Marketing Officer", "Marketing", 74, 66, ["Ayesha Khan", "Omar Faruk"], true],
  ["Engineering Director", "Engineering", 85, 77, ["David Wilson", "Kenji Tanaka"], true],
  ["Regional Sales Director", "Sales & Business Dev.", 70, null, ["Michael Chen"], false],
  ["Supply Chain Director", "Operations", 66, 58, ["Robert Kim"], true],
  ["Financial Controller", "Finance & Accounting", 79, 71, ["Maria Garcia"], true],
  ["Head of Talent", "Human Resources", 81, 74, ["Sophie Martin"], true],
  ["General Counsel", "Legal & Compliance", 73, null, ["Daniel Park"], false],
  ["Chief Operating Officer", "Leadership", null, null, [], false],
  ["Chief Information Security Officer", "Engineering", null, null, [], false],
  ["Head of Facilities", "Operations", null, null, [], false],
];
export const CRITICAL_ROLES: CriticalRole[] = ROLES.map(([role, department, readiness, prevReadiness, successors, prevCovered], i) => ({ id: `cr-${i + 1}`, role, department, readiness, prevReadiness, successors, prevCovered }));

export const PEOPLE_PHOTOS: Record<string, string> = {
  "Ayesha Khan": "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&auto=format&fit=crop&q=80",
  "Michael Chen": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
  "Priya Sharma": "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80",
  "David Wilson": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
  "Sarah Ahmed": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
};

const at = (d: number, h: number, m: number) => new Date(2025, 0, d, h, m).getTime();
export const CAREER_UPDATES: CareerUpdate[] = [
  { id: "cu-1", person: "Ayesha Khan", text: "updated Technical", detail: "Leadership path", kind: "updated", pathId: "cp-1", department: "Engineering", at: at(28, 13, 0) },
  { id: "cu-2", person: "Michael Chen", text: "added 12 employees", detail: "to Data Science Track", kind: "assigned", pathId: "cp-2", department: "Data & Analytics", at: at(28, 10, 0) },
  { id: "cu-3", person: "Priya Sharma", text: "marked 8 employees", detail: "as promotion ready", kind: "ready", pathId: "cp-3", department: "Sales & Business Dev.", at: at(28, 7, 0) },
  { id: "cu-4", person: "David Wilson", text: "updated Operations", detail: "Management path", kind: "updated", pathId: "cp-4", department: "Operations", at: at(27, 14, 0) },
  { id: "cu-5", person: "Sarah Ahmed", text: "created a new path", detail: "for Customer Success", kind: "created", pathId: "cp-22", department: "Customer Support", at: at(27, 11, 0) },
  { id: "cu-6", person: "Sarah Khan", text: "nominated a successor", detail: "for CHRO", kind: "succession", pathId: null, department: "Human Resources", at: at(26, 15, 30) },
  { id: "cu-7", person: "Rohan Das", text: "activated Sales Development", detail: "for 24 employees", kind: "status", pathId: "cp-18", department: "Sales & Business Dev.", at: at(25, 10, 15) },
  { id: "cu-8", person: "Meher Afroz", text: "launched Cloud & DevOps Track", detail: "in Engineering", kind: "created", pathId: "cp-14", department: "Engineering", at: at(24, 9, 0) },
];
