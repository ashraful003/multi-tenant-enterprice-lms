// Platform Admin — Screen 14 (Notifications & Alerts) dataset.
// Generated deterministically so every widget on the screen can be derived
// from the same (filtered) list of notifications.

export type NotificationPriority = "Critical" | "High" | "Medium" | "Low";
export type NotificationStatus = "Unread" | "Read";
export type NotificationChannel = "Email" | "In-App" | "SMS" | "Webhook";
export type ApprovalState = "Pending" | "Approved" | "Rejected";

export type NotificationCategory =
  | "Security"
  | "Subscription"
  | "Approval"
  | "Support"
  | "Transcoding"
  | "Infrastructure"
  | "Reports"
  | "Organization"
  | "Data Export"
  | "Announcement";

export const NOTIFICATION_CATEGORIES: NotificationCategory[] = [
  "Security",
  "Subscription",
  "Approval",
  "Support",
  "Transcoding",
  "Infrastructure",
  "Reports",
  "Organization",
  "Data Export",
  "Announcement",
];

/** Donut groups. */
export type NotificationGroup =
  | "Security"
  | "Subscription"
  | "Approvals"
  | "Support"
  | "Infrastructure"
  | "Reports"
  | "Transcoding"
  | "Others";

export const NOTIFICATION_GROUPS: { id: NotificationGroup; color: string }[] = [
  { id: "Security", color: "#2563eb" },
  { id: "Subscription", color: "#1e40af" },
  { id: "Approvals", color: "#22c55e" },
  { id: "Support", color: "#f59e0b" },
  { id: "Infrastructure", color: "#fb923c" },
  { id: "Reports", color: "#8b5cf6" },
  { id: "Transcoding", color: "#e11d48" },
  { id: "Others", color: "#94a3b8" },
];

export function groupOfNotification(c: NotificationCategory): NotificationGroup {
  switch (c) {
    case "Approval":
      return "Approvals";
    case "Organization":
    case "Data Export":
    case "Announcement":
      return "Others";
    default:
      return c;
  }
}

export const NOTIFICATION_PRIORITIES: NotificationPriority[] = ["Critical", "High", "Medium", "Low"];
export const NOTIFICATION_CHANNELS: NotificationChannel[] = ["Email", "In-App", "SMS", "Webhook"];

export const NOTIFICATION_ORGS = [
  "Acme Corp",
  "GlobalTech",
  "CareWell Health",
  "InnovateSoft",
  "NextStep Ltd.",
  "Apex Manufacturing",
  "BrightLearn",
  "EduPartners",
] as const;

export interface PlatformNotification {
  id: string;
  /** epoch ms */
  time: number;
  title: string;
  message: string;
  category: NotificationCategory;
  organization: string;
  priority: NotificationPriority;
  status: NotificationStatus;
  channel: NotificationChannel;
  delivered: boolean;
  /** only alert-type notifications can be resolved */
  resolvable: boolean;
  resolvedAt: number | null;
  resolution: string | null;
  approval: ApprovalState | null;
}

/** The dataset's "now". */
export const NOTIF_NOW = new Date(2024, 10, 16, 10, 30, 0).getTime();
export const DAY_MS = 24 * 60 * 60 * 1000;
export const NOTIF_DATA_START = new Date(2024, 8, 18).getTime();

interface Template {
  title: string;
  category: NotificationCategory;
  weight: number;
  priorities: [NotificationPriority, number][];
  message: string;
  resolvable?: boolean;
}

const T = (
  category: NotificationCategory,
  title: string,
  weight: number,
  priorities: [NotificationPriority, number][],
  message: string,
  resolvable = false,
): Template => ({ category, title, weight, priorities, message, resolvable });

const TEMPLATES: Template[] = [
  // Security ~28%
  T("Security", "Multiple failed login attempts", 70, [["Critical", 3], ["High", 30], ["Medium", 67]], "Repeated failed sign-ins were detected for an admin account.", true),
  T("Security", "SSL certificate expiring soon", 40, [["Medium", 80], ["Low", 20]], "The custom domain certificate expires in 14 days.", true),
  T("Security", "Suspicious API activity", 30, [["Critical", 4], ["High", 40], ["Medium", 56]], "Unusual API call volume from an unrecognised IP range.", true),
  T("Security", "New admin role assigned", 60, [["Medium", 40], ["Low", 60]], "A user was granted organization admin permissions."),
  T("Security", "Password policy violation", 40, [["Low", 100]], "A user attempted to set a password that does not meet policy."),
  T("Security", "MFA disabled for user", 40, [["High", 30], ["Medium", 70]], "Multi-factor authentication was turned off for a user.", true),
  // Subscription ~18%
  T("Subscription", "Seat renewal reminder", 60, [["Medium", 100]], "Seat subscription renews in 30 days."),
  T("Subscription", "Subscription renewed", 40, [["Low", 100]], "The annual subscription renewed successfully."),
  T("Subscription", "Payment failed", 15, [["High", 100]], "The last payment attempt was declined by the card issuer.", true),
  T("Subscription", "Seat limit reached", 25, [["High", 60], ["Medium", 40]], "All licensed seats are assigned.", true),
  T("Subscription", "Invoice generated", 40, [["Low", 100]], "A new invoice is available for download."),
  // Approval ~15%
  T("Approval", "Branding change approval", 35, [["Medium", 50], ["Low", 50]], "Tenant submitted new branding for approval."),
  T("Approval", "New organization setup", 25, [["Medium", 40], ["Low", 60]], "A new organization is waiting for activation."),
  T("Approval", "SSO configuration", 25, [["Medium", 100]], "Tenant requested SSO / SAML to be enabled."),
  T("Approval", "Data export request", 25, [["Medium", 60], ["Low", 40]], "Tenant admin requested a full learner data export."),
  T("Approval", "Seat increase request", 35, [["Low", 100]], "Tenant requested additional seats."),
  // Support ~12%
  T("Support", "Support session escalated", 30, [["High", 100]], "A support session was escalated to tier 2.", true),
  T("Support", "New support ticket", 50, [["Low", 100]], "A tenant admin opened a support ticket."),
  T("Support", "Ticket SLA breached", 15, [["High", 60], ["Medium", 40]], "A ticket exceeded its first-response SLA.", true),
  T("Support", "Support session completed", 25, [["Low", 100]], "The support session ended and was rated by the customer."),
  // Infrastructure ~10%
  T("Infrastructure", "Infrastructure latency detected", 25, [["Critical", 6], ["High", 50], ["Medium", 44]], "p95 API latency exceeded 800 ms.", true),
  T("Infrastructure", "High error rate in content delivery", 12, [["Critical", 10], ["High", 90]], "5xx error rate on the CDN edge exceeded 2%.", true),
  T("Infrastructure", "Database latency", 20, [["High", 40], ["Medium", 60]], "Primary database replication lag above threshold.", true),
  T("Infrastructure", "API rate limit exceeded", 25, [["Medium", 100]], "A tenant integration hit the API rate limit.", true),
  T("Infrastructure", "Scheduled maintenance completed", 18, [["Low", 100]], "Planned maintenance finished successfully."),
  // Reports ~8%
  T("Reports", "Weekly usage report ready", 40, [["Low", 100]], "The weekly usage report is ready to download."),
  T("Reports", "Compliance report generated", 25, [["Low", 100]], "The monthly compliance report was generated."),
  T("Reports", "Monthly analytics ready", 15, [["Low", 100]], "Monthly learning analytics are available."),
  // Transcoding ~6%
  T("Transcoding", "Transcoding job failed", 25, [["High", 100]], "A video could not be transcoded to HLS.", true),
  T("Transcoding", "Transcoding service down", 4, [["Critical", 100]], "The transcoding worker pool is not responding.", true),
  T("Transcoding", "Transcoding queue delay", 16, [["Medium", 100]], "Queue wait time exceeded 20 minutes.", true),
  T("Transcoding", "Video processing completed", 15, [["Low", 100]], "All renditions were generated."),
  // Others ~3%
  T("Organization", "New organization onboarded", 12, [["Low", 100]], "A new tenant completed onboarding."),
  T("Organization", "Organization admin changed", 6, [["Medium", 100]], "The primary admin of a tenant changed."),
  T("Data Export", "Data export completed", 10, [["Low", 100]], "The requested data export is ready."),
  T("Data Export", "Large data export started", 4, [["Medium", 100]], "An export of more than 1,000 records started."),
];

const TOTAL_WEIGHT = TEMPLATES.reduce((s, t) => s + t.weight, 0);

const CHANNEL_WEIGHTS: [NotificationChannel, number, number][] = [
  // channel, share, delivery rate
  ["Email", 52, 0.975],
  ["In-App", 33, 0.995],
  ["SMS", 11, 0.922],
  ["Webhook", 4, 0.969],
];

const RESOLUTIONS = ["Resolved automatically", "Resolved by system", "Resolved by admin"];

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

function pick<T>(rnd: () => number, items: [T, number][]): T {
  const total = items.reduce((s, [, w]) => s + w, 0);
  let r = rnd() * total;
  for (const [v, w] of items) {
    r -= w;
    if (r <= 0) return v;
  }
  return items[0][0];
}

function generate(): PlatformNotification[] {
  const rnd = mulberry32(1411);
  const list: PlatformNotification[] = [];
  const lastDay = new Date(2024, 10, 16).getTime();
  let n = 0;
  for (let day = NOTIF_DATA_START; day <= lastDay; day += DAY_MS) {
    const recentWeek = day > lastDay - 7 * DAY_MS;
    const base = recentWeek ? 263 : 235;
    const count = Math.round(base * (0.85 + rnd() * 0.3));
    const end = Math.min(day + DAY_MS, NOTIF_NOW);
    for (let i = 0; i < count; i++) {
      const time = day + Math.floor(rnd() * (end - day));
      let r = rnd() * TOTAL_WEIGHT;
      let t = TEMPLATES[0];
      for (const tpl of TEMPLATES) {
        r -= tpl.weight;
        if (r <= 0) {
          t = tpl;
          break;
        }
      }
      const priority = pick(rnd, t.priorities);
      const [channel, , rate] = pick(rnd, CHANNEL_WEIGHTS.map((c) => [c, c[1]] as [(typeof CHANNEL_WEIGHTS)[number], number]));
      const age = NOTIF_NOW - time;
      const unreadChance = age < DAY_MS ? 0.35 : age < 3 * DAY_MS ? 0.12 : 0.1;
      let resolvedAt: number | null = null;
      if (t.resolvable) {
        const resolveChance = age < 6 * 3600_000 ? 0.35 : 0.9;
        if (rnd() < resolveChance) {
          const delay = (0.3 + rnd() * 6) * 3600_000;
          if (time + delay < NOTIF_NOW) resolvedAt = time + delay;
        }
      }
      let approval: ApprovalState | null = null;
      if (t.category === "Approval") {
        approval = age < 2 * DAY_MS ? (rnd() < 0.75 ? "Pending" : "Approved") : rnd() < 0.85 ? "Approved" : "Rejected";
      }
      list.push({
        id: `nt-${++n}`,
        time,
        title: t.title,
        message: t.message,
        category: t.category,
        organization: NOTIFICATION_ORGS[Math.floor(rnd() * NOTIFICATION_ORGS.length)],
        priority,
        status: rnd() < unreadChance ? "Unread" : "Read",
        channel,
        delivered: rnd() < rate,
        resolvable: Boolean(t.resolvable),
        resolvedAt,
        resolution: resolvedAt ? RESOLUTIONS[Math.floor(rnd() * RESOLUTIONS.length)] : null,
        approval,
      });
    }
  }
  return list.sort((a, b) => b.time - a.time);
}

export const platformNotifications: PlatformNotification[] = generate();

export interface AlertRule {
  id: string;
  name: string;
  category: string;
  minPriority: NotificationPriority;
  channels: NotificationChannel[];
}

export const DEFAULT_ALERT_RULES: AlertRule[] = [
  { id: "rule-1", name: "Critical security incidents", category: "Security", minPriority: "Critical", channels: ["Email", "In-App"] },
  { id: "rule-2", name: "Infrastructure degradation", category: "Infrastructure", minPriority: "High", channels: ["Email", "Webhook"] },
];

export const DEFAULT_ALERT_CHANNELS: Record<NotificationChannel, boolean> = { Email: true, "In-App": true, SMS: false, Webhook: true };
