/**
 * Organization Admin — Screen 13 (Settings).
 * One settings document per organization plus integrations, notification rules and a configuration log.
 * The KPI row and the compliance snapshot are derived from these records, so every saved change shows up there.
 */

export type PasswordPolicy = "Strong (min 8 chars, numbers, symbols)" | "Medium (min 8 chars, numbers)" | "Basic (min 6 chars)";
export type SessionTimeout = "15 minutes" | "30 minutes" | "60 minutes" | "4 hours";
export type RetentionPeriod = "1 year" | "2 years" | "3 years" | "5 years" | "7 years" | "Forever";
export type ButtonStyle = "Rounded (Default)" | "Pill" | "Square";
export type EmailTemplateStyle = "Modern (With Header Image)" | "Minimal (Text Only)" | "Classic (Logo Header)";
export type ReminderFrequency = "Daily" | "Weekly" | "Bi-weekly" | "Monthly";

export interface OrgSettings {
  id: string;
  orgName: string;
  supportEmail: string;
  timeZone: string;
  language: string;
  dateFormat: string;
  reminderFrequency: ReminderFrequency;
  autoEnrollment: boolean;
  maintenanceMode: boolean;
  passwordPolicy: PasswordPolicy;
  mfaRequired: boolean;
  ssoEnabled: boolean;
  ssoProvider: string;
  ssoEntityId: string;
  ssoUrl: string;
  sessionTimeout: SessionTimeout;
  ipAllowlist: string;
  dataRetention: RetentionPeriod;
  /** data URL of an uploaded logo, "" for the Proshikhon default */
  logo: string;
  primaryColor: string;
  buttonStyle: ButtonStyle;
  emailTemplate: EmailTemplateStyle;
  senderName: string;
  certificateFooter: string;
}

export type IntegrationCategory = "Productivity" | "Communication" | "Meetings" | "Learning Content" | "CRM" | "HRIS" | "Identity";

export interface OrgIntegration {
  id: string;
  name: string;
  category: IntegrationCategory;
  description: string;
  connected: boolean;
  /** connected at the start of the period — drives the "+2" trend */
  prevConnected: boolean;
  /** shown on the card (the rest live under Manage All) */
  featured: boolean;
  lastSync: number | null;
}

export type NotificationIcon = "mail" | "app" | "shield" | "calendar" | "users" | "chart" | "award" | "clock" | "alert" | "book" | "megaphone" | "message";

export interface OrgNotificationRule {
  id: string;
  name: string;
  description: string;
  icon: NotificationIcon;
  enabled: boolean;
  /** enabled at the start of the period — drives the "+4" trend */
  prevEnabled: boolean;
  /** the six on the card; the rest open from "View All" */
  featured: boolean;
}

export type ConfigStatus = "Success" | "Info" | "Failed";

export interface OrgConfigActivity {
  id: string;
  at: number;
  action: string;
  changedBy: string;
  status: ConfigStatus;
  section: "Organization" | "Security" | "Branding" | "Notifications" | "Integrations" | "System";
}

export const SETTINGS_NOW = new Date(2025, 0, 28, 11, 0).getTime();

export const TIME_ZONES = ["(UTC+6:00) Dhaka", "(UTC+5:30) Kolkata", "(UTC+8:00) Singapore", "(UTC+4:00) Dubai", "(UTC+0:00) London", "(UTC-5:00) New York"];
export const LANGUAGES = ["English (US)", "English (UK)", "বাংলা (Bangla)", "हिन्दी (Hindi)", "العربية (Arabic)"];
export const DATE_FORMATS = ["Jan 28, 2025 (MMM DD, YYYY)", "28/01/2025 (DD/MM/YYYY)", "01/28/2025 (MM/DD/YYYY)", "2025-01-28 (YYYY-MM-DD)"];
export const REMINDER_FREQUENCIES: ReminderFrequency[] = ["Daily", "Weekly", "Bi-weekly", "Monthly"];
export const PASSWORD_POLICIES: PasswordPolicy[] = ["Strong (min 8 chars, numbers, symbols)", "Medium (min 8 chars, numbers)", "Basic (min 6 chars)"];
export const SESSION_TIMEOUTS: SessionTimeout[] = ["15 minutes", "30 minutes", "60 minutes", "4 hours"];
export const RETENTION_PERIODS: RetentionPeriod[] = ["1 year", "2 years", "3 years", "5 years", "7 years", "Forever"];
export const BUTTON_STYLES: ButtonStyle[] = ["Rounded (Default)", "Pill", "Square"];
export const EMAIL_TEMPLATES: EmailTemplateStyle[] = ["Modern (With Header Image)", "Minimal (Text Only)", "Classic (Logo Header)"];
export const SSO_PROVIDERS = ["Microsoft Entra ID (SAML 2.0)", "Okta (SAML 2.0)", "Google Workspace (SAML 2.0)", "OneLogin (SAML 2.0)"];

export const DEFAULT_SETTINGS: OrgSettings = {
  id: "acme",
  orgName: "Acme Corp",
  supportEmail: "support@acmecorp.com",
  timeZone: "(UTC+6:00) Dhaka",
  language: "English (US)",
  dateFormat: "Jan 28, 2025 (MMM DD, YYYY)",
  reminderFrequency: "Weekly",
  autoEnrollment: true,
  maintenanceMode: false,
  passwordPolicy: "Strong (min 8 chars, numbers, symbols)",
  mfaRequired: true,
  ssoEnabled: true,
  ssoProvider: "Microsoft Entra ID (SAML 2.0)",
  ssoEntityId: "https://sts.windows.net/acmecorp/",
  ssoUrl: "https://login.microsoftonline.com/acmecorp/saml2",
  sessionTimeout: "30 minutes",
  ipAllowlist: "",
  dataRetention: "3 years",
  logo: "",
  primaryColor: "#2563EB",
  buttonStyle: "Rounded (Default)",
  emailTemplate: "Modern (With Header Image)",
  senderName: "Acme Corp Learning Team",
  certificateFooter: "Skills for a Brighter Tomorrow",
};

/** baselines a month ago for the "vs previous period" trends */
export const SECURITY_POLICIES_BEFORE = 6;

/** compliance areas that come from learning records rather than settings */
export const COMPLIANCE_BASE = { training: 95, policy: 92, certifications: 88 };

const DAY = 24 * 3600_000;

export const ORG_INTEGRATIONS: OrgIntegration[] = [
  { id: "int-m365", name: "Microsoft 365", category: "Productivity", description: "Single sign-on, Outlook calendar sync and Teams meeting links.", connected: true, prevConnected: true, featured: true, lastSync: SETTINGS_NOW - 0.4 * 3600_000 },
  { id: "int-google", name: "Google Workspace", category: "Productivity", description: "Google Calendar invites and Drive content import.", connected: true, prevConnected: true, featured: true, lastSync: SETTINGS_NOW - 1.2 * 3600_000 },
  { id: "int-slack", name: "Slack", category: "Communication", description: "Course reminders and announcements in Slack channels.", connected: true, prevConnected: true, featured: true, lastSync: SETTINGS_NOW - 0.2 * 3600_000 },
  { id: "int-zoom", name: "Zoom", category: "Meetings", description: "Create Zoom meetings for live sessions and track attendance.", connected: true, prevConnected: false, featured: true, lastSync: SETTINGS_NOW - 2 * 3600_000 },
  { id: "int-linkedin", name: "LinkedIn Learning", category: "Learning Content", description: "Import LinkedIn Learning courses into the catalog.", connected: false, prevConnected: false, featured: true, lastSync: null },
  { id: "int-salesforce", name: "Salesforce", category: "CRM", description: "Sync sales team rosters and certification status.", connected: false, prevConnected: false, featured: true, lastSync: null },
  { id: "int-teams", name: "Microsoft Teams", category: "Communication", description: "Learning notifications and approvals inside Teams.", connected: true, prevConnected: true, featured: false, lastSync: SETTINGS_NOW - 0.6 * 3600_000 },
  { id: "int-workday", name: "Workday", category: "HRIS", description: "Employee, department and manager sync every night.", connected: true, prevConnected: false, featured: false, lastSync: SETTINGS_NOW - 9 * 3600_000 },
  { id: "int-bamboo", name: "BambooHR", category: "HRIS", description: "New-hire onboarding enrollment from BambooHR.", connected: true, prevConnected: true, featured: false, lastSync: SETTINGS_NOW - DAY },
  { id: "int-okta", name: "Okta", category: "Identity", description: "SCIM user provisioning and de-provisioning.", connected: true, prevConnected: true, featured: false, lastSync: SETTINGS_NOW - 3 * 3600_000 },
  { id: "int-coursera", name: "Coursera for Business", category: "Learning Content", description: "Assign Coursera programs and import completions.", connected: false, prevConnected: false, featured: false, lastSync: null },
];

export const ORG_NOTIFICATION_RULES: OrgNotificationRule[] = [
  { id: "nr-email", name: "Email alerts", description: "Receive important updates via email", icon: "mail", enabled: true, prevEnabled: true, featured: true },
  { id: "nr-inapp", name: "In-app notifications", description: "Show notifications in the platform", icon: "app", enabled: true, prevEnabled: true, featured: true },
  { id: "nr-compliance", name: "Compliance reminders", description: "Remind about pending compliance", icon: "shield", enabled: true, prevEnabled: true, featured: true },
  { id: "nr-session", name: "Session reminders", description: "Notify before upcoming sessions", icon: "calendar", enabled: true, prevEnabled: true, featured: true },
  { id: "nr-approval", name: "Manager approval alerts", description: "Alert managers for pending approvals", icon: "users", enabled: true, prevEnabled: false, featured: true },
  { id: "nr-weekly", name: "Weekly learning summary", description: "Send weekly learning progress report", icon: "chart", enabled: true, prevEnabled: true, featured: true },
  { id: "nr-cert", name: "Certificate expiry alerts", description: "Warn 30 days before a certificate expires", icon: "award", enabled: true, prevEnabled: true, featured: false },
  { id: "nr-overdue", name: "Overdue training escalation", description: "Escalate overdue mandatory training to managers", icon: "alert", enabled: true, prevEnabled: false, featured: false },
  { id: "nr-assess", name: "Assessment results", description: "Notify learners when results are published", icon: "book", enabled: true, prevEnabled: true, featured: false },
  { id: "nr-announce", name: "Announcement digests", description: "Bundle announcements into a daily digest", icon: "megaphone", enabled: true, prevEnabled: false, featured: false },
  { id: "nr-feedback", name: "Feedback requests", description: "Ask for feedback after each session", icon: "message", enabled: true, prevEnabled: false, featured: false },
  { id: "nr-inactive", name: "Inactivity nudges", description: "Nudge learners inactive for 14 days", icon: "clock", enabled: true, prevEnabled: true, featured: false },
  { id: "nr-sms", name: "SMS reminders", description: "Text reminders for live sessions", icon: "message", enabled: false, prevEnabled: false, featured: false },
];

const at = (d: number, h: number, m: number) => new Date(2025, 0, d, h, m).getTime();

export const ORG_CONFIG_ACTIVITY: OrgConfigActivity[] = [
  { id: "ca-1", at: at(28, 10, 24), action: "Updated notification settings", changedBy: "Sarah Khan", status: "Success", section: "Notifications" },
  { id: "ca-2", at: at(27, 15, 3), action: "Enabled MFA for all users", changedBy: "Tanvir Ahmed", status: "Success", section: "Security" },
  { id: "ca-3", at: at(25, 11, 8), action: "Updated brand logo", changedBy: "Meher Afroz", status: "Success", section: "Branding" },
  { id: "ca-4", at: at(23, 16, 30), action: "Configured SSO (SAML)", changedBy: "Rohan Das", status: "Success", section: "Security" },
  { id: "ca-5", at: at(20, 9, 12), action: "Updated data retention policy", changedBy: "Aminul Hasan", status: "Info", section: "Security" },
  { id: "ca-6", at: at(18, 14, 45), action: "Connected Workday", changedBy: "Sarah Khan", status: "Success", section: "Integrations" },
  { id: "ca-7", at: at(16, 10, 2), action: "Changed default language to English (US)", changedBy: "Meher Afroz", status: "Success", section: "Organization" },
  { id: "ca-8", at: at(14, 17, 20), action: "Salesforce connection attempt", changedBy: "Rohan Das", status: "Failed", section: "Integrations" },
  { id: "ca-9", at: at(10, 12, 0), action: "Connected Zoom", changedBy: "Tanvir Ahmed", status: "Success", section: "Integrations" },
  { id: "ca-10", at: at(7, 9, 40), action: "Updated certificate footer text", changedBy: "Meher Afroz", status: "Success", section: "Branding" },
  { id: "ca-11", at: at(3, 11, 15), action: "Ran security check", changedBy: "Aminul Hasan", status: "Info", section: "System" },
];

/* ---------------- derived scores ---------------- */

/** Access & Security score (0–100) from the security controls */
export function accessSecurityScore(s: Pick<OrgSettings, "passwordPolicy" | "mfaRequired" | "ssoEnabled" | "sessionTimeout" | "ipAllowlist">) {
  const pw = s.passwordPolicy.startsWith("Strong") ? 25 : s.passwordPolicy.startsWith("Medium") ? 15 : 5;
  const timeout = s.sessionTimeout === "15 minutes" || s.sessionTimeout === "30 minutes" ? 20 : s.sessionTimeout === "60 minutes" ? 12 : 5;
  return pw + (s.mfaRequired ? 25 : 0) + (s.ssoEnabled ? 20 : 0) + timeout + (s.ipAllowlist.trim() ? 10 : 0);
}

const GOVERNANCE: Record<RetentionPeriod, number> = { "1 year": 95, "2 years": 94, "3 years": 93, "5 years": 90, "7 years": 88, Forever: 75 };
export const dataGovernanceScore = (s: Pick<OrgSettings, "dataRetention">) => GOVERNANCE[s.dataRetention];

/** active security controls, counted for the "Security Policies" KPI */
export function securityPolicies(s: OrgSettings) {
  return [
    { label: "Password policy", ok: !s.passwordPolicy.startsWith("Basic") },
    { label: "Multi-factor authentication", ok: s.mfaRequired },
    { label: "Single sign-on (SAML)", ok: s.ssoEnabled },
    { label: "Session timeout", ok: s.sessionTimeout !== "4 hours" },
    { label: "Data retention policy", ok: s.dataRetention !== "Forever" },
    { label: "Audit logging", ok: true },
    { label: "IP allowlist", ok: !!s.ipAllowlist.trim() },
  ];
}

/** IPv4 address or CIDR block */
export function validIpEntry(v: string) {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?:\/(\d{1,2}))?$/.exec(v.trim());
  if (!m) return false;
  return m.slice(1, 5).every((p) => Number(p) <= 255) && (m[5] === undefined || Number(m[5]) <= 32);
}
