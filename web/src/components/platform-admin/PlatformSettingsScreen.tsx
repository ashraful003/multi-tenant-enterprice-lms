"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowUp,
  ArrowDown,
  Bell,
  CheckCircle2,
  ChevronDown,
  Copy,
  CreditCard,
  Download,
  Eye,
  Globe,
  Link2,
  Lock,
  MoreHorizontal,
  Palette,
  Plus,
  Puzzle,
  RotateCcw,
  Save,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Trash2,
  UserRound,
  X,
  Zap,
  Clock3,
  XCircle,
  BellRing,
  ChevronRight,
} from "lucide-react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { ProshikhonCapMark } from "@/components/layout/Logo";
import { cn } from "@/lib/utils";
import { combineStatus, usePlatformCollection, usePlatformDoc } from "@/lib/usePlatformCollection";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import {
  ANALYTICS_PROVIDERS,
  AVAILABLE_REGIONS,
  BUTTON_STYLE_OPTIONS,
  CDN_PROVIDERS,
  DATE_FORMAT_OPTIONS,
  DEFAULT_INTEGRATIONS,
  DEFAULT_PLATFORM_SETTINGS,
  DIGEST_OPTIONS,
  INTEGRATIONS_BASELINE,
  INVOICES,
  LANGUAGE_OPTIONS,
  LMS_PROVIDERS,
  NOTIFICATION_RULES_BASELINE,
  PASSWORD_POLICY_OPTIONS,
  PLAN_OPTIONS,
  RETENTION_OPTIONS,
  SECURITY_POLICIES_BASELINE,
  SESSION_TIMEOUT_OPTIONS,
  SSO_PROVIDER_OPTIONS,
  STORAGE_PROVIDERS,
  STORAGE_REGIONS,
  TIMEZONE_OPTIONS,
  type ConfigActivity,
  type IntegrationsState,
  type NotificationSettings,
  type PlatformRegion,
  type PlatformSettings,
  type RegionStatus,
  type SecuritySettings,
  type ThemeMode,
} from "@/lib/data/platformSettings";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const ACTOR = "Platform Admin";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function fmtDate(ms: number) {
  const d = new Date(ms);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

function fmtDateTime(ms: number) {
  const d = new Date(ms);
  const h = d.getHours() % 12 || 12;
  return `${fmtDate(ms)}, ${h}:${String(d.getMinutes()).padStart(2, "0")} ${d.getHours() < 12 ? "AM" : "PM"}`;
}

function relativeTime(ms: number, now: number) {
  const mins = Math.floor(Math.max(0, now - ms) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} minute${mins === 1 ? "" : "s"} ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase();
}

const AVATAR_TONES = [
  "bg-violet-100 text-violet-700",
  "bg-sky-100 text-sky-700",
  "bg-emerald-100 text-emerald-700",
  "bg-pink-100 text-pink-700",
  "bg-indigo-100 text-indigo-700",
  "bg-amber-100 text-amber-700",
];

function avatarTone(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return AVATAR_TONES[h % AVATAR_TONES.length];
}

function downloadFile(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const IP_RE = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}(\/(3[0-2]|[12]?\d))?$/;
const HEX_RE = /^#[0-9a-fA-F]{6}$/;

function parseAllowlist(value: string) {
  return value
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/* ------------------------------------------------------------------ */
/* Derived metrics                                                     */
/* ------------------------------------------------------------------ */

interface Policy {
  id: string;
  label: string;
  pass: boolean;
  hint: string;
}

function securityPolicies(s: SecuritySettings, n: NotificationSettings): Policy[] {
  const strong = s.passwordPolicy.startsWith("Strong") || s.passwordPolicy.startsWith("Very strong");
  return [
    { id: "mfa", label: "Multi-factor authentication for admins", pass: s.mfa, hint: "Enable MFA" },
    { id: "sso", label: "SSO / SAML single sign-on", pass: s.sso, hint: "Enable SSO" },
    { id: "password", label: "Strong password policy (12+ characters)", pass: strong, hint: "Set policy to Strong" },
    { id: "approval", label: "Admin approval for new admin accounts", pass: s.adminApproval, hint: "Require approval" },
    { id: "retention", label: "Audit data retained for at least 1 year", pass: s.retention !== "6 months", hint: "Set retention to 1 year" },
    { id: "incident", label: "Incident notifications enabled", pass: n.incident, hint: "Enable incident alerts" },
    { id: "allowlist", label: "IP allowlist configured for admin access", pass: parseAllowlist(s.ipAllowlist).length > 0, hint: "Add IP ranges" },
    { id: "timeout", label: "Session timeout of 15 minutes or less", pass: s.sessionTimeout === "15 minutes", hint: "Set timeout to 15 minutes" },
  ];
}

function notificationRuleCount(n: NotificationSettings) {
  return (n.email ? 3 : 0) + (n.inApp ? 3 : 0) + (n.incident ? 2 : 0) + (n.billing ? 2 : 0) + (n.weekly ? 2 : 0);
}

function activeIntegrationCount(i: IntegrationsState) {
  return (
    (i.apiKeys.length > 0 ? 1 : 0) +
    i.webhooks.filter((w) => w.active).length +
    Object.values(i.lms).filter(Boolean).length +
    1 + // storage provider
    1 + // video / CDN provider
    (i.analytics.connected ? 1 : 0)
  );
}

/* ------------------------------------------------------------------ */
/* Change tracking                                                     */
/* ------------------------------------------------------------------ */

const FIELD_LABELS: Record<string, string> = {
  "general.platformName": "Platform name",
  "general.supportEmail": "Support email",
  "general.timezone": "Default timezone",
  "general.dateFormat": "Date format",
  "general.language": "Default language",
  "general.maintenance": "Maintenance mode",
  "security.sessionTimeout": "Session timeout",
  "security.mfa": "Multi-factor authentication",
  "security.passwordPolicy": "Password policy",
  "security.sso": "SSO/SAML",
  "security.ssoConfig": "SSO configuration",
  "security.ipAllowlist": "IP allowlist",
  "security.retention": "Data retention",
  "security.adminApproval": "Admin approval",
  "notifications.email": "Email alerts",
  "notifications.inApp": "In-app alerts",
  "notifications.incident": "Incident notifications",
  "notifications.billing": "Billing reminders",
  "notifications.weekly": "Weekly reports",
  "notifications.digest": "Notification digest",
  "branding.logo": "Default logo",
  "branding.primaryColor": "Primary color",
  "branding.buttonStyle": "Button style",
  "branding.certFooter": "Certificate footer",
  "branding.theme": "Theme mode",
};

interface Change {
  key: string;
  action: string;
  details: string;
}

function diffSettings(prev: PlatformSettings, next: PlatformSettings): Change[] {
  const changes: Change[] = [];
  for (const section of Object.keys(next) as (keyof PlatformSettings)[]) {
    const a = prev[section] as unknown as Record<string, unknown>;
    const b = next[section] as unknown as Record<string, unknown>;
    for (const field of Object.keys(b)) {
      if (JSON.stringify(a[field]) === JSON.stringify(b[field])) continue;
      const key = `${section}.${field}`;
      const label = FIELD_LABELS[key] ?? field;
      const v = b[field];
      if (typeof v === "boolean") {
        changes.push({ key, action: v ? "Enabled feature" : "Disabled feature", details: `${label} ${v ? "enabled" : "disabled"}` });
      } else if (key === "branding.logo") {
        changes.push({ key, action: "Updated setting", details: v ? "Default logo updated" : "Default logo removed" });
      } else if (key === "security.ssoConfig") {
        changes.push({ key, action: "Updated setting", details: `SSO provider set to ${(v as { provider: string }).provider}` });
      } else if (key === "security.ipAllowlist") {
        const n = parseAllowlist(String(v)).length;
        changes.push({ key, action: "Updated setting", details: n ? `IP allowlist updated (${n} range${n === 1 ? "" : "s"})` : "IP allowlist cleared" });
      } else if (key === "general.platformName") {
        changes.push({ key, action: "Updated setting", details: "Platform name updated" });
      } else {
        const text = String(v).replace(/\s*\(.*\)$/, "");
        changes.push({ key, action: "Updated setting", details: `${label} changed to ${text}` });
      }
    }
  }
  return changes;
}

function validate(s: PlatformSettings) {
  const errors: Record<string, string> = {};
  if (!s.general.platformName.trim()) errors.platformName = "Platform name is required.";
  if (!EMAIL_RE.test(s.general.supportEmail.trim())) errors.supportEmail = "Enter a valid email address.";
  const bad = parseAllowlist(s.security.ipAllowlist).filter((ip) => !IP_RE.test(ip));
  if (bad.length) errors.ipAllowlist = `Invalid IP / CIDR: ${bad.slice(0, 2).join(", ")}`;
  if (!HEX_RE.test(s.branding.primaryColor)) errors.primaryColor = "Use a 6-digit hex color, e.g. #2563EB.";
  if (!s.branding.certFooter.trim()) errors.certFooter = "Certificate footer is required.";
  return errors;
}

/* ------------------------------------------------------------------ */
/* Screen                                                              */
/* ------------------------------------------------------------------ */

type IntegrationId = "api-keys" | "webhooks" | "lms" | "storage" | "cdn" | "analytics";

type ModalState =
  | { kind: "sso" }
  | { kind: "integration"; id: IntegrationId }
  | { kind: "plan" }
  | { kind: "invoices" }
  | { kind: "regions" }
  | { kind: "activity"; user?: string }
  | { kind: "activity-detail"; entry: ConfigActivity }
  | { kind: "reset" }
  | { kind: "security-check" }
  | { kind: "test-notification" }
  | null;

export function PlatformSettingsScreen() {
  const [saved, setSaved, savedStatus] = usePlatformDoc<PlatformSettings>("settings.saved", DEFAULT_PLATFORM_SETTINGS);
  const [draft, setDraft] = useState<PlatformSettings>(() => clone(DEFAULT_PLATFORM_SETTINGS));
  const [integrations, setIntegrations, integrationsStatus] = usePlatformDoc<IntegrationsState>("settings.integrations", DEFAULT_INTEGRATIONS);
  const [regions, setRegions, regionsStatus] = usePlatformCollection<PlatformRegion>("settings.regions");
  const [planDoc, setPlanDoc, planStatus] = usePlatformDoc<{ plan: string }>("settings.plan", { plan: "Enterprise" });
  const plan = planDoc.plan;
  const setPlan = (p: string) => setPlanDoc({ plan: p });
  const [activity, setActivity, activityStatus] = usePlatformCollection<ConfigActivity>("settings.activity");
  const dataStatus = combineStatus(savedStatus, integrationsStatus, regionsStatus, planStatus, activityStatus);
  const draftLoaded = useRef(false);
  const [now, setNow] = useState(() => Date.now());

  const [modal, setModal] = useState<ModalState>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; tone: "success" | "error" | "info" } | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [lastCheck, setLastCheck] = useState<number | null>(null);

  const allowlistRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const colorInputRef = useRef<HTMLInputElement>(null);

  // start editing from the settings saved on the server
  useEffect(() => {
    if (savedStatus !== "ready" || draftLoaded.current) return;
    draftLoaded.current = true;
    setDraft(clone(saved));
  }, [savedStatus, saved]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3400);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!openMenu) return;
    function onDown(e: MouseEvent) {
      const el = (e.target as HTMLElement).closest("[data-menu]");
      if (!el || el.getAttribute("data-menu") !== openMenu) setOpenMenu(null);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [openMenu]);

  const changes = useMemo(() => diffSettings(saved, draft), [saved, draft]);
  const dirty = changes.length > 0;
  const errors = useMemo(() => validate(draft), [draft]);

  // warn before leaving with unsaved changes
  useEffect(() => {
    if (!dirty) return;
    function onBeforeUnload(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  /* ---------------- derived KPIs ---------------- */

  const policies = useMemo(() => securityPolicies(draft.security, draft.notifications), [draft.security, draft.notifications]);
  const policiesOn = policies.filter((p) => p.pass).length;
  const integrationCount = activeIntegrationCount(integrations);
  const ruleCount = notificationRuleCount(draft.notifications);
  const activeRegions = regions.filter((r) => r.status === "Active").length;
  const prepRegions = regions.filter((r) => r.status === "In preparation").length;

  const strongPassword = draft.security.passwordPolicy.startsWith("Strong") || draft.security.passwordPolicy.startsWith("Very");
  const gdprOk = ["6 months", "1 year", "3 years"].includes(draft.security.retention);
  const soc2Ok = draft.security.mfa && strongPassword && draft.security.retention !== "6 months";

  /* ---------------- actions ---------------- */

  function notify(text: string, tone: "success" | "error" | "info" = "success") {
    setToast({ text, tone });
  }

  function log(action: string, details: string) {
    setActivity((prev) => [{ id: uid("ca"), time: Date.now(), user: ACTOR, action, details }, ...prev]);
    setNow(Date.now());
  }

  function update<S extends keyof PlatformSettings>(section: S, patch: Partial<PlatformSettings[S]>) {
    setDraft((prev) => ({ ...prev, [section]: { ...prev[section], ...patch } }));
  }

  function saveChanges() {
    if (Object.keys(errors).length) {
      setShowErrors(true);
      notify("Fix the highlighted fields before saving.", "error");
      return;
    }
    if (!dirty) {
      notify("No changes to save.", "info");
      return;
    }
    const entries = changes.map((c) => ({ id: uid("ca"), time: Date.now(), user: ACTOR, action: c.action, details: c.details }));
    setActivity((prev) => [...entries.reverse(), ...prev]);
    setSaved(clone(draft));
    setShowErrors(false);
    setNow(Date.now());
    notify(`Saved ${changes.length} change${changes.length === 1 ? "" : "s"}.`);
  }

  function discardChanges() {
    setDraft(clone(saved));
    setShowErrors(false);
    notify("Unsaved changes discarded.", "info");
  }

  function resetToDefault() {
    const defaults = clone(DEFAULT_PLATFORM_SETTINGS);
    const count = diffSettings(saved, defaults).length;
    setSaved(defaults);
    setDraft(clone(defaults));
    setShowErrors(false);
    log("Reset settings", count ? `${count} setting${count === 1 ? "" : "s"} restored to system defaults` : "Settings already matched system defaults");
    setModal(null);
    notify("Settings restored to system defaults.");
  }

  function applyPolicyFix(id: string) {
    switch (id) {
      case "mfa":
        return update("security", { mfa: true });
      case "sso":
        return update("security", { sso: true });
      case "password":
        return update("security", { passwordPolicy: "Strong (min 12 characters)" });
      case "approval":
        return update("security", { adminApproval: true });
      case "retention":
        return update("security", { retention: "1 year" });
      case "incident":
        return update("notifications", { incident: true });
      case "timeout":
        return update("security", { sessionTimeout: "15 minutes" });
      case "allowlist":
        setModal(null);
        requestAnimationFrame(() => {
          allowlistRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
          allowlistRef.current?.focus();
        });
    }
  }

  function onLogoSelected(file: File | undefined) {
    if (!file) return;
    if (!/^image\/(png|svg\+xml|jpeg|webp)$/.test(file.type)) {
      notify("Logo must be a PNG, SVG, JPG or WebP image.", "error");
      return;
    }
    if (file.size > 1024 * 1024) {
      notify("Logo must be smaller than 1 MB.", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      update("branding", { logo: String(reader.result) });
      notify("Logo updated — save to apply.", "info");
    };
    reader.readAsDataURL(file);
  }

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      notify("Copied to clipboard.");
    } catch {
      notify("Could not copy to clipboard.", "error");
    }
  }

  const err = (k: string) => (showErrors ? errors[k] : undefined);

  const integrationRows: { id: IntegrationId; label: string; status: string; dot: boolean; action: string }[] = [
    {
      id: "api-keys",
      label: "API Keys",
      status: integrations.apiKeys.length ? `${integrations.apiKeys.length} active key${integrations.apiKeys.length === 1 ? "" : "s"}` : "No keys",
      dot: integrations.apiKeys.length > 0,
      action: "Manage",
    },
    {
      id: "webhooks",
      label: "Webhook Status",
      status: integrations.webhooks.some((w) => w.active)
        ? integrations.webhooks.filter((w) => w.active).length === integrations.webhooks.length
          ? "Active"
          : `${integrations.webhooks.filter((w) => w.active).length} of ${integrations.webhooks.length} active`
        : "Inactive",
      dot: integrations.webhooks.some((w) => w.active),
      action: "Manage",
    },
    {
      id: "lms",
      label: "LMS Integrations",
      status: `${Object.values(integrations.lms).filter(Boolean).length} connected`,
      dot: Object.values(integrations.lms).some(Boolean),
      action: "Configure",
    },
    { id: "storage", label: "Storage Provider", status: `${integrations.storage.provider} (${integrations.storage.region})`, dot: false, action: "Configure" },
    { id: "cdn", label: "Video/CDN Provider", status: integrations.cdn, dot: false, action: "Configure" },
    {
      id: "analytics",
      label: "Analytics Integration",
      status: integrations.analytics.connected ? "Connected" : "Disconnected",
      dot: integrations.analytics.connected,
      action: "Configure",
    },
  ];

  const recent = activity.slice(0, 5);

  if (dataStatus !== "ready") {
    return (
      <AppShell
        screenLabel="Screen 13"
        searchPlaceholder="Search organizations, users, sessions, or anything..."
        navVariant="platform"
        showHeaderTitle={false}
        sidebarFooter={["Better learning for a brighter tomorrow.", "Proshikhon powers organizations to learn, grow and perform."]}
        user={{ name: "Platform Admin", org: "Super Administrator", avatarUrl: "/images/platform-admin-avatar.png" }}
        notificationCount={8}
      >
        <PlatformDataState status={dataStatus} />
      </AppShell>
    );
  }

  return (
    <AppShell
      screenLabel="Screen 13"
      searchPlaceholder="Search organizations, users, sessions, or anything..."
      navVariant="platform"
      showHeaderTitle={false}
      sidebarFooter={["Better learning for a brighter tomorrow.", "Proshikhon powers organizations to learn, grow and perform."]}
      user={{ name: "Platform Admin", org: "Super Administrator", avatarUrl: "/images/platform-admin-avatar.png" }}
      notificationCount={8}
    >
      {/* HERO */}
      <section className="flex flex-col gap-4 lg:flex-row lg:items-stretch lg:justify-between">
        <div className="pt-1">
          <p className="text-[13px] font-medium text-[#33476b]">Platform Admin — Screen 13</p>
          <h1 className="mt-1.5 text-[30px] font-extrabold leading-tight tracking-[-0.02em] text-[#0a1636]">Settings</h1>
          <p className="mt-1 text-sm text-[#33476b]">
            Configure platform-wide preferences, security, integrations, notifications, and system defaults.
          </p>
        </div>
        <div className="relative min-h-[96px] w-full overflow-hidden rounded-2xl border border-[#dce9fd] bg-[linear-gradient(90deg,#e6f0ff_0%,#eaf3ff_45%,#dbeafe_100%)] px-6 py-4 lg:max-w-[575px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/studio-hero-blank.jpg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 h-full w-[70%] select-none object-cover object-[42%_100%]"
            style={{ filter: "saturate(0.62) brightness(1.08)", WebkitMaskImage: "linear-gradient(to right, transparent 0%, black 45%)",
              maskImage: "linear-gradient(to right, transparent 0%, black 45%)",
            }}
          />
          <div className="relative z-10">
            <p className="text-[17px] font-bold leading-snug text-[#1a5cff]">
              Smarter settings.
              <br />
              Stronger learning operations.
            </p>
            <p className="mt-1.5 text-xs text-[#33476b]">People. Platforms. Progress. Together.</p>
          </div>
        </div>
      </section>

      {/* UNSAVED BAR */}
      {dirty && (
        <div className="sticky top-2 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-[13px] text-amber-900 shadow-sm">
          <span className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            You have {changes.length} unsaved change{changes.length === 1 ? "" : "s"}:{" "}
            <span className="text-amber-700">{changes.slice(0, 3).map((c) => FIELD_LABELS[c.key]).join(", ")}{changes.length > 3 ? "…" : ""}</span>
          </span>
          <span className="flex gap-2">
            <button type="button" onClick={discardChanges} className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100">
              Discard
            </button>
            <button type="button" onClick={saveChanges} className="rounded-lg bg-[#1a5cff] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1450e6]">
              Save Changes
            </button>
          </span>
        </div>
      )}

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Active Integrations"
          icon={<Puzzle className="h-6 w-6" />}
          iconClass="bg-[#eef4ff] text-[#1a5cff]"
          value={integrationCount}
          trend={trendPct(integrationCount, INTEGRATIONS_BASELINE)}
          helper="vs. last 30 days"
          onClick={() => document.getElementById("integrations-card")?.scrollIntoView({ behavior: "smooth", block: "center" })}
        />
        <KpiCard
          label="Security Policies Enabled"
          icon={<ShieldCheck className="h-6 w-6" />}
          iconClass="bg-[#ecfdf3] text-[#16a34a]"
          value={policiesOn}
          trend={trendPct(policiesOn, SECURITY_POLICIES_BASELINE)}
          helper={`of ${policies.length} available`}
          onClick={() => setModal({ kind: "security-check" })}
        />
        <KpiCard
          label="Notification Rules"
          icon={<Bell className="h-6 w-6" />}
          iconClass="bg-[#eef4ff] text-[#1a5cff]"
          value={ruleCount}
          trend={trendPct(ruleCount, NOTIFICATION_RULES_BASELINE)}
          helper="vs. last 30 days"
          onClick={() => document.getElementById("notifications-card")?.scrollIntoView({ behavior: "smooth", block: "center" })}
        />
        <KpiCard
          label="Platform Regions"
          icon={<Globe className="h-6 w-6" />}
          iconClass="bg-[#eef4ff] text-[#1a5cff]"
          value={regions.filter((r) => r.status !== "Disabled").length}
          sideLines={[`${activeRegions} active`, `${prepRegions} in preparation`]}
          onClick={() => setModal({ kind: "regions" })}
        />
      </div>

      {/* ROW 1 */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <SettingsCard icon={<Settings className="h-6 w-6" />} title="General Platform Settings" subtitle="Basic platform configuration and system preferences.">
          <Field label="Platform Name" error={err("platformName")}>
            <TextInput value={draft.general.platformName} onChange={(v) => update("general", { platformName: v })} invalid={!!err("platformName")} />
          </Field>
          <Field label="Support Email" error={err("supportEmail")}>
            <TextInput type="email" value={draft.general.supportEmail} onChange={(v) => update("general", { supportEmail: v })} invalid={!!err("supportEmail")} />
          </Field>
          <Field label="Default Timezone">
            <SelectInput value={draft.general.timezone} options={TIMEZONE_OPTIONS} onChange={(v) => update("general", { timezone: v })} />
          </Field>
          <Field label="Date Format">
            <SelectInput value={draft.general.dateFormat} options={DATE_FORMAT_OPTIONS} onChange={(v) => update("general", { dateFormat: v })} />
          </Field>
          <Field label="Default Language">
            <SelectInput value={draft.general.language} options={LANGUAGE_OPTIONS} onChange={(v) => update("general", { language: v })} />
          </Field>
          <Field label="Maintenance Mode">
            <div>
              <Toggle
                checked={draft.general.maintenance}
                onChange={(v) => update("general", { maintenance: v })}
                label={draft.general.maintenance ? "Enabled" : "Disabled"}
              />
              <p className={cn("mt-1.5 text-[11.5px]", draft.general.maintenance ? "font-medium text-amber-600" : "text-slate-500")}>
                {draft.general.maintenance
                  ? "Learners will see a maintenance page once you save."
                  : "When enabled, platform will be in maintenance mode."}
              </p>
            </div>
          </Field>
        </SettingsCard>

        <SettingsCard icon={<Lock className="h-6 w-6" />} title="Security & Access" subtitle="Manage security policies, access control and data protection.">
          <Field label="Session Timeout">
            <SelectInput value={draft.security.sessionTimeout} options={SESSION_TIMEOUT_OPTIONS} onChange={(v) => update("security", { sessionTimeout: v })} />
          </Field>
          <Field label="Multi-Factor Authentication">
            <Toggle checked={draft.security.mfa} onChange={(v) => update("security", { mfa: v })} label={draft.security.mfa ? "Enforced for all admins" : "Not enforced"} />
          </Field>
          <Field label="Password Policy">
            <SelectInput value={draft.security.passwordPolicy} options={PASSWORD_POLICY_OPTIONS} onChange={(v) => update("security", { passwordPolicy: v })} />
          </Field>
          <Field label="SSO / SAML">
            <div className="flex items-center justify-between gap-2">
              <Toggle checked={draft.security.sso} onChange={(v) => update("security", { sso: v })} label={draft.security.sso ? "Enabled" : "Disabled"} />
              <SoftButton onClick={() => setModal({ kind: "sso" })}>Configure</SoftButton>
            </div>
          </Field>
          <Field label="IP Allowlist" error={err("ipAllowlist")}>
            <TextInput
              inputRef={allowlistRef}
              value={draft.security.ipAllowlist}
              onChange={(v) => update("security", { ipAllowlist: v })}
              placeholder="e.g. 203.0.113.0/24, 198.51.100.0/24"
              invalid={!!err("ipAllowlist")}
            />
          </Field>
          <Field label="Data Retention Period">
            <SelectInput value={draft.security.retention} options={RETENTION_OPTIONS} onChange={(v) => update("security", { retention: v })} />
          </Field>
          <Field label="Admin Approval Required">
            <div>
              <Toggle checked={draft.security.adminApproval} onChange={(v) => update("security", { adminApproval: v })} label={draft.security.adminApproval ? "Enabled" : "Disabled"} />
              <p className="mt-1 text-[11.5px] text-slate-500">
                {draft.security.adminApproval ? "New admin accounts require approval." : "New admin accounts are activated immediately."}
              </p>
            </div>
          </Field>
        </SettingsCard>

        <SettingsCard id="notifications-card" icon={<Bell className="h-6 w-6" />} title="Notification Preferences" subtitle="Configure system notifications and alert preferences.">
          {(
            [
              ["email", "Email Alerts", "Important system alerts and updates"],
              ["inApp", "In-App Alerts", "Notifications within the platform"],
              ["incident", "Incident Notifications", "Critical system incidents and outages"],
              ["billing", "Billing Reminders", "Payment and subscription updates"],
              ["weekly", "Weekly Reports", "Weekly platform summary reports"],
            ] as const
          ).map(([key, label, desc]) => (
            <Field key={key} label={label}>
              <Toggle checked={draft.notifications[key]} onChange={(v) => update("notifications", { [key]: v })} label={desc} muted />
            </Field>
          ))}
          <Field label="Digest Frequency">
            <div>
              <SelectInput value={draft.notifications.digest} options={DIGEST_OPTIONS} onChange={(v) => update("notifications", { digest: v })} />
              <p className="mt-1.5 text-[11.5px] text-slate-500">Summary of non-critical activity</p>
            </div>
          </Field>
          <Link
            href="/platform-admin/settings/notifications"
            className="mt-1 flex items-center justify-between rounded-lg border border-[#dce9fd] bg-[#f5f8ff] px-3 py-2 text-[12.5px] font-semibold text-[#1a5cff] transition-colors hover:bg-[#eaf2ff]"
          >
            <span className="flex items-center gap-2">
              <BellRing className="h-4 w-4" />
              View Notifications &amp; Alerts
            </span>
            <ChevronRight className="h-4 w-4" />
          </Link>
        </SettingsCard>
      </div>

      {/* ROW 2 */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <SettingsCard icon={<Palette className="h-6 w-6" />} title="Branding Defaults" subtitle="Set default branding elements for new organizations.">
          <Field label="Default Logo" alignTop>
            <div>
              <div className="flex items-start gap-2.5">
                <div className="flex h-[66px] min-w-0 flex-1 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white px-3">
                  {draft.branding.logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={draft.branding.logo} alt="Default logo" className="max-h-[54px] max-w-full object-contain" />
                  ) : (
                    <span className="flex items-center gap-2">
                      <ProshikhonCapMark className="h-8 w-8" />
                      <span>
                        <span className="block text-[17px] font-extrabold leading-none" style={{ color: HEX_RE.test(draft.branding.primaryColor) ? "#0f1b3d" : undefined }}>
                          Proshikhon
                        </span>
                        <span className="block whitespace-nowrap text-[9.5px] font-medium" style={{ color: HEX_RE.test(draft.branding.primaryColor) ? draft.branding.primaryColor : "#2563eb" }}>
                          Learn · Grow · Perform
                        </span>
                      </span>
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-1.5">
                  <SoftButton onClick={() => logoInputRef.current?.click()}>Change</SoftButton>
                  <SoftButton
                    onClick={() => {
                      if (!draft.branding.logo) {
                        notify("Already using the default Proshikhon logo.", "info");
                        return;
                      }
                      update("branding", { logo: null });
                    }}
                  >
                    Remove
                  </SoftButton>
                </div>
              </div>
              <p className="mt-1 text-[11px] text-slate-500">Recommended: 400 × 400px, PNG or SVG</p>
              <input
                ref={logoInputRef}
                type="file"
                accept="image/png,image/svg+xml,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  onLogoSelected(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </div>
          </Field>
          <Field label="Primary Color" error={err("primaryColor")}>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => colorInputRef.current?.click()}
                aria-label="Pick primary color"
                className="h-6 w-6 flex-none rounded-full border border-slate-200 shadow-inner"
                style={{ backgroundColor: HEX_RE.test(draft.branding.primaryColor) ? draft.branding.primaryColor : "#ffffff" }}
              />
              <TextInput
                value={draft.branding.primaryColor}
                onChange={(v) => update("branding", { primaryColor: v.startsWith("#") ? v.toUpperCase() : `#${v.toUpperCase()}` })}
                invalid={!!err("primaryColor")}
              />
              <button
                type="button"
                onClick={() => colorInputRef.current?.click()}
                aria-label="Open color picker"
                className="flex h-8 w-8 flex-none items-center justify-center rounded-lg border border-slate-200 hover:bg-slate-50"
              >
                <span className="h-4 w-4 rounded-full bg-[conic-gradient(#ef4444,#f59e0b,#22c55e,#3b82f6,#a855f7,#ef4444)]" />
              </button>
              <input
                ref={colorInputRef}
                type="color"
                value={HEX_RE.test(draft.branding.primaryColor) ? draft.branding.primaryColor : "#2563eb"}
                onChange={(e) => update("branding", { primaryColor: e.target.value.toUpperCase() })}
                className="sr-only"
                tabIndex={-1}
              />
            </div>
          </Field>
          <Field label="Button Style">
            <SelectInput value={draft.branding.buttonStyle} options={BUTTON_STYLE_OPTIONS} onChange={(v) => update("branding", { buttonStyle: v })} />
          </Field>
          <Field label="Default Certificate Footer" error={err("certFooter")}>
            <TextInput value={draft.branding.certFooter} onChange={(v) => update("branding", { certFooter: v })} invalid={!!err("certFooter")} />
          </Field>
          <Field label="Theme Mode">
            <div className="flex flex-wrap items-center gap-4">
              {(["Light", "Dark", "System"] as ThemeMode[]).map((t) => (
                <label key={t} className="flex cursor-pointer items-center gap-1.5 text-[12.5px] text-[#334155]">
                  <input
                    type="radio"
                    name="theme-mode"
                    checked={draft.branding.theme === t}
                    onChange={() => update("branding", { theme: t })}
                    className="h-4 w-4 accent-[#1a5cff]"
                  />
                  {t === "Light" ? "Light (Default)" : t}
                </label>
              ))}
            </div>
          </Field>
          <div className="mt-1 flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-[11.5px] text-slate-500">
            Preview:
            <span
              className={cn(
                "px-3 py-1 text-[11.5px] font-semibold text-white",
                draft.branding.buttonStyle === "Pill" ? "rounded-full" : draft.branding.buttonStyle === "Square" ? "rounded-none" : "rounded-md",
              )}
              style={{ backgroundColor: HEX_RE.test(draft.branding.primaryColor) ? draft.branding.primaryColor : "#2563eb" }}
            >
              Start learning
            </span>
            <span className={cn("rounded px-2 py-0.5", draft.branding.theme === "Dark" ? "bg-slate-800 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200")}>
              {draft.branding.theme} theme
            </span>
          </div>
        </SettingsCard>

        <SettingsCard id="integrations-card" icon={<Link2 className="h-6 w-6" />} title="Integrations & API" subtitle="Manage third-party integrations and API configurations.">
          {integrationRows.map((row) => (
            <div key={row.id} className="grid grid-cols-[112px_minmax(0,1fr)_auto] items-center gap-2 py-[3px]">
              <span className="text-[12.5px] text-[#334155]">{row.label}</span>
              <span className="flex min-w-0 items-center gap-2 text-[12.5px] text-[#334155]">
                {row.id !== "storage" && row.id !== "cdn" && (
                  <span className={cn("h-2 w-2 flex-none rounded-full", row.dot ? "bg-emerald-500" : "bg-slate-300")} />
                )}
                <span className="truncate">{row.status}</span>
              </span>
              <SoftButton onClick={() => setModal({ kind: "integration", id: row.id })}>{row.action}</SoftButton>
            </div>
          ))}
        </SettingsCard>

        <SettingsCard icon={<CreditCard className="h-6 w-6" />} title="Billing & Compliance Snapshot" subtitle="View billing information and compliance status.">
          <BillingRow label="Current Plan" value={plan} action={<SoftButton onClick={() => setModal({ kind: "plan" })}>View Plan</SoftButton>} />
          <BillingRow label="Billing Cycle" value="Annual" />
          <BillingRow
            label="Next Invoice Date"
            value={INVOICES.find((i) => i.status === "Upcoming")?.date ?? "—"}
            action={<SoftButton onClick={() => setModal({ kind: "invoices" })}>View Invoices</SoftButton>}
          />
          <BillingRow
            label="GDPR Compliance"
            value={
              <StatusChip ok={gdprOk} title={gdprOk ? "Retention period meets GDPR minimisation" : "Retention over 3 years — review data minimisation"}>
                {gdprOk ? "Compliant" : "Review needed"}
              </StatusChip>
            }
          />
          <BillingRow
            label="SOC 2 Type II"
            value={
              <StatusChip ok={soc2Ok} title={soc2Ok ? "MFA, strong passwords and retention controls in place" : "Requires MFA, a strong password policy and 1+ year retention"}>
                {soc2Ok ? "Certified" : "At risk"}
              </StatusChip>
            }
          />
          <BillingRow
            label="Data Region Status"
            value={`${activeRegions} active / ${prepRegions} planned`}
            action={<SoftButton onClick={() => setModal({ kind: "regions" })}>Manage</SoftButton>}
          />
        </SettingsCard>
      </div>

      {/* ROW 3 */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)] sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2.5 text-[16px] font-bold text-[#0f1b3d]">
              <Clock3 className="h-5 w-5 text-[#1a5cff]" />
              Recent Configuration Activity
            </h2>
            <button type="button" onClick={() => setModal({ kind: "activity" })} className="text-[12.5px] font-semibold text-[#1a5cff] hover:underline">
              View All
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-[12px]">
              <thead>
                <tr className="bg-[#f8fafc] text-left font-semibold text-[#334155]">
                  <th className="rounded-l-lg px-2.5 py-2">Time</th>
                  <th className="px-2 py-2">User</th>
                  <th className="px-2 py-2">Action</th>
                  <th className="px-2 py-2">Details</th>
                  <th className="w-8 rounded-r-lg px-2 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[#334155]">
                {recent.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-2.5 py-[7px]" suppressHydrationWarning>
                      {relativeTime(a.time, now)}
                    </td>
                    <td className="px-2 py-[7px]">
                      <span className="flex items-center gap-2 whitespace-nowrap">
                        <InitialsAvatar name={a.user} />
                        {a.user}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-2 py-[7px]">{a.action}</td>
                    <td className="px-2 py-[7px]">{a.details}</td>
                    <td className="px-2 py-[7px] text-right">
                      <div className="relative inline-block" data-menu={`act-${a.id}`}>
                        <button
                          type="button"
                          aria-label="Activity actions"
                          onClick={() => setOpenMenu((m) => (m === `act-${a.id}` ? null : `act-${a.id}`))}
                          className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                        {openMenu === `act-${a.id}` && (
                          <div className="absolute right-0 top-7 z-30 w-48 rounded-xl border border-slate-200 bg-white py-1.5 text-left shadow-xl">
                            {[
                              { icon: <Eye className="h-4 w-4" />, label: "View details", run: () => setModal({ kind: "activity-detail", entry: a }) },
                              { icon: <UserRound className="h-4 w-4" />, label: "Show user's changes", run: () => setModal({ kind: "activity", user: a.user }) },
                              { icon: <Copy className="h-4 w-4" />, label: "Copy details", run: () => copyText(`${fmtDateTime(a.time)} — ${a.user}: ${a.action} — ${a.details}`) },
                            ].map((it) => (
                              <button
                                key={it.label}
                                type="button"
                                onClick={() => {
                                  it.run();
                                  setOpenMenu(null);
                                }}
                                className="flex w-full items-center gap-2.5 px-3 py-2 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50 hover:text-[#1a5cff]"
                              >
                                <span className="text-slate-400">{it.icon}</span>
                                {it.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)] sm:p-5">
          <h2 className="flex items-center gap-2.5 text-[16px] font-bold text-[#0f1b3d]">
            <Zap className="h-5 w-5 text-[#1a5cff]" />
            Quick Actions
          </h2>
          <p className="mb-3 ml-[30px] text-[12px] text-slate-500">Common administrative actions.</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <QuickAction
              primary
              icon={<Save className="h-5 w-5" />}
              title="Save Changes"
              subtitle={dirty ? `Apply ${changes.length} unsaved change${changes.length === 1 ? "" : "s"}` : "All changes saved"}
              onClick={saveChanges}
              badge={dirty ? changes.length : undefined}
            />
            <QuickAction icon={<RotateCcw className="h-5 w-5" />} title="Reset to Default" subtitle="Revert to system defaults" onClick={() => setModal({ kind: "reset" })} />
            <QuickAction
              icon={<ShieldCheck className="h-5 w-5" />}
              title="Run Security Check"
              subtitle={lastCheck ? `Last run ${relativeTime(lastCheck, now)}` : "Scan for security issues"}
              onClick={() => {
                setLastCheck(Date.now());
                setModal({ kind: "security-check" });
                log("Ran security check", `${policiesOn} of ${policies.length} policies passed`);
              }}
            />
            <QuickAction icon={<Send className="h-5 w-5" />} title="Test Notifications" subtitle="Send a test notification" onClick={() => setModal({ kind: "test-notification" })} />
          </div>
        </section>
      </div>

      {/* ---------------- MODALS ---------------- */}

      {modal?.kind === "sso" && (
        <SsoModal
          config={draft.security.ssoConfig}
          enabled={draft.security.sso}
          onClose={() => setModal(null)}
          onSave={(cfg, enable) => {
            update("security", { ssoConfig: cfg, sso: enable });
            setModal(null);
            notify("SSO configuration updated — save to apply.", "info");
          }}
        />
      )}

      {modal?.kind === "integration" && (
        <IntegrationModal
          id={modal.id}
          state={integrations}
          onClose={() => setModal(null)}
          onSave={(next, summary) => {
            setIntegrations(next);
            setModal(null);
            if (summary) {
              log("Updated integration", summary);
              notify(summary);
            }
          }}
        />
      )}

      {modal?.kind === "plan" && (
        <Modal title="Subscription Plan" subtitle="Platform-wide plan for Proshikhon" onClose={() => setModal(null)} wide>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {PLAN_OPTIONS.map((p) => (
              <div key={p.name} className={cn("flex flex-col rounded-xl border p-4", p.name === plan ? "border-[#1a5cff] bg-[#f5f8ff] ring-1 ring-[#1a5cff]/20" : "border-slate-200")}>
                <p className="text-sm font-bold text-[#0f1b3d]">{p.name}</p>
                <p className="text-xs text-slate-500">{p.price}</p>
                <p className="mt-1 text-xs font-semibold text-[#1a5cff]">{p.seats}</p>
                <ul className="mt-2 flex-1 space-y-1 text-[11.5px] text-slate-600">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-1.5">
                      <CheckCircle2 className="mt-0.5 h-3 w-3 flex-none text-emerald-500" />
                      {f}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  disabled={p.name === plan}
                  onClick={() => {
                    log("Changed plan", `Subscription plan changed from ${plan} to ${p.name}`);
                    setPlan(p.name);
                    notify(`Plan changed to ${p.name}.`);
                  }}
                  className="mt-3 rounded-lg bg-[#1a5cff] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1450e6] disabled:bg-slate-100 disabled:text-slate-500"
                >
                  {p.name === plan ? "Current plan" : `Switch to ${p.name}`}
                </button>
              </div>
            ))}
          </div>
        </Modal>
      )}

      {modal?.kind === "invoices" && (
        <Modal title="Invoices" subtitle="Annual billing · Enterprise" onClose={() => setModal(null)}>
          <table className="w-full text-[12.5px]">
            <thead>
              <tr className="bg-[#f8fafc] text-left font-semibold text-[#334155]">
                <th className="rounded-l-lg px-2.5 py-2">Invoice</th>
                <th className="px-2 py-2">Date</th>
                <th className="px-2 py-2">Amount</th>
                <th className="px-2 py-2">Status</th>
                <th className="rounded-r-lg px-2 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[#334155]">
              {INVOICES.map((inv) => (
                <tr key={inv.id}>
                  <td className="px-2.5 py-2 font-medium">{inv.id}</td>
                  <td className="px-2 py-2">{inv.date}</td>
                  <td className="px-2 py-2">{inv.amount}</td>
                  <td className="px-2 py-2">
                    <span className={cn("rounded-md px-2 py-0.5 text-[11px] font-semibold", inv.status === "Paid" ? "bg-[#dcfce7] text-[#15803d]" : "bg-[#fff4d6] text-[#b45309]")}>
                      {inv.status}
                    </span>
                  </td>
                  <td className="px-2 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        downloadFile(
                          `${inv.id}.txt`,
                          `Proshikhon — Invoice ${inv.id}\nDate: ${inv.date}\nPlan: ${plan} (Annual)\nAmount: ${inv.amount}\nStatus: ${inv.status}\n`,
                          "text/plain",
                        );
                        notify(`Downloaded ${inv.id}.`);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1a5cff] hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" /> Download
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Modal>
      )}

      {modal?.kind === "regions" && (
        <RegionsModal
          regions={regions}
          onClose={() => setModal(null)}
          onSave={(next, summary) => {
            setRegions(next);
            setModal(null);
            if (summary) {
              log("Updated regions", summary);
              notify(summary);
            }
          }}
        />
      )}

      {modal?.kind === "activity" && (
        <ActivityModal activity={activity} now={now} initialUser={modal.user} onClose={() => setModal(null)} onOpen={(entry) => setModal({ kind: "activity-detail", entry })} />
      )}

      {modal?.kind === "activity-detail" && (
        <Modal title={modal.entry.action} subtitle={`${fmtDateTime(modal.entry.time)} · ${relativeTime(modal.entry.time, now)}`} onClose={() => setModal(null)}>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl bg-slate-50 p-4 text-xs">
            <Detail label="User" value={modal.entry.user} />
            <Detail label="Action" value={modal.entry.action} />
            <div className="col-span-2">
              <Detail label="Details" value={modal.entry.details} />
            </div>
            <Detail label="Entry ID" value={modal.entry.id} />
          </dl>
          <ModalFooter>
            <button type="button" onClick={() => setModal({ kind: "activity", user: modal.entry.user })} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              Show {modal.entry.user}&apos;s changes
            </button>
            <PrimaryButton onClick={() => setModal(null)}>Close</PrimaryButton>
          </ModalFooter>
        </Modal>
      )}

      {modal?.kind === "reset" && (
        <Modal title="Reset to system defaults?" subtitle="This restores general, security, notification and branding settings." onClose={() => setModal(null)}>
          <p className="rounded-xl bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-800">
            {diffSettings(saved, DEFAULT_PLATFORM_SETTINGS).length || changes.length
              ? `${diffSettings(saved, DEFAULT_PLATFORM_SETTINGS).length} saved setting(s) will change${dirty ? ` and ${changes.length} unsaved change(s) will be discarded` : ""}. Integrations, regions and billing are not affected.`
              : "Your settings already match the system defaults."}
          </p>
          <ModalFooter>
            <button type="button" onClick={() => setModal(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              Cancel
            </button>
            <button type="button" onClick={resetToDefault} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700">
              <RotateCcw className="h-3.5 w-3.5" /> Reset settings
            </button>
          </ModalFooter>
        </Modal>
      )}

      {modal?.kind === "security-check" && (
        <Modal title="Security Check" subtitle={`${policiesOn} of ${policies.length} policies passed`} onClose={() => setModal(null)}>
          <div className="mb-3 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className={cn("h-full rounded-full transition-all", policiesOn === policies.length ? "bg-emerald-500" : policiesOn >= 6 ? "bg-[#1a5cff]" : "bg-amber-500")}
              style={{ width: `${(policiesOn / policies.length) * 100}%` }}
            />
          </div>
          <ul className="divide-y divide-slate-100">
            {policies.map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-2">
                {p.pass ? <CheckCircle2 className="h-4 w-4 flex-none text-emerald-500" /> : <XCircle className="h-4 w-4 flex-none text-rose-500" />}
                <span className="flex-1 text-[12.5px] text-[#334155]">{p.label}</span>
                {!p.pass && (
                  <button type="button" onClick={() => applyPolicyFix(p.id)} className="rounded-md bg-[#eef4ff] px-2.5 py-1 text-[11.5px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">
                    {p.hint}
                  </button>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[11.5px] text-slate-500">Fixes update the form — remember to save your changes.</p>
          <ModalFooter>
            <PrimaryButton onClick={() => setModal(null)}>Done</PrimaryButton>
          </ModalFooter>
        </Modal>
      )}

      {modal?.kind === "test-notification" && (
        <TestNotificationModal
          notifications={draft.notifications}
          defaultRecipient={draft.general.supportEmail}
          onClose={() => setModal(null)}
          onSend={(channels, recipient) => {
            setModal(null);
            log("Sent test notification", `Test sent via ${channels.join(" & ")} to ${recipient}`);
            notify(`Test notification sent via ${channels.join(" & ")} to ${recipient}.`);
          }}
        />
      )}

      {toast && (
        <div
          role="status"
          className={cn(
            "fixed bottom-5 right-5 z-[60] flex max-w-sm items-center gap-2.5 rounded-xl px-4 py-3 text-xs font-semibold text-white shadow-lg",
            toast.tone === "error" ? "bg-rose-600" : "bg-[#0f1b3d]",
          )}
        >
          {toast.tone === "error" ? <AlertTriangle className="h-4 w-4 flex-none" /> : <CheckCircle2 className="h-4 w-4 flex-none text-emerald-400" />}
          <span>{toast.text}</span>
        </div>
      )}
    </AppShell>
  );
}

function trendPct(value: number, baseline: number) {
  return baseline > 0 ? Math.round(((value - baseline) / baseline) * 100) : null;
}

/* ------------------------------------------------------------------ */
/* Layout pieces                                                       */
/* ------------------------------------------------------------------ */

function KpiCard({
  label,
  icon,
  iconClass,
  value,
  trend,
  helper,
  sideLines,
  onClick,
}: {
  label: string;
  icon: ReactNode;
  iconClass: string;
  value: number;
  trend?: number | null;
  helper?: string;
  sideLines?: [string, string];
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white px-4 py-4 text-left shadow-[0_1px_3px_rgba(15,27,61,0.04)] transition-all hover:border-[#bfd6fd] hover:shadow-md"
    >
      <span className={cn("flex h-12 w-12 flex-none items-center justify-center rounded-full", iconClass)}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-medium text-[#334155]">{label}</span>
        <span className="mt-1.5 flex items-center gap-4">
          <span className="text-[26px] font-extrabold leading-none text-[#0f1b3d]">{value}</span>
          {sideLines ? (
            <span className="text-[12px] leading-snug text-slate-500">
              {sideLines[0]}
              <br />
              {sideLines[1]}
            </span>
          ) : (
            <span className="text-[12px] leading-snug">
              {trend !== null && trend !== undefined ? (
                <span className={cn("inline-flex items-center gap-0.5 font-semibold", trend >= 0 ? "text-emerald-600" : "text-rose-600")}>
                  {trend >= 0 ? <ArrowUp className="h-3.5 w-3.5 stroke-[2.5]" /> : <ArrowDown className="h-3.5 w-3.5 stroke-[2.5]" />}
                  {trend > 0 ? `+${trend}` : trend}%
                </span>
              ) : null}
              <span className="block text-slate-500">{helper}</span>
            </span>
          )}
        </span>
      </span>
    </button>
  );
}

function SettingsCard({ id, icon, title, subtitle, children }: { id?: string; icon: ReactNode; title: string; subtitle: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)] sm:p-5">
      <div className="mb-4 flex items-start gap-3">
        <span className="mt-0.5 flex-none text-[#1a5cff]">{icon}</span>
        <div>
          <h2 className="text-[16px] font-bold text-[#0f1b3d]">{title}</h2>
          <p className="text-[12px] text-slate-500">{subtitle}</p>
        </div>
      </div>
      <div className="flex flex-col gap-2.5">{children}</div>
    </section>
  );
}

function Field({ label, children, error, alignTop }: { label: string; children: ReactNode; error?: string; alignTop?: boolean }) {
  return (
    <div className={cn("grid grid-cols-[108px_minmax(0,1fr)] gap-2", alignTop ? "items-start" : "items-center")}>
      <span className={cn("text-[12px] leading-tight text-[#334155]", alignTop && "pt-1")}>{label}</span>
      <div className="min-w-0">
        {children}
        {error && <p className="mt-1 text-[11px] font-medium text-rose-600">{error}</p>}
      </div>
    </div>
  );
}

function TextInput({
  value,
  onChange,
  placeholder,
  type = "text",
  invalid,
  inputRef,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  invalid?: boolean;
  inputRef?: React.Ref<HTMLInputElement>;
}) {
  return (
    <input
      ref={inputRef}
      type={type}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        "h-8 w-full rounded-lg border bg-white px-2.5 text-[12.5px] text-[#0f1b3d] placeholder:text-slate-400 focus:outline-none",
        invalid ? "border-rose-400 focus:border-rose-500" : "border-slate-200 focus:border-[#1a5cff]",
      )}
    />
  );
}

function SelectInput({ value, options, onChange }: { value: string; options: readonly string[]; onChange: (v: string) => void }) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-2.5 pr-8 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
    </div>
  );
}

function Toggle({ checked, onChange, label, muted }: { checked: boolean; onChange: (v: boolean) => void; label: string; muted?: boolean }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn("relative h-[22px] w-10 flex-none rounded-full transition-colors", checked ? "bg-[#1a5cff]" : "bg-slate-300")}
      >
        <span className={cn("absolute top-[3px] h-4 w-4 rounded-full bg-white shadow transition-all", checked ? "left-[21px]" : "left-[3px]")} />
      </button>
      <span className={cn("text-[12px] leading-snug", muted ? "text-[11.5px] text-slate-500" : "text-[#334155]")}>{label}</span>
    </label>
  );
}

function SoftButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="h-8 whitespace-nowrap rounded-lg bg-[#eef4ff] px-3 text-[12px] font-semibold text-[#1a5cff] transition-colors hover:bg-[#dfeaff]"
    >
      {children}
    </button>
  );
}

function PrimaryButton({ children, onClick, disabled }: { children: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center gap-1.5 rounded-lg bg-[#1a5cff] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1450e6] disabled:opacity-50"
    >
      {children}
    </button>
  );
}

function BillingRow({ label, value, action }: { label: string; value: ReactNode; action?: ReactNode }) {
  return (
    <div className="grid min-h-[34px] grid-cols-[112px_minmax(0,1fr)_auto] items-center gap-2">
      <span className="text-[12.5px] text-[#334155]">{label}</span>
      <span className="min-w-0 text-[12.5px] text-[#0f1b3d]">{value}</span>
      {action}
    </div>
  );
}

function StatusChip({ ok, title, children }: { ok: boolean; title: string; children: ReactNode }) {
  return (
    <span title={title} className={cn("inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[12px] font-semibold", ok ? "bg-[#dcfce7] text-[#15803d]" : "bg-[#fff4d6] text-[#b45309]")}>
      {ok ? <CheckCircle2 className="h-4 w-4 fill-[#16a34a] text-white" /> : <AlertTriangle className="h-4 w-4" />}
      {children}
    </span>
  );
}

function QuickAction({
  icon,
  title,
  subtitle,
  onClick,
  primary,
  badge,
}: {
  icon: ReactNode;
  title: string;
  subtitle: string;
  onClick: () => void;
  primary?: boolean;
  badge?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "relative flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition-all",
        primary ? "border-[#1a5cff] bg-[#1a5cff] text-white hover:bg-[#1450e6]" : "border-slate-200 bg-white hover:border-[#bfd6fd] hover:bg-[#f8fbff]",
      )}
    >
      <span className={cn("flex-none", primary ? "text-white" : "text-[#1a5cff]")}>{icon}</span>
      <span className="min-w-0">
        <span className={cn("block text-[13px] font-semibold", primary ? "text-white" : "text-[#0f1b3d]")}>{title}</span>
        <span className={cn("block truncate text-[11.5px]", primary ? "text-blue-100" : "text-slate-500")}>{subtitle}</span>
      </span>
      {badge !== undefined && (
        <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-400 px-1 text-[10.5px] font-bold text-[#0f1b3d]">{badge}</span>
      )}
    </button>
  );
}

function InitialsAvatar({ name }: { name: string }) {
  return <span className={cn("flex h-6 w-6 flex-none items-center justify-center rounded-full text-[9.5px] font-bold", avatarTone(name))}>{initials(name)}</span>;
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-slate-400">{label}</dt>
      <dd className="mt-0.5 break-words font-semibold text-[#0f1b3d]">{value}</dd>
    </div>
  );
}

function ModalFooter({ children }: { children: ReactNode }) {
  return <div className="mt-5 flex flex-wrap items-center justify-end gap-2">{children}</div>;
}

function Modal({ title, subtitle, onClose, children, wide }: { title: string; subtitle?: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div role="dialog" aria-modal="true" aria-label={title} className={cn("max-h-[90vh] w-full overflow-y-auto rounded-2xl border border-slate-100 bg-white p-6 shadow-xl", wide ? "max-w-3xl" : "max-w-lg")}>
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#0f1b3d]">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Modals with their own form state                                    */
/* ------------------------------------------------------------------ */

function SsoModal({
  config,
  enabled,
  onClose,
  onSave,
}: {
  config: SecuritySettings["ssoConfig"];
  enabled: boolean;
  onClose: () => void;
  onSave: (cfg: SecuritySettings["ssoConfig"], enable: boolean) => void;
}) {
  const [cfg, setCfg] = useState(config);
  const [on, setOn] = useState(enabled);
  const urlOk = /^https:\/\/\S+$/.test(cfg.ssoUrl) && /^https?:\/\/\S+$/.test(cfg.entityId);
  return (
    <Modal title="SSO / SAML Configuration" subtitle="Identity provider used for admin and learner sign-in" onClose={onClose}>
      <div className="flex flex-col gap-3">
        <Toggle checked={on} onChange={setOn} label={on ? "SSO enabled" : "SSO disabled"} />
        <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
          Identity provider
          <SelectInput value={cfg.provider} options={SSO_PROVIDER_OPTIONS} onChange={(v) => setCfg({ ...cfg, provider: v })} />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
          Entity ID (Audience URI)
          <TextInput value={cfg.entityId} onChange={(v) => setCfg({ ...cfg, entityId: v })} />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
          SSO URL
          <TextInput value={cfg.ssoUrl} onChange={(v) => setCfg({ ...cfg, ssoUrl: v })} invalid={!urlOk} />
        </label>
        {!urlOk && <p className="text-[11px] text-rose-600">Entity ID must be a URL and the SSO URL must start with https://</p>}
      </div>
      <ModalFooter>
        <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
          Cancel
        </button>
        <PrimaryButton disabled={!urlOk} onClick={() => onSave(cfg, on)}>
          Apply
        </PrimaryButton>
      </ModalFooter>
    </Modal>
  );
}

const INTEGRATION_TITLES: Record<IntegrationId, [string, string]> = {
  "api-keys": ["API Keys", "Keys used by external systems to call the Proshikhon API"],
  webhooks: ["Webhooks", "Endpoints that receive platform events"],
  lms: ["LMS Integrations", "Connect external learning systems"],
  storage: ["Storage Provider", "Where course files and uploads are stored"],
  cdn: ["Video / CDN Provider", "Streaming and delivery for video lessons"],
  analytics: ["Analytics Integration", "Product analytics for platform usage"],
};

function IntegrationModal({
  id,
  state,
  onClose,
  onSave,
}: {
  id: IntegrationId;
  state: IntegrationsState;
  onClose: () => void;
  onSave: (next: IntegrationsState, summary: string | null) => void;
}) {
  const [s, setS] = useState<IntegrationsState>(() => clone(state));
  const [keyName, setKeyName] = useState("");
  const [newKey, setNewKey] = useState<string | null>(null);
  const [hookUrl, setHookUrl] = useState("");
  const [title, subtitle] = INTEGRATION_TITLES[id];
  const hookOk = /^https:\/\/\S+\.\S+/.test(hookUrl);

  function summary(): string | null {
    if (JSON.stringify(s) === JSON.stringify(state)) return null;
    switch (id) {
      case "api-keys":
        return `API keys updated (${s.apiKeys.length} active)`;
      case "webhooks":
        return `Webhooks updated (${s.webhooks.filter((w) => w.active).length} active)`;
      case "lms": {
        const on = Object.entries(s.lms).filter(([, v]) => v).map(([k]) => k);
        return `LMS integrations: ${on.length ? on.join(", ") : "none"} connected`;
      }
      case "storage":
        return `Storage provider set to ${s.storage.provider} (${s.storage.region})`;
      case "cdn":
        return `Video/CDN provider set to ${s.cdn}`;
      case "analytics":
        return s.analytics.connected ? `Analytics connected (${s.analytics.provider})` : "Analytics integration disconnected";
    }
  }

  return (
    <Modal title={title} subtitle={subtitle} onClose={onClose}>
      {id === "api-keys" && (
        <div className="flex flex-col gap-3">
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {s.apiKeys.map((k) => (
              <li key={k.id} className="flex items-center gap-3 px-3 py-2.5">
                <span className="min-w-0 flex-1">
                  <span className="block text-[12.5px] font-semibold text-[#0f1b3d]">{k.name}</span>
                  <span className="block font-mono text-[11px] text-slate-500">{k.prefix}•••••••• · created {k.created}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setS({ ...s, apiKeys: s.apiKeys.filter((x) => x.id !== k.id) })}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11.5px] font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Revoke
                </button>
              </li>
            ))}
            {s.apiKeys.length === 0 && <li className="px-3 py-4 text-center text-xs text-slate-500">No active API keys.</li>}
          </ul>
          <div className="flex gap-2">
            <TextInput value={keyName} onChange={setKeyName} placeholder="New key name, e.g. Payroll sync" />
            <PrimaryButton
              disabled={!keyName.trim()}
              onClick={() => {
                const secret = `pk_live_${Array.from({ length: 24 }, () => "abcdef0123456789"[Math.floor(Math.random() * 16)]).join("")}`;
                setS({ ...s, apiKeys: [...s.apiKeys, { id: uid("key"), name: keyName.trim(), prefix: secret.slice(0, 12), created: fmtDate(Date.now()) }] });
                setNewKey(secret);
                setKeyName("");
              }}
            >
              <Plus className="h-3.5 w-3.5" /> Generate
            </PrimaryButton>
          </div>
          {newKey && (
            <div className="rounded-lg bg-emerald-50 p-3 text-[11.5px] text-emerald-800">
              Copy this key now — it won&apos;t be shown again:
              <div className="mt-1 flex items-center gap-2">
                <code className="flex-1 break-all rounded bg-white px-2 py-1 font-mono text-[11px] text-[#0f1b3d]">{newKey}</code>
                <button type="button" onClick={() => navigator.clipboard?.writeText(newKey)} className="rounded-md p-1 hover:bg-emerald-100" aria-label="Copy key">
                  <Copy className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {id === "webhooks" && (
        <div className="flex flex-col gap-3">
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {s.webhooks.map((w) => (
              <li key={w.id} className="flex items-center gap-3 px-3 py-2.5">
                <Toggle
                  checked={w.active}
                  onChange={(v) => setS({ ...s, webhooks: s.webhooks.map((x) => (x.id === w.id ? { ...x, active: v } : x)) })}
                  label=""
                />
                <span className="min-w-0 flex-1 truncate font-mono text-[11.5px] text-[#0f1b3d]">{w.url}</span>
                <button
                  type="button"
                  onClick={() => setS({ ...s, webhooks: s.webhooks.filter((x) => x.id !== w.id) })}
                  aria-label="Delete webhook"
                  className="rounded-md p-1 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
            {s.webhooks.length === 0 && <li className="px-3 py-4 text-center text-xs text-slate-500">No webhook endpoints.</li>}
          </ul>
          <div className="flex gap-2">
            <TextInput value={hookUrl} onChange={setHookUrl} placeholder="https://example.com/webhooks/proshikhon" invalid={!!hookUrl && !hookOk} />
            <PrimaryButton
              disabled={!hookOk}
              onClick={() => {
                setS({ ...s, webhooks: [...s.webhooks, { id: uid("wh"), url: hookUrl.trim(), active: true }] });
                setHookUrl("");
              }}
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </PrimaryButton>
          </div>
        </div>
      )}

      {id === "lms" && (
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
          {LMS_PROVIDERS.map((p) => (
            <li key={p} className="flex items-center justify-between px-3 py-2.5">
              <span className="text-[12.5px] font-medium text-[#0f1b3d]">{p}</span>
              <Toggle checked={!!s.lms[p]} onChange={(v) => setS({ ...s, lms: { ...s.lms, [p]: v } })} label={s.lms[p] ? "Connected" : "Not connected"} muted />
            </li>
          ))}
        </ul>
      )}

      {id === "storage" && (
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
            Provider
            <SelectInput value={s.storage.provider} options={STORAGE_PROVIDERS} onChange={(v) => setS({ ...s, storage: { ...s.storage, provider: v } })} />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
            Region
            <SelectInput value={s.storage.region} options={STORAGE_REGIONS} onChange={(v) => setS({ ...s, storage: { ...s.storage, region: v } })} />
          </label>
        </div>
      )}

      {id === "cdn" && (
        <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
          Provider
          <SelectInput value={s.cdn} options={CDN_PROVIDERS} onChange={(v) => setS({ ...s, cdn: v })} />
        </label>
      )}

      {id === "analytics" && (
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
            Provider
            <SelectInput value={s.analytics.provider} options={ANALYTICS_PROVIDERS} onChange={(v) => setS({ ...s, analytics: { ...s.analytics, provider: v } })} />
          </label>
          <Toggle
            checked={s.analytics.connected}
            onChange={(v) => setS({ ...s, analytics: { ...s.analytics, connected: v } })}
            label={s.analytics.connected ? "Connected" : "Disconnected"}
          />
        </div>
      )}

      <ModalFooter>
        <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
          Cancel
        </button>
        <PrimaryButton onClick={() => onSave(s, summary())}>Save</PrimaryButton>
      </ModalFooter>
    </Modal>
  );
}

function RegionsModal({
  regions,
  onClose,
  onSave,
}: {
  regions: PlatformRegion[];
  onClose: () => void;
  onSave: (next: PlatformRegion[], summary: string | null) => void;
}) {
  const [list, setList] = useState<PlatformRegion[]>(() => clone(regions));
  const unused = AVAILABLE_REGIONS.filter((r) => !list.some((x) => x.name === r));
  const [toAdd, setToAdd] = useState(unused[0] ?? "");

  useEffect(() => {
    if (!unused.includes(toAdd)) setToAdd(unused[0] ?? "");
  }, [unused, toAdd]);

  return (
    <Modal title="Data Regions" subtitle="Where tenant data is hosted" onClose={onClose}>
      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
        {list.map((r) => (
          <li key={r.id} className="flex items-center gap-3 px-3 py-2.5">
            <Globe className="h-4 w-4 flex-none text-[#1a5cff]" />
            <span className="flex-1 text-[12.5px] font-medium text-[#0f1b3d]">{r.name}</span>
            <div className="w-36">
              <SelectInput
                value={r.status}
                options={["Active", "In preparation", "Disabled"]}
                onChange={(v) => setList(list.map((x) => (x.id === r.id ? { ...x, status: v as RegionStatus } : x)))}
              />
            </div>
          </li>
        ))}
      </ul>
      {unused.length > 0 && (
        <div className="mt-3 flex gap-2">
          <div className="flex-1">
            <SelectInput value={toAdd} options={unused} onChange={setToAdd} />
          </div>
          <PrimaryButton
            disabled={!toAdd}
            onClick={() => setList([...list, { id: uid("rg"), name: toAdd, status: "In preparation" }])}
          >
            <Plus className="h-3.5 w-3.5" /> Add region
          </PrimaryButton>
        </div>
      )}
      <ModalFooter>
        <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
          Cancel
        </button>
        <PrimaryButton
          onClick={() => {
            const changed = JSON.stringify(list) !== JSON.stringify(regions);
            const a = list.filter((r) => r.status === "Active").length;
            const p = list.filter((r) => r.status === "In preparation").length;
            onSave(list, changed ? `Data regions updated: ${a} active, ${p} in preparation` : null);
          }}
        >
          Save
        </PrimaryButton>
      </ModalFooter>
    </Modal>
  );
}

function ActivityModal({
  activity,
  now,
  initialUser,
  onClose,
  onOpen,
}: {
  activity: ConfigActivity[];
  now: number;
  initialUser?: string;
  onClose: () => void;
  onOpen: (entry: ConfigActivity) => void;
}) {
  const [user, setUser] = useState(initialUser ?? "All users");
  const [action, setAction] = useState("All actions");
  const [q, setQ] = useState("");
  const users = ["All users", ...Array.from(new Set(activity.map((a) => a.user)))];
  const actions = ["All actions", ...Array.from(new Set(activity.map((a) => a.action)))];
  const rows = activity.filter(
    (a) =>
      (user === "All users" || a.user === user) &&
      (action === "All actions" || a.action === action) &&
      (!q.trim() || `${a.details} ${a.user} ${a.action}`.toLowerCase().includes(q.trim().toLowerCase())),
  );
  return (
    <Modal title="Configuration Activity" subtitle={`${rows.length} of ${activity.length} changes`} onClose={onClose} wide>
      <div className="mb-3 flex flex-wrap gap-2">
        <div className="relative min-w-[180px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search changes..."
            className="h-8 w-full rounded-lg border border-slate-200 pl-8 pr-2 text-[12.5px] focus:border-[#1a5cff] focus:outline-none"
          />
        </div>
        <div className="w-40">
          <SelectInput value={user} options={users} onChange={setUser} />
        </div>
        <div className="w-44">
          <SelectInput value={action} options={actions} onChange={setAction} />
        </div>
        <button
          type="button"
          onClick={() => {
            const lines = rows.map((a) => [fmtDateTime(a.time), a.user, a.action, a.details].map((v) => `"${v.replace(/"/g, '""')}"`).join(","));
            downloadFile("configuration-activity.csv", ["Time,User,Action,Details", ...lines].join("\n"), "text/csv;charset=utf-8");
          }}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Download className="h-3.5 w-3.5" /> Export
        </button>
      </div>
      <div className="max-h-[50vh] overflow-y-auto">
        <table className="w-full text-[12px]">
          <thead className="sticky top-0">
            <tr className="bg-[#f8fafc] text-left font-semibold text-[#334155]">
              <th className="px-2.5 py-2">Time</th>
              <th className="px-2 py-2">User</th>
              <th className="px-2 py-2">Action</th>
              <th className="px-2 py-2">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-[#334155]">
            {rows.map((a) => (
              <tr key={a.id} onClick={() => onOpen(a)} className="cursor-pointer hover:bg-slate-50">
                <td className="whitespace-nowrap px-2.5 py-2" title={fmtDateTime(a.time)}>
                  {relativeTime(a.time, now)}
                </td>
                <td className="whitespace-nowrap px-2 py-2">{a.user}</td>
                <td className="whitespace-nowrap px-2 py-2">{a.action}</td>
                <td className="px-2 py-2">{a.details}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={4} className="py-8 text-center text-xs text-slate-500">
                  No changes match these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Modal>
  );
}

function TestNotificationModal({
  notifications,
  defaultRecipient,
  onClose,
  onSend,
}: {
  notifications: NotificationSettings;
  defaultRecipient: string;
  onClose: () => void;
  onSend: (channels: string[], recipient: string) => void;
}) {
  const available = [
    { id: "Email", enabled: notifications.email },
    { id: "In-App", enabled: notifications.inApp },
  ];
  const [channels, setChannels] = useState<string[]>(available.filter((c) => c.enabled).map((c) => c.id));
  const [recipient, setRecipient] = useState(defaultRecipient);
  const [sending, setSending] = useState(false);
  const recipientOk = EMAIL_RE.test(recipient.trim());
  return (
    <Modal title="Send Test Notification" subtitle="Verify your notification channels are working" onClose={onClose}>
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-2">
          {available.map((c) => (
            <label key={c.id} className={cn("flex items-center gap-2 text-[12.5px]", c.enabled ? "text-[#334155]" : "text-slate-400")}>
              <input
                type="checkbox"
                disabled={!c.enabled}
                checked={channels.includes(c.id)}
                onChange={(e) => setChannels(e.target.checked ? [...channels, c.id] : channels.filter((x) => x !== c.id))}
                className="h-4 w-4 accent-[#1a5cff]"
              />
              {c.id}
              {!c.enabled && <span className="text-[11px]">(disabled in Notification Preferences)</span>}
            </label>
          ))}
        </div>
        <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
          Recipient
          <TextInput value={recipient} onChange={setRecipient} invalid={!recipientOk} />
        </label>
        {channels.length === 0 && <p className="text-[11.5px] text-amber-600">Select at least one enabled channel.</p>}
      </div>
      <ModalFooter>
        <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
          Cancel
        </button>
        <PrimaryButton
          disabled={!channels.length || !recipientOk || sending}
          onClick={() => {
            setSending(true);
            setTimeout(() => onSend(channels, recipient.trim()), 700);
          }}
        >
          <Send className="h-3.5 w-3.5" /> {sending ? "Sending..." : "Send test"}
        </PrimaryButton>
      </ModalFooter>
    </Modal>
  );
}
