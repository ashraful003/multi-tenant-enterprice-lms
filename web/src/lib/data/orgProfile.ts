// Screen 25 — Organization Profile. "Today" is Oct 14, 2025.

export interface OrgProfile {
  id: string;
  name: string;
  industry: string;
  companySize: string;
  registrationId: string;
  website: string;
  supportEmail: string;
  phone: string;
  headquarters: string;
  timeZone: string;
  language: string;
  learningYearStart: string;
  autoEnrollment: boolean;
  certificateFormat: string;
  employeeIdFormat: string;
}

export interface OfficeLocation {
  id: string;
  name: string;
  city: string;
  address: string;
  employees: number;
  /** headcount a month ago — drives the employee trend */
  employeesLastMonth: number;
  status: "Active" | "Inactive";
  headquarters: boolean;
  createdAt: number;
  /** closed offices stay on record but leave the table */
  closedAt: number | null;
}

export interface OrgContact {
  id: string;
  role: string;
  name: string;
  email: string;
  phone: string;
  photo: string;
  /** details confirmed with the contact — required for a complete profile */
  verified: boolean;
}

export interface OrgMetric {
  id: "departments" | "activeLearners" | "compliance" | "teamManagers";
  label: string;
  value: number;
  lastMonth: number;
  unit: "" | "%";
  href: string;
}

export interface OrgProfileUpdate {
  id: string;
  title: string;
  detail: string;
  kind: "info" | "location" | "brand" | "learning" | "contact";
  at: number;
}

const at = (y: number, m: number, d: number, h = 10, min = 0) => new Date(y, m - 1, d, h, min).getTime();
export const HOUR_MS = 3_600_000;
export const DAY_MS = 24 * HOUR_MS;
export const PROFILE_NOW = at(2025, 10, 14, 16);

export const INDUSTRIES = ["Technology", "Financial Services", "Healthcare", "Manufacturing", "Retail", "Education", "Professional Services", "Telecommunications", "Energy", "Government"];
export const COMPANY_SIZES = ["1 - 50 employees", "51 - 200 employees", "201 - 500 employees", "501 - 1,000 employees", "1,001 - 5,000 employees", "5,000+ employees"];
export const PROFILE_TIME_ZONES = ["(UTC-08:00) Pacific Time (US & Canada)", "(UTC-05:00) Eastern Time (US & Canada)", "(UTC+00:00) London", "(UTC+05:30) Kolkata", "(UTC+06:00) Dhaka", "(UTC+08:00) Singapore"];
export const PROFILE_LANGUAGES = ["English (US)", "English (UK)", "বাংলা (Bangla)", "Español", "Français", "Deutsch"];
export const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export const ORG_PROFILE: OrgProfile[] = [{
  id: "profile",
  name: "Acme Corp",
  industry: "Technology",
  companySize: "501 - 1,000 employees",
  registrationId: "AC123456789",
  website: "https://www.acmecorp.com",
  supportEmail: "hr@acmecorp.com",
  phone: "+1 (555) 123-4567",
  headquarters: "San Francisco, CA, United States",
  timeZone: "(UTC-08:00) Pacific Time (US & Canada)",
  language: "English (US)",
  learningYearStart: "January",
  autoEnrollment: true,
  certificateFormat: "{EmployeeName} - {CourseName}",
  employeeIdFormat: "AC-{####}",
}];

const loc = (id: number, name: string, city: string, address: string, employees: number, employeesLastMonth: number, createdAt: number, headquarters = false, closedAt: number | null = null): OfficeLocation =>
  ({ id: `loc-${id}`, name, city, address, employees, employeesLastMonth, status: closedAt ? "Inactive" : "Active", headquarters, createdAt, closedAt });
export const OFFICE_LOCATIONS: OfficeLocation[] = [
  loc(1, "Headquarters", "San Francisco, CA", "100 Innovation Drive, San Francisco, CA 94105", 420, 380, at(2016, 3, 1), true),
  loc(2, "New York Office", "New York, NY", "200 Park Avenue, New York, NY 10166", 180, 160, at(2018, 9, 10)),
  loc(3, "London Office", "London, UK", "Third Floor, 25 King St, London EC2V 8AA", 120, 110, at(2019, 5, 6)),
  loc(4, "Dhaka Office", "Dhaka, Bangladesh", "Plot 12, Gulshan Ave, Dhaka 1212", 90, 80, at(2021, 2, 15)),
  loc(5, "Singapore Office", "Singapore", "10 Marina Blvd, Singapore 018956", 50, 0, PROFILE_NOW - DAY_MS - 2 * HOUR_MS),
  // replaced by Singapore — the team moved, so the office count is unchanged month on month
  loc(6, "Austin Office", "Austin, TX", "500 W 2nd St, Austin, TX 78701", 0, 38, at(2020, 7, 1), false, PROFILE_NOW - 20 * DAY_MS),
];

export const ORG_CONTACTS: OrgContact[] = [
  { id: "ct-1", role: "HR Manager", name: "Sarah Khan", email: "sarah.khan@acmecorp.com", phone: "+1 (555) 123-4567", photo: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80", verified: true },
  { id: "ct-2", role: "L&D Lead", name: "Rahim Uddin", email: "rahim.uddin@acmecorp.com", phone: "+1 (555) 234-5678", photo: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80", verified: true },
  { id: "ct-3", role: "IT Admin", name: "Kevin Chen", email: "kevin.chen@acmecorp.com", phone: "+1 (555) 345-6789", photo: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80", verified: true },
  { id: "ct-4", role: "Compliance Officer", name: "Ayesha Rahman", email: "ayesha.rahman@acmecorp.com", phone: "+1 (555) 456-7890", photo: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80", verified: false },
];

export const ORG_METRICS: OrgMetric[] = [
  { id: "departments", label: "Departments", value: 12, lastMonth: 11, unit: "", href: "/departments" },
  { id: "activeLearners", label: "Active Learners", value: 623, lastMonth: 528, unit: "", href: "/enrollments" },
  { id: "compliance", label: "Compliance Score", value: 98, lastMonth: 94, unit: "%", href: "/compliance" },
  { id: "teamManagers", label: "Team Managers", value: 24, lastMonth: 21, unit: "", href: "/employees" },
];

export const PROFILE_UPDATES: OrgProfileUpdate[] = [
  { id: "pu-1", title: "Company information updated", detail: "Organization details were modified.", kind: "info", at: PROFILE_NOW - 2 * HOUR_MS },
  { id: "pu-2", title: "New office location added", detail: "Singapore Office was added.", kind: "location", at: PROFILE_NOW - DAY_MS - 2 * HOUR_MS },
  { id: "pu-3", title: "Brand assets updated", detail: "Logo and cover image were updated.", kind: "brand", at: PROFILE_NOW - 3 * DAY_MS - HOUR_MS },
  { id: "pu-4", title: "Learning settings modified", detail: "Auto-enrollment settings updated.", kind: "learning", at: PROFILE_NOW - 5 * DAY_MS - 3 * HOUR_MS },
  { id: "pu-5", title: "Office location closed", detail: "Austin Office team moved to remote and Singapore.", kind: "location", at: PROFILE_NOW - 20 * DAY_MS },
  { id: "pu-6", title: "Primary contact changed", detail: "Kevin Chen is now the IT Admin contact.", kind: "contact", at: PROFILE_NOW - 34 * DAY_MS },
  { id: "pu-7", title: "Company information updated", detail: "Support email changed to hr@acmecorp.com.", kind: "info", at: PROFILE_NOW - 52 * DAY_MS },
];
