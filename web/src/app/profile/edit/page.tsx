"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ChevronDown, Loader2, Lock, Plus, Trash2, Upload, X } from "lucide-react";
import { SharedShell } from "@/components/layout/SharedShell";
import { LearnerPageHeader } from "@/components/layout/learner/LearnerPageHeader";
import { Avatar } from "@/components/common/Avatar";
import { useSession } from "@/components/providers/SessionProvider";
import { CalendarSolid, CameraSolid } from "@/components/layout/learner/LearnerIcons";
import { Field, NAVY, Panel, formatDate, inputClass, profileSections, resizeImage } from "@/components/profile/profileUi";
import {
  BIO_MAX,
  GENDER_OPTIONS,
  LIMITS,
  NAME_MAX,
  SOCIAL_PLATFORMS,
  parseProfileUpdate,
  type EducationEntry,
  type SkillEntry,
  type SocialLink,
  type UserProfile,
} from "@/lib/profile";
import { cn } from "@/lib/utils";
import { invalidateUserCollections } from "@/lib/platformCache";

type Keyed<T> = T & { key: number };
type EducationDraft = Keyed<EducationEntry & { current: boolean }>;

interface Draft {
  fullName: string;
  phone: string;
  dateOfBirth: string;
  gender: string;
  location: string;
  bio: string;
  education: EducationDraft[];
  skills: Keyed<SkillEntry>[];
  interests: string[];
  socialLinks: Keyed<SocialLink>[];
}

type PhotoDraft = { kind: "keep" } | { kind: "set"; dataUrl: string } | { kind: "remove" };

const RETURN_TARGETS = {
  profile: { label: "My Profile", href: "/profile" },
  "account-settings": { label: "Account Settings", href: "/account-settings" },
} as const;

let nextKey = 1;
const keyed = <T,>(item: T): Keyed<T> => ({ ...item, key: nextKey++ });

function toDraft(p: UserProfile): Draft {
  return {
    fullName: p.fullName,
    phone: p.phone,
    dateOfBirth: p.dateOfBirth,
    gender: p.gender || GENDER_OPTIONS[0],
    location: p.location,
    bio: p.bio,
    education: p.education.map((e) => keyed({ ...e, current: !!e.startYear && !e.endYear })),
    skills: p.skills.map(keyed),
    interests: [...p.interests],
    socialLinks: p.socialLinks.map(keyed),
  };
}

function toPayload(d: Draft) {
  return {
    fullName: d.fullName,
    phone: d.phone,
    dateOfBirth: d.dateOfBirth,
    gender: d.gender,
    location: d.location,
    bio: d.bio,
    education: d.education.map(({ degree, institution, startYear, endYear, current }) => ({
      degree,
      institution,
      startYear,
      endYear: current ? "" : endYear,
    })),
    skills: d.skills.map(({ name, level }) => ({ name, level })),
    interests: d.interests,
    socialLinks: d.socialLinks.map(({ platform, url }) => ({ platform, url })),
  };
}

const smallButton =
  "flex h-9 items-center gap-1.5 rounded-md border border-[#1a5cff] px-3.5 text-sm font-medium text-[#1a5cff] hover:bg-[#eef3ff] disabled:cursor-not-allowed disabled:opacity-50";
const removeButton =
  "flex h-9 w-9 flex-none items-center justify-center rounded-md border border-[#e3e9f5] text-[#5b6479] hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600";

export default function EditProfilePage() {
  const router = useRouter();
  // the form starts from the profile stored in localStorage
  const { user, profile, profileError, refreshProfile, saveProfile } = useSession();
  const [returnTo, setReturnTo] = useState<{ label: string; href: string }>(RETURN_TARGETS.profile);
  const [saved, setSaved] = useState<UserProfile | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [photo, setPhoto] = useState<PhotoDraft>({ kind: "keep" });
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [interestInput, setInterestInput] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const datePicker = useRef<HTMLInputElement>(null);
  const focusNext = useRef<string | null>(null);

  useEffect(() => {
    const from = new URLSearchParams(window.location.search).get("from");
    if (from === "account-settings") setReturnTo(RETURN_TARGETS["account-settings"]);
  }, []);

  const loadedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!profile || loadedFor.current === profile.email) return;
    loadedFor.current = profile.email;
    setSaved(profile);
    setDraft(toDraft(profile));
    setPhoto({ kind: "keep" });
  }, [profile, user.email]);

  useEffect(() => {
    setLoadError(profileError && !profile);
  }, [profileError, profile]);

  const load = useCallback(async () => refreshProfile(), [refreshProfile]);

  useEffect(() => {
    if (!draft) return;
    const hash = window.location.hash.slice(1);
    if (!hash) return;
    const timer = window.setTimeout(() => document.getElementById(hash)?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved?.email]);

  useEffect(() => {
    if (!focusNext.current) return;
    document.getElementById(focusNext.current)?.focus();
    focusNext.current = null;
  });

  const dirty = useMemo(() => {
    if (!draft || !saved) return false;
    return photo.kind !== "keep" || JSON.stringify(toPayload(draft)) !== JSON.stringify(toPayload(toDraft(saved)));
  }, [draft, saved, photo]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function patch(update: Partial<Draft>) {
    setDraft((d) => (d ? { ...d, ...update } : d));
    setError(null);
  }

  function updateRow<K extends "education" | "skills" | "socialLinks">(list: K, key: number, change: Partial<Draft[K][number]>) {
    setDraft((d) => (d ? { ...d, [list]: (d[list] as Keyed<object>[]).map((row) => (row.key === key ? { ...row, ...change } : row)) } : d));
    setError(null);
  }

  function removeRow(list: "education" | "skills" | "socialLinks", key: number) {
    setDraft((d) => (d ? { ...d, [list]: (d[list] as Keyed<object>[]).filter((row) => row.key !== key) } : d));
    setError(null);
  }

  function addEducation() {
    const row = keyed({ degree: "", institution: "", startYear: "", endYear: "", current: false });
    focusNext.current = `edu-degree-${row.key}`;
    patch({ education: [...draft!.education, row] });
  }

  function addSkill() {
    const row = keyed({ name: "", level: 50 });
    focusNext.current = `skill-name-${row.key}`;
    patch({ skills: [...draft!.skills, row] });
  }

  function addLink() {
    const used = new Set(draft!.socialLinks.map((l) => l.platform));
    const row = keyed({ platform: SOCIAL_PLATFORMS.find((p) => !used.has(p)) ?? "Other", url: "" });
    focusNext.current = `link-url-${row.key}`;
    patch({ socialLinks: [...draft!.socialLinks, row] });
  }

  function addInterest() {
    const value = interestInput.trim().replace(/\s+/g, " ");
    if (!value || !draft) return;
    if (value.length > LIMITS.interest) {
      setError(`Each interest must be ${LIMITS.interest} characters or fewer.`);
      return;
    }
    if (!draft.interests.some((i) => i.toLowerCase() === value.toLowerCase())) {
      if (draft.interests.length >= LIMITS.interests) {
        setError(`Add at most ${LIMITS.interests} interests.`);
        return;
      }
      patch({ interests: [...draft.interests, value] });
    }
    setInterestInput("");
  }

  function onInterestKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addInterest();
    } else if (e.key === "Backspace" && !interestInput && draft?.interests.length) {
      patch({ interests: draft.interests.slice(0, -1) });
    }
  }

  async function onPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setPhotoError(null);
    if (!file.type.startsWith("image/")) {
      setPhotoError("Please choose an image file (PNG, JPEG, WebP or GIF).");
      return;
    }
    try {
      setPhoto({ kind: "set", dataUrl: await resizeImage(file, 320) });
    } catch {
      setPhotoError("Couldn't read that image.");
    }
  }

  function openDatePicker() {
    const picker = datePicker.current;
    if (!picker) return;
    if (typeof picker.showPicker === "function") picker.showPicker();
    else picker.click();
  }

  function showError(message: string) {
    setError(message);
    requestAnimationFrame(() => {
      const box = [...document.querySelectorAll<HTMLElement>("[data-save-error]")].find((el) => el.offsetParent !== null);
      box?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  async function save(event?: FormEvent) {
    event?.preventDefault();
    if (!draft) return;
    const body: Record<string, unknown> = toPayload(draft);
    if (photo.kind === "set") body.avatar = photo.dataUrl;
    if (photo.kind === "remove") body.avatar = null;

    const check = parseProfileUpdate(body);
    if (!check.ok) return showError(check.error);

    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = (await res.json().catch(() => null)) as (UserProfile & { error?: string }) | null;
      if (!res.ok || !json || json.error) throw new Error(json?.error ?? "Couldn't save your profile. Please try again.");
      saveProfile(json);
      invalidateUserCollections();
      setSaved(json);
      setDraft(toDraft(json));
      setPhoto({ kind: "keep" });
      router.push(`${returnTo.href}?updated=1`);
    } catch (err) {
      showError(err instanceof Error ? err.message : "Couldn't save your profile. Please try again.");
      setSaving(false);
    }
  }

  function cancel() {
    if (dirty && !window.confirm("Discard your unsaved changes?")) return;
    router.push(returnTo.href);
  }

  const previewAvatar = photo.kind === "set" ? photo.dataUrl : photo.kind === "remove" ? null : saved?.avatarUrl ?? null;
  const today = new Date().toISOString().slice(0, 10);
  const thisYear = new Date().getFullYear();

  return (
    <SharedShell>
      <LearnerPageHeader
        title="Edit Profile"
        description="Update your personal information, education, skills, interests and social links."
        parent={returnTo}
      />

      {!draft || !saved ? (
        <Panel title="Edit Profile">
          {loadError ? (
            <p role="alert" className="flex flex-wrap items-center gap-3 text-sm text-rose-600">
              <AlertCircle className="h-4 w-4" />
              Couldn&apos;t load your profile.
              <button type="button" onClick={() => void load()} className="font-medium text-[#1a5cff] hover:underline">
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
        <form onSubmit={save} noValidate className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="flex min-w-0 flex-col gap-5">
            <Panel id="photo" title="Profile Photo">
              <div className="flex flex-wrap items-center gap-5">
                <div className="relative">
                  <div className="rounded-full bg-white p-1 shadow-[0_4px_14px_-6px_rgba(13,27,82,0.35)]">
                    <Avatar name={draft.fullName || saved.fullName} src={previewAvatar} className="!h-24 !w-24 !text-3xl" />
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInput.current?.click()}
                    aria-label="Upload a new photo"
                    className="absolute -bottom-0.5 -right-0.5 flex h-9 w-9 items-center justify-center rounded-full border-[3px] border-white bg-[#5b6479] text-white hover:bg-[#4b5367]"
                  >
                    <CameraSolid className="h-4 w-4" cutout="#5b6479" />
                  </button>
                </div>
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => fileInput.current?.click()} className={smallButton}>
                      <Upload className="h-4 w-4" />
                      Upload new photo
                    </button>
                    {previewAvatar && (
                      <button
                        type="button"
                        onClick={() => setPhoto({ kind: "remove" })}
                        className="flex h-9 items-center gap-1.5 rounded-md border border-[#e3e9f5] px-3.5 text-sm font-medium text-[#5b6479] hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                        Remove photo
                      </button>
                    )}
                    {photo.kind !== "keep" && (
                      <button type="button" onClick={() => setPhoto({ kind: "keep" })} className="h-9 px-2 text-sm font-medium text-[#1a3fb8] hover:underline">
                        Undo
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-[#4b5a7a]">
                    {photo.kind === "set" ? "New photo — saved when you press Save Changes." : photo.kind === "remove" ? "Photo will be removed when you save." : "PNG, JPEG, WebP or GIF. It's cropped to a square."}
                  </p>
                  {photoError && (
                    <p role="alert" className="text-xs font-medium text-rose-600">
                      {photoError}
                    </p>
                  )}
                </div>
                <input ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={onPhoto} />
              </div>
            </Panel>

            <Panel id="personal" title={<SectionTitle id="personal" />}>
              <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
                <Field label="Full Name" htmlFor="full-name">
                  <input
                    id="full-name"
                    value={draft.fullName}
                    onChange={(e) => patch({ fullName: e.target.value })}
                    maxLength={NAME_MAX}
                    autoComplete="name"
                    required
                    className={inputClass}
                  />
                </Field>
                <Field label="Email Address" htmlFor="email" hint="Your sign-in email can't be changed here.">
                  <div className="relative">
                    <input id="email" value={saved.email} disabled readOnly className={cn(inputClass, "cursor-not-allowed bg-[#f1f4f9] pr-10 text-slate-400")} />
                    <Lock className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  </div>
                </Field>
                <Field label="Phone Number" htmlFor="phone">
                  <input
                    id="phone"
                    type="tel"
                    value={draft.phone}
                    onChange={(e) => patch({ phone: e.target.value })}
                    maxLength={30}
                    autoComplete="tel"
                    placeholder="+880 1XXX XXXXXX"
                    className={inputClass}
                  />
                </Field>
                <Field label="Date of Birth" htmlFor="dob-display">
                  <div className="relative">
                    <input
                      id="dob-display"
                      readOnly
                      value={formatDate(draft.dateOfBirth)}
                      onClick={openDatePicker}
                      placeholder="Select a date"
                      className={cn(inputClass, "cursor-pointer pr-11")}
                    />
                    <button
                      type="button"
                      onClick={openDatePicker}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#3d4b6b]"
                      aria-label="Choose date of birth"
                    >
                      <CalendarSolid className="h-5 w-5" />
                    </button>
                    <input
                      ref={datePicker}
                      type="date"
                      value={draft.dateOfBirth}
                      max={today}
                      onChange={(e) => patch({ dateOfBirth: e.target.value })}
                      tabIndex={-1}
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-0 left-0 h-0 w-full opacity-0"
                    />
                  </div>
                </Field>
                <Field label="Gender" htmlFor="gender">
                  <div className="relative">
                    <select id="gender" value={draft.gender} onChange={(e) => patch({ gender: e.target.value })} className={cn(inputClass, "appearance-none pr-10")}>
                      {GENDER_OPTIONS.map((option) => (
                        <option key={option}>{option}</option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#3d4b6b]" />
                  </div>
                </Field>
                <Field label="Location" htmlFor="location">
                  <input
                    id="location"
                    value={draft.location}
                    onChange={(e) => patch({ location: e.target.value })}
                    maxLength={100}
                    autoComplete="address-level2"
                    placeholder="City, Country"
                    className={inputClass}
                  />
                </Field>
                <div className="sm:col-span-2">
                  <label htmlFor="bio" className={cn("mb-2 block text-[15px] font-medium", NAVY)}>
                    Bio
                  </label>
                  <textarea
                    id="bio"
                    value={draft.bio}
                    onChange={(e) => patch({ bio: e.target.value })}
                    maxLength={BIO_MAX}
                    rows={4}
                    placeholder="Tell others a little about yourself…"
                    className="w-full resize-none rounded-md border border-[#cfd8e8] bg-white px-4 py-3 text-[15px] leading-relaxed text-[#0d1b52] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20"
                  />
                  <p className="mt-1 text-right text-sm text-[#4b5a7a]">
                    {draft.bio.length}/{BIO_MAX}
                  </p>
                </div>
              </div>
            </Panel>

            <Panel
              id="education"
              title={<SectionTitle id="education" />}
              action={
                <button type="button" onClick={addEducation} disabled={draft.education.length >= LIMITS.education} className={smallButton}>
                  <Plus className="h-4 w-4" />
                  Add Education
                </button>
              }
            >
              {draft.education.length === 0 ? (
                <EmptyHint>No education added yet. Use “Add Education” to add your degrees and schools.</EmptyHint>
              ) : (
                <ul className="space-y-4">
                  {draft.education.map((row, i) => (
                    <li key={row.key} className="rounded-lg border border-[#e3e9f5] bg-[#fbfcff] p-4">
                      <div className="mb-3 flex items-center justify-between">
                        <span className="text-sm font-semibold text-[#4b5a7a]">Education {i + 1}</span>
                        <button type="button" onClick={() => removeRow("education", row.key)} className={removeButton} aria-label={`Remove education ${i + 1}`}>
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Degree / Certificate" htmlFor={`edu-degree-${row.key}`}>
                          <input
                            id={`edu-degree-${row.key}`}
                            value={row.degree}
                            onChange={(e) => updateRow("education", row.key, { degree: e.target.value })}
                            maxLength={LIMITS.text}
                            placeholder="e.g. B.Sc. in Computer Science"
                            className={inputClass}
                          />
                        </Field>
                        <Field label="Institution" htmlFor={`edu-inst-${row.key}`}>
                          <input
                            id={`edu-inst-${row.key}`}
                            value={row.institution}
                            onChange={(e) => updateRow("education", row.key, { institution: e.target.value })}
                            maxLength={LIMITS.text}
                            placeholder="e.g. IUBAT"
                            className={inputClass}
                          />
                        </Field>
                        <Field label="Start Year" htmlFor={`edu-start-${row.key}`}>
                          <input
                            id={`edu-start-${row.key}`}
                            inputMode="numeric"
                            value={row.startYear}
                            onChange={(e) => updateRow("education", row.key, { startYear: e.target.value.replace(/\D/g, "").slice(0, 4) })}
                            placeholder={`e.g. ${thisYear - 3}`}
                            className={inputClass}
                          />
                        </Field>
                        <Field label={row.current ? "End Year" : "End / Completion Year"} htmlFor={`edu-end-${row.key}`}>
                          <input
                            id={`edu-end-${row.key}`}
                            inputMode="numeric"
                            value={row.current ? "" : row.endYear}
                            disabled={row.current}
                            onChange={(e) => updateRow("education", row.key, { endYear: e.target.value.replace(/\D/g, "").slice(0, 4) })}
                            placeholder={row.current ? "Present" : `e.g. ${thisYear}`}
                            className={cn(inputClass, row.current && "cursor-not-allowed bg-[#f1f4f9]")}
                          />
                        </Field>
                      </div>
                      <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-sm text-[#3d4b6b]">
                        <input
                          type="checkbox"
                          checked={row.current}
                          onChange={(e) => updateRow("education", row.key, { current: e.target.checked })}
                          className="h-4 w-4 rounded border-[#cfd8e8] accent-[#1a5cff]"
                        />
                        I&apos;m currently studying here
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel
              id="skills"
              title={<SectionTitle id="skills" />}
              action={
                <button type="button" onClick={addSkill} disabled={draft.skills.length >= LIMITS.skills} className={smallButton}>
                  <Plus className="h-4 w-4" />
                  Add Skill
                </button>
              }
            >
              {draft.skills.length === 0 ? (
                <EmptyHint>No skills added yet. Use “Add Skill” and set how confident you are in each one.</EmptyHint>
              ) : (
                <ul className="space-y-3">
                  {draft.skills.map((row, i) => (
                    <li key={row.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-lg border border-[#e3e9f5] bg-[#fbfcff] p-3 sm:grid-cols-[minmax(0,220px)_minmax(0,1fr)_auto]">
                      <input
                        id={`skill-name-${row.key}`}
                        value={row.name}
                        onChange={(e) => updateRow("skills", row.key, { name: e.target.value })}
                        maxLength={LIMITS.interest}
                        placeholder="Skill name, e.g. Python"
                        aria-label={`Skill ${i + 1} name`}
                        className={inputClass}
                      />
                      <div className="col-span-2 flex items-center gap-3 sm:col-span-1 sm:row-start-1 sm:col-start-2">
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          value={row.level}
                          onChange={(e) => updateRow("skills", row.key, { level: Number(e.target.value) })}
                          aria-label={`${row.name || `Skill ${i + 1}`} level`}
                          className="h-2 min-w-0 flex-1 cursor-pointer accent-[#1a5cff]"
                        />
                        <span className="w-11 flex-none text-right text-sm font-semibold tabular-nums text-[#1a3fb8]">{row.level}%</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeRow("skills", row.key)}
                        className={cn(removeButton, "row-start-1 col-start-2 sm:col-start-3")}
                        aria-label={`Remove ${row.name || `skill ${i + 1}`}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel id="interests" title={<SectionTitle id="interests" />}>
              <div className="flex flex-wrap gap-2">
                {draft.interests.map((interest) => (
                  <span key={interest} className="flex items-center gap-1.5 rounded-full bg-[#e6effd] py-1.5 pl-3 pr-1.5 text-sm font-medium text-[#1a5cff]">
                    {interest}
                    <button
                      type="button"
                      onClick={() => patch({ interests: draft.interests.filter((i) => i !== interest) })}
                      aria-label={`Remove ${interest}`}
                      className="flex h-5 w-5 items-center justify-center rounded-full hover:bg-[#cddcfb]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
                {draft.interests.length === 0 && <p className="text-sm text-[#4b5a7a]">No interests added yet.</p>}
              </div>
              <div className="mt-4 flex gap-2">
                <input
                  value={interestInput}
                  onChange={(e) => setInterestInput(e.target.value)}
                  onKeyDown={onInterestKey}
                  maxLength={LIMITS.interest}
                  placeholder="Type an interest and press Enter, e.g. Data Science"
                  aria-label="New interest"
                  disabled={draft.interests.length >= LIMITS.interests}
                  className={inputClass}
                />
                <button type="button" onClick={addInterest} disabled={!interestInput.trim()} className={cn(smallButton, "h-10 flex-none")}>
                  <Plus className="h-4 w-4" />
                  Add
                </button>
              </div>
            </Panel>

            <Panel
              id="social"
              title={<SectionTitle id="social" />}
              action={
                <button type="button" onClick={addLink} disabled={draft.socialLinks.length >= LIMITS.socialLinks} className={smallButton}>
                  <Plus className="h-4 w-4" />
                  Add Link
                </button>
              }
            >
              {draft.socialLinks.length === 0 ? (
                <EmptyHint>No social links added yet. Use “Add Link” to share your LinkedIn, GitHub or portfolio.</EmptyHint>
              ) : (
                <ul className="space-y-3">
                  {draft.socialLinks.map((row, i) => (
                    <li key={row.key} className="flex flex-col gap-2 rounded-lg border border-[#e3e9f5] bg-[#fbfcff] p-3 sm:flex-row sm:items-center">
                      <div className="relative sm:w-44 sm:flex-none">
                        <select
                          value={row.platform}
                          onChange={(e) => updateRow("socialLinks", row.key, { platform: e.target.value })}
                          aria-label={`Link ${i + 1} platform`}
                          className={cn(inputClass, "appearance-none pr-9")}
                        >
                          {SOCIAL_PLATFORMS.map((p) => (
                            <option key={p}>{p}</option>
                          ))}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#3d4b6b]" />
                      </div>
                      <div className="flex min-w-0 flex-1 gap-2">
                        <input
                          id={`link-url-${row.key}`}
                          type="url"
                          value={row.url}
                          onChange={(e) => updateRow("socialLinks", row.key, { url: e.target.value })}
                          maxLength={200}
                          placeholder="e.g. linkedin.com/in/your-name"
                          aria-label={`Link ${i + 1} address`}
                          className={inputClass}
                        />
                        <button type="button" onClick={() => removeRow("socialLinks", row.key)} className={cn(removeButton, "h-10 w-10")} aria-label={`Remove link ${i + 1}`}>
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            {error && (
              <div data-save-error role="alert" className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[15px] font-medium text-rose-700 xl:hidden">
                <AlertCircle className="mt-0.5 h-5 w-5 flex-none" />
                {error}
              </div>
            )}

            <div className="flex flex-wrap gap-4 xl:hidden">
              <SaveButtons saving={saving} dirty={dirty} onCancel={cancel} />
            </div>
          </div>

          <aside className="hidden xl:block">
            <div className="sticky top-[84px] flex flex-col gap-5">
              <Panel title="Sections" compact>
                <ul className="space-y-1">
                  {[{ id: "photo", label: "Profile Photo" }, ...profileSections].map((s) => (
                    <li key={s.id}>
                      <a
                        href={`#${s.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          document.getElementById(s.id)?.scrollIntoView({ behavior: "smooth", block: "start" });
                        }}
                        className="block rounded-md px-2 py-1.5 text-[15px] font-medium text-[#1f3a9f] hover:bg-[#eef3ff]"
                      >
                        {s.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </Panel>
              <Panel title="Save your changes" compact>
                <p className="text-sm text-[#4b5a7a]">{dirty ? "You have unsaved changes." : "No changes yet."}</p>
                {error && (
                  <p data-save-error role="alert" className="mt-3 flex items-start gap-2 rounded-md bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">
                    <AlertCircle className="mt-0.5 h-4 w-4 flex-none" />
                    {error}
                  </p>
                )}
                <div className="mt-4 flex flex-col gap-3">
                  <SaveButtons saving={saving} dirty={dirty} onCancel={cancel} stacked />
                </div>
              </Panel>
            </div>
          </aside>
        </form>
      )}
    </SharedShell>
  );
}

function SectionTitle({ id }: { id: (typeof profileSections)[number]["id"] }) {
  const section = profileSections.find((s) => s.id === id)!;
  const Icon = section.icon;
  return (
    <>
      <Icon className="h-[22px] w-[22px] text-[#1a5cff]" />
      {section.label}
    </>
  );
}

function EmptyHint({ children }: { children: ReactNode }) {
  return <p className="rounded-lg border border-dashed border-[#cfd8e8] px-4 py-6 text-center text-sm text-[#4b5a7a]">{children}</p>;
}

function SaveButtons({ saving, dirty, onCancel, stacked }: { saving: boolean; dirty: boolean; onCancel: () => void; stacked?: boolean }) {
  return (
    <>
      <button
        type="submit"
        disabled={saving || !dirty}
        className={cn(
          "flex h-12 items-center justify-center gap-2 rounded-md bg-[#1a5cff] px-10 text-base font-medium text-white hover:bg-[#1450e6] disabled:cursor-not-allowed disabled:opacity-60",
          stacked && "w-full",
        )}
      >
        {saving && <Loader2 className="h-4 w-4 animate-spin" />}
        Save Changes
      </button>
      <button
        type="button"
        onClick={onCancel}
        disabled={saving}
        className={cn(
          "h-12 rounded-md border border-[#1a5cff] px-10 text-base font-medium text-[#1a5cff] hover:bg-[#eef3ff] disabled:opacity-60",
          stacked && "w-full",
        )}
      >
        Cancel
      </button>
    </>
  );
}
