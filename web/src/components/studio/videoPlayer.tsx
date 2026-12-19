"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Captions, Maximize, Minimize, Pause, PictureInPicture2, Play, Settings, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";

const SPEEDS = [1, 1.25, 1.5, 2, 0.75];
const clock = (s: number) => {
  const t = Math.max(0, Math.floor(s));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const r = String(t % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`;
};
const toSec = (t: string) => t.split(":").reduce((s, p) => s * 60 + Number(p || 0), 0);

/**
 * Studio video player with the design's controls: play · volume · time · progress · CC · speed · settings · picture-in-picture · fullscreen.
 * Plays `src` when given, otherwise simulates playback over the title-card `art`. CC shows the transcript line for the current time.
 */
export function StudioVideoPlayer({ art, durationSec, src, transcript = [], label, onEnded }: { art: ReactNode; durationSec: number; src?: string; transcript?: { time: string; text: string }[]; label: string; onEnded?: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(0);
  const [dur, setDur] = useState(durationSec);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [muted, setMuted] = useState(false);
  const [cc, setCc] = useState(false);
  const [full, setFull] = useState(false);
  const [menu, setMenu] = useState(false);
  const [quality, setQuality] = useState("Auto (1080p)");
  const [mini, setMini] = useState(false);
  const ended = useRef(false);

  useEffect(() => {
    if (src || !playing) return;
    const t = setInterval(() => {
      setPos((p) => {
        const n = p + 0.25 * speed;
        if (n >= dur) {
          setPlaying(false);
          if (!ended.current) {
            ended.current = true;
            onEnded?.();
          }
          return dur;
        }
        return n;
      });
    }, 250);
    return () => clearInterval(t);
  }, [src, playing, speed, dur, onEnded]);

  useEffect(() => {
    if (video.current) {
      video.current.playbackRate = speed;
      video.current.muted = muted;
    }
  }, [speed, muted]);

  useEffect(() => {
    const on = () => setFull(document.fullscreenElement === box.current);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);

  function toggle() {
    if (src && video.current) {
      if (video.current.paused) void video.current.play().catch(() => setPlaying(false));
      else video.current.pause();
      return;
    }
    if (pos >= dur) setPos(0);
    setPlaying((p) => !p);
  }
  function seek(t: number) {
    const v = Math.max(0, Math.min(dur, t));
    if (src && video.current) video.current.currentTime = v;
    setPos(v);
  }
  async function togglePip() {
    if (src && video.current && document.pictureInPictureEnabled) {
      try {
        if (document.pictureInPictureElement) await document.exitPictureInPicture();
        else await video.current.requestPictureInPicture();
      } catch {
        /* blocked by the browser */
      }
      return;
    }
    setMini((v) => !v); // sample lessons: float as a mini player in the corner
  }

  const caption = [...transcript].reverse().find((t) => toSec(t.time) <= pos)?.text;
  const icon = "h-5 w-5";

  return (
    <div
      ref={box}
      aria-label={label}
      className={cn(
        "overflow-hidden bg-[#0b1433]",
        full ? "flex h-full flex-col justify-center" : mini ? "fixed bottom-5 right-5 z-50 w-[380px] rounded-xl shadow-2xl ring-2 ring-white/40" : "relative rounded-lg",
      )}
    >
      <div className="relative">
        <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play"} className="relative block w-full text-left">
          {src ? (
            <video
              ref={video}
              src={src}
              className="aspect-video w-full bg-black"
              onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && setDur(e.currentTarget.duration)}
              onTimeUpdate={(e) => setPos(e.currentTarget.currentTime)}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onEnded={() => {
                setPlaying(false);
                onEnded?.();
              }}
            />
          ) : (
            art
          )}
          {!playing && (
            <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#1f2937]/75 shadow-lg">
              <Play className="ml-1 h-8 w-8 fill-white text-white" />
            </span>
          )}
        </button>
        {cc && caption && <span className="pointer-events-none absolute bottom-[8%] left-1/2 max-w-[80%] -translate-x-1/2 rounded bg-black/75 px-3 py-1 text-center text-sm text-white">{caption}</span>}
        {mini && !full && (
          <button type="button" onClick={() => setMini(false)} aria-label="Close mini player" className="absolute right-2 top-2 rounded-full bg-black/60 px-2 text-sm text-white">
            ×
          </button>
        )}
      </div>
      <div className="bg-gradient-to-t from-black/90 to-black/70 px-3 pb-2 pt-1.5 text-white">
        <input type="range" min={0} max={Math.max(1, Math.round(dur))} step={1} value={Math.round(pos)} onChange={(e) => seek(Number(e.target.value))} aria-label="Seek" className="h-1 w-full cursor-pointer accent-[#1a5cff]" />
        <div className="mt-1 flex items-center gap-3 text-[13px]">
          <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play"} className="hover:text-[#93c5fd]">
            {playing ? <Pause className={cn(icon, "fill-white")} /> : <Play className={cn(icon, "fill-white")} />}
          </button>
          <button type="button" onClick={() => setMuted((m) => !m)} aria-label={muted ? "Unmute" : "Mute"} className="hover:text-[#93c5fd]">
            {muted ? <VolumeX className={icon} /> : <Volume2 className={icon} />}
          </button>
          <span className="whitespace-nowrap tabular-nums">
            {clock(pos)} / {clock(dur)}
          </span>
          <span className="relative mx-1 hidden h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-white/25 sm:block" aria-hidden="true">
            <span className="absolute inset-y-0 left-0 rounded-full bg-white/85" style={{ width: `${dur ? (pos / dur) * 100 : 0}%` }} />
          </span>
          <span className="flex-1 sm:hidden" />
          <button
            type="button"
            onClick={() => setCc((v) => !v)}
            aria-pressed={cc}
            aria-label={cc ? "Hide captions" : "Show captions"}
            title={transcript.length ? "Captions" : "No captions for this lesson"}
            disabled={!transcript.length}
            className={cn("hover:text-[#93c5fd] disabled:opacity-40", cc && "text-[#93c5fd]")}
          >
            <Captions className={icon} />
          </button>
          <button type="button" onClick={() => setSpeed((s) => SPEEDS[(SPEEDS.indexOf(s) + 1) % SPEEDS.length])} aria-label={`Playback speed ${speed}x`} className="min-w-[30px] font-semibold hover:text-[#93c5fd]">
            {speed}x
          </button>
          <span className="relative">
            <button type="button" onClick={() => setMenu((v) => !v)} aria-label="Settings" aria-expanded={menu} className="flex hover:text-[#93c5fd]">
              <Settings className={icon} />
            </button>
            {menu && (
              <span className="absolute bottom-full right-0 z-10 mb-2 w-44 rounded-lg bg-[#0b1433]/95 p-2 text-[12px] shadow-lg">
                <span className="block px-1 pb-1 text-white/70">Quality</span>
                {["Auto (1080p)", "720p", "480p"].map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => {
                      setQuality(q);
                      setMenu(false);
                    }}
                    className={cn("block w-full rounded px-2 py-1 text-left hover:bg-white/10", q === quality && "font-bold text-[#93c5fd]")}
                  >
                    {q}
                  </button>
                ))}
                <span className="block px-1 pb-1 pt-2 text-white/70">Speed</span>
                {SPEEDS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setSpeed(s);
                      setMenu(false);
                    }}
                    className={cn("block w-full rounded px-2 py-1 text-left hover:bg-white/10", s === speed && "font-bold text-[#93c5fd]")}
                  >
                    {s}x
                  </button>
                ))}
              </span>
            )}
          </span>
          <button type="button" onClick={togglePip} aria-label={mini ? "Exit mini player" : "Picture in picture"} aria-pressed={mini} className={cn("hover:text-[#93c5fd]", mini && "text-[#93c5fd]")}>
            <PictureInPicture2 className={icon} />
          </button>
          <button type="button" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : box.current?.requestFullscreen())} aria-label={full ? "Exit full screen" : "Full screen"} className="hover:text-[#93c5fd]">
            {full ? <Minimize className={icon} /> : <Maximize className={icon} />}
          </button>
        </div>
      </div>
    </div>
  );
}
