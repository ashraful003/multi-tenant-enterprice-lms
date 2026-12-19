// Organization Admin / HR-L&D — Screen 9 (Assessments).
// Seed data for the local server store (see lib/server/platformSeeds.ts).
// 128 assessments: the first eight match the design, the rest are generated
// deterministically so every KPI, chart and list adds up.

export type AssessmentType = "Quiz" | "Assignment" | "Exam" | "Practical" | "Survey";
export type AssessmentStatus = "Active" | "Scheduled" | "Review Needed" | "Draft" | "Closed";

export interface OrgAssessment {
  id: string;
  name: string;
  type: AssessmentType;
  /** label in the Type column, e.g. "Final Exam", "Practical Test" */
  typeLabel: string;
  course: string;
  assignedTo: string;
  /** completed attempts */
  attempts: number;
  /** % of graded attempts that passed (null: surveys aren't graded) */
  passRate: number | null;
  /** submissions waiting for a reviewer */
  pendingReviews: number;
  status: AssessmentStatus;
  /** ISO yyyy-mm-dd */
  dueDate: string;
  passMark: number;
  questions: number;
  durationMinutes: number;
  reviewers: string[];
  /** month-end pass rate, Aug 2024 → Jan 2025 (null = not running yet / not graded) */
  history: (number | null)[];
  /** values a month ago — used for the "from last month" trends */
  prevAttempts: number;
  prevPendingReviews: number;
  wasActive: boolean;
  wasOverdue: boolean;
  /** epoch ms */
  createdAt: number;
}

export type AssessmentUpdateKind = "criteria" | "questions" | "review" | "published" | "closed" | "graded" | "created" | "reviewers" | "due";

export interface OrgAssessmentUpdate {
  id: string;
  actor: string;
  text: string;
  assessment: string;
  kind: AssessmentUpdateKind;
  /** epoch ms, newest first */
  at: number;
}

export const ASSESSMENTS_NOW = new Date(2025, 0, 27, 12, 0).getTime();
export const ASSESSMENTS_MONTH_START = ASSESSMENTS_NOW - 30 * 24 * 3600_000;
const DAY = 24 * 3600_000;
const HOUR = 3600_000;

export const ASSESSMENT_TYPES: AssessmentType[] = ["Quiz", "Assignment", "Exam", "Practical", "Survey"];
export const ASSESSMENT_STATUSES: AssessmentStatus[] = ["Active", "Scheduled", "Review Needed", "Draft", "Closed"];
export const PASS_TREND = [
  { key: "2024-08", label: "Aug 24", target: 47 },
  { key: "2024-09", label: "Sep 24", target: 53 },
  { key: "2024-10", label: "Oct 24", target: 58 },
  { key: "2024-11", label: "Nov 24", target: 63 },
  { key: "2024-12", label: "Dec 24", target: 67 },
  { key: "2025-01", label: "Jan 25", target: 72 },
];
export const REVIEWERS = ["Dr. Arif Hossain", "Sarah Khan", "Nusrat Jahan", "Tariq Ahmed", "Robert Chen", "Tanvir Ahmed", "Lisa Wong", "Daniel Kim"];
export const REVIEWER_PHOTOS: Record<string, string> = {
  "Dr. Arif Hossain": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
  "Sarah Khan": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
  "Nusrat Jahan": "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80",
  "Robert Chen": "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80",
  "Tanvir Ahmed": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
};
/** an assessment needs this many completed attempts to rank in "Top Performing Assessments" */
export const TOP_MIN_ATTEMPTS = 150;

type Design = [name: string, type: AssessmentType, label: string, course: string, assignedTo: string, attempts: number, pass: number | null, status: AssessmentStatus, due: string, pending: number];
const DESIGN: Design[] = [
  ["Workplace Safety Quiz", "Quiz", "Quiz", "Workplace Safety", "Operations Team", 420, 92, "Active", "2025-01-30", 0],
  ["Leadership Reflection", "Assignment", "Assignment", "Leadership Essentials", "Team Leads", 185, 76, "Active", "2025-02-05", 6],
  ["Data Privacy Final Exam", "Exam", "Final Exam", "Data Privacy & Protection", "All Employees", 320, 68, "Scheduled", "2025-02-12", 0],
  ["Cybersecurity Practical Test", "Practical", "Practical Test", "Cybersecurity Awareness", "All Employees", 210, 84, "Active", "2025-01-28", 4],
  ["Diversity & Inclusion Survey", "Survey", "Survey", "Diversity & Inclusion", "All Employees", 512, null, "Closed", "2025-01-20", 0],
  ["Customer Service Assessment", "Quiz", "Quiz", "Customer Service Mastery", "Customer Support", 298, 79, "Review Needed", "2025-02-03", 32],
  ["Product Management Exam", "Exam", "Final Exam", "Agile Project Management", "Product Team", 160, 62, "Draft", "2025-02-15", 0],
  ["Change Management Quiz", "Quiz", "Quiz", "Change Management", "All Managers", 415, 88, "Active", "2025-01-25", 0],
];

const COURSES = [
  "Workplace Safety", "Leadership Essentials", "Data Privacy & Protection", "Cybersecurity Awareness", "Diversity & Inclusion", "Customer Service Mastery",
  "Agile Project Management", "Change Management", "Finance for Non-Finance", "Communication Skills", "Data Literacy", "New Employee Onboarding",
];
const AUDIENCES = ["All Employees", "Operations Team", "Customer Support", "Team Leads", "Sales Team", "Engineering", "Finance Team", "New Hires", "All Managers", "Product Team"];
const NAMES: Record<AssessmentType, [string, string][]> = {
  Quiz: [["Knowledge Check", "Quiz"], ["Module Quiz", "Quiz"], ["Refresher Quiz", "Quiz"], ["Pop Quiz", "Quiz"]],
  Assignment: [["Case Study", "Assignment"], ["Reflection Essay", "Assignment"], ["Action Plan", "Assignment"]],
  Exam: [["Final Exam", "Final Exam"], ["Midterm Exam", "Exam"], ["Certification Exam", "Exam"]],
  Practical: [["Practical Test", "Practical Test"], ["Skills Lab", "Practical Test"], ["Simulation", "Practical Test"]],
  Survey: [["Feedback Survey", "Survey"], ["Pulse Survey", "Survey"]],
};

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
  for (let pass = 0; diff !== 0 && pass < 300; pass++) {
    for (const i of idx) {
      if (diff === 0) break;
      if (diff > 0 && values[i] < hi) { values[i]++; diff--; }
      else if (diff < 0 && values[i] > lo) { values[i]--; diff++; }
    }
  }
}

const iso = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

function build(): OrgAssessment[] {
  const rnd = mulberry32(128);
  const out: OrgAssessment[] = [];
  const base = (i: number, type: AssessmentType): Pick<OrgAssessment, "passMark" | "questions" | "durationMinutes" | "reviewers"> => ({
    passMark: type === "Survey" ? 0 : [60, 65, 70, 75, 80][i % 5],
    questions: type === "Survey" ? 12 : type === "Assignment" ? 1 : 10 + (i % 4) * 5,
    durationMinutes: type === "Quiz" ? 20 : type === "Exam" ? 90 : type === "Practical" ? 60 : type === "Survey" ? 10 : 0,
    reviewers: type === "Assignment" || type === "Practical" || type === "Exam" ? [REVIEWERS[i % REVIEWERS.length]] : [],
  });

  DESIGN.forEach(([name, type, typeLabel, course, assignedTo, attempts, pass, status, due, pending], i) => {
    out.push({
      id: `asm-${i + 1}`, name, type, typeLabel, course, assignedTo, attempts, passRate: pass, pendingReviews: pending, status, dueDate: due,
      ...base(i, type), history: [], prevAttempts: 0, prevPendingReviews: 0, wasActive: status === "Active" || status === "Review Needed",
      wasOverdue: false, createdAt: ASSESSMENTS_NOW - (200 + i * 15) * DAY,
    });
  });

  // generated: types 39/27/22/19/13, statuses 88 active, 9 scheduled, 5 review needed, 6 draft, 12 closed
  const types: AssessmentType[] = [...Array(39).fill("Quiz"), ...Array(27).fill("Assignment"), ...Array(22).fill("Exam"), ...Array(19).fill("Practical"), ...Array(13).fill("Survey")];
  const statuses: AssessmentStatus[] = [...Array(88).fill("Active"), ...Array(9).fill("Scheduled"), ...Array(5).fill("Review Needed"), ...Array(6).fill("Draft"), ...Array(12).fill("Closed")];
  for (const list of [types, statuses] as unknown[][]) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
  }
  // drafts and scheduled assessments have no attempts yet
  const usedNames = new Set(DESIGN.map((d) => d[0]));
  for (let k = 0; k < 120; k++) {
    const i = out.length;
    const type = types[k];
    const status = statuses[k];
    const course = COURSES[(k * 5) % COURSES.length];
    const [suffix, typeLabel] = NAMES[type][k % NAMES[type].length];
    const notStarted = status === "Draft" || status === "Scheduled";
    // due dates: closed ones in the past; 11 open ones overdue; everything else after Feb 12
    const due =
      status === "Closed" ? ASSESSMENTS_NOW - (8 + (k % 60)) * DAY
        : status === "Draft" || status === "Scheduled" ? ASSESSMENTS_NOW + (20 + (k % 40)) * DAY
          : ASSESSMENTS_NOW + (17 + (k % 55)) * DAY;
    out.push({
      id: `asm-${i + 1}`,
      name: (() => {
        const stem = `${course} ${suffix}`;
        let name = stem;
        for (let n = 2; usedNames.has(name); n++) name = `${stem} ${["", "", "II", "III", "IV", "V", "VI"][n] ?? n}`;
        usedNames.add(name);
        return name;
      })(),
      type,
      typeLabel,
      course,
      assignedTo: AUDIENCES[(k * 3) % AUDIENCES.length],
      attempts: notStarted ? 0 : 1,
      passRate: type === "Survey" || notStarted ? null : 60,
      pendingReviews: 0,
      status,
      dueDate: iso(due),
      ...base(i, type),
      history: [],
      prevAttempts: 0,
      prevPendingReviews: 0,
      wasActive: false,
      wasOverdue: false,
      createdAt: ASSESSMENTS_NOW - (40 + Math.floor(rnd() * 300)) * DAY,
    });
  }

  // 11 generated open assessments are overdue (with Change Management Quiz: 12); 9 of the 12 were overdue a month ago
  const openGenerated = out.slice(DESIGN.length).filter((a) => a.status === "Active" || a.status === "Review Needed");
  openGenerated.slice(0, 11).forEach((a, k) => (a.dueDate = iso(ASSESSMENTS_NOW - (2 + k * 3) * DAY)));
  openGenerated.slice(0, 9).forEach((a) => (a.wasOverdue = true));

  // 20 assessments are new this month (none of the overdue ones); 82 were active a month ago
  const candidates = out.slice(DESIGN.length).filter((a) => !openGenerated.slice(0, 11).includes(a) && a.status !== "Closed");
  const newOnes = [...candidates.filter((a) => a.status === "Draft" || a.status === "Scheduled"), ...candidates.filter((a) => a.status === "Active")].slice(0, 20);
  newOnes.forEach((a, k) => (a.createdAt = ASSESSMENTS_NOW - (2 + k) * DAY));
  const isNew = (a: OrgAssessment) => newOnes.includes(a);
  const activeNow = out.filter((a) => a.status === "Active");
  out.forEach((a) => (a.wasActive = false));
  activeNow.filter((a) => !isNew(a)).slice(0, 82).forEach((a) => (a.wasActive = true));

  // attempts: 4,320 in total (2,520 in the design rows), 3,375 a month ago
  const gen = out.slice(DESIGN.length);
  const genAttempts = apportion(4320 - 2520, gen.map((a) => (a.attempts > 0 ? 6 + rnd() * 20 : 0)));
  gen.forEach((a, k) => (a.attempts = genAttempts[k]));
  const prev = apportion(3375, out.map((a) => (isNew(a) ? 0 : a.attempts)));
  out.forEach((a, k) => (a.prevAttempts = prev[k]));

  // pending reviews: 48 now (42 in the design rows), 40 a month ago
  const reviewable = gen.filter((a) => (a.type === "Assignment" || a.type === "Practical" || a.type === "Exam") && a.attempts >= 4 && (a.status === "Active" || a.status === "Review Needed"));
  apportion(48 - 42, reviewable.map(() => 1)).forEach((n, k) => (reviewable[k].pendingReviews = n));
  const pendingPrev = apportion(40, out.map((a) => (isNew(a) ? 0 : a.pendingReviews + (a.type === "Survey" ? 0 : 0.3))));
  out.forEach((a, k) => (a.prevPendingReviews = pendingPrev[k]));

  // pass rate: the graded assessments average exactly 78 %
  const graded = out.map((a, i) => (a.type !== "Survey" && a.attempts > 0 ? i : -1)).filter((i) => i >= 0);
  const genGraded = graded.filter((i) => i >= DESIGN.length);
  genGraded.forEach((i) => (out[i].passRate = 60 + Math.floor(rnd() * 34)));
  const vals = out.map((a) => a.passRate ?? 0);
  const designSum = graded.filter((i) => i < DESIGN.length).reduce((s, i) => s + vals[i], 0);
  fixSum(vals, genGraded, 78 * graded.length - designSum, 40, 95);
  out.forEach((a, i) => (a.passRate = a.type === "Survey" || a.attempts === 0 ? null : vals[i]));

  // month-end pass rate history: 51, 58, 63, 68, 73.6 % then the current 78 %
  const targets = [51, 58, 63, 68, 73.6];
  const old = graded.filter((i) => !isNew(out[i]));
  const oldMean = old.reduce((s, i) => s + (out[i].passRate ?? 0), 0) / old.length;
  out.forEach((a) => (a.history = [null, null, null, null, null, null]));
  graded.forEach((i) => (out[i].history[5] = out[i].passRate));
  targets.forEach((t, m) => {
    const v = out.map(() => 0);
    old.forEach((i) => (v[i] = Math.max(5, Math.min(99, Math.round((out[i].passRate ?? 0) - (oldMean - t) + (rnd() - 0.5) * 10)))));
    fixSum(v, old, Math.round(t * old.length), 5, 99);
    old.forEach((i) => (out[i].history[m] = v[i]));
  });
  return out;
}

export const ORG_ASSESSMENTS: OrgAssessment[] = build();

export const ORG_ASSESSMENT_UPDATES: OrgAssessmentUpdate[] = [
  { id: "au-1", actor: "Dr. Arif Hossain", text: "Updated passing criteria", assessment: "Data Privacy Final Exam", kind: "criteria", at: ASSESSMENTS_NOW - 2 * HOUR },
  { id: "au-2", actor: "Sarah Khan", text: "Added new question set to", assessment: "Leadership Reflection", kind: "questions", at: ASSESSMENTS_NOW - 5 * HOUR },
  { id: "au-3", actor: "Nusrat Jahan", text: "Marked 32 submissions for review", assessment: "Customer Service Assessment", kind: "review", at: ASSESSMENTS_NOW - 26 * HOUR },
  { id: "au-4", actor: "Tariq Ahmed", text: "Published", assessment: "Change Management Quiz", kind: "published", at: ASSESSMENTS_NOW - 2 * 24 * HOUR },
  { id: "au-5", actor: "Robert Chen", text: "Closed", assessment: "Diversity & Inclusion Survey", kind: "closed", at: ASSESSMENTS_NOW - 3 * 24 * HOUR },
  { id: "au-6", actor: "Lisa Wong", text: "Created", assessment: "Product Management Exam", kind: "created", at: ASSESSMENTS_NOW - 5 * 24 * HOUR },
];
