"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Play, Pause, VolumeX } from "lucide-react";
import { GearSolid } from "@/components/layout/learner/LearnerIcons";
import { SlideArtwork } from "./SlideArtwork";

interface VideoPlayerProps {
  title: string;
  subtitle: string;
  presenter: string[];
  duration: string;
  onTheaterToggle?: () => void;
}

function toSeconds(duration: string) {
  const [m, s] = duration.split(":").map(Number);
  return m * 60 + s;
}

function format(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

const speeds = [1, 1.25, 1.5, 2];

export function VideoPlayer({ title, subtitle, presenter, duration, onTheaterToggle }: VideoPlayerProps) {
  const total = toSeconds(duration);
  const [position, setPosition] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setPosition((p) => {
        const next = p + speed;
        if (next >= total) {
          setPlaying(false);
          return total;
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [playing, speed, total]);

  function seek(event: MouseEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    setPosition(Math.round(((event.clientX - rect.left) / rect.width) * total));
  }

  function fullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else container.current?.requestFullscreen?.();
  }

  const percent = (position / total) * 100;
  const bufferedPercent = Math.min(100, Math.max(percent + 18, 22));

  return (
    <div ref={container} className="overflow-hidden rounded-lg border border-[#e3e9f5] bg-black shadow-[0_1px_3px_rgba(13,27,82,0.06)]">
      <button
        type="button"
        onClick={() => setPlaying((p) => !p)}
        className="group relative block aspect-[16/8.8] w-full bg-black"
        aria-label={playing ? "Pause" : "Play"}
      >
        <div className="mx-auto h-full w-[78%]">
          <SlideArtwork title={title} subtitle={subtitle} footer={presenter} />
        </div>
        {!playing && (
          <span className="absolute inset-0 flex items-center justify-center bg-black/10 opacity-0 transition-opacity group-hover:opacity-100">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#1a5cff]/90 text-white">
              <Play className="ml-1 h-8 w-8 fill-current" />
            </span>
          </span>
        )}
      </button>

      <div className="flex h-12 items-center gap-3.5 border-t border-white/15 bg-[#151821] px-4 text-white sm:gap-4">
        <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause" : "Play"} className="text-white hover:text-white/85">
          {playing ? <Pause className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current" />}
        </button>
        <span className="flex-none text-[14px] font-medium tabular-nums">
          {format(position)} / {duration}
        </span>
        <div
          className="relative h-1.5 flex-1 cursor-pointer overflow-hidden rounded-full bg-[#454a54]"
          onClick={seek}
          role="slider"
          aria-label="Seek"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={position}
        >
          <div className="absolute inset-y-0 left-0 rounded-full bg-[#7c828f]" style={{ width: `${bufferedPercent}%` }} />
          <div className="relative h-full rounded-full bg-[#1a5cff]" style={{ width: `${percent}%` }} />
        </div>
        <button type="button" onClick={() => setMuted((m) => !m)} aria-label={muted ? "Unmute" : "Mute"} className="text-white hover:text-white/85">
          {muted ? <VolumeX className="h-5 w-5" /> : <SpeakerSolidIcon className="h-5 w-5" />}
        </button>
        <button
          type="button"
          onClick={() => setSpeed((s) => speeds[(speeds.indexOf(s) + 1) % speeds.length])}
          className="flex items-center gap-1 text-xs text-white hover:text-white/85"
          aria-label={`Playback speed ${speed}x`}
        >
          <GearSolid className="h-5 w-5" cutout="#151821" />
          {speed !== 1 && <span>{speed}x</span>}
        </button>
        <button
          type="button"
          onClick={onTheaterToggle}
          className="hidden text-white hover:text-white/85 sm:block"
          aria-label="Theater mode"
        >
          <TheaterFrameIcon className="h-5 w-5" />
        </button>
        <button type="button" onClick={fullscreen} aria-label="Fullscreen" className="text-white hover:text-white/85">
          <FullscreenCornersIcon className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

function SpeakerSolidIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M3 9.5 h 4.2 L 12 5 v 14 l -4.8 -4.5 H 3 Z" fill="currentColor" />
      <path d="M15.5 8.5 a 5 5 0 0 1 0 7 M18.2 6 a 8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function TheaterFrameIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="3" y="6" width="18" height="12" rx="2" fill="none" stroke="currentColor" strokeWidth="2.2" />
    </svg>
  );
}

function FullscreenCornersIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9 V 4 h 5 M15 4 h 5 v 5 M20 15 v 5 h -5 M9 20 H 4 v -5" />
    </svg>
  );
}
