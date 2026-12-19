"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { ChevronDown, AlertCircle, CheckCircle2, Loader2, RotateCcw } from "lucide-react";
import { SharedShell } from "@/components/layout/SharedShell";
import { LearnerPageHeader } from "@/components/layout/learner/LearnerPageHeader";
import {
  BulbSolid,
  CheckCircleSolid,
  DatabaseSolid,
  DownloadSolid,
  ExternalLinkSolid,
  GearSolid,
  LockSolid,
  PersonSolid,
  QuestionSolid,
  SaveSolid,
  ShieldSolid,
} from "@/components/layout/learner/LearnerIcons";
import { useSession } from "@/components/providers/SessionProvider";
import {
  languageOptions,
  themeOptions,
  timeZoneOptions,
  type AccountSettings,
  type AccountSettingsResponse,
  type SettingsUpdate,
} from "@/lib/accountSettings";
import type { Role } from "@/lib/session";
import { cn } from "@/lib/utils";

const NAVY = "text-[#0d1b52]";

const privacyCopy: Record<Role, { showProfile: [string, string]; marketing: [string, string] }> = {
  learner: {
    showProfile: ["Show my profile to other learners", "Allow other learners to view your profile information."],
    marketing: ["Allow marketing communications", "Receive updates about new courses and features."],
  },
  trainer: {
    showProfile: ["Show my trainer profile to learners", "Learners can see your bio, courses and rating."],
    marketing: ["Allow marketing communications", "Receive updates about new authoring features."],
  },
  org_admin: {
    showProfile: ["Show my contact to employees", "Employees can see you as their L&D contact."],
    marketing: ["Allow product update emails", "Receive release notes and admin tips."],
  },
  platform_admin: {
    showProfile: ["Show my contact to tenant admins", "Org Admins can see you as their platform contact."],
    marketing: ["Allow product update emails", "Receive internal release notes."],
  },
};

type Draft = Omit<AccountSettings, "updatedAt">;

function toDraft(settings: AccountSettings): Draft {
  const { updatedAt: _updatedAt, ...draft } = settings;
  return draft;
}

function formatDate(iso: string) {
  if (!iso) return "—";
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function AccountSettingsPage() {
  const { user } = useSession();
  return (
    <SharedShell>
      <AccountSettingsContent key={user.email} />
    </SharedShell>
  );
}

function AccountSettingsContent() {
  const { role, user } = useSession();
  const [data, setData] = useState<AccountSettingsResponse | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [status, setStatus] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      let res = await fetch("/api/account/settings", { cache: "no-store" });
      if (res.status === 404) {
        await fetch("/api/account/settings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(user) });
        res = await fetch("/api/account/settings", { cache: "no-store" });
      }
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "Couldn't load your settings.");
      const json = (await res.json()) as AccountSettingsResponse;
      setData(json);
      setDraft(toDraft(json.settings));
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Couldn't load your settings.");
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("updated") === "1") {
      setStatus({ tone: "success", text: "Your profile has been updated." });
      window.history.replaceState(null, "", "/account-settings");
    }
  }, []);

  async function save(update: SettingsUpdate, successText: string) {
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch("/api/account/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(update),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error ?? "Couldn't save your settings.");
      setData(json as AccountSettingsResponse);
      setDraft((current) => ({ ...(current ?? toDraft(json.settings)), ...update }));
      setStatus({ tone: "success", text: successText });
    } catch (error) {
      setStatus({ tone: "error", text: error instanceof Error ? error.message : "Couldn't save your settings." });
    } finally {
      setSaving(false);
    }
  }

  function change(patch: Partial<Draft>) {
    setDraft((current) => (current ? { ...current, ...patch } : current));
    setStatus(null);
  }

  const dirty = !!(data && draft) && JSON.stringify(toDraft(data.settings)) !== JSON.stringify(draft);
  const copy = privacyCopy[role];

  return (
    <>
      <LearnerPageHeader
        title="Account Settings"
        description="Manage your account preferences, privacy settings, and application preferences."
      />

      {loadError ? (
        <div role="alert" className="flex flex-col items-center gap-3 rounded-lg border border-rose-200 bg-rose-50 px-6 py-10 text-center">
          <AlertCircle className="h-8 w-8 text-rose-500" />
          <p className="font-medium text-rose-700">{loadError}</p>
          <button type="button" onClick={load} className="flex items-center gap-2 rounded-md border border-rose-300 bg-white px-4 py-2 text-sm font-medium text-rose-700">
            <RotateCcw className="h-4 w-4" />
            Try again
          </button>
        </div>
      ) : !data || !draft ? (
        <div className="flex items-center justify-center gap-3 rounded-lg border border-[#e3e9f5] py-24 text-[#4b5a7a]" role="status">
          <Loader2 className="h-5 w-5 animate-spin text-[#1a5cff]" />
          Loading your settings…
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_366px]">
          <div className="flex min-w-0 flex-col gap-4">
            <SettingsCard
              icon={<PersonSolid className="h-7 w-7" />}
              title="Account Information"
              subtitle="Manage your basic account details."
              action={
                <Link
                  href="/profile/edit?from=account-settings"
                  className="flex h-9 items-center rounded-md border border-[#1a5cff] px-8 text-[15px] font-medium text-[#1a5cff] hover:bg-[#eef3ff]"
                >
                  Edit
                </Link>
              }
            >
              <dl className="divide-y divide-[#eef2f8]">
                {[
                  ["Full Name", data.account.fullName],
                  ["Email Address", data.account.email],
                  ["Phone Number", data.account.phone || "—"],
                  ["Date of Birth", formatDate(data.account.dateOfBirth)],
                  ["Location", data.account.location || "—"],
                ].map(([label, value]) => (
                  <div key={label} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] gap-3 py-1.5 text-[15px] sm:grid-cols-[228px_1fr]">
                    <dt className="text-[#1f2f5c]">{label}</dt>
                    <dd className={cn("truncate", NAVY)}>{value}</dd>
                  </div>
                ))}
              </dl>
            </SettingsCard>

            <SettingsCard icon={<GearSolid className="h-7 w-7" cutout="#e6effd" />} title="Preferences" subtitle="Customize your learning experience.">
              <div className="space-y-3">
                <PreferenceRow label="Language" htmlFor="language">
                  <SelectField
                    id="language"
                    value={draft.language}
                    options={languageOptions}
                    onChange={(value) => change({ language: value as Draft["language"] })}
                  />
                </PreferenceRow>
                <PreferenceRow label="Time Zone" htmlFor="time-zone">
                  <SelectField
                    id="time-zone"
                    value={draft.timeZone}
                    options={timeZoneOptions}
                    onChange={(value) => change({ timeZone: value as Draft["timeZone"] })}
                  />
                </PreferenceRow>
                <PreferenceRow label="Theme">
                  <div className="flex flex-wrap gap-8" role="radiogroup" aria-label="Theme">
                    {themeOptions.map((option) => (
                      <label key={option.value} className="flex cursor-pointer items-center gap-2.5 text-[15px] text-[#1f2f5c]">
                        <input
                          type="radio"
                          name="theme"
                          value={option.value}
                          checked={draft.theme === option.value}
                          onChange={() => change({ theme: option.value })}
                          className="peer sr-only"
                        />
                        <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full border-2 border-[#8a96ad] peer-checked:border-[#1a5cff] peer-focus-visible:ring-2 peer-focus-visible:ring-[#1a5cff]/30">
                          {draft.theme === option.value && <span className="h-2.5 w-2.5 rounded-full bg-[#1a5cff]" />}
                        </span>
                        {option.label}
                      </label>
                    ))}
                  </div>
                </PreferenceRow>
              </div>
            </SettingsCard>

            <SettingsCard icon={<LockSolid className="h-7 w-7" cutout="#e6effd" />} title="Privacy Settings" subtitle="Control your privacy and data sharing preferences.">
              <div className="space-y-3">
                <SwitchRow
                  label={copy.showProfile[0]}
                  help={copy.showProfile[1]}
                  checked={draft.showProfile}
                  onChange={(value) => change({ showProfile: value })}
                />
                <SwitchRow
                  label={copy.marketing[0]}
                  help={copy.marketing[1]}
                  checked={draft.marketingEmails}
                  onChange={(value) => change({ marketingEmails: value })}
                />
              </div>
            </SettingsCard>

            <SettingsCard icon={<DatabaseSolid className="h-7 w-7" cutout="#e6effd" />} title="Data Management" subtitle="Manage your account data.">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className={cn("text-[15px]", NAVY)}>Download My Data</p>
                  <p className="text-sm text-[#4b5a7a]">Get a copy of your learning data, certificates, and profile information.</p>
                </div>
                <a
                  href="/api/account/export"
                  download
                  className="flex h-9 flex-none items-center justify-center gap-2 rounded-md border border-[#1a5cff] px-4 text-[15px] font-medium text-[#1a5cff] hover:bg-[#eef3ff]"
                >
                  <DownloadSolid className="h-[18px] w-[18px]" />
                  Download
                </a>
              </div>
            </SettingsCard>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                disabled={saving}
                onClick={() => draft && save(draft, "Settings saved.")}
                className="flex h-12 items-center gap-3 rounded-md bg-[#1a5cff] px-7 text-base font-medium text-white hover:bg-[#1450e6] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : <SaveSolid className="h-5 w-5" cutout="#1a5cff" />}
                Save Changes
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setDraft(toDraft(data.settings));
                  setStatus(null);
                }}
                className="h-12 rounded-md border border-[#1a5cff] px-9 text-base font-medium text-[#1a5cff] hover:bg-[#eef3ff] disabled:cursor-not-allowed disabled:opacity-60"
              >
                Cancel
              </button>
              {status && (
                <span
                  role="status"
                  className={cn("flex items-center gap-1.5 text-sm font-medium", status.tone === "success" ? "text-emerald-600" : "text-rose-600")}
                >
                  {status.tone === "success" ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                  {status.text}
                </span>
              )}
              {dirty && !status && <span className="text-sm text-[#4b5a7a]">You have unsaved changes.</span>}
            </div>
          </div>

          <aside className="flex flex-col gap-4">
            <SideCard
              icon={<ShieldSolid className="h-6 w-6" cutout="#1a5cff" />}
              title="Your Account is Secure"
              below={
                <div className="flex items-center gap-3 rounded-md bg-[#e5f6ec] px-4 py-3">
                  <CheckCircleSolid className="h-10 w-10 flex-none text-[#1f9d55]" cutout="#e5f6ec" />
                  <div className="min-w-0 flex-1">
                    <p className="whitespace-nowrap font-semibold text-[#15803d]">Two-Factor Authentication</p>
                    <div className="mt-0.5 flex items-center justify-between gap-3">
                      <span className="text-sm text-[#3d4b6b]">{data.settings.twoFactor ? "Enabled" : "Not enabled"}</span>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() =>
                          save(
                            { twoFactor: !data.settings.twoFactor },
                            data.settings.twoFactor ? "Two-factor authentication turned off." : "Two-factor authentication enabled.",
                          )
                        }
                        className="text-[15px] font-semibold text-[#1a5cff] hover:underline disabled:opacity-60"
                      >
                        {data.settings.twoFactor ? "Disable" : "Enable Now"}
                      </button>
                    </div>
                  </div>
                </div>
              }
            >
              <p className="text-[15px] leading-snug text-[#4b5a7a]">
                We take your security seriously. Keep your information up to date to ensure a safe learning experience.
              </p>
            </SideCard>

            <SideCard icon={<BulbSolid className="h-6 w-6" cutout="#1a5cff" />} title="Tips">
              <ul className="space-y-2.5 text-[15px] text-[#3d4b6b]">
                {[
                  "Use a strong and unique password.",
                  "Keep your email address up to date.",
                  "Enable two-factor authentication for better security.",
                  "Review your privacy settings regularly.",
                ].map((tip) => (
                  <li key={tip} className="flex gap-3">
                    <span className="mt-2 h-1.5 w-1.5 flex-none rounded-full bg-[#1a5cff]" />
                    {tip}
                  </li>
                ))}
              </ul>
            </SideCard>

            <SideCard icon={<QuestionSolid className="h-6 w-6" cutout="#1a5cff" />} title="Need Help?">
              <p className="text-[15px] leading-snug text-[#4b5a7a]">If you have any questions about your account settings, we&apos;re here to help!</p>
              <Link
                href="/help"
                className="mt-4 flex h-11 items-center justify-center gap-2.5 rounded-md border border-[#1a5cff] text-[15px] font-medium text-[#1a5cff] hover:bg-[#eef3ff]"
              >
                <ExternalLinkSolid className="h-5 w-5" />
                Go to Help &amp; Support
              </Link>
            </SideCard>
          </aside>
        </div>
      )}
    </>
  );
}

function SettingsCard({
  icon,
  title,
  subtitle,
  action,
  children,
}: {
  icon: ReactNode;
  title: string;
  subtitle: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-lg border border-[#e3e9f5] bg-white px-5 py-4 shadow-[0_1px_3px_rgba(13,27,82,0.05)]">
      <div className="flex gap-5">
        <span className="flex h-[58px] w-[58px] flex-none items-center justify-center rounded-full bg-[#e6effd] text-[#1a5cff]">{icon}</span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className={cn("text-xl font-bold", NAVY)}>{title}</h2>
              <p className="mt-0.5 text-[15px] text-[#4b5a7a]">{subtitle}</p>
            </div>
            {action}
          </div>
          <div className="mt-3">{children}</div>
        </div>
      </div>
    </section>
  );
}

function SideCard({ icon, title, below, children }: { icon: ReactNode; title: string; below?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-[#e3e9f5] bg-white p-5 shadow-[0_1px_3px_rgba(13,27,82,0.05)]">
      <div className="flex gap-4">
        <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-[#1a5cff] text-white">{icon}</span>
        <div className="min-w-0 flex-1">
          <h3 className={cn("text-lg font-bold", NAVY)}>{title}</h3>
          <div className="mt-2">{children}</div>
        </div>
      </div>
      {below && <div className="mt-4">{below}</div>}
    </section>
  );
}

function PreferenceRow({ label, htmlFor, children }: { label: string; htmlFor?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-4">
      <label htmlFor={htmlFor} className="text-[15px] text-[#1f2f5c] sm:w-[262px] sm:flex-none">
        {label}
      </label>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

function SelectField({
  id,
  value,
  options,
  onChange,
}: {
  id: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative">
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-full appearance-none rounded-md border border-[#cfd8e8] bg-white pl-4 pr-10 text-sm text-[#0d1b52] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#3d4b6b]" />
    </div>
  );
}

function SwitchRow({ label, help, checked, onChange }: { label: string; help: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className={cn("text-[15px]", NAVY)}>{label}</p>
        <p className="text-sm text-[#4b5a7a]">{help}</p>
      </div>
      <div className="flex flex-none items-center gap-3">
        <button
          type="button"
          role="switch"
          aria-checked={checked}
          aria-label={label}
          onClick={() => onChange(!checked)}
          className={cn(
            "relative h-[22px] w-[42px] rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1a5cff]",
            checked ? "bg-[#1a5cff]" : "bg-[#8a96ad]",
          )}
        >
          <span
            className={cn(
              "absolute left-0 top-[3px] h-4 w-4 rounded-full bg-white shadow transition-transform",
              checked ? "translate-x-[23px]" : "translate-x-[3px]",
            )}
          />
        </button>
        <span className="w-6 text-sm text-[#3d4b6b]">{checked ? "On" : "Off"}</span>
      </div>
    </div>
  );
}
