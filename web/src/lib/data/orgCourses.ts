// Organization Admin / HR-L&D — Screen 6 (Courses).
// Seed data for the local server store (see lib/server/platformSeeds.ts).
// 142 courses: the first eight match the design, the rest are generated
// deterministically so every KPI, chart and list adds up.

export type CourseFormat = "Video" | "Blended" | "Live" | "Reading" | "Quiz/Assessment";
export type CourseStatus = "Active" | "Draft" | "Review Needed" | "Archived";

export interface OrgCourse {
  id: string;
  name: string;
  description: string;
  category: string;
  format: CourseFormat;
  /** all-time enrollments */
  enrolled: number;
  /** learners currently enrolled and working through the course */
  activeLearners: number;
  /** completion rate, % */
  completion: number;
  status: CourseStatus;
  /** ISO yyyy-mm-dd */
  lastUpdated: string;
  /** learners past their due date on this course */
  overdueLearners: number;
  durationHours: number;
  instructor: string;
  /** month-end completion rate, Aug 2024 → Jan 2025 (null = course did not exist yet / not published) */
  history: (number | null)[];
  /** values a month ago — used for the "from last month" trends */
  prevStatus: CourseStatus | null;
  prevActiveLearners: number;
  prevOverdue: boolean;
  /** epoch ms */
  createdAt: number;
}

export type CourseUpdateIcon = "people" | "published" | "shield" | "review" | "archive" | "enrolled";

export interface OrgCourseUpdate {
  id: string;
  courseName: string;
  title: string;
  detail: string;
  icon: CourseUpdateIcon;
  /** epoch ms, newest first */
  at: number;
}

export const COURSES_NOW = new Date(2025, 0, 30, 12, 0).getTime();
export const COURSES_MONTH_START = new Date(2025, 0, 1).getTime();
export const TREND_MONTHS = ["Aug 24", "Sep 24", "Oct 24", "Nov 24", "Dec 24", "Jan 25"];
export const COURSE_FORMATS: CourseFormat[] = ["Video", "Blended", "Live", "Reading", "Quiz/Assessment"];
export const COURSE_STATUSES: CourseStatus[] = ["Active", "Draft", "Review Needed", "Archived"];
export const COURSE_CATEGORIES = [
  "Health & Safety", "Leadership", "Compliance", "IT & Security", "People & Culture", "Customer Success",
  "Technology", "Sales & Marketing", "Finance", "Data & Analytics", "Communication", "Productivity",
];
/** the minimum enrollments for a course to rank in "Top Performing Courses" */
export const TOP_MIN_ENROLLED = 150;

const DAY = 24 * 3600_000;
const HOUR = 3600_000;

type Design = [name: string, category: string, format: CourseFormat, enrolled: number, completion: number, status: CourseStatus, updated: string, description: string, instructor: string];
const DESIGN: Design[] = [
  ["Workplace Safety", "Health & Safety", "Video", 240, 92, "Active", "2025-01-28", "Hazards, PPE and emergency procedures for every site.", "James Wilson"],
  ["Leadership Essentials", "Leadership", "Blended", 185, 78, "Active", "2025-01-20", "Core skills for first-time and aspiring leaders.", "Dr. Sarah Khan"],
  ["Data Privacy & Protection", "Compliance", "Video", 320, 85, "Active", "2025-01-18", "Handling personal data under GDPR and local law.", "Fatima Noor"],
  ["Cybersecurity Awareness", "IT & Security", "Video", 410, 68, "Active", "2025-01-15", "Phishing, passwords and safe use of company systems.", "Michael Tan"],
  ["Diversity & Inclusion", "People & Culture", "Live", 160, 74, "Draft", "2025-01-10", "Building an inclusive, respectful workplace.", "Lisa Wong"],
  ["Customer Service Mastery", "Customer Success", "Blended", 290, 81, "Active", "2025-01-08", "Handling tickets, escalations and tough conversations.", "Priya Sharma"],
  ["Technical Skills Upgrade", "Technology", "Video", 220, 69, "Review Needed", "2025-01-05", "Modern tooling, testing and code quality practices.", "Daniel Kim"],
  ["Compliance & Ethics", "Compliance", "Reading", 180, 88, "Archived", "2024-12-28", "Code of conduct, anti-bribery and ethical choices.", "Fatima Noor"],
];

const TOPICS: Record<string, string[]> = {
  "Health & Safety": ["Fire Safety Basics", "Ergonomics at Work", "First Aid Essentials", "Manual Handling", "Hazard Reporting", "Working at Heights", "Chemical Safety"],
  Leadership: ["Coaching Conversations", "Leading Change", "Delegation Skills", "Strategic Thinking", "Giving Feedback", "Building Trust", "Leading Remote Teams"],
  Compliance: ["Anti-Bribery Basics", "Anti-Money Laundering", "Records Management", "Conflicts of Interest", "Whistleblowing Policy", "Export Controls"],
  "IT & Security": ["Password Hygiene", "Secure Remote Work", "Incident Response 101", "Cloud Security Basics", "Social Engineering", "Device Security"],
  "People & Culture": ["Inclusive Hiring", "Wellbeing at Work", "Unconscious Bias", "Respect in the Workplace", "Psychological Safety", "Recognition Culture"],
  "Customer Success": ["Onboarding Customers", "Handling Complaints", "Customer Empathy", "Renewals Playbook", "Support Ticket Triage", "Voice of the Customer"],
  Technology: ["Git Fundamentals", "API Design Basics", "Testing Strategies", "Intro to Python", "SQL for Everyone", "Clean Code Habits", "DevOps Foundations"],
  "Sales & Marketing": ["Consultative Selling", "Negotiation Skills", "Pipeline Management", "Content Marketing", "Social Selling", "Pricing Conversations"],
  Finance: ["Budgeting Basics", "Finance for Non-Finance", "Expense Policy", "Forecasting 101", "Reading a P&L", "Procurement Basics"],
  "Data & Analytics": ["Data Literacy", "Excel Power Skills", "Dashboard Design", "Storytelling with Data", "Statistics Refresher", "Power BI Basics"],
  Communication: ["Business Writing", "Presentation Skills", "Active Listening", "Meeting Mastery", "Email Etiquette", "Cross-Cultural Communication"],
  Productivity: ["Time Management", "Focus & Deep Work", "Prioritisation", "Project Planning", "Note-Taking Systems", "AI Tools at Work"],
};
const INSTRUCTORS = ["Dr. Sarah Khan", "Daniel Kim", "Priya Sharma", "James Wilson", "Lisa Wong", "Michael Tan", "Anita Desai", "Maria Lopez", "Rahul Mehta", "Fatima Noor", "Aisha Rahman", "Kevin Pereira"];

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

/** split `total` over `weights` so the integer parts add up exactly */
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

/** nudge values (within [lo, hi]) one point at a time until they sum to `target` */
function fixSum(values: number[], idx: number[], target: number, lo: number, hi: number) {
  let diff = target - idx.reduce((s, i) => s + values[i], 0);
  for (let pass = 0; diff !== 0 && pass < 200; pass++) {
    for (const i of idx) {
      if (diff === 0) break;
      if (diff > 0 && values[i] < hi) { values[i]++; diff--; }
      else if (diff < 0 && values[i] > lo) { values[i]--; diff++; }
    }
  }
}

function iso(ms: number) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function build(): OrgCourse[] {
  const rnd = mulberry32(142);
  const pick = <T,>(xs: T[]) => xs[Math.floor(rnd() * xs.length)];

  // formats and statuses still to hand out after the eight design rows
  const formats: CourseFormat[] = [
    ...Array(44).fill("Video"), ...Array(34).fill("Blended"), ...Array(23).fill("Live"), ...Array(19).fill("Reading"), ...Array(14).fill("Quiz/Assessment"),
  ];
  for (let i = formats.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [formats[i], formats[j]] = [formats[j], formats[i]];
  }
  // 22 courses are new this month (13 active + 9 drafts), 6 of them blended
  const generated = 134;
  const newIdx = new Set<number>();
  const blendedNew: number[] = [];
  const otherNew: number[] = [];
  formats.forEach((f, i) => (f === "Blended" ? blendedNew : otherNew).push(i));
  blendedNew.slice(0, 6).forEach((i) => newIdx.add(i));
  otherNew.slice(0, 16).forEach((i) => newIdx.add(i));
  const draftNew = new Set(otherNew.slice(0, 9));

  const statuses: CourseStatus[] = [];
  const oldPool: CourseStatus[] = [...Array(100).fill("Active"), ...Array(5).fill("Review Needed"), ...Array(7).fill("Archived")];
  let o = 0;
  for (let i = 0; i < generated; i++) {
    if (newIdx.has(i)) statuses.push(draftNew.has(i) ? "Draft" : "Active");
    else statuses.push(oldPool[o++] ?? "Active");
  }

  const used = new Set(DESIGN.map((d) => d[0]));
  const courses: OrgCourse[] = [];
  const topicCursor: Record<string, number> = {};

  DESIGN.forEach(([name, category, format, enrolled, completion, status, updated, description, instructor], i) => {
    courses.push({
      id: `crs-${i + 1}`, name, description, category, format, enrolled, activeLearners: 0, completion, status, lastUpdated: updated,
      overdueLearners: 0, durationHours: 2 + (i % 4), instructor, history: [], prevStatus: status,
      prevActiveLearners: 0, prevOverdue: false, createdAt: COURSES_MONTH_START - (200 + i * 20) * DAY,
    });
  });

  for (let i = 0; i < generated; i++) {
    const category = COURSE_CATEGORIES[i % COURSE_CATEGORIES.length];
    const list = TOPICS[category];
    let name = "";
    do {
      const k = topicCursor[category] ?? 0;
      topicCursor[category] = k + 1;
      const base = list[k % list.length];
      const level = Math.floor(k / list.length);
      name = level === 0 ? base : `${base} ${["II", "III", "IV", "V"][level - 1] ?? level + 1}`;
    } while (used.has(name));
    used.add(name);
    const status = statuses[i];
    const isNew = newIdx.has(i);
    const createdAt = isNew ? COURSES_MONTH_START + (1 + Math.floor(rnd() * 26)) * DAY : COURSES_MONTH_START - (200 + Math.floor(rnd() * 500)) * DAY;
    const enrolled = status === "Draft" ? 0 : isNew ? 10 + Math.floor(rnd() * 40) : 20 + Math.floor(rnd() * 120);
    courses.push({
      id: `crs-${i + 9}`,
      name,
      description: `${name} — a ${formats[i].toLowerCase()} course in ${category}.`,
      category,
      format: formats[i],
      enrolled,
      activeLearners: 0,
      completion: status === "Draft" ? 0 : 60 + Math.floor(rnd() * 31),
      status,
      lastUpdated: iso(isNew ? createdAt + Math.floor(rnd() * 3) * DAY : COURSES_NOW - (2 + Math.floor(rnd() * 140)) * DAY),
      overdueLearners: 0,
      durationHours: 1 + Math.floor(rnd() * 8),
      instructor: pick(INSTRUCTORS),
      history: [],
      prevStatus: isNew ? null : status,
      prevActiveLearners: 0,
      prevOverdue: false,
      createdAt: Math.min(createdAt, COURSES_NOW - DAY),
    });
  }

  // completion: mean over published (non-draft) courses = 76%
  const rated = courses.map((c, i) => (c.status !== "Draft" ? i : -1)).filter((i) => i >= 0);
  const comp = courses.map((c) => c.completion);
  const generatedRated = rated.filter((i) => i >= DESIGN.length);
  const designSum = rated.filter((i) => i < DESIGN.length).reduce((s, i) => s + comp[i], 0);
  fixSum(comp, generatedRated, 76 * rated.length - designSum, 40, 95);
  courses.forEach((c, i) => (c.completion = comp[i]));

  // monthly history; month-end means: 44, 56, 66, 68, 70 then the current 76
  const targets = [44, 56, 66, 68, 70];
  const old = rated.filter((i) => courses[i].createdAt < COURSES_MONTH_START);
  const oldMean = old.reduce((s, i) => s + courses[i].completion, 0) / old.length;
  const hist = courses.map(() => Array<number | null>(6).fill(null));
  rated.forEach((i) => (hist[i][5] = courses[i].completion));
  targets.forEach((t, m) => {
    const vals = courses.map(() => 0);
    old.forEach((i) => (vals[i] = Math.max(5, Math.min(99, Math.round(courses[i].completion - (oldMean - t) + (rnd() - 0.5) * 8)))));
    fixSum(vals, old, t * old.length, 5, 99);
    old.forEach((i) => (hist[i][m] = vals[i]));
  });
  courses.forEach((c, i) => (c.history = hist[i]));

  // learners currently in the courses (672) and a month ago (533, existing courses only)
  const live = courses.map((c) => (c.status === "Archived" ? 0 : c.enrolled));
  const act = apportion(672, live);
  const prev = apportion(533, courses.map((c, i) => (c.createdAt < COURSES_MONTH_START && c.status !== "Archived" ? live[i] : 0)));
  courses.forEach((c, i) => {
    c.activeLearners = act[i];
    c.prevActiveLearners = prev[i];
  });

  // 8 courses with overdue learners (6 of them were already overdue last month)
  const overdue = courses
    .map((c, i) => [c, i] as const)
    .filter(([c]) => c.status === "Active" && c.activeLearners >= 5)
    .sort((a, b) => a[0].completion - b[0].completion)
    .slice(0, 8);
  overdue.forEach(([c], k) => {
    c.overdueLearners = 2 + Math.round(c.activeLearners * 0.15);
    c.prevOverdue = k < 6 && c.createdAt < COURSES_MONTH_START;
  });
  return courses;
}

export const ORG_COURSES: OrgCourse[] = build();

export const ORG_COURSE_UPDATES: OrgCourseUpdate[] = [
  { id: "cu-1", courseName: "Leadership Essentials", title: "Leadership Essentials updated", detail: "Content and assessment revised", icon: "people", at: COURSES_NOW - 2 * HOUR },
  { id: "cu-2", courseName: "AI Tools at Work", title: "New course published", detail: "AI for Business Productivity", icon: "published", at: COURSES_NOW - 5 * HOUR },
  { id: "cu-3", courseName: "Cybersecurity Awareness", title: "Cybersecurity Awareness updated", detail: "Added new simulation module", icon: "shield", at: COURSES_NOW - 26 * HOUR },
  { id: "cu-4", courseName: "Technical Skills Upgrade", title: "Course marked for review", detail: "Technical Skills Upgrade", icon: "review", at: COURSES_NOW - 2 * 24 * HOUR },
  { id: "cu-5", courseName: "Compliance & Ethics", title: "Compliance & Ethics archived", detail: "Moved to archive", icon: "archive", at: COURSES_NOW - 3 * 24 * HOUR },
  { id: "cu-6", courseName: "Workplace Safety", title: "Workplace Safety reached 92% completion", detail: "Highest completion this quarter", icon: "enrolled", at: COURSES_NOW - 4 * 24 * HOUR },
  { id: "cu-7", courseName: "Data Privacy & Protection", title: "Data Privacy & Protection refreshed", detail: "2025 regulation updates added", icon: "shield", at: COURSES_NOW - 6 * 24 * HOUR },
];
