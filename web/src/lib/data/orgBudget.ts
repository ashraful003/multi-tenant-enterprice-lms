// Screen 21 — Budget & Training Spend. FY2025 runs Jan–Dec; "today" is Aug 28, 2025, so the
// year-to-date spend (66% of the annual budget) lines up with eight elapsed months.

export type BudgetCategory = "Courses" | "Trainers" | "Certifications" | "Events" | "Tools & Platforms" | "Other";
export type ExpenseStatus = "Paid" | "Invoiced";
export type RequestStatus = "Pending" | "Under Review" | "Approved" | "Rejected";
export type VendorLogo = "linkedin" | "aws" | "coursera" | "zoom" | "udemy" | "pluralsight" | "badge" | "person" | "event" | "tool" | "doc";

export interface BudgetAllocation {
  id: string;
  year: number;
  department: string;
  category: BudgetCategory;
  amount: number;
}

export interface Expense {
  id: string;
  title: string;
  vendor: string;
  department: string;
  category: BudgetCategory;
  amount: number;
  date: number;
  status: ExpenseStatus;
  external: boolean;
  learners: number;
  /** bought as a group enrollment — listAmount is the undiscounted price */
  group: boolean;
  listAmount: number;
  /** trainer engagements only */
  hours: number | null;
  logo: VendorLogo;
  person: string | null;
  requestId: string | null;
}

export interface BudgetRequest {
  id: string;
  title: string;
  department: string;
  requester: string;
  category: BudgetCategory;
  amount: number;
  submittedAt: number;
  status: RequestStatus;
  reviewStartedAt: number | null;
  decidedAt: number | null;
  decidedBy: string | null;
  reason: string | null;
}

export interface VendorPayment {
  id: string;
  vendor: string;
  title: string;
  amount: number;
  dueDate: number;
  department: string;
  category: BudgetCategory;
  kind: "annual" | "one-time";
  /** month-to-month list price, used for the annual-contract savings */
  monthlyList: number;
  status: "Scheduled" | "Paid";
  paidAt: number | null;
  logo: VendorLogo;
}

const at = (y: number, m: number, d: number, h = 10, min = 0) => new Date(y, m - 1, d, h, min).getTime();
export const HOUR_MS = 3_600_000;
export const DAY_MS = 24 * HOUR_MS;
export const BUDGET_NOW = at(2025, 8, 28, 16);
export const FY_START = at(2025, 1, 1, 0);
export const FY_END = at(2026, 1, 1, 0);
export const BUDGET_YEAR = 2025;

export const BUDGET_DEPARTMENTS = ["IT & Product", "Sales", "Marketing", "HR", "Operations", "Finance", "Legal & Compliance", "Customer Success"];
export const BUDGET_CATEGORIES: BudgetCategory[] = ["Courses", "Trainers", "Certifications", "Events", "Tools & Platforms", "Other"];
export const EXPENSE_STATUSES: ExpenseStatus[] = ["Paid", "Invoiced"];
export const REQUEST_STATUSES: RequestStatus[] = ["Pending", "Under Review", "Approved", "Rejected"];
/** share of the annual budget planned for each month (Jan–Dec) */
export const MONTHLY_PLAN = [159, 233, 159, 159, 265, 201, 201, 212, 201, 191, 201, 318].map((v) => v / 2500);
/** cost per learner by category — used to estimate learners on new expenses */
export const LEARNER_RATE: Record<BudgetCategory, number> = { Courses: 120, Trainers: 220, Certifications: 300, Events: 160, "Tools & Platforms": 260, Other: 420 };
export const TRAINER_RATE = { external: 160, internal: 115 };
export const EXTERNAL_BY_DEFAULT: Record<BudgetCategory, boolean> = { Courses: true, Trainers: false, Certifications: true, Events: false, "Tools & Platforms": true, Other: false };

export const BUDGET_PEOPLE: Record<string, string> = {
  "Michael Chen": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
  "Priya Sharma": "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80",
  "Ayesha Khan": "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&auto=format&fit=crop&q=80",
  "Sarah Ahmed": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
  "Daniel Kim": "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80",
  "Fatima Ali": "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80",
  "James Wilson": "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80",
  "Sophia Martinez": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
  "David Kim": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
};

/* ------------------------------------------------------------------ */

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** integer matrix whose rows/columns sum exactly to the targets, shaped like `weights` */
function fitMatrix(weights: number[][], rowT: number[], colT: number[]): number[][] {
  const m = weights.map((r) => r.slice());
  for (let it = 0; it < 300; it++) {
    m.forEach((r, i) => { const s = r.reduce((a, b) => a + b, 0); if (s) r.forEach((_, j) => (r[j] *= rowT[i] / s)); });
    colT.forEach((t, j) => { const s = m.reduce((a, r) => a + r[j], 0); if (s) m.forEach((r) => (r[j] *= t / s)); });
  }
  const out = m.map((r) => r.map(Math.floor));
  const rd = rowT.map((t, i) => t - out[i].reduce((a, b) => a + b, 0));
  const cd = colT.map((t, j) => t - out.reduce((a, r) => a + r[j], 0));
  const cells = m.flatMap((r, i) => r.map((v, j) => ({ i, j, f: v - Math.floor(v) }))).sort((a, b) => b.f - a.f);
  for (const c of cells) if (rd[c.i] > 0 && cd[c.j] > 0) { out[c.i][c.j]++; rd[c.i]--; cd[c.j]--; }
  for (let i = 0; i < rd.length; i++) {
    while (rd[i] > 0) {
      const j = cd.findIndex((v, k) => v > 0 && weights[i][k] > 0) >= 0 ? cd.findIndex((v, k) => v > 0 && weights[i][k] > 0) : cd.findIndex((v) => v > 0);
      out[i][j]++; rd[i]--; cd[j]--;
    }
  }
  return out;
}

/** integers proportional to `w` summing to `total`, each at least `min` */
function apportion(w: number[], total: number, min = 0): number[] {
  const s = w.reduce((a, b) => a + b, 0);
  const raw = w.map((v) => (v / s) * (total - min * w.length));
  const out = raw.map((v) => Math.floor(v) + min);
  let left = total - out.reduce((a, b) => a + b, 0);
  raw.map((v, i) => ({ i, f: v - Math.floor(v) })).sort((a, b) => b.f - a.f).forEach(({ i }) => { if (left > 0) { out[i]++; left--; } });
  return out;
}

const TEMPLATES: Record<BudgetCategory, { title: string; vendor: string; logo: VendorLogo }[]> = {
  Courses: [
    { title: "Udemy Business seats", vendor: "Udemy", logo: "udemy" },
    { title: "Coursera course bundle", vendor: "Coursera", logo: "coursera" },
    { title: "LinkedIn Learning course pack", vendor: "LinkedIn Learning", logo: "linkedin" },
    { title: "Pluralsight skill path", vendor: "Pluralsight", logo: "pluralsight" },
    { title: "Internal e-learning production", vendor: "Internal L&D", logo: "doc" },
    { title: "edX professional course", vendor: "edX", logo: "doc" },
  ],
  Trainers: [
    { title: "Workshop with Dr. Emily Carter", vendor: "Dr. Emily Carter", logo: "person" },
    { title: "Coaching sessions – Rahul Mehta", vendor: "Rahul Mehta", logo: "person" },
    { title: "Facilitation by Olivia Brown", vendor: "Olivia Brown", logo: "person" },
    { title: "Masterclass with Kenji Tanaka", vendor: "Kenji Tanaka", logo: "person" },
    { title: "Workshop with David Kim", vendor: "David Kim", logo: "person" },
  ],
  Certifications: [
    { title: "Certification vouchers", vendor: "Pearson VUE", logo: "badge" },
    { title: "AWS exam vouchers", vendor: "AWS", logo: "aws" },
    { title: "PMP exam fees", vendor: "PMI", logo: "badge" },
    { title: "Scrum certification", vendor: "Scrum Alliance", logo: "badge" },
    { title: "CIPD assessment fees", vendor: "CIPD", logo: "badge" },
  ],
  Events: [
    { title: "Leadership workshop venue", vendor: "Grand Hall", logo: "event" },
    { title: "Learning week catering", vendor: "FreshBite Catering", logo: "event" },
    { title: "Industry conference passes", vendor: "TechSummit", logo: "event" },
    { title: "Team offsite training day", vendor: "Lakeside Resort", logo: "event" },
  ],
  "Tools & Platforms": [
    { title: "LinkedIn Learning licenses", vendor: "LinkedIn Learning", logo: "linkedin" },
    { title: "AWS Training credits", vendor: "AWS", logo: "aws" },
    { title: "Zoom webinar add-on", vendor: "Zoom", logo: "zoom" },
    { title: "Authoring tool licenses", vendor: "Articulate", logo: "tool" },
    { title: "Assessment platform fees", vendor: "TestGorilla", logo: "tool" },
  ],
  Other: [
    { title: "Learning materials & books", vendor: "Book Depot", logo: "doc" },
    { title: "Training travel", vendor: "Travel desk", logo: "doc" },
    { title: "Printing & certificates", vendor: "PrintHub", logo: "doc" },
  ],
};
const EXTERNAL_P: Record<BudgetCategory, number> = { Courses: 0.5, Trainers: 0.3, Certifications: 0.9, Events: 0.2, "Tools & Platforms": 0.95, Other: 0.25 };

interface YearSpec {
  year: number;
  seed: number;
  dept: number[]; // spend in $100 units, BUDGET_DEPARTMENTS order
  cat: number[]; // BUDGET_CATEGORIES order
  months: number[]; // Jan..Aug
  learners: number;
  external: number; // $100 units
  groupSavings: number | null; // dollars
  fixed: Omit<Expense, "id" | "listAmount" | "group" | "hours" | "learners" | "requestId">[];
}

function generateYear(spec: YearSpec): Expense[] {
  const rng = mulberry32(spec.seed);
  const D = BUDGET_DEPARTMENTS.length;
  const C = BUDGET_CATEGORIES.length;
  // department × category spend, net of the fixed (design) expenses
  const dept = spec.dept.slice();
  const cat = spec.cat.slice();
  const months = spec.months.slice();
  for (const f of spec.fixed) {
    dept[BUDGET_DEPARTMENTS.indexOf(f.department)] -= f.amount / 100;
    cat[BUDGET_CATEGORIES.indexOf(f.category)] -= f.amount / 100;
    months[new Date(f.date).getMonth()] -= f.amount / 100;
  }
  const dc = fitMatrix(Array.from({ length: D }, (_, i) => Array.from({ length: C }, (_, j) => dept[i] * cat[j] * (0.6 + rng() * 0.8))), dept, cat);
  // (department, category) × month
  const cells = dc.flatMap((r, i) => r.map((v, j) => ({ i, j, v })));
  const w = cells.map((c) => {
    const row: number[] = months.map(() => (rng() < 0.28 ? 0 : 0.3 + rng() * 1.4));
    if (c.v > 0 && !row.some((x) => x > 0)) row[Math.floor(rng() * row.length)] = 1;
    return row;
  });
  const cm = fitMatrix(w, cells.map((c) => c.v), months);

  const lastDay = (m: number) => (m === 7 ? 24 : new Date(spec.year, m + 1, 0).getDate());
  const out: Expense[] = [];
  let n = 0;
  const id = () => `ex-${spec.year}-${++n}`;
  cells.forEach((c, k) => {
    cm[k].forEach((units, m) => {
      if (!units) return;
      const parts = Math.min(units, units >= 70 ? 3 : units >= 35 ? 2 : 1);
      const split = apportion(Array.from({ length: parts }, () => 0.5 + rng()), units, 1);
      split.forEach((u) => {
        const category = BUDGET_CATEGORIES[c.j];
        const t = TEMPLATES[category][Math.floor(rng() * TEMPLATES[category].length)];
        out.push({
          id: id(), title: t.title, vendor: t.vendor, department: BUDGET_DEPARTMENTS[c.i], category, amount: u * 100,
          date: at(spec.year, m + 1, 1 + Math.floor(rng() * lastDay(m)), 9 + Math.floor(rng() * 8), Math.floor(rng() * 4) * 15),
          status: "Paid", external: rng() < EXTERNAL_P[category], learners: 0, group: false, listAmount: u * 100, hours: null,
          logo: t.logo, person: t.logo === "person" ? t.vendor : null, requestId: null,
        });
      });
    });
  });
  const fixed: Expense[] = spec.fixed.map((f) => ({ ...f, id: id(), learners: 0, group: false, listAmount: f.amount, hours: null, requestId: null }));
  const fixedIds = new Set(fixed.map((f) => f.id));
  const all = [...out, ...fixed];

  // external vendor spend — toggle, then split one invoice for the exact remainder
  let diff = spec.external * 100 - all.filter((e) => e.external).reduce((s, e) => s + e.amount, 0);
  const flip = (toExternal: boolean) => {
    for (const e of out.filter((x) => x.external !== toExternal).sort((a, b) => b.amount - a.amount)) {
      if (Math.abs(diff) >= e.amount) { e.external = toExternal; diff += toExternal ? -e.amount : e.amount; }
    }
    if (diff !== 0) {
      const e = out.find((x) => x.external !== toExternal && x.amount > Math.abs(diff))!;
      e.amount -= Math.abs(diff);
      e.listAmount = e.amount;
      all.push({ ...e, id: id(), amount: Math.abs(diff), listAmount: Math.abs(diff), external: toExternal });
      diff = 0;
    }
  };
  if (diff > 0) flip(true);
  else if (diff < 0) flip(false);

  // trainer hours: internal trainers cost less per hour
  for (const e of all) if (e.category === "Trainers") e.hours = Math.max(2, Math.round(e.amount / (e.external ? TRAINER_RATE.external : TRAINER_RATE.internal)));

  // learners reached
  const learners = apportion(all.map((e) => e.amount / LEARNER_RATE[e.category]), spec.learners, 1);
  all.forEach((e, i) => (e.learners = learners[i]));

  // group enrollment discounts
  const group = all.filter((e) => !fixedIds.has(e.id) && (e.category === "Courses" || e.category === "Certifications") && rng() < 0.4);
  const raw = group.map((e) => e.amount * (0.18 + rng() * 0.22));
  const savings = spec.groupSavings === null ? raw.map((v) => Math.round(v / 100)) : apportion(raw, spec.groupSavings / 100);
  group.forEach((e, i) => { e.group = true; e.listAmount = e.amount + Math.max(1, savings[i]) * 100; });
  if (spec.groupSavings !== null) {
    const excess = group.reduce((s, e) => s + e.listAmount - e.amount, 0) - spec.groupSavings;
    if (excess) { const g = group.reduce((a, b) => (b.listAmount - b.amount > a.listAmount - a.amount ? b : a)); g.listAmount -= excess; }
  }

  // recent invoices are not all settled yet
  for (const e of all) if (spec.year === BUDGET_YEAR && BUDGET_NOW - e.date < 10 * DAY_MS && !fixedIds.has(e.id) && rng() < 0.4) e.status = "Invoiced";
  return all;
}

const FIXED_2025: YearSpec["fixed"] = [
  { title: "Payment to LinkedIn Learning", vendor: "LinkedIn Learning", department: "HR", category: "Tools & Platforms", amount: 4200, date: BUDGET_NOW - 2 * HOUR_MS, status: "Paid", external: true, logo: "linkedin", person: null },
  { title: "Workshop with David Kim", vendor: "David Kim", department: "Sales", category: "Trainers", amount: 3800, date: BUDGET_NOW - 5 * HOUR_MS, status: "Invoiced", external: true, logo: "person", person: "David Kim" },
  { title: "AWS Training Credits", vendor: "AWS", department: "IT & Product", category: "Tools & Platforms", amount: 2500, date: BUDGET_NOW - 25 * HOUR_MS, status: "Paid", external: true, logo: "aws", person: null },
  { title: "Certification Vouchers", vendor: "Pearson VUE", department: "Legal & Compliance", category: "Certifications", amount: 1800, date: BUDGET_NOW - 28 * HOUR_MS, status: "Paid", external: true, logo: "badge", person: null },
  { title: "Leadership Workshop", vendor: "Sophia Martinez", department: "HR", category: "Events", amount: 5600, date: BUDGET_NOW - 50 * HOUR_MS, status: "Invoiced", external: false, logo: "person", person: "Sophia Martinez" },
  { title: "Coursera Subscription", vendor: "Coursera", department: "IT & Product", category: "Courses", amount: 3000, date: BUDGET_NOW - 73 * HOUR_MS, status: "Paid", external: true, logo: "coursera", person: null },
];

export const BUDGET_EXPENSES: Expense[] = [
  ...generateYear({
    year: 2025, seed: 2125,
    dept: [388, 286, 243, 189, 164, 152, 126, 97],
    cat: [461, 296, 247, 230, 263, 148],
    months: [149, 240, 252, 194, 114, 183, 229, 284],
    learners: 861, external: 672, groupSavings: 32_400, fixed: FIXED_2025,
  }),
  ...generateYear({
    year: 2024, seed: 2024,
    dept: [356, 262, 229, 178, 158, 139, 113, 88],
    cat: [452, 262, 236, 196, 239, 138],
    months: [140, 215, 230, 190, 120, 170, 210, 248],
    learners: 702, external: 570, groupSavings: null, fixed: [],
  }),
].sort((a, b) => b.date - a.date);

function allocations(year: number, total: number, dept: number[], cat: number[], seed: number): BudgetAllocation[] {
  const rng = mulberry32(seed);
  const spend = BUDGET_EXPENSES.filter((e) => new Date(e.date).getFullYear() === year);
  const w = BUDGET_DEPARTMENTS.map((d) => BUDGET_CATEGORIES.map((c) => spend.filter((e) => e.department === d && e.category === c).reduce((s, e) => s + e.amount, 0) / 100 * (0.85 + rng() * 0.3) + 5));
  const m = fitMatrix(w, apportion(dept, total), apportion(cat, total));
  return BUDGET_DEPARTMENTS.flatMap((d, i) => BUDGET_CATEGORIES.map((c, j) => ({ id: `ba-${year}-${i}-${j}`, year, department: d, category: c, amount: m[i][j] * 100 })));
}

export const BUDGET_ALLOCATIONS: BudgetAllocation[] = [
  ...allocations(2025, 2500, [580, 420, 370, 300, 250, 220, 200, 160], [700, 450, 370, 350, 400, 230], 7),
  ...allocations(2024, 2232, [530, 380, 330, 270, 230, 200, 165, 127], [640, 400, 330, 300, 360, 202], 8),
];

const req = (id: number, title: string, department: string, requester: string, category: BudgetCategory, amount: number, submittedAt: number, status: RequestStatus, reviewStartedAt: number | null, decidedAt: number | null, reason: string | null = null): BudgetRequest => ({
  id: `br-${id}`, title, department, requester, category, amount, submittedAt, status, reviewStartedAt, decidedAt, decidedBy: decidedAt ? "HR-L&D Manager" : null, reason,
});

export const BUDGET_REQUESTS: BudgetRequest[] = [
  req(1, "Annual AWS Certification Plan", "IT & Product", "Michael Chen", "Certifications", 12_000, at(2025, 8, 28, 9, 30), "Pending", null, null),
  req(2, "Sales Enablement Workshop", "Sales", "Priya Sharma", "Events", 8_500, at(2025, 8, 26, 11), "Approved", at(2025, 8, 26, 15), at(2025, 8, 27, 10)),
  req(3, "Leadership Program Q2", "HR", "Ayesha Khan", "Courses", 15_000, at(2025, 8, 24, 14), "Under Review", at(2025, 8, 25, 10), null),
  req(4, "Data Analytics Training", "Marketing", "Sarah Ahmed", "Courses", 7_200, at(2025, 8, 22, 10), "Approved", at(2025, 8, 23, 9), at(2025, 8, 25, 12)),
  req(5, "Compliance Certification", "Legal & Compliance", "Daniel Kim", "Certifications", 6_800, at(2025, 8, 20, 13), "Rejected", at(2025, 8, 21, 10), at(2025, 8, 23, 16), "Covered by the existing vendor contract"),
  req(6, "Customer Success Training", "Customer Success", "Fatima Ali", "Trainers", 5_500, at(2025, 8, 18, 9), "Pending", null, null),
  req(7, "Excel for Finance Bootcamp", "Finance", "Omar Farooq", "Courses", 4_200, at(2025, 8, 12, 11), "Pending", null, null),
  req(8, "Project Management Certification", "Operations", "Lucas Martin", "Certifications", 3_100, at(2025, 8, 9, 15), "Pending", null, null),
  req(9, "Q3 Sales Kickoff Training", "Sales", "James Wilson", "Events", 9_800, at(2025, 7, 15, 10), "Approved", at(2025, 8, 1, 10), at(2025, 8, 5, 14)),
  req(10, "Advanced Excel Batch", "Finance", "Omar Farooq", "Trainers", 4_500, at(2025, 7, 20, 12), "Approved", at(2025, 7, 30, 9), at(2025, 8, 2, 11)),
  req(11, "Operations Safety Refresher", "Operations", "Lucas Martin", "Other", 4_100, at(2025, 7, 22, 9), "Rejected", at(2025, 8, 4, 10), at(2025, 8, 8, 15), "Already covered by the compliance program"),
  req(12, "Cloud Architecture Bootcamp", "IT & Product", "Michael Chen", "Courses", 9_400, at(2025, 7, 2, 10), "Approved", at(2025, 7, 4, 10), at(2025, 7, 10, 12)),
  req(13, "Brand Storytelling Workshop", "Marketing", "Sophia Martinez", "Events", 3_600, at(2025, 6, 18, 11), "Approved", at(2025, 6, 19, 9), at(2025, 6, 24, 15)),
  req(14, "HRBP Coaching Certification", "HR", "Priya Sharma", "Certifications", 5_200, at(2025, 6, 5, 10), "Approved", at(2025, 6, 6, 11), at(2025, 6, 12, 10)),
  req(15, "Negotiation Skills Program", "Sales", "James Wilson", "Trainers", 6_400, at(2025, 5, 21, 14), "Rejected", at(2025, 5, 22, 10), at(2025, 5, 28, 12), "Budget limit reached"),
  req(16, "GDPR Refresher Licenses", "Legal & Compliance", "Daniel Kim", "Tools & Platforms", 2_800, at(2025, 5, 8, 9), "Approved", at(2025, 5, 9, 10), at(2025, 5, 13, 11)),
  req(17, "Support Tooling Academy", "Customer Success", "Fatima Ali", "Tools & Platforms", 3_900, at(2025, 4, 23, 13), "Approved", at(2025, 4, 24, 9), at(2025, 4, 29, 16)),
  req(18, "Financial Modeling Course", "Finance", "Omar Farooq", "Courses", 4_800, at(2025, 4, 9, 10), "Approved", at(2025, 4, 10, 10), at(2025, 4, 16, 12)),
  req(19, "Lean Six Sigma Green Belt", "Operations", "Lucas Martin", "Certifications", 7_600, at(2025, 3, 26, 11), "Rejected", at(2025, 3, 27, 9), at(2025, 4, 2, 14), "Outside policy"),
  req(20, "Product Discovery Workshop", "IT & Product", "Rahul Mehta", "Events", 5_900, at(2025, 3, 12, 15), "Approved", at(2025, 3, 13, 10), at(2025, 3, 18, 11)),
  req(21, "Marketing Analytics Licenses", "Marketing", "Sarah Ahmed", "Tools & Platforms", 4_400, at(2025, 2, 26, 10), "Approved", at(2025, 2, 27, 9), at(2025, 3, 4, 12)),
  req(22, "Manager Essentials Cohort", "HR", "Ayesha Khan", "Trainers", 8_200, at(2025, 2, 11, 9), "Approved", at(2025, 2, 12, 10), at(2025, 2, 18, 15)),
  req(23, "Contract Law Seminar", "Legal & Compliance", "Daniel Kim", "Events", 2_600, at(2025, 1, 29, 14), "Approved", at(2025, 1, 30, 10), at(2025, 2, 3, 11)),
  req(24, "New Hire Onboarding Kits", "Customer Success", "Fatima Ali", "Other", 1_900, at(2025, 1, 15, 10), "Approved", at(2025, 1, 16, 9), at(2025, 1, 20, 12)),
];

export const VENDOR_PAYMENTS: VendorPayment[] = [
  { id: "vp-1", vendor: "LinkedIn Learning", title: "LinkedIn Learning (Annual)", amount: 12_000, dueDate: at(2025, 9, 9, 0), department: "HR", category: "Tools & Platforms", kind: "annual", monthlyList: 1_400, status: "Scheduled", paidAt: null, logo: "linkedin" },
  { id: "vp-2", vendor: "Coursera", title: "Coursera Enterprise", amount: 18_800, dueDate: at(2025, 9, 22, 0), department: "IT & Product", category: "Courses", kind: "annual", monthlyList: 2_100, status: "Scheduled", paidAt: null, logo: "coursera" },
  { id: "vp-3", vendor: "AWS", title: "AWS Training Credits", amount: 10_000, dueDate: at(2025, 10, 3, 0), department: "IT & Product", category: "Tools & Platforms", kind: "one-time", monthlyList: 0, status: "Scheduled", paidAt: null, logo: "aws" },
  { id: "vp-4", vendor: "Zoom", title: "Zoom (Webinar License)", amount: 2_400, dueDate: at(2025, 10, 14, 0), department: "Operations", category: "Tools & Platforms", kind: "annual", monthlyList: 300, status: "Scheduled", paidAt: null, logo: "zoom" },
  { id: "vp-5", vendor: "Udemy", title: "Udemy Business (Annual)", amount: 9_600, dueDate: at(2025, 11, 20, 0), department: "Sales", category: "Courses", kind: "annual", monthlyList: 1_100, status: "Scheduled", paidAt: null, logo: "udemy" },
  { id: "vp-6", vendor: "Pluralsight", title: "Pluralsight Skills (Annual)", amount: 6_000, dueDate: at(2025, 12, 5, 0), department: "IT & Product", category: "Courses", kind: "annual", monthlyList: 725, status: "Scheduled", paidAt: null, logo: "pluralsight" },
];
