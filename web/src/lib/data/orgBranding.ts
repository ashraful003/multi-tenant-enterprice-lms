// Screen 26 — Branding Settings. Brand assets (logo, favicon, cover…) are shared with the
// Organization Profile screen, which shows the logo, cover image and primary colour.

export type AssetKind = "logo" | "favicon" | "cover" | "signature" | "emailBanner" | "certificateBorder" | "socialCard" | "slideTemplate" | "letterhead" | "appIcon" | "watermark" | "loginBackground";
export type TemplateKind = "certificate" | "email" | "badge";
export type ThemeStatus = "Active" | "Draft" | "Archived";

export interface BrandSettings {
  id: string;
  tagline: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  fontFamily: string;
  buttonStyle: string;
  iconStyle: string;
  certificateFooter: string;
  signatureName: string;
  emailHeaderStyle: string;
  emailSenderName: string;
  emailTemplate: string;
  savedAt: number;
}

export interface BrandAsset {
  id: string;
  kind: AssetKind;
  name: string;
  /** data URL of an upload; "" shows the built-in default */
  dataUrl: string;
  formats: string;
  maxMb: number;
  recommended: string;
  createdAt: number;
  updatedAt: number;
}

export interface BrandTemplate {
  id: string;
  name: string;
  kind: TemplateKind;
  status: "Published" | "Draft";
  createdAt: number;
  updatedAt: number;
}

export interface BrandTheme {
  id: string;
  name: string;
  colors: [string, string, string];
  description: string;
  status: ThemeStatus;
  isDefault: boolean;
  createdAt: number;
}

export interface BrandItem {
  id: string;
  name: string;
  kind: "Course" | "Certificate" | "Email" | "Announcement" | "Landing page";
  themeId: string;
  /** theme a month ago — drives the compliance trend */
  prevThemeId: string;
}

export interface BrandUpdate {
  id: string;
  title: string;
  by: string;
  kind: "logo" | "email" | "theme" | "certificate" | "colors" | "assets" | "reset";
  at: number;
}

export interface BrandContact {
  id: string;
  role: string;
  name: string;
  email: string;
  phone: string;
  photo: string;
}

const at = (y: number, m: number, d: number, h = 10, min = 0) => new Date(y, m - 1, d, h, min).getTime();
export const HOUR_MS = 3_600_000;
export const DAY_MS = 24 * HOUR_MS;
export const BRAND_NOW = at(2025, 10, 14, 16);

export const FONT_FAMILIES = ["Inter (Default)", "Poppins", "Roboto", "Open Sans", "Lato", "Montserrat"];
export const BUTTON_SHAPES = ["Rounded", "Pill", "Square"];
export const ICON_STYLES = ["Filled (Default)", "Outlined", "Duotone"];
export const EMAIL_HEADER_STYLES = ["With Logo & Tagline", "Logo Only", "Banner Image", "Text Only"];
export const EMAIL_TEMPLATES = ["Default Template", "Announcement", "Newsletter", "Minimal"];

export const DEFAULT_BRAND: BrandSettings = {
  id: "brand",
  tagline: "People Learn. Progress Together.",
  primaryColor: "#2563EB",
  secondaryColor: "#0EA5E9",
  accentColor: "#8B5CF6",
  fontFamily: "Inter (Default)",
  buttonStyle: "Rounded",
  iconStyle: "Filled (Default)",
  certificateFooter: "People Learn. Progress Together.\nAcme Corp – A Better Tomorrow",
  signatureName: "Sarah Khan",
  emailHeaderStyle: "With Logo & Tagline",
  emailSenderName: "Acme Corp Learning Team",
  emailTemplate: "Default Template",
  savedAt: at(2025, 10, 9, 15),
};
export const BRAND_SETTINGS: BrandSettings[] = [DEFAULT_BRAND];

const asset = (id: number, kind: AssetKind, name: string, formats: string, maxMb: number, recommended: string, createdAt: number, updatedAt = createdAt): BrandAsset =>
  ({ id: `ba-${id}`, kind, name, dataUrl: "", formats, maxMb, recommended, createdAt, updatedAt });
export const BRAND_ASSETS: BrandAsset[] = [
  asset(1, "logo", "Company Logo", "PNG, JPG or SVG", 2, "400 x 120px", at(2023, 2, 1), BRAND_NOW - 2 * HOUR_MS),
  asset(2, "favicon", "Favicon", "PNG, ICO", 1, "32 x 32px", at(2023, 2, 1), at(2025, 6, 12)),
  asset(3, "cover", "Login / Cover Image", "JPG or PNG", 5, "1920 x 600px", at(2023, 2, 1), BRAND_NOW - 3 * DAY_MS - HOUR_MS),
  asset(4, "signature", "Certificate Signature", "PNG", 2, "600 x 200px", at(2023, 4, 18), at(2025, 7, 2)),
  asset(5, "emailBanner", "Email Header Banner", "JPG or PNG", 2, "1200 x 300px", at(2023, 5, 9)),
  asset(6, "certificateBorder", "Certificate Border", "PNG or SVG", 2, "A4 landscape", at(2023, 6, 20)),
  asset(7, "letterhead", "Letterhead", "PNG or PDF", 2, "A4 portrait", at(2023, 9, 4)),
  asset(8, "appIcon", "Mobile App Icon", "PNG", 1, "1024 x 1024px", at(2024, 1, 15)),
  asset(9, "slideTemplate", "Slide Template Cover", "PNG or JPG", 3, "1920 x 1080px", at(2024, 4, 8)),
  asset(10, "watermark", "Document Watermark", "PNG", 1, "800 x 800px", at(2024, 8, 26)),
  asset(11, "loginBackground", "Mobile Login Background", "JPG or PNG", 3, "1080 x 1920px", at(2025, 3, 3)),
  asset(12, "socialCard", "Social Share Card", "PNG or JPG", 2, "1200 x 630px", BRAND_NOW - 10 * DAY_MS),
];

const tpl = (id: number, name: string, kind: TemplateKind, createdAt: number, updatedAt = createdAt, status: BrandTemplate["status"] = "Published"): BrandTemplate => ({ id: `bt-${id}`, name, kind, status, createdAt, updatedAt });
export const BRAND_TEMPLATES: BrandTemplate[] = [
  tpl(1, "Course Completion Certificate", "certificate", at(2023, 4, 18), BRAND_NOW - 3 * DAY_MS - 2 * HOUR_MS),
  tpl(2, "Compliance Certificate", "certificate", at(2023, 6, 2)),
  tpl(3, "Leadership Program Certificate", "certificate", at(2024, 2, 12)),
  tpl(4, "Workshop Attendance Certificate", "certificate", at(2024, 9, 30)),
  tpl(5, "Enrollment Confirmation Email", "email", at(2023, 5, 9), BRAND_NOW - DAY_MS - HOUR_MS),
  tpl(6, "Course Reminder Email", "email", at(2024, 3, 21)),
  tpl(7, "Monthly Learning Digest", "email", BRAND_NOW - 12 * DAY_MS, BRAND_NOW - 12 * DAY_MS, "Draft"),
  tpl(8, "Skill Badge", "badge", BRAND_NOW - 18 * DAY_MS),
];

export const BRAND_THEMES: BrandTheme[] = [
  { id: "th-1", name: "Acme Corporate", colors: ["#2563EB", "#0EA5E9", "#8B5CF6"], description: "Default brand theme for all platforms", status: "Active", isDefault: true, createdAt: at(2023, 2, 1) },
  { id: "th-2", name: "Learning Blue", colors: ["#1D4ED8", "#60A5FA", "#1E3A8A"], description: "Alternative theme for learning campaigns", status: "Draft", isDefault: false, createdAt: at(2025, 8, 18) },
  { id: "th-3", name: "Event Special", colors: ["#2563EB", "#3B82F6", "#06B6D4"], description: "Used for special events and webinars", status: "Active", isDefault: false, createdAt: BRAND_NOW - 2 * DAY_MS - 3 * HOUR_MS },
  { id: "th-4", name: "Minimal Light", colors: ["#E5E7EB", "#CBD5E1", "#94A3B8"], description: "Clean and minimal look", status: "Archived", isDefault: false, createdAt: at(2024, 3, 4) },
  { id: "th-5", name: "Dark Professional", colors: ["#0F172A", "#1E293B", "#334155"], description: "Dark mode variant", status: "Draft", isDefault: false, createdAt: at(2025, 5, 27) },
];

const ITEMS: [string, BrandItem["kind"]][] = [
  ["Leadership Essentials", "Course"], ["Cybersecurity Awareness", "Course"], ["Data Privacy & Protection", "Course"], ["Agile Project Management", "Course"], ["Diversity & Inclusion", "Course"],
  ["Workplace Safety", "Course"], ["Customer Service Mastery", "Course"], ["Change Management", "Course"], ["Excel Essentials", "Course"], ["Presentation Skills", "Course"],
  ["Negotiation Skills", "Course"], ["Time Management", "Course"], ["Design Thinking", "Course"], ["Sales Mastery", "Course"], ["Onboarding Journey", "Course"],
  ["Course Completion Certificate", "Certificate"], ["Compliance Certificate", "Certificate"], ["Leadership Program Certificate", "Certificate"], ["Workshop Attendance Certificate", "Certificate"], ["Skill Badge", "Certificate"],
  ["Enrollment Confirmation", "Email"], ["Course Reminder", "Email"], ["Monthly Learning Digest", "Email"], ["Password Reset", "Email"], ["Welcome Email", "Email"],
  ["Assessment Results", "Email"], ["Certificate Issued", "Email"], ["Manager Approval Request", "Email"], ["Session Invitation", "Email"], ["Feedback Survey", "Email"],
  ["Learning Week Kickoff", "Announcement"], ["New Courses Available", "Announcement"], ["Policy Reminder", "Announcement"], ["Holiday Schedule", "Announcement"], ["Platform Update", "Announcement"],
  ["Compliance Deadline", "Announcement"], ["Webinar: Future of Work", "Announcement"], ["Mentorship Program", "Announcement"], ["Q4 Goals", "Announcement"], ["Wellbeing Month", "Announcement"],
  ["Login Page", "Landing page"], ["Learner Dashboard", "Landing page"], ["Course Catalog", "Landing page"], ["Career Paths", "Landing page"], ["Leaderboard", "Landing page"],
  ["Event Landing — Learning Week", "Landing page"], ["Webinar Registration", "Landing page"], ["Manager Portal", "Landing page"], ["Mobile App Home", "Landing page"], ["Help Center", "Landing page"],
];
export const BRAND_ITEMS: BrandItem[] = ITEMS.map(([name, kind], i) => ({
  id: `bi-${i + 1}`, name, kind,
  themeId: name === "Monthly Learning Digest" ? "th-2" : name.startsWith("Event Landing") || name.startsWith("Webinar") ? "th-3" : "th-1",
  prevThemeId: name === "Policy Reminder" || name === "Help Center" ? "th-4" : name.startsWith("Event Landing") || name.startsWith("Webinar") ? "th-3" : "th-1",
}));

export const BRAND_UPDATES: BrandUpdate[] = [
  { id: "bu-1", title: "Logo updated", by: "Sarah Khan", kind: "logo", at: BRAND_NOW - 2 * HOUR_MS },
  { id: "bu-2", title: "Email template modified", by: "IT Admin", kind: "email", at: BRAND_NOW - DAY_MS - HOUR_MS },
  { id: "bu-3", title: "New theme “Event Special” created", by: "Sarah Khan", kind: "theme", at: BRAND_NOW - 2 * DAY_MS - 3 * HOUR_MS },
  { id: "bu-4", title: "Certificate template updated", by: "Compliance Officer", kind: "certificate", at: BRAND_NOW - 3 * DAY_MS - 2 * HOUR_MS },
  { id: "bu-5", title: "Brand colors changed", by: "HR Manager", kind: "colors", at: BRAND_NOW - 5 * DAY_MS - HOUR_MS },
  { id: "bu-6", title: "Social share card added", by: "Rahim Uddin", kind: "assets", at: BRAND_NOW - 10 * DAY_MS },
  { id: "bu-7", title: "Skill Badge template created", by: "Sarah Khan", kind: "certificate", at: BRAND_NOW - 18 * DAY_MS },
];

export const BRAND_CONTACTS: BrandContact[] = [
  { id: "bc-1", role: "HR Manager", name: "Sarah Khan", email: "sarah.khan@acmecorp.com", phone: "+1 (555) 123-4567", photo: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80" },
  { id: "bc-2", role: "Design Lead", name: "Rahim Uddin", email: "rahim.uddin@acmecorp.com", phone: "+1 (555) 234-5678", photo: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80" },
  { id: "bc-3", role: "Communications Lead", name: "Ayesha Rahman", email: "ayesha.rahman@acmecorp.com", phone: "+1 (555) 345-6789", photo: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80" },
];
