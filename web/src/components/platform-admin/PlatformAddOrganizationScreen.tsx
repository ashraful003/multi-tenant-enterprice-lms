"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Building2,
  Calculator,
  Calendar,
  Check,
  CheckCircle2,
  CircleCheck,
  CreditCard,
  Eye,
  EyeOff,
  FileCheck2,
  FileText,
  Info,
  Minus,
  Palette,
  Plus,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  Users,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { cn } from "@/lib/utils";
import { HeroBackdrop } from "@/components/layout/HeroBackdrop";
import type { DirectoryOrganization, OrgIndustry, OrgPlanTier } from "./PlatformOrganizationsScreen";
import { accountStorage } from "@/lib/clientStorage";
import { passwordRules } from "@/lib/password";

const wizardSteps = [
  { id: 0, label: "Basic Info", stepNumber: 1 },
  { id: 1, label: "Admin Account", stepNumber: 2 },
  { id: 2, label: "Subscription & Seats", stepNumber: 3 },
  { id: 3, label: "Branding & Domain", stepNumber: 4 },
  { id: 4, label: "Review & Create", stepNumber: 5 },
];

const industryOptions = [
  "Select industry",
  "Technology",
  "Healthcare",
  "Manufacturing",
  "Education",
  "Finance",
  "Retail",
  "Energy",
  "Telecommunications",
  "Professional Services",
  "Other",
];

const companySizeOptions = [
  "Select company size",
  "1 - 50 employees",
  "51 - 200 employees",
  "201 - 500 employees",
  "501 - 1,000 employees",
  "1,000+ employees",
];

const countryOptions = [
  "Select country",
  "United States",
  "United Kingdom",
  "Canada",
  "Bangladesh",
  "Singapore",
  "Australia",
  "Germany",
  "France",
  "Japan",
  "India",
  "Other",
];

const countryCodes = [
  { code: "+1", flag: "🇺🇸", country: "US" },
  { code: "+44", flag: "🇬🇧", country: "UK" },
  { code: "+880", flag: "🇧🇩", country: "BD" },
  { code: "+61", flag: "🇦🇺", country: "AU" },
  { code: "+65", flag: "🇸🇬", country: "SG" },
  { code: "+49", flag: "🇩🇪", country: "DE" },
  { code: "+33", flag: "🇫🇷", country: "FR" },
  { code: "+81", flag: "🇯🇵", country: "JP" },
];

const roleOptions = [
  "Organization Admin",
  "HR-L&D Manager",
  "IT Administrator",
  "Executive Sponsor",
  "Billing Contact",
];

const planOptions = ["Select a plan", "Starter", "Growth", "Business", "Enterprise"];

const billingOptions = ["Monthly", "Quarterly", "Annual"];

const presetColors = [
  "#2563EB", // Brand Blue
  "#1A5CFF", // Electric Blue
  "#7C3AED", // Purple
  "#059669", // Emerald
  "#D97706", // Amber
  "#DC2626", // Red
  "#0284C7", // Sky Blue
  "#4F46E5", // Indigo
];

const planPricingMap: Record<string, number> = {
  Starter: 4,
  Growth: 6,
  Business: 10,
  Enterprise: 15,
};

export function PlatformAddOrganizationScreen() {
  const router = useRouter();

  // Active Wizard Step
  const [activeStep, setActiveStep] = useState<number>(0);

  // Form Fields - Organization Information
  const [orgName, setOrgName] = useState("");
  const [industry, setIndustry] = useState("Select industry");
  const [companySize, setCompanySize] = useState("Select company size");
  const [contactEmail, setContactEmail] = useState("");
  const [countryCode, setCountryCode] = useState("+1");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState("Select country");

  // Form Fields - Organization Admin
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  // optional temporary password (must be changed at first sign-in); never pre-filled, never saved in drafts
  const [adminPassword, setAdminPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState("Organization Admin");

  // Form Fields - Subscription Setup
  const [plan, setPlan] = useState("Select a plan");
  const [seats, setSeats] = useState<number>(50);
  const [billingCycle, setBillingCycle] = useState("Monthly");
  const [startDate, setStartDate] = useState("Jun 14, 2025");
  const [freeTrial, setFreeTrial] = useState<boolean>(true);

  // Form Fields - Branding & Access
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [brandColor, setBrandColor] = useState("#2563EB");
  const [subdomain, setSubdomain] = useState("");
  const [enableSso, setEnableSso] = useState(false);

  // Form Fields - Compliance / Notes
  const [tags, setTags] = useState<string[]>(["enterprise", "education"]);
  const [tagInput, setTagInput] = useState("");
  const [notes, setNotes] = useState("");

  // Modals & Feedback
  const [securityModalOpen, setSecurityModalOpen] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<"success" | "info" | "warning">("success");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const colorInputRef = useRef<HTMLInputElement>(null);

  // Auto-generate subdomain from organization name if not manually edited
  const [subdomainTouched, setSubdomainTouched] = useState(false);

  function notify(msg: string, type: "success" | "info" | "warning" = "success") {
    setToastMessage(msg);
    setToastType(type);
  }

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 3500);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  // Load saved draft on mount from server database (fallback to localStorage)
  useEffect(() => {
    let mounted = true;
    async function loadSavedDraft() {
      let draftData: any = null;
      try {
        const res = await fetch("/api/platform/organizations/draft");
        if (res.ok) {
          const body = await res.json();
          if (body.ok && body.draft) {
            draftData = body.draft;
          }
        }
      } catch {
        // network or server error
      }

      if (!draftData) {
        try {
          const saved = accountStorage.get("proshikhon_new_org_draft");
          if (saved) draftData = JSON.parse(saved);
        } catch {
          // ignore
        }
      }

      if (draftData && mounted) {
        if (draftData.orgName) setOrgName(draftData.orgName);
        if (draftData.industry) setIndustry(draftData.industry);
        if (draftData.companySize) setCompanySize(draftData.companySize);
        if (draftData.contactEmail) setContactEmail(draftData.contactEmail);
        if (draftData.countryCode) setCountryCode(draftData.countryCode);
        if (draftData.phone) setPhone(draftData.phone);
        if (draftData.country) setCountry(draftData.country);
        if (draftData.adminName) setAdminName(draftData.adminName);
        if (draftData.adminEmail) setAdminEmail(draftData.adminEmail);
        if (draftData.role) setRole(draftData.role);
        if (draftData.plan) setPlan(draftData.plan);
        if (typeof draftData.seats === "number") setSeats(draftData.seats);
        if (draftData.billingCycle) setBillingCycle(draftData.billingCycle);
        if (draftData.startDate) setStartDate(draftData.startDate);
        if (typeof draftData.freeTrial === "boolean") setFreeTrial(draftData.freeTrial);
        if (draftData.logoPreview) setLogoPreview(draftData.logoPreview);
        if (draftData.brandColor) setBrandColor(draftData.brandColor);
        if (draftData.subdomain) setSubdomain(draftData.subdomain);
        if (typeof draftData.enableSso === "boolean") setEnableSso(draftData.enableSso);
        if (Array.isArray(draftData.tags)) setTags(draftData.tags);
        if (draftData.notes) setNotes(draftData.notes);
        if (typeof draftData.activeStep === "number") setActiveStep(draftData.activeStep);
      }
    }

    loadSavedDraft();
    return () => {
      mounted = false;
    };
  }, []);

  function handleOrgNameChange(val: string) {
    setOrgName(val);
    if (!subdomainTouched) {
      const slug = val
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "")
        .slice(0, 24);
      setSubdomain(slug);
    }
  }

  function handleLogoSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      notify("Logo file must be under 2MB.", "warning");
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const res = event.target?.result as string;
      setLogoPreview(res);
      notify("Logo uploaded successfully!", "success");
    };
    reader.readAsDataURL(file);
  }

  function handleAddTag() {
    const trimmed = tagInput.trim().toLowerCase();
    if (!trimmed) return;
    if (tags.includes(trimmed)) {
      setTagInput("");
      return;
    }
    setTags([...tags, trimmed]);
    setTagInput("");
  }

  function handleRemoveTag(tagToRemove: string) {
    setTags(tags.filter((t) => t !== tagToRemove));
  }

  /** 16 characters from the browser's cryptographic RNG, with every character type the password policy needs. */
  function generateRandomPassword() {
    const sets = ["abcdefghjkmnpqrstuvwxyz", "ABCDEFGHJKLMNPQRSTUVWXYZ", "23456789", "!@#$%&*?"];
    const all = sets.join("");
    const rand = (n: number) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
    const chars = [...sets.map((set) => set[rand(set.length)]), ...Array.from({ length: 12 }, () => all[rand(all.length)])];
    for (let i = chars.length - 1; i > 0; i--) {
      const j = rand(i + 1);
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    const pwd = chars.join("");
    setAdminPassword(pwd);
    notify("Secure temporary password generated!", "info");
  }

  // Cost calculation
  const calculatedCost = useMemo(() => {
    if (!plan || plan === "Select a plan") return null;
    const perSeat = planPricingMap[plan] || 0;
    let total = perSeat * seats;
    if (billingCycle === "Annual") {
      total = Math.round(total * 0.8); // 20% annual discount
    }
    return {
      perSeat,
      total,
      period: billingCycle === "Annual" ? "mo (billed annually)" : "mo",
    };
  }, [plan, seats, billingCycle]);

  // Save Draft Action (persists to local server database + localStorage)
  async function handleSaveDraft() {
    const draft = {
      orgName,
      industry,
      companySize,
      contactEmail,
      countryCode,
      phone,
      country,
      adminName,
      adminEmail,
      role,
      plan,
      seats,
      billingCycle,
      startDate,
      freeTrial,
      logoPreview,
      brandColor,
      subdomain,
      enableSso,
      tags,
      notes,
      activeStep,
    };
    try {
      accountStorage.set("proshikhon_new_org_draft", JSON.stringify(draft));
      const res = await fetch("/api/platform/organizations/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draft }),
      });
      if (res.ok) {
        notify("Draft configuration saved to server database!", "success");
      } else {
        notify("Draft saved to local storage.", "info");
      }
    } catch {
      notify("Draft saved to local storage.", "info");
    }
  }

  // Final submit / create (persists to SQLite server DB and propagates across screens)
  async function handleFinalCreate() {
    // Validation
    if (!orgName.trim()) {
      notify("Please enter an Organization Name.", "warning");
      setActiveStep(0);
      return;
    }
    if (!contactEmail.trim()) {
      notify("Please enter a Contact Email.", "warning");
      setActiveStep(0);
      return;
    }
    // the organization admin signs in with this email and password, so both are required
    if (!/^\S+@\S+\.\S+$/.test((adminEmail.trim() || contactEmail.trim()))) {
      notify("Enter a valid email for the organization admin.", "warning");
      setActiveStep(0);
      return;
    }
    const failedRule = passwordRules.find((r) => !r.test(adminPassword));
    if (failedRule) {
      notify(adminPassword ? `Admin password: ${failedRule.label.toLowerCase()}.` : "Set a sign-in password for the organization admin.", "warning");
      setActiveStep(0);
      return;
    }

    const newOrgId = `org-${Date.now()}`;
    const code = orgName
      .trim()
      .split(/\s+/)
      .map((w) => w[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "OR";

    const orgRecord: DirectoryOrganization = {
      id: newOrgId,
      code,
      name: orgName.trim(),
      admin: adminName.trim() || "Organization Admin",
      adminEmail: adminEmail.trim() || contactEmail.trim(),
      domain: subdomain ? `${subdomain}.proshikhon.com` : `${code.toLowerCase()}.proshikhon.com`,
      industry: (industry !== "Select industry" ? industry : "Technology") as OrgIndustry,
      plan: (plan !== "Select a plan" ? plan : "Business") as OrgPlanTier,
      activeLearners: 0,
      seatsUsed: 0,
      seatsTotal: seats,
      seatPercent: 0,
      status: freeTrial ? "Trial" : "Active",
      renewalDate: startDate || "Jun 14, 2025",
      renewalSortKey: "2025-06-14",
      addedSortOrder: 0,
    };

    try {
      // 1. Post to local server database API
      const res = await fetch("/api/platform/organizations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organization: orgRecord,
          adminUser: {
            name: adminName.trim() || "Organization Admin",
            email: adminEmail.trim() || contactEmail.trim(),
            role: "org_admin",
            password: adminPassword,
          },
        }),
      });

      if (!res.ok) {
        // e.g. the admin email already belongs to an account, or the password is too weak — nothing was created
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        notify(body.error ?? "The organization could not be created.", "warning");
        return;
      }

      // 2. Clear draft from server database
      await fetch("/api/platform/organizations/draft", { method: "DELETE" }).catch(() => {});

      // 3. Clear this admin's draft from local storage
      accountStorage.remove("proshikhon_new_org_draft");

      // 4. Notify all open platform admin screens
      window.dispatchEvent(
        new CustomEvent("proshikhon-organizations-changed", { detail: { organization: orgRecord } }),
      );

      notify(
`Organization "${orgName}" created. ${adminName.trim() || "The admin"} can sign in with ${adminEmail.trim() || contactEmail.trim()} and the password you set (they'll choose a new one at first sign-in).`,
        "success",
      );
      setTimeout(() => {
        router.push("/platform-admin/organizations");
      }, 1000);
    } catch (err) {
      // never pretend it worked: the organization only exists once the server has saved it
      console.error("Failed to create organization on server:", err);
      notify("Couldn't reach the server — the organization was not created. Your draft is kept; try again.", "warning");
    }
  }

  // Handle Continue button action
  function handleContinue() {
    if (activeStep < 4) {
      setActiveStep((prev) => prev + 1);
      const nextStepName = wizardSteps[activeStep + 1]?.label;
      notify(`Advanced to Step ${activeStep + 2}: ${nextStepName}`, "info");
    } else {
      setConfirmModalOpen(true);
    }
  }

  return (
    <AppShell
      screenLabel="Screen 3"
      searchPlaceholder="Search organizations, users, courses, or anything..."
      navVariant="platform"
      sidebarFooter={["Building a smarter workforce together.", "Learn · Grow · Perform"]}
      headerTitle="Platform Admin"
      headerBadge="Platform Admin — Screen 3"
      user={{ name: "Platform Admin", org: "Proshikhon" }}
    >
      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          className={cn(
            "fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-medium shadow-xl transition-all animate-in fade-in slide-in-from-bottom-3",
            toastType === "success" && "border border-emerald-200 bg-emerald-50 text-emerald-800",
            toastType === "warning" && "border border-amber-200 bg-amber-50 text-amber-800",
            toastType === "info" && "border border-blue-200 bg-blue-50 text-blue-800",
          )}
        >
          {toastType === "success" && <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />}
          {toastType === "warning" && <Info className="h-4.5 w-4.5 text-amber-600" />}
          {toastType === "info" && <Sparkles className="h-4.5 w-4.5 text-blue-600" />}
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="ml-2 rounded-lg p-0.5 hover:bg-black/5"
            aria-label="Dismiss"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Hero Banner (Exact 1:1 match with Alpine Mountain artwork & Tagline) */}
      <section className="relative overflow-hidden rounded-2xl border border-[#dce8fd] bg-[linear-gradient(90deg,#e8f2ff_0%,#ecf4ff_45%,#e3effe_100%)] px-6 py-6 shadow-[0_1px_3px_rgba(15,27,61,0.04)] sm:px-8">
        <HeroBackdrop />

        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="flex flex-wrap items-center gap-3 text-2xl font-bold tracking-tight text-[#0f1b3d] sm:text-3xl lg:text-[32px]">
              Add Organization
              <span className="rounded-full bg-[#e8f0fe] px-3.5 py-1 text-xs font-semibold text-[#1a5cff]">
                Platform Admin — Screen 3
              </span>
            </h1>
            <p className="mt-2 text-sm text-[#475569] sm:text-[15px]">
              Create a new tenant organization and configure access, seats, branding, and subscription details.
            </p>
          </div>

          <div className="hidden max-w-[240px] flex-none text-right leading-tight lg:block">
            <p className="text-[15px] font-semibold text-[#1e293b]">
              Empower
              <br />
              organizations to learn,
              <br />
              grow and perform.
            </p>
            <span className="mt-2 inline-block h-0.5 w-10 rounded-full bg-[#1a5cff]" />
          </div>
        </div>
      </section>

      {/* Wizard Stepper Card */}
      <div className="rounded-xl border border-[#e2e8f0] bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.03)] sm:p-5">
        <div className="flex items-center justify-between overflow-x-auto no-scrollbar py-1">
          {wizardSteps.map((step, idx) => {
            const isDone = idx < activeStep;
            const isActive = idx === activeStep;

            return (
              <div key={step.id} className="flex flex-1 items-center last:flex-none">
                <button
                  type="button"
                  onClick={() => {
                    setActiveStep(idx);
                    notify(`Jumped to step ${step.stepNumber}: ${step.label}`, "info");
                  }}
                  className="group flex items-center gap-2.5 text-left transition-opacity hover:opacity-80"
                >
                  <span
                    className={cn(
                      "flex h-7 w-7 flex-none items-center justify-center rounded-full text-xs font-bold transition-all",
                      isActive
                        ? "bg-[#1a5cff] text-white shadow-sm ring-4 ring-[#1a5cff]/15"
                        : isDone
                          ? "bg-emerald-500 text-white"
                          : "bg-[#e2e8f0] text-[#64748b] group-hover:bg-[#cbd5e1]",
                    )}
                  >
                    {isDone ? <Check className="h-3.5 w-3.5" /> : step.stepNumber}
                  </span>
                  <span
                    className={cn(
                      "whitespace-nowrap text-xs font-semibold sm:text-[13.5px]",
                      isActive ? "text-[#1a5cff]" : isDone ? "text-[#0f1b3d]" : "text-[#64748b]",
                    )}
                  >
                    {step.label}
                  </span>
                </button>

                {idx < wizardSteps.length - 1 && (
                  <div className="mx-3 h-[1px] flex-1 min-w-[20px] bg-[#e2e8f0] sm:mx-4" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column Section */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Column (8 cols): Form Cards */}
        <div className="flex flex-col gap-5 lg:col-span-8">
          {/* Card 1: Organization Information */}
          <section className="rounded-xl border border-[#e2e8f0] bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.03)] sm:p-6">
            <div className="mb-5 flex items-start gap-3">
              <span className="flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-[#eef4fe] text-[#1a5cff]">
                <Building2 className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-[15px] font-bold text-[#0f1b3d] sm:text-base">Organization Information</h2>
                <p className="text-xs text-[#64748b] sm:text-[13px]">Basic details about the organization.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {/* Org Name */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0f1b3d]">
                  Organization Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={orgName}
                  onChange={(e) => handleOrgNameChange(e.target.value)}
                  placeholder="e.g. Acme Corporation"
                  className="h-10 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#0f1b3d] placeholder:text-[#94a3b8] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/15"
                />
              </div>

              {/* Industry */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0f1b3d]">
                  Industry <span className="text-rose-500">*</span>
                </label>
                <select
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/15"
                >
                  {industryOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              {/* Company Size */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0f1b3d]">
                  Company Size <span className="text-rose-500">*</span>
                </label>
                <select
                  value={companySize}
                  onChange={(e) => setCompanySize(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/15"
                >
                  {companySizeOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              {/* Contact Email */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0f1b3d]">
                  Contact Email <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="e.g. contact@acme.com"
                  className="h-10 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#0f1b3d] placeholder:text-[#94a3b8] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/15"
                />
              </div>

              {/* Phone Number */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0f1b3d]">Phone Number</label>
                <div className="flex gap-2">
                  <select
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="h-10 w-24 flex-none rounded-lg border border-[#cbd5e1] bg-white px-2 text-[13px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/15"
                  >
                    {countryCodes.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.flag} {c.code}
                      </option>
                    ))}
                  </select>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(201) 555-0123"
                    className="h-10 flex-1 rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#0f1b3d] placeholder:text-[#94a3b8] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/15"
                  />
                </div>
              </div>

              {/* Country / Region */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0f1b3d]">
                  Country / Region <span className="text-rose-500">*</span>
                </label>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/15"
                >
                  {countryOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Card 2: Organization Admin */}
          <section className="rounded-xl border border-[#e2e8f0] bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.03)] sm:p-6">
            <div className="mb-5 flex items-start gap-3">
              <span className="flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-[#eef4fe] text-[#1a5cff]">
                <Users className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-[15px] font-bold text-[#0f1b3d] sm:text-base">Organization Admin</h2>
                <p className="text-xs text-[#64748b] sm:text-[13px]">
                  Create the primary admin account for this organization.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {/* Admin Full Name */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0f1b3d]">
                  Admin Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  placeholder="e.g. Sarah Khan"
                  className="h-10 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#0f1b3d] placeholder:text-[#94a3b8] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/15"
                />
              </div>

              {/* Work Email */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0f1b3d]">
                  Work Email <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="e.g. admin@acme.com"
                  className="h-10 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#0f1b3d] placeholder:text-[#94a3b8] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/15"
                />
              </div>

              {/* Temporary Password */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="block text-xs font-semibold text-[#0f1b3d]">
                    Sign-in Password <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={generateRandomPassword}
                    className="text-[11px] font-semibold text-[#1a5cff] hover:underline"
                    title="Generate secure random password"
                  >
                    Generate
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="The admin signs in with this password"
                    className="h-10 w-full rounded-lg border border-[#cbd5e1] bg-white pl-3 pr-10 text-[13px] text-[#0f1b3d] placeholder:text-[#94a3b8] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <ul className="mt-1.5 grid grid-cols-1 gap-x-3 gap-y-0.5 sm:grid-cols-2">
                  {passwordRules.map((r) => (
                    <li key={r.id} className={cn("text-[10.5px]", r.test(adminPassword) ? "text-emerald-600" : "text-slate-400")}>{r.test(adminPassword) ? "✓" : "•"} {r.label}</li>
                  ))}
                </ul>
                <p className="mt-1 text-[10.5px] text-slate-500">They&apos;ll be asked to choose their own password the first time they sign in.</p>
              </div>

              {/* Role */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0f1b3d]">
                  Role <span className="text-rose-500">*</span>
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/15"
                >
                  {roleOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Card 3: Subscription Setup */}
          <section className="rounded-xl border border-[#e2e8f0] bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.03)] sm:p-6">
            <div className="mb-5 flex items-start gap-3">
              <span className="flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-[#eef4fe] text-[#1a5cff]">
                <CreditCard className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-[15px] font-bold text-[#0f1b3d] sm:text-base">Subscription Setup</h2>
                <p className="text-xs text-[#64748b] sm:text-[13px]">
                  Select a plan and configure seats, billing, and trial options.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
              {/* Plan Type */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0f1b3d]">
                  Plan Type <span className="text-rose-500">*</span>
                </label>
                <select
                  value={plan}
                  onChange={(e) => setPlan(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/15"
                >
                  {planOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              {/* Number of Seats */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0f1b3d]">
                  Number of Seats <span className="text-rose-500">*</span>
                </label>
                <div className="flex h-10 items-center rounded-lg border border-[#cbd5e1] bg-white px-1">
                  <button
                    type="button"
                    onClick={() => setSeats((s) => Math.max(1, s - 5))}
                    className="flex h-8 w-8 items-center justify-center rounded text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                    aria-label="Decrease seats"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <input
                    type="number"
                    min={1}
                    value={seats}
                    onChange={(e) => setSeats(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    className="w-full text-center text-[13px] font-semibold text-[#0f1b3d] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setSeats((s) => s + 5)}
                    className="flex h-8 w-8 items-center justify-center rounded text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                    aria-label="Increase seats"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Billing Cycle */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0f1b3d]">
                  Billing Cycle <span className="text-rose-500">*</span>
                </label>
                <select
                  value={billingCycle}
                  onChange={(e) => setBillingCycle(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/15"
                >
                  {billingOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt} {opt === "Annual" ? "(Save 20%)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              {/* Start Date */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0f1b3d]">
                  Start Date <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#cbd5e1] bg-white pl-9 pr-3 text-[13px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/15"
                  />
                </div>
              </div>

              {/* Enable Free Trial Toggle */}
              <div>
                <span className="mb-1.5 block text-xs font-semibold text-[#0f1b3d]">Enable Free Trial</span>
                <div className="flex h-10 items-center gap-2.5">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={freeTrial}
                    onClick={() => {
                      setFreeTrial(!freeTrial);
                      notify(
                        !freeTrial ? "14-day free trial enabled." : "Free trial disabled.",
                        "info",
                      );
                    }}
                    className={cn(
                      "relative inline-flex h-6 w-11 flex-none cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20",
                      freeTrial ? "bg-[#1a5cff]" : "bg-slate-300",
                    )}
                  >
                    <span
                      className={cn(
                        "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out",
                        freeTrial ? "translate-x-5" : "translate-x-0",
                      )}
                    />
                  </button>
                  <span className="text-xs text-[#64748b]">14 days free trial</span>
                </div>
              </div>
            </div>
          </section>

          {/* Card 4: Branding & Access */}
          <section className="rounded-xl border border-[#e2e8f0] bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.03)] sm:p-6">
            <div className="mb-5 flex items-start gap-3">
              <span className="flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-[#eef4fe] text-[#1a5cff]">
                <Palette className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-[15px] font-bold text-[#0f1b3d] sm:text-base">Branding & Access</h2>
                <p className="text-xs text-[#64748b] sm:text-[13px]">
                  Customize the organization&apos;s appearance and configure domain and access settings.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {/* Organization Logo */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0f1b3d]">Organization Logo</label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/svg+xml"
                  onChange={handleLogoSelect}
                  className="hidden"
                />

                {logoPreview ? (
                  <div className="relative flex h-28 flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={logoPreview}
                      alt="Organization logo preview"
                      className="max-h-16 max-w-full object-contain"
                    />
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-[11px] font-semibold text-[#1a5cff] hover:underline"
                      >
                        Change
                      </button>
                      <span className="text-slate-300">|</span>
                      <button
                        type="button"
                        onClick={() => {
                          setLogoPreview(null);
                          notify("Logo removed", "info");
                        }}
                        className="text-[11px] font-semibold text-rose-600 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="flex h-28 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-[#c7d9fc] bg-[#f8fbff] p-3 text-center transition-colors hover:border-[#1a5cff] hover:bg-[#eef4fe]"
                  >
                    <UploadCloud className="h-6 w-6 text-[#1a5cff]" />
                    <span className="text-xs font-semibold text-[#1a5cff]">Upload logo</span>
                    <span className="text-[11px] text-[#64748b]">PNG, JPG or SVG (Max 2MB)</span>
                  </div>
                )}
              </div>

              {/* Primary Brand Color */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0f1b3d]">Primary Brand Color</label>
                <div className="flex items-center gap-2.5">
                  <input
                    ref={colorInputRef}
                    type="color"
                    value={brandColor}
                    onChange={(e) => setBrandColor(e.target.value)}
                    className="sr-only"
                  />
                  <button
                    type="button"
                    onClick={() => colorInputRef.current?.click()}
                    style={{ backgroundColor: brandColor }}
                    className="h-10 w-10 flex-none rounded-lg border border-slate-200 shadow-xs transition-transform hover:scale-105"
                    title="Click to choose custom color"
                  />
                  <input
                    type="text"
                    value={brandColor}
                    onChange={(e) => setBrandColor(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 font-mono text-[13px] uppercase text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/15"
                  />
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {presetColors.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setBrandColor(hex)}
                      style={{ backgroundColor: hex }}
                      className={cn(
                        "h-5 w-5 rounded-md border border-black/10 transition-transform hover:scale-110",
                        brandColor.toUpperCase() === hex.toUpperCase() && "ring-2 ring-black/30",
                      )}
                      title={`Select ${hex}`}
                    />
                  ))}
                </div>
                <p className="mt-1.5 text-[11px] leading-tight text-[#64748b]">
                  This color will be used in the organization&apos;s dashboard and communications.
                </p>
              </div>

              {/* Custom Domain / Subdomain */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0f1b3d]">
                  Custom Domain / Subdomain
                </label>
                <div className="flex items-center rounded-lg border border-[#cbd5e1] bg-white focus-within:border-[#1a5cff] focus-within:ring-2 focus-within:ring-[#1a5cff]/15">
                  <input
                    type="text"
                    value={subdomain}
                    onChange={(e) => {
                      setSubdomain(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
                      setSubdomainTouched(true);
                    }}
                    placeholder="e.g. acme"
                    className="h-10 w-full rounded-l-lg border-none bg-transparent px-3 text-[13px] text-[#0f1b3d] placeholder:text-[#94a3b8] focus:outline-none"
                  />
                  <span className="flex-none pr-3 text-[13px] font-medium text-[#64748b]">.proshikhon.com</span>
                </div>
                <p className="mt-1 text-[11px] text-[#64748b]">Leave blank to use default subdomain</p>

                {/* Enable SSO Toggle */}
                <div className="mt-3 flex items-center justify-between gap-2 rounded-lg bg-slate-50 p-2.5">
                  <div>
                    <span className="block text-xs font-semibold text-[#0f1b3d]">
                      Enable SSO (Single Sign-On)
                    </span>
                    <span className="block text-[11px] text-[#64748b]">
                      Allow users to sign in with SAML or OAuth
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={enableSso}
                    onClick={() => {
                      setEnableSso(!enableSso);
                      notify(
                        !enableSso ? "SSO authentication enabled." : "SSO disabled.",
                        "info",
                      );
                    }}
                    className={cn(
                      "relative inline-flex h-5 w-9 flex-none cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                      enableSso ? "bg-[#1a5cff]" : "bg-slate-300",
                    )}
                  >
                    <span
                      className={cn(
                        "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out",
                        enableSso ? "translate-x-4" : "translate-x-0",
                      )}
                    />
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Card 5: Compliance / Notes */}
          <section className="rounded-xl border border-[#e2e8f0] bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.03)] sm:p-6">
            <div className="mb-5 flex items-start gap-3">
              <span className="flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-[#eef4fe] text-[#1a5cff]">
                <FileText className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-[15px] font-bold text-[#0f1b3d] sm:text-base">Compliance / Notes (Optional)</h2>
                <p className="text-xs text-[#64748b] sm:text-[13px]">
                  Add any additional information, tags, or compliance notes.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Tags */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0f1b3d]">Tags</label>
                <div className="flex min-h-[42px] flex-wrap items-center gap-1.5 rounded-lg border border-[#cbd5e1] bg-white p-2 focus-within:border-[#1a5cff] focus-within:ring-2 focus-within:ring-[#1a5cff]/15">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-md bg-[#eef4fe] px-2 py-0.5 text-xs font-medium text-[#1a5cff]"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        className="text-[#1a5cff] hover:text-[#0f1b3d]"
                        aria-label={`Remove tag ${tag}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === ",") {
                        e.preventDefault();
                        handleAddTag();
                      }
                    }}
                    placeholder={tags.length === 0 ? "e.g. enterprise, education, priority" : "Add tag..."}
                    className="flex-1 min-w-[100px] border-none bg-transparent p-0 text-[13px] text-[#0f1b3d] placeholder:text-[#94a3b8] focus:outline-none"
                  />
                  {tagInput.trim() && (
                    <button
                      type="button"
                      onClick={handleAddTag}
                      className="rounded bg-[#1a5cff] px-2 py-0.5 text-[11px] font-semibold text-white"
                    >
                      Add
                    </button>
                  )}
                </div>
                <p className="mt-1 text-[11px] text-[#64748b]">Press Enter to add tags</p>
              </div>

              {/* Internal Notes */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0f1b3d]">Internal Notes</label>
                <div className="relative">
                  <textarea
                    rows={3}
                    maxLength={500}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Add any notes about this organization..."
                    className="w-full resize-none rounded-lg border border-[#cbd5e1] bg-white p-3 text-[13px] text-[#0f1b3d] placeholder:text-[#94a3b8] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/15"
                  />
                  <span className="absolute bottom-2.5 right-3 text-[11px] text-[#94a3b8]">
                    {notes.length}/500
                  </span>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column (4 cols): Setup Summary & Information Cards */}
        <div className="flex flex-col gap-5 lg:col-span-4">
          {/* Card 1: Setup Summary */}
          <section className="rounded-xl border border-[#e2e8f0] bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.03)] sm:p-6">
            <div className="mb-4 flex items-start gap-3">
              <span className="flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-[#eef4fe] text-[#1a5cff]">
                <Building2 className="h-4.5 w-4.5" />
              </span>
              <div>
                <h3 className="text-base font-bold text-[#0f1b3d]">Setup Summary</h3>
                <p className="text-xs text-[#64748b]">Review your configuration before proceeding.</p>
              </div>
            </div>

            {/* Organization section */}
            <div className="mb-4">
              <div className="mb-2.5 flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-[#64748b]" />
                <span className="text-xs font-bold uppercase tracking-wider text-[#64748b]">
                  Organization
                </span>
              </div>
              <dl className="space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#64748b]">Organization Name</dt>
                  <dd className="font-semibold text-[#0f1b3d] truncate max-w-[170px]">
                    {orgName.trim() || "Not specified"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#64748b]">Industry</dt>
                  <dd className="font-semibold text-[#0f1b3d]">
                    {industry !== "Select industry" ? industry : "Not specified"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#64748b]">Company Size</dt>
                  <dd className="font-semibold text-[#0f1b3d]">
                    {companySize !== "Select company size" ? companySize : "Not specified"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#64748b]">Country</dt>
                  <dd className="font-semibold text-[#0f1b3d]">
                    {country !== "Select country" ? country : "Not specified"}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="my-4 border-t border-slate-100" />

            {/* Subscription section */}
            <div>
              <div className="mb-2.5 flex items-center gap-1.5">
                <CreditCard className="h-3.5 w-3.5 text-[#64748b]" />
                <span className="text-xs font-bold uppercase tracking-wider text-[#64748b]">
                  Subscription
                </span>
              </div>
              <dl className="space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#64748b]">Plan Type</dt>
                  <dd className="font-semibold text-[#0f1b3d]">
                    {plan !== "Select a plan" ? plan : "Not selected"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#64748b]">Number of Seats</dt>
                  <dd className="font-semibold text-[#0f1b3d]">{seats}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#64748b]">Billing Cycle</dt>
                  <dd className="font-semibold text-[#0f1b3d]">{billingCycle}</dd>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                  <dt className="text-xs font-bold text-[#0f1b3d]">Estimated Monthly Cost</dt>
                  <dd className="text-sm font-bold text-[#1a5cff]">
                    {calculatedCost ? `$${calculatedCost.total} / ${calculatedCost.period}` : "—"}
                  </dd>
                </div>
              </dl>

              {/* Calculator Notice Card */}
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#d5e5fc] bg-[#eef4fe] p-3 text-xs text-[#1e40af]">
                <Calculator className="h-4 w-4 flex-none mt-0.5 text-[#1a5cff]" />
                <p className="leading-snug">
                  {calculatedCost
                    ? `${plan} tier ($${calculatedCost.perSeat}/seat) for ${seats} seats ${billingCycle === "Annual" ? "with 20% annual discount" : ""}.`
                    : "Pricing will be calculated based on your selected plan and seat count."}
                </p>
              </div>
            </div>
          </section>

          {/* Card 2: What's Included */}
          <section className="rounded-xl border border-[#e2e8f0] bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.03)] sm:p-6">
            <div className="mb-3.5 flex items-center gap-2">
              <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-[#eef4fe] text-[#1a5cff]">
                <FileCheck2 className="h-4 w-4" />
              </span>
              <h3 className="text-[15px] font-bold text-[#0f1b3d]">What&apos;s Included</h3>
            </div>
            <ul className="space-y-2.5 text-xs text-[#334155]">
              <li className="flex items-center gap-2">
                <CircleCheck className="h-4 w-4 flex-none text-emerald-600" />
                <span>Access to Proshikhon LMS</span>
              </li>
              <li className="flex items-center gap-2">
                <CircleCheck className="h-4 w-4 flex-none text-emerald-600" />
                <span>Course creation &amp; management</span>
              </li>
              <li className="flex items-center gap-2">
                <CircleCheck className="h-4 w-4 flex-none text-emerald-600" />
                <span>Live classes &amp; virtual sessions</span>
              </li>
              <li className="flex items-center gap-2">
                <CircleCheck className="h-4 w-4 flex-none text-emerald-600" />
                <span>Reports &amp; analytics</span>
              </li>
              <li className="flex items-center gap-2">
                <CircleCheck className="h-4 w-4 flex-none text-emerald-600" />
                <span>Dedicated tenant environment</span>
              </li>
              <li className="flex items-center gap-2">
                <CircleCheck className="h-4 w-4 flex-none text-emerald-600" />
                <span>Email support</span>
              </li>
            </ul>
          </section>

          {/* Card 3: Security & Compliance */}
          <section className="rounded-xl border border-[#e2e8f0] bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.03)] sm:p-6">
            <div className="mb-2 flex items-center gap-2">
              <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-[#eef4fe] text-[#1a5cff]">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <h3 className="text-[15px] font-bold text-[#0f1b3d]">Security &amp; Compliance</h3>
            </div>
            <p className="text-xs leading-relaxed text-[#64748b]">
              All organizations are created with enterprise-grade security, data isolation, and compliance with global standards (GDPR, SOC 2).
            </p>
            <button
              type="button"
              onClick={() => setSecurityModalOpen(true)}
              className="mt-2.5 flex items-center gap-1 text-xs font-semibold text-[#1a5cff] hover:underline"
            >
              Learn more &rarr;
            </button>
          </section>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="mt-2 rounded-xl border border-[#e2e8f0] bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.03)]">
        <div className="flex flex-wrap items-center justify-end gap-3">
          <Link
            href="/platform-admin/organizations"
            className="flex h-10 items-center justify-center rounded-lg border border-[#cbd5e1] bg-white px-5 text-xs font-semibold text-[#334155] transition-colors hover:bg-slate-50 sm:text-[13px]"
          >
            Cancel
          </Link>
          <button
            type="button"
            onClick={handleSaveDraft}
            className="flex h-10 items-center justify-center rounded-lg border border-[#c7d9fc] bg-[#eef4fe] px-5 text-xs font-semibold text-[#1a5cff] transition-colors hover:bg-[#e2edfe] sm:text-[13px]"
          >
            Save Draft
          </button>
          <button
            type="button"
            onClick={handleContinue}
            className="flex h-10 items-center justify-center gap-2 rounded-lg bg-[#1a5cff] px-6 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#154ed6] sm:text-[13px]"
          >
            {activeStep === 4 ? "Create Organization" : "Continue"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Security & Compliance Modal */}
      {securityModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-[#1a5cff]">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <h3 className="text-base font-bold text-[#0f1b3d]">Enterprise Security &amp; Compliance</h3>
              </div>
              <button
                type="button"
                onClick={() => setSecurityModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3.5 text-xs leading-relaxed text-[#475569]">
              <p>
                Proshikhon provides bank-grade multi-tenant security architecture designed for global enterprises and regulated industries.
              </p>
              <div className="space-y-2 rounded-xl bg-slate-50 p-3.5 border border-slate-100">
                <div className="flex items-start gap-2">
                  <CircleCheck className="h-4 w-4 text-emerald-600 flex-none mt-0.5" />
                  <span><strong>Data Isolation:</strong> Tenant schemas and files are completely partitioned with strict row-level and object-level security.</span>
                </div>
                <div className="flex items-start gap-2">
                  <CircleCheck className="h-4 w-4 text-emerald-600 flex-none mt-0.5" />
                  <span><strong>Encryption Standards:</strong> AES-256 encryption at rest and TLS 1.3 in transit with dedicated key rotations.</span>
                </div>
                <div className="flex items-start gap-2">
                  <CircleCheck className="h-4 w-4 text-emerald-600 flex-none mt-0.5" />
                  <span><strong>Compliance Certifications:</strong> Fully aligned with SOC 2 Type II, ISO 27001, GDPR, and CCPA requirements.</span>
                </div>
                <div className="flex items-start gap-2">
                  <CircleCheck className="h-4 w-4 text-emerald-600 flex-none mt-0.5" />
                  <span><strong>Audit Trails:</strong> Comprehensive logging of all administrative and learner actions with immutable timestamps.</span>
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSecurityModalOpen(false)}
                className="rounded-lg bg-[#1a5cff] px-5 py-2 text-xs font-semibold text-white hover:bg-[#154ed6]"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Review & Final Create Confirmation Modal */}
      {confirmModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                  <Building2 className="h-5 w-5" />
                </span>
                <h3 className="text-base font-bold text-[#0f1b3d]">Confirm Organization Creation</h3>
              </div>
              <button
                type="button"
                onClick={() => setConfirmModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs text-[#334155]">
              <p>You are about to create the following tenant organization:</p>
              <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 font-medium">
                <div className="flex justify-between">
                  <span className="text-slate-500">Organization:</span>
                  <span className="font-bold text-[#0f1b3d]">{orgName || "Unnamed Organization"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Industry:</span>
                  <span>{industry !== "Select industry" ? industry : "General"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Domain:</span>
                  <span className="font-mono text-[#1a5cff]">{subdomain ? `${subdomain}.proshikhon.com` : "default"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Plan &amp; Seats:</span>
                  <span>{plan !== "Select a plan" ? plan : "Business"} · {seats} Seats</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Primary Admin:</span>
                  <span>{adminName || "Sarah Khan"} ({adminEmail || contactEmail || "admin@example.com"})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Trial Period:</span>
                  <span className={freeTrial ? "text-emerald-700 font-semibold" : "text-slate-600"}>
                    {freeTrial ? "14 days active trial" : "No trial"}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmModalOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Back to Edit
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmModalOpen(false);
                  handleFinalCreate();
                }}
                className="flex items-center gap-1.5 rounded-lg bg-[#1a5cff] px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#154ed6]"
              >
                <Check className="h-4 w-4" />
                Confirm &amp; Create Tenant
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
