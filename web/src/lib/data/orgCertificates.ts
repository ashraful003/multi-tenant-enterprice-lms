// Organization Admin / HR-L&D — Screen 10 (Certificates).
// Seed data for the local server store (see lib/server/platformSeeds.ts).
// 1,240 certificates: the first ten match the design, the rest are generated
// deterministically so every KPI, chart and list adds up.

export type VerificationStatus = "Verified" | "Pending" | "Invalid";
export type CertificateStatus = "Active" | "Pending" | "Expiring Soon" | "Expired" | "Revoked";
export type CertificateType = "Course Completion" | "Compliance" | "Professional" | "Leadership" | "Technical" | "Achievement";

export interface OrgCertificate {
  id: string;
  /** e.g. CERT-2025-001 */
  certId: string;
  employee: string;
  /** stable person id (one person can hold several certificates) */
  employeeId: string;
  department: string;
  course: string;
  templateId: string;
  type: CertificateType;
  /** ISO yyyy-mm-dd */
  issueDate: string;
  expiryDate: string;
  verification: VerificationStatus;
  status: CertificateStatus;
  /** values a month ago — used for the "from last month" trends */
  wasVerified: boolean;
  wasExpiringSoon: boolean;
  wasPending: boolean;
  wasRevokedOrExpired: boolean;
}

export interface OrgCertificateTemplate {
  id: string;
  name: string;
  type: CertificateType;
  validityMonths: number;
  active: boolean;
  /** epoch ms */
  createdAt: number;
}

export type CertificateUpdateKind = "issued" | "verified" | "renewed" | "revoked" | "template" | "approved";

export interface OrgCertificateUpdate {
  id: string;
  employee: string;
  text: string;
  kind: CertificateUpdateKind;
  /** epoch ms, newest first */
  at: number;
}

export const CERTS_NOW = new Date(2025, 0, 20, 12, 0).getTime();
export const DAY_MS = 24 * 3600_000;
export const CERTS_MONTH_START = CERTS_NOW - 30 * DAY_MS;
/** "Expiring Soon" window */
export const EXPIRY_WINDOW_DAYS = 90;
const HOUR = 3600_000;

export const CERTIFICATE_TYPES: CertificateType[] = ["Course Completion", "Compliance", "Professional", "Leadership", "Technical", "Achievement"];
export const CERTIFICATE_STATUSES: CertificateStatus[] = ["Active", "Pending", "Expiring Soon", "Expired", "Revoked"];
/** department headcount (for "% of employees" certified) */
export const DEPARTMENT_HEADCOUNT: Record<string, number> = {
  Technology: 130, Operations: 120, "Sales & Marketing": 160, "Human Resources": 50, Finance: 100,
  "Customer Success": 90, Product: 70, "Legal & Compliance": 40, "Data & Analytics": 45, Design: 30, Administration: 25,
};
export const CERT_DEPARTMENTS = Object.keys(DEPARTMENT_HEADCOUNT);
export const TRENDS = [
  { key: "2024-08", label: "Aug 24", target: 70 },
  { key: "2024-09", label: "Sep 24", target: 85 },
  { key: "2024-10", label: "Oct 24", target: 100 },
  { key: "2024-11", label: "Nov 24", target: 115 },
  { key: "2024-12", label: "Dec 24", target: 130 },
  { key: "2025-01", label: "Jan 25", target: 145 },
];
export const PEOPLE_PHOTOS: Record<string, string> = {
  "Sarah Khan": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
  "Nusrat Jahan": "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80",
  "Tanvir Ahmed": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
  "Arif Hossain": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
};

const TEMPLATE_ROWS: [string, CertificateType, number, boolean, boolean][] = [
  ["Course Completion — Standard", "Course Completion", 24, true, false],
  ["Course Completion — Advanced", "Course Completion", 36, true, false],
  ["Annual Compliance", "Compliance", 12, true, false],
  ["Data Privacy Compliance", "Compliance", 12, true, false],
  ["Workplace Safety Compliance", "Compliance", 12, true, false],
  ["Information Security Compliance", "Compliance", 12, true, false],
  ["Professional Certification", "Professional", 24, true, false],
  ["Project Management Professional", "Professional", 36, true, false],
  ["Customer Service Professional", "Professional", 24, true, false],
  ["Leadership Excellence", "Leadership", 24, true, false],
  ["People Manager", "Leadership", 24, true, false],
  ["Technical Skills", "Technical", 24, true, false],
  ["Cloud & Security Skills", "Technical", 24, true, false],
  ["Data Skills", "Technical", 24, true, true],
  ["Employee of the Quarter", "Achievement", 0, true, false],
  ["Learning Champion", "Achievement", 0, true, false],
  ["Diversity & Inclusion Ally", "Achievement", 24, true, true],
  ["Onboarding Complete", "Course Completion", 24, true, false],
  ["Legacy Completion (2022)", "Course Completion", 24, false, false],
  ["Legacy Compliance (2022)", "Compliance", 12, false, false],
  ["Pilot — Coaching Skills", "Leadership", 24, false, false],
  ["Pilot — Analytics Badge", "Technical", 24, false, false],
];

export const ORG_CERTIFICATE_TEMPLATES: OrgCertificateTemplate[] = TEMPLATE_ROWS.map(([name, type, validityMonths, active, isNew], i) => ({
  id: `tpl-${i + 1}`,
  name,
  type,
  validityMonths,
  active,
  createdAt: isNew ? CERTS_NOW - (5 + i) * DAY_MS : CERTS_NOW - (200 + i * 30) * DAY_MS,
}));

const COURSE_TEMPLATE: Record<string, string> = {
  "Leadership Essentials": "tpl-10", "Data Privacy & Protection": "tpl-4", "Agile Project Management": "tpl-8", "Cybersecurity Awareness": "tpl-6",
  "Workplace Safety": "tpl-5", "Diversity & Inclusion": "tpl-17", "Customer Service Mastery": "tpl-9", "Product Management": "tpl-7",
  "Change Management": "tpl-11", "Digital Marketing Fundamentals": "tpl-1", "Cloud Fundamentals": "tpl-13", "Data Literacy": "tpl-14",
  "Python for Analysts": "tpl-12", "Annual Code of Conduct": "tpl-3", "New Employee Onboarding": "tpl-18", "Advanced Excel": "tpl-2",
  "Finance for Non-Finance": "tpl-1", "Negotiation Skills": "tpl-9", "Learning Champion": "tpl-16", "Employee of the Quarter": "tpl-15",
};
const COURSES = Object.keys(COURSE_TEMPLATE);
const templateType = (tplId: string) => ORG_CERTIFICATE_TEMPLATES.find((t) => t.id === tplId)!.type;

type Design = [name: string, dept: string, course: string, certId: string, issue: string, expiry: string, verification: VerificationStatus, status: CertificateStatus];
const DESIGN: Design[] = [
  ["Sarah Khan", "Human Resources", "Leadership Essentials", "CERT-2025-001", "2025-01-15", "2027-01-15", "Verified", "Active"],
  ["Arif Hossain", "Finance", "Data Privacy & Protection", "CERT-2025-002", "2025-01-12", "2026-01-12", "Verified", "Active"],
  ["Nusrat Jahan", "Technology", "Agile Project Management", "CERT-2025-003", "2025-01-10", "2027-01-10", "Verified", "Active"],
  ["Tanvir Ahmed", "Technology", "Cybersecurity Awareness", "CERT-2025-004", "2025-01-08", "2026-01-08", "Verified", "Active"],
  ["Rohan Das", "Operations", "Workplace Safety", "CERT-2025-005", "2025-01-05", "2026-01-05", "Pending", "Pending"],
  ["Meher Afroz", "Human Resources", "Diversity & Inclusion", "CERT-2024-318", "2024-12-20", "2025-12-20", "Verified", "Active"],
  ["Kazi Fahim", "Customer Success", "Customer Service Mastery", "CERT-2024-290", "2024-12-15", "2025-02-15", "Verified", "Expiring Soon"],
  ["Taslima Akter", "Product", "Product Management", "CERT-2024-275", "2024-11-28", "2025-11-28", "Verified", "Active"],
  ["Imran Hossain", "Operations", "Change Management", "CERT-2024-260", "2024-11-10", "2025-11-10", "Invalid", "Revoked"],
  ["Sadia Nur", "Sales & Marketing", "Digital Marketing Fundamentals", "CERT-2024-245", "2024-10-25", "2025-10-25", "Verified", "Active"],
];
/** older certificates of design people that show in "Upcoming Expirations" */
const EXPIRING_DESIGN: [name: string, dept: string, course: string, issue: string, expiry: string][] = [
  ["Nusrat Jahan", "Technology", "Agile Project Management", "2023-03-02", "2025-03-02"],
  ["Meher Afroz", "Human Resources", "Diversity & Inclusion", "2023-03-10", "2025-03-10"],
  ["Taslima Akter", "Product", "Product Management", "2023-03-18", "2025-03-18"],
  ["Arif Hossain", "Finance", "Data Privacy & Protection", "2024-03-25", "2025-03-25"],
];

/** certificates per department, and how many distinct people hold them */
const PLAN: [dept: string, certs: number, people: number][] = [
  ["Technology", 320, 120], ["Operations", 250, 102], ["Sales & Marketing", 210, 125], ["Human Resources", 180, 36], ["Finance", 160, 68],
  ["Customer Success", 30, 24], ["Product", 25, 20], ["Legal & Compliance", 20, 16], ["Data & Analytics", 18, 14], ["Design", 15, 12], ["Administration", 12, 10],
];

/** issued per month (Aug 2024 → Jan 2025); everything else was issued 2023 – Jul 2024 */
const MONTHLY: [y: number, m: number, count: number, lastDay: number][] = [[2024, 8, 80, 31], [2024, 9, 100, 30], [2024, 10, 115, 31], [2024, 11, 130, 30], [2024, 12, 150, 31], [2025, 1, 180, 20]];
/** of December's certificates, only this many were issued after Dec 20 (inside the last 30 days) */
const LATE_DECEMBER = 9;

const FIRST = ["Ayesha", "Omar", "Nadia", "Tanvir", "Lina", "Rafiq", "Sofia", "Hasan", "Maya", "Imran", "Zara", "Arif", "Elena", "Karim", "Ruby", "Samir", "Tara", "Yusuf", "Mina", "Jamal", "Leila", "Noah", "Ivy", "Ravi", "Hana", "Adnan", "Clara", "Faisal", "Grace", "Joy", "Kamal", "Sumi", "Rakib", "Fahmida", "Shuvo", "Priya"];
const LAST = ["Hossain", "Chowdhury", "Islam", "Akter", "Khan", "Das", "Roy", "Park", "Lopez", "Chen", "Ahmed", "Sultana", "Gomez", "Patel", "Singh", "Begum", "Karim", "Nguyen", "Smith", "Sarkar", "Rahman", "Mitra"];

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

const iso = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12).getTime();
export const isoToMs = (value: string) => {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d, 12).getTime();
};

function build(): OrgCertificate[] {
  const rnd = mulberry32(1240);
  const used = new Set<string>();

  // people per department (design people first)
  const people: Record<string, { id: string; name: string }[]> = {};
  const names = new Set<string>();
  const person = (dept: string, name: string) => {
    const list = (people[dept] ??= []);
    const found = list.find((p) => p.name === name);
    if (found) return found;
    const p = { id: `emp-${dept.slice(0, 3).toLowerCase()}-${list.length + 1}`, name };
    list.push(p);
    names.add(name);
    return p;
  };
  [...DESIGN, ...EXPIRING_DESIGN].forEach((d) => person(d[1], d[0]));
  for (const [dept, , count] of PLAN) {
    while ((people[dept]?.length ?? 0) < count) {
      let name = "";
      do name = `${FIRST[Math.floor(rnd() * FIRST.length)]} ${LAST[Math.floor(rnd() * LAST.length)]}`;
      while (names.has(name));
      person(dept, name);
    }
  }

  // issue dates for the generated certificates, newest first
  const total = PLAN.reduce((s, p) => s + p[1], 0);
  const fixed = DESIGN.length + EXPIRING_DESIGN.length;
  const dates: number[] = [];
  const fixedPerMonth: Record<string, number> = {};
  [...DESIGN.map((d) => d[4]), ...EXPIRING_DESIGN.map((d) => d[3])].forEach((d) => (fixedPerMonth[d.slice(0, 7)] = (fixedPerMonth[d.slice(0, 7)] ?? 0) + 1));
  for (const [y, m, count, lastDay] of MONTHLY) {
    const key = `${y}-${String(m).padStart(2, "0")}`;
    const n = count - (fixedPerMonth[key] ?? 0);
    if (key === "2024-12") {
      const late = LATE_DECEMBER - DESIGN.filter((d) => d[4] > "2024-12-20" && d[4].startsWith("2024-12")).length;
      for (let k = 0; k < n - late; k++) dates.push(at(2024, 12, 1 + Math.floor((k * 20) / (n - late))));
      for (let k = 0; k < late; k++) dates.push(at(2024, 12, 22 + Math.floor((k * 10) / late)));
      continue;
    }
    for (let k = 0; k < n; k++) dates.push(at(y, m, 1 + Math.floor((k * lastDay) / n)));
  }
  const older = total - fixed - dates.length;
  for (let k = 0; k < older; k++) dates.push(at(2023, 1, 5) + Math.floor((k / older) * (at(2024, 7, 28) - at(2023, 1, 5))));

  const out: OrgCertificate[] = [];
  const counters: Record<string, number> = {};
  const nextId = (year: number) => {
    let id = "";
    do {
      counters[year] = (counters[year] ?? 0) + 1;
      id = `CERT-${year}-${String(counters[year]).padStart(3, "0")}`;
    } while (used.has(id));
    used.add(id);
    return id;
  };
  DESIGN.forEach((d) => used.add(d[3]));

  const make = (p: { id: string; name: string }, dept: string, course: string, certId: string, issue: string, expiry: string, verification: VerificationStatus, status: CertificateStatus): OrgCertificate => {
    const templateId = COURSE_TEMPLATE[course] ?? "tpl-1";
    return {
      id: `crt-${out.length + 1}`, certId, employee: p.name, employeeId: p.id, department: dept, course, templateId, type: templateType(templateId),
      issueDate: issue, expiryDate: expiry, verification, status, wasVerified: false, wasExpiringSoon: false, wasPending: false, wasRevokedOrExpired: false,
    };
  };
  DESIGN.forEach(([name, dept, course, certId, issue, expiry, verification, status]) => out.push(make(person(dept, name), dept, course, certId, issue, expiry, verification, status)));
  EXPIRING_DESIGN.forEach(([name, dept, course, issue, expiry]) => out.push(make(person(dept, name), dept, course, nextId(Number(issue.slice(0, 4))), issue, expiry, "Verified", "Expiring Soon")));

  // generated: every department gets its planned certificates, cycling through its people so each holds at least one
  const slots: { dept: string; p: { id: string; name: string } }[] = [];
  for (const [dept, count] of PLAN) {
    const already = out.filter((c) => c.department === dept).length;
    const list = people[dept];
    for (let k = 0; k < count - already; k++) slots.push({ dept, p: list[(k + already) % list.length] });
  }
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }
  slots.forEach(({ dept, p }, k) => {
    const issued = dates[k];
    const course = COURSES[Math.floor(rnd() * COURSES.length)];
    // valid until well after the "expiring soon" window (older ones got 3-year certificates)
    const years = issued < at(2023, 7, 1) ? 3 : 2;
    const expiry = Math.max(issued + years * 365 * DAY_MS, CERTS_NOW + (EXPIRY_WINDOW_DAYS + 10 + Math.floor(rnd() * 300)) * DAY_MS);
    out.push(make(p, dept, course, nextId(new Date(issued).getFullYear()), iso(issued), iso(expiry), "Verified", "Active"));
  });

  const gen = out.slice(fixed);
  const recent = (c: OrgCertificate) => isoToMs(c.issueDate) >= CERTS_MONTH_START;

  // 27 more expiring soon (Mar 26 – Apr 20), after the five shown in "Upcoming Expirations"
  const oldActive = gen.filter((c) => !recent(c));
  oldActive.slice(0, 27).forEach((c, k) => {
    c.expiryDate = iso(at(2025, 3, 26) + Math.floor((k * 25) / 27) * DAY_MS);
    c.status = "Expiring Soon";
  });
  // 4 more revoked, 3 expired (issued 2023 for one year)
  oldActive.slice(27, 31).forEach((c) => {
    c.status = "Revoked";
    c.verification = "Invalid";
  });
  oldActive.filter((c, i) => i >= 31 && c.issueDate < "2024-08").slice(0, 3).forEach((c, k) => {
    c.issueDate = iso(at(2023, 2 + k, 10));
    c.expiryDate = iso(at(2024, 2 + k, 10));
    c.status = "Expired";
    c.verification = "Invalid";
  });
  // 13 more pending issuance and 38 issued recently but not yet verified
  const recentGen = gen.filter(recent);
  recentGen.slice(0, 13).forEach((c) => {
    c.status = "Pending";
    c.verification = "Pending";
  });
  recentGen.slice(13, 51).forEach((c) => (c.verification = "Pending"));

  // a month ago
  const old = out.filter((c) => !recent(c));
  old.filter((c) => c.verification === "Verified").slice(0, 1035).forEach((c) => (c.wasVerified = true));
  old.filter((c) => c.status === "Active").slice(0, 30).forEach((c) => (c.wasExpiringSoon = true));
  old.filter((c) => c.status === "Active" && !c.wasExpiringSoon).slice(0, 18).forEach((c) => (c.wasPending = true));
  old.filter((c) => c.status === "Revoked" || c.status === "Expired").slice(0, 6).forEach((c) => (c.wasRevokedOrExpired = true));
  return out;
}

export const ORG_CERTIFICATES: OrgCertificate[] = build();

export const ORG_CERTIFICATE_UPDATES: OrgCertificateUpdate[] = [
  { id: "cu-1", employee: "Sarah Khan", text: "Certificate issued for Leadership Essentials", kind: "issued", at: CERTS_NOW - 2 * HOUR },
  { id: "cu-2", employee: "Tanvir Ahmed", text: "Certificate verified for Cybersecurity Awareness", kind: "verified", at: CERTS_NOW - 5 * HOUR },
  { id: "cu-3", employee: "Meher Afroz", text: "Certificate renewed for Diversity & Inclusion", kind: "renewed", at: CERTS_NOW - 26 * HOUR },
  { id: "cu-4", employee: "Rohan Das", text: "Certificate issued for Workplace Safety", kind: "issued", at: CERTS_NOW - 2 * 24 * HOUR },
  { id: "cu-5", employee: "Imran Hossain", text: "Certificate revoked for Change Management", kind: "revoked", at: CERTS_NOW - 3 * 24 * HOUR },
  { id: "cu-6", employee: "Kazi Fahim", text: "Renewal reminder sent for Customer Service Mastery", kind: "renewed", at: CERTS_NOW - 4 * 24 * HOUR },
];
