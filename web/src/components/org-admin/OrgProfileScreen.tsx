"use client";
/* eslint-disable @next/next/no-img-element -- previews show uploaded data-URL images, which next/image cannot optimize */

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  Clock,
  Copy,
  ExternalLink,
  GraduationCap,
  Image as ImageIcon,
  Info,
  LayoutGrid,
  MapPin,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  Power,
  Settings,
  ShieldCheck,
  Star,
  Trash2,
  Users,
  X,
  Zap,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import { Empty, Footer, MenuItem, ModalShell, PrimaryButton, QuoteHero } from "@/components/org-admin/ui";
import { DEFAULT_COVER, HexMark, isHex, pickFile, readImage } from "@/components/org-admin/brand";
import { useSession } from "@/components/providers/SessionProvider";
import { combineStatus, usePlatformCollection } from "@/lib/usePlatformCollection";
import {
  COMPANY_SIZES,
  DAY_MS,
  HOUR_MS,
  INDUSTRIES,
  MONTH_NAMES,
  PROFILE_LANGUAGES,
  PROFILE_NOW,
  PROFILE_TIME_ZONES,
  type OfficeLocation,
  type OrgContact,
  type OrgMetric,
  type OrgProfile,
  type OrgProfileUpdate,
} from "@/lib/data/orgProfile";
import type { BrandAsset, BrandSettings, BrandUpdate } from "@/lib/data/orgBranding";
import { SectionTabs } from "@/components/org-admin/SectionTabs";
import { cn } from "@/lib/utils";

const FOOTER: [string, string] = ["People develop people. Together.", "Learn · Grow · Perform"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const fmtDate = (ms: number) => { const d = new Date(ms); return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`; };
const pct = (now: number, prev: number) => (prev ? Math.round(((now - prev) / prev) * 100) : 0);
const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
const urlOk = (v: string) => /^https?:\/\/[^\s.]+\.[^\s]+$/.test(v.trim());
const phoneOk = (v: string) => /^\+?[\d\s()-]{7,20}$/.test(v.trim());
function ago(ms: number) {
  const a = Math.max(0, PROFILE_NOW - ms);
  if (a < HOUR_MS) return "Just now";
  if (a < DAY_MS) return `${Math.floor(a / HOUR_MS)} hour${a >= 2 * HOUR_MS ? "s" : ""} ago`;
  const d = Math.floor(a / DAY_MS);
  return `${d} day${d > 1 ? "s" : ""} ago`;
}

type Modal =
  | { kind: "location"; id?: string }
  | { kind: "removeLocation"; id: string }
  | { kind: "contacts" }
  | { kind: "contact"; id: string }
  | { kind: "updates" }
  | { kind: "completion" }
  | { kind: "closed" }
  | null;

export function OrgProfileScreen() {
  const { user } = useSession();
  const actor = user.name || "HR-L&D Manager";
  const [profiles, setProfiles, s1, re1] = usePlatformCollection<OrgProfile>("org.profile");
  const [locations, setLocations, s2, re2] = usePlatformCollection<OfficeLocation>("org.officeLocations");
  const [contacts, setContacts, s3, re3] = usePlatformCollection<OrgContact>("org.orgContacts");
  const [metrics, , s4, re4] = usePlatformCollection<OrgMetric>("org.orgMetrics");
  const [updates, setUpdates, s5, re5] = usePlatformCollection<OrgProfileUpdate>("org.profileUpdates");
  const [brands, setBrands, s6, re6] = usePlatformCollection<BrandSettings>("org.brandSettings");
  const [assets, setAssets, s7, re7] = usePlatformCollection<BrandAsset>("org.brandAssets");
  const [, setBrandUpdates, s8, re8] = usePlatformCollection<BrandUpdate>("org.brandUpdates");
  const status = combineStatus(s1, s2, s3, s4, s5, s6, s7, s8);

  const [editInfo, setEditInfo] = useState(false);
  const [editLearning, setEditLearning] = useState(false);
  const [editBrand, setEditBrand] = useState(false);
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

  const profile = profiles[0];
  const brand = brands[0];
  const logo = assets.find((a) => a.kind === "logo");
  const cover = assets.find((a) => a.kind === "cover");
  const open = useMemo(() => locations.filter((l) => !l.closedAt), [locations]);
  const active = open.filter((l) => l.status === "Active");

  const completion = useMemo(() => {
    if (!profile || !brand) return { pct: 0, steps: [] as { key: string; label: string; done: boolean; weight: number; hint: string }[] };
    const steps = [
      { key: "basic", label: "Basic Information", weight: 25, done: [profile.name, profile.industry, profile.companySize, profile.registrationId, profile.headquarters].every((v) => v.trim()) && emailOk(profile.supportEmail) && urlOk(profile.website) && phoneOk(profile.phone), hint: "Fill in every organization field with a valid website, email and phone." },
      { key: "learning", label: "Learning Settings", weight: 20, done: !!(profile.timeZone && profile.language && profile.learningYearStart && profile.certificateFormat.includes("{") && profile.employeeIdFormat.includes("#")), hint: "Set the time zone, language, learning year and ID formats." },
      { key: "brand", label: "Brand Assets", weight: 20, done: isHex(brand.primaryColor) && !!logo && !!cover, hint: "Add a logo, a cover image and a primary brand color." },
      { key: "locations", label: "Office Locations", weight: 20, done: active.some((l) => l.headquarters), hint: "Add at least one active office marked as headquarters." },
      { key: "contacts", label: "Primary Contacts", weight: 15, done: contacts.length >= 4 && contacts.every((c) => c.verified && emailOk(c.email) && phoneOk(c.phone)), hint: "Confirm the details of every primary contact." },
    ];
    return { pct: steps.reduce((s, x) => s + (x.done ? x.weight : 0), 0), steps };
  }, [profile, brand, logo, cover, active, contacts]);

  /* ---------------- mutations ---------------- */

  const stamp = () => Math.max(PROFILE_NOW, ...updates.map((u) => u.at)) + 60_000;
  const log = (title: string, detail: string, kind: OrgProfileUpdate["kind"]) => setUpdates((l) => [{ id: uid("pu"), title, detail, kind, at: stamp() }, ...l]);
  const saveProfile = (patch: Partial<OrgProfile>, title: string, detail: string, kind: OrgProfileUpdate["kind"]) => {
    setProfiles((l) => l.map((p) => (p.id === "profile" ? { ...p, ...patch } : p)));
    log(title, detail, kind);
  };
  const uploadAsset = async (kind: "logo" | "cover") => {
    const file = await pickFile(kind === "logo" ? "image/png,image/jpeg,image/svg+xml" : "image/png,image/jpeg");
    if (!file) return;
    try {
      const dataUrl = await readImage(file, kind === "logo" ? { maxMb: 2, maxW: 800, maxH: 240, types: ["image/png", "image/jpeg", "image/svg+xml"] } : { maxMb: 5, maxW: 1600, maxH: 400, types: ["image/png", "image/jpeg"] });
      const t = stamp();
      setAssets((l) => l.map((a) => (a.kind === kind ? { ...a, dataUrl, updatedAt: t } : a)));
      setBrandUpdates((l) => [{ id: uid("bu"), title: kind === "logo" ? "Logo updated" : "Cover image updated", by: actor, kind: kind === "logo" ? "logo" : "assets", at: t }, ...l]);
      log("Brand assets updated", kind === "logo" ? "Company logo was replaced." : "Cover image was replaced.", "brand");
      setToast({ text: kind === "logo" ? "Logo uploaded." : "Cover image updated." });
    } catch (e) {
      setToast({ text: (e as Error).message, error: true });
    }
  };
  const saveLocation = (l: Omit<OfficeLocation, "id" | "createdAt" | "closedAt" | "employeesLastMonth">, id?: string) => {
    setLocations((list) => {
      let next = id ? list.map((x) => (x.id === id ? { ...x, ...l } : x)) : [...list, { ...l, id: uid("loc"), createdAt: stamp(), closedAt: null, employeesLastMonth: 0 }];
      if (l.headquarters) { const target = id ?? next[next.length - 1].id; next = next.map((x) => ({ ...x, headquarters: x.id === target })); }
      return next;
    });
    log(id ? "Office location updated" : "New office location added", `${l.name} was ${id ? "updated" : "added"}.`, "location");
    setToast({ text: id ? `${l.name} updated.` : `${l.name} added.` });
  };
  const setLocationStatus = (l: OfficeLocation) => {
    if (l.headquarters && l.status === "Active") return setToast({ text: "Move headquarters to another office before deactivating this one.", error: true });
    const next = l.status === "Active" ? "Inactive" : "Active";
    setLocations((list) => list.map((x) => (x.id === l.id ? { ...x, status: next } : x)));
    log("Office location updated", `${l.name} is now ${next.toLowerCase()}.`, "location");
    setToast({ text: `${l.name} ${next === "Active" ? "reactivated" : "deactivated"}.` });
  };
  const makeHq = (l: OfficeLocation) => {
    setLocations((list) => list.map((x) => ({ ...x, headquarters: x.id === l.id, status: x.id === l.id ? "Active" : x.status })));
    saveProfile({ headquarters: l.city }, "Headquarters changed", `${l.name} is now the headquarters.`, "location");
    setToast({ text: `${l.name} is now the headquarters.` });
  };
  const closeLocation = (l: OfficeLocation) => {
    setLocations((list) => list.map((x) => (x.id === l.id ? { ...x, closedAt: stamp(), status: "Inactive", employees: 0 } : x)));
    log("Office location closed", `${l.name} was removed from the active list.`, "location");
    setToast({ text: `${l.name} removed.` });
    setModal(null);
  };

  const shell = (children: ReactNode) => (
    <AppShell screenLabel="Screen 25" sidebarFooter={FOOTER} showHeaderTitle={false} searchPlaceholder="Search for employees, courses, trainers, or anything...">
      {children}
    </AppShell>
  );
  if (status !== "ready" || !profile || !brand) return shell(<PlatformDataState status={status === "ready" ? "loading" : status} onRetry={() => { void re1(); void re2(); void re3(); void re4(); void re5(); void re6(); void re7(); void re8(); }} />);

  const employees = active.reduce((s, l) => s + l.employees, 0);
  const employeesLast = locations.reduce((s, l) => s + l.employeesLastMonth, 0);
  const locationsLast = locations.filter((l) => l.createdAt <= PROFILE_NOW - 30 * DAY_MS && (!l.closedAt || l.closedAt > PROFILE_NOW - 30 * DAY_MS)).length;
  const metric = (id: OrgMetric["id"]) => metrics.find((m) => m.id === id);
  const nextStep = completion.steps.find((s) => !s.done);

  return shell(
    <>
      <QuoteHero
        breadcrumb="Organization Admin / HR-L&D — Screen 25"
        title="Organization Profile"
        description="Manage company details, HR-L&D ownership, business information, locations, and learning profile settings across the organization."
        stats={[
          { icon: <Building2 className="h-4 w-4" />, label: profile.name },
          { icon: <Users className="h-4 w-4" />, label: `${employees} employees`, href: "/employees" },
          { icon: <LayoutGrid className="h-4 w-4" />, label: `${metric("departments")?.value ?? 12} departments`, href: "/departments" },
          { icon: <CalendarDays className="h-4 w-4" />, label: "A more skilled tomorrow, together." },
        ]}
        tagline={"Empowered\nPeople\nStronger\nOrganizations"}
        backdrop="alpine"
      />
      <SectionTabs group="settings" />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi icon={<Users className="h-8 w-8 fill-[#2563eb] text-[#2563eb]" />} label="Total Employees" value={String(employees)} trend={pct(employees, employeesLast)} href="/employees" />
        <Kpi icon={<LayoutGrid className="h-8 w-8 text-[#2563eb]" strokeWidth={2.4} />} label="Departments" value={String(metric("departments")?.value ?? 0)} trend={pct(metric("departments")?.value ?? 0, metric("departments")?.lastMonth ?? 0)} href="/departments" />
        <Kpi icon={<GraduationCap className="h-8 w-8 fill-[#2563eb] text-[#2563eb]" />} label="Active Learners" value={String(metric("activeLearners")?.value ?? 0)} trend={pct(metric("activeLearners")?.value ?? 0, metric("activeLearners")?.lastMonth ?? 0)} href="/enrollments" />
        <Kpi icon={<ShieldCheck className="h-8 w-8 fill-[#2563eb] text-white" />} label="Compliance Score" value={`${metric("compliance")?.value ?? 0}%`} trend={pct(metric("compliance")?.value ?? 0, metric("compliance")?.lastMonth ?? 0)} href="/compliance" />
        <Kpi icon={<Building2 className="h-8 w-8 text-[#2563eb]" strokeWidth={2.2} />} label="Office Locations" value={String(active.length)} trend={pct(active.length, locationsLast)} onClick={() => document.getElementById("locations")?.scrollIntoView({ behavior: "smooth" })} />
        <Kpi icon={<Users className="h-8 w-8 fill-[#2563eb] text-[#2563eb]" />} label="Team Managers" value={String(metric("teamManagers")?.value ?? 0)} trend={pct(metric("teamManagers")?.value ?? 0, metric("teamManagers")?.lastMonth ?? 0)} href="/employees" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-3">
          <InfoCard profile={profile} editing={editInfo} setEditing={setEditInfo} onSave={(p) => { saveProfile(p, "Company information updated", "Organization details were modified.", "info"); setToast({ text: "Organization information saved." }); }} />
          <LearningCard profile={profile} editing={editLearning} setEditing={setEditLearning} onSave={(p, detail) => { saveProfile(p, "Learning settings modified", detail, "learning"); setToast({ text: "Learning profile settings saved." }); }} />
          <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <CardHead icon={<ImageIcon className="h-5 w-5 fill-[#2563eb] text-white" />} title="Brand Assets" onEdit={() => setEditBrand((v) => !v)} editing={editBrand} />
            <p className="mb-1.5 text-[12px] font-medium text-[#0f2a6b]">Company Logo</p>
            <div className="flex items-start gap-3">
              <div className="flex h-[82px] w-[130px] flex-none items-center justify-center rounded-lg border border-slate-200 bg-white p-2">
                {logo?.dataUrl ? <img src={logo.dataUrl} alt="Company logo" className="max-h-full max-w-full object-contain" /> : <span className="flex flex-col items-center gap-1"><HexMark size={30} color={brand.primaryColor} /><span className="text-[15px] font-bold text-[#0f1b3d]">{profile.name}</span></span>}
              </div>
              <div className="min-w-0">
                <button type="button" onClick={() => void uploadAsset("logo")} className="rounded-lg bg-[#1a5cff] px-3 py-1.5 text-[11.5px] font-semibold text-white hover:bg-[#1450e6]">Upload Logo</button>
                <p className="mt-1.5 text-[10px] text-slate-500">PNG, JPG (max 2MB)</p>
                {logo?.dataUrl && editBrand && <button type="button" onClick={() => { setAssets((l) => l.map((a) => (a.kind === "logo" ? { ...a, dataUrl: "", updatedAt: stamp() } : a))); log("Brand assets updated", "Logo reset to the default.", "brand"); }} className="mt-1 text-[10.5px] font-semibold text-rose-600 hover:underline">Remove</button>}
              </div>
            </div>
            <p className="mb-1.5 mt-3 text-[12px] font-medium text-[#0f2a6b]">Cover Image</p>
            <div className="flex items-start gap-3">
              <img src={cover?.dataUrl || DEFAULT_COVER} alt="Cover" className="h-[62px] w-[130px] flex-none rounded-lg border border-slate-200 object-cover" />
              <div className="min-w-0">
                <button type="button" onClick={() => void uploadAsset("cover")} className="rounded-lg bg-[#1a5cff] px-3 py-1.5 text-[11.5px] font-semibold text-white hover:bg-[#1450e6]">Update Cover</button>
                <p className="mt-1.5 text-[10px] leading-tight text-slate-500">Recommended size:<br />1600 × 400px</p>
              </div>
            </div>
            <p className="mb-1.5 mt-3 text-[12px] font-medium text-[#0f2a6b]">Primary Brand Color</p>
            <ColorRow value={brand.primaryColor} editing={editBrand} onSave={(c) => {
              const t = stamp();
              setBrands((l) => l.map((b) => ({ ...b, primaryColor: c, savedAt: t })));
              setBrandUpdates((l) => [{ id: uid("bu"), title: "Brand colors changed", by: actor, kind: "colors", at: t }, ...l]);
              log("Brand assets updated", `Primary color set to ${c}.`, "brand");
              setToast({ text: `Primary color set to ${c}.` });
            }} />
          </section>
        </div>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <h2 className="mb-3 text-[15px] font-bold text-[#0f2a6b]">Profile Completion</h2>
          <div className="flex items-start gap-3">
            <Ring value={completion.pct} />
            <div className="min-w-0 leading-snug">
              <p className="text-[12.5px] font-semibold text-[#0f2a6b]">Organization Profile</p>
              <p className="text-[11px] text-[#3b5998]">{completion.pct === 100 ? "All set! Your organization profile is complete." : "Great progress! Complete a few more details to maximize your experience."}</p>
            </div>
          </div>
          <ul className="mt-3 space-y-1.5">
            {completion.steps.map((s) => (
              <li key={s.key}>
                <button type="button" onClick={() => setModal({ kind: "completion" })} title={s.done ? "Complete" : s.hint} className="flex w-full items-center gap-2 text-left text-[12px] text-[#1e3a6e] hover:text-[#1a5cff]">
                  {s.done ? <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#16a34a]"><Check className="h-3 w-3 text-white" strokeWidth={3} /></span> : <Circle className="h-4 w-4 text-slate-400" />}{s.label}
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => {
            if (!nextStep) return setToast({ text: "Your profile is already complete." });
            if (nextStep.key === "basic") { setEditInfo(true); return setToast({ text: nextStep.hint }); }
            if (nextStep.key === "learning") { setEditLearning(true); return setToast({ text: nextStep.hint }); }
            if (nextStep.key === "brand") { setEditBrand(true); return setToast({ text: nextStep.hint }); }
            if (nextStep.key === "locations") return setModal({ kind: "location" });
            setModal({ kind: "contacts" });
          }} className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#1a5cff] py-2 text-[12.5px] font-semibold text-[#1a5cff] hover:bg-[#f5f8ff]">{completion.pct === 100 ? "Profile complete" : "Complete Profile"}<ArrowRight className="h-4 w-4" /></button>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section id="locations" className="min-w-0 scroll-mt-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#0f2a6b]"><MapPin className="h-5 w-5 fill-[#2563eb] text-white" />Office &amp; Branch Locations</h2>
            <div className="flex items-center gap-3">
              {locations.some((l) => l.closedAt) && <button type="button" onClick={() => setModal({ kind: "closed" })} className="text-[11.5px] font-medium text-slate-500 hover:text-[#1a5cff]">Closed offices</button>}
              <button type="button" onClick={() => setModal({ kind: "location" })} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#1a5cff] px-3 text-[12px] font-semibold text-white hover:bg-[#1450e6]"><Plus className="h-4 w-4" />Add Location</button>
            </div>
          </div>
          <div className="overflow-x-auto rounded-lg border border-[#e3eaf5]">
            <table className="w-full min-w-[640px] text-[11.5px]">
              <thead><tr className="bg-[#eef4ff] text-left text-[11px] font-semibold text-[#0f2a6b]"><th className="px-3 py-2">Location Name</th><th className="px-2 py-2">City</th><th className="px-2 py-2">Address</th><th className="px-2 py-2 text-right">Employees</th><th className="px-2 py-2 text-center">Status</th><th className="px-2 py-2 text-center">Actions</th></tr></thead>
              <tbody className="divide-y divide-[#e8eef7] text-[#1e3a6e]">
                {open.map((l) => (
                  <tr key={l.id} className="hover:bg-[#f8fbff]">
                    <td className="px-3 py-2 font-semibold text-[#0f2a6b]">{l.name}{l.headquarters && l.name !== "Headquarters" && <span className="ml-1.5 rounded bg-[#eef4ff] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#1a5cff]">HQ</span>}</td>
                    <td className="px-2 py-2">{l.city}</td>
                    <td className="px-2 py-2">{l.address}</td>
                    <td className="px-2 py-2 text-right">{l.employees}</td>
                    <td className="px-2 py-2 text-center"><button type="button" onClick={() => setLocationStatus(l)} title={l.status === "Active" ? "Deactivate" : "Activate"} className={cn("rounded px-2.5 py-0.5 text-[10.5px] font-medium", l.status === "Active" ? "bg-[#e8f8ee] text-[#16a34a]" : "bg-slate-100 text-slate-500")}>{l.status}</button></td>
                    <td className="px-2 py-2 text-center">
                      <div className="relative inline-block" data-menu={l.id}>
                        <button type="button" aria-label={`Actions for ${l.name}`} onClick={() => setMenu((m) => (m === l.id ? null : l.id))} className="rounded-md p-1 text-[#1a5cff] hover:bg-[#eef4ff]"><MoreHorizontal className="h-5 w-5" strokeWidth={2.6} /></button>
                        {menu === l.id && (
                          <div role="menu" className="absolute right-0 top-7 z-30 w-48 overflow-hidden rounded-xl border border-slate-100 bg-white py-1 text-left shadow-lg">
                            <MenuItem icon={<Pencil className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "location", id: l.id }); }}>Edit location</MenuItem>
                            {!l.headquarters && <MenuItem icon={<Star className="h-4 w-4" />} onClick={() => { setMenu(null); makeHq(l); }}>Set as headquarters</MenuItem>}
                            <MenuItem icon={<Power className="h-4 w-4" />} onClick={() => { setMenu(null); setLocationStatus(l); }}>{l.status === "Active" ? "Deactivate" : "Activate"}</MenuItem>
                            {!l.headquarters && <><div className="my-1 border-t border-slate-100" /><MenuItem danger icon={<Trash2 className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "removeLocation", id: l.id }); }}>Remove location</MenuItem></>}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {!open.length && <tr><td colSpan={6}><Empty>No office locations yet.</Empty></td></tr>}
              </tbody>
            </table>
          </div>
        </section>

        <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <div className="mb-2 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#0f2a6b]"><Clock className="h-5 w-5 text-[#2563eb]" strokeWidth={2.4} />Recent Organization Updates</h2>
            <button type="button" onClick={() => setModal({ kind: "updates" })} className="flex-none text-[12px] font-medium text-[#1a5cff] underline-offset-2 hover:underline">View All</button>
          </div>
          <ul className="divide-y divide-slate-100">{[...updates].sort((a, b) => b.at - a.at).slice(0, 4).map((u) => <UpdateRow key={u.id} u={u} />)}</ul>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#0f2a6b]"><Users className="h-5 w-5 fill-[#2563eb] text-[#2563eb]" />Primary Contacts</h2>
            <button type="button" onClick={() => setModal({ kind: "contacts" })} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11.5px] font-semibold text-[#1a3a8a] hover:bg-slate-50"><Pencil className="h-3.5 w-3.5" />Edit</button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {contacts.map((c) => (
              <button key={c.id} type="button" onClick={() => setModal({ kind: "contact", id: c.id })} className="flex items-center gap-3 rounded-xl border border-[#e3ebf8] p-3 text-left transition hover:border-[#bfd6fd] hover:bg-[#f8fbff]">
                <img src={c.photo} alt="" className="h-12 w-12 flex-none rounded-full object-cover" />
                <span className="min-w-0 leading-snug">
                  <span className="block text-[11px] font-semibold text-[#1d3a8a]">{c.role}</span>
                  <span className="flex items-center gap-1 truncate text-[12px] font-bold text-[#0f1b3d]">{c.name}{!c.verified && <span title="Details not confirmed" className="h-1.5 w-1.5 rounded-full bg-amber-500" />}</span>
                  <span className="block truncate text-[10.5px] text-[#3b5998]">{c.email}</span>
                  <span className="flex items-center gap-1 text-[10.5px] text-[#3b5998]"><Phone className="h-3 w-3 fill-[#1d3a8a] text-[#1d3a8a]" />{c.phone}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
        <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <h2 className="mb-3 flex items-center gap-2 text-[15px] font-bold text-[#0f2a6b]"><Zap className="h-5 w-5 fill-[#2563eb] text-[#2563eb]" />Quick Actions</h2>
          <div className="grid grid-cols-2 gap-2">
            <QuickTile icon={<Pencil className="h-5 w-5 text-[#2563eb]" strokeWidth={2.6} />} title="Edit Organization Info" sub="Update company details" onClick={() => { setEditInfo(true); window.scrollTo({ top: 300, behavior: "smooth" }); }} />
            <QuickTile icon={<MapPin className="h-5 w-5 fill-[#2563eb] text-white" />} title="Manage Locations" sub="Add or edit office locations" onClick={() => setModal({ kind: "location" })} />
            <QuickTile icon={<ImageIcon className="h-5 w-5 fill-[#2563eb] text-white" />} title="Update Brand Assets" sub="Upload logo or cover image" href="/settings/branding" />
            <QuickTile icon={<Users className="h-5 w-5 fill-[#2563eb] text-[#2563eb]" />} title="Manage Contacts" sub="Update key personnel" onClick={() => setModal({ kind: "contacts" })} />
          </div>
        </section>
      </div>

      {/* ---------------- modals ---------------- */}

      {modal?.kind === "location" && <LocationForm location={locations.find((l) => l.id === modal.id)} names={open.filter((l) => l.id !== modal.id).map((l) => l.name.toLowerCase())} onClose={() => setModal(null)} onSave={(l) => { saveLocation(l, modal.id); setModal(null); }} />}

      {modal?.kind === "removeLocation" && (() => {
        const l = locations.find((x) => x.id === modal.id);
        if (!l) return null;
        return (
          <ModalShell title={`Remove ${l.name}?`} onClose={() => setModal(null)}>
            <p className="text-[12.5px] text-slate-600">{l.employees ? `${l.employees} employees are assigned here. They'll no longer count toward the organization headcount until they're moved to another office.` : "This office will move to the closed offices list."}</p>
            <Footer><button type="button" onClick={() => setModal(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button><button type="button" onClick={() => closeLocation(l)} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"><Trash2 className="h-3.5 w-3.5" />Remove</button></Footer>
          </ModalShell>
        );
      })()}

      {modal?.kind === "closed" && (
        <ModalShell title="Closed offices" onClose={() => setModal(null)}>
          <ul className="divide-y divide-slate-100">
            {locations.filter((l) => l.closedAt).map((l) => (
              <li key={l.id} className="flex items-center gap-2 py-2 text-[12px]">
                <span className="min-w-0 flex-1"><span className="block font-semibold text-[#0f2a6b]">{l.name}</span><span className="block text-[11px] text-slate-500">{l.address} · closed {fmtDate(l.closedAt!)}</span></span>
                <button type="button" onClick={() => { setLocations((list) => list.map((x) => (x.id === l.id ? { ...x, closedAt: null, status: "Active" } : x))); log("Office location reopened", `${l.name} was reopened.`, "location"); setToast({ text: `${l.name} reopened.` }); }} className="rounded-md bg-[#eef4ff] px-2 py-1 text-[11px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Reopen</button>
              </li>
            ))}
          </ul>
        </ModalShell>
      )}

      {modal?.kind === "contacts" && <ContactsForm contacts={contacts} onClose={() => setModal(null)} onSave={(next) => { setContacts(() => next); log("Primary contacts updated", `${next.length} contacts saved.`, "contact"); setToast({ text: "Primary contacts saved." }); setModal(null); }} />}

      {modal?.kind === "contact" && (() => {
        const c = contacts.find((x) => x.id === modal.id);
        if (!c) return null;
        return (
          <ModalShell title={c.name} subtitle={c.role} onClose={() => setModal(null)}>
            <div className="flex items-center gap-3">
              <img src={c.photo} alt="" className="h-16 w-16 rounded-full object-cover" />
              <div className="text-[12.5px] leading-relaxed text-slate-600"><p>{c.email}</p><p>{c.phone}</p><p className={c.verified ? "text-emerald-600" : "text-amber-600"}>{c.verified ? "Details confirmed" : "Details not confirmed yet"}</p></div>
            </div>
            <Footer>
              <button type="button" onClick={() => { void navigator.clipboard?.writeText(c.email); setToast({ text: `${c.email} copied.` }); }} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Copy className="h-3.5 w-3.5" />Copy email</button>
              {!c.verified && <PrimaryButton onClick={() => { setContacts((l) => l.map((x) => (x.id === c.id ? { ...x, verified: true } : x))); log("Primary contacts updated", `${c.name}'s details were confirmed.`, "contact"); setToast({ text: `${c.name}'s details confirmed.` }); setModal(null); }}><CheckCircle2 className="h-3.5 w-3.5" />Mark as confirmed</PrimaryButton>}
            </Footer>
          </ModalShell>
        );
      })()}

      {modal?.kind === "updates" && (
        <ModalShell title="Organization updates" subtitle={`${updates.length} changes`} onClose={() => setModal(null)}>
          <ul className="max-h-[60vh] divide-y divide-slate-100 overflow-y-auto">{[...updates].sort((a, b) => b.at - a.at).map((u) => <UpdateRow key={u.id} u={u} />)}</ul>
        </ModalShell>
      )}

      {modal?.kind === "completion" && (
        <ModalShell title="Profile completion" subtitle={`${completion.pct}% complete`} onClose={() => setModal(null)}>
          <ul className="space-y-2">
            {completion.steps.map((s) => (
              <li key={s.key} className="flex items-start gap-2.5 text-[12.5px]">
                {s.done ? <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none fill-[#16a34a] text-white" /> : <Circle className="mt-0.5 h-4 w-4 flex-none text-slate-400" />}
                <span className="min-w-0 flex-1"><span className="font-semibold text-[#0f2a6b]">{s.label}</span> <span className="text-slate-400">· {s.weight}%</span><span className="block text-[11.5px] text-slate-500">{s.done ? "Complete" : s.hint}</span></span>
              </li>
            ))}
          </ul>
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

function Kpi({ icon, label, value, trend, href, onClick }: { icon: ReactNode; label: string; value: string; trend: number; href?: string; onClick?: () => void }) {
  const body = (
    <>
      <span className="flex h-10 w-10 flex-none items-center justify-center">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11.5px] font-medium leading-tight text-[#1d3a8a]">{label}</span>
        <span className="mt-1 block whitespace-nowrap text-[22px] font-extrabold leading-none tracking-tight text-[#1d40d8]">{value}</span>
        {trend === 0 ? <span className="mt-1.5 block text-[10.5px] text-[#3b5998]">No change</span> : (
          <span className={cn("mt-1.5 flex items-center gap-1 whitespace-nowrap text-[10.5px] leading-tight", trend > 0 ? "text-[#16a34a]" : "text-[#e11d48]")}>
            {trend > 0 ? <ArrowUp className="h-3 w-3" strokeWidth={2.6} /> : <ArrowDown className="h-3 w-3" strokeWidth={2.6} />}<span className="font-semibold">{Math.abs(trend)}%<span className="font-normal text-[#3b5998]"> vs. last month</span></span>
          </span>
        )}
      </span>
    </>
  );
  const cls = "flex items-center gap-3 rounded-2xl border border-[#e3ebf8] bg-white px-3 py-3 text-left shadow-[0_2px_8px_rgba(26,92,255,0.05)] transition-all hover:border-[#bfd6fd] hover:shadow-md";
  return href ? <Link href={href} className={cls}>{body}</Link> : <button type="button" onClick={onClick} className={cls}>{body}</button>;
}

function CardHead({ icon, title, onEdit, editing }: { icon: ReactNode; title: string; onEdit: () => void; editing: boolean }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#0f2a6b]">{icon}{title}</h2>
      <button type="button" onClick={onEdit} className={cn("inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11.5px] font-semibold", editing ? "border-[#1a5cff] bg-[#eef4ff] text-[#1a5cff]" : "border-slate-200 text-[#1a3a8a] hover:bg-slate-50")}>{editing ? <><X className="h-3.5 w-3.5" />Cancel</> : <><Pencil className="h-3.5 w-3.5" />Edit</>}</button>
    </div>
  );
}

const fieldCls = (editing: boolean, bad = false) => cn("h-8 w-full rounded-md border px-2.5 text-[11.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none", bad ? "border-rose-300 bg-rose-50" : editing ? "border-[#bfd6fd] bg-white" : "border-slate-200 bg-[#fafcff]");

function InfoCard({ profile, editing, setEditing, onSave }: { profile: OrgProfile; editing: boolean; setEditing: (v: boolean) => void; onSave: (p: Partial<OrgProfile>) => void }) {
  const [d, setD] = useState(profile);
  useEffect(() => { if (!editing) setD(profile); }, [editing, profile]);
  const bad = { website: !urlOk(d.website), supportEmail: !emailOk(d.supportEmail), phone: !phoneOk(d.phone), name: d.name.trim().length < 2, registrationId: !/^[A-Z0-9-]{4,20}$/i.test(d.registrationId.trim()), headquarters: d.headquarters.trim().length < 3 };
  const ok = !Object.values(bad).some(Boolean);
  const row = (label: string, node: ReactNode) => <div className="grid grid-cols-[104px_minmax(0,1fr)] items-center gap-2"><span className="text-[11.5px] text-[#1e3a6e]">{label}</span>{node}</div>;
  const text = (k: "name" | "registrationId" | "supportEmail" | "phone" | "headquarters") => <input value={d[k]} readOnly={!editing} maxLength={80} onChange={(e) => setD({ ...d, [k]: e.target.value })} className={fieldCls(editing, editing && bad[k])} />;
  return (
    <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
      <CardHead icon={<Building2 className="h-5 w-5 text-[#2563eb]" strokeWidth={2.2} />} title="Organization Information" onEdit={() => setEditing(!editing)} editing={editing} />
      <div className="space-y-2">
        {row("Organization Name", text("name"))}
        {row("Industry", editing ? <Native value={d.industry} onChange={(v) => setD({ ...d, industry: v })} options={INDUSTRIES} /> : <input value={d.industry} readOnly className={fieldCls(false)} />)}
        {row("Company Size", editing ? <Native value={d.companySize} onChange={(v) => setD({ ...d, companySize: v })} options={COMPANY_SIZES} /> : <input value={d.companySize} readOnly className={fieldCls(false)} />)}
        {row("Registration ID", text("registrationId"))}
        {row("Website", editing ? <input value={d.website} maxLength={100} onChange={(e) => setD({ ...d, website: e.target.value })} className={fieldCls(true, bad.website)} /> : <a href={profile.website} target="_blank" rel="noopener noreferrer" className="flex h-8 items-center gap-1.5 truncate px-1 text-[11.5px] text-[#1a5cff] hover:underline">{profile.website}<ExternalLink className="h-3.5 w-3.5 flex-none" /></a>)}
        {row("Support Email", text("supportEmail"))}
        {row("Phone", text("phone"))}
        {row("Headquarters", text("headquarters"))}
      </div>
      {editing && <div className="mt-3 flex justify-end gap-2"><button type="button" onClick={() => setEditing(false)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-[11.5px] font-semibold text-slate-600 hover:bg-slate-50">Cancel</button><button type="button" disabled={!ok} onClick={() => { onSave({ ...d, name: d.name.trim(), website: d.website.trim(), supportEmail: d.supportEmail.trim(), phone: d.phone.trim(), registrationId: d.registrationId.trim().toUpperCase(), headquarters: d.headquarters.trim() }); setEditing(false); }} className="rounded-lg bg-[#1a5cff] px-3 py-1.5 text-[11.5px] font-semibold text-white hover:bg-[#1450e6] disabled:opacity-40">Save</button></div>}
    </section>
  );
}

function LearningCard({ profile, editing, setEditing, onSave }: { profile: OrgProfile; editing: boolean; setEditing: (v: boolean) => void; onSave: (p: Partial<OrgProfile>, detail: string) => void }) {
  const [d, setD] = useState(profile);
  useEffect(() => { if (!editing) setD(profile); }, [editing, profile]);
  const certOk = /\{(EmployeeName|CourseName|Date)\}/.test(d.certificateFormat);
  const idOk = /#/.test(d.employeeIdFormat) && d.employeeIdFormat.trim().length <= 20;
  const row = (label: string, node: ReactNode) => <div className="grid grid-cols-[122px_minmax(0,1fr)] items-center gap-2"><span className="text-[11.5px] text-[#1e3a6e]">{label}</span>{node}</div>;
  const changed = (["timeZone", "language", "learningYearStart", "autoEnrollment", "certificateFormat", "employeeIdFormat"] as const).filter((k) => d[k] !== profile[k]);
  const LABEL: Record<string, string> = { timeZone: "time zone", language: "language", learningYearStart: "learning year start", autoEnrollment: "auto-enrollment", certificateFormat: "certificate naming", employeeIdFormat: "employee ID format" };
  return (
    <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
      <CardHead icon={<Settings className="h-5 w-5 fill-[#2563eb] text-white" />} title="Learning Profile Settings" onEdit={() => setEditing(!editing)} editing={editing} />
      <div className="space-y-2.5">
        {row("Default Time Zone", <Native value={d.timeZone} onChange={(v) => setD({ ...d, timeZone: v })} options={PROFILE_TIME_ZONES} disabled={!editing} />)}
        {row("Language", <Native value={d.language} onChange={(v) => setD({ ...d, language: v })} options={PROFILE_LANGUAGES} disabled={!editing} />)}
        {row("Learning Year Start", <Native value={d.learningYearStart} onChange={(v) => setD({ ...d, learningYearStart: v })} options={MONTH_NAMES} disabled={!editing} />)}
        {row("Auto-Enrollment Enabled", <label className={cn("flex items-start gap-2", editing ? "cursor-pointer" : "cursor-default")}>
          <button type="button" role="switch" aria-checked={d.autoEnrollment} disabled={!editing} onClick={() => setD({ ...d, autoEnrollment: !d.autoEnrollment })} className={cn("relative mt-0.5 h-5 w-9 flex-none rounded-full transition", d.autoEnrollment ? "bg-[#1a5cff]" : "bg-slate-300", !editing && "opacity-80")}><span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition", d.autoEnrollment ? "left-[18px]" : "left-0.5")} /></button>
          <span className="text-[10.5px] leading-tight text-[#3b5998]">Automatically enroll new employees in mandatory training</span>
        </label>)}
        {row("Certificate Naming Format", <input value={d.certificateFormat} readOnly={!editing} maxLength={60} onChange={(e) => setD({ ...d, certificateFormat: e.target.value })} className={fieldCls(editing, editing && !certOk)} />)}
        {row("Employee ID Format", <input value={d.employeeIdFormat} readOnly={!editing} maxLength={20} onChange={(e) => setD({ ...d, employeeIdFormat: e.target.value })} className={fieldCls(editing, editing && !idOk)} />)}
      </div>
      {editing ? (
        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="text-[10px] text-slate-500">Use {"{EmployeeName}"}, {"{CourseName}"}, {"{Date}"} and # for digits.</span>
          <button type="button" disabled={!certOk || !idOk || !changed.length} onClick={() => { onSave(d, `${changed.map((k) => LABEL[k]).join(", ")} updated.`.replace(/^./, (c) => c.toUpperCase())); setEditing(false); }} className="rounded-lg bg-[#1a5cff] px-3 py-1.5 text-[11.5px] font-semibold text-white hover:bg-[#1450e6] disabled:opacity-40">Save</button>
        </div>
      ) : <p className="mt-3 flex items-center gap-1.5 text-[10.5px] text-[#3b5998]"><Info className="h-3.5 w-3.5 fill-[#2563eb] text-white" />These settings apply to all learning programs across your organization.</p>}
    </section>
  );
}

function ColorRow({ value, editing, onSave }: { value: string; editing: boolean; onSave: (c: string) => void }) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value, editing]);
  return (
    <div className="flex items-center gap-2">
      <label className="relative h-8 w-8 flex-none cursor-pointer overflow-hidden rounded-md" style={{ background: isHex(v) ? v : value }}>
        <input type="color" value={isHex(v) ? v : value} onChange={(e) => { setV(e.target.value.toUpperCase()); if (!editing) onSave(e.target.value.toUpperCase()); }} className="absolute inset-0 cursor-pointer opacity-0" aria-label="Pick brand color" />
      </label>
      <input value={v} readOnly={!editing} maxLength={7} onChange={(e) => setV(e.target.value)} className={cn(fieldCls(editing, editing && !isHex(v)), "w-[96px] font-mono uppercase")} />
      {editing ? <button type="button" disabled={!isHex(v) || v.toUpperCase() === value.toUpperCase()} onClick={() => onSave(v.toUpperCase())} className="rounded-md bg-[#1a5cff] px-2.5 py-1.5 text-[11px] font-semibold text-white disabled:opacity-40">Save</button>
        : <Link href="/settings/branding" aria-label="Open branding settings" className="rounded-md p-1.5 text-[#1a5cff] hover:bg-[#eef4ff]"><ExternalLink className="h-4 w-4" /></Link>}
    </div>
  );
}

function Ring({ value }: { value: number }) {
  const r = 30;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-[84px] w-[84px] flex-none">
      <svg viewBox="0 0 76 76" className="h-full w-full -rotate-90"><circle cx="38" cy="38" r={r} fill="none" stroke="#e6f6f1" strokeWidth="8" /><circle cx="38" cy="38" r={r} fill="none" stroke="#14b8a6" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(value / 100) * c} ${c}`} /></svg>
      <span className="absolute inset-0 flex items-center justify-center text-[19px] font-extrabold text-[#0f766e]">{value}%</span>
    </div>
  );
}

const UPDATE_ICON: Record<OrgProfileUpdate["kind"], ReactNode> = {
  info: <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#dcfce7]"><Pencil className="h-3.5 w-3.5 text-[#16a34a]" strokeWidth={2.6} /></span>,
  location: <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#e0e7ff]"><MapPin className="h-3.5 w-3.5 fill-[#4f46e5] text-white" /></span>,
  brand: <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#f3e8ff]"><ImageIcon className="h-3.5 w-3.5 text-[#9333ea]" strokeWidth={2.4} /></span>,
  learning: <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#dcfce7]"><Settings className="h-3.5 w-3.5 text-[#16a34a]" strokeWidth={2.6} /></span>,
  contact: <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#e0f2fe]"><Users className="h-3.5 w-3.5 text-[#0284c7]" strokeWidth={2.6} /></span>,
};
function UpdateRow({ u }: { u: OrgProfileUpdate }) {
  return (
    <li className="flex items-start gap-2.5 py-2">
      <span className="flex-none">{UPDATE_ICON[u.kind]}</span>
      <span className="min-w-0 flex-1 leading-snug"><span className="block text-[12px] font-semibold text-[#1d3a8a]">{u.title}</span><span className="block truncate text-[10.5px] text-[#3b5998]">{u.detail}</span></span>
      <span className="flex-none whitespace-nowrap text-[10.5px] text-[#3b5998]">{ago(u.at)}</span>
    </li>
  );
}

function QuickTile({ icon, title, sub, onClick, href }: { icon: ReactNode; title: string; sub: string; onClick?: () => void; href?: string }) {
  const cls = "flex items-start gap-2.5 rounded-xl border border-[#dbe6fb] bg-white px-3 py-2.5 text-left transition hover:border-[#bfd6fd] hover:bg-[#f5f8ff]";
  const body = <><span className="flex-none pt-0.5">{icon}</span><span className="min-w-0 leading-tight"><span className="block text-[12px] font-semibold text-[#1d4ed8]">{title}</span><span className="mt-0.5 block text-[10px] text-[#3b5998]">{sub}</span></span></>;
  return href ? <Link href={href} className={cls}>{body}</Link> : <button type="button" onClick={onClick} className={cls}>{body}</button>;
}

function Native({ value, onChange, options, disabled }: { value: string; onChange: (v: string) => void; options: readonly string[]; disabled?: boolean }) {
  return (
    <span className="relative block">
      <select value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} className={cn("h-8 w-full appearance-none rounded-md border px-2.5 pr-7 text-[11.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none disabled:opacity-100", disabled ? "border-slate-200 bg-[#fafcff]" : "border-[#bfd6fd] bg-white")}>{options.map((o) => <option key={o}>{o}</option>)}</select>
      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
    </span>
  );
}

const inputCls = "h-9 rounded-lg border border-slate-200 px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none";
function LocationForm({ location, names, onClose, onSave }: { location?: OfficeLocation; names: string[]; onClose: () => void; onSave: (l: Omit<OfficeLocation, "id" | "createdAt" | "closedAt" | "employeesLastMonth">) => void }) {
  const [f, setF] = useState({ name: location?.name ?? "", city: location?.city ?? "", address: location?.address ?? "", employees: String(location?.employees ?? ""), status: location?.status ?? ("Active" as OfficeLocation["status"]), headquarters: location?.headquarters ?? false });
  const n = Number(f.employees);
  const dup = names.includes(f.name.trim().toLowerCase());
  const ok = f.name.trim().length >= 3 && !dup && f.city.trim().length >= 2 && f.address.trim().length >= 6 && Number.isInteger(n) && n >= 0 && n <= 100_000 && f.employees !== "" && !(location?.headquarters && f.status === "Inactive");
  return (
    <ModalShell title={location ? `Edit ${location.name}` : "Add location"} subtitle="Employees here count toward the organization headcount" onClose={onClose}>
      <div className="grid grid-cols-2 gap-3 text-xs font-medium text-slate-600">
        <label className="flex flex-col gap-1">Location name<input value={f.name} maxLength={60} onChange={(e) => setF({ ...f, name: e.target.value })} className={inputCls} />{dup && <span className="text-[11px] text-rose-600">That name is already used.</span>}</label>
        <label className="flex flex-col gap-1">City<input value={f.city} maxLength={60} onChange={(e) => setF({ ...f, city: e.target.value })} placeholder="e.g. Toronto, ON" className={inputCls} /></label>
        <label className="col-span-2 flex flex-col gap-1">Address<input value={f.address} maxLength={120} onChange={(e) => setF({ ...f, address: e.target.value })} className={inputCls} /></label>
        <label className="flex flex-col gap-1">Employees<input type="number" min={0} value={f.employees} onChange={(e) => setF({ ...f, employees: e.target.value })} className={inputCls} /></label>
        <label className="flex flex-col gap-1">Status<Native value={f.status} onChange={(v) => setF({ ...f, status: v as OfficeLocation["status"] })} options={["Active", "Inactive"]} /></label>
        <label className="col-span-2 flex items-center gap-2"><input type="checkbox" checked={f.headquarters} disabled={location?.headquarters} onChange={(e) => setF({ ...f, headquarters: e.target.checked })} className="h-3.5 w-3.5 accent-[#1a5cff]" />This is the headquarters</label>
      </div>
      {location?.headquarters && f.status === "Inactive" && <p className="mt-2 text-[11.5px] text-rose-600">The headquarters must stay active.</p>}
      <Footer>
        <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
        <PrimaryButton disabled={!ok} onClick={() => onSave({ name: f.name.trim(), city: f.city.trim(), address: f.address.trim(), employees: n, status: f.headquarters ? "Active" : f.status, headquarters: f.headquarters })}>{location ? "Save" : "Add location"}</PrimaryButton>
      </Footer>
    </ModalShell>
  );
}

function ContactsForm({ contacts, onClose, onSave }: { contacts: OrgContact[]; onClose: () => void; onSave: (c: OrgContact[]) => void }) {
  const [list, setList] = useState(contacts);
  const set = (id: string, patch: Partial<OrgContact>) => setList((l) => l.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  const ok = list.every((c) => c.name.trim().length >= 2 && c.role.trim().length >= 2 && emailOk(c.email) && phoneOk(c.phone));
  return (
    <ModalShell title="Primary contacts" subtitle="Key people for HR-L&D, IT and compliance questions" onClose={onClose}>
      <div className="max-h-[56vh] space-y-3 overflow-y-auto pr-1">
        {list.map((c) => (
          <div key={c.id} className="grid grid-cols-2 gap-2 rounded-lg border border-slate-100 p-2.5 text-[11px] font-medium text-slate-600">
            <label className="flex flex-col gap-1">Role<input value={c.role} maxLength={40} onChange={(e) => set(c.id, { role: e.target.value })} className={inputCls} /></label>
            <label className="flex flex-col gap-1">Name<input value={c.name} maxLength={50} onChange={(e) => set(c.id, { name: e.target.value })} className={inputCls} /></label>
            <label className="flex flex-col gap-1">Email<input value={c.email} maxLength={80} onChange={(e) => set(c.id, { email: e.target.value })} className={cn(inputCls, !emailOk(c.email) && "border-rose-300")} /></label>
            <label className="flex flex-col gap-1">Phone<input value={c.phone} maxLength={24} onChange={(e) => set(c.id, { phone: e.target.value })} className={cn(inputCls, !phoneOk(c.phone) && "border-rose-300")} /></label>
            <label className="col-span-2 flex items-center gap-2"><input type="checkbox" checked={c.verified} onChange={(e) => set(c.id, { verified: e.target.checked })} className="h-3.5 w-3.5 accent-[#1a5cff]" />Details confirmed with {c.name.split(" ")[0] || "the contact"}</label>
          </div>
        ))}
      </div>
      <Footer>
        <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
        <PrimaryButton disabled={!ok} onClick={() => onSave(list.map((c) => ({ ...c, name: c.name.trim(), role: c.role.trim(), email: c.email.trim(), phone: c.phone.trim() })))}>Save contacts</PrimaryButton>
      </Footer>
    </ModalShell>
  );
}
