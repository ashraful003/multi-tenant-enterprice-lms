// Organization Admin / HR-L&D — Screen 5 (Learning Plans).
// Seed data for the local server store (see lib/server/platformSeeds.ts).
// Every KPI, chart and list on the screen is derived from these records.

export type PlanStatus = "Active" | "Due Soon" | "Overdue" | "Completed" | "Draft";

/** where a plan's learners stand (learners counted once, under their primary plan) */
export interface PlanLearners {
  completed: number;
  inProgress: number;
  notStarted: number;
  overdue: number;
}

export interface OrgLearningPlan {
  id: string;
  name: string;
  description: string;
  /** label shown in the Audience / Department column */
  audience: string;
  /** targeted departments; empty = organization-wide */
  departments: string[];
  /** employees assigned to the plan */
  assigned: number;
  courses: number;
  /** completion rate, % */
  completion: number;
  status: PlanStatus;
  /** ISO yyyy-mm-dd */
  dueDate: string;
  owner: string;
  learners: PlanLearners;
  /** values a month ago — used for the "from last month" trends */
  prevStatus: PlanStatus | null;
  prevCompletion: number;
  prevLearners: number;
  /** epoch ms */
  createdAt: number;
}

export type PlanUpdateIcon = "completed" | "courses" | "assigned" | "date" | "overdue" | "progress";

export interface OrgPlanUpdate {
  id: string;
  planName: string;
  title: string;
  detail: string;
  icon: PlanUpdateIcon;
  /** epoch ms, newest first */
  at: number;
}

/** The dataset's "now" for this screen. */
export const PLANS_NOW = new Date(2025, 0, 18, 12, 0).getTime();
export const PLANS_MONTH_START = new Date(2025, 0, 1).getTime();
const DAY = 24 * 3600_000;
const HOUR = 3600_000;

export const PLAN_DEPARTMENTS = [
  "Engineering", "Sales & Marketing", "Product", "Human Resources", "Finance", "Customer Success",
  "Operations", "Legal & Compliance", "Data & Analytics", "Information Security", "Design", "Administration",
];

type Row = [name: string, audience: string, departments: string[], assigned: number, courses: number, completion: number, status: PlanStatus, due: string, prevStatus: PlanStatus | null, newThisMonth: boolean, owner: string, description: string];

const ROWS: Row[] = [
  ["New Employee Onboarding", "All Employees", [], 120, 8, 92, "Active", "2024-12-31", "Active", false, "Lisa Wong", "Everything a new hire needs in their first 30 days."],
  ["Leadership Development", "Management", [], 85, 6, 78, "Active", "2025-01-20", "Active", false, "Dr. Sarah Khan", "Coaching, feedback and decision making for people leaders."],
  ["Cybersecurity Awareness", "All Employees", [], 860, 4, 68, "Active", "2025-02-15", "Active", false, "Michael Tan", "Phishing, passwords and safe handling of company data."],
  ["Sales Excellence", "Sales & Marketing", ["Sales & Marketing"], 160, 8, 74, "Active", "2025-01-31", "Active", false, "Sarah Khan", "Consultative selling, pipeline hygiene and closing."],
  ["Technical Skills Upgrade", "Engineering", ["Engineering"], 120, 10, 81, "Active", "2025-02-28", "Active", false, "Daniel Kim", "Modern tooling, testing and code quality practices."],
  ["Customer Service Mastery", "Customer Success", ["Customer Success"], 74, 6, 69, "Due Soon", "2025-01-25", "Due Soon", false, "Priya Sharma", "Handling tickets, escalations and difficult conversations."],
  ["Compliance & Ethics", "All Employees", [], 860, 5, 88, "Active", "2025-03-15", "Active", false, "Fatima Noor", "Code of conduct, anti-bribery and ethical decision making."],
  ["Diversity & Inclusion", "All Employees", [], 540, 4, 62, "Due Soon", "2025-01-28", "Active", false, "Lisa Wong", "Building an inclusive, respectful workplace."],
  ["Product Knowledge", "Product", ["Product"], 90, 7, 58, "Overdue", "2025-01-10", "Due Soon", false, "James Wilson", "Deep dive into our product lines and roadmap."],
  ["Finance for Non-Finance", "Operations & Finance", ["Operations", "Finance"], 68, 5, 53, "Overdue", "2025-01-12", "Overdue", false, "Rahul Mehta", "Budgets, P&L and business cases for non-finance teams."],
  ["Cloud Architecture Path", "Engineering", ["Engineering"], 64, 9, 75, "Due Soon", "2025-01-27", null, true, "Daniel Kim", "Designing secure, scalable systems in the cloud."],
  ["Negotiation Skills", "Sales & Marketing", ["Sales & Marketing"], 48, 5, 70, "Active", "2025-02-20", "Due Soon", false, "Maria Lopez", "Preparing, anchoring and closing win-win deals."],
  ["Customer Empathy Path", "Customer Success", ["Customer Success"], 52, 4, 67, "Active", "2025-02-25", "Active", false, "Anita Desai", "Listening skills and empathy in every customer touchpoint."],
  ["Product Discovery Methods", "Product", ["Product"], 36, 6, 70, "Active", "2025-03-05", "Active", false, "James Wilson", "Interviews, experiments and evidence-based roadmaps."],
  ["Lean Operations", "Operations", ["Operations"], 42, 5, 69, "Overdue", "2025-01-08", "Overdue", false, "Kevin Pereira", "Removing waste and improving flow in daily operations."],
  ["Financial Reporting Standards", "Finance", ["Finance"], 38, 4, 100, "Completed", "2024-12-20", "Completed", false, "Rahul Mehta", "IFRS essentials and month-end close."],
  ["Budget Planning & Forecasting", "Finance", ["Finance"], 30, 5, 100, "Completed", "2024-12-15", "Completed", false, "Rahul Mehta", "Building budgets and rolling forecasts."],
  ["Regulatory Updates 2025", "Legal & Compliance", ["Legal & Compliance"], 40, 3, 100, "Completed", "2025-01-15", "Active", false, "Fatima Noor", "What changes in 2025 regulations mean for us."],
  ["Contract Management Basics", "Legal & Compliance", ["Legal & Compliance"], 26, 4, 84, "Due Soon", "2025-01-30", null, true, "Fatima Noor", "Drafting, reviewing and storing contracts."],
  ["HR Analytics Fundamentals", "Human Resources", ["Human Resources"], 28, 5, 76, "Due Soon", "2025-01-29", "Active", false, "Lisa Wong", "Using people data to make better decisions."],
  ["Manager Essentials", "Management", [], 82, 6, 73, "Active", "2025-03-10", "Active", false, "Dr. Sarah Khan", "The first 90 days as a new manager."],
  ["Time Management Mastery", "All Employees", [], 210, 3, 71, "Active", "2025-02-28", "Active", false, "Daniel Kim", "Prioritising, planning and protecting focus time."],
  ["Data Literacy Path", "All Employees", [], 180, 5, 73, "Active", "2025-03-31", null, true, "Aisha Rahman", "Reading, questioning and presenting data."],
  ["Remote Work Best Practices", "All Employees", [], 150, 3, 72, "Active", "2025-03-20", null, true, "Anita Desai", "Communication and collaboration for distributed teams."],
  ["Anti-Harassment Training", "All Employees", [], 860, 2, 73, "Active", "2025-04-30", "Active", false, "Fatima Noor", "Recognising, preventing and reporting harassment."],
  ["Code of Conduct 2025", "All Employees", [], 860, 1, 73, "Active", "2025-04-15", "Active", false, "Fatima Noor", "Annual acknowledgement of the employee code of conduct."],
  ["Mental Health & Wellbeing", "All Employees", [], 320, 3, 73, "Active", "2025-03-28", null, true, "Lisa Wong", "Stress, resilience and where to find support."],
  ["AI Tools at Work", "All Employees", [], 0, 4, 0, "Draft", "2025-04-30", null, true, "Michael Tan", "Using AI assistants safely and productively."],
];

/** learner totals across the organization (the distribution donut) */
const TOTALS: PlanLearners = { completed: 240, inProgress: 252, notStarted: 135, overdue: 45 };
const PREV_LEARNERS_TOTAL = 570;

/** split `total` over `weights` with the largest-remainder method so the parts add up exactly */
function apportion(total: number, weights: number[]) {
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  const raw = weights.map((w) => (w / sum) * total);
  const out = raw.map(Math.floor);
  let left = total - out.reduce((a, b) => a + b, 0);
  raw.map((r, i) => [r - Math.floor(r), i] as const).sort((a, b) => b[0] - a[0]).forEach(([, i]) => {
    if (left > 0 && weights[i] > 0) {
      out[i]++;
      left--;
    }
  });
  return out;
}

function build(): OrgLearningPlan[] {
  const live = ROWS.map((r) => (r[6] === "Draft" ? 0 : Math.sqrt(r[3])));
  const completed = apportion(TOTALS.completed, ROWS.map((r, i) => live[i] * r[5]));
  const inProgress = apportion(TOTALS.inProgress, ROWS.map((r, i) => live[i] * (100 - r[5]) * 0.65));
  const notStarted = apportion(TOTALS.notStarted, ROWS.map((r, i) => live[i] * (100 - r[5]) * 0.35));
  const overdue = apportion(TOTALS.overdue, ROWS.map((r, i) => live[i] * (100 - r[5]) * (r[6] === "Overdue" ? 6 : r[6] === "Due Soon" ? 2 : r[6] === "Completed" ? 0 : 0.4)));
  const learners = ROWS.map((_, i) => completed[i] + inProgress[i] + notStarted[i] + overdue[i]);
  const prev = apportion(PREV_LEARNERS_TOTAL, ROWS.map((r, i) => (r[9] ? 0 : learners[i])));

  return ROWS.map(([name, audience, departments, assigned, courses, completion, status, dueDate, prevStatus, isNew, owner, description], i) => ({
    id: `lp-${i + 1}`,
    name,
    description,
    audience,
    departments,
    assigned,
    courses,
    completion,
    status,
    dueDate,
    owner,
    learners: { completed: completed[i], inProgress: inProgress[i], notStarted: notStarted[i], overdue: overdue[i] },
    prevStatus,
    // a month ago completion was ~9% lower across the board
    prevCompletion: isNew ? 0 : Math.max(0, Math.round(completion / 1.09)),
    prevLearners: prev[i],
    createdAt: isNew ? PLANS_MONTH_START + (3 + i) * DAY : PLANS_MONTH_START - (40 + i * 9) * DAY,
  }));
}

export const ORG_LEARNING_PLANS: OrgLearningPlan[] = build();

export const ORG_PLAN_UPDATES: OrgPlanUpdate[] = [
  { id: "pu-1", planName: "Leadership Development", title: "Leadership Development plan", detail: "Completed by 12 employees", icon: "completed", at: PLANS_NOW - 2 * HOUR },
  { id: "pu-2", planName: "Cybersecurity Awareness", title: "Cybersecurity Awareness", detail: "Added 3 new courses", icon: "courses", at: PLANS_NOW - 5 * HOUR },
  { id: "pu-3", planName: "Diversity & Inclusion", title: "Diversity & Inclusion plan", detail: "Assigned to 40 new employees", icon: "assigned", at: PLANS_NOW - 24 * HOUR },
  { id: "pu-4", planName: "Customer Service Mastery", title: "Customer Service Mastery", detail: "Due date changed to Jan 25, 2025", icon: "date", at: PLANS_NOW - 26 * HOUR },
  { id: "pu-5", planName: "Product Knowledge", title: "Product Knowledge plan", detail: "Marked as overdue", icon: "overdue", at: PLANS_NOW - 2 * DAY },
  { id: "pu-6", planName: "New Employee Onboarding", title: "New Employee Onboarding", detail: "Completion rate increased to 92%", icon: "progress", at: PLANS_NOW - 3 * DAY },
  { id: "pu-7", planName: "Lean Operations", title: "Lean Operations plan", detail: "Marked as overdue", icon: "overdue", at: PLANS_NOW - 4 * DAY },
  { id: "pu-8", planName: "Regulatory Updates 2025", title: "Regulatory Updates 2025", detail: "Completed by all 40 employees", icon: "completed", at: PLANS_NOW - 5 * DAY },
  { id: "pu-9", planName: "Data Literacy Path", title: "Data Literacy Path created", detail: "Assigned to 180 employees", icon: "assigned", at: PLANS_NOW - 8 * DAY },
];
