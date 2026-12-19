/**
 * Organization Admin — Screen 17 (Enrollments & Assignments).
 *
 * One record per enrollment (learner, course, department, source, dates, status, progress). Completed
 * enrollments move to a lightweight archive after ~90 days; the archive only feeds the trend chart. KPIs,
 * distribution, pending requests, top courses, trend and updates are all computed from the filtered records.
 */

export type EnrollmentStatus = "In Progress" | "Completed" | "Active" | "Pending Approval" | "Waitlisted" | "Dropped";
export type AssignmentSource = "Manager Assignment" | "Learning Plan" | "Self Enrollment" | "HR Assignment" | "Compliance Requirement";
export type EnrollmentUpdateKind = "approved" | "requested" | "waitlisted" | "completed" | "enrolled" | "dropped" | "assigned" | "imported" | "reminder";

export interface Enrollment {
  id: string;
  learner: string;
  learnerId: string;
  department: string;
  course: string;
  source: AssignmentSource;
  /** ISO dates */
  enrolledOn: string;
  dueDate: string;
  status: EnrollmentStatus;
  progress: number;
  completedOn: string | null;
  droppedOn: string | null;
  /** went through an approval request */
  requested: boolean;
}

export interface ArchivedEnrollment {
  id: string;
  department: string;
  source: AssignmentSource;
  course: string;
  /** YYYY-MM */
  enrolledMonth: string;
  completedMonth: string;
}

export interface EnrollmentUpdate {
  id: string;
  learner: string;
  text: string;
  detail: string;
  kind: EnrollmentUpdateKind;
  department: string;
  course: string;
  at: number;
}

export const ENROLL_NOW = new Date(2025, 0, 28, 14, 0).getTime();
export const TODAY_ISO = "2025-01-28";
export const MONTH_START = "2025-01-01";
export const PREV_MONTH_START = "2024-12-01";
export const DAY_MS = 24 * 3600_000;

export const ENROLLMENT_STATUSES: EnrollmentStatus[] = ["Completed", "In Progress", "Pending Approval", "Waitlisted", "Active", "Dropped"];
export const ASSIGNMENT_SOURCES: AssignmentSource[] = ["Manager Assignment", "Learning Plan", "Self Enrollment", "HR Assignment", "Compliance Requirement"];
export const AUTO_SOURCES: AssignmentSource[] = ["Learning Plan", "Compliance Requirement"];
export const ENROLL_DEPARTMENTS = ["Operations", "Marketing", "IT", "Finance", "Customer Support", "Human Resources", "Strategy", "Sales", "Engineering", "Legal", "Product", "Administration"];
export const TREND_MONTHS = [
  { key: "2024-08", label: "Aug" }, { key: "2024-09", label: "Sep" }, { key: "2024-10", label: "Oct" },
  { key: "2024-11", label: "Nov" }, { key: "2024-12", label: "Dec" }, { key: "2025-01", label: "Jan" },
];

/** enrollments per course — the first five are the "Top Assigned Courses" */
const COURSE_COUNTS: [string, number][] = [
  ["Data Analytics Essentials", 186], ["Project Management", 142], ["Strategic Leadership", 128], ["Cybersecurity Basics", 116], ["People Management", 102],
  ["Cloud Architecture", 96], ["Digital Marketing", 88], ["Customer Experience", 76], ["AI for Business", 72], ["Financial Planning", 64],
  ["Effective Communication", 60], ["Workplace Safety", 54], ["Agile Fundamentals", 40], ["Excel for Business", 30], ["Presentation Skills", 30],
];
export const ENROLL_COURSES = COURSE_COUNTS.map(([c]) => c);

export const PEOPLE_PHOTOS: Record<string, string> = {
  "Sarah Ahmed": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
  "David Wilson": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
  "Priya Sharma": "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80",
  "Michael Chen": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
  "Ayesha Khan": "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&auto=format&fit=crop&q=80",
  "James Lee": "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80",
  "Fatima Ali": "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80",
  "Robert Kim": "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80",
  "Maria Garcia": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
  "Daniel Park": "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80",
};

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const addDays = (isoDate: string, days: number) => {
  const [y, m, d] = isoDate.split("-").map(Number);
  const t = new Date(y, m - 1, d + days, 12);
  return iso(t.getFullYear(), t.getMonth() + 1, t.getDate());
};

/* the ten design rows (all January) and the four other pending requests shown in the design */
type DesignRow = [string, string, string, AssignmentSource, string, number, EnrollmentStatus];
const DESIGN: DesignRow[] = [
  ["Sarah Ahmed", "Strategic Leadership", "Operations", "Manager Assignment", "2025-01-22", 80, "In Progress"],
  ["David Wilson", "Data Analytics Essentials", "Marketing", "Learning Plan", "2025-01-20", 100, "Completed"],
  ["Priya Sharma", "Cloud Architecture", "IT", "Self Enrollment", "2025-01-18", 45, "Active"],
  ["Michael Chen", "Project Management", "Finance", "HR Assignment", "2025-01-16", 20, "Pending Approval"],
  ["Ayesha Khan", "Digital Marketing", "Marketing", "Manager Assignment", "2025-01-15", 60, "In Progress"],
  ["James Lee", "Cybersecurity Basics", "IT", "Compliance Requirement", "2025-01-14", 0, "Waitlisted"],
  ["Fatima Ali", "Customer Experience", "Customer Support", "Self Enrollment", "2025-01-12", 100, "Completed"],
  ["Robert Kim", "Financial Planning", "Finance", "Learning Plan", "2025-01-10", 35, "Active"],
  ["Maria Garcia", "People Management", "Human Resources", "Manager Assignment", "2025-01-08", 0, "Dropped"],
  ["Daniel Park", "AI for Business", "Strategy", "Self Enrollment", "2025-01-05", 75, "In Progress"],
];
const DESIGN_PENDING: DesignRow[] = [
  ["Lisa Wong", "Data Analytics Essentials", "Operations", "Self Enrollment", "2025-01-15", 0, "Pending Approval"],
  ["Ahmed Raza", "AI for Business", "Strategy", "Manager Assignment", "2025-01-15", 0, "Pending Approval"],
  ["Sophie Martin", "People Management", "Human Resources", "Self Enrollment", "2025-01-14", 0, "Pending Approval"],
  ["Kenji Tanaka", "Cloud Architecture", "IT", "Self Enrollment", "2025-01-14", 0, "Pending Approval"],
];

/*
 * Status quotas by month enrolled. Columns: Completed, Dropped, Pending, Waitlisted, Active, In Progress.
 * Totals: 339 / 34 / 48 / 77 / 323 / 463 = 1,284. Months: Nov–Jan match the chart; Aug–Oct + archive match it too.
 */
const QUOTAS: [string, number[]][] = [
  ["pre", [200, 10, 0, 0, 0, 281]],
  ["2024-08", [25, 3, 0, 0, 0, 28]],
  ["2024-09", [30, 4, 0, 0, 3, 40]],
  ["2024-10", [34, 4, 0, 0, 20, 50]],
  ["2024-11", [30, 6, 0, 15, 60, 43]],
  ["2024-12", [18, 5, 18, 22, 120, 5]],
  ["2025-01", [2, 2, 30, 40, 120, 16]],
];
const STATUS_COLS: EnrollmentStatus[] = ["Completed", "Dropped", "Pending Approval", "Waitlisted", "Active", "In Progress"];
/* when completed enrollments finished: completedMonth ← enrolledMonth counts */
const COMPLETION_PLAN: Record<string, Record<string, number>> = {
  "2024-11": { pre: 30, "2024-08": 9 },
  "2024-12": { pre: 100, "2024-08": 10, "2024-09": 20, "2024-10": 10 },
  "2025-01": { pre: 70, "2024-08": 6, "2024-09": 10, "2024-10": 24, "2024-11": 30, "2024-12": 18, "2025-01": 2 },
};
/* when dropped enrollments were dropped */
const DROP_PLAN: Record<string, Record<string, number>> = {
  "2025-01": { "2025-01": 2, "2024-12": 3, "2024-11": 2, "2024-10": 2 },
  "2024-12": { "2024-12": 2, "2024-11": 4, "2024-10": 2, "2024-09": 3 },
  older: { pre: 10, "2024-08": 3, "2024-09": 1 },
};
const ACTIVE_LEARNERS = 892;
const JAN_ONLY_LEARNERS = 66;
const AUTO_TOTAL = 310;
const AUTO_BY_MONTH: Record<string, number> = { "2025-01": 46, "2024-12": 40 };
const REQUESTED_BY_MONTH: Record<string, number> = { "2025-01": 30, "2024-12": 25 };

const FIRST = ["Aarav", "Abir", "Adnan", "Aisha", "Alex", "Alina", "Amir", "Ana", "Anika", "Arif", "Asif", "Ben", "Carla", "Chloe", "Daniela", "Dev", "Diego", "Elena", "Emma", "Ethan", "Farah", "Fiona", "Grace", "Hana", "Hasan", "Ian", "Imran", "Isha", "Ivy", "Jamal", "Jin", "Joy", "Kabir", "Kamal", "Karim", "Laila", "Leo", "Lina", "Lucas", "Maya", "Mehedi", "Mina", "Nabil", "Nadia", "Noah", "Nora", "Omar", "Priyanka", "Rafi", "Rahul", "Rania", "Ravi", "Rina", "Rohan", "Ruby", "Sadia", "Samir", "Sara", "Shuvo", "Sofia", "Sumi", "Tahmid", "Tara", "Tomas", "Yara", "Yusuf", "Zain", "Zara"];
const LAST = ["Ahmed", "Akter", "Ali", "Begum", "Bose", "Chen", "Chowdhury", "Das", "Dutta", "Garcia", "Gomez", "Haque", "Hossain", "Islam", "Jahan", "Kabir", "Karim", "Khan", "Kim", "Lopez", "Malik", "Mitra", "Molla", "Nguyen", "Park", "Patel", "Rahman", "Roy", "Saha", "Sarkar", "Sen", "Singh", "Smith", "Sultana", "Talukder", "Wong"];

interface Draft extends Omit<Enrollment, "id" | "learner" | "learnerId" | "department" | "course" | "source" | "requested"> { month: string; design?: DesignRow; requested?: boolean }

function build(): { records: Enrollment[]; archive: ArchivedEnrollment[] } {
  const rnd = mulberry32(1717);
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const monthDay = (month: string, maxDay?: number) => {
    if (month === "pre") return iso(2024, 2 + Math.floor(rnd() * 6), 1 + Math.floor(rnd() * 28));
    const [y, m] = month.split("-").map(Number);
    const last = maxDay ?? new Date(y, m, 0).getDate();
    return iso(y, m, 1 + Math.floor(rnd() * last));
  };

  /* 1. drafts with statuses by month */
  const drafts: Draft[] = [];
  const designByStatus = new Map<EnrollmentStatus, DesignRow[]>();
  [...DESIGN, ...DESIGN_PENDING].forEach((r) => designByStatus.set(r[6], [...(designByStatus.get(r[6]) ?? []), r]));
  for (const [month, counts] of QUOTAS) {
    counts.forEach((n, ci) => {
      const status = STATUS_COLS[ci];
      for (let k = 0; k < n; k++) {
        const design = month === "2025-01" ? designByStatus.get(status)?.shift() : undefined;
        // pending requests shown in the design are the newest; later January requests were all approved
        const enrolledOn = design ? design[4] : status === "Pending Approval" && month === "2025-01" ? monthDay(month, 13) : monthDay(month, month === "2025-01" ? 27 : undefined);
        drafts.push({ month, design, enrolledOn, dueDate: "", status, progress: 0, completedOn: null, droppedOn: null });
      }
    });
  }

  /* 2. completion and drop dates */
  const take = (status: EnrollmentStatus, month: string, n: number) => drafts.filter((d) => d.status === status && d.month === month && !d.completedOn && !d.droppedOn).slice(0, n);
  for (const [cm, from] of Object.entries(COMPLETION_PLAN)) {
    for (const [em, n] of Object.entries(from)) {
      for (const d of take("Completed", em, n)) {
        const [y, m] = cm.split("-").map(Number);
        const design = d.design;
        d.completedOn = design ? addDays(design[4], 4) : iso(y, m, 1 + Math.floor(rnd() * (cm === "2025-01" ? 27 : 28)));
        if (d.completedOn < d.enrolledOn) d.completedOn = addDays(d.enrolledOn, 3);
        if (d.completedOn > TODAY_ISO) d.completedOn = addDays(TODAY_ISO, -1);
      }
    }
  }
  for (const [dm, from] of Object.entries(DROP_PLAN)) {
    for (const [em, n] of Object.entries(from)) {
      for (const d of take("Dropped", em, n)) {
        const when = dm === "older" ? addDays(d.enrolledOn, 20 + Math.floor(rnd() * 40)) : (() => { const [y, m] = dm.split("-").map(Number); return iso(y, m, 1 + Math.floor(rnd() * (dm === "2025-01" ? 27 : 30))); })();
        d.droppedOn = d.design ? "2025-01-20" : when < d.enrolledOn ? addDays(d.enrolledOn, 2) : when > TODAY_ISO ? TODAY_ISO : dm === "older" && when >= "2024-12-01" ? "2024-11-28" : when;
      }
    }
  }

  /* 3. due dates: exactly 73 in-progress/active overdue (40 before Dec 31), 12 January completions were overdue at year end */
  const live = drafts.filter((d) => (d.status === "In Progress" || d.status === "Active") && !d.design && d.month !== "2025-01");
  live.forEach((d, i) => {
    if (i < 40) d.dueDate = iso(2024, 12, 2 + (i % 28));
    else if (i < 73) d.dueDate = iso(2025, 1, 2 + ((i - 40) % 25));
    else d.dueDate = addDays(TODAY_ISO, 14 + Math.floor(rnd() * 150));
  });
  const janDone = drafts.filter((d) => d.status === "Completed" && d.completedOn && d.completedOn >= MONTH_START && !d.design);
  janDone.forEach((d, i) => { d.dueDate = i < 12 ? iso(2024, 12, 5 + i) : addDays(d.completedOn!, 5 + Math.floor(rnd() * 60)); });
  for (const d of drafts) {
    if (d.dueDate) continue;
    if (d.design) d.dueDate = addDays(d.design[4], 75);
    else if (d.status === "Completed") d.dueDate = addDays(d.completedOn!, 3 + Math.floor(rnd() * 40));
    else d.dueDate = d.enrolledOn > "2024-12-15" || d.status !== "Dropped" ? addDays(TODAY_ISO, 20 + Math.floor(rnd() * 120)) : addDays(d.enrolledOn, 90);
    if (d.status === "Dropped" && d.dueDate < "2024-12-31") d.dueDate = addDays(d.droppedOn!, 60);
  }

  /* 4. progress */
  for (const d of drafts) {
    d.progress = d.design ? d.design[5] : d.status === "Completed" ? 100 : d.status === "In Progress" ? 5 + Math.floor(rnd() * 90) : d.status === "Dropped" ? Math.floor(rnd() * 50) : 0;
  }

  /* 5. sources: 310 automatic (46 in Jan, 40 in Dec); requests 30 in Jan, 25 in Dec */
  const sources: AssignmentSource[] = new Array(drafts.length);
  const manual: AssignmentSource[] = ["Manager Assignment", "Self Enrollment", "HR Assignment"];
  const designAuto = (m: string) => drafts.filter((d) => d.design && d.month === m && AUTO_SOURCES.includes(d.design[3])).length;
  const byMonth = (m: string) => drafts.map((d, i) => ({ d, i })).filter(({ d }) => d.month === m && !d.design);
  let autoLeft = AUTO_TOTAL - drafts.filter((d) => d.design && AUTO_SOURCES.includes(d.design[3])).length;
  drafts.forEach((d, i) => { if (d.design) sources[i] = d.design[3]; });
  for (const [m, n] of Object.entries(AUTO_BY_MONTH)) {
    const pool = byMonth(m).filter(({ d }) => d.status !== "Pending Approval");
    pool.slice(0, n - designAuto(m)).forEach(({ i }) => (sources[i] = pick(AUTO_SOURCES)));
    autoLeft -= n - designAuto(m);
  }
  const olderPool = drafts.map((d, i) => ({ d, i })).filter(({ d, i }) => !sources[i] && !(d.month in AUTO_BY_MONTH));
  for (let k = olderPool.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [olderPool[k], olderPool[j]] = [olderPool[j], olderPool[k]]; }
  olderPool.slice(0, autoLeft).forEach(({ i }) => (sources[i] = pick(AUTO_SOURCES)));
  drafts.forEach((_, i) => { if (!sources[i]) sources[i] = pick(manual); });
  // automatic assignments never wait for approval
  drafts.forEach((d, i) => { if (d.status === "Pending Approval" && AUTO_SOURCES.includes(sources[i]) && !d.design) sources[i] = pick(manual); });
  for (const [m, n] of Object.entries(REQUESTED_BY_MONTH)) {
    const pend = byMonth(m).filter(({ d }) => d.status === "Pending Approval");
    const extra = byMonth(m).filter(({ d, i }) => d.status !== "Pending Approval" && !AUTO_SOURCES.includes(sources[i]) && d.status !== "Waitlisted");
    const designPend = drafts.filter((d) => d.design && d.month === m && d.status === "Pending Approval").length;
    pend.forEach(({ d }) => (d.requested = true));
    extra.slice(0, Math.max(0, n - pend.length - designPend)).forEach(({ d }) => (d.requested = true));
  }
  drafts.forEach((d) => { if (d.design && d.status === "Pending Approval") d.requested = true; });

  /* 6. courses with fixed totals */
  const courseBag = COURSE_COUNTS.flatMap(([c, n]) => Array.from({ length: n - drafts.filter((d) => d.design?.[1] === c).length }, () => c));
  for (let k = courseBag.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [courseBag[k], courseBag[j]] = [courseBag[j], courseBag[k]]; }
  let cb = 0;
  const courses = drafts.map((d) => d.design?.[1] ?? courseBag[cb++]);

  /* 7. learners: 892 distinct with an active (not dropped) enrollment; 66 of them only enrolled this month */
  const names = new Set<string>([...DESIGN, ...DESIGN_PENDING].map((r) => r[0]));
  const newName = () => { let n: string; do n = `${pick(FIRST)} ${pick(LAST)}`; while (names.has(n)); names.add(n); return n; };
  interface Learner { id: string; name: string; dept: string; courses: Set<string> }
  const learners: Learner[] = [];
  const mk = (name: string, dept: string): Learner => { const l = { id: `ln-${learners.length + 1}`, name, dept, courses: new Set<string>() }; learners.push(l); return l; };
  const owner: (Learner | null)[] = drafts.map(() => null);
  drafts.forEach((d, i) => { if (d.design) { owner[i] = mk(d.design[0], d.design[2]); owner[i]!.courses.add(courses[i]); } });
  const designJanOnly = learners.filter((_, k) => drafts.find((d) => d.design?.[0] === learners[k].name)?.status !== "Dropped").length;
  const deptWeights = [12, 9, 11, 7, 13, 5, 4, 10, 12, 3, 8, 6];
  const pickDept = () => { let r = rnd() * deptWeights.reduce((s, w) => s + w, 0); for (let k = 0; k < deptWeights.length; k++) { r -= deptWeights[k]; if (r < 0) return ENROLL_DEPARTMENTS[k]; } return ENROLL_DEPARTMENTS[0]; };
  const idx = (f: (d: Draft) => boolean) => drafts.map((d, i) => ({ d, i })).filter(({ d, i }) => !owner[i] && f(d)).map(({ i }) => i);
  const janLive = idx((d) => d.month === "2025-01" && d.status !== "Dropped");
  const preLive = idx((d) => d.month !== "2025-01" && d.status !== "Dropped");
  const janOnly: Learner[] = [];
  janLive.slice(0, JAN_ONLY_LEARNERS - designJanOnly).forEach((i) => { const l = mk(newName(), pickDept()); janOnly.push(l); owner[i] = l; l.courses.add(courses[i]); });
  const veterans: Learner[] = [];
  preLive.slice(0, ACTIVE_LEARNERS - JAN_ONLY_LEARNERS).forEach((i) => { const l = mk(newName(), pickDept()); veterans.push(l); owner[i] = l; l.courses.add(courses[i]); });
  drafts.forEach((_, i) => {
    if (owner[i]) return;
    let l: Learner;
    let guard = 0;
    do l = pick(veterans); while (l.courses.has(courses[i]) && guard++ < 50);
    owner[i] = l;
    l.courses.add(courses[i]);
  });

  /* 8. assemble, design rows first then newest first */
  const order = drafts.map((_, i) => i).sort((a, b) => {
    const da = drafts[a].design ? DESIGN.indexOf(drafts[a].design!) : -1;
    const db = drafts[b].design ? DESIGN.indexOf(drafts[b].design!) : -1;
    if (da >= 0 || db >= 0) return (da >= 0 ? da : 999) - (db >= 0 ? db : 999);
    return drafts[b].enrolledOn.localeCompare(drafts[a].enrolledOn);
  });
  const records: Enrollment[] = order.map((i, k) => {
    const d = drafts[i];
    return { id: `en-${k + 1}`, learner: owner[i]!.name, learnerId: owner[i]!.id, department: owner[i]!.dept, course: courses[i], source: sources[i], enrolledOn: d.enrolledOn, dueDate: d.dueDate, status: d.status, progress: d.progress, completedOn: d.completedOn, droppedOn: d.droppedOn, requested: !!d.requested };
  });

  /* 9. archive: completions Aug 52, Sep 76, Oct 96, Nov 73; of which enrolled Aug 30, Sep 35, Oct 20 */
  const ARCHIVE: [string, string, number][] = [
    ["2024-08", "pre", 52],
    ["2024-09", "2024-08", 30], ["2024-09", "pre", 46],
    ["2024-10", "2024-09", 35], ["2024-10", "pre", 61],
    ["2024-11", "2024-10", 20], ["2024-11", "pre", 53],
  ];
  const archive: ArchivedEnrollment[] = [];
  for (const [cm, em, n] of ARCHIVE) for (let k = 0; k < n; k++) archive.push({ id: `ar-${archive.length + 1}`, department: pickDept(), source: rnd() < 0.24 ? pick(AUTO_SOURCES) : pick(manual), course: pick(ENROLL_COURSES), enrolledMonth: em === "pre" ? "2024-06" : em, completedMonth: cm });
  return { records, archive };
}

const BUILT = build();
export const ENROLLMENTS: Enrollment[] = BUILT.records;
export const ENROLLMENT_ARCHIVE: ArchivedEnrollment[] = BUILT.archive;

const at = (d: number, h: number, m: number) => new Date(2025, 0, d, h, m).getTime();
export const ENROLLMENT_UPDATES: EnrollmentUpdate[] = [
  { id: "eu-1", learner: "Sarah Ahmed", text: "enrollment approved", detail: "for Strategic Leadership", kind: "approved", department: "Operations", course: "Strategic Leadership", at: at(28, 12, 0) },
  { id: "eu-2", learner: "Michael Chen", text: "requested enrollment", detail: "for Project Management", kind: "requested", department: "Finance", course: "Project Management", at: at(28, 10, 0) },
  { id: "eu-3", learner: "James Lee", text: "was waitlisted for", detail: "Cybersecurity Basics", kind: "waitlisted", department: "IT", course: "Cybersecurity Basics", at: at(28, 8, 0) },
  { id: "eu-4", learner: "Ayesha Khan", text: "completed Digital Marketing", detail: "", kind: "completed", department: "Marketing", course: "Digital Marketing", at: at(28, 6, 0) },
  { id: "eu-5", learner: "Fatima Ali", text: "enrolled in Customer Experience", detail: "", kind: "enrolled", department: "Customer Support", course: "Customer Experience", at: at(27, 14, 0) },
  { id: "eu-6", learner: "Robert Kim", text: "was assigned Financial Planning", detail: "through a learning plan", kind: "assigned", department: "Finance", course: "Financial Planning", at: at(26, 11, 20) },
  { id: "eu-7", learner: "Maria Garcia", text: "withdrew from", detail: "People Management", kind: "dropped", department: "Human Resources", course: "People Management", at: at(25, 16, 5) },
  { id: "eu-8", learner: "Daniel Park", text: "started AI for Business", detail: "", kind: "enrolled", department: "Strategy", course: "AI for Business", at: at(24, 9, 40) },
];
