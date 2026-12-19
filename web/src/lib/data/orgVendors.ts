// Screen 22 — Vendor & Training Partners. "Today" is Aug 13, 2025, which puts the design's
// renewal countdowns (18 / 33 / 58 / 109 / 140 days) on their contract end dates.

export type VendorCategory = "Online Learning" | "Training Provider" | "Certification" | "LMS & Content" | "Consulting" | "Other";
export type VendorState = "active" | "onboarding" | "inactive";
export type VendorStatus = "Active" | "Renewal Due" | "Onboarding" | "Inactive";
export type UpdateKind = "content" | "contract" | "program" | "renewal" | "review" | "vendor";

export interface Vendor {
  id: string;
  name: string;
  logo: string;
  category: VendorCategory;
  specialization: string;
  state: VendorState;
  onboardedAt: number;
  partnerSince: number | null;
  inactiveSince: number | null;
  contactName: string;
  contactEmail: string;
  website: string;
}

export interface VendorContract {
  id: string;
  vendorId: string;
  title: string;
  start: number;
  end: number;
  value: number;
  autoRenew: boolean;
  /** when the agreement was signed — a renewal counts once signed */
  signedAt: number;
  terminatedAt: number | null;
}

export interface VendorProgram {
  id: string;
  vendorId: string;
  title: string;
  startedAt: number;
  endedAt: number | null;
  learners: number;
}

export interface VendorReview {
  id: string;
  vendorId: string;
  rating: number;
  comment: string;
  reviewer: string;
  at: number;
}

export interface VendorSpend {
  id: string;
  vendorId: string;
  amount: number;
  date: number;
  description: string;
}

export interface VendorUpdate {
  id: string;
  vendorId: string;
  text: string;
  kind: UpdateKind;
  at: number;
}

const at = (y: number, m: number, d: number, h = 10, min = 0) => new Date(y, m - 1, d, h, min).getTime();
export const HOUR_MS = 3_600_000;
export const DAY_MS = 24 * HOUR_MS;
export const VENDOR_NOW = at(2025, 8, 13, 16);
export const VENDOR_LAST_YEAR = at(2024, 8, 13, 16);
/** contracts ending inside this window count as "renewal due soon" */
export const RENEWAL_WINDOW_DAYS = 150;
/** inside this window a vendor shows "Renewal Due" */
export const RENEWAL_DUE_DAYS = 45;

export const VENDOR_CATEGORIES: VendorCategory[] = ["Online Learning", "Training Provider", "Certification", "LMS & Content", "Consulting", "Other"];
export const SERVICE_TYPE: Record<VendorCategory, string> = { "Online Learning": "Online Platform", "Training Provider": "Training Provider", Certification: "Certification", "LMS & Content": "LMS & Content", Consulting: "Consulting", Other: "Other" };
export const VENDOR_STATUSES: VendorStatus[] = ["Active", "Renewal Due", "Onboarding", "Inactive"];

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function apportion(w: number[], total: number): number[] {
  const s = w.reduce((a, b) => a + b, 0);
  const raw = w.map((v) => (v / s) * total);
  const out = raw.map(Math.floor);
  let left = total - out.reduce((a, b) => a + b, 0);
  raw.map((v, i) => ({ i, f: v - Math.floor(v) })).sort((a, b) => b.f - a.f).forEach(({ i }) => { if (left > 0) { out[i]++; left--; } });
  return out;
}

interface Seed {
  name: string;
  logo: string;
  category: VendorCategory;
  specialization: string;
  state: VendorState;
  onboarded: number;
  partner: number | null;
  inactive?: number;
  programs: number;
  /** total learners on active programs; null = generated */
  learners?: number;
  rating: number | null;
  lyRating: number | null;
  contracts: [number, number, number][]; // [start, end, value]
  contact: string;
  domain: string;
}

const S: Seed[] = [
  { name: "LinkedIn Learning", logo: "linkedin", category: "Online Learning", specialization: "Leadership & Business", state: "active", onboarded: at(2021, 11, 2), partner: at(2022, 1, 1), programs: 12, learners: 1240, rating: 4.8, lyRating: 4.4, contracts: [[at(2024, 1, 1, 0), at(2024, 12, 31, 0), 11_400], [at(2025, 1, 1, 0), at(2025, 12, 31, 0), 12_000]], contact: "Hannah Lee", domain: "linkedin.com" },
  { name: "Coursera for Business", logo: "coursera", category: "Online Learning", specialization: "Technology & Data", state: "active", onboarded: at(2022, 2, 14), partner: at(2022, 3, 16), programs: 8, learners: 980, rating: 4.5, lyRating: 4.1, contracts: [[at(2024, 3, 16, 0), at(2026, 3, 15, 0), 37_600]], contact: "Marcus Bell", domain: "coursera.org" },
  { name: "AWS Training", logo: "aws", category: "Certification", specialization: "Cloud & IT Infrastructure", state: "active", onboarded: at(2022, 9, 5), partner: at(2022, 12, 1), programs: 6, learners: 540, rating: 4.6, lyRating: 4.2, contracts: [[at(2023, 12, 1, 0), at(2024, 11, 30, 0), 9_000], [at(2024, 12, 1, 0), at(2025, 11, 30, 0), 10_000]], contact: "Priya Nair", domain: "aws.amazon.com" },
  { name: "Microsoft Learn", logo: "microsoft", category: "Online Learning", specialization: "Productivity & IT", state: "active", onboarded: at(2022, 12, 1), partner: at(2023, 1, 21), programs: 9, learners: 860, rating: 4.4, lyRating: 4.0, contracts: [[at(2024, 1, 21, 0), at(2025, 1, 20, 0), 7_200], [at(2025, 1, 21, 0), at(2026, 1, 20, 0), 7_800]], contact: "Tom Andersen", domain: "learn.microsoft.com" },
  { name: "FranklinCovey", logo: "franklincovey", category: "Training Provider", specialization: "Leadership & Management", state: "active", onboarded: at(2023, 7, 10), partner: at(2023, 9, 16), programs: 7, rating: 4.2, lyRating: 3.8, contracts: [[at(2023, 9, 16, 0), at(2024, 9, 15, 0), 14_000], [at(2024, 9, 16, 0), at(2025, 9, 15, 0), 15_500]], contact: "Grace Miller", domain: "franklincovey.com" },
  { name: "Skillsoft", logo: "skillsoft", category: "Online Learning", specialization: "Business & Compliance", state: "active", onboarded: at(2023, 12, 4), partner: at(2024, 3, 1), programs: 10, rating: 4.3, lyRating: 3.9, contracts: [[at(2024, 3, 1, 0), at(2026, 2, 28, 0), 22_000]], contact: "Ivan Petrov", domain: "skillsoft.com" },
  { name: "HBR Learning", logo: "hbr", category: "Training Provider", specialization: "Executive Education", state: "active", onboarded: at(2023, 8, 21), partner: at(2023, 10, 11), programs: 4, learners: 620, rating: 4.7, lyRating: 4.3, contracts: [[at(2023, 10, 11, 0), at(2024, 10, 10, 0), 16_000], [at(2024, 10, 11, 0), at(2025, 10, 10, 0), 17_500]], contact: "Olivia Grant", domain: "hbr.org" },
  { name: "Udemy Business", logo: "udemy", category: "Online Learning", specialization: "Professional Skills", state: "active", onboarded: at(2023, 11, 15), partner: at(2024, 2, 1), programs: 14, rating: 4.1, lyRating: 3.7, contracts: [[at(2024, 2, 1, 0), at(2025, 1, 31, 0), 8_800], [at(2025, 2, 1, 0), at(2026, 1, 31, 0), 9_600]], contact: "Leo Fischer", domain: "business.udemy.com" },
  { name: "Dale Carnegie", logo: "dalecarnegie", category: "Training Provider", specialization: "Communication & Soft Skills", state: "active", onboarded: at(2023, 3, 6), partner: at(2023, 4, 1), programs: 5, rating: 4.0, lyRating: 3.6, contracts: [[at(2024, 9, 1, 0), at(2025, 8, 31, 0), 11_000]], contact: "Ruth Collins", domain: "dalecarnegie.com" },
  { name: "Cornerstone OnDemand", logo: "cornerstone", category: "LMS & Content", specialization: "Compliance & HR", state: "active", onboarded: at(2022, 12, 12), partner: at(2023, 3, 21), programs: 11, rating: 4.2, lyRating: 3.8, contracts: [[at(2023, 3, 21, 0), at(2026, 3, 20, 0), 54_000]], contact: "Ethan Brooks", domain: "cornerstoneondemand.com" },
  { name: "Pluralsight", logo: "pluralsight", category: "Online Learning", specialization: "Technology & Data", state: "active", onboarded: at(2023, 10, 2), partner: at(2024, 1, 1), programs: 9, rating: 4.3, lyRating: 3.9, contracts: [[at(2024, 1, 1, 0), at(2025, 12, 31, 0), 12_000]], contact: "Nina Shah", domain: "pluralsight.com" },
  { name: "edX for Business", logo: "edx", category: "Online Learning", specialization: "Data & Analytics", state: "active", onboarded: at(2024, 5, 20), partner: at(2024, 7, 1), programs: 8, rating: 4.2, lyRating: 3.8, contracts: [[at(2024, 7, 1, 0), at(2026, 6, 30, 0), 18_000]], contact: "Samuel Ortiz", domain: "edx.org" },
  { name: "Google Cloud Skills Boost", logo: "google", category: "Certification", specialization: "Cloud & IT Infrastructure", state: "active", onboarded: at(2024, 6, 3), partner: at(2025, 5, 1), programs: 7, rating: 4.3, lyRating: null, contracts: [[at(2025, 5, 1, 0), at(2026, 4, 30, 0), 8_400]], contact: "Aisha Rahman", domain: "cloudskillsboost.google" },
  { name: "Center for Creative Leadership", logo: "ccl", category: "Training Provider", specialization: "Leadership & Management", state: "active", onboarded: at(2024, 3, 11), partner: at(2024, 6, 1), programs: 7, rating: 4.3, lyRating: 3.9, contracts: [[at(2024, 6, 1, 0), at(2026, 5, 31, 0), 26_000]], contact: "Henry Walsh", domain: "ccl.org" },
  { name: "PMI", logo: "pmi", category: "Certification", specialization: "Project Management", state: "active", onboarded: at(2024, 5, 6), partner: at(2024, 8, 1), programs: 6, rating: 4.2, lyRating: 3.8, contracts: [[at(2024, 8, 1, 0), at(2026, 7, 31, 0), 9_200]], contact: "Carla Mendes", domain: "pmi.org" },
  { name: "Docebo", logo: "docebo", category: "LMS & Content", specialization: "Learning Technology", state: "active", onboarded: at(2024, 10, 7), partner: at(2025, 6, 16), programs: 6, rating: 4.2, lyRating: null, contracts: [[at(2025, 6, 16, 0), at(2026, 6, 15, 0), 21_000]], contact: "Julien Roy", domain: "docebo.com" },
  { name: "Deloitte Learning Advisory", logo: "deloitte", category: "Consulting", specialization: "L&D Strategy", state: "active", onboarded: at(2024, 6, 24), partner: at(2024, 10, 1), programs: 6, rating: 4.3, lyRating: null, contracts: [[at(2024, 10, 1, 0), at(2026, 9, 30, 0), 48_000]], contact: "Fiona Clarke", domain: "deloitte.com" },
  { name: "Toastmasters Corporate", logo: "toastmasters", category: "Training Provider", specialization: "Communication & Soft Skills", state: "active", onboarded: at(2023, 5, 15), partner: at(2023, 6, 1), programs: 5, rating: 4.2, lyRating: 3.8, contracts: [], contact: "Ben Turner", domain: "toastmasters.org" },
  { name: "CompTIA", logo: "comptia", category: "Certification", specialization: "Cybersecurity", state: "active", onboarded: at(2024, 7, 8), partner: at(2025, 2, 16), programs: 5, rating: 4.1, lyRating: null, contracts: [[at(2025, 2, 16, 0), at(2026, 2, 15, 0), 6_500]], contact: "Diego Alvarez", domain: "comptia.org" },
  { name: "Gartner for HR", logo: "gartner", category: "Consulting", specialization: "HR Strategy", state: "active", onboarded: at(2024, 4, 22), partner: at(2024, 11, 4), programs: 4, rating: 4.3, lyRating: null, contracts: [], contact: "Laura Chen", domain: "gartner.com" },
  { name: "Mindful Workplace Co.", logo: "mindful", category: "Other", specialization: "Wellbeing & Resilience", state: "active", onboarded: at(2024, 7, 29), partner: at(2025, 1, 13), programs: 4, rating: 4.2, lyRating: null, contracts: [], contact: "Maya Patel", domain: "mindfulworkplace.co" },
  { name: "SafetyFirst Academy", logo: "safetyfirst", category: "Training Provider", specialization: "Health & Safety", state: "active", onboarded: at(2023, 9, 4), partner: at(2023, 10, 1), programs: 3, rating: 4.3, lyRating: 3.9, contracts: [], contact: "Owen Price", domain: "safetyfirst.academy" },
  { name: "Articulate 360", logo: "articulate", category: "LMS & Content", specialization: "Content Authoring", state: "onboarding", onboarded: at(2025, 7, 14), partner: null, programs: 0, rating: null, lyRating: null, contracts: [], contact: "Zoe Martin", domain: "articulate.com" },
  { name: "Simplilearn", logo: "simplilearn", category: "Online Learning", specialization: "Digital Skills", state: "onboarding", onboarded: at(2025, 7, 28), partner: null, programs: 0, rating: null, lyRating: null, contracts: [], contact: "Arjun Mehta", domain: "simplilearn.com" },
  { name: "Babbel for Business", logo: "babbel", category: "Online Learning", specialization: "Languages", state: "inactive", onboarded: at(2023, 2, 6), partner: at(2023, 3, 1), inactive: at(2025, 3, 1), programs: 0, rating: null, lyRating: 3.8, contracts: [[at(2024, 3, 1, 0), at(2025, 2, 28, 0), 5_400]], contact: "Klara Weber", domain: "babbel.com" },
  { name: "Treehouse", logo: "treehouse", category: "Online Learning", specialization: "Web Development", state: "inactive", onboarded: at(2022, 8, 1), partner: at(2022, 9, 1), inactive: at(2024, 11, 15), programs: 0, rating: null, lyRating: 3.7, contracts: [], contact: "Sam Rivera", domain: "teamtreehouse.com" },
  { name: "Leadership Dynamics Ltd", logo: "leadershipdynamics", category: "Training Provider", specialization: "Leadership & Management", state: "inactive", onboarded: at(2023, 4, 17), partner: at(2023, 6, 1), inactive: at(2025, 6, 1), programs: 0, rating: null, lyRating: 3.9, contracts: [[at(2023, 6, 1, 0), at(2025, 5, 31, 0), 19_000]], contact: "Peter Hughes", domain: "leadershipdynamics.co.uk" },
  { name: "EventPro Venues", logo: "eventpro", category: "Other", specialization: "Venues & Logistics", state: "inactive", onboarded: at(2023, 1, 9), partner: at(2023, 2, 1), inactive: at(2025, 1, 20), programs: 0, rating: null, lyRating: 3.7, contracts: [], contact: "Megan Ross", domain: "eventpro.events" },
];

const vid = (i: number) => `vn-${i + 1}`;

export const VENDORS: Vendor[] = S.map((s, i) => ({
  id: vid(i), name: s.name, logo: s.logo, category: s.category, specialization: s.specialization, state: s.state,
  onboardedAt: s.onboarded, partnerSince: s.partner, inactiveSince: s.inactive ?? null,
  contactName: s.contact, contactEmail: `${s.contact.split(" ")[0].toLowerCase()}@${s.domain}`, website: `https://${s.domain}`,
}));

export const VENDOR_CONTRACTS: VendorContract[] = S.flatMap((s, i) => s.contracts.map(([start, end, value], k) => ({
  id: `vc-${i + 1}-${k + 1}`, vendorId: vid(i), title: `${s.name} ${new Date(start).getFullYear()}${new Date(end).getFullYear() !== new Date(start).getFullYear() ? `–${String(new Date(end).getFullYear()).slice(2)}` : ""} agreement`,
  start, end, value, signedAt: start - 14 * DAY_MS, autoRenew: s.state === "active" && k === s.contracts.length - 1 && i % 3 !== 1, terminatedAt: null,
})));

const TOPICS: Record<string, string[]> = {
  "Online Learning": ["Data Analytics", "Leadership Essentials", "Python for Business", "Project Management", "Excel Mastery", "Cloud Basics", "Design Thinking", "Agile Foundations", "Negotiation", "Time Management", "UX Writing", "Power BI"],
  "Training Provider": ["Leading Teams", "Coaching for Managers", "Presentation Skills", "Emotional Intelligence", "Change Leadership", "Customer Conversations", "Strategic Thinking"],
  Certification: ["Solutions Architect", "Cloud Practitioner", "Security+", "PMP Prep", "Data Engineer", "DevOps Engineer", "CAPM"],
  "LMS & Content": ["Compliance Library", "Onboarding Paths", "Code of Conduct", "Data Privacy", "Anti-Harassment", "Skills Academy"],
  Consulting: ["Skills Strategy", "Capability Framework", "Learning Culture", "Workforce Planning", "HR Analytics", "Career Architecture"],
  Other: ["Resilience Workshop", "Mindfulness Series", "Stress Management", "Wellbeing Week"],
};

function generatePrograms(): VendorProgram[] {
  const rng = mulberry32(2222);
  const out: VendorProgram[] = [];
  let n = 0;
  const pickTopic = (s: Seed, k: number) => { const t = TOPICS[s.category]; return t[(k + Math.floor(rng() * t.length)) % t.length]; };
  const date = (a: number, b: number) => Math.round(a + rng() * (b - a));
  // which programs of established vendors started inside the last year
  const lateQuota = 24;
  const established = S.map((s, i) => ({ s, i })).filter(({ s }) => s.programs && s.partner! <= VENDOR_LAST_YEAR);
  const slots = established.flatMap(({ i, s }) => Array.from({ length: s.programs }, (_, k) => `${i}:${k}`));
  const late = new Set<string>();
  while (late.size < lateQuota) late.add(slots[Math.floor(rng() * slots.length)]);
  S.forEach((s, i) => {
    if (!s.programs) return;
    const learners = apportion(Array.from({ length: s.programs }, () => 0.6 + rng()), s.learners ?? Math.round(s.programs * (70 + rng() * 60)));
    for (let k = 0; k < s.programs; k++) {
      const recent = s.partner! > VENDOR_LAST_YEAR || late.has(`${i}:${k}`);
      const startedAt = recent ? date(Math.max(s.partner!, VENDOR_LAST_YEAR + DAY_MS), VENDOR_NOW - 4 * DAY_MS) : date(s.partner!, VENDOR_LAST_YEAR - 7 * DAY_MS);
      out.push({ id: `vp-${++n}`, vendorId: vid(i), title: `${pickTopic(s, k)} ${["Program", "Cohort", "Track", "Academy"][k % 4]}`, startedAt, endedAt: null, learners: learners[k] });
    }
  });
  // completed programs that were still running a year ago
  const finished = S.map((s, i) => ({ s, i })).filter(({ s }) => s.partner && s.partner <= VENDOR_LAST_YEAR - 30 * DAY_MS && (s.inactive ?? Infinity) > VENDOR_LAST_YEAR);
  for (let k = 0; k < 22; k++) {
    const { s, i } = finished[k % finished.length];
    const endCap = Math.min(s.inactive ?? VENDOR_NOW - 10 * DAY_MS, VENDOR_NOW - 10 * DAY_MS);
    out.push({ id: `vp-${++n}`, vendorId: vid(i), title: `${pickTopic(s, k)} Cohort ${2024}`, startedAt: date(Math.max(s.partner!, VENDOR_LAST_YEAR - 300 * DAY_MS), VENDOR_LAST_YEAR - 5 * DAY_MS), endedAt: date(VENDOR_LAST_YEAR + 5 * DAY_MS, endCap), learners: Math.round(40 + rng() * 120) });
  }
  return out;
}
export const VENDOR_PROGRAMS: VendorProgram[] = generatePrograms();

const COMMENTS: Record<number, string[]> = {
  5: ["Excellent content and delivery", "Learners loved it", "Great facilitators, very practical", "Top quality, easy to roll out"],
  4: ["Solid program, minor scheduling issues", "Good content, could use more local examples", "Reliable partner", "Positive learner feedback"],
  3: ["Average engagement", "Content felt dated in places", "Support response was slow"],
  2: ["Below expectations", "Low completion rates"],
  1: ["Poor experience"],
};
const REVIEWERS = ["Priya Sharma", "James Wilson", "Ayesha Khan", "Michael Chen", "Sarah Ahmed", "Daniel Kim"];

function generateReviews(): VendorReview[] {
  const rng = mulberry32(3131);
  const out: VendorReview[] = [];
  let n = 0;
  const year = (vendorIndex: number, target: number, from: number, to: number) => {
    const total = Math.round(target * 10);
    const base = Math.floor(total / 10);
    const ups = total - base * 10;
    for (let k = 0; k < 10; k++) {
      const rating = Math.min(5, base + (k < ups ? 1 : 0));
      const list = COMMENTS[rating];
      out.push({ id: `vr-${++n}`, vendorId: vid(vendorIndex), rating, comment: list[Math.floor(rng() * list.length)], reviewer: REVIEWERS[Math.floor(rng() * REVIEWERS.length)], at: Math.round(from + ((k + rng() * 0.8) / 10) * (to - from)) });
    }
  };
  S.forEach((s, i) => {
    if (s.rating !== null) year(i, s.rating, Math.max(s.partner!, VENDOR_LAST_YEAR + DAY_MS), VENDOR_NOW - 4 * DAY_MS);
    if (s.lyRating !== null) year(i, s.lyRating, VENDOR_LAST_YEAR - 364 * DAY_MS, VENDOR_LAST_YEAR - DAY_MS);
  });
  // Dale Carnegie's latest review lands with the "performance review completed" update
  const dale = out.filter((r) => r.vendorId === vid(8) && r.at > VENDOR_LAST_YEAR).sort((a, b) => b.at - a.at)[0];
  dale.at = VENDOR_NOW - 3 * DAY_MS - HOUR_MS;
  dale.comment = "Quarterly performance review completed";
  return out;
}
export const VENDOR_REVIEWS: VendorReview[] = generateReviews();

/** month starts: index 0 = Sep 2023 … 23 = Aug 2025 */
export const SPEND_MONTHS = Array.from({ length: 24 }, (_, k) => new Date(2023, 8 + k, 1).getTime());
function generateSpend(): VendorSpend[] {
  const rng = mulberry32(4242);
  const totals = [42, 44, 46, 45, 47, 50, 48, 49, 47, 50, 51, 51, 40, 46, 52, 48, 55, 60, 54, 63, 58, 62, 66, 68];
  const out: VendorSpend[] = [];
  let n = 0;
  SPEND_MONTHS.forEach((start, k) => {
    const end = k === 23 ? VENDOR_NOW - DAY_MS : SPEND_MONTHS[k + 1] ?? new Date(2025, 8, 1).getTime();
    const eligible = S.map((s, i) => ({ s, i })).filter(({ s }) => s.partner && s.partner < end && (s.inactive ?? Infinity) > start);
    const chosen = eligible.filter(() => rng() < 0.6);
    const list = chosen.length >= 3 ? chosen : eligible;
    const units = apportion(list.map(({ s }) => (s.programs || 3) * (0.5 + rng())), totals[k]);
    list.forEach(({ s, i }, j) => {
      if (!units[j]) return;
      const from = Math.max(start, s.partner!);
      const to = Math.min(end, s.inactive ?? Infinity);
      out.push({ id: `vs-${++n}`, vendorId: vid(i), amount: units[j] * 100, date: Math.round(from + rng() * (to - from - HOUR_MS)), description: rng() < 0.5 ? "Invoice — program delivery" : "License / seat charges" });
    });
  });
  return out;
}
export const VENDOR_SPEND: VendorSpend[] = generateSpend();

function generateUpdates(): VendorUpdate[] {
  const fixed: [number, string, UpdateKind, number][] = [
    [0, "Added 2 new leadership courses", "content", VENDOR_NOW - 2 * HOUR_MS],
    [2, "Contract renewed for 1 year", "contract", VENDOR_NOW - 5 * HOUR_MS],
    [1, "New Data Analytics program launched", "program", VENDOR_NOW - 25 * HOUR_MS],
    [4, "Upcoming renewal on Sep 15, 2025", "renewal", VENDOR_NOW - 29 * HOUR_MS],
    [7, "Added 5 new technical courses", "content", VENDOR_NOW - 50 * HOUR_MS],
    [8, "Performance review completed", "review", VENDOR_NOW - 3 * DAY_MS - HOUR_MS],
  ];
  const out: VendorUpdate[] = fixed.map(([i, text, kind, t], k) => ({ id: `vu-${k + 1}`, vendorId: vid(i), text, kind, at: t }));
  let n = out.length;
  for (const p of VENDOR_PROGRAMS) if (!p.endedAt && p.startedAt > VENDOR_NOW - 90 * DAY_MS && p.startedAt < VENDOR_NOW - 4 * DAY_MS) out.push({ id: `vu-${++n}`, vendorId: p.vendorId, text: `${p.title} launched`, kind: "program", at: p.startedAt });
  for (const c of VENDOR_CONTRACTS) if (c.start > VENDOR_NOW - 240 * DAY_MS && c.start < VENDOR_NOW) out.push({ id: `vu-${++n}`, vendorId: c.vendorId, text: `${c.title} signed`, kind: "contract", at: c.start + 10 * HOUR_MS });
  for (const v of VENDORS) if (v.onboardedAt > VENDOR_NOW - 60 * DAY_MS) out.push({ id: `vu-${++n}`, vendorId: v.id, text: "Registered as a new vendor", kind: "vendor", at: v.onboardedAt });
  return out.sort((a, b) => b.at - a.at);
}
export const VENDOR_UPDATES: VendorUpdate[] = generateUpdates();
