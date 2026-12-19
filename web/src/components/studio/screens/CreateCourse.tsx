"use client";

import { useState, type DragEvent, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Camera,
  CheckCircle2,
  Circle,
  Clock3,
  CloudUpload,
  Eye,
  FileText,
  Image as ImageIcon,
  Loader2,
  Plus,
  Save,
  Tag,
  Target,
  Trash2,
  Trophy,
  Users,
  Video,
  X,
  Award,
  Lightbulb,
  Send,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ago, bytes, courseLessons, hm, studioFileHref } from "@/lib/studio/format";
import type { LessonType, StudioCourse } from "@/lib/studio/types";
import { StudioCover } from "../art";
import { RichText } from "../editor";
import { BTN, BTN_LIGHT, BTN_WHITE, Badge, Card, Field, INPUT, Initials, MUTED, Modal, NAVY, SCARD, Studio, StudioHero, Toggle, ViewAll, pickFile, useStudio , inputCls } from "../kit";

const CATEGORIES = ["Technology", "Data & Analytics", "Marketing", "Business", "Personal Development", "Design", "Language"];
const DURATIONS = [60, 120, 180, 300, 480, 600, 900, 1200, 1800, 2400];
const TIPS = [
  "Use a clear and descriptive title",
  "Write measurable learning objectives",
  "Include high-quality images and videos",
  "Structure your content into modules",
  "Set realistic duration and requirements",
  "Review all details before publishing",
];
const MORE_TIPS = ["Keep videos under 15 minutes each", "Add a quiz at the end of every module", "Provide downloadable resources for practice", "Use real-world examples and case studies", "Reply to learner questions within 48 hours"];

type Form = {
  title: string;
  category: string;
  level: string;
  format: StudioCourse["format"];
  language: string;
  estimatedMin: number;
  subtitle: string;
  description: string;
  objectives: string[];
  tags: string[];
  coInstructors: string[];
  targetAudience: string;
  prerequisites: string;
  certification: boolean;
  visibility: StudioCourse["visibility"];
  completionRule: string;
  thumbnailFileId?: string;
  pricing: StudioCourse["pricing"];
};

function formFrom(d: StudioCourse | null): Form {
  return {
    title: d?.title ?? "",
    category: d?.category ?? "",
    level: d?.level ?? "Beginner",
    format: d?.format ?? "Self-Paced",
    language: d?.language ?? "English",
    estimatedMin: d?.estimatedMin ?? 0,
    subtitle: d?.subtitle ?? "",
    description: d?.description ?? "",
    objectives: d?.objectives.length ? d.objectives : ["", "", ""],
    tags: d?.tags ?? ["Web Development", "React", "JavaScript", "HTML", "CSS", "Frontend"],
    coInstructors: d?.coInstructors ?? [],
    targetAudience: d?.targetAudience ?? "",
    prerequisites: d?.prerequisites ?? "",
    certification: d?.certification ?? true,
    visibility: d?.visibility ?? "Private (Only you can see)",
    completionRule: d?.completionRule ?? "Learner must complete all lessons",
    thumbnailFileId: d?.thumbnailFileId,
    pricing: d?.pricing ?? { type: "Free", price: 0, access: "Lifetime", enrollment: "Open" },
  };
}

const STEPS = [
  { n: 1, title: "Basic Info", sub: "Course details and overview" },
  { n: 2, title: "Curriculum", sub: "Add modules and lessons" },
  { n: 3, title: "Pricing / Access", sub: "Set pricing and availability" },
  { n: 4, title: "Media & Publishing", sub: "Upload media and publish" },
];

export function CreateCourse({ trainerName, draft, drafts, step }: { trainerName: string; draft: StudioCourse | null; drafts: StudioCourse[]; step: number }) {
  const { run, upload, busy, toast, router } = useStudio();
  const [f, setF] = useState<Form>(() => formFrom(draft));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [tagInput, setTagInput] = useState("");
  const [coModal, setCoModal] = useState(false);
  const [tipsModal, setTipsModal] = useState(false);
  const [dragging, setDragging] = useState(false);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setF((x) => ({ ...x, [k]: v }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };

  function validate(full: boolean) {
    const e: Record<string, string> = {};
    if (!f.title.trim()) e.title = "Course title is required.";
    if (!f.category) e.category = "Choose a category.";
    if (full) {
      if (!f.estimatedMin) e.estimatedMin = "Select an estimated duration.";
      if (!f.subtitle.trim()) e.subtitle = "Short description is required.";
      if (!f.description.trim()) e.description = "Full description is required.";
      if (f.objectives.filter((o) => o.trim()).length < 3) e.objectives = "Add at least 3 learning objectives.";
    }
    setErrors(e);
    if (Object.keys(e).length) toast(Object.values(e)[0], "error");
    return !Object.keys(e).length;
  }

  async function save(nextStep?: number, opts: { full?: boolean; message?: string } = {}) {
    if (!validate(opts.full ?? false)) return null;
    const payload = { ...f, objectives: f.objectives.map((o) => o.trim()).filter(Boolean), wizardStep: Math.max(draft?.wizardStep ?? 1, nextStep ?? step) };
    let id = draft?.id;
    if (!id) {
      const res = await run<{ id: string }>("course.create", payload, { refresh: false });
      if (!res) return null;
      id = res.id;
    } else if (!(await run("course.update", { courseId: id, patch: payload }, { refresh: false }))) return null;
    toast(opts.message ?? "Draft saved.");
    router.push(`/studio/courses/new?id=${id}&step=${nextStep ?? step}`);
    router.refresh();
    return id;
  }

  async function setCover(file: File | null) {
    if (!file) return;
    if (!/^image\/(png|jpe?g)$/.test(file.type)) return toast("Use a JPG or PNG image.", "error");
    if (file.size > 5 * 1024 * 1024) return toast("Max file size is 5MB.", "error");
    const saved = await upload(file);
    if (saved) {
      set("thumbnailFileId", saved.id);
      toast("Cover image uploaded.");
    }
  }

  function addTag(raw: string) {
    const t = raw.trim().replace(/,$/, "");
    if (!t) return;
    if (f.tags.some((x) => x.toLowerCase() === t.toLowerCase())) return setTagInput("");
    if (f.tags.length >= 20) return toast("You can add up to 20 tags.", "error");
    set("tags", [...f.tags, t.slice(0, 40)]);
    setTagInput("");
  }

  function goStep(n: number) {
    if (n === step) return;
    if (!draft) {
      if (n > 1) toast("Save the basic info first to continue.", "error");
      return;
    }
    router.push(`/studio/courses/new?id=${draft.id}&step=${n}`);
  }

  const previewCourse = { cover: draft?.cover ?? "generic", title: f.title || "Your Course Title Will Appear Here" } as const;
  const minutes = f.estimatedMin || (draft ? draft.modules.reduce((s, m) => s + m.durationMin, 0) : 0);

  return (
    <Studio>
      <StudioHero
        title={draft ? "Edit Course" : "Create Course"}
        subtitle="Create a new engaging course for learners. Share your knowledge, build practical skills, and make a real impact in the Proshikhon community."
        tagline={["Teach", "Inspire", "Empower", "a Brighter Tomorrow"]}
      />

      <nav aria-label="Course creation steps" className={cn(SCARD, "flex flex-wrap items-center gap-2 px-5 py-3")}>
        {STEPS.map((s, i) => (
          <div key={s.n} className="flex min-w-[200px] flex-1 items-center gap-3">
            <button type="button" onClick={() => goStep(s.n)} aria-current={step === s.n ? "step" : undefined} className="flex items-center gap-3 text-left">
              <span
                className={cn(
                  "flex h-10 w-10 flex-none items-center justify-center rounded-full text-lg font-bold",
                  step === s.n ? "bg-[#1a5cff] text-white shadow-[0_0_0_4px_#dbe7ff]" : (draft?.wizardStep ?? 0) > s.n || step > s.n ? "bg-[#16a34a] text-white" : "bg-[#eef1f7] text-[#4b5a7a]",
                )}
              >
                {(draft?.wizardStep ?? 0) > s.n && step !== s.n ? <CheckCircle2 className="h-5 w-5" /> : s.n}
              </span>
              <span>
                <span className={cn("block text-sm font-semibold", step === s.n ? "text-[#1a3fb8]" : NAVY)}>{s.title}</span>
                <span className={cn("block text-xs", MUTED)}>{s.sub}</span>
              </span>
            </button>
            {i < STEPS.length - 1 && <span className="hidden h-px flex-1 bg-[#dbe3f0] lg:block" />}
          </div>
        ))}
      </nav>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex min-w-0 flex-col gap-4">
          {step === 1 && (
            <>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
                <Card title="Course Basic Information" icon={<FileText />}>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1.4fr_1fr]">
                    <Field label="Course Title" required hint={<span className="block text-right">{f.title.length}/100</span>}>
                      <input value={f.title} onChange={(e) => set("title", e.target.value)} maxLength={100} placeholder="e.g. Complete Web Development Bootcamp" className={inputCls(errors.title && "border-rose-400")} />
                    </Field>
                    <Field label="Category" required>
                      <select value={f.category} onChange={(e) => set("category", e.target.value)} className={inputCls(errors.category && "border-rose-400")}>
                        <option value="">Select a category</option>
                        {CATEGORIES.map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </Field>
                  </div>
                  <div className="mt-2 grid grid-cols-2 items-end gap-3 md:grid-cols-4">
                    <Field label="Difficulty Level" required>
                      <select value={f.level} onChange={(e) => set("level", e.target.value)} className={INPUT}>
                        {["Beginner", "Intermediate", "Advanced", "All Levels"].map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Course Format" required>
                      <select value={f.format} onChange={(e) => set("format", e.target.value as Form["format"])} className={INPUT}>
                        <option value="Self-Paced">Self-paced</option>
                        <option value="Blended">Blended</option>
                        <option value="Instructor-Led">Instructor-led</option>
                      </select>
                    </Field>
                    <Field label="Language" required>
                      <select value={f.language} onChange={(e) => set("language", e.target.value)} className={INPUT}>
                        {["English", "Bangla", "Hindi", "Arabic"].map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Estimated Duration" required>
                      <span className="relative block">
                        <Clock3 className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0d1b52]" />
                        <select value={f.estimatedMin} onChange={(e) => set("estimatedMin", Number(e.target.value))} className={inputCls("pl-8", errors.estimatedMin && "border-rose-400")}>
                          <option value={0}>Select duration</option>
                          {DURATIONS.map((d) => (
                            <option key={d} value={d}>
                              {d / 60} hour{d === 60 ? "" : "s"}
                            </option>
                          ))}
                        </select>
                      </span>
                    </Field>
                  </div>
                  <Field label="Short Description" required className="mt-3" hint={<span className="block text-right">{f.subtitle.length}/250</span>}>
                    <textarea value={f.subtitle} onChange={(e) => set("subtitle", e.target.value)} maxLength={250} rows={2} placeholder="Write a brief description of your course (2–3 sentences). This will be shown on the course card." className={inputCls(errors.subtitle && "border-rose-400")} />
                  </Field>
                  <div className="mt-3">
                    <span className={cn("mb-1.5 block text-sm font-medium", NAVY)}>
                      Full Description <span className="text-rose-500">*</span>
                    </span>
                    <RichText value={f.description} onChange={(v) => set("description", v)} max={2000} rows={3} label="Full description" placeholder="Provide a detailed description of your course. Explain what learners will learn, who it's for, and why it's valuable..." />
                    <span className="mt-1 block text-right text-xs text-[#4b5a7a]">{f.description.length}/2000</span>
                  </div>
                </Card>

                <Card title="Course Cover / Thumbnail" icon={<ImageIcon />}>
                  <button
                    type="button"
                    onClick={async () => setCover(await pickFile("image/png,image/jpeg"))}
                    onDragOver={(e: DragEvent) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e: DragEvent) => {
                      e.preventDefault();
                      setDragging(false);
                      void setCover(e.dataTransfer.files?.[0] ?? null);
                    }}
                    className={cn("flex w-full flex-col items-center rounded-lg border-2 border-dashed px-4 py-6 text-center transition-colors", dragging ? "border-[#1a5cff] bg-[#eef3ff]" : "border-[#c9d6ee] hover:bg-[#f7f9fd]")}
                  >
                    {busy === "upload" ? <Loader2 className="h-8 w-8 animate-spin text-[#1a5cff]" /> : <CloudUpload className="h-9 w-9 text-[#1a5cff]" />}
                    <span className={cn("mt-2 text-sm font-medium", NAVY)}>Drag &amp; drop an image here</span>
                    <span className="text-xs text-[#1a5cff]">or click to browse</span>
                    <span className={cn("mt-3 text-xs", MUTED)}>Recommended size: 1280 × 720 (16:9)</span>
                    <span className={cn("text-xs", MUTED)}>Max file size: 5MB (JPG, PNG)</span>
                  </button>
                  <div className="relative mt-3 overflow-hidden rounded-lg">
                    <StudioCover art={previewCourse.cover} title={previewCourse.title} thumbnailFileId={f.thumbnailFileId} className="aspect-video w-full" />
                    <button type="button" onClick={async () => setCover(await pickFile("image/png,image/jpeg"))} className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-md bg-black/60 px-3 py-1.5 text-sm font-medium text-white hover:bg-black/75">
                      <Camera className="h-4 w-4" /> Change Image
                    </button>
                    {f.thumbnailFileId && (
                      <button type="button" aria-label="Remove image" onClick={() => set("thumbnailFileId", undefined)} className="absolute right-2 top-2 rounded-full bg-black/60 p-1 text-white hover:bg-black/75">
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </Card>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <Card title="Learning Objectives" icon={<Target />}>
                  <p className={cn("-mt-2 mb-3 pl-7 text-xs", MUTED)}>Add 3–6 key learning objectives that learners will achieve from this course.</p>
                  <ol className="space-y-2">
                    {f.objectives.map((o, i) => (
                      <li key={i} className="flex items-center gap-2">
                        <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-[#16a34a] text-xs font-bold text-white">{i + 1}</span>
                        <input
                          value={o}
                          onChange={(e) => set("objectives", f.objectives.map((x, j) => (j === i ? e.target.value : x)))}
                          maxLength={200}
                          aria-label={`Learning objective ${i + 1}`}
                          placeholder={["e.g. Build responsive websites using HTML and CSS", "e.g. Develop dynamic web applications with React", "e.g. Deploy real-world projects to production", "e.g. Write clean, maintainable code", "e.g. Debug common problems", "e.g. Work confidently with APIs"][i]}
                          className={INPUT}
                        />
                        <button type="button" aria-label={`Remove objective ${i + 1}`} disabled={f.objectives.length <= 1} onClick={() => set("objectives", f.objectives.filter((_, j) => j !== i))} className="text-[#4b5a7a] hover:text-rose-600 disabled:opacity-30">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ol>
                  {errors.objectives && <p className="mt-2 text-xs text-rose-600">{errors.objectives}</p>}
                  <button type="button" disabled={f.objectives.length >= 6} onClick={() => set("objectives", [...f.objectives, ""])} className={cn(BTN_LIGHT, "mt-3 h-9 text-sm")}>
                    <Plus className="h-4 w-4" /> Add Another Objective
                  </button>
                </Card>

                <Card title="Tags / Skills" icon={<Tag />}>
                  <p className={cn("-mt-2 mb-3 pl-7 text-xs", MUTED)}>Add relevant tags to help learners discover your course.</p>
                  <input
                    value={tagInput}
                    onChange={(e) => (e.target.value.endsWith(",") ? addTag(e.target.value) : setTagInput(e.target.value))}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addTag(tagInput);
                      }
                    }}
                    onBlur={() => addTag(tagInput)}
                    maxLength={40}
                    placeholder="Type a skill or press Enter..."
                    aria-label="Add a tag"
                    className={INPUT}
                  />
                  <div className="mt-3 flex flex-wrap gap-2">
                    {f.tags.map((t) => (
                      <span key={t} className="inline-flex items-center gap-1.5 rounded-md border border-[#dbe5f7] bg-[#eef3fd] px-2.5 py-1 text-xs font-medium text-[#1a3fb8]">
                        {t}
                        <button type="button" aria-label={`Remove ${t}`} onClick={() => set("tags", f.tags.filter((x) => x !== t))}>
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    ))}
                    {f.tags.length === 0 && <span className={cn("text-xs", MUTED)}>No tags yet.</span>}
                  </div>
                </Card>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <Card title="Instructor / Co-instructor" icon={<Users />}>
                  <div className="flex items-center gap-3 rounded-lg border border-[#e3e9f5] p-3">
                    <Initials name={trainerName} className="h-14 w-14 text-base" />
                    <div>
                      <p className="flex flex-wrap items-center gap-2">
                        <span className={cn("font-semibold", NAVY)}>{trainerName}</span>
                        <Badge tone="bg-[#e3ecfd] text-[#1a3fb8]">Lead Instructor</Badge>
                      </p>
                      <p className={cn("text-xs", MUTED)}>Instructor • Proshikhon</p>
                    </div>
                  </div>
                  {f.coInstructors.map((c) => (
                    <div key={c} className="mt-2 flex items-center gap-3 rounded-lg border border-[#e3e9f5] p-2.5">
                      <Initials name={c} />
                      <span className={cn("flex-1 text-sm font-medium", NAVY)}>{c}</span>
                      <Badge>Co-instructor</Badge>
                      <button type="button" aria-label={`Remove ${c}`} onClick={() => set("coInstructors", f.coInstructors.filter((x) => x !== c))} className="text-[#4b5a7a] hover:text-rose-600">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  <button type="button" disabled={f.coInstructors.length >= 5} onClick={() => setCoModal(true)} className="mt-2 flex w-full items-center gap-3 rounded-lg border border-[#dbe5f7] bg-[#f5f8ff] p-3 text-left hover:bg-[#eef3ff] disabled:opacity-50">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#1a5cff] shadow-sm">
                      <Plus className="h-5 w-5" />
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-[#1a3fb8]">Add Co-Instructor</span>
                      <span className={cn("block text-xs", MUTED)}>Invite a co-instructor to collaborate on this course.</span>
                    </span>
                  </button>
                </Card>

                <Card title="Target Audience / Prerequisites" icon={<Users />}>
                  <Field label="Target Audience" hint={<span className="block text-right">{f.targetAudience.length}/300</span>}>
                    <input value={f.targetAudience} onChange={(e) => set("targetAudience", e.target.value)} maxLength={300} placeholder="e.g. Beginners who want to learn web development, students, professionals..." className={INPUT} />
                  </Field>
                  <Field label="Prerequisites (Optional)" className="mt-2" hint={<span className="block text-right">{f.prerequisites.length}/300</span>}>
                    <input value={f.prerequisites} onChange={(e) => set("prerequisites", e.target.value)} maxLength={300} placeholder="e.g. Basic computer knowledge, no prior programming experience required..." className={INPUT} />
                  </Field>
                  <div className="mt-3 flex items-start gap-3">
                    <Award className="mt-0.5 h-6 w-6 flex-none text-[#1a5cff]" />
                    <div className="flex-1">
                      <p className="flex items-center gap-3">
                        <span className={cn("font-semibold", NAVY)}>Certification</span>
                        <Toggle checked={f.certification} onChange={(v) => set("certification", v)} label="Award a certificate" />
                      </p>
                      <p className={cn("text-xs", MUTED)}>Award a certificate upon course completion. Learners will receive a verifiable certificate from Proshikhon.</p>
                    </div>
                  </div>
                </Card>
              </div>
            </>
          )}

          {step === 2 && draft && <CurriculumStep course={draft} />}
          {step === 3 && draft && <PricingStep f={f} set={set} />}
          {step === 4 && draft && <PublishStep course={draft} f={f} setCover={setCover} busy={busy} />}

          {step > 1 && draft && (
            <div className={cn(SCARD, "flex flex-wrap justify-between gap-3 p-4")}>
              <button type="button" onClick={() => goStep(step - 1)} className={cn(BTN_WHITE, "h-10")}>
                ← Back
              </button>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => save(step)} disabled={busy !== null} className={cn(BTN_LIGHT, "h-10")}>
                  <Save className="h-4 w-4" /> Save Draft
                </button>
                {step < 4 ? (
                  <button type="button" onClick={() => save(step + 1, { full: false, message: "Progress saved." })} disabled={busy !== null || (step === 2 && !draft.modules.length)} className={cn(BTN, "h-10")}>
                    Continue to {STEPS[step].title} <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <PublishButtons course={draft} save={() => save(4, { full: true, message: "Saved." })} />
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <Card title="Course Preview" icon={<Eye />}>
            <div className="relative overflow-hidden rounded-lg">
              <StudioCover art={previewCourse.cover} title={previewCourse.title} thumbnailFileId={f.thumbnailFileId} className="aspect-video w-full" />
              <span className="absolute bottom-2 left-2 rounded bg-[#1a5cff] px-2 py-0.5 text-[11px] font-medium text-white">{f.level}</span>
              <span className="absolute bottom-2 right-2 flex items-center gap-1 rounded bg-black/60 px-2 py-0.5 text-[11px] font-semibold text-white">
                <Clock3 className="h-3 w-3" /> {hm(minutes)}
              </span>
            </div>
            <p className={cn("mt-2 line-clamp-2 text-sm font-semibold", NAVY)}>{f.title || "Your Course Title Will Appear Here"}</p>
            <div className="mt-3 space-y-3 divide-y divide-[#eef2f8]">
              <div className="flex items-start gap-3">
                <FileText className="h-5 w-5 flex-none text-[#1a5cff]" />
                <div className="flex-1">
                  <p className="flex items-center justify-between">
                    <span className={cn("text-sm font-semibold", NAVY)}>Course Status</span>
                    <Badge>{draft?.status ?? "Draft"}</Badge>
                  </p>
                  <p className={cn("text-xs", MUTED)}>{draft?.status === "Published" ? "This course is live for learners." : "This course is saved as a draft. You can complete the details and publish when ready."}</p>
                </div>
              </div>
              <div className="flex items-start gap-3 pt-3">
                <Eye className="h-5 w-5 flex-none text-[#1a5cff]" />
                <div className="flex-1">
                  <p className={cn("text-sm font-semibold", NAVY)}>Visibility Settings</p>
                  <select value={f.visibility} onChange={(e) => set("visibility", e.target.value as Form["visibility"])} aria-label="Visibility" className={inputCls("mt-1 h-9 py-1")}>
                    {["Private (Only you can see)", "Organization", "Public"].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                  <p className={cn("mt-1 text-xs", MUTED)}>You can change this before publishing.</p>
                </div>
              </div>
              <div className="flex items-start gap-3 pt-3">
                <Clock3 className="h-5 w-5 flex-none text-[#1a5cff]" />
                <div>
                  <p className={cn("text-sm font-semibold", NAVY)}>Estimated Duration</p>
                  <p className="text-sm text-[#0d1b52]">
                    {Math.floor(minutes / 60)} hours {minutes % 60} minutes
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 pt-3">
                <Trophy className="h-5 w-5 flex-none text-[#1a5cff]" />
                <div className="flex-1">
                  <p className={cn("text-sm font-semibold", NAVY)}>Completion Requirements</p>
                  <select value={f.completionRule} onChange={(e) => set("completionRule", e.target.value)} aria-label="Completion requirement" className={inputCls("mt-1 h-9 py-1")}>
                    {["Learner must complete all lessons", "Learner must pass the final exam", "Learner must complete 80% of lessons"].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                  <p className={cn("mt-1 text-xs", MUTED)}>This setting can be changed later.</p>
                </div>
              </div>
            </div>
            <button type="button" onClick={() => save(step)} disabled={busy !== null} className={cn(BTN, "mt-4 h-11 w-full")}>
              {busy === "course.create" || busy === "course.update" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save Draft
            </button>
            {step === 1 && (
              <button type="button" onClick={() => save(2, { full: true, message: "Basic info saved. Now build your curriculum." })} disabled={busy !== null} className={cn(BTN_LIGHT, "mt-2 h-11 w-full")}>
                Continue to Curriculum <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </Card>

          <Card title="Course Creation Tips" icon={<Lightbulb />} action={<ViewAll onClick={() => setTipsModal(true)} />}>
            <ul className="space-y-1.5">
              {TIPS.map((t) => (
                <li key={t} className="flex items-center gap-2 text-[13px] text-[#26407f]">
                  <CheckCircle2 className="h-4 w-4 flex-none fill-[#16a34a] text-white" /> {t}
                </li>
              ))}
            </ul>
          </Card>

          <Card title="Recent Drafts" icon={<FileText />} action={<ViewAll href="/studio/courses?status=Draft" />}>
            <ul className="space-y-2">
              {drafts.map((d) => (
                <li key={d.id}>
                  <Link href={`/studio/courses/new?id=${d.id}&step=${d.wizardStep || 1}`} className={cn("flex items-center gap-2.5 rounded-md p-1 hover:bg-[#f7f9fd]", d.id === draft?.id && "bg-[#eef3fd]")}>
                    <StudioCover art={d.cover} title={d.title} thumbnailFileId={d.thumbnailFileId} className="h-9 w-14 flex-none rounded" />
                    <span className="min-w-0 flex-1">
                      <span className={cn("block truncate text-[13px] font-semibold", NAVY)}>{d.title}</span>
                      <span className={cn("block text-[11px]", MUTED)}>Edited {ago(d.updatedAt)}</span>
                    </span>
                    <Badge>Draft</Badge>
                  </Link>
                </li>
              ))}
              {drafts.length === 0 && <li className={cn("text-sm", MUTED)}>No drafts yet.</li>}
            </ul>
          </Card>
        </div>
      </div>

      {coModal && (
        <CoInstructorModal
          onClose={() => setCoModal(false)}
          onAdd={(name) => {
            if (f.coInstructors.includes(name)) return toast("Already added.", "error");
            set("coInstructors", [...f.coInstructors, name]);
            toast(`${name} added as co-instructor. Save to confirm.`);
            setCoModal(false);
          }}
        />
      )}
      {tipsModal && (
        <Modal title="Course Creation Tips" onClose={() => setTipsModal(false)}>
          <ul className="space-y-2">
            {[...TIPS, ...MORE_TIPS].map((t) => (
              <li key={t} className="flex items-center gap-2 text-sm text-[#26407f]">
                <CheckCircle2 className="h-4 w-4 flex-none fill-[#16a34a] text-white" /> {t}
              </li>
            ))}
          </ul>
        </Modal>
      )}
    </Studio>
  );
}

function CoInstructorModal({ onClose, onAdd }: { onClose: () => void; onAdd: (name: string) => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  return (
    <Modal title="Add Co-Instructor" onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          onAdd(name.trim());
        }}
      >
        <Field label="Full name" required>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required className={INPUT} placeholder="e.g. Ms. Farzana Rahman" />
        </Field>
        <Field label="Email" hint="They'll get an invite to collaborate on this course.">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={INPUT} placeholder="name@example.com" />
        </Field>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className={cn(BTN_LIGHT, "h-10")}>
            Cancel
          </button>
          <button type="submit" disabled={!name.trim()} className={cn(BTN, "h-10")}>
            Add Co-Instructor
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ step 2 */

function CurriculumStep({ course }: { course: StudioCourse }) {
  const { run, busy } = useStudio();
  const [title, setTitle] = useState("");
  const [lesson, setLesson] = useState<Record<string, { title: string; type: LessonType; duration: number }>>({});
  return (
    <Card title="Curriculum" icon={<FileText />} action={<span className={cn("text-xs", MUTED)}>{course.modules.length} modules • {courseLessons(course)} lessons</span>}>
      <form
        className="flex flex-wrap gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await run("module.add", { courseId: course.id, title }, { success: "Module added." })) setTitle("");
        }}
      >
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required placeholder="New module title, e.g. Getting Started" aria-label="New module title" className={inputCls("h-10 flex-1")} />
        <button type="submit" disabled={busy !== null} className={cn(BTN, "h-10 text-sm")}>
          <Plus className="h-4 w-4" /> Add Module
        </button>
        <select
          aria-label="Import a template"
          value=""
          onChange={(e) => e.target.value && run("module.importTemplate", { courseId: course.id, template: e.target.value }, { success: "Template modules added." })}
          className={inputCls("h-10 w-[190px]")}
        >
          <option value="">Import a template…</option>
          <option value="intro-body-project">Intro → Core → Project</option>
          <option value="weekly">4-week program</option>
          <option value="workshop">Live workshop</option>
        </select>
      </form>
      <ol className="mt-4 space-y-3">
        {course.modules.map((m, i) => {
          const draft = lesson[m.id] ?? { title: "", type: "Video" as LessonType, duration: 10 };
          return (
            <li key={m.id} className="rounded-lg border border-[#e3e9f5]">
              <div className="flex items-center gap-2 border-b border-[#eef2f8] bg-[#f7f9fd] px-3 py-2">
                <span className="text-xs font-semibold text-[#1a3fb8]">Module {i + 1}</span>
                <span className={cn("flex-1 truncate text-sm font-semibold", NAVY)}>{m.title}</span>
                <span className={cn("text-xs", MUTED)}>{hm(m.durationMin)}</span>
                <button type="button" aria-label="Move module up" disabled={i === 0} onClick={() => run("module.move", { courseId: course.id, moduleId: m.id, dir: -1 })} className="text-[#4b5a7a] disabled:opacity-30">
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button type="button" aria-label="Move module down" disabled={i === course.modules.length - 1} onClick={() => run("module.move", { courseId: course.id, moduleId: m.id, dir: 1 })} className="text-[#4b5a7a] disabled:opacity-30">
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button type="button" aria-label="Delete module" onClick={() => run("module.delete", { courseId: course.id, moduleId: m.id }, { success: "Module deleted." })} className="text-[#4b5a7a] hover:text-rose-600">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <ul className="divide-y divide-[#f1f4f9] px-3">
                {m.lessons.map((l) => (
                  <li key={l.id} className="flex items-center gap-2 py-1.5 text-sm">
                    <Badge tone="bg-[#eef3fd] text-[#1a3fb8]" className="w-[82px]">
                      {l.type}
                    </Badge>
                    <span className="min-w-0 flex-1 truncate text-[#0d1b52]">{l.title}</span>
                    <span className={cn("text-xs", MUTED)}>{l.durationMin}m</span>
                    <button type="button" aria-label={`Delete ${l.title}`} onClick={() => run("lesson.delete", { courseId: course.id, moduleId: m.id, lessonId: l.id }, { success: "Lesson deleted." })} className="text-[#4b5a7a] hover:text-rose-600">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
              <form
                className="flex flex-wrap gap-2 p-3"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (await run("lesson.add", { courseId: course.id, moduleId: m.id, title: draft.title, type: draft.type, durationMin: draft.duration }, { success: "Lesson added." })) setLesson((x) => ({ ...x, [m.id]: { ...draft, title: "" } }));
                }}
              >
                <input value={draft.title} onChange={(e) => setLesson((x) => ({ ...x, [m.id]: { ...draft, title: e.target.value } }))} required maxLength={120} placeholder="Lesson title" aria-label={`New lesson title for ${m.title}`} className={inputCls("h-9 min-w-[180px] flex-1")} />
                <select value={draft.type} onChange={(e) => setLesson((x) => ({ ...x, [m.id]: { ...draft, type: e.target.value as LessonType } }))} aria-label="Lesson type" className={inputCls("h-9 w-[130px] py-1")}>
                  {(["Video", "Reading", "Audio", "Quiz", "Assignment", "Live Session"] as LessonType[]).map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
                <input type="number" min={1} max={600} value={draft.duration} onChange={(e) => setLesson((x) => ({ ...x, [m.id]: { ...draft, duration: Number(e.target.value) } }))} aria-label="Duration in minutes" className={inputCls("h-9 w-[90px]")} />
                <button type="submit" className={cn(BTN_LIGHT, "h-9 text-sm")}>
                  <Plus className="h-4 w-4" /> Add Lesson
                </button>
              </form>
            </li>
          );
        })}
      </ol>
      {course.modules.length === 0 && <p className={cn("mt-4 rounded-lg bg-[#f7f9fd] p-6 text-center text-sm", MUTED)}>Add your first module, or import a template to get started quickly.</p>}
      <p className={cn("mt-3 text-xs", MUTED)}>
        Need more control (resources, media, chapters)? Open the{" "}
        <Link href={`/studio/courses/${course.id}/builder`} className="font-medium text-[#1a5cff] hover:underline">
          Course Builder
        </Link>
        .
      </p>
    </Card>
  );
}

/* ------------------------------------------------------------------ step 3 */

function PricingStep({ f, set }: { f: Form; set: <K extends keyof Form>(k: K, v: Form[K]) => void }) {
  const option = (active: boolean, onClick: () => void, title: string, sub: string, icon: ReactNode) => (
    <button type="button" onClick={onClick} aria-pressed={active} className={cn("flex items-start gap-3 rounded-lg border-2 p-4 text-left transition-colors", active ? "border-[#1a5cff] bg-[#f3f7ff]" : "border-[#e3e9f5] hover:border-[#bcd0f7]")}>
      <span className="text-[#1a5cff]">{icon}</span>
      <span className="flex-1">
        <span className={cn("block font-semibold", NAVY)}>{title}</span>
        <span className={cn("block text-xs", MUTED)}>{sub}</span>
      </span>
      {active ? <CheckCircle2 className="h-5 w-5 fill-[#1a5cff] text-white" /> : <Circle className="h-5 w-5 text-[#cfd8e8]" />}
    </button>
  );
  return (
    <div className="flex flex-col gap-4">
      <Card title="Pricing" icon={<Tag />}>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {option(f.pricing.type === "Free", () => set("pricing", { ...f.pricing, type: "Free", price: 0 }), "Free", "Anyone in your organization can enroll at no cost.", <Award className="h-6 w-6" />)}
          {option(f.pricing.type === "Paid", () => set("pricing", { ...f.pricing, type: "Paid", price: f.pricing.price || 49 }), "Paid", "Learners pay a one-time fee to enroll.", <Tag className="h-6 w-6" />)}
        </div>
        {f.pricing.type === "Paid" && (
          <Field label="Price (USD)" required className="mt-3 max-w-[220px]">
            <input type="number" min={1} max={100000} value={f.pricing.price} onChange={(e) => set("pricing", { ...f.pricing, price: Number(e.target.value) })} className={INPUT} />
          </Field>
        )}
      </Card>
      <Card title="Access" icon={<Clock3 />}>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {option(f.pricing.access === "Lifetime", () => set("pricing", { ...f.pricing, access: "Lifetime" }), "Lifetime access", "Learners keep access forever after enrolling.", <Clock3 className="h-6 w-6" />)}
          {option(f.pricing.access === "Limited", () => set("pricing", { ...f.pricing, access: "Limited" }), "Limited (12 months)", "Access expires 12 months after enrolling.", <Clock3 className="h-6 w-6" />)}
        </div>
      </Card>
      <Card title="Enrollment" icon={<Users />}>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {option(f.pricing.enrollment === "Open", () => set("pricing", { ...f.pricing, enrollment: "Open" }), "Open enrollment", "Anyone who can see the course can join.", <Users className="h-6 w-6" />)}
          {option(f.pricing.enrollment === "Approval", () => set("pricing", { ...f.pricing, enrollment: "Approval" }), "Requires approval", "You approve each enrollment request.", <CheckCircle2 className="h-6 w-6" />)}
        </div>
        <label className="mt-4 flex items-center gap-3 text-sm text-[#0d1b52]">
          <Toggle checked={f.certification} onChange={(v) => set("certification", v)} label="Award a certificate" /> Award a certificate on completion
        </label>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ step 4 */

function PublishStep({ course, f, setCover, busy }: { course: StudioCourse; f: Form; setCover: (file: File | null) => Promise<unknown>; busy: string | null }) {
  const { run, upload, toast } = useStudio();
  const checks = [
    { ok: !!f.title.trim(), label: "Course title" },
    { ok: !!f.subtitle.trim() && !!f.description.trim(), label: "Short and full description" },
    { ok: f.objectives.filter((o) => o.trim()).length >= 3, label: "At least 3 learning objectives" },
    { ok: !!f.thumbnailFileId, label: "Cover image (recommended)" },
    { ok: course.modules.some((m) => m.lessons.length > 0), label: "At least one module with a lesson" },
  ];
  async function addPromo() {
    const file = await pickFile("video/mp4,video/webm,video/quicktime");
    if (!file) return;
    if (file.size > 10 * 1024 * 1024 * 1024) return toast("Promo videos must be 10 GB or smaller.", "error");
    const saved = await upload(file);
    if (!saved) return;
    await run("course.update", { courseId: course.id, patch: { promoVideo: { name: saved.name, size: saved.size, fileId: saved.id } } }, { success: "Promo video uploaded." });
    await run("media.add", { name: saved.name, size: saved.size, fileId: saved.id, courseId: course.id }, { refresh: false, quiet: true });
  }
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title="Course Cover" icon={<ImageIcon />}>
          <StudioCover art={course.cover} title={f.title} thumbnailFileId={f.thumbnailFileId} className="aspect-video w-full rounded-lg" />
          <button type="button" onClick={async () => setCover(await pickFile("image/png,image/jpeg"))} className={cn(BTN_LIGHT, "mt-3 h-10 w-full")}>
            {busy === "upload" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />} {f.thumbnailFileId ? "Change Image" : "Upload Image"}
          </button>
        </Card>
        <Card title="Promo Video" icon={<Video />}>
          {course.promoVideo ? (
            <div className="space-y-2">
              {course.promoVideo.fileId && <video src={studioFileHref(course.promoVideo.fileId, true)} controls className="aspect-video w-full rounded-lg bg-black" />}
              <p className={cn("text-sm", NAVY)}>
                {course.promoVideo.name} <span className={MUTED}>({bytes(course.promoVideo.size)})</span>
              </p>
              <button type="button" onClick={() => run("course.update", { courseId: course.id, patch: { promoVideo: null } }, { success: "Promo video removed." })} className="text-sm font-medium text-rose-600 hover:underline">
                Remove
              </button>
            </div>
          ) : (
            <button type="button" onClick={addPromo} className="flex aspect-video w-full flex-col items-center justify-center rounded-lg border-2 border-dashed border-[#c9d6ee] text-center hover:bg-[#f7f9fd]">
              {busy === "upload" ? <Loader2 className="h-8 w-8 animate-spin text-[#1a5cff]" /> : <CloudUpload className="h-9 w-9 text-[#1a5cff]" />}
              <span className={cn("mt-2 text-sm font-medium", NAVY)}>Upload a short promo video</span>
              <span className={cn("text-xs", MUTED)}>MP4, WebM or MOV • up to 10 GB</span>
            </button>
          )}
        </Card>
      </div>
      <Card title="Publishing Checklist" icon={<CheckCircle2 />}>
        <ul className="space-y-2">
          {checks.map((c) => (
            <li key={c.label} className="flex items-center gap-2 text-sm text-[#0d1b52]">
              {c.ok ? <CheckCircle2 className="h-5 w-5 fill-[#16a34a] text-white" /> : <Circle className="h-5 w-5 text-[#f59e0b]" />} {c.label}
            </li>
          ))}
        </ul>
        <p className={cn("mt-3 text-xs", MUTED)}>Publishing makes the course visible to learners based on your visibility setting ({f.visibility}).</p>
      </Card>
    </div>
  );
}

function PublishButtons({ course, save }: { course: StudioCourse; save: () => Promise<string | null> }) {
  const { run, router } = useStudio();
  async function go(status: "Review" | "Published") {
    const id = await save();
    if (!id) return;
    const res = await run("course.setStatus", { courseId: course.id, status }, { success: status === "Published" ? "Course published! 🎉" : "Submitted for review." });
    if (res) router.push(`/studio/courses/${course.id}`);
  }
  return (
    <>
      <button type="button" onClick={() => go("Review")} className={cn(BTN_WHITE, "h-10")}>
        <Send className="h-4 w-4" /> Submit for Review
      </button>
      <button type="button" onClick={() => go("Published")} className={cn(BTN, "h-10")}>
        Publish Course <ArrowRight className="h-4 w-4" />
      </button>
    </>
  );
}
