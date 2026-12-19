// Screen 24 — Audit Reports & Exports. "Today" is Oct 10, 2025, 12:30 (the policy review on
// Oct 24 is "in 14 days" and the daily schedule's next run is Oct 11).
//
// The audit log itself (~33k events, Aug 1 – Oct 10) is generated deterministically on the
// client — it is far too large for the store. Events created by actions on this screen are
// stored in `org.auditEvents` and merged in.

export type AuditCategory = "User Actions" | "Learning Content" | "Compliance" | "Access Control" | "Imports/Exports" | "Other";
export type Severity = "Low" | "Medium" | "High";
export type EventStatus = "Success" | "Failed";
export type UserRole = "Employee" | "Manager" | "Trainer" | "HR Admin" | "IT Admin" | "System";
export type ExportFormat = "CSV" | "PDF" | "XLSX";
export type JobStatus = "Completed" | "Processing" | "Failed";
export type FlagStatus = "Open" | "Investigating" | "Resolved" | "Dismissed";

export interface AuditEvent {
  id: string;
  at: number;
  user: string;
  role: UserRole;
  department: string;
  module: string;
  action: string;
  target: string;
  category: AuditCategory;
  severity: Severity;
  status: EventStatus;
  /** counts as compliance evidence */
  evidence: boolean;
  ip: string;
}

export interface ExportJob {
  id: string;
  fileName: string;
  format: ExportFormat;
  initiatedBy: string;
  status: JobStatus;
  createdAt: number;
  rows: number;
  scope: string;
}

export interface FlaggedEvent {
  id: string;
  at: number;
  actor: string;
  event: string;
  detail: string;
  department: string;
  category: AuditCategory;
  role: UserRole;
  severity: Severity;
  status: FlagStatus;
  resolvedAt: number | null;
  note: string | null;
}

export interface ScheduledReport {
  id: string;
  name: string;
  frequency: "Daily" | "Weekly" | "Monthly";
  nextRun: number;
  format: ExportFormat;
  recipients: string;
  status: "Active" | "Paused";
  createdAt: number;
  lastRun: number | null;
}

export interface RetentionDataset {
  id: string;
  name: string;
  owner: string;
  retentionYears: number;
  records: number;
  /** completed retention verifications */
  verifications: number[];
}

export interface RetentionSettings {
  id: string;
  auditYears: number;
  consentCheckedAt: number;
  archiveSyncedAt: number;
  policyReviewDue: number;
  policyReviewedAt: number;
}

export interface ComplianceShare {
  id: string;
  recipients: string;
  report: string;
  at: number;
  by: string;
}

const at = (y: number, m: number, d: number, h = 10, min = 0) => new Date(y, m - 1, d, h, min).getTime();
export const HOUR_MS = 3_600_000;
export const DAY_MS = 24 * HOUR_MS;
export const AUDIT_NOW = at(2025, 10, 10, 12, 30);
export const VERIFY_WINDOW_DAYS = 30;

export const AUDIT_CATEGORIES: AuditCategory[] = ["User Actions", "Learning Content", "Compliance", "Access Control", "Imports/Exports", "Other"];
export const SEVERITIES: Severity[] = ["Low", "Medium", "High"];
export const EVENT_STATUSES: EventStatus[] = ["Success", "Failed"];
export const USER_ROLES: UserRole[] = ["Employee", "Manager", "Trainer", "HR Admin", "IT Admin", "System"];
export const AUDIT_DEPARTMENTS = ["Marketing", "Sales", "Content", "Finance", "IT", "HR", "Learning", "Operations", "Engineering", "Customer Success", "Product", "Legal & Compliance"];

export const AUDIT_PHOTOS: Record<string, string> = {
  "Rahim Uddin": "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80",
  "Sarah Khan": "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80",
  "Tanvir Ahmed": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
  "Nusrat Jahan": "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&auto=format&fit=crop&q=80",
  "Kevin Chen": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
  "Fatima Noor": "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80",
  "Mohammad Ali": "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80",
  "Ayesha Rahman": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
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

/* ---------------- event templates ---------------- */

interface Template { module: string; action: string; target: string[]; roles: UserRole[]; w: number; severity?: [number, number]; fail?: number }
const COURSES = ["Leadership 101", "Data Literacy", "Digital Marketing", "Customer Excellence", "Agile Basics", "Cyber Awareness", "Presentation Skills", "Excel Essentials", "Sales Mastery", "Code of Conduct Refresher"];
const PLANS = ["New Manager Plan", "Sales Onboarding", "Data Skills Path", "Leadership Track", "Engineering Ramp-up"];
const POLICIES = ["Code of Conduct", "Data Privacy Policy", "Anti-Bribery Policy", "Information Security", "Health & Safety", "Remote Work Policy"];
const ASSESSMENTS = ["Q3 Skills Check", "Compliance Quiz", "Product Knowledge Test", "Security Assessment", "Onboarding Quiz"];
const REPORTS = ["Completion Report", "Learner Progress", "Compliance Summary", "Budget Report", "Engagement Report"];
const SETTINGS = ["Branding", "Notification Rules", "SSO Configuration", "Learning Calendar", "Email Templates"];
const TEMPLATES: Record<AuditCategory, Template[]> = {
  "User Actions": [
    { module: "Enrollments", action: "User Enrolled", target: COURSES, roles: ["Employee", "Manager"], w: 6 },
    { module: "Enrollments", action: "Enrollment Dropped", target: COURSES, roles: ["Employee"], w: 1 },
    { module: "Authentication", action: "Login Success", target: ["Web portal", "Mobile app"], roles: ["Employee", "Manager", "Trainer"], w: 7 },
    { module: "Authentication", action: "Login Failed", target: ["Web portal", "Mobile app"], roles: ["Employee", "Manager"], w: 1, severity: [0, 0.35], fail: 1 },
    { module: "Authentication", action: "Password Reset", target: ["Self-service"], roles: ["Employee"], w: 1, severity: [0.25, 0] },
    { module: "Profile", action: "Profile Updated", target: ["Contact details", "Skills profile", "Photo"], roles: ["Employee"], w: 2 },
    { module: "Assessments", action: "Assessment Submitted", target: ASSESSMENTS, roles: ["Employee"], w: 3 },
  ],
  "Learning Content": [
    { module: "Courses", action: "Course Approved", target: COURSES, roles: ["Manager", "HR Admin"], w: 2 },
    { module: "Courses", action: "Course Published", target: COURSES, roles: ["Trainer", "HR Admin"], w: 2 },
    { module: "Courses", action: "Course Updated", target: COURSES, roles: ["Trainer"], w: 4 },
    { module: "Learning Plans", action: "Plan Assigned", target: PLANS, roles: ["Manager", "HR Admin"], w: 3 },
    { module: "Assessments", action: "Assessment Created", target: ASSESSMENTS, roles: ["Trainer"], w: 2 },
    { module: "Assessments", action: "Assessment Deleted", target: ASSESSMENTS, roles: ["Trainer"], w: 0.4, severity: [0.8, 0] },
  ],
  Compliance: [
    { module: "Compliance", action: "Policy Acknowledged", target: POLICIES, roles: ["Employee", "Manager"], w: 6 },
    { module: "Compliance", action: "Training Completed", target: POLICIES, roles: ["Employee"], w: 5 },
    { module: "Compliance", action: "Attestation Signed", target: POLICIES, roles: ["Manager"], w: 2 },
    { module: "Compliance", action: "Policy Updated", target: POLICIES, roles: ["HR Admin"], w: 0.3, severity: [0.9, 0] },
  ],
  "Access Control": [
    { module: "Access Control", action: "Role Changed", target: [], roles: ["IT Admin", "HR Admin"], w: 3, severity: [0.7, 0.05] },
    { module: "Access Control", action: "Permission Granted", target: [], roles: ["IT Admin"], w: 2, severity: [0.5, 0.05] },
    { module: "Access Control", action: "Permission Revoked", target: [], roles: ["IT Admin"], w: 1, severity: [0.4, 0] },
    { module: "Authentication", action: "SSO Login", target: ["Okta", "Azure AD"], roles: ["Employee", "Manager", "Trainer"], w: 6 },
  ],
  "Imports/Exports": [
    { module: "Learning Plans", action: "Learner Imported", target: ["Bulk Import (40)", "Bulk Import (85)", "Bulk Import (120)"], roles: ["HR Admin", "System"], w: 2 },
    { module: "Reports", action: "Report Exported", target: REPORTS, roles: ["Manager", "HR Admin"], w: 5, fail: 0.04 },
    { module: "Users", action: "User Sync", target: ["HRIS nightly sync"], roles: ["System"], w: 3, fail: 0.03 },
    { module: "Reports", action: "Data Exported", target: ["Learner records", "Completion data", "Audit log"], roles: ["HR Admin"], w: 1, severity: [0.5, 0.05] },
  ],
  Other: [
    { module: "Settings", action: "Settings Changed", target: SETTINGS, roles: ["HR Admin", "IT Admin"], w: 2, severity: [0.4, 0] },
    { module: "Announcements", action: "Announcement Posted", target: ["Learning Week", "Policy reminder", "New courses"], roles: ["HR Admin"], w: 2 },
    { module: "Feedback", action: "Survey Sent", target: ["Course feedback", "Pulse survey"], roles: ["HR Admin", "Trainer"], w: 2 },
  ],
};

const FIRST = ["Rafiq", "Nadia", "Imran", "Farzana", "Arif", "Shirin", "Kamal", "Tahmina", "Jamal", "Rumana", "Sabbir", "Lamia", "Hasan", "Sumaiya", "Omar", "Maliha", "Zahid", "Nabila", "Rashed", "Tania", "Daniel", "Emily", "Ryan", "Sophia", "Liam", "Olivia", "John", "Lisa", "Ethan", "Mia", "Arjun", "Priya"];
const LAST = ["Hossain", "Rahman", "Chowdhury", "Ahmed", "Islam", "Karim", "Haque", "Sarker", "Akter", "Smith", "Brown", "Taylor", "Lee", "Martin", "Patel", "Sharma", "Khan", "Das"];
const DEPT_W = [7, 9, 4, 5, 8, 5, 4, 10, 14, 9, 7, 3];

interface MonthSpec { from: number; to: number; cats: number[]; certificates: number }
const MONTHS: MonthSpec[] = [
  { from: at(2025, 8, 1, 0), to: at(2025, 9, 1, 0), cats: [3250, 2350, 1500, 1180, 980, 540], certificates: 560 },
  { from: at(2025, 9, 1, 0), to: at(2025, 10, 1, 0), cats: [3490, 2580, 1640, 1250, 1050, 566], certificates: 632 },
  // October up to the design's latest rows; the eight design events are added on top
  { from: at(2025, 10, 1, 0), to: at(2025, 10, 7, 13, 15), cats: [3994 - 2, 2995 - 3, 1996 - 1, 1497 - 1, 1248 - 1, 750], certificates: 844 - 1 },
];

const DESIGN: Omit<AuditEvent, "id" | "ip">[] = [
  { at: at(2025, 10, 10, 10, 24), user: "Rahim Uddin", role: "HR Admin", department: "Marketing", module: "Compliance", action: "Policy Updated", target: "Code of Conduct", category: "Compliance", severity: "Medium", status: "Success", evidence: true },
  { at: at(2025, 10, 10, 9, 18), user: "Sarah Khan", role: "Manager", department: "Sales", module: "Courses", action: "Course Approved", target: "Leadership 101", category: "Learning Content", severity: "Low", status: "Success", evidence: false },
  { at: at(2025, 10, 9, 16, 32), user: "Tanvir Ahmed", role: "HR Admin", department: "Content", module: "Learning Plans", action: "Learner Imported", target: "Bulk Import (120)", category: "Imports/Exports", severity: "Low", status: "Success", evidence: false },
  { at: at(2025, 10, 9, 14, 11), user: "Nusrat Jahan", role: "HR Admin", department: "Finance", module: "Certificates", action: "Certificate Issued", target: "Ayesha Rahman", category: "Learning Content", severity: "Low", status: "Success", evidence: true },
  { at: at(2025, 10, 9, 11, 5), user: "Kevin Chen", role: "IT Admin", department: "IT", module: "Access Control", action: "Role Changed", target: "John Smith", category: "Access Control", severity: "Medium", status: "Success", evidence: false },
  { at: at(2025, 10, 8, 20, 47), user: "Fatima Noor", role: "Employee", department: "HR", module: "Authentication", action: "Login Failed", target: "unknown@domain.com", category: "User Actions", severity: "High", status: "Failed", evidence: false },
  { at: at(2025, 10, 8, 15, 14), user: "Mohammad Ali", role: "Trainer", department: "Learning", module: "Assessments", action: "Assessment Deleted", target: "Q3 Skills Check", category: "Learning Content", severity: "Medium", status: "Success", evidence: false },
  { at: at(2025, 10, 7, 13, 22), user: "Ayesha Rahman", role: "Employee", department: "Marketing", module: "Enrollments", action: "User Enrolled", target: "Digital Marketing", category: "User Actions", severity: "Low", status: "Success", evidence: false },
];

let cache: AuditEvent[] | null = null;
/** the seeded audit log, newest first */
export function getBaseAuditEvents(): AuditEvent[] {
  if (cache) return cache;
  const rng = mulberry32(2424);
  const pick = <T,>(l: T[]) => l[Math.floor(rng() * l.length)];
  const people: { name: string; dept: string }[] = [];
  const deptTotal = DEPT_W.reduce((a, b) => a + b, 0);
  for (let i = 0; i < 420; i++) {
    let x = rng() * deptTotal;
    let d = 0;
    while ((x -= DEPT_W[d]) > 0) d++;
    people.push({ name: `${pick(FIRST)} ${pick(LAST)}`, dept: AUDIT_DEPARTMENTS[d] });
  }
  const hourW = Array.from({ length: 24 }, (_, h) => (h >= 8 && h <= 18 ? 6 : h >= 6 && h <= 21 ? 2 : 0.4));
  const hourTotal = hourW.reduce((a, b) => a + b, 0);
  const out: AuditEvent[] = [];
  let n = 0;
  const ip = () => `10.${Math.floor(rng() * 40)}.${Math.floor(rng() * 255)}.${Math.floor(rng() * 255)}`;
  for (const m of MONTHS) {
    const days = Math.ceil((m.to - m.from) / DAY_MS);
    const time = () => {
      for (;;) {
        let x = rng() * hourTotal;
        let h = 0;
        while ((x -= hourW[h]) > 0) h++;
        const t = m.from + Math.floor(rng() * days) * DAY_MS + h * HOUR_MS + Math.floor(rng() * 60) * 60_000;
        if (t < m.to) return t;
      }
    };
    AUDIT_CATEGORIES.forEach((cat, ci) => {
      const temps = TEMPLATES[cat];
      const tw = temps.reduce((s, t) => s + t.w, 0);
      const certs = cat === "Learning Content" ? m.certificates : 0;
      for (let k = 0; k < m.cats[ci]; k++) {
        let t: Template;
        if (k < certs) t = { module: "Certificates", action: "Certificate Issued", target: [], roles: ["HR Admin", "System"], w: 0 };
        else { let x = rng() * tw; t = temps.find((c) => (x -= c.w) <= 0) ?? temps[0]; }
        const role = pick(t.roles);
        const person = role === "System" ? { name: "System", dept: "IT" } : pick(people);
        const sev = t.severity ?? [0.06, 0.005];
        const r = rng();
        const severity: Severity = r < sev[1] ? "High" : r < sev[1] + sev[0] ? "Medium" : "Low";
        const failed = rng() < (t.fail ?? 0.004);
        out.push({
          id: `ae-${++n}`, at: time(), user: person.name, role, department: person.dept, module: t.module, action: t.action,
          target: t.target.length ? pick(t.target) : pick(people).name, category: cat, severity: failed && t.action === "Login Failed" && severity === "Low" ? "Medium" : severity,
          status: failed ? "Failed" : "Success", evidence: cat === "Compliance" || t.action === "Certificate Issued", ip: role === "System" ? "10.0.0.5" : ip(),
        });
      }
    });
  }
  DESIGN.forEach((e, k) => out.push({ ...e, id: `ae-d${k + 1}`, ip: `10.12.${40 + k}.${18 + k * 7}` }));
  cache = out.sort((a, b) => b.at - a.at);
  return cache;
}

/* ---------------- stored collections ---------------- */

const rng2 = mulberry32(9024);
const between = (a: number, b: number) => Math.round(a + rng2() * (b - a));
const pick2 = <T,>(l: T[]) => l[Math.floor(rng2() * l.length)];
const INITIATORS = ["Rahim Uddin", "Sarah Khan", "Tanvir Ahmed", "Kevin Chen", "Nusrat Jahan", "Ayesha Rahman", "Fatima Noor", "System schedule"];
const FILES: [string, ExportFormat][] = [["audit-log", "CSV"], ["compliance-evidence", "PDF"], ["training-activity", "XLSX"], ["user-access-report", "PDF"], ["certificate-audit", "CSV"], ["enrollment-history", "XLSX"], ["login-activity", "CSV"], ["policy-acknowledgements", "PDF"]];

function generateJobs(): ExportJob[] {
  const jobs: ExportJob[] = [
    { id: "ej-1", fileName: "audit-log-oct-2025", format: "CSV", initiatedBy: "Rahim Uddin", status: "Completed", createdAt: AUDIT_NOW - 2 * HOUR_MS, rows: 12_472, scope: "Oct 1 – Oct 31, 2025 · all events" },
    { id: "ej-2", fileName: "compliance-evidence", format: "PDF", initiatedBy: "Sarah Khan", status: "Completed", createdAt: AUDIT_NOW - 5 * HOUR_MS, rows: 2_839, scope: "Compliance evidence · October" },
    { id: "ej-3", fileName: "training-activity-q3", format: "XLSX", initiatedBy: "Tanvir Ahmed", status: "Processing", createdAt: AUDIT_NOW - 8 * HOUR_MS, rows: 0, scope: "Learning content · Q3 2025" },
    { id: "ej-4", fileName: "user-access-report", format: "PDF", initiatedBy: "Kevin Chen", status: "Completed", createdAt: AUDIT_NOW - 26 * HOUR_MS, rows: 1_496, scope: "Access control · October" },
    { id: "ej-5", fileName: "certificate-audit", format: "CSV", initiatedBy: "Nusrat Jahan", status: "Failed", createdAt: AUDIT_NOW - 30 * HOUR_MS, rows: 0, scope: "Certificates issued · October" },
  ];
  const span: [number, number, number][] = [[at(2025, 10, 1, 0), AUDIT_NOW - 31 * HOUR_MS, 164 - 5], [at(2025, 9, 1, 0), at(2025, 10, 1, 0), 146], [at(2025, 8, 1, 0), at(2025, 9, 1, 0), 131]];
  let n = jobs.length;
  for (const [a, b, count] of span) {
    for (let k = 0; k < count; k++) {
      const [base, format] = pick2(FILES);
      const t = between(a, b);
      const failed = rng2() < 0.05;
      jobs.push({ id: `ej-${++n}`, fileName: `${base}-${new Date(t).toLocaleString("en-US", { month: "short" }).toLowerCase()}-${new Date(t).getDate()}`, format, initiatedBy: pick2(INITIATORS), status: failed ? "Failed" : "Completed", createdAt: t, rows: failed ? 0 : between(120, 9000), scope: "Custom filters" });
    }
  }
  return jobs.sort((a, b) => b.createdAt - a.createdAt);
}
export const EXPORT_JOBS: ExportJob[] = generateJobs();

function generateFlags(): FlaggedEvent[] {
  const f = (id: number, t: number, actor: string, event: string, detail: string, department: string, category: AuditCategory, role: UserRole, severity: Severity, status: FlagStatus = "Open"): FlaggedEvent => ({ id: `fe-${id}`, at: t, actor, event, detail, department, category, role, severity, status, resolvedAt: status === "Resolved" || status === "Dismissed" ? t + between(HOUR_MS * 3, 3 * DAY_MS) : null, note: status === "Resolved" ? "Verified with the user — legitimate activity" : status === "Dismissed" ? "False positive" : null });
  const flags: FlaggedEvent[] = [
    f(1, at(2025, 10, 10, 8, 12), "Unknown User", "Multiple failed logins", "14 failed attempts in 6 minutes from 185.22.14.9", "IT", "User Actions", "Employee", "High"),
    f(2, at(2025, 10, 9, 17, 44), "John Smith", "Unusual data export", "Exported 8,400 learner records outside business hours", "Sales", "Imports/Exports", "Manager", "High", "Investigating"),
    f(3, at(2025, 10, 8, 11, 28), "Market Team", "Bulk user deletion", "36 user accounts removed in one batch", "Marketing", "Access Control", "HR Admin", "Medium"),
    f(4, at(2025, 10, 7, 9, 17), "Lisa Brown", "Permission escalation", "Granted herself the Report Viewer role", "Operations", "Access Control", "Manager", "Medium", "Investigating"),
    f(5, at(2025, 10, 6, 15, 41), "External IP", "Suspicious access location", "Sign-in from an unrecognised country", "Engineering", "User Actions", "Employee", "High"),
  ];
  const EVENTS: [string, string, AuditCategory, UserRole, Severity][] = [
    ["Multiple failed logins", "Repeated failed sign-ins", "User Actions", "Employee", "High"], ["Unusual data export", "Large export outside business hours", "Imports/Exports", "HR Admin", "High"],
    ["Permission escalation", "Role granted without approval", "Access Control", "Manager", "Medium"], ["Policy deleted", "Compliance policy removed", "Compliance", "HR Admin", "High"],
    ["Bulk enrollment removal", "Enrollments dropped in bulk", "Learning Content", "Trainer", "Medium"], ["Suspicious access location", "Sign-in from a new country", "User Actions", "Employee", "Medium"],
    ["After-hours admin change", "Settings changed at night", "Other", "IT Admin", "Medium"],
  ];
  let n = flags.length;
  const spans: [number, number, number][] = [[at(2025, 10, 1, 0), at(2025, 10, 6, 12), 23], [at(2025, 9, 1, 0), at(2025, 10, 1, 0), 20], [at(2025, 8, 1, 0), at(2025, 9, 1, 0), 15]];
  for (const [a, b, count] of spans) {
    for (let k = 0; k < count; k++) {
      const [event, detail, category, role, severity] = pick2(EVENTS);
      const t = between(a, b);
      const older = t < at(2025, 10, 1, 0);
      flags.push(f(++n, t, `${pick2(FIRST)} ${pick2(LAST)}`, event, detail, pick2(AUDIT_DEPARTMENTS), category, role, severity, older ? (rng2() < 0.8 ? "Resolved" : "Dismissed") : rng2() < 0.5 ? "Resolved" : rng2() < 0.5 ? "Investigating" : "Open"));
    }
  }
  return flags.sort((a, b) => b.at - a.at);
}
export const FLAGGED_EVENTS: FlaggedEvent[] = generateFlags();

const sched = (id: number, name: string, frequency: ScheduledReport["frequency"], nextRun: number, format: ExportFormat, recipients: string, status: ScheduledReport["status"], createdAt: number, lastRun: number | null): ScheduledReport => ({ id: `sr-${id}`, name, frequency, nextRun, format, recipients, status, createdAt, lastRun });
export const SCHEDULED_REPORTS: ScheduledReport[] = [
  sched(1, "Monthly Audit Log", "Monthly", at(2025, 11, 1, 6), "CSV", "HR-L&D Team", "Active", at(2024, 1, 15), at(2025, 10, 1, 6)),
  sched(2, "Compliance Evidence", "Weekly", at(2025, 10, 17, 6), "PDF", "Compliance Team", "Active", at(2024, 3, 4), at(2025, 10, 10, 6)),
  sched(3, "User Activity Summary", "Monthly", at(2025, 11, 1, 7), "XLSX", "Department Admins", "Active", at(2024, 6, 10), at(2025, 10, 1, 7)),
  sched(4, "Certificate Issuance Report", "Weekly", at(2025, 10, 17, 7), "CSV", "L&D Managers", "Active", at(2025, 9, 22), at(2025, 10, 10, 7)),
  sched(5, "Access Control Changes", "Daily", at(2025, 10, 11, 5), "PDF", "IT Security", "Active", at(2025, 9, 15), at(2025, 10, 10, 5)),
  sched(6, "Training Completion Report", "Monthly", at(2025, 11, 1, 8), "XLSX", "Executives", "Paused", at(2024, 9, 2), at(2025, 9, 1, 8)),
  sched(7, "Login Activity Digest", "Weekly", at(2025, 10, 13, 6), "CSV", "IT Security", "Active", at(2024, 11, 18), at(2025, 10, 6, 6)),
  sched(8, "Policy Acknowledgement Status", "Weekly", at(2025, 10, 14, 7), "PDF", "Compliance Team", "Active", at(2025, 2, 3), at(2025, 10, 7, 7)),
  sched(9, "Enrollment Changes", "Daily", at(2025, 10, 11, 6), "CSV", "L&D Managers", "Active", at(2025, 4, 21), at(2025, 10, 10, 6)),
  sched(10, "Export Job Ledger", "Monthly", at(2025, 11, 1, 9), "XLSX", "HR-L&D Team", "Active", at(2025, 6, 9), at(2025, 10, 1, 9)),
  sched(11, "Flagged Activity Summary", "Weekly", at(2025, 10, 13, 8), "PDF", "IT Security", "Active", at(2025, 10, 2), null),
  sched(12, "Quarterly Board Pack", "Monthly", at(2025, 11, 1, 10), "PDF", "Executives", "Active", at(2025, 7, 28), at(2025, 10, 1, 10)),
];

const DATASETS: [string, string, number, number][] = [
  ["Audit log", "IT Security", 7, 412_000], ["Login history", "IT Security", 2, 1_280_000], ["Course enrollments", "L&D", 7, 96_400], ["Assessment results", "L&D", 7, 61_200], ["Certificates", "L&D", 10, 18_900],
  ["Policy acknowledgements", "Compliance", 7, 44_100], ["Consent records", "Compliance", 7, 8_600], ["Training completions", "L&D", 7, 102_300], ["Exported reports", "HR-L&D", 1, 2_400], ["User profiles", "HR", 7, 860],
];
function generateDatasets(): RetentionDataset[] {
  const out: RetentionDataset[] = [];
  const zones = ["Primary", "Archive", "Backup", "EU replica", "Analytics"];
  let n = 0;
  DATASETS.forEach(([name, owner, years, records]) => zones.forEach((z) => out.push({ id: `rd-${++n}`, name: `${name} — ${z}`, owner, retentionYears: years, records: Math.round(records * (z === "Primary" ? 1 : z === "Analytics" ? 0.6 : 0.98)), verifications: [] })));
  // 49 of 50 verified in the last 30 days now; 48 of 50 were a month ago
  const notNow = new Set([37]);
  const notThen = new Set([12, 41]);
  out.forEach((d, i) => {
    if (!notThen.has(i)) d.verifications.push(between(AUDIT_NOW - 58 * DAY_MS, AUDIT_NOW - 31 * DAY_MS));
    if (!notNow.has(i)) d.verifications.push(between(AUDIT_NOW - 28 * DAY_MS, AUDIT_NOW - DAY_MS));
    else d.verifications.push(between(AUDIT_NOW - 90 * DAY_MS, AUDIT_NOW - 62 * DAY_MS));
    d.verifications.sort((a, b) => a - b);
  });
  return out;
}
export const RETENTION_DATASETS: RetentionDataset[] = generateDatasets();

export const RETENTION_SETTINGS: RetentionSettings[] = [{ id: "retention", auditYears: 7, consentCheckedAt: at(2025, 10, 9, 18), archiveSyncedAt: at(2025, 10, 10, 3), policyReviewDue: at(2025, 10, 24, 0), policyReviewedAt: at(2025, 4, 24) }];
