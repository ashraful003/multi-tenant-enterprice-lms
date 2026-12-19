/**
 * Organization Admin — Screen 16 (Skills & Competencies).
 *
 * Department × role records carry the competency scores per skill category, assessed / ready employees and
 * the monthly history; skills carry their score in each department; gaps, development areas and updates are
 * their own collections. Every widget is computed from these, so the department / role / category filters
 * flow through the KPIs, matrix, distribution, gaps, priorities, trend and updates alike.
 */

export type SkillCategory = "Leadership" | "Communication" | "Technical Skills" | "Problem Solving" | "Digital Literacy";
export type SkillRole = "Individual Contributor" | "Team Lead" | "Manager" | "Executive";
export type SkillLevel = "Advanced" | "Intermediate" | "Beginner" | "Not Assessed";
export type GapUrgency = "High" | "Medium" | "Low";

export interface DeptRoleRecord {
  id: string;
  department: string;
  role: SkillRole;
  headcount: number;
  assessed: number;
  prevAssessed: number;
  ready: number;
  /** average score (1–5) per category */
  scores: Record<SkillCategory, number>;
  /** score / readiness-% difference from today, Aug → Dec (for the trend chart and "vs last month") */
  scoreDelta: number[];
  readyDelta: number[];
}

export interface Skill {
  id: string;
  name: string;
  category: SkillCategory;
  addedAt: number;
  /** department → average score; empty when the skill has not been assessed yet */
  byDept: Record<string, number>;
}

export interface SkillGap {
  id: string;
  skill: string;
  category: SkillCategory;
  department: string;
  role: SkillRole;
  affected: number;
  urgency: GapUrgency;
  openedAt: number;
  learningPath: string | null;
}

export interface DevelopmentArea {
  id: string;
  name: string;
  category: SkillCategory;
  departments: string[];
  priority: "High" | "Medium";
  prevPriority: "High" | "Medium";
  progress: number;
}

export interface CompetencyUpdate {
  id: string;
  person: string;
  text: string;
  detail: string;
  department: string;
  role: SkillRole;
  category: SkillCategory;
  at: number;
}

export const SKILLS_NOW = new Date(2025, 0, 28, 15, 0).getTime();
export const DAY_MS = 24 * 3600_000;
export const SKILL_CATEGORIES: SkillCategory[] = ["Leadership", "Communication", "Technical Skills", "Problem Solving", "Digital Literacy"];
export const SKILL_ROLES: SkillRole[] = ["Individual Contributor", "Team Lead", "Manager", "Executive"];
export const TREND_MONTHS = ["Aug", "Sep", "Oct", "Nov", "Dec", "Jan"];
export const LEARNING_PATHS = ["Data Analytics Foundations", "Strategic Leadership Program", "Cloud Practitioner Path", "People Manager Essentials", "Cybersecurity Fundamentals", "Project Management Professional", "Communication Mastery", "Digital Skills Bootcamp"];

/** level bands on the 1–5 scale */
export const levelOf = (score: number | null | undefined): SkillLevel => (score === null || score === undefined ? "Not Assessed" : score >= 4 ? "Advanced" : score >= 3 ? "Intermediate" : "Beginner");

export const DEPARTMENTS: { name: string; short: string; headcount: number; assessed: number; readyPct: number; scores: number[] }[] = [
  { name: "Product & Engineering", short: "Engineering", headcount: 230, assessed: 190, readyPct: 0.81, scores: [3.9, 3.8, 4.7, 4.6, 4.5] },
  { name: "Sales & Business Dev.", short: "Sales", headcount: 120, assessed: 95, readyPct: 0.76, scores: [3.9, 4.6, 3.8, 3.9, 4.3] },
  { name: "Marketing", short: "Marketing", headcount: 70, assessed: 55, readyPct: 0.75, scores: [3.8, 4.5, 3.6, 3.7, 4.4] },
  { name: "Human Resources", short: "HR", headcount: 35, assessed: 30, readyPct: 0.7, scores: [4.3, 4.6, 2.8, 3.7, 3.6] },
  { name: "Finance & Accounting", short: "Finance", headcount: 45, assessed: 38, readyPct: 0.79, scores: [3.9, 3.8, 3.9, 4.6, 3.8] },
  { name: "Customer Support", short: "Customer Support", headcount: 160, assessed: 120, readyPct: 0.72, scores: [2.9, 4.6, 3.8, 3.7, 4.5] },
  { name: "Operations", short: "Operations", headcount: 150, assessed: 112, readyPct: 0.78, scores: [3.9, 3.8, 3.9, 4.4, 4.5] },
  { name: "Executive Leadership", short: "Leadership", headcount: 50, assessed: 42, readyPct: 0.95, scores: [4.8, 4.8, 3.9, 4.6, 4.4] },
];
export const DEPARTMENT_NAMES = DEPARTMENTS.map((d) => d.name);
export const DEPT_SHORT: Record<string, string> = Object.fromEntries(DEPARTMENTS.map((d) => [d.name, d.short]));

const SCORE_DELTA = [-1.0, -0.8, -0.6, -0.5, -0.3];
const READY_DELTA = [-18, -15, -12, -9, -6];
const ASSESSED_LAST_MONTH = 51;
const TOTAL_READY = 532;

/** integer split of `total` by weights (largest remainder) */
function apportion(weights: number[], total: number) {
  const sum = weights.reduce((s, w) => s + w, 0) || 1;
  const raw = weights.map((w) => (w * total) / sum);
  const out = raw.map(Math.floor);
  let left = total - out.reduce((s, v) => s + v, 0);
  raw.map((v, i) => [v - Math.floor(v), i] as const).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { out[i]++; left--; } });
  return out;
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildDeptRoles(): DeptRoleRecord[] {
  const out: DeptRoleRecord[] = [];
  const prevAssessedTotal = DEPARTMENTS.reduce((s, d) => s + d.assessed, 0) - ASSESSED_LAST_MONTH;
  const prevByDept = apportion(DEPARTMENTS.map((d) => d.assessed), prevAssessedTotal);
  const readyByDept = apportion(DEPARTMENTS.map((d) => d.assessed * d.readyPct), TOTAL_READY);
  DEPARTMENTS.forEach((d, di) => {
    const exec = d.name === "Executive Leadership";
    const roles: SkillRole[] = exec ? ["Executive"] : ["Individual Contributor", "Team Lead", "Manager"];
    const shares = exec ? [1] : [0.7, 0.18, 0.12];
    const offsets = exec ? [0] : [-0.12, 0.12, 0.3];
    const heads = apportion(shares, d.headcount);
    const assessed = apportion(shares, d.assessed);
    const prev = apportion(shares, prevByDept[di]);
    const ready = apportion(roles.map((_, k) => assessed[k] * (exec ? 1 : [0.92, 1.08, 1.2][k])), readyByDept[di]).map((v, k) => Math.min(v, assessed[k]));
    const centre = offsets.reduce((s, o, k) => s + o * assessed[k], 0) / d.assessed;
    roles.forEach((role, k) => {
      const scores = Object.fromEntries(SKILL_CATEGORIES.map((c, ci) => [c, +Math.min(5, d.scores[ci] + offsets[k] - centre).toFixed(3)])) as Record<SkillCategory, number>;
      out.push({ id: `dr-${di + 1}-${k + 1}`, department: d.name, role, headcount: heads[k], assessed: assessed[k], prevAssessed: prev[k], ready: ready[k], scores, scoreDelta: SCORE_DELTA, readyDelta: READY_DELTA });
    });
  });
  return out;
}
export const SKILL_DEPT_ROLES: DeptRoleRecord[] = buildDeptRoles();

const NAMES: Record<SkillCategory, string[]> = {
  Leadership: ["Strategic Planning", "People Management", "Coaching & Mentoring", "Decision Making", "Change Management", "Delegation", "Conflict Resolution", "Team Building", "Vision Setting", "Performance Management", "Stakeholder Management", "Executive Presence", "Emotional Intelligence", "Accountability", "Succession Planning", "Influencing", "Negotiation", "Business Acumen", "Talent Development", "Inclusive Leadership", "Crisis Leadership", "Goal Setting", "Feedback Delivery", "Cross-functional Leadership", "Leading Remote Teams", "Resource Planning"],
  Communication: ["Presentation Skills", "Business Writing", "Active Listening", "Storytelling", "Public Speaking", "Email Etiquette", "Meeting Facilitation", "Persuasion", "Cross-cultural Communication", "Customer Communication", "Technical Writing", "Report Writing", "Difficult Conversations", "Giving Feedback", "Receiving Feedback", "Interpersonal Skills", "Virtual Communication", "Documentation", "Visual Communication", "Pitching", "Media Relations", "Internal Communications", "Data Storytelling", "Proposal Writing", "Workshop Facilitation", "Social Media Communication", "Translation & Localization", "Brand Voice"],
  "Technical Skills": ["Cloud Architecture", "Cybersecurity", "Data Analysis", "SQL", "Python", "JavaScript", "API Design", "DevOps", "Kubernetes", "Machine Learning", "Data Engineering", "Network Administration", "Database Administration", "QA Automation", "Mobile Development", "UI Development", "System Design", "Microservices", "CI/CD", "Linux Administration", "Cloud Security", "Data Visualization", "ERP Systems", "CRM Administration", "Financial Modeling", "Accounting Standards", "Supply Chain Systems", "Quality Management", "Lean Six Sigma", "Equipment Maintenance", "Health & Safety Compliance", "Payroll Systems", "HRIS Administration", "Advanced Excel", "Power BI", "Tableau", "Salesforce", "SAP", "Project Management", "Agile & Scrum"],
  "Problem Solving": ["Critical Thinking", "Root Cause Analysis", "Analytical Reasoning", "Creative Problem Solving", "Design Thinking", "Process Improvement", "Risk Assessment", "Troubleshooting", "Systems Thinking", "Data-driven Decisions", "Prioritization", "Research Skills", "Hypothesis Testing", "Scenario Planning", "Cost-benefit Analysis", "Innovation", "Experimentation", "Logical Reasoning", "Attention to Detail", "Planning & Organizing", "Time Management", "Customer Problem Solving", "Quantitative Reasoning", "Resourcefulness", "Adaptability", "Judgment"],
  "Digital Literacy": ["Microsoft 365", "Google Workspace", "Collaboration Tools", "Digital Security Awareness", "Generative AI Tools", "Prompt Engineering", "Digital Marketing", "SEO", "Marketing Automation", "Low-code Tools", "Spreadsheet Skills", "Online Research", "Data Privacy Awareness", "Video Conferencing", "Cloud Storage", "E-commerce Platforms", "Social Media Tools", "Digital Analytics", "Automation (RPA)", "Mobile Productivity", "Learning Platforms", "Digital Workflow", "Virtual Whiteboards", "Content Management Systems", "Digital Accessibility", "Information Management", "Chat & Messaging Tools", "Digital Etiquette"],
};
/** org-wide level of each skill: 56 Advanced, 50 Intermediate, 27 Beginner, 15 not assessed yet */
const LEVEL_COUNTS: [SkillLevel, number][] = [["Advanced", 56], ["Intermediate", 50], ["Beginner", 27], ["Not Assessed", 15]];
const FORCED: Record<string, SkillLevel> = { "Prompt Engineering": "Intermediate", "Data Analysis": "Beginner", "Strategic Planning": "Intermediate", "Cloud Architecture": "Beginner", "People Management": "Intermediate", Cybersecurity: "Intermediate", "Project Management": "Intermediate" };
/** the 15 unassessed skills plus Prompt Engineering were added in the last month */
const NEW_ASSESSED = "Prompt Engineering";

function buildSkills(): Skill[] {
  const rnd = mulberry32(1616);
  const all = SKILL_CATEGORIES.flatMap((c) => NAMES[c].map((name) => ({ name, category: c })));
  // hand out levels: forced ones first, the rest shuffled
  const pool: SkillLevel[] = LEVEL_COUNTS.flatMap(([l, n]) => Array.from({ length: n - Object.values(FORCED).filter((f) => f === l).length }, () => l));
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  let p = 0;
  const weights = DEPARTMENTS.map((d) => d.assessed);
  const wSum = weights.reduce((s, w) => s + w, 0);
  return all.map(({ name, category }, i) => {
    const level = FORCED[name] ?? pool[p++];
    const ci = SKILL_CATEGORIES.indexOf(category);
    const catMean = DEPARTMENTS.reduce((s, d, k) => s + d.scores[ci] * weights[k], 0) / wSum;
    // the unassessed skills are the newest, plus one recent addition that already has scores
    const isNew = level === "Not Assessed" || name === NEW_ASSESSED;
    const addedAt = isNew ? SKILLS_NOW - (2 + Math.floor(rnd() * 25)) * DAY_MS : SKILLS_NOW - (60 + Math.floor(rnd() * 400)) * DAY_MS;
    if (level === "Not Assessed") return { id: `sk-${i + 1}`, name, category, addedAt, byDept: {} };
    const target = level === "Advanced" ? 4.05 + rnd() * 0.7 : level === "Intermediate" ? 3.1 + rnd() * 0.8 : 2.2 + rnd() * 0.7;
    const raw = DEPARTMENTS.map((d) => d.scores[ci] + (target - catMean) + (rnd() - 0.5) * 0.5);
    const shift = target - raw.reduce((s, v, k) => s + v * weights[k], 0) / wSum;
    const byDept = Object.fromEntries(DEPARTMENTS.map((d, k) => [d.name, +Math.max(1, Math.min(5, raw[k] + shift)).toFixed(2)]));
    return { id: `sk-${i + 1}`, name, category, addedAt, byDept };
  });
}
export const SKILLS: Skill[] = buildSkills();

/* gaps: the six from the design, then the weakest skill / department pairs */
type GapRow = [string, string, SkillRole, number, GapUrgency, number];
const DESIGN_GAPS: GapRow[] = [
  ["Data Analysis", "Marketing", "Individual Contributor", 42, "High", 40],
  ["Strategic Planning", "Operations", "Manager", 38, "High", 52],
  ["Cloud Architecture", "Product & Engineering", "Individual Contributor", 35, "High", 70],
  ["People Management", "Customer Support", "Team Lead", 28, "Medium", 21],
  ["Cybersecurity", "Finance & Accounting", "Individual Contributor", 26, "Medium", 12],
  ["Project Management", "Marketing", "Team Lead", 24, "Medium", 33],
];
const OPEN_GAPS = 56;
const NEW_GAPS = 9;

function buildGaps(): SkillGap[] {
  const cat = Object.fromEntries(SKILLS.map((s) => [s.name, s.category]));
  const gaps: SkillGap[] = DESIGN_GAPS.map(([skill, department, role, affected, urgency, days], i) => ({ id: `gp-${i + 1}`, skill, category: cat[skill], department, role, affected, urgency, openedAt: SKILLS_NOW - days * DAY_MS, learningPath: null }));
  const taken = new Set(gaps.map((g) => `${g.skill}|${g.department}`));
  const candidates = SKILLS.flatMap((s) => Object.entries(s.byDept).map(([d, v]) => ({ s, d, v }))).filter(({ s, d }) => !taken.has(`${s.name}|${d}`)).sort((a, b) => a.v - b.v);
  const rnd = mulberry32(5656);
  const roles: SkillRole[] = ["Individual Contributor", "Team Lead", "Manager"];
  for (const { s, d, v } of candidates) {
    if (gaps.length >= OPEN_GAPS) break;
    const dept = DEPARTMENTS.find((x) => x.name === d)!;
    const role: SkillRole = d === "Executive Leadership" ? "Executive" : roles[Math.floor(rnd() * 3)];
    const affected = Math.max(3, Math.min(23, Math.round(dept.assessed * (0.04 + (3.2 - Math.min(v, 3.2)) * 0.08))));
    const fresh = gaps.length >= OPEN_GAPS - (NEW_GAPS - 2); // two of the design gaps are also under 30 days old
    gaps.push({ id: `gp-${gaps.length + 1}`, skill: s.name, category: s.category, department: d, role, affected, urgency: v < 2.6 ? "High" : v < 3.1 ? "Medium" : "Low", openedAt: SKILLS_NOW - (fresh ? 5 + Math.floor(rnd() * 20) : 35 + Math.floor(rnd() * 200)) * DAY_MS, learningPath: null });
  }
  return gaps.sort((a, b) => b.affected - a.affected);
}
export const SKILL_GAPS: SkillGap[] = buildGaps();

type AreaRow = [string, SkillCategory, string[], "High" | "Medium", "High" | "Medium", number];
const ALL = DEPARTMENT_NAMES;
const AREAS: AreaRow[] = [
  ["Data & Analytics", "Technical Skills", ["Marketing", "Finance & Accounting", "Product & Engineering", "Sales & Business Dev."], "High", "High", 62],
  ["Leadership & Management", "Leadership", ["Operations", "Customer Support", "Sales & Business Dev.", "Executive Leadership"], "High", "High", 48],
  ["Cloud & Infrastructure", "Technical Skills", ["Product & Engineering", "Operations"], "High", "High", 45],
  ["Strategic Planning", "Leadership", ["Operations", "Executive Leadership", "Finance & Accounting"], "High", "High", 40],
  ["Digital Marketing", "Digital Literacy", ["Marketing", "Sales & Business Dev."], "High", "High", 38],
  ["Cybersecurity Readiness", "Technical Skills", ALL, "High", "Medium", 35],
  ["Customer Experience", "Communication", ["Customer Support", "Sales & Business Dev.", "Marketing"], "High", "Medium", 33],
  ["People Management", "Leadership", ["Customer Support", "Operations", "Human Resources"], "High", "High", 30],
  ["Agile Delivery", "Problem Solving", ["Product & Engineering", "Marketing"], "High", "High", 28],
  ["Financial Acumen", "Problem Solving", ["Finance & Accounting", "Executive Leadership", "Sales & Business Dev."], "High", "High", 26],
  ["AI & Automation", "Digital Literacy", ALL, "High", "Medium", 22],
  ["Change Management", "Leadership", ["Human Resources", "Executive Leadership", "Operations"], "High", "High", 18],
  ["Presentation Skills", "Communication", ALL, "Medium", "Medium", 70],
  ["Health & Safety", "Technical Skills", ["Operations"], "Medium", "Medium", 66],
  ["Business Writing", "Communication", ["Human Resources", "Finance & Accounting", "Marketing"], "Medium", "Medium", 55],
  ["Process Improvement", "Problem Solving", ["Operations", "Customer Support"], "Medium", "Medium", 52],
  ["Negotiation", "Communication", ["Sales & Business Dev.", "Executive Leadership"], "Medium", "Medium", 47],
  ["Project Management", "Technical Skills", ["Product & Engineering", "Marketing", "Operations"], "Medium", "Medium", 44],
];
export const DEVELOPMENT_AREAS: DevelopmentArea[] = AREAS.map(([name, category, departments, priority, prevPriority, progress], i) => ({ id: `da-${i + 1}`, name, category, departments, priority, prevPriority, progress }));

export const PEOPLE_PHOTOS: Record<string, string> = {
  "Sarah Ahmed": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
  "David Wilson": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
  "Priya Sharma": "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80",
  "Michael Chen": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
  "Ayesha Khan": "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&auto=format&fit=crop&q=80",
};

const at = (d: number, h: number, m: number) => new Date(2025, 0, d, h, m).getTime();
export const COMPETENCY_UPDATES: CompetencyUpdate[] = [
  { id: "cu-1", person: "Sarah Ahmed", text: "completed Advanced", detail: "Leadership assessment", department: "Executive Leadership", role: "Executive", category: "Leadership", at: at(28, 13, 0) },
  { id: "cu-2", person: "David Wilson", text: "improved Technical Skills", detail: "from Intermediate to Advanced", department: "Product & Engineering", role: "Individual Contributor", category: "Technical Skills", at: at(28, 10, 0) },
  { id: "cu-3", person: "Priya Sharma", text: "completed Data Analysis", detail: "certification", department: "Marketing", role: "Individual Contributor", category: "Technical Skills", at: at(28, 8, 10) },
  { id: "cu-4", person: "Michael Chen", text: "updated Communication", detail: "skill level", department: "Sales & Business Dev.", role: "Team Lead", category: "Communication", at: at(27, 16, 20) },
  { id: "cu-5", person: "Ayesha Khan", text: "started Strategic Planning", detail: "learning path", department: "Operations", role: "Manager", category: "Leadership", at: at(26, 11, 5) },
  { id: "cu-6", person: "Rohan Das", text: "passed Cybersecurity", detail: "skill assessment", department: "Finance & Accounting", role: "Individual Contributor", category: "Technical Skills", at: at(25, 14, 40) },
  { id: "cu-7", person: "Nadia Islam", text: "reached Advanced in Customer Communication", detail: "after coaching", department: "Customer Support", role: "Team Lead", category: "Communication", at: at(24, 9, 15) },
  { id: "cu-8", person: "Tanvir Ahmed", text: "completed Digital Literacy", detail: "self-assessment", department: "Human Resources", role: "Manager", category: "Digital Literacy", at: at(23, 12, 30) },
];
