"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { Caveat } from "next/font/google";
import { AlertCircle, CheckCircle2, ExternalLink, Loader2, Plus, X } from "lucide-react";
import { SharedShell } from "@/components/layout/SharedShell";
import { LearnerPageHeader } from "@/components/layout/learner/LearnerPageHeader";
import { Avatar } from "@/components/common/Avatar";
import { ProgressBar } from "@/components/common/ProgressBar";
import { useSession } from "@/components/providers/SessionProvider";
import {
  BellSolid,
  CalendarSolid,
  CameraSolid,
  EnvelopeSolid,
  ExternalLinkSolid,
  GearSolid,
  GraduationCapSolid,
  LockSolid,
  PencilSolid,
  PhoneSolid,
  PinSolid,
  QuestionSolid,
} from "@/components/layout/learner/LearnerIcons";
import { LinkIcon, NAVY, Panel, formatDate, profileSections, type ProfileSectionId } from "@/components/profile/profileUi";
import { roleProfiles, type RoleProfile } from "@/lib/data/sharedProfile";
import { formatPeriod, socialHref } from "@/lib/profile";
import { roleLabels } from "@/lib/session";
import { cn } from "@/lib/utils";

const handwriting = Caveat({ subsets: ["latin"], weight: ["500"], display: "swap" });

export default function ProfilePage() {
  // profile details come from localStorage (kept up to date from the server by SessionProvider)
  const { role, user, profile, profileError: loadError, refreshProfile } = useSession();
  const roleProfile = roleProfiles[role];
  const [tab, setTab] = useState<ProfileSectionId>("personal");
  const [justUpdated, setJustUpdated] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("updated") === "1") {
      setJustUpdated(true);
      window.history.replaceState(null, "", "/profile");
    }
    const hash = window.location.hash.slice(1);
    if (profileSections.some((s) => s.id === hash)) setTab(hash as ProfileSectionId);
  }, []);

  const editHref = (section?: ProfileSectionId) => (section && section !== "personal" ? `/profile/edit#${section}` : "/profile/edit");

  return (
    <SharedShell>
      <LearnerPageHeader
        title="My Profile"
        description="View and manage your personal information, profile picture, and professional details."
        action={
          <Link
            href={editHref(tab)}
            className="flex h-10 items-center gap-2.5 rounded-md border border-[#1a5cff] bg-white px-5 text-[15px] font-medium text-[#1a5cff] hover:bg-[#eef3ff]"
          >
            <PencilSolid className="h-[18px] w-[18px]" />
            Edit Profile
          </Link>
        }
      />

      {justUpdated && (
        <div role="status" className="flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-[15px] font-medium text-emerald-700">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5" />
            Your profile has been updated.
          </span>
          <button type="button" onClick={() => setJustUpdated(false)} aria-label="Dismiss" className="text-emerald-700 hover:text-emerald-900">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <section className="relative overflow-hidden rounded-xl bg-gradient-to-r from-[#dbe8fb] via-[#e2edfc] to-[#d3e3fa] px-6 py-6 sm:px-10">
        <div className="pointer-events-none absolute -bottom-24 right-[30%] h-56 w-56 rounded-full bg-[#c9dcf8]" />
        <div className="pointer-events-none absolute -bottom-20 right-[6%] h-72 w-72 rounded-full bg-[#c4d9f7]" />
        <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-[#cfe0f9]" />

        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-12">
          <div className="relative flex-none self-start">
            <div className="rounded-full bg-white p-1.5 shadow-[0_6px_20px_-6px_rgba(13,27,82,0.35)]">
              <Avatar name={user.name} src={user.avatarUrl} className="!h-[160px] !w-[160px] !text-5xl" />
            </div>
            <Link
              href="/profile/edit#photo"
              className="absolute bottom-2 right-0 flex h-11 w-11 items-center justify-center rounded-full border-[3px] border-white bg-[#5b6479] text-white hover:bg-[#4b5367]"
              aria-label="Change profile picture"
              title="Change profile picture"
            >
              <CameraSolid className="h-5 w-5" cutout="#5b6479" />
            </Link>
          </div>

          <div className="min-w-0 flex-1">
            <h2 className={cn("text-[32px] font-extrabold leading-tight tracking-tight", NAVY)}>{user.name}</h2>
            <p className="mt-1 text-lg font-medium text-[#1f2f5c]">{roleLabels[role]}</p>
            <ul className="mt-4 space-y-2 text-base text-[#3d4b6b]">
              <ContactRow icon={<EnvelopeSolid className="h-[18px] w-[18px]" cutout="#dfeafb" />}>{user.email}</ContactRow>
              <ContactRow icon={<PhoneSolid className="h-[18px] w-[18px]" />}>{user.phone || "Not added"}</ContactRow>
              <ContactRow icon={<PinSolid className="h-[18px] w-[18px]" cutout="#dfeafb" />}>{user.location || "Not added"}</ContactRow>
              <ContactRow icon={<CalendarSolid className="h-[18px] w-[18px]" cutout="#dfeafb" />}>Member since {user.memberSince}</ContactRow>
            </ul>
          </div>

          <div className="hidden flex-none self-center pr-6 lg:block">
            <p className={cn(handwriting.className, "-rotate-[8deg] text-[30px] leading-[1.15]", NAVY)}>
              &ldquo;Learning today
              <br />
              <span className="ml-2">for a better tomorrow.&rdquo;</span>
            </p>
            <svg viewBox="0 0 120 14" className="ml-8 mt-1 h-3.5 w-28 -rotate-[6deg]" aria-hidden="true">
              <path d="M3 11 C 40 4, 80 2, 117 3" stroke="#1a5cff" strokeWidth="3" fill="none" strokeLinecap="round" />
            </svg>
          </div>
        </div>
      </section>

      <div className="flex gap-2 overflow-x-auto border-b border-[#e3e9f5] no-scrollbar" role="tablist">
        {profileSections.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={cn(
                "-mb-px flex flex-none items-center gap-3 whitespace-nowrap border-b-[3px] px-7 py-3.5 text-base transition-colors",
                active ? "border-[#1a5cff] font-medium text-[#1a5cff]" : "border-transparent text-[#3d4b6b] hover:text-[#0d1b52]",
              )}
            >
              <Icon className={cn("h-[22px] w-[22px]", active ? "text-[#1a5cff]" : "text-[#3d4b6b]")} />
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex min-w-0 flex-col gap-5">
          {!profile ? (
            <Panel title={profileSections.find((s) => s.id === tab)!.label}>
              {loadError ? (
                <p role="alert" className="flex flex-wrap items-center gap-3 text-sm text-rose-600">
                  <AlertCircle className="h-4 w-4" />
                  Couldn&apos;t load your profile.
                  <button type="button" onClick={refreshProfile} className="font-medium text-[#1a5cff] hover:underline">
                    Try again
                  </button>
                </p>
              ) : (
                <p className="flex items-center gap-2 text-sm text-[#4b5a7a]">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading your profile…
                </p>
              )}
            </Panel>
          ) : (
            <>
              {tab === "personal" && (
                <>
                  <Panel title="Personal Information">
                    <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
                      <InfoItem label="Full Name" value={profile.fullName} />
                      <InfoItem label="Email Address" value={profile.email} />
                      <InfoItem label="Phone Number" value={profile.phone} />
                      <InfoItem label="Date of Birth" value={formatDate(profile.dateOfBirth)} />
                      <InfoItem label="Gender" value={profile.gender} />
                      <InfoItem label="Location" value={profile.location} />
                      <InfoItem label="Bio" value={profile.bio} wide />
                    </dl>
                  </Panel>
                  {role !== "learner" && <RoleDetailsCard profile={roleProfile} />}
                </>
              )}

              {tab === "education" && (
                <Panel title="Education">
                  {profile.education.length === 0 ? (
                    <EmptySection text="No education added yet." href={editHref("education")} cta="Add education" />
                  ) : (
                    <ul className="divide-y divide-[#eef2f8]">
                      {profile.education.map((item, i) => (
                        <li key={`${item.degree}-${i}`} className="flex items-start gap-3 py-3">
                          <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-[#e6effd] text-[#1a5cff]">
                            <GraduationCapSolid className="h-5 w-5" />
                          </span>
                          <span>
                            <span className={cn("block font-medium", NAVY)}>{item.degree}</span>
                            <span className="block text-sm text-[#4b5a7a]">
                              {item.institution} · {formatPeriod(item)}
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Panel>
              )}

              {tab === "skills" && (
                <Panel title="Skills">
                  {profile.skills.length === 0 ? (
                    <EmptySection text="No skills added yet." href={editHref("skills")} cta="Add skills" />
                  ) : (
                    <ul className="space-y-4">
                      {profile.skills.map((skill) => (
                        <li key={skill.name}>
                          <div className="mb-1.5 flex justify-between text-sm">
                            <span className={cn("font-medium", NAVY)}>{skill.name}</span>
                            <span className="text-[#4b5a7a]">{skill.level}%</span>
                          </div>
                          <ProgressBar value={skill.level} className="h-2" />
                        </li>
                      ))}
                    </ul>
                  )}
                </Panel>
              )}

              {tab === "interests" && (
                <Panel title="Interests">
                  {profile.interests.length === 0 ? (
                    <EmptySection text="No interests added yet." href={editHref("interests")} cta="Add interests" />
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {profile.interests.map((interest) => (
                        <span key={interest} className="rounded-full bg-[#e6effd] px-3 py-1.5 text-sm font-medium text-[#1a5cff]">
                          {interest}
                        </span>
                      ))}
                    </div>
                  )}
                </Panel>
              )}

              {tab === "social" && (
                <Panel title="Social Links">
                  {profile.socialLinks.length === 0 ? (
                    <EmptySection text="No social links added yet." href={editHref("social")} cta="Add a link" />
                  ) : (
                    <ul className="space-y-3">
                      {profile.socialLinks.map((link, i) => (
                        <li key={`${link.url}-${i}`} className="flex items-center gap-3 text-sm">
                          <LinkIcon className="h-4 w-4 flex-none text-[#1a5cff]" />
                          <span className={cn("w-24 flex-none font-medium", NAVY)}>{link.platform}</span>
                          <a
                            href={socialHref(link.url)}
                            target="_blank"
                            rel="noopener noreferrer nofollow"
                            className="flex min-w-0 items-center gap-1.5 text-[#1a3fb8] hover:underline"
                          >
                            <span className="truncate">{link.url}</span>
                            <ExternalLink className="h-3.5 w-3.5 flex-none" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </Panel>
              )}
            </>
          )}
        </div>

        <aside className="flex flex-col gap-5">
          <Panel title="Profile Completion" compact>
            <div className="flex items-center gap-6">
              <CompletionRing value={roleProfile.completion} />
              <div className="min-w-0">
                <p className="text-lg font-bold text-[#16a34a]">{roleProfile.completion >= 80 ? "Great progress!" : "Almost there!"}</p>
                <p className="mt-1 text-[15px] leading-snug text-[#4b5a7a]">Complete your profile to unlock more opportunities.</p>
                <Link
                  href="/profile/edit"
                  className="mt-3 flex h-9 w-full items-center justify-center rounded-md border border-[#1a5cff] text-[15px] font-medium text-[#1a5cff] hover:bg-[#eef3ff]"
                >
                  Complete Profile
                </Link>
              </div>
            </div>
          </Panel>

          <Panel title="Quick Links" compact>
            <ul className="space-y-1">
              <QuickLink icon={<ExternalLinkSolid className="h-5 w-5" />} href="/profile/edit">
                Edit Profile
              </QuickLink>
              <QuickLink icon={<LockSolid className="h-5 w-5" />} href="/account-settings/change-password">
                Change Password
              </QuickLink>
              <QuickLink icon={<GearSolid className="h-5 w-5" />} href="/account-settings">
                Account Settings
              </QuickLink>
              <QuickLink icon={<BellSolid className="h-5 w-5" />} href="/notifications">
                Notification Preferences
              </QuickLink>
            </ul>
          </Panel>

          <Panel title="Need Help?" compact>
            <div className="flex items-center gap-3">
              <QuestionSolid className="h-8 w-8 flex-none text-[#1a5cff]" />
              <p className="text-[15px] text-[#3d4b6b]">If you have any questions, we&apos;re here to help!</p>
            </div>
            <Link
              href="/help"
              className="mx-auto mt-4 flex h-10 max-w-[300px] items-center justify-center gap-2 rounded-md border border-[#1a5cff] text-[15px] font-medium text-[#1a5cff] hover:bg-[#eef3ff]"
            >
              <ExternalLinkSolid className="h-[18px] w-[18px]" />
              Go to Help &amp; Support
            </Link>
          </Panel>
        </aside>
      </div>
    </SharedShell>
  );
}

function ContactRow({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-center gap-4">
      <span className="flex w-5 justify-center text-[#3d4b6b]">{icon}</span>
      {children}
    </li>
  );
}

function InfoItem({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <dt className={cn("mb-2 text-[15px] font-medium", NAVY)}>{label}</dt>
      <dd
        className={cn(
          "rounded-md border border-[#e3e9f5] bg-[#f7f9fd] px-4 text-[15px]",
          wide ? "min-h-[96px] whitespace-pre-wrap py-3 leading-relaxed" : "flex min-h-10 items-center py-2",
          value ? "text-[#0d1b52]" : "italic text-slate-400",
        )}
      >
        {value || "Not added"}
      </dd>
    </div>
  );
}

function EmptySection({ text, href, cta }: { text: string; href: string; cta: string }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-[#cfd8e8] px-4 py-8 text-center">
      <p className="text-sm text-[#4b5a7a]">{text}</p>
      <Link href={href} className="flex h-9 items-center gap-1.5 rounded-md border border-[#1a5cff] px-4 text-sm font-medium text-[#1a5cff] hover:bg-[#eef3ff]">
        <Plus className="h-4 w-4" />
        {cta}
      </Link>
    </div>
  );
}

function QuickLink({ icon, href, children }: { icon: ReactNode; href: string; children: ReactNode }) {
  return (
    <li>
      <Link href={href} className="flex w-full items-center gap-4 rounded-md px-1 py-1.5 text-[15px] font-medium text-[#1f3a9f] hover:bg-[#eef3ff]">
        <span className="text-[#1a5cff]">{icon}</span>
        {children}
      </Link>
    </li>
  );
}

function CompletionRing({ value }: { value: number }) {
  const size = 124;
  const stroke = 13;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = (value / 100) * circumference;
  return (
    <div className="relative flex-none" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#e5eaf2" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#16a34a"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference - dash}`}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[26px] font-bold text-[#166534]">{value}%</span>
    </div>
  );
}

function RoleDetailsCard({ profile }: { profile: RoleProfile }) {
  return (
    <Panel title={profile.detailsTitle}>
      <dl className="divide-y divide-[#eef2f8]">
        {profile.details.map((detail) => (
          <div key={detail.label} className="grid gap-1 py-2.5 text-sm sm:grid-cols-[200px_1fr]">
            <dt className="text-[#4b5a7a]">{detail.label}</dt>
            <dd className={cn("font-medium", NAVY)}>{detail.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs text-slate-400">These details are managed by your organization and can&apos;t be edited here.</p>
    </Panel>
  );
}
