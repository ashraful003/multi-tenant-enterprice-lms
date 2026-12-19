// Organization Admin / HR-L&D — Screen 4 (Departments).
// Seed data for the local server store (see lib/server/platformSeeds.ts).
// Every KPI, chart and list on the screen is derived from these records.

export type DeptCompliance = "Compliant" | "At Risk";

export interface OrgDepartmentRecord {
  id: string;
  name: string;
  /** department head, null when the seat is vacant */
  head: string | null;
  employees: number;
  activeLearners: number;
  /** course completion rate, % */
  completion: number;
  compliance: DeptCompliance;
  /** values a month ago — used for the "from last month" trends */
  prevCompletion: number;
  prevCompliance: DeptCompliance;
  /** epoch ms */
  createdAt: number;
  headSince: number | null;
  description: string;
}

export type DeptUpdateIcon = "course" | "plan" | "chart" | "alert" | "people";

export interface OrgDepartmentUpdate {
  id: string;
  department: string;
  title: string;
  detail: string;
  icon: DeptUpdateIcon;
  /** epoch ms, newest first */
  at: number;
}

/** The dataset's "now" — same anchor as the other Organization Admin screens. */
export const DEPT_NOW = new Date(2024, 5, 18, 12, 0).getTime();
export const DEPT_MONTH_START = new Date(2024, 5, 1).getTime();
const DAY = 24 * 3600_000;
const HOUR = 3600_000;
const longAgo = (months: number) => new Date(2024, 5 - months, 3).getTime();

export const HEAD_CANDIDATES = [
  "Daniel Kim", "Sarah Khan", "Lisa Wong", "Rahul Mehta", "Priya Sharma", "James Wilson", "Kevin Pereira", "Fatima Noor",
  "Aisha Rahman", "Michael Tan", "Omar Faruk", "Sofia Lee", "Anita Desai", "Maria Lopez", "Tanvir Ahmed", "Nadia Islam",
];

export const ORG_DEPARTMENT_RECORDS: OrgDepartmentRecord[] = [
  { id: "dep-eng", name: "Engineering", head: "Daniel Kim", employees: 120, activeLearners: 98, completion: 88, compliance: "Compliant", prevCompletion: 80, prevCompliance: "Compliant", createdAt: longAgo(30), headSince: longAgo(20), description: "Builds and runs the company's products and platforms." },
  { id: "dep-sales", name: "Sales & Marketing", head: "Sarah Khan", employees: 160, activeLearners: 120, completion: 76, compliance: "Compliant", prevCompletion: 69, prevCompliance: "Compliant", createdAt: longAgo(30), headSince: longAgo(14), description: "Grows revenue and brand reach across every market." },
  { id: "dep-hr", name: "Human Resources", head: "Lisa Wong", employees: 48, activeLearners: 32, completion: 82, compliance: "Compliant", prevCompletion: 75, prevCompliance: "Compliant", createdAt: longAgo(30), headSince: longAgo(18), description: "People operations, hiring, learning and wellbeing." },
  { id: "dep-fin", name: "Finance", head: "Rahul Mehta", employees: 92, activeLearners: 68, completion: 91, compliance: "Compliant", prevCompletion: 83, prevCompliance: "Compliant", createdAt: longAgo(30), headSince: longAgo(24), description: "Accounting, budgeting, payroll and financial planning." },
  { id: "dep-cs", name: "Customer Success", head: "Priya Sharma", employees: 74, activeLearners: 52, completion: 74, compliance: "At Risk", prevCompletion: 68, prevCompliance: "Compliant", createdAt: longAgo(26), headSince: longAgo(9), description: "Onboards, supports and retains our customers." },
  { id: "dep-prod", name: "Product", head: "James Wilson", employees: 90, activeLearners: 64, completion: 80, compliance: "Compliant", prevCompletion: 73, prevCompliance: "Compliant", createdAt: longAgo(28), headSince: longAgo(12), description: "Product strategy, discovery and roadmap." },
  { id: "dep-ops", name: "Operations", head: "Kevin Pereira", employees: 68, activeLearners: 46, completion: 68, compliance: "At Risk", prevCompletion: 62, prevCompliance: "At Risk", createdAt: longAgo(30), headSince: longAgo(16), description: "Facilities, procurement and day-to-day operations." },
  { id: "dep-legal", name: "Legal & Compliance", head: "Fatima Noor", employees: 40, activeLearners: 28, completion: 95, compliance: "Compliant", prevCompletion: 87, prevCompliance: "Compliant", createdAt: longAgo(30), headSince: longAgo(22), description: "Contracts, regulatory compliance and risk." },
  { id: "dep-data", name: "Data & Analytics", head: "Aisha Rahman", employees: 52, activeLearners: 40, completion: 72, compliance: "Compliant", prevCompletion: 66, prevCompliance: "Compliant", createdAt: longAgo(10), headSince: longAgo(10), description: "Business intelligence, reporting and data science." },
  { id: "dep-sec", name: "Information Security", head: "Michael Tan", employees: 44, activeLearners: 30, completion: 64, compliance: "Compliant", prevCompletion: 58, prevCompliance: "Compliant", createdAt: longAgo(8), headSince: longAgo(8), description: "Protects company systems, data and people." },
  { id: "dep-design", name: "Design", head: "Sofia Lee", employees: 38, activeLearners: 28, completion: 66, compliance: "Compliant", prevCompletion: 61, prevCompliance: "Compliant", createdAt: DEPT_NOW - 15 * DAY, headSince: DEPT_NOW - 12 * DAY, description: "Product, brand and experience design." },
  { id: "dep-admin", name: "Administration", head: null, employees: 34, activeLearners: 20, completion: 58, compliance: "Compliant", prevCompletion: 54, prevCompliance: "Compliant", createdAt: DEPT_NOW - 6 * DAY, headSince: null, description: "Front office, travel and administrative support." },
];

export const ORG_DEPARTMENT_UPDATES: OrgDepartmentUpdate[] = [
  { id: "du-1", department: "Engineering", title: "Engineering completed 3 new courses", detail: "95 employees completed the training", icon: "course", at: DEPT_NOW - 2 * HOUR },
  { id: "du-2", department: "Human Resources", title: "HR launched new learning plan", detail: "Diversity & Inclusion program", icon: "plan", at: DEPT_NOW - 5 * HOUR },
  { id: "du-3", department: "Finance", title: "Finance achieved 90% completion rate", detail: "Up by 12% from last month", icon: "chart", at: DEPT_NOW - 1 * DAY },
  { id: "du-4", department: "Operations", title: "Operations marked as at risk", detail: "Completion rate below 70%", icon: "alert", at: DEPT_NOW - 2 * DAY },
  { id: "du-5", department: "Sales & Marketing", title: "Sales & Marketing added 20 new learners", detail: "New team members enrolled", icon: "people", at: DEPT_NOW - 3 * DAY },
  { id: "du-6", department: "Customer Success", title: "Customer Success flagged for compliance", detail: "Data privacy refresher overdue", icon: "alert", at: DEPT_NOW - 4 * DAY },
  { id: "du-7", department: "Product", title: "Product completed design sprint course", detail: "42 learners earned certificates", icon: "course", at: DEPT_NOW - 5 * DAY },
  { id: "du-8", department: "Design", title: "Design department created", detail: "Sofia Lee assigned as head", icon: "people", at: DEPT_NOW - 15 * DAY },
  { id: "du-9", department: "Legal & Compliance", title: "Legal & Compliance reached 95% completion", detail: "Highest in the organization", icon: "chart", at: DEPT_NOW - 6 * DAY },
];
