/**
 * Organization Admin — Screen 20 (Approval Center).
 *
 * One record per approval request with its submit / review / decision timestamps, so pending counts, decisions
 * this week, review time, SLA compliance, the trend and "vs last week" figures are all derived from the same
 * records. SLA targets and auto-approval rules live in their own collection and feed the SLA compliance KPI.
 */

export type RequestType = "Course Enrollment" | "External Training Budget" | "Trainer Onboarding" | "Learning Plan Assignment" | "Certificate Issuance" | "Assessment Exception" | "Compliance Extension" | "Other Request";
export type RequestStatus = "Pending" | "Under Review" | "Approved" | "Rejected" | "Revoked" | "Cancelled";
export type Priority = "High" | "Medium" | "Low";
export type ActivityKind = "approved" | "rejected" | "submitted" | "review" | "revoked" | "policy" | "escalated";

export interface ApprovalRequest {
  id: string;
  title: string;
  type: RequestType;
  requester: string;
  department: string;
  submittedAt: number;
  priority: Priority;
  urgent: boolean;
  status: RequestStatus;
  reviewStartedAt: number | null;
  decidedAt: number | null;
  decidedBy: string | null;
  reason: string | null;
}

export interface ApprovalActivity {
  id: string;
  actor: string;
  text: string;
  detail: string;
  kind: ActivityKind;
  requestId: string | null;
  at: number;
}

export interface ApprovalPolicy {
  id: string;
  name: string;
  kind: "sla" | "auto-approve";
  /** sla: hours per priority */
  sla?: Record<Priority, number>;
  /** auto-approve: which requests qualify */
  requestType?: RequestType;
  priority?: Priority;
  active: boolean;
  createdAt: number;
}

export const APPROVAL_NOW = new Date(2025, 0, 28, 16, 0).getTime();
export const HOUR_MS = 3600_000;
export const DAY_MS = 24 * HOUR_MS;
export const WEEK_START = APPROVAL_NOW - 7 * DAY_MS;
export const PREV_WEEK_START = APPROVAL_NOW - 14 * DAY_MS;
export const MONTH_START = new Date(2025, 0, 1).getTime();
export const PREV_MONTH_START = new Date(2024, 11, 1).getTime();

export const REQUEST_TYPES: RequestType[] = ["Course Enrollment", "External Training Budget", "Trainer Onboarding", "Learning Plan Assignment", "Certificate Issuance", "Assessment Exception", "Compliance Extension", "Other Request"];
export const REQUEST_STATUSES: RequestStatus[] = ["Pending", "Under Review", "Approved", "Rejected", "Revoked", "Cancelled"];
export const PRIORITIES: Priority[] = ["High", "Medium", "Low"];
export const APPROVAL_DEPARTMENTS = ["Marketing", "IT & Product", "HR", "Operations", "Product", "Finance", "Legal & Compliance", "Sales", "Engineering", "Customer Support", "Data & Analytics", "Leadership"];
export const DEFAULT_SLA: Record<Priority, number> = { High: 24, Medium: 72, Low: 120 };
/** Sunday-starting weeks shown on the trend */
export const TREND_WEEKS = [new Date(2024, 11, 15), new Date(2024, 11, 22), new Date(2024, 11, 29), new Date(2025, 0, 5), new Date(2025, 0, 12), new Date(2025, 0, 19)].map((d) => d.getTime());

export const PEOPLE_PHOTOS: Record<string, string> = {
  "Sarah Ahmed": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
  "Michael Chen": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
  "Priya Sharma": "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80",
  "Ayesha Khan": "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&auto=format&fit=crop&q=80",
  "James Wilson": "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80",
  "Fatima Ali": "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80",
  "Daniel Kim": "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80",
  "Sophia Martinez": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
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
const at = (y: number, m: number, d: number, h = 10, min = 0) => new Date(y, m - 1, d, h, min).getTime();

const COURSES = ["Advanced Data Analytics", "Cloud Fundamentals", "Project Management", "Negotiation Skills", "UX Research", "Power BI Essentials", "Agile Coaching", "Public Speaking"];
const CERTS = ["AWS Certification", "PMP Exam", "Scrum Master Course", "CIPD Diploma", "Google Analytics Cert", "Six Sigma Green Belt"];
const TRAINERS = ["Dr. Emily Carter", "Rahim Uddin", "Lisa Wong", "Marco Silva", "Anita Roy"];
const PLANS = ["Leadership Plan", "Sales Excellence Plan", "Data Literacy Plan", "Onboarding Plan"];
const PEOPLE = ["John Rahman", "Nusrat Jahan", "Kevin Lee", "Rina Das", "Arif Hossain"];
const EXCEPTIONS = ["Retake Request", "Extra Time", "Alternate Date", "Remote Proctoring"];
const COMPLIANCE = ["Compliance Training", "Data Privacy Course", "Security Compliance", "Code of Conduct"];
const OTHER = ["Workshop Venue Change Request", "Learning Stipend Clarification", "Course Content Access Request", "Training Room Equipment Request"];
function titleFor(type: RequestType, pick: <T>(a: T[]) => T): string {
  switch (type) {
    case "Course Enrollment": return `${pick(COURSES)} enrollment request`;
    case "External Training Budget": return `External Training Budget for ${pick(CERTS)}`;
    case "Trainer Onboarding": return `New Trainer Onboarding (${pick(TRAINERS)})`;
    case "Learning Plan Assignment": return `Assign ${pick(PLANS)} to ${pick(PEOPLE)}`;
    case "Certificate Issuance": return `Certificate Issuance - ${pick(COURSES)}`;
    case "Assessment Exception": return `Assessment Exception (${pick(EXCEPTIONS)})`;
    case "Compliance Extension": return `${pick(COMPLIANCE)} Extension (${pick([14, 30, 45])} days)`;
    default: return pick(OTHER);
  }
}
const FIRST = ["Aarav", "Abir", "Adnan", "Alex", "Alina", "Amir", "Anika", "Arif", "Ben", "Carla", "Chloe", "Dev", "Diego", "Elena", "Emma", "Farah", "Grace", "Hana", "Hasan", "Imran", "Isha", "Jamal", "Jin", "Kabir", "Laila", "Leo", "Lina", "Maya", "Nabil", "Nadia", "Noah", "Omar", "Rafi", "Ravi", "Rina", "Rohan", "Sadia", "Samir", "Sara", "Tara", "Yusuf", "Zara"];
const LAST = ["Ahmed", "Akter", "Ali", "Chowdhury", "Das", "Garcia", "Haque", "Hossain", "Islam", "Karim", "Khan", "Kim", "Malik", "Nguyen", "Park", "Patel", "Rahman", "Roy", "Saha", "Sen", "Singh", "Wong"];
const APPROVERS = ["Sarah Khan", "Tanvir Ahmed", "Meher Afroz", "HR-L&D Manager"];

/* design rows: [title, type, requester, dept, submitted, priority, status, decided, urgent] */
type DesignRow = [string, RequestType, string, string, number, Priority, RequestStatus, number | null, boolean];
const DESIGN: DesignRow[] = [
  ["Advanced Data Analytics enrollment request", "Course Enrollment", "Sarah Ahmed", "Marketing", at(2025, 1, 28, 9, 10), "High", "Pending", null, true],
  ["External Training Budget for AWS Certification", "External Training Budget", "Michael Chen", "IT & Product", at(2025, 1, 27, 11, 30), "High", "Pending", null, true],
  ["New Trainer Onboarding (Dr. Emily Carter)", "Trainer Onboarding", "Priya Sharma", "HR", at(2025, 1, 26, 10, 0), "Medium", "Approved", at(2025, 1, 28, 14, 0), false],
  ["Assign Leadership Plan to John Rahman", "Learning Plan Assignment", "Ayesha Khan", "Operations", at(2025, 1, 25, 15, 20), "Medium", "Pending", null, false],
  ["Certificate Issuance - Product Management", "Certificate Issuance", "James Wilson", "Product", at(2025, 1, 24, 9, 45), "Low", "Approved", at(2025, 1, 25, 9, 45), false],
  ["Assessment Exception (Retake Request)", "Assessment Exception", "Fatima Ali", "Finance", at(2025, 1, 22, 13, 0), "High", "Under Review", null, true],
  ["Compliance Training Extension (30 days)", "Compliance Extension", "Daniel Kim", "Legal & Compliance", at(2025, 1, 20, 10, 30), "Medium", "Rejected", at(2025, 1, 22, 10, 30), false],
  ["Workshop Venue Change Request", "Other Request", "Sophia Martinez", "Sales", at(2025, 1, 18, 14, 0), "Low", "Approved", at(2025, 1, 19, 14, 0), false],
];

/*
 * decision windows: [from, to, approved, rejected, revoked, cancelled, mean review days, SLA breaches]
 * this week = Jan 22–28 (38 approved, 5 rejected, 2 revoked, 3 cancelled), last week = Jan 15–21 (30 / 6).
 * Breaches: 7 of January's 124 reviews (94% within SLA), 11 of December's 92 (88%).
 */
type Window = [number, number, number, number, number, number, number, number];
const WINDOWS: Window[] = [
  [at(2025, 1, 26, 9), at(2025, 1, 28, 15), 16, 2, 1, 2, 1.6, 1],
  [at(2025, 1, 22, 9), at(2025, 1, 25, 18), 22, 3, 1, 1, 1.6, 1],
  [at(2025, 1, 19, 9), at(2025, 1, 21, 15), 7, 2, 0, 0, 2.35, 2],
  [at(2025, 1, 15, 9), at(2025, 1, 18, 18), 23, 4, 0, 0, 2.35, 2],
  [at(2025, 1, 12, 9), at(2025, 1, 14, 15), 3, 2, 0, 0, 2.2, 0],
  [at(2025, 1, 5, 9), at(2025, 1, 11, 18), 18, 6, 0, 1, 2.2, 1],
  [at(2025, 1, 1, 9), at(2025, 1, 4, 18), 12, 4, 0, 0, 1.5, 0],
  [at(2024, 12, 22, 9), at(2024, 12, 31, 18), 27, 8, 1, 1, 2.6, 5],
  [at(2024, 12, 15, 9), at(2024, 12, 21, 18), 15, 6, 0, 0, 2.6, 3],
  [at(2024, 12, 2, 9), at(2024, 12, 14, 18), 28, 8, 0, 1, 2.6, 3],
];
const BREACH_DAYS = 1.6;
const OPEN_REVIEW = 12;
const PENDING_LAST_WEEK = 20;
const URGENT_LAST_WEEK = 4;
/* pending requests by type (24) */
const PENDING_TYPES: [RequestType, number][] = [["Course Enrollment", 8], ["External Training Budget", 6], ["Trainer Onboarding", 4], ["Learning Plan Assignment", 3], ["Certificate Issuance", 2], ["Assessment Exception", 1]];

/** distribute review durations (days) to hit a window's mean exactly, keeping each inside [min, cap] */
function fitMean(base: number[], fixed: (number | null)[], target: number, caps: number[]) {
  const out = base.slice();
  for (let iter = 0; iter < 80; iter++) {
    const sum = out.reduce((s, v) => s + v, 0);
    const diff = target * out.length - sum;
    if (Math.abs(diff) < 1e-6) break;
    const free = out.map((v, i) => (fixed[i] === null && (diff > 0 ? v < caps[i] : v > 0.15) ? i : -1)).filter((i) => i >= 0);
    if (!free.length) break;
    const per = diff / free.length;
    free.forEach((i) => (out[i] = Math.min(caps[i], Math.max(0.15, out[i] + per))));
  }
  return out;
}

function build() {
  const rnd = mulberry32(2020);
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const names = new Set<string>(DESIGN.map((d) => d[2]));
  const person = () => { let n: string; do n = `${pick(FIRST)} ${pick(LAST)}`; while (names.has(n) && names.size < 900); names.add(n); return n; };
  const pickPriority = (): Priority => { const r = rnd(); return r < 0.25 ? "High" : r < 0.75 ? "Medium" : "Low"; };
  const requests: ApprovalRequest[] = [];
  let seq = 0;
  const make = (p: Partial<ApprovalRequest> & Pick<ApprovalRequest, "type" | "submittedAt" | "priority" | "status">): ApprovalRequest => {
    const r: ApprovalRequest = { id: `ar-${++seq}`, title: titleFor(p.type, pick), requester: person(), department: pick(APPROVAL_DEPARTMENTS), urgent: false, reviewStartedAt: null, decidedAt: null, decidedBy: null, reason: null, ...p };
    requests.push(r);
    return r;
  };

  /* design rows first */
  const designRecs = DESIGN.map(([title, type, requester, department, submittedAt, priority, status, decidedAt, urgent]) => make({ title, type, requester, department, submittedAt, priority, status, decidedAt, urgent, decidedBy: decidedAt ? pick(APPROVERS) : null, reviewStartedAt: status === "Under Review" ? at(2025, 1, 23, 11) : decidedAt, reason: status === "Rejected" ? "Extension exceeds policy limit" : null }));

  /* decided requests per window, with review times fitted to the window's mean and a set number of SLA breaches */
  WINDOWS.forEach(([from, to, approved, rejected, revoked, cancelled, mean, breaches]) => {
    const outcomes: RequestStatus[] = [...Array(approved).fill("Approved"), ...Array(rejected).fill("Rejected"), ...Array(revoked).fill("Revoked"), ...Array(cancelled).fill("Cancelled")];
    const inWindow = designRecs.filter((r) => r.decidedAt && r.decidedAt >= from && r.decidedAt <= to);
    inWindow.forEach((r) => { const k = outcomes.indexOf(r.status); if (k >= 0) outcomes.splice(k, 1); });
    const recs = outcomes.map((status) => {
      const decidedAt = from + Math.floor(rnd() * Math.max(1, to - from));
      return make({ type: pick(REQUEST_TYPES), submittedAt: decidedAt, priority: pickPriority(), status, decidedAt, decidedBy: pick(APPROVERS), reason: status === "Rejected" ? pick(["Budget limit reached", "Duplicate request", "Outside policy", "Missing manager approval"]) : status === "Cancelled" ? "Withdrawn by requester" : null });
    });
    const reviewed = [...inWindow.filter((r) => r.status === "Approved" || r.status === "Rejected"), ...recs.filter((r) => r.status === "Approved" || r.status === "Rejected")];
    const monthFloor = from < MONTH_START ? PREV_MONTH_START : MONTH_START;
    // breaching reviews are High priority and took 1.6 days (over the 24h target); they start inside the same month
    const breachDays = mean >= 2.3 ? 3.2 : BREACH_DAYS; // slower weeks also had slower breaches
    const breachers = reviewed.filter((r) => !inWindow.includes(r) && r.decidedAt! - monthFloor > (breachDays + 0.1) * DAY_MS).slice(0, breaches);
    breachers.forEach((r) => (r.priority = "High"));
    const fixed = reviewed.map((r) => (inWindow.includes(r) ? (r.decidedAt! - r.submittedAt) / DAY_MS : breachers.includes(r) ? breachDays : null));
    const caps = reviewed.map((r) => Math.min(DEFAULT_SLA[r.priority] / 24 - 0.02, Math.max(0.15, (r.decidedAt! - monthFloor) / DAY_MS - 0.02)));
    const base = reviewed.map((r, i) => fixed[i] ?? Math.min(caps[i], 0.3 + rnd() * (r.priority === "High" ? 0.7 : r.priority === "Medium" ? 2.4 : 3.2)));
    const dur = fitMean(base, fixed, mean, caps);
    reviewed.forEach((r, i) => { if (!inWindow.includes(r)) r.submittedAt = r.decidedAt! - Math.round(dur[i] * DAY_MS); r.reviewStartedAt = r.decidedAt; });
    recs.filter((r) => r.status === "Revoked" || r.status === "Cancelled").forEach((r) => { r.submittedAt = r.decidedAt! - Math.round((2 + rnd() * 5) * DAY_MS); r.reviewStartedAt = r.status === "Revoked" ? r.decidedAt : null; });
  });

  /* open queue: 24 pending (by type) and 12 under review; enough submitted before last week's cut-off to make 20 pending then */
  const cut = WEEK_START;
  const decidedLaterPendingThen = requests.filter((r) => r.submittedAt <= cut && (r.reviewStartedAt ?? r.decidedAt ?? Infinity) > cut && r.decidedAt !== null).length;
  const openOld = Math.max(0, PENDING_LAST_WEEK - decidedLaterPendingThen);
  const pendingTypes = PENDING_TYPES.flatMap(([t, n]) => Array(n - designRecs.filter((r) => r.status === "Pending" && r.type === t).length).fill(t)) as RequestType[];
  const openRecs: ApprovalRequest[] = [...designRecs.filter((r) => r.status === "Pending" || r.status === "Under Review")];
  pendingTypes.forEach((type) => openRecs.push(make({ type, submittedAt: 0, priority: pickPriority(), status: "Pending" })));
  for (let i = openRecs.filter((r) => r.status === "Under Review").length; i < OPEN_REVIEW; i++) openRecs.push(make({ type: pick(REQUEST_TYPES.filter((t) => t !== "Compliance Extension")), submittedAt: 0, priority: pickPriority(), status: "Under Review" }));
  const fresh = openRecs.filter((r) => !designRecs.includes(r));
  fresh.forEach((r, i) => {
    r.submittedAt = i < openOld ? cut - Math.round((0.5 + rnd() * 5) * DAY_MS) : cut + Math.round((0.3 + rnd() * 6.4) * DAY_MS);
    if (r.status === "Under Review") r.reviewStartedAt = Math.min(APPROVAL_NOW - HOUR_MS, Math.max(cut + HOUR_MS, r.submittedAt) + Math.round(rnd() * 1.5 * DAY_MS));
    if (r.priority === "High") r.priority = "Medium"; // only flagged requests are urgent
  });

  /* urgent: the three design requests plus three escalations (6 open now); four requests were urgent at last week's cut-off */
  const recent = fresh.filter((r) => r.submittedAt > cut);
  const escalate = (r: ApprovalRequest | undefined, patch: Partial<ApprovalRequest>) => r && Object.assign(r, { urgent: true }, patch);
  escalate(recent.find((r) => r.status === "Under Review"), { type: "Compliance Extension", title: "Security Compliance Extension (14 days)", department: "Legal & Compliance", priority: "High" });
  escalate(fresh.find((r) => r.status === "Pending" && r.type === "Course Enrollment" && !r.urgent), { title: "Leadership Workshop Request", department: "Sales", priority: "Medium" });
  escalate(recent.find((r) => r.status === "Pending" && r.type === "External Training Budget" && !r.urgent), { title: "External Training Budget - Conference Travel", department: "Finance", priority: "Medium" });
  const urgentThen = requests.filter((r) => r.urgent && r.submittedAt <= cut && (r.decidedAt === null || r.decidedAt > cut)).length;
  requests.filter((r) => !r.urgent && r.submittedAt <= cut && r.decidedAt !== null && r.decidedAt > cut).slice(0, Math.max(0, URGENT_LAST_WEEK - urgentThen)).forEach((r) => (r.urgent = true));

  return requests.sort((a, b) => (designRecs.indexOf(a) >= 0 ? designRecs.indexOf(a) : 99) - (designRecs.indexOf(b) >= 0 ? designRecs.indexOf(b) : 99) || b.submittedAt - a.submittedAt).map((r, i) => ({ ...r, id: `ar-${i + 1}` }));
}

export const APPROVAL_REQUESTS: ApprovalRequest[] = build();

const find = (title: string) => APPROVAL_REQUESTS.find((r) => r.title === title)?.id ?? null;
export const APPROVAL_ACTIVITY: ApprovalActivity[] = [
  { id: "aa-1", actor: "Priya Sharma", text: "approved", detail: "Trainer Onboarding Request", kind: "approved", requestId: find("New Trainer Onboarding (Dr. Emily Carter)"), at: APPROVAL_NOW - 2 * HOUR_MS },
  { id: "aa-2", actor: "James Wilson", text: "rejected", detail: "Assessment Exception Request", kind: "rejected", requestId: find("Assessment Exception (Retake Request)"), at: APPROVAL_NOW - 5 * HOUR_MS },
  { id: "aa-3", actor: "Ayesha Khan", text: "submitted", detail: "Learning Plan Assignment Request", kind: "submitted", requestId: find("Assign Leadership Plan to John Rahman"), at: APPROVAL_NOW - 26 * HOUR_MS },
  { id: "aa-4", actor: "Michael Chen", text: "approved", detail: "External Training Budget Request", kind: "approved", requestId: find("External Training Budget for AWS Certification"), at: APPROVAL_NOW - 30 * HOUR_MS },
  { id: "aa-5", actor: "Sarah Ahmed", text: "submitted", detail: "Course Enrollment Request", kind: "submitted", requestId: find("Advanced Data Analytics enrollment request"), at: APPROVAL_NOW - 50 * HOUR_MS },
  { id: "aa-6", actor: "Daniel Kim", text: "was notified of a rejection", detail: "Compliance Training Extension", kind: "rejected", requestId: find("Compliance Training Extension (30 days)"), at: APPROVAL_NOW - 6 * DAY_MS },
  { id: "aa-7", actor: "Sophia Martinez", text: "received approval", detail: "Workshop Venue Change Request", kind: "approved", requestId: find("Workshop Venue Change Request"), at: APPROVAL_NOW - 9 * DAY_MS },
];

export const APPROVAL_POLICIES: ApprovalPolicy[] = [
  { id: "ap-sla", name: "Review SLA targets", kind: "sla", sla: { ...DEFAULT_SLA }, active: true, createdAt: APPROVAL_NOW - 120 * DAY_MS },
  { id: "ap-1", name: "Auto-approve low-priority certificate issuance", kind: "auto-approve", requestType: "Certificate Issuance", priority: "Low", active: false, createdAt: APPROVAL_NOW - 40 * DAY_MS },
];
