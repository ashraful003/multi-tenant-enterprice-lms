// Organization Admin / HR-L&D — Screen 1 (Organization Dashboard).
// Seed data for the local server store (see lib/server/platformSeeds.ts).
// Every widget is derived from these records so the department filter can
// recalculate the whole screen.

export interface OrgDepartment {
  id: string;
  name: string;
  employees: number;
  activeLearners: number;
  /** course completion rate, % */
  completion: number;
  /** compliance status, % */
  compliance: number;
  certificates: number;
  /** learning plan status counts */
  plans: { completed: number; inProgress: number; notStarted: number; overdue: number };
}

export interface OrgComplianceTraining {
  id: string;
  name: string;
  /** organization-wide completion, % */
  completion: number;
  dueDate: string;
  description: string;
  remindersSent: number;
}

export interface OrgSession {
  id: string;
  date: string;
  time: string;
  title: string;
  trainer: string;
  enrolled: number;
  capacity: number;
  department: string;
  location: string;
}

export type ApprovalType = "Course enrollment" | "Learning plan" | "External training" | "New course";

export interface OrgApproval {
  id: string;
  type: ApprovalType;
  employee: string;
  department: string;
  detail: string;
  submitted: string;
  status: "Pending" | "Approved" | "Rejected";
}

export interface OrgActivity {
  id: string;
  employee: string;
  department: string;
  activity: string;
  item: string;
  time: string;
  /** epoch ms, newest first */
  at: number;
}

export interface OrgAnnouncement {
  id: string;
  title: string;
  body: string;
  time: string;
  icon: "megaphone" | "book" | "users" | "star";
}

export const ORG_DEPARTMENTS: OrgDepartment[] = [
  { id: "eng", name: "Engineering", employees: 250, activeLearners: 220, completion: 88, compliance: 94, certificates: 380, plans: { completed: 112, inProgress: 70, notStarted: 28, overdue: 10 } },
  { id: "sales", name: "Sales & Marketing", employees: 160, activeLearners: 120, completion: 76, compliance: 89, certificates: 210, plans: { completed: 52, inProgress: 44, notStarted: 18, overdue: 6 } },
  { id: "product", name: "Product", employees: 90, activeLearners: 74, completion: 82, compliance: 91, certificates: 128, plans: { completed: 36, inProgress: 24, notStarted: 11, overdue: 3 } },
  { id: "hr", name: "Human Resources", employees: 40, activeLearners: 28, completion: 69, compliance: 93, certificates: 52, plans: { completed: 12, inProgress: 10, notStarted: 4, overdue: 2 } },
  { id: "finance", name: "Finance", employees: 100, activeLearners: 92, completion: 91, compliance: 96, certificates: 170, plans: { completed: 48, inProgress: 30, notStarted: 11, overdue: 3 } },
  { id: "cs", name: "Customer Success", employees: 100, activeLearners: 40, completion: 74, compliance: 88, certificates: 120, plans: { completed: 20, inProgress: 12, notStarted: 6, overdue: 2 } },
  { id: "ops", name: "Operations", employees: 70, activeLearners: 28, completion: 68, compliance: 87, certificates: 80, plans: { completed: 12, inProgress: 10, notStarted: 5, overdue: 1 } },
  { id: "legal", name: "Legal & Compliance", employees: 50, activeLearners: 48, completion: 95, compliance: 99, certificates: 100, plans: { completed: 28, inProgress: 10, notStarted: 7, overdue: 3 } },
];

export const ORG_COMPLIANCE: OrgComplianceTraining[] = [
  { id: "c1", name: "Code of Conduct", completion: 92, dueDate: "Jun 30, 2024", description: "Annual acknowledgement of the employee code of conduct.", remindersSent: 0 },
  { id: "c2", name: "Data Privacy (GDPR)", completion: 88, dueDate: "Jun 30, 2024", description: "Handling personal data under GDPR and local privacy law.", remindersSent: 0 },
  { id: "c3", name: "Information Security", completion: 76, dueDate: "Jul 15, 2024", description: "Phishing, passwords and secure handling of company systems.", remindersSent: 0 },
  { id: "c4", name: "Workplace Safety", completion: 95, dueDate: "Jul 31, 2024", description: "Health and safety essentials for every workplace.", remindersSent: 0 },
  { id: "c5", name: "Anti-Harassment", completion: 89, dueDate: "Aug 15, 2024", description: "Recognising, preventing and reporting harassment.", remindersSent: 0 },
  { id: "c6", name: "Diversity & Inclusion", completion: 72, dueDate: "Aug 31, 2024", description: "Building an inclusive, respectful workplace.", remindersSent: 0 },
];

export const ORG_SESSIONS: OrgSession[] = [
  { id: "s1", date: "Jun 20, 2024", time: "10:00 AM", title: "Effective Leadership", trainer: "Dr. Sarah Khan", enrolled: 32, capacity: 40, department: "Engineering", location: "Training Room A" },
  { id: "s2", date: "Jun 22, 2024", time: "2:00 PM", title: "Data Security Essentials", trainer: "Rahul Mehta", enrolled: 28, capacity: 30, department: "Finance", location: "Online (Zoom)" },
  { id: "s3", date: "Jun 25, 2024", time: "11:00 AM", title: "Customer-Centric Mindset", trainer: "Anita Desai", enrolled: 18, capacity: 25, department: "Customer Success", location: "Training Room B" },
  { id: "s4", date: "Jun 28, 2024", time: "3:00 PM", title: "Project Management Fundamentals", trainer: "Daniel Kim", enrolled: 22, capacity: 30, department: "Product", location: "Online (Teams)" },
  { id: "s5", date: "Jul 02, 2024", time: "9:30 AM", title: "Negotiation Skills", trainer: "Maria Lopez", enrolled: 20, capacity: 25, department: "Sales & Marketing", location: "Training Room A" },
  { id: "s6", date: "Jul 05, 2024", time: "1:00 PM", title: "Compliance Refresher", trainer: "James Wilson", enrolled: 15, capacity: 20, department: "Legal & Compliance", location: "Online (Zoom)" },
  { id: "s7", date: "Jul 08, 2024", time: "10:00 AM", title: "Lean Operations", trainer: "Omar Faruk", enrolled: 12, capacity: 20, department: "Operations", location: "Plant Hall" },
  { id: "s8", date: "Jul 10, 2024", time: "4:00 PM", title: "Inclusive Hiring", trainer: "Dr. Sarah Khan", enrolled: 10, capacity: 15, department: "Human Resources", location: "Training Room C" },
  { id: "s9", date: "Jul 12, 2024", time: "11:00 AM", title: "Cloud Architecture Basics", trainer: "Rahul Mehta", enrolled: 26, capacity: 35, department: "Engineering", location: "Online (Teams)" },
  { id: "s10", date: "Jul 15, 2024", time: "2:30 PM", title: "Storytelling with Data", trainer: "Anita Desai", enrolled: 14, capacity: 20, department: "Product", location: "Training Room B" },
  { id: "s11", date: "Jul 16, 2024", time: "10:00 AM", title: "Budgeting & Forecasting", trainer: "Daniel Kim", enrolled: 16, capacity: 20, department: "Finance", location: "Training Room A" },
  { id: "s12", date: "Jul 18, 2024", time: "3:00 PM", title: "Handling Difficult Customers", trainer: "Maria Lopez", enrolled: 19, capacity: 25, department: "Customer Success", location: "Online (Zoom)" },
];

const EMPLOYEES: [string, string][] = [
  ["Aisha Rahman", "Engineering"], ["Michael Tan", "Sales & Marketing"], ["Priya Sharma", "Product"], ["James Wilson", "Finance"],
  ["Fatima Noor", "Human Resources"], ["Omar Faruk", "Operations"], ["Lina Park", "Customer Success"], ["Rafiq Hasan", "Legal & Compliance"],
  ["Sofia Lee", "Engineering"], ["Tanvir Ahmed", "Engineering"], ["Nadia Islam", "Sales & Marketing"], ["Kevin Chen", "Finance"],
];

const APPROVAL_PLAN: [ApprovalType, number, string[]][] = [
  ["Course enrollment", 12, ["Advanced Excel", "Leadership 101", "Python for Analysts", "Public Speaking"]],
  ["Learning plan", 8, ["Manager Readiness Path", "Data Literacy Path", "Sales Excellence Path"]],
  ["External training", 5, ["AWS Certification Bootcamp", "PMP Exam Prep", "CIPD Level 5"]],
  ["New course", 3, ["Remote Team Rituals", "AI for Marketers", "Plant Safety 2.0"]],
];

function buildApprovals(): OrgApproval[] {
  const out: OrgApproval[] = [];
  let n = 0;
  for (const [type, count, items] of APPROVAL_PLAN) {
    for (let i = 0; i < count; i++) {
      const [employee, department] = EMPLOYEES[(n * 5 + i) % EMPLOYEES.length];
      out.push({
        id: `ap-${++n}`,
        type,
        employee,
        department,
        detail: items[i % items.length],
        submitted: `${1 + ((n * 3) % 9)} days ago`,
        status: "Pending",
      });
    }
  }
  return out;
}

export const ORG_APPROVALS: OrgApproval[] = buildApprovals();

const HOUR = 3600_000;
const ACT_BASE = new Date(2024, 5, 18, 12, 0).getTime();

export const ORG_ACTIVITY: OrgActivity[] = [
  { id: "a1", employee: "Aisha Rahman", department: "Engineering", activity: "Completed a course", item: "Data Privacy Essentials", time: "2h ago", at: ACT_BASE - 2 * HOUR },
  { id: "a2", employee: "Michael Tan", department: "Sales & Marketing", activity: "Started a learning plan", item: "Leadership Development", time: "4h ago", at: ACT_BASE - 4 * HOUR },
  { id: "a3", employee: "Priya Sharma", department: "Product", activity: "Passed assessment", item: "Information Security", time: "6h ago", at: ACT_BASE - 6 * HOUR },
  { id: "a4", employee: "James Wilson", department: "Finance", activity: "Downloaded certificate", item: "Project Management", time: "8h ago", at: ACT_BASE - 8 * HOUR },
  { id: "a5", employee: "Fatima Noor", department: "Human Resources", activity: "Enrolled in a course", item: "Design Thinking", time: "1d ago", at: ACT_BASE - 24 * HOUR },
  { id: "a6", employee: "Omar Faruk", department: "Operations", activity: "Completed a course", item: "Workplace Safety", time: "1d ago", at: ACT_BASE - 26 * HOUR },
  { id: "a7", employee: "Lina Park", department: "Customer Success", activity: "Joined a session", item: "Customer-Centric Mindset", time: "2d ago", at: ACT_BASE - 48 * HOUR },
  { id: "a8", employee: "Rafiq Hasan", department: "Legal & Compliance", activity: "Earned a certificate", item: "Anti-Harassment", time: "2d ago", at: ACT_BASE - 50 * HOUR },
  { id: "a9", employee: "Sofia Lee", department: "Engineering", activity: "Started a learning plan", item: "Cloud Architecture Path", time: "3d ago", at: ACT_BASE - 72 * HOUR },
  { id: "a10", employee: "Kevin Chen", department: "Finance", activity: "Passed assessment", item: "Budgeting Basics", time: "3d ago", at: ACT_BASE - 75 * HOUR },
];

export const ORG_ANNOUNCEMENTS: OrgAnnouncement[] = [
  { id: "n1", title: "New Leadership Program Launch", body: "We're excited to launch our new Leadership Development Program for team leads and managers. Enrollment opens next Monday.", time: "2d ago", icon: "megaphone" },
  { id: "n2", title: "Updated Compliance Training", body: "The 2024 compliance training modules are now available. Please complete them before the due dates shown on your dashboard.", time: "4d ago", icon: "book" },
  { id: "n3", title: "HR Town Hall – June 28", body: "Join us for the quarterly HR town hall to discuss learning goals, benefits and upcoming initiatives.", time: "6d ago", icon: "users" },
  { id: "n4", title: "Learning Champions Recognized", body: "Congratulations to our Q2 Learning Champions for their outstanding commitment to growth!", time: "1w ago", icon: "star" },
];
