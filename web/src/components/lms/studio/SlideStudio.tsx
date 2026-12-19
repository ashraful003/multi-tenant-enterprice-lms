"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import { Mic, Square, Trash2, Upload, Volume2 } from "lucide-react";
import { lms, useLms } from "@/lib/lmsClient";
import { cn } from "@/lib/utils";
import { clock, field, outline, primary, type AssetDetail, type Slide } from "./types";

type Notify = (text: string, ok?: boolean) => void;
interface Voices {
  provider: string;
  voices: { id: string; language: string; name: string }[];
}
interface Speech {
  language: string;
  voiceId?: string;
  rate: number;
}

async function sendAudio(path: string, method: string, fields: Record<string, string>, audio: Blob, name: string) {
  const form = new FormData();
  form.set("audio", audio, name);
  for (const [key, value] of Object.entries(fields)) form.set(key, value);
  const res = await fetch(`/api/lms/${path}`, { method, body: form });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.message || "Upload failed");
}

/** Mode 1: record with the microphone, listen, trim, save. */
function Recorder({ onSave, disabled }: { onSave: (blob: Blob, trimStart: number, trimEnd: number) => Promise<void>; disabled: boolean }) {
  const [recording, setRecording] = useState(false);
  const [take, setTake] = useState<{ blob: Blob; url: string } | null>(null);
  const [trim, setTrim] = useState({ start: "", end: "" });
  const [error, setError] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);

  useEffect(() => () => recorder.current?.stream.getTracks().forEach((t) => t.stop()), []);
  useEffect(() => () => void (take && URL.revokeObjectURL(take.url)), [take]);

  const start = async () => {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [];
      const next = new MediaRecorder(stream, MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? { mimeType: "audio/webm;codecs=opus" } : undefined);
      next.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      next.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: next.mimeType });
        setTake({ blob, url: URL.createObjectURL(blob) });
      };
      recorder.current = next;
      next.start();
      setRecording(true);
    } catch {
      setError("Microphone access was refused or no microphone is connected.");
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {recording ? (
          <button type="button" className={cn(outline, "border-[#c62828] text-[#c62828]")} onClick={() => { recorder.current?.stop(); setRecording(false); }}>
            <Square className="h-4 w-4" /> Stop
          </button>
        ) : (
          <button type="button" className={outline} disabled={disabled} onClick={start}>
            <Mic className="h-4 w-4" /> {take ? "Record again" : "Record"}
          </button>
        )}
        {recording && <span className="text-sm font-medium text-[#c62828]">Recording…</span>}
      </div>
      {take && !recording && (
        <div className="flex flex-wrap items-center gap-2 rounded-md bg-[#f4f7ff] p-2">
          <audio src={take.url} controls className="h-9" />
          <input type="number" min={0} step={0.1} placeholder="Trim from (s)" aria-label="Trim start in seconds" className={cn(field, "w-32")} value={trim.start} onChange={(e) => setTrim({ ...trim, start: e.target.value })} />
          <input type="number" min={0} step={0.1} placeholder="to (s)" aria-label="Trim end in seconds" className={cn(field, "w-24")} value={trim.end} onChange={(e) => setTrim({ ...trim, end: e.target.value })} />
          <button type="button" className={primary} disabled={disabled} onClick={async () => { await onSave(take.blob, Number(trim.start) || 0, Number(trim.end) || 0); setTake(null); }}>
            Save recording
          </button>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-[#b42318]">{error}</p>}
    </div>
  );
}

/** Mode 2b: one continuous recording; press "Next slide" as it plays to mark where each page starts. */
function SyncTimings({ assetId, slides, onDone, notify }: { assetId: string; slides: Slide[]; onDone: () => void; notify: Notify }) {
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState("");
  const [cues, setCues] = useState<number[]>([]);
  const [saving, setSaving] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  const current = slides[Math.max(0, cues.length - 1)];
  return (
    <div className="rounded-lg border border-[#dbe5f7] bg-[#f8faff] p-3">
      <p className="text-sm text-[#3d4b6b]">
        Choose one recording of the whole document. Press <b>Start sync</b>, then <b>Next slide</b> each time the narration moves on.
      </p>
      <input
        type="file"
        accept="audio/*"
        aria-label="Continuous narration recording"
        className="mt-2 text-sm"
        onChange={(e) => {
          const chosen = e.target.files?.[0] ?? null;
          setFile(chosen);
          setUrl(chosen ? URL.createObjectURL(chosen) : "");
          setCues([]);
        }}
      />
      {url && (
        <div className="mt-3 flex flex-wrap items-start gap-3">
          {current && <img src={current.imageUrl} alt={`Page ${current.pageNumber}`} className="h-40 rounded border border-[#e3e9f5]" />}
          <div className="space-y-2">
            <audio ref={audio} src={url} controls className="h-9" />
            <div className="flex flex-wrap gap-2">
              <button type="button" className={outline} onClick={() => { const a = audio.current!; a.currentTime = 0; a.play(); setCues([0]); }}>
                Start sync
              </button>
              <button
                type="button"
                className={outline}
                disabled={!cues.length || cues.length >= slides.length}
                onClick={() => setCues((c) => [...c, Math.round(audio.current!.currentTime * 100) / 100])}
              >
                Next slide
              </button>
              <button
                type="button"
                className={primary}
                disabled={!cues.length || saving}
                onClick={async () => {
                  setSaving(true);
                  try {
                    await sendAudio(`trainer/assets/${assetId}/sync-timings`, "POST", { cues: JSON.stringify(cues) }, file!, file!.name);
                    notify(`Narration split across ${cues.length} page(s).`);
                    onDone();
                  } catch (e) {
                    notify((e as Error).message, false);
                  }
                  setSaving(false);
                }}
              >
                {saving ? "Saving…" : "Save timings"}
              </button>
            </div>
            <p className="text-sm text-[#5b6786]">
              {cues.length ? `Page ${current?.pageNumber} · starts: ${cues.map(clock).join(", ")}` : `${slides.length} pages`}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export function SlideStudio({ assetId, locked, notify, onChange }: { assetId: string; locked: boolean; notify: Notify; onChange: () => void }) {
  const asset = useLms<AssetDetail>(`trainer/media/${assetId}`);
  const voices = useLms<Voices>("trainer/tts/voices");
  const [speech, setSpeech] = useState<Speech>({ language: "en-US", rate: 1 });
  const [busy, setBusy] = useState<string | null>(null);
  const [scripts, setScripts] = useState<Record<string, string>>({});
  const [syncing, setSyncing] = useState(false);

  const refresh = async () => {
    await asset.reload();
    onChange();
  };
  const run = async (key: string, work: () => Promise<unknown>, done?: string) => {
    setBusy(key);
    try {
      await work();
      if (done) notify(done);
      await refresh();
    } catch (e) {
      notify((e as Error).message, false);
    }
    setBusy(null);
  };

  if (asset.error) return <p role="alert" className="text-sm text-[#b42318]">{asset.error}</p>;
  if (!asset.data) return <p className="text-sm text-[#5b6786]">Loading slides…</p>;
  const slides = asset.data.slides;
  const missing = slides.filter((s) => !s.audioUrl).length;
  const voiceOptions = voices.data?.voices.filter((v) => v.language === speech.language) ?? [];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 rounded-lg bg-[#f4f7ff] p-3">
        <Volume2 className="h-4 w-4 text-[#1a3fb8]" />
        <select aria-label="Narration language" className={field} value={speech.language} onChange={(e) => setSpeech({ language: e.target.value, rate: speech.rate })}>
          <option value="en-US">English (US)</option>
          <option value="en-GB">English (UK)</option>
          <option value="bn-BD">বাংলা (Bangla)</option>
        </select>
        <select aria-label="Voice" className={field} value={speech.voiceId ?? ""} onChange={(e) => setSpeech({ ...speech, voiceId: e.target.value || undefined })}>
          <option value="">{voiceOptions.length ? "Default voice" : "No voice for this language"}</option>
          {voiceOptions.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm text-[#3d4b6b]">
          Speed
          <input type="range" min={0.9} max={1.1} step={0.05} value={speech.rate} onChange={(e) => setSpeech({ ...speech, rate: Number(e.target.value) })} />
          {speech.rate.toFixed(2)}×
        </label>
        <button
          type="button"
          className={primary}
          disabled={locked || !missing || busy !== null}
          onClick={() =>
            run("all", async () => {
              const result = await lms<{ generated: number; skippedPagesWithoutScript: number[] }>(`trainer/assets/${assetId}/tts-missing`, { body: speech });
              notify(`Generated ${result.generated}.${result.skippedPagesWithoutScript.length ? ` No script on page(s) ${result.skippedPagesWithoutScript.join(", ")}.` : ""}`);
            })
          }
        >
          {busy === "all" ? "Generating…" : `Generate all missing (${missing})`}
        </button>
        <button type="button" className={outline} disabled={locked} onClick={() => setSyncing((s) => !s)}>
          Sync timings
        </button>
      </div>
      {syncing && !locked && <SyncTimings assetId={assetId} slides={slides} notify={notify} onDone={() => { setSyncing(false); refresh(); }} />}

      {slides.map((slide) => (
        <article key={slide.id} className="grid gap-3 rounded-lg border border-[#e3e9f5] p-3 md:grid-cols-[260px_1fr]">
          <div>
            <img src={slide.imageUrl} alt={`Page ${slide.pageNumber}`} className="w-full rounded border border-[#e3e9f5]" />
            <p className={cn("mt-1 text-sm font-semibold", slide.audioUrl ? "text-[#15803d]" : "text-[#b42318]")}>
              Page {slide.pageNumber} · {slide.audioUrl ? `narrated, ${clock(slide.audioDurationSec)} (${slide.voiceoverMode?.replace("_", " ")})` : "narration missing"}
            </p>
          </div>
          <div className="space-y-2">
            <textarea
              aria-label={`Narration script for page ${slide.pageNumber}`}
              className="min-h-[84px] w-full rounded-md border border-[#cfd9ee] p-2 text-sm"
              disabled={locked}
              value={scripts[slide.id] ?? slide.narrationScript ?? ""}
              onChange={(e) => setScripts({ ...scripts, [slide.id]: e.target.value })}
              onBlur={() => {
                const text = scripts[slide.id];
                if (text !== undefined && text !== (slide.narrationScript ?? "")) {
                  run(slide.id, () => lms(`trainer/slides/${slide.id}`, { method: "PATCH", body: { narrationScript: text } }));
                }
              }}
            />
            {slide.audioUrl && <audio src={slide.audioUrl} controls preload="none" className="h-9 w-full" />}
            <div className="flex flex-wrap items-start gap-2">
              <button
                type="button"
                className={primary}
                disabled={locked || busy !== null}
                onClick={() => run(slide.id, () => lms(`trainer/slides/${slide.id}/voiceover/tts`, { body: { ...speech, narrationScript: scripts[slide.id] } }), `Page ${slide.pageNumber} narrated.`)}
              >
                {busy === slide.id ? "Working…" : "AI voice"}
              </button>
              <label className={cn(outline, "cursor-pointer", (locked || busy !== null) && "pointer-events-none opacity-50")}>
                <Upload className="h-4 w-4" /> Upload audio
                <input
                  type="file"
                  accept="audio/mpeg,audio/wav,audio/mp4,.mp3,.wav,.m4a"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) run(slide.id, () => sendAudio(`trainer/slides/${slide.id}/voiceover`, "PUT", { mode: "uploaded" }, file, file.name), `Page ${slide.pageNumber} narrated.`);
                  }}
                />
              </label>
              <Recorder
                disabled={locked || busy !== null}
                onSave={(blob, start, end) =>
                  run(slide.id, () => sendAudio(`trainer/slides/${slide.id}/voiceover`, "PUT", { mode: "recorded", trimStart: String(start), trimEnd: String(end) }, blob, "recording.webm"), `Page ${slide.pageNumber} narrated.`)
                }
              />
              {slide.audioUrl && !locked && (
                <button type="button" className={outline} aria-label={`Remove narration of page ${slide.pageNumber}`} onClick={() => run(slide.id, () => lms(`trainer/slides/${slide.id}/voiceover`, { method: "DELETE" }))}>
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
