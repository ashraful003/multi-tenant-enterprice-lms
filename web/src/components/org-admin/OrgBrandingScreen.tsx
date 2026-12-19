"use client";
/* eslint-disable @next/next/no-img-element -- previews show uploaded data-URL images, which next/image cannot optimize */

import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Eye,
  FileText,
  Image as ImageIcon,
  Layers,
  Mail,
  MoreHorizontal,
  Palette,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Save,
  Settings,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  Users,
  X,
  Zap,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import { Empty, Footer, MenuItem, ModalShell, PrimaryButton, QuoteHero } from "@/components/org-admin/ui";
import { AMark, CompanyLogo, DEFAULT_COVER, HexMark, SignatureText, isHex, pickFile, readImage } from "@/components/org-admin/brand";
import { useSession } from "@/components/providers/SessionProvider";
import { combineStatus, usePlatformCollection } from "@/lib/usePlatformCollection";
import {
  BRAND_NOW,
  BUTTON_SHAPES,
  DAY_MS,
  DEFAULT_BRAND,
  EMAIL_HEADER_STYLES,
  EMAIL_TEMPLATES,
  FONT_FAMILIES,
  HOUR_MS,
  ICON_STYLES,
  type AssetKind,
  type BrandAsset,
  type BrandContact,
  type BrandItem,
  type BrandSettings,
  type BrandTemplate,
  type BrandTheme,
  type BrandUpdate,
  type TemplateKind,
  type ThemeStatus,
} from "@/lib/data/orgBranding";
import type { OrgProfile, OrgProfileUpdate } from "@/lib/data/orgProfile";
import { SectionTabs } from "@/components/org-admin/SectionTabs";
import { cn } from "@/lib/utils";

const FOOTER: [string, string] = ["People develop people. Together.", "Learn · Grow · Perform"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH_AGO = BRAND_NOW - 30 * DAY_MS;
const TABS = ["Login Page", "Course Card", "Certificate", "Email Header"] as const;
type Tab = (typeof TABS)[number];
const STATUS_PILL: Record<ThemeStatus, string> = { Active: "bg-[#e8f8ee] text-[#16a34a]", Draft: "bg-[#fff3d6] text-[#c2410c]", Archived: "bg-[#ffe4e6] text-[#e11d48]" };
const UPLOAD_RULES: Partial<Record<AssetKind, { maxW: number; maxH: number; types: string[] }>> = {
  logo: { maxW: 800, maxH: 240, types: ["image/png", "image/jpeg", "image/svg+xml"] },
  favicon: { maxW: 128, maxH: 128, types: ["image/png", "image/x-icon", "image/vnd.microsoft.icon"] },
  cover: { maxW: 1920, maxH: 600, types: ["image/png", "image/jpeg"] },
  signature: { maxW: 600, maxH: 200, types: ["image/png"] },
};

const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const fmtDate = (ms: number) => { const d = new Date(ms); return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`; };
const pct = (now: number, prev: number) => (prev ? Math.round(((now - prev) / prev) * 100) : 0);
const radius = (s: string) => (s === "Pill" ? "999px" : s === "Square" ? "3px" : "8px");
const font = (f: string) => `${f.replace(" (Default)", "")}, Inter, system-ui, sans-serif`;
function ago(ms: number) {
  const a = Math.max(0, BRAND_NOW - ms);
  if (a < HOUR_MS) return "Just now";
  if (a < DAY_MS) return `${Math.floor(a / HOUR_MS)} hour${a >= 2 * HOUR_MS ? "s" : ""} ago`;
  const d = Math.floor(a / DAY_MS);
  return `${d} day${d > 1 ? "s" : ""} ago`;
}

type Identity = Pick<BrandSettings, "tagline" | "primaryColor" | "secondaryColor" | "accentColor" | "fontFamily" | "buttonStyle" | "iconStyle"> & { orgName: string };
type CertEmail = Pick<BrandSettings, "certificateFooter" | "signatureName" | "emailHeaderStyle" | "emailSenderName" | "emailTemplate">;
type Modal =
  | { kind: "preview"; themeId?: string }
  | { kind: "pickTheme" }
  | { kind: "theme"; id?: string; copyFrom?: string }
  | { kind: "deleteTheme"; id: string }
  | { kind: "assets" }
  | { kind: "templates"; filter?: TemplateKind | "all" }
  | { kind: "compliance" }
  | { kind: "updates" }
  | { kind: "contact"; id: string }
  | { kind: "reset" }
  | { kind: "themes" }
  | null;

export function OrgBrandingScreen() {
  const { user } = useSession();
  const actor = user.name || "HR-L&D Manager";
  const [brands, setBrands, s1, re1] = usePlatformCollection<BrandSettings>("org.brandSettings");
  const [assets, setAssets, s2, re2] = usePlatformCollection<BrandAsset>("org.brandAssets");
  const [templates, setTemplates, s3, re3] = usePlatformCollection<BrandTemplate>("org.brandTemplates");
  const [themes, setThemes, s4, re4] = usePlatformCollection<BrandTheme>("org.brandThemes");
  const [items, setItems, s5, re5] = usePlatformCollection<BrandItem>("org.brandItems");
  const [updates, setUpdates, s6, re6] = usePlatformCollection<BrandUpdate>("org.brandUpdates");
  const [contacts, setContacts, s7, re7] = usePlatformCollection<BrandContact>("org.brandContacts");
  const [profiles, setProfiles, s8, re8] = usePlatformCollection<OrgProfile>("org.profile");
  const [, setProfileUpdates, s9, re9] = usePlatformCollection<OrgProfileUpdate>("org.profileUpdates");
  const status = combineStatus(s1, s2, s3, s4, s5, s6, s7, s8, s9);

  const [identity, setIdentity] = useState<Identity | null>(null); // draft while editing
  const [certEmail, setCertEmail] = useState<CertEmail | null>(null);
  const [editAssets, setEditAssets] = useState(false);
  const [tab, setTab] = useState<Tab>("Login Page");
  const [menu, setMenu] = useState<string | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [toast, setToast] = useState<{ text: string; error?: boolean } | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3800);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => !(e.target as HTMLElement).closest(`[data-menu="${menu}"]`) && setMenu(null);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  const brand = brands[0];
  const profile = profiles[0];
  const asset = (k: AssetKind) => assets.find((a) => a.kind === k);
  const defaultTheme = themes.find((t) => t.isDefault);

  const kpi = useMemo(() => {
    const themeStatus = new Map(themes.map((t) => [t.id, t.status]));
    const ok = (id: string) => themeStatus.get(id) === "Active";
    const custom = templates.length;
    const customThen = templates.filter((t) => t.createdAt <= MONTH_AGO).length;
    const kind = (k: TemplateKind, t = Infinity) => templates.filter((x) => x.kind === k && x.createdAt <= t).length;
    return {
      activeThemes: themes.filter((t) => t.isDefault).length,
      assets: assets.length, assetsThen: assets.filter((a) => a.createdAt <= MONTH_AGO).length,
      custom, customThen,
      cert: kind("certificate"), certThen: kind("certificate", MONTH_AGO),
      email: kind("email"), emailThen: kind("email", MONTH_AGO),
      compliance: items.length ? Math.round((items.filter((i) => ok(i.themeId)).length / items.length) * 100) : 0,
      complianceThen: items.length ? Math.round((items.filter((i) => ok(i.prevThemeId)).length / items.length) * 100) : 0,
    };
  }, [themes, templates, assets, items]);

  /* ---------------- mutations ---------------- */

  const stamp = () => Math.max(BRAND_NOW, ...updates.map((u) => u.at)) + 60_000;
  const log = (title: string, kind: BrandUpdate["kind"]) => setUpdates((l) => [{ id: uid("bu"), title, by: actor, kind, at: stamp() }, ...l]);
  const logProfile = (detail: string) => setProfileUpdates((l) => [{ id: uid("pu"), title: "Brand assets updated", detail, kind: "brand", at: stamp() }, ...l]);
  const saveIdentity = (d: Identity) => {
    if (!d.orgName.trim() || !d.tagline.trim() || ![d.primaryColor, d.secondaryColor, d.accentColor].every(isHex)) { setToast({ text: "Check the brand identity fields — names can't be empty and colors must be #RRGGBB.", error: true }); return false; }
    const colorsChanged = [d.primaryColor, d.secondaryColor, d.accentColor].some((c, i) => c.toUpperCase() !== [brand.primaryColor, brand.secondaryColor, brand.accentColor][i].toUpperCase());
    const t = stamp();
    const { orgName, ...rest } = d;
    setBrands((l) => l.map((b) => ({ ...b, ...rest, primaryColor: rest.primaryColor.toUpperCase(), secondaryColor: rest.secondaryColor.toUpperCase(), accentColor: rest.accentColor.toUpperCase(), savedAt: t })));
    if (colorsChanged) setThemes((l) => l.map((th) => (th.isDefault ? { ...th, colors: [rest.primaryColor.toUpperCase(), rest.secondaryColor.toUpperCase(), rest.accentColor.toUpperCase()] } : th)));
    if (orgName.trim() !== profile?.name) setProfiles((l) => l.map((p) => ({ ...p, name: orgName.trim() })));
    log(colorsChanged ? "Brand colors changed" : "Brand identity updated", colorsChanged ? "colors" : "theme");
    return true;
  };
  const saveCert = (d: CertEmail) => {
    if (!d.certificateFooter.trim() || !d.emailSenderName.trim() || !d.signatureName.trim()) { setToast({ text: "Footer text, signatory and sender name are required.", error: true }); return false; }
    const t = stamp();
    const emailChanged = d.emailHeaderStyle !== brand.emailHeaderStyle || d.emailTemplate !== brand.emailTemplate || d.emailSenderName !== brand.emailSenderName;
    setBrands((l) => l.map((b) => ({ ...b, ...d, savedAt: t })));
    log(emailChanged ? "Email template modified" : "Certificate template updated", emailChanged ? "email" : "certificate");
    return true;
  };
  const upload = async (kind: AssetKind) => {
    const a = asset(kind);
    if (!a) return;
    const rule = UPLOAD_RULES[kind] ?? { maxW: 1920, maxH: 1920, types: ["image/png", "image/jpeg"] };
    const file = await pickFile(rule.types.join(","));
    if (!file) return;
    try {
      const dataUrl = await readImage(file, { maxMb: a.maxMb, ...rule });
      const t = stamp();
      setAssets((l) => l.map((x) => (x.id === a.id ? { ...x, dataUrl, updatedAt: t } : x)));
      log(kind === "logo" ? "Logo updated" : `${a.name} updated`, kind === "logo" ? "logo" : kind === "signature" ? "certificate" : "assets");
      if (kind === "logo" || kind === "cover") logProfile(`${a.name} was replaced.`);
      setToast({ text: `${a.name} uploaded.` });
    } catch (e) {
      setToast({ text: (e as Error).message, error: true });
    }
  };
  const clearAsset = (a: BrandAsset) => {
    setAssets((l) => l.map((x) => (x.id === a.id ? { ...x, dataUrl: "", updatedAt: stamp() } : x)));
    log(`${a.name} reset to default`, "assets");
    setToast({ text: `${a.name} reset to the default.` });
  };
  const setDefaultTheme = (th: BrandTheme) => {
    const t = stamp();
    setThemes((l) => l.map((x) => ({ ...x, isDefault: x.id === th.id, status: x.id === th.id ? "Active" : x.status })));
    setBrands((l) => l.map((b) => ({ ...b, primaryColor: th.colors[0], secondaryColor: th.colors[1], accentColor: th.colors[2], savedAt: t })));
    setItems((l) => l.map((i) => (i.themeId === defaultTheme?.id ? { ...i, themeId: th.id } : i)));
    setIdentity(null);
    log(`“${th.name}” set as the default theme`, "theme");
    setToast({ text: `${th.name} is now the default brand theme.` });
  };
  const setThemeStatus = (th: BrandTheme, s: ThemeStatus) => {
    if (th.isDefault && s !== "Active") return setToast({ text: "Choose another default theme first.", error: true });
    setThemes((l) => l.map((x) => (x.id === th.id ? { ...x, status: s } : x)));
    log(`Theme “${th.name}” ${s === "Active" ? "activated" : s === "Draft" ? "moved to draft" : "archived"}`, "theme");
    setToast({ text: `${th.name} ${s === "Active" ? "activated" : s === "Draft" ? "moved to draft" : "archived"}${s !== "Active" && items.some((i) => i.themeId === th.id) ? " — content using it is now off-brand" : ""}.` });
  };
  const saveTheme = (d: Omit<BrandTheme, "id" | "createdAt" | "isDefault">, id?: string) => {
    if (id) {
      const th = themes.find((x) => x.id === id);
      setThemes((l) => l.map((x) => (x.id === id ? { ...x, ...d } : x)));
      if (th?.isDefault) setBrands((l) => l.map((b) => ({ ...b, primaryColor: d.colors[0], secondaryColor: d.colors[1], accentColor: d.colors[2], savedAt: stamp() })));
      log(`Theme “${d.name}” updated`, "theme");
    } else {
      setThemes((l) => [...l, { ...d, id: uid("th"), createdAt: stamp(), isDefault: false }]);
      log(`New theme “${d.name}” created`, "theme");
    }
    setToast({ text: id ? `${d.name} saved.` : `${d.name} created.` });
  };
  const deleteTheme = (th: BrandTheme) => {
    setThemes((l) => l.filter((x) => x.id !== th.id));
    setItems((l) => l.map((i) => ({ ...i, themeId: i.themeId === th.id ? defaultTheme!.id : i.themeId })));
    log(`Theme “${th.name}” deleted`, "theme");
    setToast({ text: `${th.name} deleted — its content moved to ${defaultTheme?.name}.` });
    setModal(null);
  };
  const saveAll = () => {
    let saved = 0;
    if (identity) { if (!saveIdentity(identity)) return; setIdentity(null); saved++; }
    if (certEmail) { if (!saveCert(certEmail)) return; setCertEmail(null); saved++; }
    if (!saved) {
      setBrands((l) => l.map((b) => ({ ...b, savedAt: stamp() })));
      log("Branding published", "theme");
      return setToast({ text: "Branding is up to date and published to all platforms." });
    }
    setToast({ text: `Branding saved (${saved} section${saved > 1 ? "s" : ""}).` });
  };
  const resetAll = () => {
    const t = stamp();
    setBrands((l) => l.map(() => ({ ...DEFAULT_BRAND, savedAt: t })));
    setAssets((l) => l.map((a) => (["logo", "favicon", "cover", "signature"].includes(a.kind) ? { ...a, dataUrl: "", updatedAt: t } : a)));
    setThemes((l) => l.map((x) => (x.id === "th-1" ? { ...x, isDefault: true, status: "Active", colors: [DEFAULT_BRAND.primaryColor, DEFAULT_BRAND.secondaryColor, DEFAULT_BRAND.accentColor] } : { ...x, isDefault: false })));
    setIdentity(null);
    setCertEmail(null);
    log("Branding reset to default", "reset");
    logProfile("Brand assets were reset to the defaults.");
    setToast({ text: "Branding reset to the Acme Corporate defaults." });
    setModal(null);
  };

  const shell = (children: ReactNode) => (
    <AppShell screenLabel="Screen 26" sidebarFooter={FOOTER} showHeaderTitle={false} searchPlaceholder="Search for employees, courses, trainers, or anything...">
      {children}
    </AppShell>
  );
  if (status !== "ready" || !brand || !profile) return shell(<PlatformDataState status={status === "ready" ? "loading" : status} onRetry={() => { void re1(); void re2(); void re3(); void re4(); void re5(); void re6(); void re7(); void re8(); void re9(); }} />);

  // what the preview shows: unsaved drafts first, then a theme being previewed
  const live: BrandSettings & { orgName: string } = { ...brand, ...(certEmail ?? {}), ...(identity ?? {}), orgName: identity?.orgName ?? profile.name };
  const pending = !!identity || !!certEmail;

  return shell(
    <>
      <QuoteHero
        breadcrumb="Organization Admin / HR-L&D — Screen 26"
        title="Branding Settings"
        description="Manage your organization's logo, colors, typography, email and certificate branding, and visual identity across the learning platform."
        tagline={"Empowered\nPeople\nStronger\nOrganizations"}
        backdrop="alpine"
      />
      <SectionTabs group="settings" />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi icon={<Palette className="h-8 w-8 fill-[#2563eb] text-white" />} label="Active Brand Theme" value={String(kpi.activeThemes)} trend={0} onClick={() => setModal({ kind: "themes" })} />
        <Kpi icon={<ImageIcon className="h-8 w-8 fill-[#2563eb] text-white" />} label="Brand Assets" value={String(kpi.assets)} trend={pct(kpi.assets, kpi.assetsThen)} onClick={() => setModal({ kind: "assets" })} />
        <Kpi icon={<FileText className="h-8 w-8 fill-[#2563eb] text-white" strokeWidth={1.6} />} label="Custom Templates" value={String(kpi.custom)} trend={pct(kpi.custom, kpi.customThen)} onClick={() => setModal({ kind: "templates", filter: "all" })} />
        <Kpi icon={<Award className="h-8 w-8 fill-[#2563eb] text-white" />} label="Certificate Themes" value={String(kpi.cert)} trend={pct(kpi.cert, kpi.certThen)} onClick={() => setModal({ kind: "templates", filter: "certificate" })} />
        <Kpi icon={<Mail className="h-8 w-8 fill-[#2563eb] text-white" />} label="Email Themes" value={String(kpi.email)} trend={pct(kpi.email, kpi.emailThen)} onClick={() => setModal({ kind: "templates", filter: "email" })} />
        <Kpi icon={<ShieldCheck className="h-8 w-8 fill-[#2563eb] text-white" />} label="Brand Compliance" value={`${kpi.compliance}%`} trend={kpi.compliance - kpi.complianceThen} onClick={() => setModal({ kind: "compliance" })} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.05fr)]">
        {/* BRAND IDENTITY */}
        <Card icon={<Settings className="h-5 w-5 fill-[#2563eb] text-white" />} title="Brand Identity" action={identity ? <EditBtn editing onClick={() => setIdentity(null)} /> : <EditBtn onClick={() => setIdentity({ orgName: profile.name, tagline: brand.tagline, primaryColor: brand.primaryColor, secondaryColor: brand.secondaryColor, accentColor: brand.accentColor, fontFamily: brand.fontFamily, buttonStyle: brand.buttonStyle, iconStyle: brand.iconStyle })} />}>
          <div className="space-y-2.5">
            <Row label="Organization Name"><Text value={live.orgName} editing={!!identity} onChange={(v) => setIdentity((d) => d && { ...d, orgName: v })} /></Row>
            <Row label="Tagline / Slogan"><Text value={live.tagline} editing={!!identity} onChange={(v) => setIdentity((d) => d && { ...d, tagline: v })} /></Row>
            <Row label="Primary Brand Color"><Color value={live.primaryColor} editing={!!identity} onChange={(v) => setIdentity((d) => d && { ...d, primaryColor: v })} /></Row>
            <Row label="Secondary Color"><Color value={live.secondaryColor} editing={!!identity} onChange={(v) => setIdentity((d) => d && { ...d, secondaryColor: v })} /></Row>
            <Row label="Accent Color"><Color value={live.accentColor} editing={!!identity} onChange={(v) => setIdentity((d) => d && { ...d, accentColor: v })} /></Row>
            <Row label="Font Family"><Native value={live.fontFamily} options={FONT_FAMILIES} disabled={!identity} onChange={(v) => setIdentity((d) => d && { ...d, fontFamily: v })} /></Row>
            <Row label="Button Style"><Native value={live.buttonStyle} options={BUTTON_SHAPES} disabled={!identity} onChange={(v) => setIdentity((d) => d && { ...d, buttonStyle: v })} /></Row>
            <Row label="Icon Style"><Native value={live.iconStyle} options={ICON_STYLES} disabled={!identity} onChange={(v) => setIdentity((d) => d && { ...d, iconStyle: v })} /></Row>
          </div>
          {identity && <div className="mt-3 flex items-center justify-between"><span className="text-[10.5px] text-amber-600">Unsaved — preview shows your changes</span><button type="button" onClick={() => { if (saveIdentity(identity)) { setIdentity(null); setToast({ text: "Brand identity saved." }); } }} className="rounded-lg bg-[#1a5cff] px-3 py-1.5 text-[11.5px] font-semibold text-white hover:bg-[#1450e6]">Save</button></div>}
        </Card>

        {/* LOGO & ASSETS */}
        <Card icon={<ImageIcon className="h-5 w-5 fill-[#2563eb] text-white" />} title="Logo & Visual Assets" action={<EditBtn editing={editAssets} onClick={() => setEditAssets((v) => !v)} />}>
          <div className="divide-y divide-slate-100">
            {(["logo", "favicon", "cover"] as const).map((k) => {
              const a = asset(k);
              if (!a) return null;
              const label = k === "logo" ? "Change Logo" : k === "favicon" ? "Change Favicon" : "Change Image";
              return (
                <div key={k} className="grid grid-cols-[72px_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2 py-2.5 first:pt-0">
                  <span className="text-[11.5px] leading-tight text-[#1e3a6e]">{k === "cover" ? "Login / Cover Image" : a.name.replace("Company ", "Company ")}</span>
                  <div className={cn("flex h-[74px] items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white", k === "favicon" && "mx-auto w-[56px]")}>
                    {k === "logo" ? <CompanyLogo src={a.dataUrl} name={live.orgName} tagline={live.tagline} color={live.primaryColor} accent={live.secondaryColor} />
                      : k === "favicon" ? (a.dataUrl ? <img src={a.dataUrl} alt="Favicon" className="h-8 w-8 object-contain" /> : <HexMark size={32} color={live.primaryColor} />)
                        : <img src={a.dataUrl || DEFAULT_COVER} alt="Cover" className="h-full w-full object-cover" />}
                  </div>
                  <div className="min-w-0">
                    <button type="button" onClick={() => void upload(k)} className="rounded-md border border-[#bcd0f7] px-2.5 py-1 text-[11px] font-semibold text-[#1a3a8a] hover:bg-[#f3f7ff]">{label}</button>
                    <p className="mt-1 text-[9.5px] leading-tight text-slate-500">{a.formats} (max {a.maxMb}MB)<br />Recommended: {a.recommended}</p>
                    <p className="mt-1 flex items-center gap-1 text-[10px] font-medium text-[#16a34a]"><CheckCircle2 className="h-3.5 w-3.5 fill-[#16a34a] text-white" />{a.dataUrl ? `Uploaded ${ago(a.updatedAt)}` : "Uploaded"}</p>
                    {editAssets && a.dataUrl && <button type="button" onClick={() => clearAsset(a)} className="mt-0.5 text-[10px] font-semibold text-rose-600 hover:underline">Reset to default</button>}
                  </div>
                </div>
              );
            })}
          </div>
          {editAssets && <button type="button" onClick={() => setModal({ kind: "assets" })} className="mt-2 text-[11.5px] font-semibold text-[#1a5cff] hover:underline">Manage all {assets.length} brand assets</button>}
        </Card>

        {/* PREVIEW */}
        <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)] lg:col-span-2 xl:col-span-1">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#0f2a6b]"><Eye className="h-5 w-5 text-[#2563eb]" strokeWidth={2.6} />Platform Preview</h2>
            <button type="button" onClick={() => setModal({ kind: "preview" })} className="inline-flex items-center gap-1 rounded-lg border border-[#bcd0f7] px-2.5 py-1 text-[11.5px] font-semibold text-[#1a3a8a] hover:bg-[#f3f7ff]"><Eye className="h-3.5 w-3.5" />Full Preview</button>
          </div>
          <Tabs tab={tab} setTab={setTab} />
          <div className="mt-2 overflow-hidden rounded-lg border border-slate-200"><Preview tab={tab} b={live} assets={assets} /></div>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,0.95fr)]">
        {/* CERTIFICATE & EMAIL */}
        <Card icon={<Award className="h-5 w-5 text-[#2563eb]" strokeWidth={2.4} />} title="Certificate & Email Branding" action={certEmail ? <EditBtn editing onClick={() => setCertEmail(null)} /> : <EditBtn onClick={() => setCertEmail({ certificateFooter: brand.certificateFooter, signatureName: brand.signatureName, emailHeaderStyle: brand.emailHeaderStyle, emailSenderName: brand.emailSenderName, emailTemplate: brand.emailTemplate })} />}>
          <div className="space-y-2.5">
            <Row label="Certificate Footer Text">
              <textarea value={live.certificateFooter} readOnly={!certEmail} rows={2} maxLength={120} onChange={(e) => setCertEmail((d) => d && { ...d, certificateFooter: e.target.value })} className={cn("w-full resize-none rounded-md border px-2.5 py-1.5 text-[11.5px] leading-snug text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none", certEmail ? "border-[#bfd6fd] bg-white" : "border-slate-200 bg-[#fafcff]")} />
            </Row>
            <Row label="Certificate Signature">
              <div className="flex items-center gap-2">
                <div className="flex h-[46px] w-[112px] flex-none items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-white">
                  {asset("signature")?.dataUrl ? <img src={asset("signature")!.dataUrl} alt="Signature" className="max-h-full max-w-full object-contain" /> : <SignatureText name={live.signatureName} className="text-[22px] text-[#0f1b3d]" />}
                </div>
                <div className="min-w-0">
                  <button type="button" onClick={() => void upload("signature")} className="rounded-md border border-[#bcd0f7] px-2 py-1 text-[11px] font-semibold text-[#1a3a8a] hover:bg-[#f3f7ff]">Change Signature</button>
                  <p className="mt-1 text-[9.5px] text-slate-500">PNG (max 2MB)</p>
                </div>
              </div>
              {certEmail && <input value={certEmail.signatureName} maxLength={40} onChange={(e) => setCertEmail((d) => d && { ...d, signatureName: e.target.value })} placeholder="Signatory name" className="mt-1.5 h-8 w-full rounded-md border border-[#bfd6fd] px-2.5 text-[11.5px] focus:border-[#1a5cff] focus:outline-none" />}
            </Row>
            <Row label="Email Header Style"><Native value={live.emailHeaderStyle} options={EMAIL_HEADER_STYLES} disabled={!certEmail} onChange={(v) => setCertEmail((d) => d && { ...d, emailHeaderStyle: v })} /></Row>
            <Row label="Email Sender Name"><Text value={live.emailSenderName} editing={!!certEmail} onChange={(v) => setCertEmail((d) => d && { ...d, emailSenderName: v })} /></Row>
            <Row label="Email Template"><Native value={live.emailTemplate} options={EMAIL_TEMPLATES} disabled={!certEmail} onChange={(v) => setCertEmail((d) => d && { ...d, emailTemplate: v })} /></Row>
          </div>
          {certEmail && <div className="mt-3 flex items-center justify-between"><button type="button" onClick={() => setTab(certEmail.emailHeaderStyle !== brand.emailHeaderStyle || certEmail.emailTemplate !== brand.emailTemplate ? "Email Header" : "Certificate")} className="text-[10.5px] font-semibold text-[#1a5cff] hover:underline">Show in preview</button><button type="button" onClick={() => { if (saveCert(certEmail)) { setCertEmail(null); setToast({ text: "Certificate & email branding saved." }); } }} className="rounded-lg bg-[#1a5cff] px-3 py-1.5 text-[11.5px] font-semibold text-white hover:bg-[#1450e6]">Save</button></div>}
        </Card>

        {/* THEMES */}
        <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#0f2a6b]"><Layers className="h-5 w-5 fill-[#2563eb] text-[#2563eb]" />Theme Presets / Brand Variants</h2>
            <button type="button" onClick={() => setModal({ kind: "theme" })} className="inline-flex h-8 flex-none items-center gap-1.5 rounded-lg bg-[#1a5cff] px-3 text-[11.5px] font-semibold text-white hover:bg-[#1450e6]"><Plus className="h-4 w-4" />Create New Theme</button>
          </div>
          <div className="overflow-x-auto rounded-lg border border-[#e3eaf5]">
            <table className="w-full min-w-[396px] text-[11px]">
              <thead><tr className="bg-[#eef4ff] text-left text-[11px] font-semibold text-[#0f2a6b]"><th className="px-2 py-2">Theme Name</th><th className="px-1 py-2">Preview</th><th className="px-1 py-2">Description</th><th className="px-1 py-2 text-center">Status</th><th className="px-1 py-2 text-center">Actions</th></tr></thead>
              <tbody className="divide-y divide-[#e8eef7] text-[#1e3a6e]">
                {themes.map((th) => (
                  <tr key={th.id} className="hover:bg-[#f8fbff]">
                    <td className="px-2 py-2 font-semibold text-[#0f2a6b]"><button type="button" onClick={() => setModal({ kind: "preview", themeId: th.id })} className="text-left hover:text-[#1a5cff]">{th.name}</button>{th.isDefault && <span className="ml-1 inline-flex align-middle"><Star className="h-3 w-3 fill-amber-400 text-amber-400" /></span>}</td>
                    <td className="px-1 py-2"><span className="flex gap-1">{th.colors.map((c, i) => <span key={i} className="h-4 w-4 rounded-full border border-black/5" style={{ background: c }} />)}</span></td>
                    <td className="max-w-[128px] px-1 py-2 text-[10.5px] leading-tight">{th.description}</td>
                    <td className="px-1 py-2 text-center"><span className={cn("rounded px-2 py-0.5 text-[10.5px] font-medium", STATUS_PILL[th.status])}>{th.status}</span></td>
                    <td className="px-1 py-2 text-center">
                      <div className="relative inline-block" data-menu={th.id}>
                        <button type="button" aria-label={`Actions for ${th.name}`} onClick={() => setMenu((m) => (m === th.id ? null : th.id))} className="rounded-md p-1 text-[#1a5cff] hover:bg-[#eef4ff]"><MoreHorizontal className="h-5 w-5" strokeWidth={2.6} /></button>
                        {menu === th.id && (
                          <div role="menu" className="absolute right-0 top-7 z-30 w-48 overflow-hidden rounded-xl border border-slate-100 bg-white py-1 text-left shadow-lg">
                            <MenuItem icon={<Eye className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "preview", themeId: th.id }); }}>Preview</MenuItem>
                            {!th.isDefault && <MenuItem icon={<Star className="h-4 w-4" />} onClick={() => { setMenu(null); setDefaultTheme(th); }}>Set as default</MenuItem>}
                            <MenuItem icon={<Pencil className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "theme", id: th.id }); }}>Edit theme</MenuItem>
                            <MenuItem icon={<Copy className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "theme", copyFrom: th.id }); }}>Duplicate</MenuItem>
                            {th.status !== "Active" && <MenuItem icon={<CheckCircle2 className="h-4 w-4" />} onClick={() => { setMenu(null); setThemeStatus(th, "Active"); }}>Activate</MenuItem>}
                            {th.status === "Active" && !th.isDefault && <MenuItem icon={<FileText className="h-4 w-4" />} onClick={() => { setMenu(null); setThemeStatus(th, "Draft"); }}>Move to draft</MenuItem>}
                            {th.status !== "Archived" && !th.isDefault && <MenuItem icon={<Layers className="h-4 w-4" />} onClick={() => { setMenu(null); setThemeStatus(th, "Archived"); }}>Archive</MenuItem>}
                            {!th.isDefault && <><div className="my-1 border-t border-slate-100" /><MenuItem danger icon={<Trash2 className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "deleteTheme", id: th.id }); }}>Delete</MenuItem></>}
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

        {/* UPDATES */}
        <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#0f2a6b]"><Clock className="h-5 w-5 text-[#2563eb]" strokeWidth={2.4} />Recent Brand Updates</h2>
            <button type="button" onClick={() => setModal({ kind: "updates" })} className="flex-none text-[12px] font-medium text-[#1a5cff] hover:underline">View All</button>
          </div>
          <ul className="divide-y divide-slate-100">{[...updates].sort((a, b) => b.at - a.at).slice(0, 5).map((u) => <UpdateRow key={u.id} u={u} />)}</ul>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <h2 className="mb-3 flex items-center gap-2 text-[15px] font-bold text-[#0f2a6b]"><Users className="h-5 w-5 fill-[#2563eb] text-[#2563eb]" />Primary Contacts</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {contacts.map((c) => (
              <button key={c.id} type="button" onClick={() => setModal({ kind: "contact", id: c.id })} className="flex items-center gap-3 rounded-xl border border-[#e3ebf8] p-3 text-left transition hover:border-[#bfd6fd] hover:bg-[#f8fbff]">
                <img src={c.photo} alt="" className="h-14 w-14 flex-none rounded-full object-cover" />
                <span className="min-w-0 leading-snug">
                  <span className="block text-[11.5px] font-semibold text-[#1d3a8a]">{c.role}</span>
                  <span className="block truncate text-[12.5px] font-bold text-[#0f1b3d]">{c.name}</span>
                  <span className="block truncate text-[10.5px] text-[#3b5998]">{c.email}</span>
                  <span className="flex items-center gap-1 text-[10.5px] text-[#3b5998]"><Phone className="h-3 w-3 fill-[#1d3a8a] text-[#1d3a8a]" />{c.phone}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
        <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <h2 className="mb-3 flex items-center gap-2 text-[15px] font-bold text-[#0f2a6b]"><Zap className="h-5 w-5 fill-[#2563eb] text-[#2563eb]" />Quick Actions</h2>
          <div className="grid grid-cols-2 gap-2.5">
            <button type="button" onClick={saveAll} className="relative flex h-[46px] items-center justify-center gap-2 rounded-xl bg-[#1a5cff] text-[12.5px] font-semibold text-white hover:bg-[#1450e6]"><Save className="h-4 w-4" />Save Branding{pending && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-amber-300" />}</button>
            <QuickBtn icon={<Eye className="h-4 w-4" />} onClick={() => setModal({ kind: "pickTheme" })}>Preview Theme</QuickBtn>
            <QuickBtn icon={<Upload className="h-4 w-4" />} onClick={() => setModal({ kind: "assets" })}>Upload Assets</QuickBtn>
            <QuickBtn icon={<RotateCcw className="h-4 w-4" />} onClick={() => setModal({ kind: "reset" })}>Reset to Default</QuickBtn>
          </div>
        </section>
      </div>

      {/* ---------------- modals ---------------- */}

      {modal?.kind === "preview" && (() => {
        const th = modal.themeId ? themes.find((x) => x.id === modal.themeId) : undefined;
        const b = th ? { ...live, primaryColor: th.colors[0], secondaryColor: th.colors[1], accentColor: th.colors[2] } : live;
        return <FullPreview b={b} assets={assets} initial={tab} theme={th} onClose={() => setModal(null)} onApply={th && !th.isDefault ? () => { setDefaultTheme(th); setModal(null); } : undefined} />;
      })()}

      {modal?.kind === "pickTheme" && (
        <ModalShell title="Preview a theme" subtitle="See how each theme looks across the platform before applying it" onClose={() => setModal(null)}>
          <ul className="space-y-1.5">
            {themes.map((th) => (
              <li key={th.id}><button type="button" onClick={() => setModal({ kind: "preview", themeId: th.id })} className="flex w-full items-center gap-3 rounded-lg border border-slate-100 px-3 py-2 text-left hover:border-[#bfd6fd] hover:bg-[#f8fbff]">
                <span className="flex gap-1">{th.colors.map((c, i) => <span key={i} className="h-5 w-5 rounded-full border border-black/5" style={{ background: c }} />)}</span>
                <span className="min-w-0 flex-1"><span className="block text-[12.5px] font-semibold text-[#0f2a6b]">{th.name}{th.isDefault && " (default)"}</span><span className="block text-[11px] text-slate-500">{th.description}</span></span>
                <span className={cn("rounded px-2 py-0.5 text-[10.5px] font-medium", STATUS_PILL[th.status])}>{th.status}</span>
              </button></li>
            ))}
          </ul>
        </ModalShell>
      )}

      {modal?.kind === "theme" && (() => {
        const src = themes.find((x) => x.id === (modal.id ?? modal.copyFrom));
        return <ThemeForm theme={modal.id ? src : undefined} copy={modal.copyFrom ? src : undefined} names={themes.filter((x) => x.id !== modal.id).map((x) => x.name.toLowerCase())} onClose={() => setModal(null)} onSave={(d) => { saveTheme(d, modal.id); setModal(null); }} />;
      })()}

      {modal?.kind === "deleteTheme" && (() => {
        const th = themes.find((x) => x.id === modal.id);
        if (!th) return null;
        const using = items.filter((i) => i.themeId === th.id).length;
        return (
          <ModalShell title={`Delete ${th.name}?`} onClose={() => setModal(null)}>
            <p className="text-[12.5px] text-slate-600">{using ? `${using} piece${using > 1 ? "s" : ""} of content use this theme and will switch to ${defaultTheme?.name}.` : "No content uses this theme."}</p>
            <Footer><button type="button" onClick={() => setModal(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button><button type="button" onClick={() => deleteTheme(th)} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"><Trash2 className="h-3.5 w-3.5" />Delete</button></Footer>
          </ModalShell>
        );
      })()}

      {modal?.kind === "themes" && (
        <ModalShell title="Brand themes" subtitle={`Default: ${defaultTheme?.name ?? "none"} · ${themes.filter((t) => t.status === "Active").length} active for campaigns`} onClose={() => setModal(null)}>
          <ul className="space-y-1.5">{themes.map((th) => <li key={th.id} className="flex items-center gap-3 rounded-lg border border-slate-100 px-3 py-2 text-[12px]"><span className="flex gap-1">{th.colors.map((c, i) => <span key={i} className="h-4 w-4 rounded-full" style={{ background: c }} />)}</span><span className="min-w-0 flex-1 font-semibold text-[#0f2a6b]">{th.name}</span><span className="text-[11px] text-slate-500">{items.filter((i) => i.themeId === th.id).length} items</span>{th.isDefault ? <span className="rounded bg-amber-50 px-2 py-0.5 text-[10.5px] font-semibold text-amber-700">Default</span> : <button type="button" onClick={() => setDefaultTheme(th)} className="rounded-md bg-[#eef4ff] px-2 py-1 text-[11px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Make default</button>}</li>)}</ul>
        </ModalShell>
      )}

      {modal?.kind === "assets" && (
        <ModalShell title="Brand assets" subtitle={`${assets.length} assets · ${assets.filter((a) => a.dataUrl).length} custom uploads`} onClose={() => setModal(null)}>
          <ul className="max-h-[58vh] divide-y divide-slate-100 overflow-y-auto">
            {[...assets].sort((a, b) => b.updatedAt - a.updatedAt).map((a) => (
              <li key={a.id} className="flex items-center gap-3 py-2 text-[12px]">
                <span className="flex h-10 w-14 flex-none items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-slate-50">{a.dataUrl ? <img src={a.dataUrl} alt="" className="max-h-full max-w-full object-contain" /> : <ImageIcon className="h-4 w-4 text-slate-400" />}</span>
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold text-[#0f2a6b]">{a.name}</span><span className="block truncate text-[11px] text-slate-500">{a.formats} · max {a.maxMb}MB · {a.recommended} · {a.dataUrl ? `custom, ${ago(a.updatedAt)}` : "default"}</span></span>
                {a.dataUrl && <button type="button" onClick={() => clearAsset(a)} aria-label={`Reset ${a.name}`} className="rounded-md p-1 text-rose-500 hover:bg-rose-50"><RotateCcw className="h-3.5 w-3.5" /></button>}
                <button type="button" onClick={() => void upload(a.kind)} className="rounded-md bg-[#eef4ff] px-2 py-1 text-[11px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Upload</button>
              </li>
            ))}
          </ul>
        </ModalShell>
      )}

      {modal?.kind === "templates" && <TemplatesModal templates={templates} initial={modal.filter ?? "all"} onClose={() => setModal(null)}
        onCreate={(name, kind) => { setTemplates((l) => [...l, { id: uid("bt"), name, kind, status: "Draft", createdAt: stamp(), updatedAt: stamp() }]); log(`${name} template created`, kind === "email" ? "email" : "certificate"); setToast({ text: `${name} created as a draft.` }); }}
        onToggle={(t) => { setTemplates((l) => l.map((x) => (x.id === t.id ? { ...x, status: x.status === "Published" ? "Draft" : "Published", updatedAt: stamp() } : x))); log(`${t.name} ${t.status === "Published" ? "unpublished" : "published"}`, t.kind === "email" ? "email" : "certificate"); }}
        onDelete={(t) => { setTemplates((l) => l.filter((x) => x.id !== t.id)); log(`${t.name} template deleted`, t.kind === "email" ? "email" : "certificate"); setToast({ text: `${t.name} deleted.` }); }} />}

      {modal?.kind === "compliance" && (() => {
        const status = new Map(themes.map((t) => [t.id, t]));
        const off = items.filter((i) => status.get(i.themeId)?.status !== "Active");
        return (
          <ModalShell title="Brand compliance" subtitle={`${items.length - off.length} of ${items.length} courses, certificates, emails and pages use an active brand theme`} onClose={() => setModal(null)}>
            <ul className="max-h-[52vh] divide-y divide-slate-100 overflow-y-auto">
              {off.map((i) => (
                <li key={i.id} className="flex items-center gap-2 py-2 text-[12px]">
                  <span className="min-w-0 flex-1"><span className="block font-semibold text-[#0f2a6b]">{i.name}</span><span className="block text-[11px] text-slate-500">{i.kind} · uses {status.get(i.themeId)?.name ?? "a deleted theme"} ({status.get(i.themeId)?.status ?? "missing"})</span></span>
                  <button type="button" onClick={() => { setItems((l) => l.map((x) => (x.id === i.id ? { ...x, themeId: defaultTheme!.id } : x))); log(`${i.name} switched to ${defaultTheme?.name}`, "theme"); }} className="rounded-md bg-[#eef4ff] px-2 py-1 text-[11px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Use {defaultTheme?.name}</button>
                </li>
              ))}
              {!off.length && <Empty>Everything is on-brand.</Empty>}
            </ul>
            {off.length > 1 && <Footer><PrimaryButton onClick={() => { const ids = new Set(off.map((i) => i.id)); setItems((l) => l.map((x) => (ids.has(x.id) ? { ...x, themeId: defaultTheme!.id } : x))); log(`${off.length} items switched to ${defaultTheme?.name}`, "theme"); }}>Fix all {off.length}</PrimaryButton></Footer>}
          </ModalShell>
        );
      })()}

      {modal?.kind === "updates" && (
        <ModalShell title="Brand updates" subtitle={`${updates.length} changes`} onClose={() => setModal(null)}>
          <ul className="max-h-[60vh] divide-y divide-slate-100 overflow-y-auto">{[...updates].sort((a, b) => b.at - a.at).map((u) => <UpdateRow key={u.id} u={u} />)}</ul>
        </ModalShell>
      )}

      {modal?.kind === "contact" && (() => {
        const c = contacts.find((x) => x.id === modal.id);
        if (!c) return null;
        return <ContactForm contact={c} onClose={() => setModal(null)} onSave={(n) => { setContacts((l) => l.map((x) => (x.id === c.id ? { ...x, ...n } : x))); setToast({ text: `${n.name} saved.` }); setModal(null); }} onCopy={() => { void navigator.clipboard?.writeText(c.email); setToast({ text: `${c.email} copied.` }); }} />;
      })()}

      {modal?.kind === "reset" && (
        <ModalShell title="Reset branding to default?" onClose={() => setModal(null)}>
          <p className="text-[12.5px] text-slate-600">This restores the Acme Corporate colors, fonts, certificate and email settings, and removes the uploaded logo, favicon, cover image and signature. Themes and templates are kept.</p>
          <Footer><button type="button" onClick={() => setModal(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button><button type="button" onClick={resetAll} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"><RotateCcw className="h-3.5 w-3.5" />Reset</button></Footer>
        </ModalShell>
      )}

      {toast && (
        <div role="status" className={cn("fixed bottom-5 right-5 z-[60] flex max-w-sm items-center gap-2.5 rounded-xl px-4 py-3 text-xs font-semibold text-white shadow-lg", toast.error ? "bg-rose-600" : "bg-[#0f1b3d]")}>
          {toast.error ? <X className="h-4 w-4 flex-none" /> : <CheckCircle2 className="h-4 w-4 flex-none text-emerald-400" />}<span>{toast.text}</span>
        </div>
      )}
    </>,
  );
}

/* ------------------------------------------------------------------ */

function Kpi({ icon, label, value, trend, onClick }: { icon: ReactNode; label: string; value: string; trend: number; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-3 rounded-2xl border border-[#e3ebf8] bg-white px-3 py-3 text-left shadow-[0_2px_8px_rgba(26,92,255,0.05)] transition-all hover:border-[#bfd6fd] hover:shadow-md">
      <span className="flex h-10 w-10 flex-none items-center justify-center">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11.5px] font-medium leading-tight text-[#1d3a8a]">{label}</span>
        <span className="mt-1 block whitespace-nowrap text-[22px] font-extrabold leading-none tracking-tight text-[#1d40d8]">{value}</span>
        <span className={cn("mt-1.5 flex items-center gap-1 whitespace-nowrap text-[10.5px] leading-tight", trend >= 0 ? "text-[#16a34a]" : "text-[#e11d48]")}>
          {trend >= 0 ? <ArrowUp className="h-3 w-3" strokeWidth={2.6} /> : <ArrowDown className="h-3 w-3" strokeWidth={2.6} />}<span className="font-semibold">{Math.abs(trend)}%<span className="font-normal text-[#3b5998]"> vs. last month</span></span>
        </span>
      </span>
    </button>
  );
}

function Card({ icon, title, action, children }: { icon: ReactNode; title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
      <div className="mb-3 flex items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-[15px] font-bold text-[#0f2a6b]">{icon}{title}</h2>{action}</div>
      {children}
    </section>
  );
}
function EditBtn({ editing, onClick }: { editing?: boolean; onClick: () => void }) {
  return <button type="button" onClick={onClick} className={cn("inline-flex flex-none items-center gap-1 rounded-lg border px-2.5 py-1 text-[11.5px] font-semibold", editing ? "border-[#1a5cff] bg-[#eef4ff] text-[#1a5cff]" : "border-[#bcd0f7] text-[#1a3a8a] hover:bg-[#f3f7ff]")}>{editing ? <><X className="h-3.5 w-3.5" />Cancel</> : <><Pencil className="h-3.5 w-3.5" />Edit</>}</button>;
}
function Row({ label, children }: { label: string; children: ReactNode }) {
  return <div className="grid grid-cols-[112px_minmax(0,1fr)] items-start gap-2"><span className="pt-2 text-[11.5px] leading-tight text-[#1e3a6e]">{label}</span><div className="min-w-0">{children}</div></div>;
}
function Text({ value, editing, onChange }: { value: string; editing: boolean; onChange: (v: string) => void }) {
  return <input value={value} readOnly={!editing} maxLength={70} onChange={(e) => onChange(e.target.value)} className={cn("h-8 w-full rounded-md border px-2.5 text-[11.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none", editing ? (value.trim() ? "border-[#bfd6fd] bg-white" : "border-rose-300 bg-rose-50") : "border-slate-200 bg-[#fafcff]")} />;
}
function Color({ value, editing, onChange }: { value: string; editing: boolean; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center gap-2">
      <label className={cn("relative h-7 w-7 flex-none overflow-hidden rounded-md border border-black/5", editing && "cursor-pointer")} style={{ background: isHex(value) ? value : "#fff" }}>
        {editing && <input type="color" value={isHex(value) ? value : "#000000"} onChange={(e) => onChange(e.target.value.toUpperCase())} className="absolute inset-0 cursor-pointer opacity-0" aria-label="Pick color" />}
      </label>
      <input value={value} readOnly={!editing} maxLength={7} onChange={(e) => onChange(e.target.value)} className={cn("h-8 w-full rounded-md border px-2.5 font-mono text-[11.5px] uppercase text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none", editing ? (isHex(value) ? "border-[#bfd6fd] bg-white" : "border-rose-300 bg-rose-50") : "border-slate-200 bg-[#fafcff]")} />
    </div>
  );
}
function Native({ value, onChange, options, disabled }: { value: string; onChange: (v: string) => void; options: readonly string[]; disabled?: boolean }) {
  return (
    <span className="relative block">
      <select value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} className={cn("h-8 w-full appearance-none rounded-md border px-2.5 pr-7 text-[11.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none disabled:opacity-100", disabled ? "border-slate-200 bg-[#fafcff]" : "border-[#bfd6fd] bg-white")}>{options.map((o) => <option key={o}>{o}</option>)}</select>
      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
    </span>
  );
}
function QuickBtn({ icon, children, onClick }: { icon: ReactNode; children: ReactNode; onClick: () => void }) {
  return <button type="button" onClick={onClick} className="flex h-[46px] items-center justify-center gap-2 rounded-xl border border-[#dbe6fb] bg-white text-[12.5px] font-semibold text-[#1a3a8a] hover:border-[#bfd6fd] hover:bg-[#f5f8ff]"><span className="text-[#1a5cff]">{icon}</span>{children}</button>;
}

const UPDATE_ICON: Record<BrandUpdate["kind"], { icon: ReactNode; bg: string }> = {
  logo: { icon: <ImageIcon className="h-3.5 w-3.5 text-white" />, bg: "bg-[#a855f7]" },
  email: { icon: <Mail className="h-3.5 w-3.5 text-white" />, bg: "bg-[#2563eb]" },
  theme: { icon: <Layers className="h-3.5 w-3.5 text-white" />, bg: "bg-[#14b8a6]" },
  certificate: { icon: <Award className="h-3.5 w-3.5 text-white" />, bg: "bg-[#2563eb]" },
  colors: { icon: <Palette className="h-3.5 w-3.5 text-white" />, bg: "bg-[#a855f7]" },
  assets: { icon: <Upload className="h-3.5 w-3.5 text-white" />, bg: "bg-[#0ea5e9]" },
  reset: { icon: <RotateCcw className="h-3.5 w-3.5 text-white" />, bg: "bg-[#64748b]" },
};
function UpdateRow({ u }: { u: BrandUpdate }) {
  const i = UPDATE_ICON[u.kind];
  return (
    <li className="flex items-start gap-2.5 py-2">
      <span className={cn("flex h-7 w-7 flex-none items-center justify-center rounded-full ring-4 ring-[#f3f0ff]", i.bg)}>{i.icon}</span>
      <span className="min-w-0 flex-1 leading-snug"><span className="block text-[12px] font-semibold text-[#1d3a8a]">{u.title}</span><span className="block truncate text-[10.5px] text-[#3b5998]">by {u.by}</span></span>
      <span className="flex-none whitespace-nowrap text-[10.5px] text-[#3b5998]">{ago(u.at)}</span>
    </li>
  );
}

function Tabs({ tab, setTab }: { tab: Tab; setTab: (t: Tab) => void }) {
  return (
    <div className="grid grid-cols-4 border-b border-slate-200 text-[11.5px] font-medium">
      {TABS.map((t) => <button key={t} type="button" onClick={() => setTab(t)} className={cn("-mb-px border-b-2 px-1 py-2", tab === t ? "border-[#1a5cff] font-semibold text-[#0f2a6b]" : "border-transparent text-[#3b5998] hover:text-[#1a5cff]")}>{t}</button>)}
    </div>
  );
}

/** live mock-ups of where the brand appears */
function Preview({ tab, b, assets, large }: { tab: Tab; b: BrandSettings & { orgName: string }; assets: BrandAsset[]; large?: boolean }) {
  const a = (k: AssetKind) => assets.find((x) => x.kind === k)?.dataUrl ?? "";
  const btn = { background: b.primaryColor, borderRadius: radius(b.buttonStyle) };
  const outline = b.iconStyle === "Outlined";
  const logo = <CompanyLogo src={a("logo")} name={b.orgName} tagline={b.tagline} color={b.primaryColor} accent={b.secondaryColor} compact={!large} />;
  const h = large ? "min-h-[340px]" : "min-h-[236px]";
  if (tab === "Login Page") {
    return (
      <div className={cn("grid grid-cols-[1fr_1.15fr] bg-white", h)} style={{ fontFamily: font(b.fontFamily) }}>
        <div className="relative overflow-hidden" style={{ background: b.primaryColor }}>
          <img src={a("cover") || DEFAULT_COVER} alt="" className="absolute inset-0 h-full w-full object-cover opacity-70" />
          <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, ${b.primaryColor}E6 0%, ${b.primaryColor}66 55%, transparent 100%)` }} />
          <div className="relative p-3 text-white"><p className={large ? "text-[15px]" : "text-[11px]"}>Welcome to</p><p className={cn("font-extrabold leading-tight", large ? "text-[24px]" : "text-[17px]")}>Proshikhon</p><p className={large ? "text-[11px]" : "text-[8.5px]"}>Learn · Grow · Perform</p></div>
        </div>
        <div className="flex flex-col justify-center gap-2 px-3 py-3">
          <div className="flex h-10 items-center justify-center">{logo}</div>
          <p className={cn("font-semibold text-[#0f1b3d]", large ? "text-[13px]" : "text-[9.5px]")}>Sign in to your account</p>
          <div className="h-6 rounded border border-slate-200 px-2 text-[8.5px] leading-6 text-slate-400">Email address</div>
          <div className="h-6 rounded border border-slate-200 px-2 text-[8.5px] leading-6 text-slate-400">Password</div>
          <div className="flex items-center justify-between text-[8px]"><span className="flex items-center gap-1 text-slate-600"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: b.primaryColor }} />Remember me</span><span style={{ color: b.primaryColor }}>Forgot password?</span></div>
          <div className="py-1.5 text-center text-[9.5px] font-semibold text-white" style={btn}>Sign In</div>
          <p className="text-center text-[7.5px] text-slate-500">Powered by <b style={{ color: b.primaryColor }}>Proshikhon</b></p>
        </div>
      </div>
    );
  }
  if (tab === "Course Card") {
    return (
      <div className={cn("flex items-center justify-center bg-[#f5f8ff] p-4", h)} style={{ fontFamily: font(b.fontFamily) }}>
        <div className={cn("overflow-hidden rounded-xl bg-white shadow", large ? "w-[320px]" : "w-[220px]")}>
          <div className="relative h-[84px]"><img src={a("cover") || DEFAULT_COVER} alt="" className="h-full w-full object-cover" /><span className="absolute left-2 top-2 rounded px-1.5 py-0.5 text-[8.5px] font-semibold text-white" style={{ background: b.secondaryColor }}>Leadership</span></div>
          <div className="space-y-1.5 p-2.5">
            <p className="text-[11.5px] font-bold text-[#0f1b3d]">Leadership Essentials</p>
            <p className="flex items-center gap-1 text-[8.5px] text-slate-500"><BookOpen className="h-3 w-3" style={{ color: b.accentColor, fill: outline ? "none" : b.accentColor }} />12 lessons · 4h 30m</p>
            <div className="h-1.5 rounded-full bg-slate-100"><div className="h-full w-[62%] rounded-full" style={{ background: b.primaryColor }} /></div>
            <div className="flex items-center justify-between"><span className="text-[8.5px] text-slate-500">62% complete</span><span className="px-2.5 py-1 text-[8.5px] font-semibold text-white" style={btn}>Continue</span></div>
          </div>
        </div>
      </div>
    );
  }
  if (tab === "Certificate") {
    const sig = a("signature");
    return (
      <div className={cn("flex items-center justify-center bg-[#f5f8ff] p-3", h)} style={{ fontFamily: font(b.fontFamily) }}>
        <div className={cn("relative bg-white p-1 shadow", large ? "w-[440px]" : "w-full")} style={{ border: `3px solid ${b.primaryColor}` }}>
          <div className="flex flex-col items-center gap-1 border px-3 py-2.5 text-center" style={{ borderColor: b.accentColor }}>
            <div className="flex h-8 items-center">{logo}</div>
            <p className="text-[8px] uppercase tracking-[0.2em]" style={{ color: b.secondaryColor }}>Certificate of Completion</p>
            <p className="text-[8.5px] text-slate-500">This certifies that</p>
            <p className="text-[14px] font-bold text-[#0f1b3d]">Sarah Khan</p>
            <p className="text-[8.5px] text-slate-500">has completed <b>Leadership Essentials</b></p>
            <div className="mt-1 flex w-full items-end justify-between">
              <span className="whitespace-pre-line text-left text-[7px] leading-tight text-slate-500">{b.certificateFooter}</span>
              <span className="flex flex-col items-center">{sig ? <img src={sig} alt="" className="h-6 object-contain" /> : <SignatureText name={b.signatureName} className="text-[15px] text-[#0f1b3d]" />}<span className="mt-0.5 w-16 border-t border-slate-300 pt-0.5 text-[6.5px] text-slate-500">{b.signatureName}</span></span>
            </div>
          </div>
        </div>
      </div>
    );
  }
  const style = b.emailHeaderStyle;
  return (
    <div className={cn("bg-[#f5f8ff] p-3", h)} style={{ fontFamily: font(b.fontFamily) }}>
      <div className="mx-auto overflow-hidden rounded-lg bg-white shadow" style={{ maxWidth: large ? 440 : 300 }}>
        {style === "Banner Image" ? <img src={a("emailBanner") || a("cover") || DEFAULT_COVER} alt="" className="h-[60px] w-full object-cover" />
          : style === "Text Only" ? <div className="px-3 py-2.5 text-[12px] font-bold" style={{ color: b.primaryColor }}>{b.orgName}</div>
            : <div className="flex items-center gap-2 px-3 py-2.5" style={{ background: b.primaryColor }}>
              <span className="flex h-7 items-center rounded bg-white px-1.5">{a("logo") ? <img src={a("logo")} alt="" className="h-5 object-contain" /> : <AMark size={18} color={b.primaryColor} accent={b.secondaryColor} />}</span>
              {style === "With Logo & Tagline" && <span className="leading-tight text-white"><span className="block text-[10.5px] font-bold">{b.orgName}</span><span className="block text-[8px] opacity-90">{b.tagline}</span></span>}
            </div>}
        <div className="space-y-1.5 px-3 py-2.5 text-[9px] text-slate-600">
          <p className="text-[8px] text-slate-400">From: {b.emailSenderName}</p>
          <p className="text-[11px] font-bold text-[#0f1b3d]">{b.emailTemplate === "Newsletter" ? "Your monthly learning digest" : b.emailTemplate === "Announcement" ? "Learning Week starts Monday!" : "You're enrolled in Leadership Essentials"}</p>
          <p>{b.emailTemplate === "Minimal" ? "Hi Sarah, your course is ready." : "Hi Sarah, your next learning step is ready. Start today and keep your streak going."}</p>
          {b.emailTemplate !== "Minimal" && <span className="inline-block px-3 py-1 text-[8.5px] font-semibold text-white" style={btn}>Open course</span>}
          <p className="border-t border-slate-100 pt-1.5 text-[7.5px] text-slate-400">{b.orgName} · {b.tagline}</p>
        </div>
      </div>
    </div>
  );
}

function FullPreview({ b, assets, initial, theme, onClose, onApply }: { b: BrandSettings & { orgName: string }; assets: BrandAsset[]; initial: Tab; theme?: BrandTheme; onClose: () => void; onApply?: () => void }) {
  const [tab, setTab] = useState<Tab>(initial);
  return (
    <ModalShell title={theme ? `Preview — ${theme.name}` : "Platform preview"} subtitle={theme ? theme.description : "Includes unsaved changes"} onClose={onClose}>
      <Tabs tab={tab} setTab={setTab} />
      <div className="mt-2 overflow-hidden rounded-lg border border-slate-200"><Preview tab={tab} b={b} assets={assets} large /></div>
      {onApply && <Footer><PrimaryButton onClick={onApply}><Star className="h-3.5 w-3.5" />Set as default theme</PrimaryButton></Footer>}
    </ModalShell>
  );
}

const inputCls = "h-9 rounded-lg border border-slate-200 px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none";
function ThemeForm({ theme, copy, names, onClose, onSave }: { theme?: BrandTheme; copy?: BrandTheme; names: string[]; onClose: () => void; onSave: (d: Omit<BrandTheme, "id" | "createdAt" | "isDefault">) => void }) {
  const base = theme ?? copy;
  const [f, setF] = useState({ name: theme?.name ?? (copy ? `${copy.name} Copy` : ""), description: base?.description ?? "", colors: [...(base?.colors ?? ["#2563EB", "#0EA5E9", "#8B5CF6"])] as [string, string, string], status: theme?.status ?? ("Draft" as ThemeStatus) });
  const dup = names.includes(f.name.trim().toLowerCase());
  const ok = f.name.trim().length >= 3 && !dup && f.description.trim().length >= 3 && f.colors.every(isHex);
  return (
    <ModalShell title={theme ? `Edit ${theme.name}` : copy ? `Duplicate ${copy.name}` : "Create new theme"} subtitle="A color variant for campaigns, events or dark mode" onClose={onClose}>
      <div className="grid grid-cols-2 gap-3 text-xs font-medium text-slate-600">
        <label className="flex flex-col gap-1">Theme name<input value={f.name} maxLength={40} onChange={(e) => setF({ ...f, name: e.target.value })} className={inputCls} />{dup && <span className="text-[11px] text-rose-600">That name is taken.</span>}</label>
        <label className="flex flex-col gap-1">Status<span className="relative block"><select value={f.status} disabled={theme?.isDefault} onChange={(e) => setF({ ...f, status: e.target.value as ThemeStatus })} className={cn(inputCls, "w-full appearance-none bg-white pr-7")}>{["Active", "Draft", "Archived"].map((s) => <option key={s}>{s}</option>)}</select><ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" /></span></label>
        <label className="col-span-2 flex flex-col gap-1">Description<input value={f.description} maxLength={80} onChange={(e) => setF({ ...f, description: e.target.value })} className={inputCls} /></label>
        {(["Primary", "Secondary", "Accent"] as const).map((l, i) => (
          <label key={l} className="flex flex-col gap-1">{l}<Color value={f.colors[i]} editing onChange={(v) => setF((s) => { const c = [...s.colors] as [string, string, string]; c[i] = v; return { ...s, colors: c }; })} /></label>
        ))}
      </div>
      <Footer>
        <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
        <PrimaryButton disabled={!ok} onClick={() => onSave({ name: f.name.trim(), description: f.description.trim(), colors: f.colors.map((c) => c.toUpperCase()) as [string, string, string], status: theme?.isDefault ? "Active" : f.status })}>{theme ? "Save theme" : "Create theme"}</PrimaryButton>
      </Footer>
    </ModalShell>
  );
}

function TemplatesModal({ templates, initial, onClose, onCreate, onToggle, onDelete }: { templates: BrandTemplate[]; initial: TemplateKind | "all"; onClose: () => void; onCreate: (name: string, kind: TemplateKind) => void; onToggle: (t: BrandTemplate) => void; onDelete: (t: BrandTemplate) => void }) {
  const [filter, setFilter] = useState<TemplateKind | "all">(initial);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<TemplateKind>(initial === "all" ? "certificate" : initial);
  const list = templates.filter((t) => filter === "all" || t.kind === filter).sort((a, b) => b.updatedAt - a.updatedAt);
  const dup = templates.some((t) => t.name.toLowerCase() === name.trim().toLowerCase());
  return (
    <ModalShell title="Custom templates" subtitle={`${templates.filter((t) => t.kind === "certificate").length} certificate · ${templates.filter((t) => t.kind === "email").length} email · ${templates.filter((t) => t.kind === "badge").length} badge`} onClose={onClose}>
      <div className="mb-2 flex gap-1 rounded-lg bg-slate-100 p-1 text-[12px] font-semibold">
        {(["all", "certificate", "email", "badge"] as const).map((k) => <button key={k} type="button" onClick={() => setFilter(k)} className={cn("flex-1 rounded-md py-1.5 capitalize", filter === k ? "bg-white text-[#1a5cff] shadow-sm" : "text-slate-500")}>{k}</button>)}
      </div>
      <ul className="max-h-[38vh] divide-y divide-slate-100 overflow-y-auto">
        {list.map((t) => (
          <li key={t.id} className="flex items-center gap-2 py-2 text-[12px]">
            <span className="min-w-0 flex-1"><span className="block truncate font-semibold text-[#0f2a6b]">{t.name}</span><span className="block text-[11px] capitalize text-slate-500">{t.kind} · updated {fmtDate(t.updatedAt)}</span></span>
            <button type="button" onClick={() => onToggle(t)} className={cn("rounded px-2 py-0.5 text-[10.5px] font-medium", t.status === "Published" ? "bg-[#e8f8ee] text-[#16a34a]" : "bg-[#fff3d6] text-[#c2410c]")}>{t.status}</button>
            <button type="button" onClick={() => onDelete(t)} aria-label={`Delete ${t.name}`} className="rounded p-1 text-rose-500 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" /></button>
          </li>
        ))}
        {!list.length && <Empty>No templates.</Empty>}
      </ul>
      <div className="mt-3 grid grid-cols-[1fr_120px_auto] gap-2">
        <input value={name} maxLength={50} onChange={(e) => setName(e.target.value)} placeholder="New template name" className={inputCls} />
        <span className="relative block"><select value={kind} onChange={(e) => setKind(e.target.value as TemplateKind)} className={cn(inputCls, "w-full appearance-none bg-white pr-7 capitalize")}>{["certificate", "email", "badge"].map((k) => <option key={k} value={k}>{k}</option>)}</select><ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" /></span>
        <PrimaryButton disabled={name.trim().length < 3 || dup} onClick={() => { onCreate(name.trim(), kind); setName(""); }}><Plus className="h-3.5 w-3.5" />Add</PrimaryButton>
      </div>
      {dup && <p className="mt-1 text-[11px] text-rose-600">A template with that name exists.</p>}
    </ModalShell>
  );
}

function ContactForm({ contact, onClose, onSave, onCopy }: { contact: BrandContact; onClose: () => void; onSave: (c: Pick<BrandContact, "role" | "name" | "email" | "phone">) => void; onCopy: () => void }) {
  const [f, setF] = useState({ role: contact.role, name: contact.name, email: contact.email, phone: contact.phone });
  const ok = f.role.trim().length >= 2 && f.name.trim().length >= 2 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim()) && /^\+?[\d\s()-]{7,20}$/.test(f.phone.trim());
  return (
    <ModalShell title={contact.name} subtitle={`${contact.role} — branding contact`} onClose={onClose}>
      <div className="mb-3 flex items-center gap-3"><img src={contact.photo} alt="" className="h-14 w-14 rounded-full object-cover" /><button type="button" onClick={onCopy} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11.5px] font-semibold text-slate-700 hover:bg-slate-50"><Copy className="h-3.5 w-3.5" />Copy email</button></div>
      <div className="grid grid-cols-2 gap-3 text-xs font-medium text-slate-600">
        <label className="flex flex-col gap-1">Role<input value={f.role} maxLength={40} onChange={(e) => setF({ ...f, role: e.target.value })} className={inputCls} /></label>
        <label className="flex flex-col gap-1">Name<input value={f.name} maxLength={50} onChange={(e) => setF({ ...f, name: e.target.value })} className={inputCls} /></label>
        <label className="flex flex-col gap-1">Email<input value={f.email} maxLength={80} onChange={(e) => setF({ ...f, email: e.target.value })} className={inputCls} /></label>
        <label className="flex flex-col gap-1">Phone<input value={f.phone} maxLength={24} onChange={(e) => setF({ ...f, phone: e.target.value })} className={inputCls} /></label>
      </div>
      <Footer><button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button><PrimaryButton disabled={!ok} onClick={() => onSave({ role: f.role.trim(), name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim() })}>Save contact</PrimaryButton></Footer>
    </ModalShell>
  );
}
