// Organization Admin / HR-L&D — Screen 11 (Reports).
// Seed data for the local server store (see lib/server/platformSeeds.ts).
// Monthly learning facts per department (with a per-course breakdown) drive the KPIs and
// charts; all-time course stats drive "Course Performance"; report records drive the
// distribution, activity feed and history. Everything is generated deterministically so
// the January 2025 view reproduces the design.

export const REPORT_MONTHS = ["2024-02", "2024-03", "2024-04", "2024-05", "2024-06", "2024-07", "2024-08", "2024-09", "2024-10", "2024-11", "2024-12", "2025-01"];
export const MONTH_LABEL: Record<string, string> = {
  "2024-02": "Feb", "2024-03": "Mar", "2024-04": "Apr", "2024-05": "May", "2024-06": "Jun", "2024-07": "Jul",
  "2024-08": "Aug", "2024-09": "Sep", "2024-10": "Oct", "2024-11": "Nov", "2024-12": "Dec", "2025-01": "Jan",
};
/** the charts show the last six months */
export const CHART_MONTHS = REPORT_MONTHS.slice(-6);
export const REPORTS_NOW = new Date(2025, 0, 31, 12, 0).getTime();
const HOUR = 3600_000;
const DAY = 24 * HOUR;

export const REPORT_DEPARTMENTS = [
  "Technology", "Operations", "Sales & Marketing", "Human Resources", "Finance", "Product",
  "Customer Success", "Legal & Compliance", "Data & Analytics", "Design", "Administration", "Information Security",
];
export const DEPARTMENT_HEADCOUNT: Record<string, number> = {
  Technology: 120, Operations: 110, "Sales & Marketing": 150, "Human Resources": 50, Finance: 90, Product: 65,
  "Customer Success": 85, "Legal & Compliance": 40, "Data & Analytics": 45, Design: 30, Administration: 25, "Information Security": 50,
};
export const REPORT_COURSES = [
  "Leadership Essentials", "Cybersecurity Awareness", "Data Privacy & Protection", "Agile Project Management",
  "Diversity & Inclusion", "Workplace Safety", "Customer Service Mastery", "Change Management",
];
export type ReportType = "Learning Performance" | "Compliance & Risk" | "Participation" | "Course Performance" | "Department Overview" | "Other";
export const REPORT_TYPES: ReportType[] = ["Learning Performance", "Compliance & Risk", "Participation", "Course Performance", "Department Overview", "Other"];

export interface CourseFact {
  enrollments: number;
  completions: number;
  hours: number;
  certificates: number;
}

/** one department in one month */
export interface OrgReportFact {
  id: string;
  /** yyyy-mm */
  month: string;
  department: string;
  /** distinct employees who took part in learning that month */
  participants: number;
  complianceRequired: number;
  complianceDone: number;
  courses: Record<string, CourseFact>;
}

/** all-time performance of a course in a department */
export interface OrgCourseStat {
  id: string;
  department: string;
  course: string;
  enrollments: number;
  completed: number;
  avgScore: number;
}

export interface OrgReport {
  id: string;
  title: string;
  type: ReportType;
  /** null = organization-wide */
  department: string | null;
  course: string | null;
  generatedBy: string;
  format: "PDF" | "XLSX" | "CSV";
  /** epoch ms */
  generatedAt: number;
}

export interface OrgReportSchedule {
  id: string;
  type: ReportType;
  frequency: "Weekly" | "Monthly" | "Quarterly";
  recipients: string;
  department: string | null;
  nextRun: string;
  active: boolean;
}

/* ---------------- monthly totals (all departments) ---------------- */

const ENROLL = [150, 160, 170, 165, 180, 190, 200, 210, 270, 220, 290, 320];
const COMPLETE = [60, 66, 71, 71, 79, 82, 88, 118, 178, 145, 214, 251];
const HOURS = [700, 720, 760, 780, 820, 860, 920, 1120, 1340, 1280, 1560, 1820];
const COMP_REQ = [400, 400, 410, 420, 430, 440, 450, 455, 460, 470, 480, 500];
const COMP_DONE = [336, 340, 349, 361, 370, 383, 392, 396, 405, 414, 425, 460];
const PARTICIPANTS = [420, 430, 440, 450, 460, 470, 480, 490, 500, 510, 522, 585];
const CERTS = [700, 720, 760, 800, 830, 860, 880, 920, 960, 990, 1035, 1180];

/** January enrollments / completions per department (the design's comparison chart) */
const JAN: [string, number, number][] = [
  ["Technology", 100, 92], ["Operations", 60, 51], ["Sales & Marketing", 50, 39], ["Human Resources", 25, 18], ["Finance", 25, 17], ["Product", 20, 13],
  ["Customer Success", 13, 8], ["Legal & Compliance", 12, 7], ["Data & Analytics", 6, 3], ["Design", 4, 2], ["Administration", 3, 1], ["Information Security", 2, 0],
];
const DEPT_WEIGHT = Object.fromEntries(JAN.map(([d, e]) => [d, e]));
const DEPT_RATE = Object.fromEntries(JAN.map(([d, e, c]) => [d, c / e || 0.3]));

/** all-time course performance (the design's table) */
const COURSE_STATS: [course: string, enrollments: number, completion: number, score: number][] = [
  ["Leadership Essentials", 245, 92, 88], ["Cybersecurity Awareness", 220, 85, 82], ["Data Privacy & Protection", 210, 78, 80], ["Agile Project Management", 180, 72, 76],
  ["Diversity & Inclusion", 165, 68, 74], ["Workplace Safety", 150, 66, 72], ["Customer Service Mastery", 140, 64, 70], ["Change Management", 120, 58, 68],
];
const COURSE_WEIGHT = Object.fromEntries(COURSE_STATS.map(([c, e]) => [c, e]));
const COURSE_RATE = Object.fromEntries(COURSE_STATS.map(([c, , r]) => [c, r / 100]));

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

/** apportion `total` but never above `caps[i]` (the excess goes to items with room) */
function apportionCapped(total: number, weights: number[], caps: number[]) {
  const out = apportion(total, weights).map((v, i) => Math.min(v, caps[i]));
  let left = total - out.reduce((a, b) => a + b, 0);
  for (let pass = 0; left > 0 && pass < 50; pass++) {
    for (let i = 0; i < out.length && left > 0; i++) if (out[i] < caps[i] && weights[i] > 0) { out[i]++; left--; }
  }
  return out;
}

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

function buildFacts(): OrgReportFact[] {
  const out: OrgReportFact[] = [];
  REPORT_MONTHS.forEach((month, m) => {
    const isJan = month === "2025-01";
    // December: Information Security had no learning activity (department coverage 11 of 12)
    const active = REPORT_DEPARTMENTS.map((d) => !(month === "2024-12" && d === "Information Security"));
    const e = isJan ? JAN.map(([, en]) => en) : apportion(ENROLL[m], REPORT_DEPARTMENTS.map((d, i) => (active[i] ? DEPT_WEIGHT[d] : 0)));
    const c = isJan ? JAN.map(([, , co]) => co) : apportionCapped(COMPLETE[m], REPORT_DEPARTMENTS.map((d, i) => e[i] * DEPT_RATE[d]), e);
    const h = apportion(HOURS[m], e);
    const cert = apportion(CERTS[m], c.map((v, i) => v + e[i] * 0.2));
    const heads = REPORT_DEPARTMENTS.map((d) => DEPARTMENT_HEADCOUNT[d]);
    const p = apportionCapped(PARTICIPANTS[m], REPORT_DEPARTMENTS.map((d, i) => heads[i] * (0.4 + DEPT_RATE[d] * 0.5) * (active[i] ? 1 : 0)), heads);
    const req = apportion(COMP_REQ[m], heads);
    const done = apportionCapped(COMP_DONE[m], req.map((r, i) => r * (0.8 + DEPT_RATE[REPORT_DEPARTMENTS[i]] * 0.2)), req);
    REPORT_DEPARTMENTS.forEach((dept, i) => {
      const ce = apportion(e[i], REPORT_COURSES.map((co) => COURSE_WEIGHT[co]));
      const cc = apportionCapped(c[i], REPORT_COURSES.map((co, k) => ce[k] * COURSE_RATE[co]), ce);
      const ch = apportion(h[i], ce);
      const ct = apportion(cert[i], cc.map((v, k) => v + ce[k] * 0.2));
      out.push({
        id: `rf-${month}-${i + 1}`,
        month,
        department: dept,
        participants: p[i],
        complianceRequired: req[i],
        complianceDone: done[i],
        courses: Object.fromEntries(REPORT_COURSES.map((co, k) => [co, { enrollments: ce[k], completions: cc[k], hours: ch[k], certificates: ct[k] }])),
      });
    });
  });
  return out;
}

function buildCourseStats(): OrgCourseStat[] {
  const out: OrgCourseStat[] = [];
  COURSE_STATS.forEach(([course, enrollments, completion, score]) => {
    const e = apportion(enrollments, REPORT_DEPARTMENTS.map((d) => DEPT_WEIGHT[d] + 2));
    const done = apportionCapped(Math.round((enrollments * completion) / 100), e.map((v, i) => v * (0.6 + DEPT_RATE[REPORT_DEPARTMENTS[i]] * 0.4)), e);
    REPORT_DEPARTMENTS.forEach((dept, i) => out.push({ id: `cs-${course.slice(0, 6).toLowerCase().replace(/\W/g, "")}-${i + 1}`, department: dept, course, enrollments: e[i], completed: done[i], avgScore: score }));
  });
  return out;
}

const PEOPLE = ["Sarah Khan", "Tanvir Ahmed", "Meher Afroz", "Rohan Das", "Imran Hossain", "Lisa Wong", "HR-L&D Manager"];
const TITLES: Record<ReportType, string[]> = {
  "Learning Performance": ["Monthly Learning Summary", "Learning Progress Report", "Quarterly Learning Review"],
  "Compliance & Risk": ["Compliance Training Report", "Overdue Compliance Report", "Policy Acknowledgement Report"],
  Participation: ["Employee Participation Report", "Active Learners Report"],
  "Course Performance": ["Course Performance Analysis", "Course Feedback Summary"],
  "Department Overview": ["Department Training Overview", "Department Scorecard"],
  Other: ["Training Hours Report", "Budget & Spend Snapshot"],
};
/** reports generated per month (Aug → Jan) and January's mix by type */
const REPORTS_PER_MONTH: [string, number][] = [["2024-08", 70], ["2024-09", 85], ["2024-10", 95], ["2024-11", 110], ["2024-12", 126], ["2025-01", 156]];
const TYPE_MIX: Record<ReportType, number> = { "Learning Performance": 55, "Compliance & Risk": 34, Participation: 28, "Course Performance": 23, "Department Overview": 11, Other: 5 };

function buildReports(): OrgReport[] {
  const rnd = mulberry32(156);
  const out: OrgReport[] = [];
  // the five most recent reports (the design's activity feed)
  const recent: [string, ReportType, string, number][] = [
    ["Monthly Learning Summary", "Learning Performance", "Sarah Khan", 2], ["Compliance Training Report", "Compliance & Risk", "Tanvir Ahmed", 5],
    ["Department Training Overview", "Department Overview", "Meher Afroz", 24], ["Course Performance Analysis", "Course Performance", "Rohan Das", 48], ["Training Hours Report", "Other", "Imran Hossain", 72],
  ];
  recent.forEach(([title, type, by, hours], i) =>
    out.push({ id: `rep-${i + 1}`, title, type, department: null, course: type === "Course Performance" ? REPORT_COURSES[0] : null, generatedBy: by, format: i % 2 ? "XLSX" : "PDF", generatedAt: REPORTS_NOW - hours * HOUR }),
  );
  for (const [month, count] of REPORTS_PER_MONTH) {
    const [y, mo] = month.split("-").map(Number);
    const start = new Date(y, mo - 1, 1, 9).getTime();
    const days = new Date(y, mo, 0).getDate();
    const isJan = month === "2025-01";
    const mix = apportion(count - (isJan ? recent.length : 0), REPORT_TYPES.map((t) => TYPE_MIX[t] - (isJan ? recent.filter((r) => r[1] === t).length : 0)));
    let k = 0;
    REPORT_TYPES.forEach((type, ti) => {
      for (let n = 0; n < mix[ti]; n++, k++) {
        const dayLimit = isJan ? days - 4 : days; // January's last days belong to the five recent reports
        const at = start + Math.floor(((k + 0.5) / count) * dayLimit) * DAY + Math.floor(rnd() * 8) * HOUR;
        const deptWide = rnd() < 0.4;
        const titles = TITLES[type];
        out.push({
          id: `rep-${out.length + 1}`,
          title: titles[Math.floor(rnd() * titles.length)],
          type,
          department: deptWide ? null : REPORT_DEPARTMENTS[Math.floor(rnd() * REPORT_DEPARTMENTS.length)],
          course: type === "Course Performance" ? REPORT_COURSES[Math.floor(rnd() * REPORT_COURSES.length)] : null,
          generatedBy: PEOPLE[Math.floor(rnd() * PEOPLE.length)],
          format: (["PDF", "XLSX", "CSV"] as const)[Math.floor(rnd() * 3)],
          generatedAt: Math.min(at, REPORTS_NOW - 80 * HOUR),
        });
      }
    });
  }
  return out;
}

export const ORG_REPORT_FACTS: OrgReportFact[] = buildFacts();
export const ORG_COURSE_STATS: OrgCourseStat[] = buildCourseStats();
export const ORG_REPORTS: OrgReport[] = buildReports();
export const ORG_REPORT_SCHEDULES: OrgReportSchedule[] = [
  { id: "sch-1", type: "Learning Performance", frequency: "Monthly", recipients: "leadership@acmecorp.com", department: null, nextRun: "2025-02-01", active: true },
  { id: "sch-2", type: "Compliance & Risk", frequency: "Weekly", recipients: "compliance@acmecorp.com", department: null, nextRun: "2025-02-03", active: true },
  { id: "sch-3", type: "Department Overview", frequency: "Quarterly", recipients: "tech-leads@acmecorp.com", department: "Technology", nextRun: "2025-04-01", active: true },
];
