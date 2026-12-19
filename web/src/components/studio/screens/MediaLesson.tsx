"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  ClipboardList,
  FileUp,
  Play,
  SquarePlus,
  Cloud,
  CheckCircle2,
  Clock3,
  CloudUpload,
  Download,
  Eye,
  FileText,
  Link2,
  ListOrdered,
  Loader2,
  MessageSquare,
  Music,
  Paperclip,
  Plus,
  Save,
  Send,
  Settings,
  SquarePen,
  Subtitles,
  Trash2,
  Upload,
  Video,
  Wrench,
  AudioLines,
  Monitor,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { bytes, fmtDate, mmss, resourceHref, studioFileHref } from "@/lib/studio/format";
import type { ActivityEntry, StudioCourse, StudioLesson, StudioModule } from "@/lib/studio/types";
import { VideoPlayer } from "@/components/learner/player";
import { ForestPoster } from "../art";
import { StudioAudioPlayer } from "../audioPlayer";
import { CourseHeaderCard, RecentEdits, ToolItem, courseMenu, lessonHref } from "../builderKit";
import { VisualEditor } from "../wysiwyg";
import { AddResourceModal, LessonNav } from "../lessonKit";
import { BTN, BTN_LIGHT, BTN_WHITE, Badge, Card, Field, INPUT, MUTED, Modal, NAVY, SCARD, Studio, StudioHero, Tabs, Toggle, ViewAll, mediaDuration, pickFile, useStudio , inputCls } from "../kit";
import { FileKindIcon } from "./ModuleBuilder";

type Tab = "overview" | "transcript" | "chapters" | "captions" | "resources" | "settings";

function parseTranscript(text: string) {
  const out: { time: string; text: string }[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || /^WEBVTT/.test(line) || /^\d+$/.test(line) || /-->/.test(line)) continue;
    const m = /^\[?(\d{1,2}:\d{2})(?::\d{2})?\]?\s*[-–:]?\s*(.+)$/.exec(line);
    if (m) out.push({ time: m[1].padStart(5, "0"), text: m[2].slice(0, 500) });
    else out.push({ time: out.length ? out[out.length - 1].time : "00:00", text: line.slice(0, 500) });
  }
  return out.slice(0, 500);
}

export function MediaLesson({ kind, course, module: mod, lesson, activity }: { kind: "video" | "audio"; course: StudioCourse; module: StudioModule; lesson: StudioLesson; activity: ActivityEntry[] }) {
  const audio = kind === "audio";
  const { run, upload, busy, toast, router } = useStudio();
  const [tab, setTab] = useState<Tab>("overview");
  const initial = { title: lesson.title, description: lesson.description, content: lesson.content, status: lesson.status, allowDownloads: lesson.allowDownloads, discussion: lesson.discussion };
  const [f, setF] = useState(initial);
  const [modal, setModal] = useState<null | "resource" | "chapter" | "caption" | "summary" | { chapter: string }>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const base = { courseId: course.id, moduleId: mod.id, lessonId: lesson.id };
  const media = lesson.media;
  const dirty = JSON.stringify(f) !== JSON.stringify(initial);

  async function save(status?: "Published" | "Draft", extra: Partial<typeof f> = {}) {
    if (!f.title.trim()) return toast("Lesson title is required.", "error");
    const res = await run("lesson.update", { ...base, patch: { ...f, ...extra, ...(status ? { status } : {}) } }, { success: status === "Published" ? "Lesson published." : "Lesson saved." });
    if (res && status) set("status", status);
    return res;
  }

  async function replaceMedia() {
    const file = await pickFile(audio ? "audio/mpeg,audio/wav,audio/mp4,audio/x-m4a,audio/ogg" : "video/mp4,video/webm,video/quicktime");
    if (!file) return;
    if (audio ? !file.type.startsWith("audio") : !file.type.startsWith("video")) return toast(`Choose ${audio ? "an audio" : "a video"} file.`, "error");
    if (file.size > 10 * 1024 * 1024 * 1024) return toast("Files must be 10 GB or smaller.", "error");
    const duration = await mediaDuration(file);
    // learners complete the lesson by watching a share of this length, so a guess could lock them out
    if (!duration) return toast(`Couldn't read the length of this file. Please upload it as ${audio ? "an MP3" : "an MP4"}.`, "error");
    const saved = await upload(file);
    if (!saved) return;
    await run("lesson.setMedia", { ...base, name: saved.name, size: saved.size, fileId: saved.id, durationSec: duration }, { success: `${audio ? "Audio" : "Video"} replaced.` });
    await run("media.add", { name: saved.name, size: saved.size, fileId: saved.id, courseId: course.id }, { refresh: false, quiet: true });
  }

  async function uploadCaptions() {
    const file = await pickFile(".vtt,.srt,text/vtt");
    if (!file) return;
    if (!/\.(vtt|srt)$/i.test(file.name)) return toast("Captions must be a .vtt or .srt file.", "error");
    const language = window.prompt("Caption language", "English");
    if (!language) return;
    const saved = await upload(file);
    if (saved) await run("lesson.caption", { ...base, language, fileName: saved.name }, { success: `${language} captions uploaded.` });
  }

  async function uploadTranscript() {
    const file = await pickFile(".txt,.vtt,.srt,text/plain");
    if (!file) return;
    if (file.size > 1024 * 1024) return toast("Transcript files must be under 1 MB.", "error");
    const lines = parseTranscript(await file.text());
    if (!lines.length) return toast("That file has no transcript text.", "error");
    await run("lesson.update", { ...base, patch: { transcript: lines } }, { success: `Transcript uploaded (${lines.length} lines).` });
  }

  const duration = media?.durationSec ?? lesson.durationMin * 60;
  const player = audio ? (
    <StudioAudioPlayer title={lesson.title} durationSec={duration} src={media?.fileId ? studioFileHref(media.fileId, true) : undefined} />
  ) : media?.fileId ? (
    (
      <video controls src={studioFileHref(media.fileId, true)} className="aspect-video w-full rounded-xl bg-black" aria-label={`${lesson.title} video`} />
    )
  ) : (
    <VideoPlayer art={<ForestPoster title={audio ? lesson.title : `${lesson.title.replace(/&/g, "and")} Fields`} subtitle={audio ? undefined : "Build Interactive Web Forms"} wave={audio} />} durationSec={duration} label={`${lesson.title} ${audio ? "audio" : "video"} player`} />
  );

  const tabs: { id: Tab; label: string; icon: JSX.Element }[] = audio
    ? [
        { id: "overview", label: "Overview", icon: <FileText /> },
        { id: "transcript", label: "Transcript", icon: <FileText /> },
        { id: "chapters", label: "Chapters", icon: <ListOrdered /> },
        { id: "resources", label: "Resources", icon: <Link2 /> },
        { id: "settings", label: "Settings", icon: <Settings /> },
      ]
    : [
        { id: "overview", label: "Overview", icon: <FileText /> },
        { id: "chapters", label: "Chapters", icon: <ListOrdered /> },
        { id: "captions", label: "Captions", icon: <Subtitles /> },
        { id: "resources", label: "Resources", icon: <Link2 /> },
        { id: "settings", label: "Settings", icon: <Settings /> },
      ];

  const chaptersTable = (
    <Card
      title={`Chapters / Markers (${lesson.chapters.length})`}
      icon={<ClipboardList className="fill-[#1a5cff] text-white" />}
      action={
        <button type="button" onClick={() => setModal("chapter")} className={cn(BTN, "h-9 text-sm")}>
          <Plus className="h-4 w-4" /> Add Chapter
        </button>
      }
    >
      <table className="w-full text-left text-[13px]">
        <thead>
          <tr className={cn("border-b border-[#e3e9f5] font-medium", NAVY)}>
            <th className="w-8 px-2 py-1.5">#</th>
            <th className="w-16 px-2 py-1.5">Time</th>
            <th className="px-2 py-1.5">Title</th>
            <th className="w-20 px-2 py-1.5 text-center">Actions</th>
          </tr>
        </thead>
        <tbody>
          {lesson.chapters.map((c, i) => (
            <tr key={c.id} className="border-b border-[#f1f4f9] text-[#0d1b52]">
              <td className="px-2 py-1.5">{i + 1}</td>
              <td className="px-2 py-1.5 tabular-nums">{c.time}</td>
              <td className="px-2 py-1.5">{c.title}</td>
              <td className="px-2 py-1.5">
                <span className="flex justify-center gap-1">
                  <button type="button" aria-label={`Edit chapter ${c.title}`} onClick={() => setModal({ chapter: c.id })} className="p-1 text-[#1a5cff] hover:bg-[#eef3fd]">
                    <SquarePen className="h-4 w-4" />
                  </button>
                  <button type="button" aria-label={`Delete chapter ${c.title}`} onClick={() => run("lesson.chapter", { ...base, chapterId: c.id, delete: true }, { success: "Chapter deleted." })} className="p-1 text-rose-600 hover:bg-rose-50">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {lesson.chapters.length === 0 && <p className={cn("py-4 text-center text-sm", MUTED)}>No chapters yet.</p>}
    </Card>
  );

  const transcriptCard = (full: boolean) => (
    <Card title="Transcript Preview" icon={<FileText className="fill-[#1a5cff] text-white" />} action={full ? undefined : <ViewAll onClick={() => setTab("transcript")}>View Full Transcript</ViewAll>}>
      <ul className={cn("space-y-1.5", !full && "max-h-[230px] overflow-hidden")}>
        {lesson.transcript.map((t, i) => (
          <li key={`${t.time}-${i}`} className="flex gap-3 text-[13px]">
            <span className="w-11 flex-none font-semibold tabular-nums text-[#1a5cff]">{t.time}</span>
            <span className="text-[#26407f]">{t.text}</span>
          </li>
        ))}
      </ul>
      {lesson.transcript.length === 0 && <p className={cn("py-4 text-center text-sm", MUTED)}>No transcript yet — upload one or generate it automatically.</p>}
      {full && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={uploadTranscript} className={cn(BTN_LIGHT, "h-9 text-sm")}>
            <Upload className="h-4 w-4" /> Upload Transcript
          </button>
          <button type="button" onClick={() => run("lesson.generateTranscript", base, { success: "Transcript generated." })} className={cn(BTN_LIGHT, "h-9 text-sm")}>
            <FileText className="h-4 w-4" /> Generate Transcript
          </button>
          {lesson.transcript.length > 0 && (
            <a href={`data:text/plain;charset=utf-8,${encodeURIComponent(lesson.transcript.map((t) => `${t.time} ${t.text}`).join("\n"))}`} download={`${lesson.title} transcript.txt`} className={cn(BTN_WHITE, "h-9 text-sm")}>
              <Download className="h-4 w-4" /> Download
            </a>
          )}
        </div>
      )}
    </Card>
  );

  return (
    <Studio>
      <StudioHero
        title={audio ? "Audio Lesson" : "Video Lesson"}
        screen={audio ? "Screen 9" : "Screen 8"}
        subtitle={audio ? "Upload, manage and deliver audio-based lesson content with transcripts, chapters, and learning resources." : "Upload, preview, and manage video-based lesson content with chapters, captions, and learning resources."}
        tagline={["Teach", "Inspire", "Empower", "a Brighter Tomorrow"]}
      />

      <CourseHeaderCard
        course={course}
        menu={[{ label: "Back to Lesson Builder", href: lessonHref(course.id, mod.id, lesson.id) }, ...courseMenu(course, run, router)]}
        actions={
          <>
            <Link href={`${lessonHref(course.id, mod.id, lesson.id)}/preview`} className={cn(BTN_WHITE, "h-10 text-sm")}>
              <Eye className="h-4 w-4" /> Preview
            </Link>
            <button type="button" onClick={() => save("Draft")} disabled={busy !== null} className={cn(BTN, "h-10 text-sm")}>
              <Save className="h-4 w-4" /> Save Draft
            </button>
            <button type="button" onClick={() => save("Published")} disabled={busy !== null} className={cn(BTN, "h-10 text-sm")}>
              <Send className="h-4 w-4" /> Publish Lesson
            </button>
          </>
        }
      />

      <LessonNav course={course} mod={mod} lesson={lesson} back={{ label: "Back to Lesson Builder", href: lessonHref(course.id, mod.id, lesson.id) }} suffix="media" />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_350px]">
        <div className="flex min-w-0 flex-col gap-4">
          <section className={cn(SCARD, "p-3.5")}>
            <h2 className={cn("mb-3 flex items-center gap-2 text-[15px] font-bold", NAVY)}>
              {audio ? <Music className="h-6 w-6 fill-[#1a5cff] text-[#1a5cff]" /> : <ClipboardList className="h-6 w-6 fill-[#1a5cff] text-white" />} {audio ? "Audio" : "Video"} Player &amp; Source
            </h2>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
              <div>{player}</div>
              <div className="flex flex-col gap-3">
                <div className="rounded-lg border border-[#e3e9f5] p-3">
                  <div className="flex items-center justify-between">
                    <span className={cn("text-sm font-semibold", NAVY)}>{audio ? "Audio" : "Video"} File</span>
                    {media ? (
                      <Badge tone="bg-[#dcf5e6] text-[#15803d]">
                        <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Uploaded
                      </Badge>
                    ) : (
                      <Badge tone="bg-[#fff4d6] text-[#b45309]">Not uploaded</Badge>
                    )}
                  </div>
                  {media ? (
                    <div className="mt-2 flex items-center gap-2.5 rounded-md border border-[#eef2f8] p-2">
                      <span className="flex h-9 w-9 items-center justify-center rounded-md bg-[#1a5cff] text-white">{audio ? <Music className="h-5 w-5" strokeWidth={2.6} /> : <Play className="h-4 w-4 fill-white" />}</span>
                      <span className="min-w-0">
                        <span className={cn("block truncate text-[13px] font-semibold", NAVY)}>{media.fileName}</span>
                        <span className={cn("block text-xs", MUTED)}>
                          {bytes(media.sizeBytes)} • {media.format} • {audio ? media.bitrate ?? "—" : media.resolution ?? "—"}
                        </span>
                      </span>
                    </div>
                  ) : (
                    <p className={cn("mt-2 text-xs", MUTED)}>Upload {audio ? "an audio" : "a video"} file for this lesson.</p>
                  )}
                  <button type="button" onClick={replaceMedia} disabled={busy !== null} className={cn(BTN_WHITE, "mt-2 h-9 w-full text-sm")}>
                    {busy === "upload" ? <Loader2 className="h-4 w-4 animate-spin" /> : <CloudUpload className="h-4 w-4" />} {media ? "Replace" : "Upload"} {audio ? "Audio" : "Video"}
                  </button>
                </div>
                {!audio && (
                  <div>
                    <p className={cn("text-sm font-semibold", NAVY)}>Video Status</p>
                    <p className="mt-1 flex items-center gap-2 text-sm font-medium text-[#16a34a]">
                      <span className={cn("h-3 w-3 rounded-full", media ? "bg-[#16a34a]" : "bg-[#f59e0b]")} /> {media ? "Processing Complete" : "Waiting for upload"}
                    </p>
                    <p className={cn("ml-5 text-xs", MUTED)}>{media ? "Your video is ready to be viewed by learners." : "Learners will see this lesson once a video is uploaded."}</p>
                  </div>
                )}
                {audio && <p className={cn("text-sm font-semibold", NAVY)}>Audio Details</p>}
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex items-center gap-2 rounded-lg border border-[#e3e9f5] p-2">
                    <Clock3 className="h-6 w-6 flex-none text-[#1a5cff]" />
                    <span>
                      <span className={cn("block text-[11px]", MUTED)}>Duration</span>
                      <span className={cn("block text-[13px] font-bold", NAVY)}>
                        {Math.floor(duration / 60)} min {duration % 60} sec
                      </span>
                    </span>
                  </div>
                  <div className="flex items-center gap-2 rounded-lg border border-[#e3e9f5] p-2">
                    {audio ? <AudioLines className="h-6 w-6 flex-none text-[#1a5cff]" /> : <Monitor className="h-6 w-6 flex-none text-[#1a5cff]" />}
                    <span>
                      <span className={cn("block text-[11px]", MUTED)}>{audio ? "Audio Quality" : "Resolution"}</span>
                      <span className={cn("block whitespace-nowrap text-[13px] font-bold", NAVY)}>{audio ? `${media?.format ?? "—"} • ${media?.bitrate ?? "—"}` : media?.resolution ?? "—"}</span>
                      <span className={cn("block text-[11px]", MUTED)}>{audio ? "High Quality" : media?.resolution?.startsWith("1920") ? "Full HD" : ""}</span>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <div ref={tabsRef}>
            <Tabs<Tab> bar tabs={tabs} value={tab} onChange={setTab} />
          </div>

          {tab === "overview" && (
            <>
              <section className={cn(SCARD, "p-3.5")}>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <Field label="Lesson Title" required>
                    <input value={f.title} onChange={(e) => set("title", e.target.value)} maxLength={120} className={INPUT} />
                  </Field>
                  <Field label="Short Description">
                    <span className="relative block">
                      <textarea value={f.description} onChange={(e) => set("description", e.target.value)} maxLength={500} rows={3} className={inputCls("resize-none pb-5")} />
                      <span className="pointer-events-none absolute bottom-2 right-3 text-[11px] text-[#6b7a99]">{f.description.length}/500</span>
                    </span>
                  </Field>
                </div>
                <div className="mt-2">
                  <span className={cn("mb-1.5 block text-[13px] font-medium", NAVY)}>Lesson Notes / Description</span>
                  <VisualEditor
                    value={f.content}
                    onChange={(v) => set("content", v)}
                    max={20000}
                    minHeight={150}
                    label="Lesson notes"
                    onUploadImage={async () => {
                      const file = await pickFile("image/png,image/jpeg,image/gif,image/webp");
                      if (!file) return null;
                      if (file.size > 5 * 1024 * 1024) {
                        toast("Images must be 5 MB or smaller.", "error");
                        return null;
                      }
                      const saved = await upload(file);
                      return saved ? studioFileHref(saved.id, true) : null;
                    }}
                  />
                </div>
                <div className="mt-3 flex justify-end gap-2">
                  {dirty && (
                    <button type="button" onClick={() => setF(initial)} className={cn(BTN_LIGHT, "h-9 text-sm")}>
                      Discard
                    </button>
                  )}
                  <button type="button" disabled={!dirty || busy !== null} onClick={() => save()} className={cn(BTN, "h-9 text-sm")}>
                    Save Changes
                  </button>
                </div>
              </section>
              {audio && (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {transcriptCard(false)}
                  {chaptersTable}
                </div>
              )}
            </>
          )}
          {tab === "transcript" && transcriptCard(true)}
          {tab === "chapters" && chaptersTable}
          {tab === "captions" && (
            <Card
              title={`Captions (${lesson.captions.length})`}
              icon={<Subtitles />}
              action={
                <button type="button" onClick={uploadCaptions} className={cn(BTN, "h-9 text-sm")}>
                  <Upload className="h-4 w-4" /> Upload Captions
                </button>
              }
            >
              <ul className="divide-y divide-[#eef2f8]">
                {lesson.captions.map((c) => (
                  <li key={c.id} className="flex items-center gap-3 py-2 text-sm">
                    <Subtitles className="h-4 w-4 text-[#1a5cff]" />
                    <span className={cn("font-medium", NAVY)}>{c.language}</span>
                    <span className={cn("flex-1 truncate", MUTED)}>{c.fileName}</span>
                    <button type="button" onClick={() => run("lesson.caption", { ...base, captionId: c.id, delete: true }, { success: "Captions removed." })} className="text-sm text-rose-600 hover:underline">
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
              {lesson.captions.length === 0 && <p className={cn("py-4 text-center text-sm", MUTED)}>No captions yet. Upload SRT or VTT subtitle files.</p>}
            </Card>
          )}
          {tab === "resources" && (
            <Card
              title={`Resources (${lesson.resources.length})`}
              icon={<Paperclip />}
              action={
                <button type="button" onClick={() => setModal("resource")} className={cn(BTN, "h-9 text-sm")}>
                  <Plus className="h-4 w-4" /> Add Resource
                </button>
              }
            >
              <ul className="divide-y divide-[#eef2f8]">
                {lesson.resources.map((r) => (
                  <li key={r.id} className="flex items-center gap-2.5 py-2 text-[13px]">
                    <FileKindIcon name={r.url ? "x.url" : r.name} />
                    <span className={cn("min-w-0 flex-1 truncate", NAVY)}>{r.name}</span>
                    <span className={MUTED}>{r.url ? "Link" : bytes(r.sizeBytes)}</span>
                    <span className={cn("hidden sm:block", MUTED)}>{fmtDate(r.addedAt)}</span>
                    <a href={resourceHref(r, lesson.title)} {...(r.url ? { target: "_blank", rel: "noopener noreferrer" } : { download: true })} aria-label={`Download ${r.name}`} className="p-1 text-[#1a5cff]">
                      <Download className="h-4 w-4" />
                    </a>
                    <button type="button" aria-label={`Remove ${r.name}`} onClick={() => run("lesson.removeResource", { ...base, resourceId: r.id }, { success: "Resource removed." })} className="p-1 text-rose-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
              {lesson.resources.length === 0 && <p className={cn("py-4 text-center text-sm", MUTED)}>No resources yet.</p>}
            </Card>
          )}
          {tab === "settings" && <SettingsCard audio={audio} f={f} set={set} onSave={() => save()} dirty={dirty} />}
        </div>

        <div className="flex flex-col gap-4">
          <Card title={audio ? "Audio Tools" : "Video Tools"} icon={<Wrench />}>
            <div className="space-y-2">
              <ToolItem solid icon={<Upload className="text-[#1a5cff] [stroke-width:2.6]" />} title={audio ? "Replace Audio" : "Replace Video"} sub={audio ? "Upload a new audio file" : "Upload a new video file"} onClick={replaceMedia} />
              <ToolItem solid icon={<SquarePlus className="fill-[#1a5cff] text-white" />} title="Add Chapter" sub="Create a timestamp and title" onClick={() => setModal("chapter")} />
              {audio ? <ToolItem solid icon={<FileUp className="fill-[#1a5cff] text-white" />} title="Upload Transcript" sub="Add subtitles or transcript file" onClick={uploadTranscript} /> : <ToolItem solid icon={<SquarePlus className="fill-[#1a5cff] text-white" />} title="Upload Captions" sub="Add subtitles (SRT, VTT, etc.)" onClick={uploadCaptions} />}
              <ToolItem solid icon={<FileText className="fill-[#1a5cff] text-white" />} title="Generate Transcript" sub={audio ? "Create an automated transcript" : "Create an automatic transcript"} onClick={async () => { if (await run("lesson.generateTranscript", base, { success: "Transcript generated." })) setTab(audio ? "transcript" : "overview"); }} />
              <ToolItem solid icon={<Cloud className="fill-[#1a5cff] text-[#1a5cff]" />} title="Add Resource" sub="Attach files, links, or external resources" onClick={() => setModal("resource")} />
            </div>
          </Card>

          <SettingsCard audio={audio} f={f} set={set} onSave={() => save()} dirty={dirty} compact />

          <Card title={audio ? "Audio Summary" : "Video Summary"} icon={<Video />} action={<ViewAll onClick={() => setModal("summary")}>View Details</ViewAll>}>
            <div className="grid grid-cols-2 gap-2">
              {[
                { icon: <Clock3 className="h-7 w-7 fill-[#1a5cff] text-white" />, v: `${Math.floor(duration / 60)} min ${duration % 60} sec`, l: audio ? "Duration" : "Video Duration" },
                { icon: <FileText className="h-7 w-7 fill-[#1a5cff] text-white" />, v: media ? bytes(media.sizeBytes) : "—", l: "File Size" },
                { icon: <FileText className="h-7 w-7 fill-[#1a5cff] text-white" />, v: media?.format ?? "—", l: "File Format" },
                { icon: audio ? <AudioLines className="h-7 w-7 text-[#1a5cff]" /> : <Monitor className="h-7 w-7 text-[#1a5cff] [stroke-width:2.4]" />, v: (audio ? media?.bitrate : media?.resolution) ?? "—", l: audio ? "Audio Quality" : "Resolution" },
              ].map((s) => (
                <div key={s.l} className="flex items-center gap-2 rounded-lg border border-[#e3e9f5] p-2">
                  <span className="flex h-9 w-9 flex-none items-center justify-center">{s.icon}</span>
                  <span className="min-w-0">
                    <span className="block text-[14px] font-extrabold leading-tight text-[#0b1f8f]">{s.v}</span>
                    <span className={cn("block text-[11px]", MUTED)}>{s.l}</span>
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <RecentEdits activity={activity} title="Recent Activity" />
        </div>
      </div>

      {modal === "resource" && <AddResourceModal course={course} mod={mod} lesson={lesson} onClose={() => setModal(null)} />}
      {(modal === "chapter" || (modal && typeof modal === "object")) && <ChapterModal lesson={lesson} base={base} chapterId={typeof modal === "object" ? modal.chapter : undefined} durationSec={duration} onClose={() => setModal(null)} />}
      {modal === "summary" && (
        <Modal title={`${audio ? "Audio" : "Video"} details`} onClose={() => setModal(null)}>
          <dl className="space-y-2 text-sm">
            {[
              ["File name", media?.fileName ?? "—"],
              ["Size", media ? bytes(media.sizeBytes) : "—"],
              ["Format", media?.format ?? "—"],
              ["Duration", mmss(duration)],
              [audio ? "Bitrate" : "Resolution", (audio ? media?.bitrate : media?.resolution) ?? "—"],
              ["Chapters", String(lesson.chapters.length)],
              [audio ? "Transcript lines" : "Caption tracks", String(audio ? lesson.transcript.length : lesson.captions.length)],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-[#eef2f8] pb-1.5">
                <dt className={MUTED}>{k}</dt>
                <dd className={cn("text-right font-medium", NAVY)}>{v}</dd>
              </div>
            ))}
          </dl>
          {media?.fileId && (
            <a href={studioFileHref(media.fileId)} download className={cn(BTN_LIGHT, "mt-4 h-10 w-full")}>
              <Download className="h-4 w-4" /> Download original
            </a>
          )}
        </Modal>
      )}
    </Studio>
  );
}

function SettingsCard({ audio, f, set, onSave, dirty, compact }: { audio: boolean; f: { status: "Published" | "Draft"; allowDownloads: boolean; discussion: boolean }; set: (k: "status" | "allowDownloads" | "discussion", v: never) => void; onSave: () => void; dirty: boolean; compact?: boolean }) {
  const setAny = set as (k: string, v: unknown) => void;
  return (
    <Card title="Lesson Settings" icon={<Settings />}>
      <div className="space-y-3">
        <label className="flex items-center justify-between gap-3">
          <span className={cn("text-[13px] font-semibold", NAVY)}>{audio ? "Audio" : "Video"} Visibility</span>
          <span className="relative block w-[160px]">
            <Eye className={cn("pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2", f.status === "Published" ? "text-[#16a34a]" : "text-[#d97706]")} strokeWidth={2.4} />
            <select value={f.status} onChange={(e) => setAny("status", e.target.value)} className={inputCls("h-9 py-1 pl-8 font-medium", f.status === "Published" ? "border-[#bfe8cf] bg-[#e6f7ec] text-[#15803d]" : "border-[#fde2b8] bg-[#fff6e8] text-[#b45309]")}>
              <option>Published</option>
              <option>Draft</option>
            </select>
          </span>
        </label>
        <div className="flex items-start gap-2">
          <Download className="mt-0.5 h-4 w-4 flex-none text-[#1a5cff]" />
          <span className="flex-1">
            <span className={cn("block text-[13px] font-semibold", NAVY)}>Allow Downloads</span>
            <span className={cn("block text-[11.5px]", MUTED)}>Allow learners to download this {audio ? "audio" : "video"}</span>
          </span>
          <Toggle checked={f.allowDownloads} onChange={(v) => setAny("allowDownloads", v)} label="Allow downloads" />
        </div>
        <div className="flex items-start gap-2">
          <MessageSquare className="mt-0.5 h-4 w-4 flex-none text-[#1a5cff]" />
          <span className="flex-1">
            <span className={cn("block text-[13px] font-semibold", NAVY)}>Discussion Comments</span>
            <span className={cn("block text-[11.5px]", MUTED)}>Enable comments for this lesson</span>
          </span>
          <Toggle checked={f.discussion} onChange={(v) => setAny("discussion", v)} label="Discussion comments" />
        </div>
        {(dirty || !compact) && (
          <button type="button" onClick={onSave} disabled={!dirty} className={cn(BTN, "h-9 w-full text-sm")}>
            Save Settings
          </button>
        )}
      </div>
    </Card>
  );
}

function ChapterModal({ lesson, base, chapterId, durationSec, onClose }: { lesson: StudioLesson; base: Record<string, string>; chapterId?: string; durationSec: number; onClose: () => void }) {
  const { run, busy, toast } = useStudio();
  const existing = lesson.chapters.find((c) => c.id === chapterId);
  const [time, setTime] = useState(existing?.time ?? "00:00");
  const [title, setTitle] = useState(existing?.title ?? "");
  return (
    <Modal title={existing ? "Edit Chapter" : "Add Chapter"} onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const [m, s] = time.split(":").map(Number);
          if (m * 60 + s > durationSec) return toast(`Time must be within the ${mmss(durationSec)} lesson.`, "error");
          if (await run("lesson.chapter", { ...base, chapterId, time, title }, { success: existing ? "Chapter updated." : "Chapter added." })) onClose();
        }}
      >
        <div className="grid grid-cols-[110px_1fr] gap-3">
          <Field label="Time (mm:ss)" required>
            <input value={time} onChange={(e) => setTime(e.target.value)} pattern="\d{1,2}:\d{2}" required className={INPUT} placeholder="04:20" />
          </Field>
          <Field label="Chapter title" required>
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required autoFocus className={INPUT} placeholder="e.g. Input types" />
          </Field>
        </div>
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} className={cn(BTN_LIGHT, "h-10")}>
            Cancel
          </button>
          <button type="submit" disabled={busy !== null} className={cn(BTN, "h-10")}>
            {existing ? "Save Chapter" : "Add Chapter"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
