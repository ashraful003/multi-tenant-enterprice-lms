"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Award,
  BarChart3,
  BookOpen,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock,
  Globe,
  Info,
  LayoutGrid,
  Mail,
  Megaphone,
  MessageSquare,
  MonitorSmartphone,
  MoreHorizontal,
  Plug,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  TriangleAlert,
  Unplug,
  Users,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ProshikhonCapMark } from "@/components/layout/Logo";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import { Detail, Empty, Footer, MenuItem, ModalShell, PrimaryButton, QuoteHero, Select } from "@/components/org-admin/ui";
import { useSession } from "@/components/providers/SessionProvider";
import { combineStatus, usePlatformCollection } from "@/lib/usePlatformCollection";
import {
  BUTTON_STYLES,
  COMPLIANCE_BASE,
  DATE_FORMATS,
  DEFAULT_SETTINGS,
  EMAIL_TEMPLATES,
  LANGUAGES,
  ORG_NOTIFICATION_RULES,
  PASSWORD_POLICIES,
  REMINDER_FREQUENCIES,
  RETENTION_PERIODS,
  SECURITY_POLICIES_BEFORE,
  SESSION_TIMEOUTS,
  SETTINGS_NOW,
  SSO_PROVIDERS,
  TIME_ZONES,
  accessSecurityScore,
  dataGovernanceScore,
  securityPolicies,
  validIpEntry,
  type ConfigStatus,
  type NotificationIcon,
  type OrgConfigActivity,
  type OrgIntegration,
  type OrgNotificationRule,
  type OrgSettings,
} from "@/lib/data/orgSettings";
import { SectionTabs } from "@/components/org-admin/SectionTabs";
import { cn } from "@/lib/utils";

const FOOTER: [string, string] = ["People develop people. Together.", "Learn · Grow · Perform"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const MAX_LOGO_BYTES = 512 * 1024;
const COMPLIANCE_TARGET = 90;

const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const parseIps = (v: string) => v.split(/[\s,]+/).map((x) => x.trim()).filter(Boolean);

/** UTC offset in minutes of a "(UTC+6:00) Dhaka" label; records are stored in Dhaka time */
function tzOffset(label: string) {
  const m = /UTC([+-])(\d{1,2}):(\d{2})/.exec(label);
  return m ? (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) : 360;
}

/** date + time in the organization's saved date format and time zone */
function fmtDateTime(ms: number, s: Pick<OrgSettings, "dateFormat" | "timeZone">) {
  const d = new Date(ms + (tzOffset(s.timeZone) - 360) * 60_000);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const y = d.getFullYear();
  const date = s.dateFormat.startsWith("28/") ? `${dd}/${mm}/${y}` : s.dateFormat.startsWith("01/") ? `${mm}/${dd}/${y}` : s.dateFormat.startsWith("2025") ? `${y}-${mm}-${dd}` : `${MONTHS[d.getMonth()]} ${dd}, ${y}`;
  const h = d.getHours() % 12 || 12;
  return `${date} ${String(h).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")} ${d.getHours() < 12 ? "AM" : "PM"}`;
}

function ago(ms: number | null) {
  if (ms === null) return "Never";
  const m = Math.max(0, Math.round((SETTINGS_NOW - ms) / 60_000));
  if (m < 1) return "Just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h} hour${h > 1 ? "s" : ""} ago` : `${Math.round(h / 24)} day${h >= 48 ? "s" : ""} ago`;
}

const RULE_ICON: Record<NotificationIcon, ReactNode> = {
  mail: <Mail className="h-4 w-4" />,
  app: <MonitorSmartphone className="h-4 w-4" />,
  shield: <ShieldCheck className="h-4 w-4" />,
  calendar: <CalendarDays className="h-4 w-4" />,
  users: <Users className="h-4 w-4" />,
  chart: <BarChart3 className="h-4 w-4" />,
  award: <Award className="h-4 w-4" />,
  clock: <Clock className="h-4 w-4" />,
  alert: <TriangleAlert className="h-4 w-4" />,
  book: <BookOpen className="h-4 w-4" />,
  megaphone: <Megaphone className="h-4 w-4" />,
  message: <MessageSquare className="h-4 w-4" />,
};

const APP_TILE: Record<string, { bg: string; text: string; label: string }> = {
  "Microsoft 365": { bg: "bg-[#fff1e8]", text: "text-[#ea580c]", label: "M" },
  "Google Workspace": { bg: "bg-[#eef4ff]", text: "text-[#2563eb]", label: "G" },
  Slack: { bg: "bg-[#f5ecff]", text: "text-[#7c3aed]", label: "S" },
  Zoom: { bg: "bg-[#e8f0ff]", text: "text-[#1a5cff]", label: "Z" },
  "LinkedIn Learning": { bg: "bg-[#e6f0fa]", text: "text-[#0a66c2]", label: "in" },
  Salesforce: { bg: "bg-[#e6f6fd]", text: "text-[#0ea5e9]", label: "SF" },
  "Microsoft Teams": { bg: "bg-[#eeeefe]", text: "text-[#4f46e5]", label: "T" },
  Workday: { bg: "bg-[#fff7e6]", text: "text-[#d97706]", label: "W" },
  BambooHR: { bg: "bg-[#ecfdf3]", text: "text-[#16a34a]", label: "B" },
  Okta: { bg: "bg-[#eef2f7]", text: "text-[#0f172a]", label: "O" },
  "Coursera for Business": { bg: "bg-[#e8f0ff]", text: "text-[#1d4ed8]", label: "C" },
};

const STATUS_PILL: Record<ConfigStatus, { cls: string; icon: ReactNode }> = {
  Success: { cls: "border-[#c6efd5] bg-[#eafaf0] text-[#15803d]", icon: <CheckCircle2 className="h-3.5 w-3.5 fill-[#16a34a] text-white" /> },
  Info: { cls: "border-[#cfe0fd] bg-[#eef4ff] text-[#1a5cff]", icon: <Info className="h-3.5 w-3.5 fill-[#1a5cff] text-white" /> },
  Failed: { cls: "border-[#fecdd3] bg-[#fff1f2] text-[#be123c]", icon: <XCircle className="h-3.5 w-3.5 fill-[#e11d48] text-white" /> },
};

type Modal =
  | { kind: "integrations" }
  | { kind: "connect"; id: string }
  | { kind: "integration"; id: string }
  | { kind: "disconnect"; id: string }
  | { kind: "rules" }
  | { kind: "activity" }
  | { kind: "compliance" }
  | { kind: "sso" }
  | { kind: "security"; logged: boolean }
  | { kind: "reset" }
  | null;

export function OrgSettingsScreen() {
  const { user } = useSession();
  const actor = user.name || "HR-L&D Manager";
  const [settingsList, setSettingsList, s1, r1] = usePlatformCollection<OrgSettings>("org.settings");
  const [integrations, setIntegrations, s2, r2] = usePlatformCollection<OrgIntegration>("org.integrations");
  const [rules, setRules, s3, r3] = usePlatformCollection<OrgNotificationRule>("org.notificationRules");
  const [activity, setActivity, s4, r4] = usePlatformCollection<OrgConfigActivity>("org.configActivity");
  const status = combineStatus(s1, s2, s3, s4);

  const saved = settingsList[0] ?? DEFAULT_SETTINGS;
  const [draft, setDraft] = useState<OrgSettings>(saved);
  const [ruleDraft, setRuleDraft] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Partial<Record<keyof OrgSettings, string>>>({});
  const [modal, setModal] = useState<Modal>(null);
  const [menu, setMenu] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; tone: "ok" | "warn" } | null>(null);
  const logoInput = useRef<HTMLInputElement>(null);
  const brandingRef = useRef<HTMLElement>(null);

  // pick up the stored document once it loads (and after a reset)
  const savedJson = JSON.stringify(saved);
  useEffect(() => {
    setDraft(JSON.parse(savedJson) as OrgSettings);
    setErrors({});
  }, [savedJson]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => !(e.target as HTMLElement).closest(`[data-menu="${menu}"]`) && setMenu(null);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  const ruleOn = (r: OrgNotificationRule) => ruleDraft[r.id] ?? r.enabled;
  const changedRules = rules.filter((r) => ruleDraft[r.id] !== undefined && ruleDraft[r.id] !== r.enabled);
  const changedFields = (Object.keys(draft) as (keyof OrgSettings)[]).filter((k) => draft[k] !== saved[k]);
  const dirty = changedFields.length > 0 || changedRules.length > 0;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  /* ---------------- derived from saved records ---------------- */

  const kpi = useMemo(() => {
    const connected = integrations.filter((i) => i.connected).length;
    const prevConnected = integrations.filter((i) => i.prevConnected).length;
    const enabledRules = rules.filter((r) => r.enabled).length;
    const prevRules = rules.filter((r) => r.prevEnabled).length;
    const policies = securityPolicies(saved).filter((p) => p.ok).length;
    return { connected, connectedTrend: connected - prevConnected, enabledRules, rulesTrend: enabledRules - prevRules, policies, policiesTrend: policies - SECURITY_POLICIES_BEFORE };
  }, [integrations, rules, saved]);

  const compliance = useMemo(() => {
    const items = [
      { key: "training", label: "Training Completion", value: COMPLIANCE_BASE.training, color: "#10b981", hint: "Mandatory training completed on time" },
      { key: "policy", label: "Policy Acknowledgment", value: COMPLIANCE_BASE.policy, color: "#2563eb", hint: "Employees who acknowledged current policies" },
      { key: "certs", label: "Required Certifications", value: COMPLIANCE_BASE.certifications, color: "#60a5fa", hint: "Required certificates held and valid" },
      { key: "access", label: "Access & Security", value: accessSecurityScore(saved), color: "#f59e0b", hint: "Password policy, MFA, SSO, session timeout and IP allowlist" },
      { key: "data", label: "Data Governance", value: dataGovernanceScore(saved), color: "#a855f7", hint: `Data retention set to ${saved.dataRetention}` },
    ];
    const overall = Math.round(items.reduce((s, i) => s + i.value, 0) / items.length);
    const below = items.filter((i) => i.value < 85);
    return { items, overall, below, healthy: overall >= COMPLIANCE_TARGET && below.length === 0 };
  }, [saved]);

  const sortedActivity = useMemo(() => [...activity].sort((a, b) => b.at - a.at), [activity]);

  /* ---------------- mutations ---------------- */

  const log = (entries: Omit<OrgConfigActivity, "id" | "at" | "changedBy">[]) => {
    setActivity((list) => {
      let t = Math.max(SETTINGS_NOW, ...list.map((a) => a.at));
      return [...entries.map((e) => ({ ...e, id: uid("ca"), at: (t += 60_000), changedBy: actor })).reverse(), ...list];
    });
  };
  const set = <K extends keyof OrgSettings>(k: K, v: OrgSettings[K]) => {
    setDraft((d) => ({ ...d, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };
  const flash = (text: string, tone: "ok" | "warn" = "ok") => setToast({ text, tone });

  const validate = (d: OrgSettings) => {
    const e: Partial<Record<keyof OrgSettings, string>> = {};
    if (!d.orgName.trim()) e.orgName = "Organization name is required.";
    if (!EMAIL_RE.test(d.supportEmail.trim())) e.supportEmail = "Enter a valid email address.";
    if (!HEX_RE.test(d.primaryColor)) e.primaryColor = "Use a 6-digit hex color, e.g. #2563EB.";
    const bad = parseIps(d.ipAllowlist).filter((x) => !validIpEntry(x));
    if (bad.length) e.ipAllowlist = `Not a valid IP or CIDR: ${bad.slice(0, 3).join(", ")}`;
    if (!d.senderName.trim()) e.senderName = "Sender name is required.";
    if (d.certificateFooter.length > 60) e.certificateFooter = "Keep the footer under 60 characters.";
    if (d.ssoEnabled && (!d.ssoEntityId.trim() || !/^https:\/\//.test(d.ssoUrl.trim()))) e.ssoEnabled = "SSO needs an entity ID and an https sign-in URL — open Configure.";
    return e;
  };

  const save = () => {
    if (!dirty) return flash("Everything is already saved.");
    const e = validate(draft);
    setErrors(e);
    if (Object.keys(e).length) return flash("Fix the highlighted fields before saving.", "warn");
    const next: OrgSettings = { ...draft, orgName: draft.orgName.trim(), supportEmail: draft.supportEmail.trim(), senderName: draft.senderName.trim(), certificateFooter: draft.certificateFooter.trim(), ipAllowlist: parseIps(draft.ipAllowlist).join(", "), primaryColor: draft.primaryColor.toUpperCase() };
    const changed = (k: keyof OrgSettings) => next[k] !== saved[k];
    const entries: Omit<OrgConfigActivity, "id" | "at" | "changedBy">[] = [];
    const ORG: (keyof OrgSettings)[] = ["orgName", "supportEmail", "timeZone", "language", "dateFormat", "reminderFrequency", "autoEnrollment"];
    if (ORG.some(changed)) entries.push({ action: "Updated organization settings", status: "Success", section: "Organization" });
    if (changed("maintenanceMode")) entries.push({ action: next.maintenanceMode ? "Enabled maintenance mode" : "Disabled maintenance mode", status: "Info", section: "System" });
    if (changed("mfaRequired")) entries.push({ action: next.mfaRequired ? "Enabled MFA for all users" : "Disabled MFA requirement", status: next.mfaRequired ? "Success" : "Info", section: "Security" });
    if (["ssoEnabled", "ssoProvider", "ssoEntityId", "ssoUrl"].some((k) => changed(k as keyof OrgSettings))) entries.push({ action: next.ssoEnabled ? "Configured SSO (SAML)" : "Disabled SSO (SAML)", status: next.ssoEnabled ? "Success" : "Info", section: "Security" });
    if (changed("passwordPolicy")) entries.push({ action: `Set password policy to ${next.passwordPolicy.split(" (")[0]}`, status: "Success", section: "Security" });
    if (changed("sessionTimeout")) entries.push({ action: `Changed session timeout to ${next.sessionTimeout}`, status: "Success", section: "Security" });
    if (changed("ipAllowlist")) entries.push({ action: next.ipAllowlist ? `Updated IP allowlist (${parseIps(next.ipAllowlist).length} entries)` : "Cleared IP allowlist", status: "Success", section: "Security" });
    if (changed("dataRetention")) entries.push({ action: "Updated data retention policy", status: "Info", section: "Security" });
    if (changed("logo")) entries.push({ action: next.logo ? "Updated brand logo" : "Restored default logo", status: "Success", section: "Branding" });
    if (["primaryColor", "buttonStyle", "emailTemplate", "senderName", "certificateFooter"].some((k) => changed(k as keyof OrgSettings))) entries.push({ action: "Updated branding & communication", status: "Success", section: "Branding" });
    if (changedRules.length) entries.push({ action: "Updated notification settings", status: "Success", section: "Notifications" });

    setSettingsList([next]);
    if (changedRules.length) setRules((list) => list.map((r) => (ruleDraft[r.id] !== undefined ? { ...r, enabled: ruleDraft[r.id] } : r)));
    setRuleDraft({});
    log(entries);
    flash(`Settings saved — ${entries.length} change${entries.length === 1 ? "" : "s"} applied.`);
  };

  const discard = () => {
    setDraft(saved);
    setRuleDraft({});
    setErrors({});
    flash("Unsaved changes discarded.");
  };

  const resetDefaults = () => {
    setSettingsList([{ ...DEFAULT_SETTINGS, id: saved.id }]);
    setRules((list) => list.map((r) => ({ ...r, enabled: ORG_NOTIFICATION_RULES.find((x) => x.id === r.id)?.enabled ?? r.enabled })));
    setRuleDraft({});
    log([{ action: "Reset settings to system defaults", status: "Info", section: "System" }]);
    setModal(null);
    flash("Settings restored to system defaults.");
  };

  const testNotifications = () => {
    const email = rules.find((r) => r.id === "nr-email");
    const inApp = rules.find((r) => r.id === "nr-inapp");
    if (!email?.enabled && !inApp?.enabled) {
      log([{ action: "Test notification failed — all channels off", status: "Failed", section: "Notifications" }]);
      return flash("Turn on email alerts or in-app notifications first.", "warn");
    }
    const channels = [email?.enabled && `email to ${saved.supportEmail}`, inApp?.enabled && "in-app"].filter(Boolean).join(" and ");
    log([{ action: "Sent test notification", status: "Info", section: "Notifications" }]);
    flash(`Test notification from "${saved.senderName}" sent by ${channels}.`);
  };

  const runSecurityCheck = () => {
    const score = accessSecurityScore(saved);
    log([{ action: `Ran security check — score ${score}/100`, status: score >= COMPLIANCE_TARGET ? "Success" : "Info", section: "System" }]);
    setModal({ kind: "security", logged: true });
  };

  const connect = (id: string) => {
    const app = integrations.find((i) => i.id === id);
    if (!app) return;
    setIntegrations((list) => list.map((i) => (i.id === id ? { ...i, connected: true, lastSync: SETTINGS_NOW } : i)));
    log([{ action: `Connected ${app.name}`, status: "Success", section: "Integrations" }]);
    setModal(null);
    flash(`${app.name} connected.`);
  };
  const disconnect = (id: string) => {
    const app = integrations.find((i) => i.id === id);
    if (!app) return;
    setIntegrations((list) => list.map((i) => (i.id === id ? { ...i, connected: false, lastSync: null } : i)));
    log([{ action: `Disconnected ${app.name}`, status: "Info", section: "Integrations" }]);
    setModal(null);
    flash(`${app.name} disconnected.`);
  };
  const syncNow = (id: string) => {
    const app = integrations.find((i) => i.id === id);
    if (!app) return;
    setIntegrations((list) => list.map((i) => (i.id === id ? { ...i, lastSync: SETTINGS_NOW } : i)));
    log([{ action: `Synced ${app.name}`, status: "Success", section: "Integrations" }]);
    flash(`${app.name} synced.`);
  };

  const onLogo = (file: File | undefined) => {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/svg+xml"].includes(file.type)) return flash("Use a PNG, JPG or SVG file.", "warn");
    if (file.size > MAX_LOGO_BYTES) return flash("Logo must be 512 KB or smaller.", "warn");
    const reader = new FileReader();
    reader.onload = () => set("logo", String(reader.result));
    reader.readAsDataURL(file);
  };

  const shell = (children: ReactNode) => (
    <AppShell screenLabel="Screen 13" sidebarFooter={FOOTER} showHeaderTitle={false} searchPlaceholder="Search for employees, courses, trainers, or anything...">
      {children}
    </AppShell>
  );

  if (status !== "ready") return shell(<PlatformDataState status={status} onRetry={() => { void r1(); void r2(); void r3(); void r4(); }} />);

  const featuredApps = integrations.filter((i) => i.featured);
  const featuredRules = rules.filter((r) => r.featured);
  const ssoErr = errors.ssoEnabled;

  return shell(
    <>
      <QuoteHero
        breadcrumb="Organization Admin / HR-L&D — Screen 13"
        title="Settings"
        description="Configure organization-wide preferences, security, branding, notifications, integrations, and learning defaults."
        stats={[
          { icon: <Building2 className="h-4 w-4" />, label: saved.orgName },
          { icon: <Users className="h-4 w-4" />, label: "860 employees", href: "/employees" },
          { icon: <LayoutGrid className="h-4 w-4" />, label: "12 departments", href: "/departments" },
          { icon: <Globe className="h-4 w-4" />, label: "A more skilled workforce for a brighter tomorrow" },
        ]}
        tagline="Better settings unlock brighter learning journeys."
      />
      <SectionTabs group="settings" />

      {saved.maintenanceMode && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-[12.5px] text-amber-800">
          <TriangleAlert className="h-4 w-4 flex-none" />Maintenance mode is on — learners can&apos;t sign in until you turn it off.
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi icon={<SolidPlug className="h-6 w-6" />} tone="bg-[#e9f1ff] text-[#1d4ed8]" label="Active Integrations" value={String(kpi.connected)} trend={kpi.connectedTrend} sub="vs. previous period" onClick={() => setModal({ kind: "integrations" })} />
        <Kpi icon={<SolidShield className="h-6 w-6" />} tone="bg-[#e2f6ee] text-[#22a06b]" label="Security Policies" value={String(kpi.policies)} trend={kpi.policiesTrend} sub="vs. previous period" onClick={() => setModal({ kind: "security", logged: false })} />
        <Kpi icon={<SolidBell className="h-6 w-6" />} tone="bg-[#e9f1ff] text-[#1d4ed8]" label="Notification Rules" value={String(kpi.enabledRules)} trend={kpi.rulesTrend} sub="vs. previous period" onClick={() => setModal({ kind: "rules" })} />
        <Kpi icon={<SolidPalette className="h-6 w-6" />} tone="bg-[#e9f1ff] text-[#1d4ed8]" label="Custom Branding" value={saved.logo || saved.senderName || saved.certificateFooter ? "Enabled" : "Default"} valueTone={saved.logo || saved.senderName || saved.certificateFooter ? "text-[#1a3aa8]" : "text-slate-500"} sub={saved.logo ? "Your custom logo is live" : "Your brand is active"} onClick={() => brandingRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })} />
        <Kpi icon={<SolidKey className="h-6 w-6" />} tone="bg-[#e9f1ff] text-[#1d4ed8]" label="SSO Status" value={saved.ssoEnabled ? "Active" : "Inactive"} valueTone={saved.ssoEnabled ? "text-[#1fa463]" : "text-slate-500"} sub={saved.ssoEnabled ? "SAML 2.0 configured" : "Password sign-in only"} onClick={() => setModal({ kind: "sso" })} />
        <Kpi icon={compliance.healthy ? <SolidShield className="h-6 w-6" /> : <ShieldAlert className="h-6 w-6" />} tone={compliance.healthy ? "bg-[#e2f6ee] text-[#22a06b]" : "bg-amber-50 text-amber-600"} label="Compliance Status" value={compliance.healthy ? "Healthy" : "At Risk"} valueTone={compliance.healthy ? "text-[#16a34a]" : "text-amber-600"} sub={compliance.healthy ? "All requirements met" : `${compliance.overall}% — below ${COMPLIANCE_TARGET}% target`} onClick={() => setModal({ kind: "compliance" })} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-[repeat(3,minmax(0,1fr))_340px]">
        {/* ORGANIZATION */}
        <Section title="Organization Settings">
          <Row label="Organization Name" error={errors.orgName}><Input value={draft.orgName} onChange={(v) => set("orgName", v)} invalid={!!errors.orgName} /></Row>
          <Row label="Support Email" error={errors.supportEmail}><Input value={draft.supportEmail} onChange={(v) => set("supportEmail", v)} invalid={!!errors.supportEmail} type="email" /></Row>
          <Row label="Time Zone"><FieldSelect value={draft.timeZone} options={TIME_ZONES} onChange={(v) => set("timeZone", v)} label="Time Zone" /></Row>
          <Row label="Default Language"><FieldSelect value={draft.language} options={LANGUAGES} onChange={(v) => set("language", v)} label="Default Language" /></Row>
          <Row label="Date Format"><FieldSelect value={draft.dateFormat} options={DATE_FORMATS} onChange={(v) => set("dateFormat", v)} label="Date Format" /></Row>
          <Row label="Learning Reminder Frequency"><FieldSelect value={draft.reminderFrequency} options={REMINDER_FREQUENCIES} onChange={(v) => set("reminderFrequency", v as OrgSettings["reminderFrequency"])} label="Learning Reminder Frequency" /></Row>
          <ToggleRow label="Auto Enrollment Default" tip="New employees are enrolled into their department's required learning plan." checked={draft.autoEnrollment} onChange={(v) => set("autoEnrollment", v)} help="Automatically enroll new employees in required learning." />
          <ToggleRow label="Maintenance Mode" tip="Only admins can sign in while this is on." checked={draft.maintenanceMode} onChange={(v) => set("maintenanceMode", v)} help="Temporarily restrict access for maintenance." danger />
        </Section>

        {/* SECURITY */}
        <Section title="Security & Access">
          <Row label="Password Policy"><FieldSelect value={draft.passwordPolicy} options={PASSWORD_POLICIES} onChange={(v) => set("passwordPolicy", v as OrgSettings["passwordPolicy"])} label="Password Policy" small /></Row>
          <div className="flex items-start justify-between gap-3 py-1">
            <div className="min-w-0 text-[11.5px] leading-snug"><p className="text-[#1e3a6e]">Multi-Factor Authentication (MFA)</p><p className="text-[#3b6fd8]">Require MFA for all users</p></div>
            <Switch checked={draft.mfaRequired} onChange={(v) => set("mfaRequired", v)} label="Require MFA" />
          </div>
          <div className="pt-1">
            <p className="mb-1.5 text-[11.5px] text-[#1e3a6e]">SSO / SAML</p>
            <div className={cn("flex items-center justify-between gap-2 rounded-lg px-3 py-2", draft.ssoEnabled ? "bg-[#ecfaf1]" : "bg-slate-50", ssoErr && "ring-1 ring-rose-300")}>
              <span className={cn("flex items-center gap-2 text-[12.5px] font-medium", draft.ssoEnabled ? "text-[#15803d]" : "text-slate-500")}><span className={cn("h-2.5 w-2.5 rounded-full", draft.ssoEnabled ? "bg-[#16a34a]" : "bg-slate-400")} />{draft.ssoEnabled ? "Active" : "Inactive"}</span>
              <button type="button" onClick={() => setModal({ kind: "sso" })} className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-[11.5px] font-medium text-[#1e3a6e] hover:border-[#bfd6fd] hover:text-[#1a5cff]">Configure</button>
            </div>
            {ssoErr && <p className="mt-1 text-[10.5px] text-rose-600">{ssoErr}</p>}
          </div>
          <Row label="Session Timeout"><FieldSelect value={draft.sessionTimeout} options={SESSION_TIMEOUTS} onChange={(v) => set("sessionTimeout", v as OrgSettings["sessionTimeout"])} label="Session Timeout" /></Row>
          <Row label="IP Allowlist" top error={errors.ipAllowlist} help="Leave empty to allow all IP addresses.">
            <textarea value={draft.ipAllowlist} onChange={(e) => set("ipAllowlist", e.target.value)} rows={2} placeholder="e.g. 192.168.1.0/24, 203.0.113.0/24" aria-label="IP Allowlist"
              className={cn("w-full resize-y rounded-md border px-2 py-1.5 text-[11.5px] text-[#0f1b3d] placeholder:text-slate-400 focus:border-[#1a5cff] focus:outline-none", errors.ipAllowlist ? "border-rose-300" : "border-slate-200")} />
          </Row>
          <Row label="Data Retention Period" help="Learning data and user records will be retained for this period."><FieldSelect value={draft.dataRetention} options={RETENTION_PERIODS} onChange={(v) => set("dataRetention", v as OrgSettings["dataRetention"])} label="Data Retention Period" /></Row>
        </Section>

        {/* BRANDING */}
        <Section title="Branding & Communication" sectionRef={brandingRef}>
          <p className="text-[11.5px] text-[#1e3a6e]">Organization Logo</p>
          <div className="flex items-center gap-3">
            <div className="flex h-[58px] min-w-0 flex-1 items-center justify-center rounded-lg border border-slate-200 bg-white px-2">
              {draft.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={draft.logo} alt={`${draft.orgName} logo`} className="max-h-[46px] max-w-full object-contain" />
              ) : (
                <span className="flex items-center gap-1.5">
                  <ProshikhonCapMark className="h-7 w-7" />
                  <span className="leading-none"><span className="block text-[15px] font-extrabold text-[#0f2a6b]">Proshikhon</span><span className="block text-[8.5px] text-[#1a5cff]">Learn · Grow · Perform</span></span>
                </span>
              )}
            </div>
            <div className="flex flex-none flex-col items-start gap-1">
              <button type="button" onClick={() => logoInput.current?.click()} className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-[11.5px] font-medium text-[#1e3a6e] hover:border-[#bfd6fd] hover:text-[#1a5cff]">Change Logo</button>
              {draft.logo && <button type="button" onClick={() => set("logo", "")} className="text-[10.5px] text-rose-600 hover:underline">Use default</button>}
              <input ref={logoInput} type="file" accept="image/png,image/jpeg,image/svg+xml" className="hidden" onChange={(e) => { onLogo(e.target.files?.[0]); e.target.value = ""; }} />
            </div>
          </div>
          <p className="-mt-1 text-[10px] text-slate-400">Recommended size: 200 × 60 px · PNG, JPG or SVG · max 512 KB</p>
          <Row label="Primary Brand Color" error={errors.primaryColor}>
            <div className={cn("flex h-8 items-center gap-2 rounded-md border px-1.5", errors.primaryColor ? "border-rose-300" : "border-slate-200")}>
              <input type="color" aria-label="Pick brand color" value={HEX_RE.test(draft.primaryColor) ? draft.primaryColor : "#2563EB"} onChange={(e) => set("primaryColor", e.target.value.toUpperCase())} className="h-6 w-8 flex-none cursor-pointer rounded border-0 bg-transparent p-0" />
              <input value={draft.primaryColor} onChange={(e) => set("primaryColor", e.target.value.trim())} aria-label="Brand color hex" className="min-w-0 flex-1 bg-transparent text-[11.5px] text-[#0f1b3d] focus:outline-none" />
            </div>
          </Row>
          <Row label="Button Style"><FieldSelect value={draft.buttonStyle} options={BUTTON_STYLES} onChange={(v) => set("buttonStyle", v as OrgSettings["buttonStyle"])} label="Button Style" /></Row>
          <Row label="Email Template Style"><FieldSelect value={draft.emailTemplate} options={EMAIL_TEMPLATES} onChange={(v) => set("emailTemplate", v as OrgSettings["emailTemplate"])} label="Email Template Style" small /></Row>
          <Stacked label="Announcement Sender Name" error={errors.senderName}><Input value={draft.senderName} onChange={(v) => set("senderName", v)} invalid={!!errors.senderName} /></Stacked>
          <Stacked label="Certificate Footer Text" error={errors.certificateFooter}><Input value={draft.certificateFooter} onChange={(v) => set("certificateFooter", v)} invalid={!!errors.certificateFooter} /></Stacked>
          <div className="flex items-center gap-2 pt-1 text-[10.5px] text-slate-500">
            Preview
            <span className={cn("px-3 py-1 text-[11px] font-semibold text-white", draft.buttonStyle === "Pill" ? "rounded-full" : draft.buttonStyle === "Square" ? "rounded-none" : "rounded-md")} style={{ background: HEX_RE.test(draft.primaryColor) ? draft.primaryColor : "#2563EB" }}>Enroll now</span>
          </div>
        </Section>

        {/* RIGHT COLUMN */}
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-2 xl:col-span-1">
          <Section title="Organization Compliance Snapshot" titleClass="whitespace-nowrap text-[14px]" action="View Details" onAction={() => setModal({ kind: "compliance" })}>
            <div className="flex items-center gap-3">
              <Ring value={compliance.overall} />
              <ul className="min-w-0 flex-1 space-y-[9px]">
                {compliance.items.map((i) => (
                  <li key={i.key} className="flex items-center justify-between gap-1.5 text-[11px]" title={i.hint}>
                    <span className="flex min-w-0 items-center gap-2 text-[#1e3a6e]"><span className="h-3 w-3 flex-none rounded-full" style={{ background: i.color }} /><span className="truncate">{i.label}</span></span>
                    <span className={cn("font-bold", i.value < 85 ? "text-amber-600" : "text-[#1d40d8]")}>{i.value}%</span>
                  </li>
                ))}
              </ul>
            </div>
          </Section>

          <Section title="Connected Apps & Integrations" action="Manage All" onAction={() => setModal({ kind: "integrations" })}>
            <ul className="-my-1 divide-y divide-slate-100">
              {featuredApps.map((app) => (
                <IntegrationRow key={app.id} app={app} menuOpen={menu === app.id} onMenu={() => setMenu((m) => (m === app.id ? null : app.id))}
                  onConnect={() => setModal({ kind: "connect", id: app.id })} onSync={() => { setMenu(null); syncNow(app.id); }}
                  onDetails={() => { setMenu(null); setModal({ kind: "integration", id: app.id }); }} onDisconnect={() => { setMenu(null); setModal({ kind: "disconnect", id: app.id }); }} />
              ))}
            </ul>
          </Section>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_340px]">
        {/* NOTIFICATIONS */}
        <Section title="Notifications & Alerts" action="View All" onAction={() => setModal({ kind: "rules" })}>
          <ul className="space-y-1.5">
            {featuredRules.map((r) => <RuleRow key={r.id} rule={r} on={ruleOn(r)} pending={ruleDraft[r.id] !== undefined && ruleDraft[r.id] !== r.enabled} onToggle={(v) => setRuleDraft((d) => ({ ...d, [r.id]: v }))} />)}
          </ul>
        </Section>

        {/* ACTIVITY */}
        <Section title="Recent Configuration Activity" action="View All" onAction={() => setModal({ kind: "activity" })}>
          <ActivityTable rows={sortedActivity.slice(0, 5)} settings={saved} />
        </Section>

        {/* QUICK ACTIONS */}
        <Section title="Quick Actions" className="lg:col-span-2 xl:col-span-1">
          <div className="grid grid-cols-2 gap-2.5">
            <QuickTile primary icon={<Save className="h-6 w-6" strokeWidth={2.2} />} title="Save Changes" sub={dirty ? "Apply your settings" : "All changes saved"} onClick={save} badge={dirty} />
            <QuickTile icon={<Send className="h-6 w-6 fill-current" strokeWidth={1.6} />} title="Test Notifications" sub="Send a test email" onClick={testNotifications} />
            <QuickTile icon={<RotateCcw className="h-6 w-6" strokeWidth={2.4} />} title="Reset to Default" sub="Restore system defaults" onClick={() => setModal({ kind: "reset" })} />
            <QuickTile icon={<SolidShield className="h-6 w-6" />} title="Run Security Check" sub="Validate configuration" onClick={runSecurityCheck} />
          </div>
        </Section>
      </div>

      {dirty && (
        <div className="sticky bottom-4 z-40 mx-auto flex w-fit max-w-full flex-wrap items-center gap-3 rounded-xl border border-[#cfe0fd] bg-white px-4 py-2.5 text-[12.5px] shadow-lg">
          <span className="flex items-center gap-2 font-medium text-[#0f2a6b]"><span className="h-2 w-2 rounded-full bg-amber-500" />{changedFields.length + changedRules.length} unsaved change{changedFields.length + changedRules.length === 1 ? "" : "s"}</span>
          <button type="button" onClick={discard} className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-600 hover:bg-slate-50">Discard</button>
          <button type="button" onClick={save} className="inline-flex items-center gap-1.5 rounded-lg bg-[#1a5cff] px-3 py-1.5 font-semibold text-white hover:bg-[#1450e6]"><Save className="h-3.5 w-3.5" />Save Changes</button>
        </div>
      )}

      {/* ---------------- modals ---------------- */}

      {modal?.kind === "integrations" && (
        <IntegrationsModal apps={integrations} onClose={() => setModal(null)} onConnect={(id) => setModal({ kind: "connect", id })} onDisconnect={(id) => setModal({ kind: "disconnect", id })} onSync={syncNow} />
      )}

      {modal?.kind === "connect" && (() => {
        const app = integrations.find((i) => i.id === modal.id);
        if (!app) return null;
        return (
          <ModalShell title={`Connect ${app.name}`} subtitle={app.category} onClose={() => setModal(null)}>
            <p className="text-[12.5px] text-slate-600">{app.description}</p>
            <ul className="mt-3 space-y-1.5 rounded-lg bg-slate-50 px-3 py-2.5 text-[12px] text-slate-600">
              <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 flex-none text-emerald-600" />Read your organization&apos;s user directory</li>
              <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 flex-none text-emerald-600" />Sync learning records every night</li>
              <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 flex-none text-emerald-600" />No passwords are shared with Proshikhon</li>
            </ul>
            <Footer>
              <button type="button" onClick={() => setModal(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
              <PrimaryButton onClick={() => connect(app.id)}><Plug className="h-3.5 w-3.5" />Connect</PrimaryButton>
            </Footer>
          </ModalShell>
        );
      })()}

      {modal?.kind === "integration" && (() => {
        const app = integrations.find((i) => i.id === modal.id);
        if (!app) return null;
        return (
          <ModalShell title={app.name} subtitle={app.category} onClose={() => setModal(null)}>
            <p className="mb-3 text-[12.5px] text-slate-600">{app.description}</p>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <Detail label="Status" value={app.connected ? "Connected" : "Not connected"} />
              <Detail label="Last sync" value={ago(app.lastSync)} />
            </dl>
            <Footer>
              {app.connected && <button type="button" onClick={() => setModal({ kind: "disconnect", id: app.id })} className="rounded-lg border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50">Disconnect</button>}
              {app.connected ? <PrimaryButton onClick={() => { syncNow(app.id); setModal(null); }}><RefreshCw className="h-3.5 w-3.5" />Sync now</PrimaryButton> : <PrimaryButton onClick={() => setModal({ kind: "connect", id: app.id })}><Plug className="h-3.5 w-3.5" />Connect</PrimaryButton>}
            </Footer>
          </ModalShell>
        );
      })()}

      {modal?.kind === "disconnect" && (() => {
        const app = integrations.find((i) => i.id === modal.id);
        if (!app) return null;
        return (
          <ModalShell title={`Disconnect ${app.name}?`} onClose={() => setModal(null)}>
            <p className="text-sm text-slate-600">Syncing stops right away. Data already imported stays in Proshikhon, and you can reconnect at any time.</p>
            <Footer>
              <button type="button" onClick={() => setModal(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
              <button type="button" onClick={() => disconnect(app.id)} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"><Unplug className="h-3.5 w-3.5" />Disconnect</button>
            </Footer>
          </ModalShell>
        );
      })()}

      {modal?.kind === "rules" && (
        <ModalShell title="Notification rules" subtitle={`${rules.filter(ruleOn).length} of ${rules.length} on · changes are saved with Save Changes`} onClose={() => setModal(null)}>
          <ul className="max-h-[55vh] space-y-1.5 overflow-y-auto pr-1">
            {rules.map((r) => <RuleRow key={r.id} rule={r} on={ruleOn(r)} pending={ruleDraft[r.id] !== undefined && ruleDraft[r.id] !== r.enabled} onToggle={(v) => setRuleDraft((d) => ({ ...d, [r.id]: v }))} wide />)}
          </ul>
          <Footer>
            <PrimaryButton onClick={() => setModal(null)}>Done</PrimaryButton>
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "activity" && <ActivityModal rows={sortedActivity} settings={saved} onClose={() => setModal(null)} />}

      {modal?.kind === "compliance" && (
        <ModalShell title="Organization compliance" subtitle={`${compliance.overall}% overall · target ${COMPLIANCE_TARGET}%`} onClose={() => setModal(null)}>
          <ul className="space-y-3">
            {compliance.items.map((i) => (
              <li key={i.key}>
                <div className="mb-1 flex items-center justify-between text-[12.5px]"><span className="font-medium text-[#0f1b3d]">{i.label}</span><span className="font-semibold text-[#0f2a6b]">{i.value}%</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${i.value}%`, background: i.color }} /></div>
                <p className="mt-1 text-[11px] text-slate-500">{i.hint}</p>
              </li>
            ))}
          </ul>
          <SecurityAdvice settings={saved} />
          <Footer>
            <Link href="/compliance" className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Open Compliance</Link>
            <PrimaryButton onClick={() => setModal(null)}>Done</PrimaryButton>
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "security" && (
        <ModalShell title={modal.logged ? "Security check complete" : "Security policies"} subtitle={`Access & Security score ${accessSecurityScore(saved)}/100 · ${kpi.policies} active policies`} onClose={() => setModal(null)}>
          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-100">
            {securityPolicies(saved).map((p) => (
              <li key={p.label} className="flex items-center justify-between px-3 py-2 text-[12.5px]">
                <span className="text-[#0f1b3d]">{p.label}</span>
                {p.ok ? <span className="flex items-center gap-1 font-medium text-emerald-600"><CheckCircle2 className="h-4 w-4" />Active</span> : <span className="flex items-center gap-1 font-medium text-amber-600"><TriangleAlert className="h-4 w-4" />Not set</span>}
              </li>
            ))}
          </ul>
          <SecurityAdvice settings={saved} />
          <Footer>
            {!modal.logged && <button type="button" onClick={runSecurityCheck} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><ShieldCheck className="h-3.5 w-3.5" />Run security check</button>}
            <PrimaryButton onClick={() => setModal(null)}>Done</PrimaryButton>
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "sso" && <SsoModal draft={draft} onClose={() => setModal(null)} onApply={(patch) => { setDraft((d) => ({ ...d, ...patch })); setErrors((e) => ({ ...e, ssoEnabled: undefined })); setModal(null); flash("SSO settings updated — click Save Changes to apply."); }} />}

      {modal?.kind === "reset" && (
        <ModalShell title="Reset settings to default?" onClose={() => setModal(null)}>
          <p className="text-sm text-slate-600">Organization, security, branding and notification settings go back to the system defaults (your custom logo is removed). Integrations and the activity log are kept.</p>
          <Footer>
            <button type="button" onClick={() => setModal(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
            <button type="button" onClick={resetDefaults} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"><RotateCcw className="h-3.5 w-3.5" />Reset to default</button>
          </Footer>
        </ModalShell>
      )}

      {toast && (
        <div role="status" className="fixed bottom-5 right-5 z-[60] flex max-w-sm items-center gap-2.5 rounded-xl bg-[#0f1b3d] px-4 py-3 text-xs font-semibold text-white shadow-lg">
          {toast.tone === "ok" ? <CheckCircle2 className="h-4 w-4 flex-none text-emerald-400" /> : <TriangleAlert className="h-4 w-4 flex-none text-amber-400" />}<span>{toast.text}</span>
        </div>
      )}
    </>,
  );
}

/* ------------------------------------------------------------------ */

function Kpi({ icon, tone, label, value, trend, valueTone, sub, onClick }: { icon: ReactNode; tone: string; label: string; value: string; trend?: number; valueTone?: string; sub: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-2.5 rounded-2xl border border-[#e3ebf8] bg-white px-3 py-3 text-left shadow-[0_2px_8px_rgba(26,92,255,0.05)] transition-all hover:border-[#bfd6fd] hover:shadow-md">
      <span className={cn("flex h-11 w-11 flex-none items-center justify-center rounded-xl", tone)}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block whitespace-nowrap text-[11.5px] font-medium leading-tight text-[#1d3a8a]">{label}</span>
        <span className="mt-1 flex items-center gap-3">
          <span className={cn("font-extrabold leading-none tracking-tight", trend === undefined ? "text-[21px]" : "text-[26px] text-[#1d40d8]", valueTone)}>{value}</span>
          {trend !== undefined && (
            <span className={cn("inline-flex items-center gap-0.5 text-[11px] font-semibold", trend >= 0 ? "text-[#16a34a]" : "text-rose-600")}>
              <svg viewBox="0 0 12 12" className={cn("h-3 w-3", trend < 0 && "rotate-180")} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 10.5V1.8M2.5 5.2 6 1.6l3.5 3.6" /></svg>
              {trend >= 0 ? "+" : "−"}{Math.abs(trend)}
            </span>
          )}
        </span>
        <span className="mt-1.5 block whitespace-nowrap text-[10.5px] leading-tight text-[#3b5998]">{sub}</span>
      </span>
    </button>
  );
}

/* solid icons for the KPI tiles */
const SolidShield = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M12 2.2 4.2 5.1v6.2c0 4.9 3.3 9.2 7.8 10.5 4.5-1.3 7.8-5.6 7.8-10.5V5.1L12 2.2Z" fill="currentColor" />
    <path d="m8.4 12.1 2.5 2.5 4.8-5" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const SolidPalette = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M12 2.2C6.4 2.2 2 6.4 2 11.8c0 5.3 4.4 9.9 9.6 9.9 1.3 0 2.1-.8 2.1-1.9 0-.6-.3-1-.6-1.4-.3-.3-.5-.7-.5-1.2 0-1 .8-1.8 1.8-1.8h2.3c3 0 5.3-2.4 5.3-5.3 0-4.4-4.5-7.9-10-7.9Z" fill="currentColor" />
    <circle cx="6.8" cy="11.6" r="1.6" fill="#fff" /><circle cx="9.2" cy="7.2" r="1.6" fill="#fff" /><circle cx="14.4" cy="6.8" r="1.6" fill="#fff" /><circle cx="17.6" cy="10.4" r="1.6" fill="#fff" />
  </svg>
);
const SolidPlug = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M9 2.5v5M15 2.5v5M12 17v4.8" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M5.5 7.5h13v4.6a5.5 5.5 0 0 1-5.5 5.5h-2a5.5 5.5 0 0 1-5.5-5.5V7.5Z" fill="currentColor" />
  </svg>
);
const SolidBell = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M12 2.5a6.5 6.5 0 0 0-6.5 6.5v3.6L3.8 16a1 1 0 0 0 .9 1.5h14.6a1 1 0 0 0 .9-1.5l-1.7-3.4V9A6.5 6.5 0 0 0 12 2.5Z" fill="currentColor" />
    <path d="M9.5 19.4a2.6 2.6 0 0 0 5 0" fill="currentColor" />
  </svg>
);
const SolidKey = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M15.2 2.2a6.6 6.6 0 0 0-6.3 8.6L2.6 17.1a1 1 0 0 0-.3.7v3a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1.3h1.4a1 1 0 0 0 1-1V17h1.6a1 1 0 0 0 .7-.3l1.1-1.1a6.6 6.6 0 1 0 3.1-13.4Z" fill="currentColor" />
    <circle cx="16.6" cy="7.4" r="1.9" fill="#fff" />
  </svg>
);

function Section({ title, titleClass, action, onAction, children, className, sectionRef }: { title: string; titleClass?: string; action?: string; onAction?: () => void; children: ReactNode; className?: string; sectionRef?: React.Ref<HTMLElement> }) {
  return (
    <section ref={sectionRef} className={cn("min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]", className)}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className={cn("text-[15px] font-bold text-[#0f2a6b]", titleClass)}>{title}</h2>
        {action && <button type="button" onClick={onAction} className="flex-none text-[12px] font-medium text-[#1a5cff] hover:underline">{action}</button>}
      </div>
      <div className="flex flex-col gap-2.5">{children}</div>
    </section>
  );
}

function Row({ label, children, error, help, top }: { label: string; children: ReactNode; error?: string; help?: string; top?: boolean }) {
  return (
    <div className={cn("grid grid-cols-[80px_minmax(0,1fr)] gap-x-2", top ? "items-start" : "items-center")}>
      <span className={cn("text-[11px] leading-tight text-[#1e3a6e]", top && "pt-1.5")}>{label}</span>
      <div className="min-w-0">{children}</div>
      {(error || help) && <p className={cn("col-start-2 mt-1 text-[10.5px] leading-snug", error ? "text-rose-600" : "text-[#3b6fd8]")}>{error ?? help}</p>}
    </div>
  );
}

function Stacked({ label, children, error }: { label: string; children: ReactNode; error?: string }) {
  return (
    <div>
      <p className="mb-1 text-[11.5px] text-[#1e3a6e]">{label}</p>
      {children}
      {error && <p className="mt-1 text-[10.5px] text-rose-600">{error}</p>}
    </div>
  );
}

function Input({ value, onChange, invalid, type = "text" }: { value: string; onChange: (v: string) => void; invalid?: boolean; type?: string }) {
  return <input type={type} value={value} onChange={(e) => onChange(e.target.value)} className={cn("h-8 w-full rounded-md border px-1.5 text-[11px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none", invalid ? "border-rose-300 bg-rose-50/40" : "border-slate-200")} />;
}

function FieldSelect({ value, options, onChange, label, small }: { value: string; options: readonly string[]; onChange: (v: string) => void; label: string; small?: boolean }) {
  return (
    <div className="relative">
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} className={cn("h-8 w-full appearance-none truncate rounded-md border border-slate-200 bg-white pl-2 pr-6 text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none", small ? "text-[10px]" : "text-[11px]")}>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      <ChevronDown className="pointer-events-none absolute right-1.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
    </div>
  );
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={cn("relative h-[22px] w-10 flex-none rounded-full transition-colors", checked ? "bg-[#1a5cff]" : "bg-slate-300")}>
      <span className={cn("absolute top-[3px] h-4 w-4 rounded-full bg-white shadow transition-all", checked ? "left-[21px]" : "left-[3px]")} />
    </button>
  );
}

function ToggleRow({ label, tip, checked, onChange, help, danger }: { label: string; tip: string; checked: boolean; onChange: (v: boolean) => void; help: string; danger?: boolean }) {
  return (
    <div className="pt-1">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[11px] text-[#1e3a6e]">{label}<span title={tip} className="cursor-help text-[#3b6fd8]"><Info className="h-3.5 w-3.5" /></span></span>
        <Switch checked={checked} onChange={onChange} label={label} />
      </div>
      <p className={cn("mt-1 text-[10.5px] leading-snug", danger && checked ? "text-amber-600" : "text-[#3b6fd8]")}>{danger && checked ? "Only admins can sign in after you save." : help}</p>
    </div>
  );
}

/** compliant share drawn blue then green from 12 o'clock; the non-compliant rest stays mint */
function Ring({ value }: { value: number }) {
  const r = 53;
  const c = 2 * Math.PI * r;
  const blue = (value * 0.675 * c) / 100;
  const green = (value * c) / 100 - blue;
  return (
    <div className="relative h-[112px] w-[112px] flex-none">
      <svg viewBox="0 0 130 130" className="h-full w-full -rotate-90" role="img" aria-label={`${value}% compliant`}>
        <circle cx="65" cy="65" r={r} fill="none" stroke="#a7e8d2" strokeWidth="23" />
        <circle cx="65" cy="65" r={r} fill="none" stroke="#2563eb" strokeWidth="23" strokeDasharray={`${blue} ${c}`} />
        <circle cx="65" cy="65" r={r} fill="none" stroke="#14b885" strokeWidth="23" strokeDasharray={`${green} ${c}`} strokeDashoffset={-blue} />
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[23px] font-extrabold leading-none text-[#0f2a6b]">{value}%</span>
        <span className="mt-1 text-[11px] font-medium text-[#1e3a6e]">Compliant</span>
      </div>
    </div>
  );
}

/** simplified app marks for the integrations list; apps without one get a lettered tile */
function BrandMark({ name }: { name: string }): ReactNode {
  switch (name) {
    case "Microsoft 365":
    case "Microsoft Teams":
      return (
        <svg viewBox="0 0 20 20" className="h-5 w-5"><rect x="1" y="1" width="8.4" height="8.4" fill="#f25022" /><rect x="10.6" y="1" width="8.4" height="8.4" fill="#7fba00" /><rect x="1" y="10.6" width="8.4" height="8.4" fill="#00a4ef" /><rect x="10.6" y="10.6" width="8.4" height="8.4" fill="#ffb900" /></svg>
      );
    case "Google Workspace": {
      const c = 2 * Math.PI * 6.4;
      const arc = (color: string, from: number, len: number) => <circle cx="10" cy="10" r="6.4" fill="none" stroke={color} strokeWidth="3.4" strokeDasharray={`${(len / 360) * c} ${c}`} strokeDashoffset={-(from / 360) * c} />;
      return (
        <svg viewBox="0 0 20 20" className="h-5 w-5">
          <g transform="rotate(0 10 10)">{arc("#4285f4", 345, 30)}{arc("#34a853", 15, 115)}{arc("#fbbc05", 130, 60)}{arc("#ea4335", 190, 125)}</g>
          <rect x="10" y="8.4" width="7.4" height="3.2" fill="#4285f4" />
        </svg>
      );
    }
    case "Slack":
      return (
        <svg viewBox="0 0 20 20" className="h-5 w-5">
          <rect x="7.2" y="1.5" width="3" height="8" rx="1.5" fill="#36c5f0" /><rect x="1.5" y="9.8" width="8" height="3" rx="1.5" fill="#e01e5a" />
          <rect x="9.8" y="10.5" width="3" height="8" rx="1.5" fill="#ecb22e" /><rect x="10.5" y="7.2" width="8" height="3" rx="1.5" fill="#2eb67d" />
        </svg>
      );
    case "Zoom":
      return (
        <svg viewBox="0 0 20 20" className="h-5 w-5"><rect width="20" height="20" rx="5" fill="#2d8cff" /><rect x="4" y="6.5" width="8.2" height="7" rx="1.6" fill="#fff" /><path d="m12.8 9.2 3.4-2.2v6l-3.4-2.2Z" fill="#fff" /></svg>
      );
    case "LinkedIn Learning":
      return (
        <svg viewBox="0 0 20 20" className="h-5 w-5"><rect width="20" height="20" rx="3.5" fill="#0a66c2" /><text x="10" y="14.6" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#fff" fontFamily="Arial, sans-serif">in</text></svg>
      );
    case "Salesforce":
      return (
        <svg viewBox="0 0 20 20" className="h-5 w-5"><rect width="20" height="20" rx="3.5" fill="#1798c1" /><path d="M4 10h12M4 10l2.6-2.6M4 10l2.6 2.6M16 10l-2.6-2.6M16 10l-2.6 2.6" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" fill="none" /></svg>
      );
    default: {
      const t = APP_TILE[name] ?? { bg: "bg-slate-100", text: "text-slate-600", label: name[0] };
      return <span className={cn("flex h-5 w-5 items-center justify-center rounded text-[9px] font-extrabold", t.bg, t.text)}>{t.label}</span>;
    }
  }
}

function AppTile({ name }: { name: string }) {
  return <span className="flex h-6 w-6 flex-none items-center justify-center">{BrandMark({ name })}</span>;
}

function IntegrationRow({ app, menuOpen, onMenu, onConnect, onSync, onDetails, onDisconnect }: { app: OrgIntegration; menuOpen: boolean; onMenu: () => void; onConnect: () => void; onSync: () => void; onDetails: () => void; onDisconnect: () => void }) {
  return (
    <li className="flex items-center gap-2 py-[7px]">
      <AppTile name={app.name} />
      <button type="button" onClick={onDetails} className="min-w-0 flex-1 truncate text-left text-[12px] text-[#1e3a6e] hover:text-[#1a5cff]">{app.name}</button>
      <span className={cn("flex w-[88px] flex-none items-center gap-1.5 whitespace-nowrap text-[11px]", app.connected ? "text-[#15803d]" : "text-[#64748b]")}><span className={cn("h-2.5 w-2.5 rounded-full", app.connected ? "bg-[#10b981]" : "bg-[#7c8aa5]")} />{app.connected ? "Connected" : "Not Connected"}</span>
      <span className="w-[44px] flex-none text-right">
        {app.connected ? (
          <span className="relative inline-block" data-menu={app.id}>
            <button type="button" aria-label={`Options for ${app.name}`} onClick={onMenu} className="rounded-md p-0.5 text-[#1a5cff] hover:bg-[#eef4ff]"><MoreHorizontal className="h-5 w-5" strokeWidth={2.6} /></button>
            {menuOpen && (
              <div role="menu" className="absolute right-0 top-7 z-30 w-40 overflow-hidden rounded-xl border border-slate-100 bg-white py-1 text-left shadow-lg">
                <MenuItem icon={<RefreshCw className="h-4 w-4" />} onClick={onSync}>Sync now</MenuItem>
                <MenuItem icon={<Info className="h-4 w-4" />} onClick={onDetails}>Details</MenuItem>
                <MenuItem danger icon={<Unplug className="h-4 w-4" />} onClick={onDisconnect}>Disconnect</MenuItem>
              </div>
            )}
          </span>
        ) : (
          <button type="button" onClick={onConnect} className="text-[11px] font-semibold text-[#1a5cff] underline underline-offset-2 hover:text-[#1450e6]">Connect</button>
        )}
      </span>
    </li>
  );
}

function RuleRow({ rule, on, pending, onToggle, wide }: { rule: OrgNotificationRule; on: boolean; pending: boolean; onToggle: (v: boolean) => void; wide?: boolean }) {
  return (
    <li className={cn("grid items-center gap-x-3", wide ? "grid-cols-[22px_minmax(0,1fr)_40px]" : "grid-cols-[22px_minmax(0,140px)_40px_minmax(0,1fr)]")}>
      <span className="flex h-[22px] w-[22px] items-center justify-center rounded-md bg-[#eef4ff] text-[#1a5cff]">{RULE_ICON[rule.icon]}</span>
      <span className="min-w-0 truncate text-[11.5px] text-[#0f2a6b]">
        {rule.name}{pending && <span className="ml-1.5 rounded bg-amber-50 px-1 text-[9.5px] font-semibold text-amber-600">unsaved</span>}
        {wide && <span className="block truncate text-[10.5px] text-[#3b6fd8]">{rule.description}</span>}
      </span>
      <Switch checked={on} onChange={onToggle} label={rule.name} />
      {!wide && <span className="line-clamp-2 min-w-0 text-[10.5px] leading-tight text-[#3b6fd8]">{rule.description}</span>}
    </li>
  );
}

function ActivityTable({ rows, settings }: { rows: OrgConfigActivity[]; settings: OrgSettings }) {
  if (!rows.length) return <Empty>No configuration changes match.</Empty>;
  return (
    <div className="overflow-x-auto rounded-lg border border-[#e3eaf5]">
      <table className="w-full min-w-[480px] text-[11.5px] [&_td:last-child]:border-r-0 [&_td]:border-r [&_td]:border-[#e8eef7] [&_th:last-child]:border-r-0 [&_th]:border-r [&_th]:border-[#dfe7f3]">
        <thead><tr className="whitespace-nowrap bg-[#eef4ff] text-left text-[11px] font-semibold text-[#0f2a6b]"><th className="px-2 py-2">Date &amp; Time</th><th className="px-2 py-2">Action</th><th className="px-2 py-2">Changed By</th><th className="px-2 py-2">Status</th></tr></thead>
        <tbody className="divide-y divide-[#e8eef7] text-[#1e3a6e]">
          {rows.map((a) => (
            <tr key={a.id} className="hover:bg-[#f8fbff]">
              <td className="whitespace-nowrap px-2 py-2">{fmtDateTime(a.at, settings)}</td>
              <td className="px-2 py-2 leading-snug">{a.action}</td>
              <td className="whitespace-nowrap px-2 py-2">{a.changedBy}</td>
              <td className="px-2 py-2"><span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-1.5 py-0.5 text-[10.5px] font-medium", STATUS_PILL[a.status].cls)}>{STATUS_PILL[a.status].icon}{a.status}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function QuickTile({ icon, title, sub, onClick, primary, badge }: { icon: ReactNode; title: string; sub: string; onClick: () => void; primary?: boolean; badge?: boolean }) {
  return (
    <button type="button" onClick={onClick} className={cn("relative flex min-h-[62px] items-center gap-3 rounded-xl border px-3 py-3 text-left transition", primary ? "border-[#1a5cff] bg-[#1a5cff] text-white shadow-[0_4px_12px_rgba(26,92,255,0.25)] hover:bg-[#1450e6]" : "border-[#dbe6fb] bg-[#f5f8ff] text-[#0f2a6b] hover:border-[#bfd6fd] hover:bg-[#edf3ff]")}>
      <span className={cn("flex-none", primary ? "text-white" : "text-[#1d4ed8]")}>{icon}</span>
      <span className="min-w-0 leading-tight">
        <span className="block text-[12.5px] font-semibold">{title}</span>
        <span className={cn("mt-0.5 block text-[10.5px]", primary ? "text-white/90" : "text-[#3b5998]")}>{sub}</span>
      </span>
      {badge && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-amber-400" />}
    </button>
  );
}

function SecurityAdvice({ settings }: { settings: OrgSettings }) {
  const tips = [
    !settings.passwordPolicy.startsWith("Strong") && "Switch the password policy to Strong (+" + (settings.passwordPolicy.startsWith("Medium") ? 10 : 20) + ").",
    !settings.mfaRequired && "Require MFA for all users (+25).",
    !settings.ssoEnabled && "Turn on SSO / SAML (+20).",
    (settings.sessionTimeout === "60 minutes" || settings.sessionTimeout === "4 hours") && "Shorten the session timeout to 30 minutes.",
    !settings.ipAllowlist.trim() && "Add an IP allowlist for office networks (+10).",
    settings.dataRetention === "Forever" && "Set a data retention period to improve data governance.",
  ].filter(Boolean) as string[];
  if (!tips.length) return <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">Every recommended control is in place.</p>;
  return (
    <div className="mt-3 rounded-lg bg-[#f5f8ff] px-3 py-2.5">
      <p className="mb-1 text-[12px] font-semibold text-[#0f2a6b]">Recommendations</p>
      <ul className="list-disc space-y-0.5 pl-4 text-[11.5px] text-slate-600">{tips.map((t) => <li key={t}>{t}</li>)}</ul>
    </div>
  );
}

function IntegrationsModal({ apps, onClose, onConnect, onDisconnect, onSync }: { apps: OrgIntegration[]; onClose: () => void; onConnect: (id: string) => void; onDisconnect: (id: string) => void; onSync: (id: string) => void }) {
  const [q, setQ] = useState("");
  const [state, setState] = useState("All statuses");
  const [category, setCategory] = useState("All categories");
  const categories = ["All categories", ...Array.from(new Set(apps.map((a) => a.category)))];
  const rows = apps.filter((a) => (state === "All statuses" || (state === "Connected") === a.connected) && (category === "All categories" || a.category === category) && (!q.trim() || `${a.name} ${a.description}`.toLowerCase().includes(q.trim().toLowerCase())));
  return (
    <ModalShell title="Connected apps & integrations" subtitle={`${apps.filter((a) => a.connected).length} of ${apps.length} connected`} onClose={onClose}>
      <div className="mb-3 flex flex-wrap gap-2">
        <div className="relative min-w-[140px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a5cff]" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search apps..." className="h-9 w-full rounded-lg border border-slate-200 pl-8 pr-2 text-[12.5px] focus:border-[#1a5cff] focus:outline-none" />
        </div>
        <Select value={state} onChange={setState} options={["All statuses", "Connected", "Not connected"]} label="Status" className="w-[130px]" />
        <Select value={category} onChange={setCategory} options={categories} label="Category" className="w-[140px]" />
      </div>
      <ul className="max-h-[50vh] divide-y divide-slate-100 overflow-y-auto">
        {rows.map((a) => (
          <li key={a.id} className="flex items-center gap-3 py-2">
            <AppTile name={a.name} />
            <span className="min-w-0 flex-1 leading-snug"><span className="block text-[12.5px] font-semibold text-[#0f2a6b]">{a.name}</span><span className="block truncate text-[11px] text-slate-500">{a.category} · {a.connected ? `synced ${ago(a.lastSync)}` : "not connected"}</span></span>
            {a.connected ? (
              <>
                <button type="button" onClick={() => onSync(a.id)} aria-label={`Sync ${a.name}`} className="rounded-md p-1.5 text-[#1a5cff] hover:bg-[#eef4ff]"><RefreshCw className="h-3.5 w-3.5" /></button>
                <button type="button" onClick={() => onDisconnect(a.id)} className="rounded-md border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:border-rose-200 hover:text-rose-600">Disconnect</button>
              </>
            ) : <button type="button" onClick={() => onConnect(a.id)} className="rounded-md bg-[#eef4ff] px-2.5 py-1 text-[11px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Connect</button>}
          </li>
        ))}
        {!rows.length && <Empty>No apps match these filters.</Empty>}
      </ul>
    </ModalShell>
  );
}

function ActivityModal({ rows, settings, onClose }: { rows: OrgConfigActivity[]; settings: OrgSettings; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [state, setState] = useState("All statuses");
  const [section, setSection] = useState("All sections");
  const filtered = rows.filter((a) => (state === "All statuses" || a.status === state) && (section === "All sections" || a.section === section) && (!q.trim() || `${a.action} ${a.changedBy}`.toLowerCase().includes(q.trim().toLowerCase())));
  return (
    <ModalShell title="Configuration activity" subtitle={`${filtered.length} of ${rows.length} changes`} onClose={onClose}>
      <div className="mb-3 flex flex-wrap gap-2">
        <div className="relative min-w-[140px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a5cff]" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search action or person..." className="h-9 w-full rounded-lg border border-slate-200 pl-8 pr-2 text-[12.5px] focus:border-[#1a5cff] focus:outline-none" />
        </div>
        <Select value={state} onChange={setState} options={["All statuses", "Success", "Info", "Failed"]} label="Status" className="w-[118px]" />
        <Select value={section} onChange={setSection} options={["All sections", "Organization", "Security", "Branding", "Notifications", "Integrations", "System"]} label="Section" className="w-[130px]" />
      </div>
      <div className="max-h-[55vh] overflow-y-auto"><ActivityTable rows={filtered} settings={settings} /></div>
    </ModalShell>
  );
}

function SsoModal({ draft, onClose, onApply }: { draft: OrgSettings; onClose: () => void; onApply: (patch: Pick<OrgSettings, "ssoEnabled" | "ssoProvider" | "ssoEntityId" | "ssoUrl">) => void }) {
  const [enabled, setEnabled] = useState(draft.ssoEnabled);
  const [provider, setProvider] = useState(draft.ssoProvider);
  const [entityId, setEntityId] = useState(draft.ssoEntityId);
  const [url, setUrl] = useState(draft.ssoUrl);
  const [error, setError] = useState<string | null>(null);
  const input = "h-9 w-full rounded-lg border border-slate-200 px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none";
  return (
    <ModalShell title="Configure SSO / SAML" subtitle="Let employees sign in with your identity provider" onClose={onClose}>
      <div className="flex flex-col gap-3 text-xs font-medium text-slate-600">
        <label className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2"><span className="text-[12.5px] text-[#0f1b3d]">Enable SSO for {draft.orgName}</span><Switch checked={enabled} onChange={setEnabled} label="Enable SSO" /></label>
        <label className="flex flex-col gap-1">Identity provider<select value={provider} onChange={(e) => setProvider(e.target.value)} className={input}>{SSO_PROVIDERS.map((p) => <option key={p}>{p}</option>)}</select></label>
        <label className="flex flex-col gap-1">Entity ID (issuer)<input value={entityId} onChange={(e) => setEntityId(e.target.value)} className={input} placeholder="https://sts.example.com/your-tenant/" /></label>
        <label className="flex flex-col gap-1">Sign-in URL<input value={url} onChange={(e) => setUrl(e.target.value)} className={input} placeholder="https://login.example.com/saml2" /></label>
        {error && <p className="text-[11.5px] text-rose-600">{error}</p>}
      </div>
      <Footer>
        <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
        <PrimaryButton onClick={() => {
          if (enabled && !entityId.trim()) return setError("Enter the entity ID from your identity provider.");
          if (enabled && !/^https:\/\/\S+$/.test(url.trim())) return setError("The sign-in URL must start with https://");
          onApply({ ssoEnabled: enabled, ssoProvider: provider, ssoEntityId: entityId.trim(), ssoUrl: url.trim() });
        }}>Apply</PrimaryButton>
      </Footer>
    </ModalShell>
  );
}
