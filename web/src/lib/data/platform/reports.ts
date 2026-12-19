// Platform Admin — Screen 10 (Global Reports)
// Seed data for the local server store (see lib/server/platformSeeds.ts).

export interface MasterOrgItem {
  id: string;
  name: string;
  code: string;
  tier: "Enterprise Tier" | "Business Tier" | "Starter Tier";
  industry: "Healthcare" | "Technology" | "Education" | "Manufacturing" | "Finance" | "Retail";
  activeLearners: number;
  completionRate: number;
  engagement: number;
  certificates: number;
  trend: string;
  avatarBg: string;
}

export interface ScheduledReportItem {
  id: string;
  name: string;
  reportType: "Executive Summary" | "Course Completion" | "Learner Growth" | "Certifications";
  industry: "All Industries" | "Healthcare" | "Technology" | "Education" | "Manufacturing" | "Finance" | "Retail";
  tier: "All Organizations" | "Enterprise Tier" | "Business Tier" | "Starter Tier";
  frequency: "Daily" | "Weekly" | "Monthly" | "Quarterly";
  recipients: string;
  nextRun: string;
  status: "Active" | "Scheduled" | "Paused";
}

export interface ActivityReportItem {
  id: string;
  dateTime: string;
  reportName: string;
  reportType: "Executive Summary" | "Course Completion" | "Learner Growth" | "Certifications";
  industry: "All Industries" | "Healthcare" | "Technology" | "Education" | "Manufacturing" | "Finance" | "Retail";
  tier: "All Organizations" | "Enterprise Tier" | "Business Tier" | "Starter Tier";
  type: "Generated" | "Scheduled" | "Export";
  status: "Completed";
}

// =========================================================================
// Master Datasets
// =========================================================================
export const MASTER_ORGS: MasterOrgItem[] = [
  {
    id: "org-1",
    name: "Acme Corp",
    code: "A",
    tier: "Enterprise Tier",
    industry: "Technology",
    activeLearners: 4820,
    completionRate: 92,
    engagement: 9.4,
    certificates: 8320,
    trend: "+12%",
    avatarBg: "bg-blue-100 text-blue-700",
  },
  {
    id: "org-2",
    name: "GlobalTech",
    code: "G",
    tier: "Enterprise Tier",
    industry: "Finance",
    activeLearners: 3610,
    completionRate: 78,
    engagement: 8.6,
    certificates: 6542,
    trend: "+8%",
    avatarBg: "bg-purple-100 text-purple-700",
  },
  {
    id: "org-3",
    name: "NextStep Ltd.",
    code: "N",
    tier: "Business Tier",
    industry: "Manufacturing",
    activeLearners: 3420,
    completionRate: 68,
    engagement: 8.1,
    certificates: 4230,
    trend: "+42%",
    avatarBg: "bg-indigo-100 text-indigo-700",
  },
  {
    id: "org-4",
    name: "BrightLearn",
    code: "B",
    tier: "Business Tier",
    industry: "Education",
    activeLearners: 2980,
    completionRate: 61,
    engagement: 7.8,
    certificates: 3912,
    trend: "+18%",
    avatarBg: "bg-amber-100 text-amber-700",
  },
  {
    id: "org-5",
    name: "CareWell Health",
    code: "C",
    tier: "Starter Tier",
    industry: "Healthcare",
    activeLearners: 2450,
    completionRate: 52,
    engagement: 7.1,
    certificates: 2845,
    trend: "+6%",
    avatarBg: "bg-cyan-100 text-cyan-800",
  },
  {
    id: "org-6",
    name: "BioHealth Systems",
    code: "B",
    tier: "Enterprise Tier",
    industry: "Healthcare",
    activeLearners: 4150,
    completionRate: 89,
    engagement: 9.1,
    certificates: 7420,
    trend: "+15%",
    avatarBg: "bg-emerald-100 text-emerald-800",
  },
  {
    id: "org-7",
    name: "Apex Solutions",
    code: "A",
    tier: "Enterprise Tier",
    industry: "Technology",
    activeLearners: 3920,
    completionRate: 86,
    engagement: 8.9,
    certificates: 6890,
    trend: "+11%",
    avatarBg: "bg-sky-100 text-sky-800",
  },
  {
    id: "org-8",
    name: "OmniFin Global",
    code: "O",
    tier: "Enterprise Tier",
    industry: "Finance",
    activeLearners: 3740,
    completionRate: 84,
    engagement: 8.7,
    certificates: 6120,
    trend: "+9%",
    avatarBg: "bg-violet-100 text-violet-800",
  },
  {
    id: "org-9",
    name: "MediCare Plus",
    code: "M",
    tier: "Business Tier",
    industry: "Healthcare",
    activeLearners: 3210,
    completionRate: 74,
    engagement: 8.3,
    certificates: 5110,
    trend: "+14%",
    avatarBg: "bg-teal-100 text-teal-800",
  },
  {
    id: "org-10",
    name: "TechPulse Labs",
    code: "T",
    tier: "Business Tier",
    industry: "Technology",
    activeLearners: 2860,
    completionRate: 71,
    engagement: 7.9,
    certificates: 4530,
    trend: "+10%",
    avatarBg: "bg-blue-100 text-blue-800",
  },
  {
    id: "org-11",
    name: "EduSphere Academy",
    code: "E",
    tier: "Business Tier",
    industry: "Education",
    activeLearners: 2750,
    completionRate: 66,
    engagement: 7.6,
    certificates: 3840,
    trend: "+16%",
    avatarBg: "bg-orange-100 text-orange-800",
  },
  {
    id: "org-12",
    name: "BuildPro Industries",
    code: "B",
    tier: "Business Tier",
    industry: "Manufacturing",
    activeLearners: 2610,
    completionRate: 63,
    engagement: 7.4,
    certificates: 3420,
    trend: "+8%",
    avatarBg: "bg-stone-100 text-stone-800",
  },
  {
    id: "org-13",
    name: "RetailSync Mart",
    code: "R",
    tier: "Starter Tier",
    industry: "Retail",
    activeLearners: 2240,
    completionRate: 55,
    engagement: 6.9,
    certificates: 2610,
    trend: "+5%",
    avatarBg: "bg-rose-100 text-rose-800",
  },
  {
    id: "org-14",
    name: "CapitalFirst Ltd",
    code: "C",
    tier: "Starter Tier",
    industry: "Finance",
    activeLearners: 2150,
    completionRate: 53,
    engagement: 6.8,
    certificates: 2390,
    trend: "+7%",
    avatarBg: "bg-green-100 text-green-800",
  },
  {
    id: "org-15",
    name: "Nexus Dynamics",
    code: "N",
    tier: "Starter Tier",
    industry: "Technology",
    activeLearners: 1980,
    completionRate: 49,
    engagement: 6.5,
    certificates: 2120,
    trend: "+4%",
    avatarBg: "bg-indigo-100 text-indigo-800",
  },
  {
    id: "org-16",
    name: "UrbanRetail Group",
    code: "U",
    tier: "Starter Tier",
    industry: "Retail",
    activeLearners: 1820,
    completionRate: 46,
    engagement: 6.2,
    certificates: 1890,
    trend: "+3%",
    avatarBg: "bg-pink-100 text-pink-800",
  },
  {
    id: "org-17",
    name: "Precision Fabrications",
    code: "P",
    tier: "Starter Tier",
    industry: "Manufacturing",
    activeLearners: 1650,
    completionRate: 44,
    engagement: 6.0,
    certificates: 1620,
    trend: "+2%",
    avatarBg: "bg-slate-100 text-slate-800",
  },
  {
    id: "org-18",
    name: "PrimeEdu Institute",
    code: "P",
    tier: "Starter Tier",
    industry: "Education",
    activeLearners: 1540,
    completionRate: 42,
    engagement: 5.9,
    certificates: 1480,
    trend: "+2%",
    avatarBg: "bg-amber-100 text-amber-800",
  },
];

export const MASTER_SCHEDULED_REPORTS: ScheduledReportItem[] = [
  { id: "sch-1", name: "Monthly Platform Summary", reportType: "Executive Summary", industry: "All Industries", tier: "All Organizations", frequency: "Monthly", recipients: "12 recipients", nextRun: "Nov 1, 2024", status: "Active" },
  { id: "sch-2", name: "Organization Performance", reportType: "Course Completion", industry: "All Industries", tier: "All Organizations", frequency: "Weekly", recipients: "8 recipients", nextRun: "Oct 28, 2024", status: "Active" },
  { id: "sch-3", name: "Learner Engagement Report", reportType: "Learner Growth", industry: "All Industries", tier: "All Organizations", frequency: "Weekly", recipients: "10 recipients", nextRun: "Oct 28, 2024", status: "Active" },
  { id: "sch-4", name: "Course Completion Report", reportType: "Course Completion", industry: "All Industries", tier: "All Organizations", frequency: "Monthly", recipients: "6 recipients", nextRun: "Nov 1, 2024", status: "Active" },
  { id: "sch-5", name: "Industry Benchmark Report", reportType: "Executive Summary", industry: "All Industries", tier: "All Organizations", frequency: "Quarterly", recipients: "5 recipients", nextRun: "Jan 1, 2025", status: "Scheduled" },
  { id: "sch-6", name: "Executive Summary", reportType: "Executive Summary", industry: "All Industries", tier: "All Organizations", frequency: "Monthly", recipients: "4 recipients", nextRun: "Nov 1, 2024", status: "Active" },
  { id: "sch-hc-1", name: "Healthcare Clinical Accreditation", reportType: "Course Completion", industry: "Healthcare", tier: "All Organizations", frequency: "Weekly", recipients: "9 recipients", nextRun: "Nov 2, 2024", status: "Active" },
  { id: "sch-hc-2", name: "Hospital Staff HIPAA Compliance", reportType: "Certifications", industry: "Healthcare", tier: "Enterprise Tier", frequency: "Monthly", recipients: "14 recipients", nextRun: "Nov 1, 2024", status: "Active" },
  { id: "sch-tech-1", name: "Cloud Architecture Certifications", reportType: "Certifications", industry: "Technology", tier: "Enterprise Tier", frequency: "Monthly", recipients: "11 recipients", nextRun: "Nov 10, 2024", status: "Active" },
  { id: "sch-tech-2", name: "DevOps & Security Track Report", reportType: "Course Completion", industry: "Technology", tier: "All Organizations", frequency: "Weekly", recipients: "7 recipients", nextRun: "Oct 30, 2024", status: "Active" },
  { id: "sch-edu-1", name: "Faculty Digital Pedagogy Progress", reportType: "Course Completion", industry: "Education", tier: "Business Tier", frequency: "Weekly", recipients: "5 recipients", nextRun: "Oct 28, 2024", status: "Active" },
  { id: "sch-mfg-1", name: "Plant Floor OSHA Safety Audits", reportType: "Certifications", industry: "Manufacturing", tier: "All Organizations", frequency: "Weekly", recipients: "12 recipients", nextRun: "Oct 28, 2024", status: "Active" },
  { id: "sch-fin-1", name: "AML & Sanctions Compliance Audit", reportType: "Certifications", industry: "Finance", tier: "Enterprise Tier", frequency: "Weekly", recipients: "15 recipients", nextRun: "Oct 29, 2024", status: "Active" },
  { id: "sch-ret-1", name: "Frontline Store Associate Onboarding", reportType: "Learner Growth", industry: "Retail", tier: "Starter Tier", frequency: "Daily", recipients: "8 recipients", nextRun: "Oct 25, 2024", status: "Active" },
];

export const MASTER_ACTIVITY_REPORTS: ActivityReportItem[] = [
  { id: "act-1", dateTime: "Oct 31, 2024 11:24 AM", reportName: "Platform Summary", reportType: "Executive Summary", industry: "All Industries", tier: "All Organizations", type: "Generated", status: "Completed" },
  { id: "act-2", dateTime: "Oct 31, 2024 09:18 AM", reportName: "Org Performance", reportType: "Course Completion", industry: "All Industries", tier: "All Organizations", type: "Scheduled", status: "Completed" },
  { id: "act-3", dateTime: "Oct 30, 2024 04:32 PM", reportName: "Learner Export", reportType: "Learner Growth", industry: "All Industries", tier: "All Organizations", type: "Export", status: "Completed" },
  { id: "act-4", dateTime: "Oct 30, 2024 10:14 AM", reportName: "Course Analytics", reportType: "Course Completion", industry: "All Industries", tier: "All Organizations", type: "Generated", status: "Completed" },
  { id: "act-5", dateTime: "Oct 29, 2024 02:41 PM", reportName: "User Engagement", reportType: "Learner Growth", industry: "All Industries", tier: "All Organizations", type: "Export", status: "Completed" },
  { id: "act-hc-1", dateTime: "Oct 31, 2024 08:15 AM", reportName: "Clinical Compliance Audit", reportType: "Certifications", industry: "Healthcare", tier: "Enterprise Tier", type: "Generated", status: "Completed" },
  { id: "act-hc-2", dateTime: "Oct 29, 2024 03:40 PM", reportName: "Hospital Shift Roster Training", reportType: "Course Completion", industry: "Healthcare", tier: "Business Tier", type: "Scheduled", status: "Completed" },
  { id: "act-tech-1", dateTime: "Oct 31, 2024 01:25 PM", reportName: "Cloud DevOps Certification Batch", reportType: "Certifications", industry: "Technology", tier: "Enterprise Tier", type: "Export", status: "Completed" },
  { id: "act-tech-2", dateTime: "Oct 30, 2024 11:45 AM", reportName: "Cybersecurity Training Progress", reportType: "Course Completion", industry: "Technology", tier: "All Organizations", type: "Generated", status: "Completed" },
  { id: "act-edu-1", dateTime: "Oct 30, 2024 02:15 PM", reportName: "Educator Pedagogy Summary", reportType: "Course Completion", industry: "Education", tier: "Business Tier", type: "Generated", status: "Completed" },
  { id: "act-mfg-1", dateTime: "Oct 31, 2024 07:45 AM", reportName: "OSHA Field Compliance Verification", reportType: "Certifications", industry: "Manufacturing", tier: "Business Tier", type: "Generated", status: "Completed" },
  { id: "act-fin-1", dateTime: "Oct 30, 2024 05:20 PM", reportName: "AML Regulatory Audit Export", reportType: "Certifications", industry: "Finance", tier: "Enterprise Tier", type: "Export", status: "Completed" },
  { id: "act-ret-1", dateTime: "Oct 31, 2024 10:05 AM", reportName: "Store Shift Onboarding Progress", reportType: "Learner Growth", industry: "Retail", tier: "Starter Tier", type: "Generated", status: "Completed" },
];

export const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct"];
export const BASE_GROWTH_VALUES = [6800, 8200, 8600, 9400, 8900, 9800, 10200, 11400, 15800, 17200];
export const BASE_ENGAGEMENT_VALUES = [8600, 9400, 10200, 11400, 12600, 13400, 14200, 14800, 15600, 16420];
export const BASE_CERTIFICATE_VALUES = [2600, 3000, 3200, 3600, 3800, 4200, 4600, 5000, 5000, 5420];
