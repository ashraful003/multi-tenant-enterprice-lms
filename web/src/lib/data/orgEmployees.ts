// Organization Admin / HR-L&D — Screen 2 (Employees).
// Seed data for the local server store (see lib/server/platformSeeds.ts).
// 860 employees generated deterministically; the first ten match the design.

export type EmployeeRole = "Employee" | "Manager" | "HR Admin";
export type EmployeeStatus = "Active" | "Invited" | "Inactive" | "Deactivated" | "On Leave";
export type OnboardingState = "Completed" | "In progress" | "Not started";

export interface OrgEmployee {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  department: string;
  role: EmployeeRole;
  learningPlans: number;
  status: EmployeeStatus;
  /** epoch ms of the last learning activity */
  lastActiveAt: number;
  lastActivity: string;
  /** epoch ms the employee joined */
  joinedAt: number;
  onboarding: OnboardingState;
  avatarUrl?: string | null;
}

export interface OrgInvitation {
  id: string;
  name: string;
  email: string;
  department: string;
  kind: "Invitation sent" | "Account activated";
  status: "Pending" | "Approved";
  /** epoch ms */
  at: number;
}

/** The dataset's "now" — same anchor as the Organization Dashboard. */
export const ORG_NOW = new Date(2024, 5, 18, 12, 0).getTime();
export const DAY_MS = 24 * 3600_000;

export const EMPLOYEE_DEPARTMENTS = [
  "Data & Analytics",
  "Leadership",
  "Information Security",
  "Product",
  "Design",
  "Engineering",
  "Human Resources",
  "Finance",
  "Customer Success",
  "Sales & Marketing",
  "Operations",
  "Legal & Compliance",
];

const DESIGN_ROWS: [string, string, string, EmployeeRole, number, EmployeeStatus, number, string][] = [
  ["Aisha Rahman", "aisha.rahman@acme.com", "Data & Analytics", "Employee", 3, "Active", 2, "Completed a course"],
  ["Michael Tan", "michael.tan@acme.com", "Leadership", "Manager", 5, "Active", 4, "Viewed learning plan"],
  ["Priya Sharma", "priya.sharma@acme.com", "Information Security", "Employee", 2, "Active", 6, "Passed assessment"],
  ["James Wilson", "james.wilson@acme.com", "Product", "Employee", 4, "Active", 8, "Downloaded certificate"],
  ["Fatima Noor", "fatima.noor@acme.com", "Design", "Employee", 1, "Active", 24, "Enrolled in a course"],
  ["Daniel Kim", "daniel.kim@acme.com", "Engineering", "Manager", 6, "Active", 26, "Completed a course"],
  ["Sara Ali", "sara.ali@acme.com", "Human Resources", "Employee", 2, "Active", 48, "Viewed learning plan"],
  ["Rahul Mehta", "rahul.mehta@acme.com", "Finance", "Employee", 3, "Invited", 72, "Invitation sent"],
  ["Anita Desai", "anita.desai@acme.com", "Customer Success", "Manager", 4, "Active", 74, "Passed assessment"],
  ["Kevin Pereira", "kevin.pereira@acme.com", "Sales & Marketing", "Employee", 1, "Inactive", 168, "Logged in"],
];

const FIRST = ["Ayesha", "Omar", "Nadia", "Tanvir", "Lina", "Rafiq", "Sofia", "Hasan", "Maya", "Imran", "Zara", "Arif", "Elena", "Karim", "Ruby", "Samir", "Tara", "Yusuf", "Mina", "Jamal", "Leila", "Noah", "Ivy", "Ravi", "Hana", "Adnan", "Clara", "Faisal", "Grace", "Joy"];
const LAST = ["Hossain", "Chowdhury", "Islam", "Akter", "Khan", "Das", "Roy", "Park", "Lopez", "Chen", "Ahmed", "Sultana", "Gomez", "Patel", "Singh", "Begum", "Karim", "Nguyen", "Smith", "Sarkar"];
const ACTIVITIES = ["Completed a course", "Viewed learning plan", "Passed assessment", "Downloaded certificate", "Enrolled in a course", "Joined a live session", "Started a module"];

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** status quota: 650 active, 48 invited, 30 inactive, 30 deactivated, 102 on leave */
const QUOTA: [EmployeeStatus, number][] = [["Active", 650], ["Invited", 48], ["Inactive", 30], ["Deactivated", 30], ["On Leave", 102]];
/** joined this month (Jun 2024) per week: 4, 7, 6, 7 → 24 new employees */
const NEW_PER_WEEK = [4, 7, 6, 7];
const WEEK_START = [new Date(2024, 5, 1), new Date(2024, 5, 8), new Date(2024, 5, 15), new Date(2024, 5, 22)].map((d) => d.getTime());

function generate(): OrgEmployee[] {
  const rnd = mulberry32(860);
  const remaining = new Map(QUOTA);
  const take = (s: EmployeeStatus) => remaining.set(s, (remaining.get(s) ?? 0) - 1);
  const out: OrgEmployee[] = [];
  const used = new Set<string>();
  let managers = 0;

  DESIGN_ROWS.forEach(([name, email, department, role, plans, status, hoursAgo, activity], i) => {
    take(status);
    if (role === "Manager") managers++;
    used.add(email);
    out.push({
      id: `emp-${i + 1}`,
      employeeId: `EMP-${String(1001 + i)}`,
      name,
      email,
      department,
      role,
      learningPlans: plans,
      status,
      lastActiveAt: ORG_NOW - hoursAgo * 3600_000,
      lastActivity: activity,
      joinedAt: new Date(2021 + (i % 3), (i * 3) % 12, 5 + i).getTime(),
      onboarding: "Completed",
    });
  });

  // statuses still to hand out, in random order
  const pool: EmployeeStatus[] = [];
  for (const [s, n] of remaining) for (let i = 0; i < n; i++) pool.push(s);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  // the 24 newest employees (joined this month) are the last ones generated
  const newJoiners: number[] = [];
  NEW_PER_WEEK.forEach((n, w) => {
    for (let k = 0; k < n; k++) newJoiners.push(w);
  });
  const total = 860;
  const firstNew = total - newJoiners.length;
  // onboarding of new joiners: 18 completed, 4 in progress, 2 not started
  const onboardingPlan: OnboardingState[] = [...Array(18).fill("Completed"), ...Array(4).fill("In progress"), ...Array(2).fill("Not started")];

  for (let i = DESIGN_ROWS.length; i < total; i++) {
    let name = "";
    let email = "";
    do {
      name = `${FIRST[Math.floor(rnd() * FIRST.length)]} ${LAST[Math.floor(rnd() * LAST.length)]}`;
      email = `${name.toLowerCase().replace(/\s+/g, ".")}${used.has(`${name.toLowerCase().replace(/\s+/g, ".")}@acme.com`) ? Math.floor(rnd() * 900 + 100) : ""}@acme.com`;
    } while (used.has(email));
    used.add(email);
    const status = pool[i - DESIGN_ROWS.length] ?? "Active";
    const role: EmployeeRole = managers < 82 && rnd() < 0.1 ? "Manager" : "Employee";
    if (role === "Manager") managers++;
    const isNew = i >= firstNew;
    const week = isNew ? newJoiners[i - firstNew] : -1;
    const joinedAt = isNew
      ? WEEK_START[week] + Math.floor(rnd() * 6) * DAY_MS
      : new Date(2019 + Math.floor(rnd() * 5), Math.floor(rnd() * 12), 1 + Math.floor(rnd() * 27)).getTime();
    const hoursAgo = status === "Active" ? 27 + Math.floor(rnd() * 240) : status === "Invited" ? 24 + Math.floor(rnd() * 400) : 300 + Math.floor(rnd() * 2000);
    out.push({
      id: `emp-${i + 1}`,
      employeeId: `EMP-${1001 + i}`,
      name,
      email,
      department: EMPLOYEE_DEPARTMENTS[Math.floor(rnd() * EMPLOYEE_DEPARTMENTS.length)],
      role,
      learningPlans: status === "Invited" ? 0 : Math.floor(rnd() * 7),
      status,
      lastActiveAt: Math.min(ORG_NOW - 27 * 3600_000, isNew ? Math.max(joinedAt, ORG_NOW - hoursAgo * 3600_000) : ORG_NOW - hoursAgo * 3600_000),
      lastActivity: status === "Invited" ? "Invitation sent" : ACTIVITIES[Math.floor(rnd() * ACTIVITIES.length)],
      // late-June joiners have upcoming start dates (pre-boarding)
      joinedAt,
      onboarding: isNew ? onboardingPlan[i - firstNew] : "Completed",
    });
  }
  // top up managers to exactly 82
  for (let i = DESIGN_ROWS.length; managers < 82 && i < out.length; i++) {
    if (out[i].role === "Employee") {
      out[i].role = "Manager";
      managers++;
    }
  }
  return out;
}

export const ORG_EMPLOYEES: OrgEmployee[] = generate();

export const ORG_INVITATIONS: OrgInvitation[] = [
  { id: "inv-1", name: "Rohan Tiwari", email: "rohan.tiwari@acme.com", department: "Engineering", kind: "Invitation sent", status: "Pending", at: ORG_NOW - 2 * 3600_000 },
  { id: "inv-2", name: "Sneha Nair", email: "sneha.nair@acme.com", department: "Design", kind: "Account activated", status: "Approved", at: ORG_NOW - 5 * 3600_000 },
  { id: "inv-3", name: "Arjun Kulkarni", email: "arjun.kulkarni@acme.com", department: "Finance", kind: "Invitation sent", status: "Pending", at: ORG_NOW - 24 * 3600_000 },
  { id: "inv-4", name: "Leena Patel", email: "leena.patel@acme.com", department: "Product", kind: "Account activated", status: "Approved", at: ORG_NOW - 26 * 3600_000 },
  { id: "inv-5", name: "Marcus Lee", email: "marcus.lee@acme.com", department: "Sales & Marketing", kind: "Invitation sent", status: "Pending", at: ORG_NOW - 48 * 3600_000 },
  { id: "inv-6", name: "Priyanka Rao", email: "priyanka.rao@acme.com", department: "Data & Analytics", kind: "Invitation sent", status: "Pending", at: ORG_NOW - 72 * 3600_000 },
  { id: "inv-7", name: "Tomás Rivera", email: "tomas.rivera@acme.com", department: "Customer Success", kind: "Account activated", status: "Approved", at: ORG_NOW - 96 * 3600_000 },
];
