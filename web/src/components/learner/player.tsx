"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { Maximize, Minimize, Pause, Play, RotateCcw, RotateCw, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatClock } from "@/lib/learner/progress";
import { Waveform } from "./art";
import type { WatchGuard } from "./watchGuard";

const speeds = [1, 1.25, 1.5, 2, 0.75];

/**
 * Simulated media playback: a real clock drives position, seeking, speed and volume
 * (the course media itself isn't bundled with this demo). Calls onEnded once when playback finishes.
 * With a guard (learner lessons) seeking and speed are restricted until the lesson is completed.
 */
function usePlayback(durationSec: number, startAt: number, onEnded?: () => void, guard?: WatchGuard) {
  const [position, setPosition] = useState(guard ? guard.resumeAt : startAt);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const ended = useRef(false);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setPosition((p) => {
        const next = p + 0.25 * speed;
        if (next >= durationSec) {
          setPlaying(false);
          if (!ended.current) {
            ended.current = true;
            onEnded?.();
          }
          return durationSec;
        }
        ended.current = false; // so a replay reports its end too
        return next;
      });
    }, 250);
    return () => clearInterval(timer);
  }, [playing, speed, durationSec, onEnded]);

  // Position is declared first so the report sent on pause already includes it.
  const advance = guard?.advance;
  const setPlayback = guard?.setPlayback;
  const attach = guard?.attach;
  useEffect(() => advance?.(position), [position, advance]);
  useEffect(() => setPlayback?.(playing), [playing, setPlayback]);
  useEffect(() => attach?.({ pause: () => setPlaying(false), seek: setPosition }), [attach]);

  const speedLocked = !!guard && !guard.completed;

  return {
    position,
    playing,
    speed: speedLocked ? 1 : speed,
    speedLocked,
    toggle: () => {
      if (position >= durationSec) setPosition(0);
      setPlaying((p) => !p);
    },
    seek: (s: number) => {
      void guard?.report();
      setPosition(Math.max(0, Math.min(durationSec, guard ? guard.allowSeek(s) : s)));
    },
    cycleSpeed: () => setSpeed((s) => speeds[(speeds.indexOf(s) + 1) % speeds.length]),
  };
}

function GuardNotice({ guard, playing, onResume }: { guard?: WatchGuard; playing: boolean; onResume: () => void }) {
  if (!guard?.notice) return null;
  return (
    <div role="status" className="absolute inset-x-3 top-3 z-10 flex flex-wrap items-center justify-center gap-3 rounded-lg bg-black/80 px-4 py-2.5 text-sm text-white">
      {guard.notice}
      {!playing && (
        <button type="button" onClick={onResume} className="rounded-md bg-[#1a5cff] px-3 py-1 font-semibold hover:bg-[#2f6bff]">
          Resume
        </button>
      )}
    </div>
  );
}

function SpeedButton({ speed, locked, onClick, className }: { speed: number; locked: boolean; onClick: () => void; className: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={locked}
      aria-label={`Playback speed ${speed}x`}
      title={locked ? "Speed is fixed until you've watched this lesson" : undefined}
      className={cn("min-w-[36px] font-medium hover:text-[#93c5fd] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:text-white", className)}
    >
      {speed}x
    </button>
  );
}

function useFullscreen() {
  const ref = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);
  useEffect(() => {
    const onChange = () => setFull(document.fullscreenElement === ref.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);
  return {
    ref,
    full,
    toggle: () => {
      if (document.fullscreenElement) void document.exitFullscreen();
      else void ref.current?.requestFullscreen?.();
    },
  };
}

function SeekBar({ position, duration, onSeek, className, thumb = true }: { position: number; duration: number; onSeek: (s: number) => void; className?: string; thumb?: boolean }) {
  const pct = duration ? (position / duration) * 100 : 0;
  const fromEvent = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    onSeek(((e.clientX - rect.left) / rect.width) * duration);
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") onSeek(position + 5);
    if (e.key === "ArrowLeft") onSeek(position - 5);
  };
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="Seek"
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(position)}
      aria-valuetext={formatClock(Math.round(position))}
      onClick={fromEvent}
      onKeyDown={onKey}
      className={cn("group relative h-4 cursor-pointer", className)}
    >
      <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-white/25" />
      <div className="absolute left-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-[#1a5cff]" style={{ width: `${pct}%` }} />
      {thumb && <div className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#3b82f6] ring-2 ring-white" style={{ left: `${pct}%` }} />}
    </div>
  );
}

export function VideoPlayer({ art, durationSec, startAt = 0, onEnded, label, guard }: { art: ReactNode; durationSec: number; startAt?: number; onEnded?: () => void; label: string; guard?: WatchGuard }) {
  const p = usePlayback(durationSec, startAt, onEnded, guard);
  const fs = useFullscreen();
  const [muted, setMuted] = useState(false);
  return (
    <div ref={fs.ref} className={cn("relative overflow-hidden rounded-xl bg-[#0b1733]", fs.full ? "flex items-center" : "")} aria-label={label}>
      <button type="button" onClick={p.toggle} className="relative block w-full text-left" aria-label={p.playing ? "Pause" : "Play"}>
        {art}
        {!p.playing && p.position === 0 && (
          <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white/80 bg-black/30">
            <Play className="ml-1 h-8 w-8 fill-white text-white" />
          </span>
        )}
      </button>
      <GuardNotice guard={guard} playing={p.playing} onResume={p.toggle} />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-4 pb-3 pt-8">
        <SeekBar position={p.position} duration={durationSec} onSeek={p.seek} />
        <div className="mt-1.5 flex items-center gap-4 text-white">
          <button type="button" onClick={p.toggle} aria-label={p.playing ? "Pause" : "Play"} className="hover:text-[#93c5fd]">
            {p.playing ? <Pause className="h-6 w-6 fill-white" /> : <Play className="h-6 w-6 fill-white" />}
          </button>
          <span className="text-sm tabular-nums">
            {formatClock(Math.floor(p.position))} / {formatClock(durationSec)}
          </span>
          <span className="ml-auto flex items-center gap-4">
            <button type="button" onClick={() => setMuted((m) => !m)} aria-label={muted ? "Unmute" : "Mute"} className="hover:text-[#93c5fd]">
              {muted ? <VolumeX className="h-6 w-6" /> : <Volume2 className="h-6 w-6" />}
            </button>
            <SpeedButton speed={p.speed} locked={p.speedLocked} onClick={p.cycleSpeed} className="text-base" />
            <button type="button" onClick={fs.toggle} aria-label={fs.full ? "Exit full screen" : "Full screen"} className="hover:text-[#93c5fd]">
              {fs.full ? <Minimize className="h-6 w-6" /> : <Maximize className="h-6 w-6" />}
            </button>
          </span>
        </div>
      </div>
    </div>
  );
}

export function AudioPlayer({ art, durationSec, startAt = 0, onEnded, label, guard }: { art: ReactNode; durationSec: number; startAt?: number; onEnded?: () => void; label: string; guard?: WatchGuard }) {
  const p = usePlayback(durationSec, startAt, onEnded, guard);
  const fs = useFullscreen();
  const [volume, setVolume] = useState(70);
  const [muted, setMuted] = useState(false);
  return (
    <div ref={fs.ref} className="relative overflow-hidden rounded-xl bg-[#0b1733] p-5 sm:p-8" aria-label={label}>
      <GuardNotice guard={guard} playing={p.playing} onResume={p.toggle} />
      {art}
      <Waveform progress={p.position / durationSec} className="pointer-events-none -mt-6 ml-auto hidden h-14 w-[62%] md:block" />
      <SeekBar position={p.position} duration={durationSec} onSeek={p.seek} thumb={false} className="mt-4" />
      <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-3 text-white">
        <button type="button" onClick={() => p.seek(p.position - 10)} aria-label="Back 10 seconds" className="relative hover:text-[#93c5fd]">
          <RotateCcw className="h-9 w-9" strokeWidth={1.6} />
          <span className="absolute inset-0 flex items-center justify-center pt-0.5 text-[10px] font-bold">10</span>
        </button>
        <button type="button" onClick={p.toggle} aria-label={p.playing ? "Pause" : "Play"} className="flex h-14 w-14 items-center justify-center rounded-full bg-[#1a5cff] shadow-lg hover:bg-[#2f6bff]">
          {p.playing ? <Pause className="h-7 w-7 fill-white" /> : <Play className="ml-1 h-7 w-7 fill-white" />}
        </button>
        <button type="button" onClick={() => p.seek(p.position + 10)} aria-label="Forward 10 seconds" className="relative hover:text-[#93c5fd]">
          <RotateCw className="h-9 w-9" strokeWidth={1.6} />
          <span className="absolute inset-0 flex items-center justify-center pt-0.5 text-[10px] font-bold">10</span>
        </button>
        <span className="text-lg tabular-nums sm:ml-auto">
          {formatClock(Math.floor(p.position))} / {formatClock(durationSec)}
        </span>
        <SpeedButton speed={p.speed} locked={p.speedLocked} onClick={p.cycleSpeed} className="text-lg" />
        <span className="flex items-center gap-3">
          <button type="button" onClick={() => setMuted((m) => !m)} aria-label={muted ? "Unmute" : "Mute"} className="hover:text-[#93c5fd]">
            {muted || volume === 0 ? <VolumeX className="h-6 w-6" /> : <Volume2 className="h-6 w-6" />}
          </button>
          <input
            type="range"
            min={0}
            max={100}
            value={muted ? 0 : volume}
            onChange={(e) => {
              setVolume(Number(e.target.value));
              setMuted(false);
            }}
            aria-label="Volume"
            className="h-1.5 w-28 cursor-pointer accent-[#3b82f6]"
          />
        </span>
        <button type="button" onClick={fs.toggle} aria-label={fs.full ? "Exit full screen" : "Full screen"} className="hover:text-[#93c5fd]">
          {fs.full ? <Minimize className="h-6 w-6" /> : <Maximize className="h-6 w-6" />}
        </button>
      </div>
    </div>
  );
}

/**
 * An uploaded video or audio file in a learner lesson. The browser's own controls are not used, so
 * seeking and speed can be held to what the guard allows, including changes made from dev tools.
 */
export function LessonMediaPlayer({ kind, src, guard, onEnded, label, header }: { kind: "video" | "audio"; src: string; guard: WatchGuard; onEnded: () => void; label: string; header?: ReactNode }) {
  const media = useRef<HTMLVideoElement & HTMLAudioElement>(null);
  const fs = useFullscreen();
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(guard.resumeAt);
  const [duration, setDuration] = useState(guard.durationSec);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const { attach, setPlayback, advance } = guard;

  useEffect(
    () =>
      attach({
        pause: () => media.current?.pause(),
        seek: (s) => {
          if (media.current) media.current.currentTime = s;
        },
      }),
    [attach],
  );
  useEffect(() => setPlayback(playing), [playing, setPlayback]);

  const toggle = () => {
    const el = media.current;
    if (!el) return;
    if (el.paused) void el.play();
    else el.pause();
  };
  const seek = (s: number) => {
    if (!media.current) return;
    void guard.report();
    media.current.currentTime = Math.max(0, Math.min(duration, guard.allowSeek(s)));
  };

  const events = {
    ref: media,
    src,
    preload: "metadata" as const,
    controlsList: "nodownload noplaybackrate",
    onContextMenu: (e: MouseEvent) => e.preventDefault(),
    onClick: toggle,
    onPlay: () => setPlaying(true),
    onPause: () => setPlaying(false),
    onLoadedMetadata: () => {
      const el = media.current!;
      if (Number.isFinite(el.duration)) setDuration(el.duration);
      el.currentTime = guard.resumeAt;
    },
    onTimeUpdate: () => {
      const el = media.current!;
      if (el.seeking) return;
      // playback moves a fraction of a second at a time, so a bigger jump did not come from playing
      if (el.currentTime > guard.seekLimit() + 2) {
        el.currentTime = guard.allowSeek(el.currentTime);
        return;
      }
      advance(el.currentTime);
      setPosition(el.currentTime);
    },
    onSeeking: () => {
      const el = media.current!;
      const allowed = guard.allowSeek(el.currentTime);
      if (allowed < el.currentTime) el.currentTime = allowed;
      setPosition(el.currentTime);
    },
    onRateChange: () => {
      const el = media.current!;
      if (!guard.completed && el.playbackRate !== 1) el.playbackRate = 1;
      setSpeed(el.playbackRate);
    },
    onEnded: () => {
      advance(media.current!.duration);
      onEnded();
    },
  };

  return (
    <div ref={fs.ref} className="relative overflow-hidden rounded-xl bg-[#0b1733] text-white" aria-label={label}>
      <GuardNotice guard={guard} playing={playing} onResume={toggle} />
      {kind === "video" ? (
        <video {...events} playsInline disablePictureInPicture className="aspect-video w-full bg-black" />
      ) : (
        <div className="p-5 sm:p-8">
          {header}
          <audio {...events} />
        </div>
      )}
      <div className="px-4 pb-3 pt-2">
        <SeekBar position={position} duration={duration} onSeek={seek} />
        <div className="mt-1.5 flex flex-wrap items-center gap-4">
          <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play"} className="hover:text-[#93c5fd]">
            {playing ? <Pause className="h-6 w-6 fill-white" /> : <Play className="h-6 w-6 fill-white" />}
          </button>
          <button type="button" onClick={() => seek(position - 10)} aria-label="Back 10 seconds" className="hover:text-[#93c5fd]">
            <RotateCcw className="h-6 w-6" />
          </button>
          <span className="text-sm tabular-nums">
            {formatClock(Math.floor(position))} / {formatClock(Math.round(duration))}
          </span>
          <span className="ml-auto flex items-center gap-4">
            <button
              type="button"
              onClick={() => {
                if (media.current) media.current.muted = !muted;
                setMuted(!muted);
              }}
              aria-label={muted ? "Unmute" : "Mute"}
              className="hover:text-[#93c5fd]"
            >
              {muted ? <VolumeX className="h-6 w-6" /> : <Volume2 className="h-6 w-6" />}
            </button>
            <SpeedButton
              speed={speed}
              locked={!guard.completed}
              onClick={() => {
                if (media.current) media.current.playbackRate = speeds[(speeds.indexOf(speed) + 1) % speeds.length];
              }}
              className="text-base"
            />
            {kind === "video" && (
              <button type="button" onClick={fs.toggle} aria-label={fs.full ? "Exit full screen" : "Full screen"} className="hover:text-[#93c5fd]">
                {fs.full ? <Minimize className="h-6 w-6" /> : <Maximize className="h-6 w-6" />}
              </button>
            )}
          </span>
        </div>
      </div>
    </div>
  );
}
