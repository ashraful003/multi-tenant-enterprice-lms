/**
 * Organization Admin — Screen 14 (Compliance & Mandatory Training).
 *
 * Trainings carry per-department assignment counts, so every number on the screen (completion rate,
 * at-risk departments, deadlines, the directory) is summed from the same cells and follows the filters.
 * Departments carry the employee-level standing (overdue / in progress / not started / completed) and
 * policy acknowledgement counts; certificates and policies are their own small collections.
 */

export type TrainingType = "Safety" | "Data & Privacy" | "Security" | "Conduct & Ethics" | "Diversity & Inclusion" | "Emergency Preparedness" | "Regulatory" | "Health & Wellness";
export type TrainingStatus = "On Track" | "At Risk" | "Overdue";
export type TrainingIcon = "helmet" | "lock" | "shield" | "people" | "diversity" | "document" | "alert" | "monitor" | "fire" | "heart" | "scale" | "badge";

export interface DeptCell {
  assigned: number;
  completed: number;
  /** completed a month ago — drives "vs. last month" */
  prevCompleted: number;
  /** learners behind their individual deadline */
  overdue: number;
}

export interface ComplianceTraining {
  id: string;
  name: string;
  type: TrainingType;
  /** label in the Audience / Department column */
  audience: string;
  departments: string[];
  dueDate: string;
  status: TrainingStatus;
  icon: TrainingIcon;
  byDept: Record<string, DeptCell>;
  remindersSent: number;
  createdAt: number;
}

export interface ComplianceDepartment {
  id: string;
  name: string;
  headcount: number;
  /** employee standing — mutually exclusive, sums to headcount */
  completed: number;
  inProgress: number;
  overdue: number;
  notStarted: number;
  prevOverdue: number;
  /** employees with at least one policy still to acknowledge */
  ackPending: number;
  prevAckPending: number;
}

export interface CompliancePolicy {
  id: string;
  name: string;
  pendingByDept: Record<string, number>;
  lastReminderAt: number | null;
}

export interface ComplianceCertificate {
  id: string;
  employee: string;
  department: string;
  certificate: string;
  expiresOn: string;
}

export type ComplianceUpdateKind = "completed" | "updated" | "assigned" | "policy" | "info" | "reminder";

export interface ComplianceUpdate {
  id: string;
  text: string;
  kind: ComplianceUpdateKind;
  trainingId: string | null;
  at: number;
}

export const COMPLIANCE_NOW = new Date(2025, 0, 28, 12, 50).getTime();
export const DAY_MS = 24 * 3600_000;
export const TODAY_ISO = "2025-01-28";
export const EXPIRY_WINDOW_DAYS = 60;
export const AT_RISK_BELOW = 75;

export const TRAINING_TYPES: TrainingType[] = ["Safety", "Data & Privacy", "Security", "Conduct & Ethics", "Diversity & Inclusion", "Emergency Preparedness", "Regulatory", "Health & Wellness"];
export const TRAINING_STATUSES: TrainingStatus[] = ["On Track", "At Risk", "Overdue"];

/** headcounts sum to the organization's 860 employees */
export const DEPARTMENTS: { name: string; headcount: number }[] = [
  { name: "Operations", headcount: 30 },
  { name: "Manufacturing", headcount: 35 },
  { name: "Facilities", headcount: 175 },
  { name: "Sales & Business Dev", headcount: 30 },
  { name: "IT & Engineering", headcount: 120 },
  { name: "Finance & Accounting", headcount: 25 },
  { name: "Human Resources", headcount: 35 },
  { name: "Customer Success", headcount: 120 },
  { name: "Marketing", headcount: 70 },
  { name: "Legal & Compliance", headcount: 30 },
  { name: "Product", headcount: 110 },
  { name: "Leadership", headcount: 80 },
];
export const DEPARTMENT_NAMES = DEPARTMENTS.map((d) => d.name);
const HEAD = Object.fromEntries(DEPARTMENTS.map((d) => [d.name, d.headcount]));

/** audience label → departments it covers */
export const AUDIENCES: Record<string, string[]> = {
  "All Employees": DEPARTMENT_NAMES,
  "Site & Facilities": ["Operations", "Manufacturing", "Facilities"],
  "IT, Engineering": ["IT & Engineering"],
  "Operations, Manufacturing": ["Operations", "Manufacturing"],
  Facilities: ["Facilities"],
  "Customer Success": ["Customer Success"],
  "Sales & Business Dev": ["Sales & Business Dev"],
  "Finance & Accounting": ["Finance & Accounting"],
  Leadership: ["Leadership"],
  "Human Resources": ["Human Resources"],
  "Product, Marketing": ["Product", "Marketing"],
  "Legal & Compliance": ["Legal & Compliance"],
};

/* [name, type, audience, completion %, due, status, overdue learners, icon] — first eight match the design */
type Row = [string, TrainingType, string, number, string, TrainingStatus, number, TrainingIcon];
const ROWS: Row[] = [
  ["Workplace Safety", "Safety", "All Employees", 92, "2025-01-31", "On Track", 12, "helmet"],
  ["Data Privacy & Protection", "Data & Privacy", "All Employees", 88, "2025-02-15", "On Track", 52, "lock"],
  ["Cybersecurity Awareness", "Security", "All Employees", 76, "2025-01-31", "Overdue", 74, "shield"],
  ["Anti-Harassment", "Conduct & Ethics", "All Employees", 95, "2025-03-15", "On Track", 18, "people"],
  ["Diversity & Inclusion", "Diversity & Inclusion", "All Employees", 87, "2025-03-31", "At Risk", 46, "diversity"],
  ["Code of Conduct", "Conduct & Ethics", "All Employees", 98, "2025-04-15", "On Track", 6, "document"],
  ["Emergency Response", "Emergency Preparedness", "Site & Facilities", 82, "2025-02-28", "At Risk", 28, "alert"],
  ["Information Security Basics", "Security", "IT, Engineering", 90, "2025-03-31", "On Track", 8, "monitor"],
  ["Fire Safety & Evacuation", "Safety", "Site & Facilities", 94, "2025-04-30", "On Track", 4, "fire"],
  ["Hazard Communication (HazCom)", "Safety", "Operations, Manufacturing", 79, "2025-05-15", "At Risk", 9, "alert"],
  ["Lockout/Tagout Procedures", "Safety", "Operations, Manufacturing", 74, "2025-04-10", "At Risk", 11, "lock"],
  ["Forklift & Equipment Safety", "Safety", "Facilities", 88, "2025-06-30", "On Track", 3, "helmet"],
  ["First Aid & CPR Basics", "Emergency Preparedness", "Site & Facilities", 86, "2025-05-31", "On Track", 6, "heart"],
  ["Phishing Simulation Follow-up", "Security", "All Employees", 91, "2025-04-30", "On Track", 10, "shield"],
  ["Password & Access Hygiene", "Security", "All Employees", 89, "2025-05-31", "On Track", 7, "lock"],
  ["Secure Coding Essentials", "Security", "IT, Engineering", 84, "2025-04-20", "At Risk", 5, "monitor"],
  ["GDPR for Customer-Facing Teams", "Data & Privacy", "Customer Success", 90, "2025-04-30", "On Track", 4, "lock"],
  ["Records Retention & Disposal", "Data & Privacy", "All Employees", 88, "2025-06-15", "On Track", 9, "document"],
  ["Anti-Bribery & Corruption", "Regulatory", "Sales & Business Dev", 70, "2025-04-05", "At Risk", 8, "scale"],
  ["Anti-Money Laundering (AML)", "Regulatory", "Finance & Accounting", 83, "2025-04-25", "At Risk", 2, "scale"],
  ["Export Controls & Sanctions", "Regulatory", "Sales & Business Dev", 78, "2025-05-20", "On Track", 3, "scale"],
  ["SOX Internal Controls", "Regulatory", "Finance & Accounting", 90, "2025-06-30", "On Track", 1, "scale"],
  ["Conflict of Interest Disclosure", "Conduct & Ethics", "All Employees", 90, "2025-05-15", "On Track", 5, "document"],
  ["Ethical Leadership", "Conduct & Ethics", "Leadership", 89, "2025-06-15", "On Track", 1, "badge"],
  ["Manager Harassment Prevention", "Conduct & Ethics", "Leadership", 92, "2025-04-15", "On Track", 1, "people"],
  ["Unconscious Bias Awareness", "Diversity & Inclusion", "All Employees", 85, "2025-06-30", "On Track", 11, "diversity"],
  ["Inclusive Hiring Practices", "Diversity & Inclusion", "Human Resources", 94, "2025-05-31", "On Track", 1, "diversity"],
  ["Workplace Accessibility", "Diversity & Inclusion", "All Employees", 90, "2025-07-31", "On Track", 6, "people"],
  ["Mental Health & Wellbeing", "Health & Wellness", "All Employees", 87, "2025-07-15", "On Track", 9, "heart"],
  ["Ergonomics at Work", "Health & Wellness", "All Employees", 88, "2025-06-30", "On Track", 6, "heart"],
  ["Remote Work Security", "Security", "Product, Marketing", 88, "2025-05-10", "On Track", 3, "monitor"],
  ["Business Continuity Planning", "Emergency Preparedness", "Leadership", 91, "2025-07-31", "On Track", 1, "alert"],
  ["Legal Hold & eDiscovery", "Regulatory", "Legal & Compliance", 97, "2025-05-31", "On Track", 0, "scale"],
  ["Workplace Violence Prevention", "Safety", "All Employees", 89, "2024-12-31", "Overdue", 13, "alert"],
  ["Customer Data Handling", "Data & Privacy", "Customer Success", 81, "2025-01-20", "Overdue", 12, "lock"],
  ["Annual Benefits & Policy Review", "Health & Wellness", "Human Resources", 100, "2025-01-15", "On Track", 0, "document"],
];

/** department completion targets (assignment-weighted); the rest share one rate so the totals agree */
const DEPT_TARGET: Record<string, number> = { Operations: 62.5, Manufacturing: 68, "Sales & Business Dev": 72, "IT & Engineering": 78, "Finance & Accounting": 85 };
const PREV_RATE = 0.83;

/* employee standing per department: [overdue, inProgress, notStarted, prevOverdue, ackPending, prevAckPending] */
const STANDING: Record<string, [number, number, number, number, number, number]> = {
  Operations: [14, 5, 4, 12, 10, 13],
  Manufacturing: [14, 6, 4, 12, 9, 12],
  Facilities: [14, 8, 3, 13, 6, 10],
  "Sales & Business Dev": [10, 4, 3, 9, 7, 10],
  "IT & Engineering": [8, 9, 2, 7, 5, 9],
  "Finance & Accounting": [3, 2, 1, 3, 2, 4],
  "Human Resources": [1, 1, 0, 1, 1, 2],
  "Customer Success": [5, 7, 2, 5, 5, 8],
  Marketing: [2, 4, 1, 1, 3, 6],
  "Legal & Compliance": [0, 1, 0, 0, 0, 1],
  Product: [1, 3, 1, 1, 3, 7],
  Leadership: [2, 2, 1, 2, 1, 4],
};

/* ---------------- generator helpers ---------------- */

/** scale x toward a target sum without exceeding caps (water-filling) */
function scaleCapped(x: number[], caps: number[], target: number) {
  const s0 = x.reduce((s, v) => s + v, 0);
  const out = x.map((v, i) => Math.min(caps[i], s0 > 0 ? (v * target) / s0 : 0));
  for (let iter = 0; iter < 40; iter++) {
    const fixed = out.reduce((s, v, i) => s + (v >= caps[i] - 1e-9 ? caps[i] : 0), 0);
    const freeSum = out.reduce((s, v, i) => s + (v < caps[i] - 1e-9 ? v : 0), 0);
    if (freeSum <= 0) break;
    const k = (target - fixed) / freeSum;
    let clipped = false;
    for (let i = 0; i < out.length; i++) {
      if (out[i] >= caps[i] - 1e-9) continue;
      out[i] *= k;
      if (out[i] > caps[i]) { out[i] = caps[i]; clipped = true; }
    }
    if (!clipped) break;
  }
  return out;
}

/** integer split of `total` by weights with per-entry caps (largest remainder) */
function apportionCapped(weights: number[], caps: number[], total: number) {
  const raw = scaleCapped(weights.map((w, i) => (caps[i] > 0 ? Math.max(w, 1e-6) : 0)), caps, total);
  const base = raw.map((v, i) => Math.min(caps[i], Math.floor(v + 1e-9)));
  let left = total - base.reduce((s, v) => s + v, 0);
  const order = raw.map((v, i) => [v - Math.floor(v + 1e-9), i] as const).sort((a, b) => b[0] - a[0]);
  while (left > 0) {
    let moved = false;
    for (const [, i] of order) {
      if (left <= 0) break;
      if (base[i] < caps[i]) { base[i]++; left--; moved = true; }
    }
    if (!moved) break;
  }
  return base;
}

function build(): ComplianceTraining[] {
  const D = DEPARTMENT_NAMES;
  const A = ROWS.map((r) => D.map((d) => (AUDIENCES[r[2]].includes(d) ? HEAD[d] : 0)));
  const rowTarget = ROWS.map((r, t) => Math.round((r[3] / 100) * A[t].reduce((s, v) => s + v, 0)));
  const colA = D.map((_, j) => A.reduce((s, row) => s + row[j], 0));
  const total = rowTarget.reduce((s, v) => s + v, 0);
  const fixedTotal = D.reduce((s, d, j) => s + (DEPT_TARGET[d] !== undefined ? (DEPT_TARGET[d] / 100) * colA[j] : 0), 0);
  const freeA = D.reduce((s, d, j) => s + (DEPT_TARGET[d] === undefined ? colA[j] : 0), 0);
  const colTarget = D.map((d, j) => (DEPT_TARGET[d] !== undefined ? (DEPT_TARGET[d] / 100) * colA[j] : ((total - fixedTotal) * colA[j]) / freeA));

  // iterative proportional fitting with caps (a cell can't exceed its assignments)
  let X = A.map((row) => row.map((a) => a * 0.89));
  for (let iter = 0; iter < 400; iter++) {
    for (let j = 0; j < D.length; j++) {
      const col = scaleCapped(X.map((row) => row[j]), A.map((row) => row[j]), colTarget[j]);
      col.forEach((v, t) => (X[t][j] = v));
    }
    X = X.map((row, t) => scaleCapped(row, A[t], rowTarget[t]));
  }
  const C = X.map((row, t) => apportionCapped(row, A[t], rowTarget[t]));

  const deptOverdue = Object.fromEntries(D.map((d) => [d, STANDING[d][0]]));
  const prevFactor = (PREV_RATE * A.flat().reduce((s, v) => s + v, 0)) / C.flat().reduce((s, v) => s + v, 0);
  return ROWS.map((r, t) => {
    const [name, type, audience, , dueDate, status, overdue, icon] = r;
    const depts = AUDIENCES[audience];
    const idx = depts.map((d) => D.indexOf(d));
    const incomplete = idx.map((j) => A[t][j] - C[t][j]);
    // the cybersecurity row defines who is overdue; every other row stays inside that set
    const od = name === "Cybersecurity Awareness"
      ? depts.map((d) => deptOverdue[d])
      : apportionCapped(depts.map((d, k) => incomplete[k] * (deptOverdue[d] + 0.5)), depts.map((d, k) => Math.min(incomplete[k], deptOverdue[d])), overdue);
    const byDept: Record<string, DeptCell> = {};
    depts.forEach((d, k) => {
      const j = idx[k];
      byDept[d] = { assigned: A[t][j], completed: C[t][j], prevCompleted: Math.round(C[t][j] * prevFactor), overdue: od[k] };
    });
    return { id: `ct-${t + 1}`, name, type, audience, departments: depts, dueDate, status, icon, byDept, remindersSent: 0, createdAt: COMPLIANCE_NOW - (90 + t) * DAY_MS };
  });
}

export const COMPLIANCE_TRAININGS: ComplianceTraining[] = build();

export const COMPLIANCE_DEPARTMENTS: ComplianceDepartment[] = DEPARTMENTS.map((d, i) => {
  const [overdue, inProgress, notStarted, prevOverdue, ackPending, prevAckPending] = STANDING[d.name];
  return { id: `cd-${i + 1}`, name: d.name, headcount: d.headcount, completed: d.headcount - overdue - inProgress - notStarted, inProgress, overdue, notStarted, prevOverdue, ackPending, prevAckPending };
});

const pol = (o: Record<string, number>) => o;
export const COMPLIANCE_POLICIES: CompliancePolicy[] = [
  { id: "cp-1", name: "Code of Conduct Policy", lastReminderAt: null, pendingByDept: pol({ Operations: 9, Manufacturing: 8, Facilities: 6, "Sales & Business Dev": 6, "IT & Engineering": 5, "Finance & Accounting": 2, "Human Resources": 1, "Customer Success": 4, Marketing: 3, Product: 3, Leadership: 1 }) },
  { id: "cp-2", name: "Data Privacy Policy", lastReminderAt: null, pendingByDept: pol({ Operations: 4, Manufacturing: 4, Facilities: 3, "Sales & Business Dev": 3, "IT & Engineering": 3, "Customer Success": 2, Marketing: 1, Product: 1, "Finance & Accounting": 1 }) },
  { id: "cp-3", name: "Acceptable Use Policy", lastReminderAt: null, pendingByDept: pol({ Operations: 3, Manufacturing: 3, Facilities: 2, "Sales & Business Dev": 2, "IT & Engineering": 3, "Customer Success": 2, Marketing: 1, Product: 1, Leadership: 1 }) },
  { id: "cp-4", name: "Anti-Harassment Policy", lastReminderAt: null, pendingByDept: pol({ Operations: 2, Manufacturing: 2, Facilities: 2, "Sales & Business Dev": 2, "IT & Engineering": 1, "Customer Success": 1, Marketing: 1, Product: 1 }) },
  { id: "cp-5", name: "Remote Work Policy", lastReminderAt: null, pendingByDept: pol({ "IT & Engineering": 2, Product: 2, Marketing: 1, "Customer Success": 1 }) },
  { id: "cp-6", name: "Travel & Expense Policy", lastReminderAt: null, pendingByDept: pol({ "Sales & Business Dev": 2, "Finance & Accounting": 1, Leadership: 1 }) },
];

const FIRST = ["Ayesha", "Omar", "Nadia", "Tanvir", "Lina", "Rafiq", "Sofia", "Hasan", "Maya", "Imran", "Zara", "Arif", "Elena", "Karim", "Ruby", "Samir", "Tara", "Yusuf", "Mina", "Jamal", "Leila", "Noah", "Ivy", "Ravi", "Hana", "Adnan", "Clara", "Faisal", "Grace", "Kamal", "Sumi", "Rakib"];
const LAST = ["Hossain", "Chowdhury", "Islam", "Akter", "Khan", "Das", "Roy", "Park", "Lopez", "Chen", "Ahmed", "Sultana", "Patel", "Singh", "Begum", "Nguyen", "Sarkar", "Rahman", "Mitra"];
const CERTS: [string, string[]][] = [
  ["Forklift Operator License", ["Facilities", "Manufacturing", "Operations"]],
  ["First Aid & CPR Certification", ["Facilities", "Operations", "Human Resources", "Manufacturing"]],
  ["Fire Warden Certificate", ["Facilities", "Operations"]],
  ["Working at Heights", ["Facilities", "Manufacturing"]],
  ["ISO 27001 Awareness", ["IT & Engineering", "Product"]],
  ["PCI DSS Awareness", ["Customer Success", "Finance & Accounting"]],
  ["AML Certification", ["Finance & Accounting", "Legal & Compliance"]],
  ["GDPR Practitioner", ["Customer Success", "Marketing", "Legal & Compliance"]],
  ["Electrical Safety", ["Facilities", "Manufacturing"]],
  ["Anti-Bribery Certification", ["Sales & Business Dev", "Leadership"]],
];

function certificates(): ComplianceCertificate[] {
  let a = 1407;
  const rnd = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const used = new Set<string>();
  const out: ComplianceCertificate[] = [];
  // 28 expire inside the 60-day window, 14 more within the following two months
  for (let i = 0; i < 42; i++) {
    const [certificate, depts] = CERTS[i % CERTS.length];
    let employee: string;
    do employee = `${FIRST[Math.floor(rnd() * FIRST.length)]} ${LAST[Math.floor(rnd() * LAST.length)]}`; while (used.has(employee));
    used.add(employee);
    const days = i < 28 ? 2 + Math.floor((i * 58) / 28) : 62 + Math.floor(((i - 28) * 58) / 14);
    const d = new Date(COMPLIANCE_NOW + days * DAY_MS);
    out.push({ id: `cc-${i + 1}`, employee, department: depts[Math.floor(rnd() * depts.length)], certificate, expiresOn: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` });
  }
  return out;
}
export const COMPLIANCE_CERTIFICATES: ComplianceCertificate[] = certificates();

const at = (d: number, h: number, m: number) => new Date(2025, 0, d, h, m).getTime();
export const COMPLIANCE_UPDATES: ComplianceUpdate[] = [
  { id: "cu-1", text: "Workplace Safety completed by 24 employees", kind: "completed", trainingId: "ct-1", at: at(28, 10, 50) },
  { id: "cu-2", text: "Data Privacy & Protection updated", kind: "updated", trainingId: "ct-2", at: at(28, 10, 24) },
  { id: "cu-3", text: "New learners assigned to Cybersecurity", kind: "assigned", trainingId: "ct-3", at: at(27, 15, 15) },
  { id: "cu-4", text: "Policy acknowledgement rate increased to 94%", kind: "policy", trainingId: null, at: at(26, 11, 8) },
  { id: "cu-5", text: "Emergency Response training deadline extended", kind: "info", trainingId: "ct-7", at: at(25, 16, 32) },
  { id: "cu-6", text: "Reminder sent to 74 overdue Cybersecurity learners", kind: "reminder", trainingId: "ct-3", at: at(24, 9, 40) },
  { id: "cu-7", text: "Information Security Basics assigned to IT, Engineering", kind: "assigned", trainingId: "ct-8", at: at(22, 14, 5) },
  { id: "cu-8", text: "Code of Conduct completion reached 98%", kind: "completed", trainingId: "ct-6", at: at(20, 11, 30) },
];
