"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, FileText, Film, Trash2, Upload } from "lucide-react";
import { lms, useLms } from "@/lib/lmsClient";
import { cn } from "@/lib/utils";
import { QuizEditor, type TrainerQuiz } from "./QuizEditor";
import { SlideStudio } from "./SlideStudio";
import { clock, field, newSegment, outline, primary, type AssetSummary, type SegmentDraft } from "./types";
import { uploadAsset } from "./upload";
import { VideoSlicer } from "./VideoSlicer";

type Notify = (text: string, ok?: boolean) => void;

export interface ModuleData {
  id: string;
  title: string;
  _count: { lessons: number };
  segments: (SegmentDraft & {
    id: string;
    effectiveDurationSec: number;
    segmentType: "VIDEO_SLICE" | "DOC_SLIDE_GROUP";
    slides: { audioDurationSec: number }[];
    asset: { id: string; originalFilename: string };
  })[];
}

const toDraft = (s: ModuleData["segments"][number]): SegmentDraft => ({
  id: s.id,
  mediaAssetId: s.mediaAssetId,
  title: s.title,
  ...(s.segmentType === "VIDEO_SLICE"
    ? { startSec: s.startSec, endSec: s.endSec }
    : { slideStartPage: s.slideStartPage, slideEndPage: s.slideEndPage, minDwellOverrideSec: s.minDwellOverrideSec }),
  minWatchPct: s.minWatchPct,
  maxPlaybackRate: s.maxPlaybackRate,
  requireTabFocus: s.requireTabFocus,
  allowSeekAfterComplete: s.allowSeekAfterComplete,
  isSequential: s.isSequential,
});

const number = (value: string) => (value === "" ? undefined : Number(value));

export function ModuleEditor({ module, locked, notify, onChange }: { module: ModuleData; locked: boolean; notify: Notify; onChange: () => void }) {
  const assets = useLms<AssetSummary[]>("trainer/media");
  const quizzes = useLms<TrainerQuiz[]>(`trainer/modules/${module.id}/quizzes`);
  // the quiz being edited: a segment id, or "final" for the module's exam
  const [quizOpen, setQuizOpen] = useState<string | null>(null);
  const [segments, setSegments] = useState<SegmentDraft[]>(() => module.segments.map(toDraft));
  const [dirty, setDirty] = useState(false);
  const [open, setOpen] = useState<string | null>(module.segments[0]?.mediaAssetId ?? null);
  const [progress, setProgress] = useState<number | null>(null);
  const input = useRef<HTMLInputElement>(null);

  // reload after a save or a narration change, but keep unsaved edits
  useEffect(() => {
    if (!dirty) setSegments(module.segments.map(toDraft));
  }, [module, dirty]);

  // follow files that are still being processed
  const waiting = assets.data?.some((a) => a.status === "QUEUED" || a.status === "PROCESSING");
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(assets.reload, 3000);
    return () => clearInterval(timer);
  }, [waiting, assets.reload]);

  const change = (next: SegmentDraft[]) => {
    setSegments(next);
    setDirty(true);
  };
  const patch = (index: number, part: Partial<SegmentDraft>) => change(segments.map((s, i) => (i === index ? { ...s, ...part } : s)));
  const move = (index: number, by: number) => {
    const next = [...segments];
    const [item] = next.splice(index, 1);
    next.splice(index + by, 0, item);
    change(next);
  };

  const assetOf = (id: string) => assets.data?.find((a) => a.id === id);
  const current = open ? assetOf(open) : undefined;

  const add = async (file: File) => {
    setProgress(0);
    try {
      const id = await uploadAsset(file, setProgress);
      await assets.reload();
      setOpen(id);
      notify("Uploaded. Processing has started.");
    } catch (e) {
      notify((e as Error).message, false);
    }
    setProgress(null);
  };

  const quizOf = (where: string) => quizzes.data?.find((q) => (where === "final" ? !q.segmentId : q.segmentId === where));
  const quizButton = (where: string, label: string) => {
    const quiz = quizOf(where);
    if (!quiz && locked) return null;
    return (
      <button type="button" className="mt-1 text-sm font-medium text-[#1a3fb8] hover:underline" aria-expanded={quizOpen === where} onClick={() => setQuizOpen(quizOpen === where ? null : where)}>
        {quiz ? `${label}: ${quiz.questions.length} question(s)` : `Add ${label.toLowerCase()}`}
      </button>
    );
  };

  const save = async () => {
    try {
      await lms(`trainer/modules/${module.id}/segments`, { method: "PUT", body: { segments } });
      setDirty(false);
      notify("Segments saved.");
      onChange();
    } catch (e) {
      notify((e as Error).message, false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={input}
          type="file"
          className="sr-only"
          aria-label={`Upload a video or document to ${module.title}`}
          accept=".mp4,.mov,.mkv,.webm,.pdf,.doc,.docx,.pptx"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) add(file);
          }}
        />
        <button type="button" className={primary} disabled={locked || progress !== null} onClick={() => input.current?.click()}>
          <Upload className="h-4 w-4" /> {progress === null ? "Upload video or document" : `Uploading ${progress}%`}
        </button>
        <select aria-label="Use an uploaded file" className={cn(field, "max-w-[320px]")} value={open ?? ""} onChange={(e) => setOpen(e.target.value || null)}>
          <option value="">Choose an uploaded file…</option>
          {assets.data?.map((a) => (
            <option key={a.id} value={a.id}>
              {a.filename} ({a.status.toLowerCase()})
            </option>
          ))}
        </select>
        <span className="text-xs text-[#5b6786]">Video up to 2 GB; PDF, DOC, DOCX or PPTX up to 100 MB.</span>
      </div>

      {current && current.status !== "READY" && (
        <p role="status" className={cn("rounded-md p-3 text-sm", current.status === "FAILED" ? "bg-[#fdecec] text-[#b42318]" : "bg-[#f4f7ff] text-[#1a3fb8]")}>
          {current.status === "FAILED" ? `Processing failed: ${current.error}` : "Processing… this can take a few minutes for video."}
        </p>
      )}

      {current?.status === "READY" &&
        (current.type === "VIDEO" ? (
          <VideoSlicer
            key={current.id}
            assetId={current.id}
            locked={locked}
            onSlices={(slices) =>
              change([
                ...segments.filter((s) => s.mediaAssetId !== current.id),
                ...slices.map(([startSec, endSec], i) => newSegment(current.id, `${module.title}: part ${i + 1}`, { startSec, endSec })),
              ])
            }
          />
        ) : (
          <>
            {!segments.some((s) => s.mediaAssetId === current.id) && !locked && (
              <button
                type="button"
                className={outline}
                onClick={() => change([...segments, newSegment(current.id, current.filename.replace(/\.\w+$/, ""), { slideStartPage: 1, slideEndPage: current.pageCount })])}
              >
                Add all {current.pageCount} pages as a segment
              </button>
            )}
            <SlideStudio key={current.id} assetId={current.id} locked={locked} notify={notify} onChange={onChange} />
          </>
        ))}

      <div>
        <h4 className="mb-2 font-bold text-[#0d1b52]">Segments</h4>
        {!segments.length && <p className="text-sm text-[#5b6786]">{module._count.lessons ? `This module has ${module._count.lessons} lesson(s) and no segments.` : "No segments yet."}</p>}
        <ol className="space-y-2">
          {segments.map((segment, i) => {
            const asset = assetOf(segment.mediaAssetId);
            const video = asset?.type === "VIDEO";
            const saved = module.segments.find((s) => s.id === segment.id);
            return (
              <li key={segment.id ?? `new-${i}`} className="rounded-lg border border-[#e3e9f5] p-3">
                <div className="flex flex-wrap items-center gap-2">
                  {video ? <Film className="h-4 w-4 text-[#1a3fb8]" /> : <FileText className="h-4 w-4 text-[#1a3fb8]" />}
                  <input aria-label={`Title of segment ${i + 1}`} className={cn(field, "min-w-[220px] flex-1")} disabled={locked} value={segment.title} onChange={(e) => patch(i, { title: e.target.value })} />
                  <button type="button" className="p-1 disabled:opacity-30" aria-label="Move up" disabled={locked || i === 0} onClick={() => move(i, -1)}>
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button type="button" className="p-1 disabled:opacity-30" aria-label="Move down" disabled={locked || i === segments.length - 1} onClick={() => move(i, 1)}>
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button type="button" className="p-1 disabled:opacity-30" aria-label={`Delete segment ${i + 1}`} disabled={locked} onClick={() => change(segments.filter((_, x) => x !== i))}>
                    <Trash2 className="h-4 w-4 text-[#c62828]" />
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#3d4b6b]">
                  {video ? (
                    <span className="flex items-center gap-1.5">
                      Seconds
                      <input type="number" min={0} aria-label="Start second" className={cn(field, "w-24")} disabled={locked} value={segment.startSec ?? ""} onChange={(e) => patch(i, { startSec: number(e.target.value) })} />
                      to
                      <input type="number" min={1} aria-label="End second" className={cn(field, "w-24")} disabled={locked} value={segment.endSec ?? ""} onChange={(e) => patch(i, { endSec: number(e.target.value) })} />
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5">
                      Pages
                      <input type="number" min={1} aria-label="First page" className={cn(field, "w-20")} disabled={locked} value={segment.slideStartPage ?? ""} onChange={(e) => patch(i, { slideStartPage: number(e.target.value) })} />
                      to
                      <input type="number" min={1} aria-label="Last page" className={cn(field, "w-20")} disabled={locked} value={segment.slideEndPage ?? ""} onChange={(e) => patch(i, { slideEndPage: number(e.target.value) })} />
                      <input type="number" min={1} placeholder="Min seconds" aria-label="Minimum time in seconds" className={cn(field, "w-32")} disabled={locked} value={segment.minDwellOverrideSec ?? ""} onChange={(e) => patch(i, { minDwellOverrideSec: number(e.target.value) ?? null })} />
                    </span>
                  )}
                  <label className="flex items-center gap-1.5">
                    Must watch
                    <input type="number" min={50} max={100} className={cn(field, "w-20")} disabled={locked} value={segment.minWatchPct} onChange={(e) => patch(i, { minWatchPct: Number(e.target.value) })} />%
                  </label>
                  <label className="flex items-center gap-1.5">
                    Max speed
                    <select className={field} disabled={locked} value={segment.maxPlaybackRate} onChange={(e) => patch(i, { maxPlaybackRate: Number(e.target.value) })}>
                      <option value={1}>1× (compliance)</option>
                      <option value={1.25}>1.25×</option>
                      <option value={1.5}>1.5×</option>
                    </select>
                  </label>
                  {(
                    [
                      ["requireTabFocus", "Pause when the tab loses focus"],
                      ["allowSeekAfterComplete", "Free seeking after completion"],
                      ["isSequential", "Must follow the previous segment"],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="flex items-center gap-1.5">
                      <input type="checkbox" disabled={locked} checked={segment[key]} onChange={(e) => patch(i, { [key]: e.target.checked })} /> {label}
                    </label>
                  ))}
                </div>
                <p className="mt-1 text-xs text-[#5b6786]">
                  {asset?.filename ?? saved?.asset.originalFilename}
                  {saved && ` · ${clock(saved.effectiveDurationSec)}`}
                  {saved?.segmentType === "DOC_SLIDE_GROUP" && ` · ${saved.slides.filter((s) => s.audioDurationSec > 0).length}/${saved.slides.length} pages narrated`}
                </p>
                {saved && quizzes.data && quizButton(saved.id, `Checkpoint quiz for segment ${i + 1}`)}
                {saved && quizOpen === saved.id && (
                  <div className="mt-2">
                    <QuizEditor
                      key={quizOf(saved.id)?.id ?? "new"}
                      path={`trainer/segments/${saved.id}/quiz`}
                      quiz={quizOf(saved.id)}
                      locked={locked}
                      defaultTitle={`Checkpoint: ${segment.title}`}
                      notify={notify}
                      onSaved={quizzes.reload}
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
        {!locked && (
          <button type="button" className={cn(primary, "mt-3")} disabled={!dirty} onClick={save}>
            {dirty ? "Save segments" : "Segments saved"}
          </button>
        )}
      </div>

      {quizzes.data && (
        <div>
          <h4 className="font-bold text-[#0d1b52]">Module final exam</h4>
          {quizButton("final", "Final exam")}
          {quizOpen === "final" && (
            <div className="mt-2">
              <QuizEditor
                key={quizOf("final")?.id ?? "new"}
                path={`trainer/modules/${module.id}/final-quiz`}
                quiz={quizOf("final")}
                final
                locked={locked}
                defaultTitle={`Final exam: ${module.title}`}
                notify={notify}
                onSaved={quizzes.reload}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
