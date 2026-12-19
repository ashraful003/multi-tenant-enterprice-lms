// Platform Admin — Screen 13 (Settings) defaults and option lists.
// The screen keeps a draft copy of these values, derives its KPI cards from
// them, and persists saved values to localStorage.

export interface GeneralSettings {
  platformName: string;
  supportEmail: string;
  timezone: string;
  dateFormat: string;
  language: string;
  maintenance: boolean;
}

export interface SsoConfig {
  provider: string;
  entityId: string;
  ssoUrl: string;
}

export interface SecuritySettings {
  sessionTimeout: string;
  mfa: boolean;
  passwordPolicy: string;
  sso: boolean;
  ssoConfig: SsoConfig;
  ipAllowlist: string;
  retention: string;
  adminApproval: boolean;
}

export interface NotificationSettings {
  email: boolean;
  inApp: boolean;
  incident: boolean;
  billing: boolean;
  weekly: boolean;
  digest: string;
}

export type ThemeMode = "Light" | "Dark" | "System";

export interface BrandingSettings {
  logo: string | null;
  primaryColor: string;
  buttonStyle: string;
  certFooter: string;
  theme: ThemeMode;
}

export interface PlatformSettings {
  general: GeneralSettings;
  security: SecuritySettings;
  notifications: NotificationSettings;
  branding: BrandingSettings;
}

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  general: {
    platformName: "Proshikhon Learning Platform",
    supportEmail: "support@proshikhon.com",
    timezone: "(UTC+6:00) Dhaka, Bangladesh",
    dateFormat: "MMM DD, YYYY (Nov 16, 2024)",
    language: "English (US)",
    maintenance: false,
  },
  security: {
    sessionTimeout: "30 minutes",
    mfa: true,
    passwordPolicy: "Strong (min 12 characters)",
    sso: true,
    ssoConfig: {
      provider: "Okta",
      entityId: "https://proshikhon.com/saml/metadata",
      ssoUrl: "https://proshikhon.okta.com/app/sso/saml",
    },
    ipAllowlist: "",
    retention: "3 years",
    adminApproval: true,
  },
  notifications: {
    email: true,
    inApp: true,
    incident: true,
    billing: true,
    weekly: true,
    digest: "Weekly",
  },
  branding: {
    logo: null,
    primaryColor: "#2563EB",
    buttonStyle: "Rounded (Default)",
    certFooter: "Powered by Proshikhon Learning Platform",
    theme: "Light",
  },
};

export const TIMEZONE_OPTIONS = [
  "(UTC+6:00) Dhaka, Bangladesh",
  "(UTC+5:30) Kolkata, India",
  "(UTC+8:00) Singapore",
  "(UTC+9:00) Tokyo, Japan",
  "(UTC+0:00) London, UK",
  "(UTC+1:00) Frankfurt, Germany",
  "(UTC-5:00) New York, USA",
  "(UTC-8:00) Los Angeles, USA",
];

export const DATE_FORMAT_OPTIONS = [
  "MMM DD, YYYY (Nov 16, 2024)",
  "DD/MM/YYYY (16/11/2024)",
  "MM/DD/YYYY (11/16/2024)",
  "YYYY-MM-DD (2024-11-16)",
];

export const LANGUAGE_OPTIONS = ["English (US)", "English (UK)", "বাংলা (Bangla)", "हिन्दी (Hindi)", "Español", "Français"];

export const SESSION_TIMEOUT_OPTIONS = ["15 minutes", "30 minutes", "1 hour", "4 hours", "8 hours"];

export const PASSWORD_POLICY_OPTIONS = [
  "Basic (min 8 characters)",
  "Standard (min 10 characters)",
  "Strong (min 12 characters)",
  "Very strong (min 16 + symbols)",
];

export const RETENTION_OPTIONS = ["6 months", "1 year", "3 years", "5 years", "7 years"];

export const DIGEST_OPTIONS = ["Daily", "Weekly", "Monthly"];

export const BUTTON_STYLE_OPTIONS = ["Rounded (Default)", "Pill", "Square"];

export const SSO_PROVIDER_OPTIONS = ["Okta", "Azure AD (Entra ID)", "Google Workspace", "OneLogin", "Custom SAML 2.0"];

/* ---------------- integrations ---------------- */

export interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  created: string;
}

export interface WebhookEndpoint {
  id: string;
  url: string;
  active: boolean;
}

export interface IntegrationsState {
  apiKeys: ApiKey[];
  webhooks: WebhookEndpoint[];
  lms: Record<string, boolean>;
  storage: { provider: string; region: string };
  cdn: string;
  analytics: { provider: string; connected: boolean };
}

export const LMS_PROVIDERS = ["Moodle", "Canvas", "Blackboard", "SCORM Cloud", "Google Classroom"];
export const STORAGE_PROVIDERS = ["AWS S3", "Google Cloud Storage", "Azure Blob Storage"];
export const STORAGE_REGIONS = ["us-east-1", "eu-central-1", "ap-southeast-1", "ap-south-1"];
export const CDN_PROVIDERS = ["Cloudflare Stream", "Mux", "AWS CloudFront", "Bunny Stream"];
export const ANALYTICS_PROVIDERS = ["Google Analytics 4", "Mixpanel", "Amplitude", "PostHog"];

export const DEFAULT_INTEGRATIONS: IntegrationsState = {
  apiKeys: [
    { id: "key-1", name: "Production", prefix: "pk_live_8f2a", created: "Aug 12, 2024" },
    { id: "key-2", name: "HRIS Sync", prefix: "pk_live_31cd", created: "Sep 30, 2024" },
    { id: "key-3", name: "Reporting BI", prefix: "pk_live_a90e", created: "Oct 21, 2024" },
  ],
  webhooks: [
    { id: "wh-1", url: "https://hooks.acmecorp.com/proshikhon", active: true },
    { id: "wh-2", url: "https://api.globaltech.com/lms/events", active: true },
  ],
  lms: { Moodle: true, Canvas: true, Blackboard: false, "SCORM Cloud": false, "Google Classroom": false },
  storage: { provider: "AWS S3", region: "us-east-1" },
  cdn: "Cloudflare Stream",
  analytics: { provider: "Google Analytics 4", connected: true },
};

/** Active integration count 30 days ago — baseline for the KPI trend. */
export const INTEGRATIONS_BASELINE = 6;
export const SECURITY_POLICIES_BASELINE = 5;
export const NOTIFICATION_RULES_BASELINE = 8;

/* ---------------- billing / regions ---------------- */

export type RegionStatus = "Active" | "In preparation" | "Disabled";

export interface PlatformRegion {
  id: string;
  name: string;
  status: RegionStatus;
}

export const AVAILABLE_REGIONS = [
  "Asia Pacific (Singapore)",
  "US East (N. Virginia)",
  "Europe (Frankfurt)",
  "Asia Pacific (Mumbai)",
  "Europe (London)",
];

export const DEFAULT_REGIONS: PlatformRegion[] = [
  { id: "rg-1", name: "Asia Pacific (Singapore)", status: "Active" },
  { id: "rg-2", name: "US East (N. Virginia)", status: "Active" },
  { id: "rg-3", name: "Europe (Frankfurt)", status: "In preparation" },
];

export const PLAN_OPTIONS = [
  { name: "Growth", price: "$1,200 / year", seats: "Up to 250 seats", features: ["Core LMS", "Email support", "Standard reports"] },
  { name: "Business", price: "$6,000 / year", seats: "Up to 2,000 seats", features: ["SSO / SAML", "Custom branding", "Priority support", "Advanced reports"] },
  { name: "Enterprise", price: "$18,000 / year", seats: "Unlimited seats", features: ["Multi-region hosting", "SOC 2 reports", "Dedicated CSM", "Custom integrations", "99.9% SLA"] },
];

export interface Invoice {
  id: string;
  date: string;
  amount: string;
  status: "Paid" | "Upcoming";
}

export const INVOICES: Invoice[] = [
  { id: "INV-2025-002", date: "Feb 15, 2025", amount: "$18,000.00", status: "Upcoming" },
  { id: "INV-2024-002", date: "Feb 15, 2024", amount: "$18,000.00", status: "Paid" },
  { id: "INV-2023-002", date: "Feb 15, 2023", amount: "$15,600.00", status: "Paid" },
  { id: "INV-2022-002", date: "Feb 15, 2022", amount: "$12,000.00", status: "Paid" },
];

/* ---------------- activity ---------------- */

export interface ConfigActivity {
  id: string;
  /** epoch ms */
  time: number;
  user: string;
  action: string;
  details: string;
}

const MIN = 60_000;

/** Seed activity, positioned relative to `now`. */
export function seedConfigActivity(now: number): ConfigActivity[] {
  return [
    { id: "ca-1", time: now - 28 * MIN, user: "Sarah Khan", action: "Updated setting", details: "Notification digest changed to Weekly" },
    { id: "ca-2", time: now - 120 * MIN, user: "Daniel Kim", action: "Enabled feature", details: "SSO/SAML enabled" },
    { id: "ca-3", time: now - 240 * MIN, user: "Aisha Rahman", action: "Updated setting", details: "Password policy changed to Strong" },
    { id: "ca-4", time: now - 360 * MIN, user: "Rahul Das", action: "Added integration", details: "Connected Cloudflare Stream" },
    { id: "ca-5", time: now - 1440 * MIN, user: "Emma Davis", action: "Updated setting", details: "Platform name updated" },
    { id: "ca-6", time: now - 2 * 1440 * MIN, user: "Michael Chen", action: "Updated setting", details: "Session timeout changed to 30 minutes" },
    { id: "ca-7", time: now - 3 * 1440 * MIN, user: "Sarah Khan", action: "Added integration", details: "Connected Canvas LMS" },
    { id: "ca-8", time: now - 4 * 1440 * MIN, user: "Priya Sharma", action: "Enabled feature", details: "Admin approval required for new admins" },
    { id: "ca-9", time: now - 6 * 1440 * MIN, user: "Daniel Kim", action: "Ran security check", details: "6 of 8 policies passed" },
    { id: "ca-10", time: now - 9 * 1440 * MIN, user: "Emma Davis", action: "Updated setting", details: "Data retention changed to 3 years" },
  ];
}
