"use client";

import type { MouseEvent, ReactNode } from "react";
import { Maximize, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";
import { Modal, BTN_PRIMARY } from "@/components/learner/kit";
import type { Hold } from "./guards";
import { clock, type Range } from "./types";

/** The only scrubber: it shows what has counted, and how far seeking is allowed. */
export function Scrubber({
  duration,
  position,
  highWater,
  watched,
  offset = 0,
  free,
  onSeek,
}: {
  duration: number;
  position: number;
  highWater: number;
  watched: Range[];
  /** where this bar starts on the segment's timeline (a slide's offset) */
  offset?: number;
  free: boolean;
  onSeek: (seconds: number) => void;
}) {
  const percent = (seconds: number) => `${Math.max(0, Math.min(100, (seconds / duration) * 100))}%`;
  const click = (event: MouseEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    onSeek(((event.clientX - box.left) / box.width) * duration);
  };
  return (
    <div
      role="slider"
      aria-label="Playback position"
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(position)}
      aria-valuetext={`${clock(position)} of ${clock(duration)}`}
      tabIndex={0}
      onClick={click}
      className="relative h-3 w-full cursor-pointer rounded-full bg-[#dfe5f2]"
    >
      {!free && <span className="absolute inset-y-0 left-0 rounded-full bg-[#c3d3fb]" style={{ width: percent(highWater - offset) }} />}
      {watched.map(([from, to]) => {
        const a = Math.max(0, from - offset);
        const b = Math.min(duration, to - offset);
        return b > a ? <span key={from} className="absolute inset-y-0 bg-[#16a34a]" style={{ left: percent(a), width: percent(b - a) }} /> : null;
      })}
      <span className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#1a5cff] shadow" style={{ left: percent(position) }} />
    </div>
  );
}

export function ControlBar({
  playing,
  onToggle,
  position,
  duration,
  rate,
  maxRate,
  onRate,
  muted,
  onMute,
  onFullscreen,
  children,
}: {
  playing: boolean;
  onToggle: () => void;
  position: number;
  duration: number;
  rate: number;
  maxRate: number;
  onRate: (rate: number) => void;
  muted: boolean;
  onMute: () => void;
  onFullscreen?: () => void;
  children?: ReactNode;
}) {
  const speeds = [1, 1.25, 1.5].filter((s) => s <= maxRate + 0.001);
  const button = "flex h-9 w-9 items-center justify-center rounded-md";
  const plain = cn(button, "hover:bg-[#eef3ff]");
  return (
    <div className="flex flex-wrap items-center gap-3 text-[#0d1b52]">
      <button type="button" className={cn(button, "bg-[#1a5cff] text-white hover:bg-[#1450e6]")} onClick={onToggle} aria-label={playing ? "Pause" : "Play"}>
        {playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
      </button>
      <span className="text-sm tabular-nums">
        {clock(position)} / {clock(duration)}
      </span>
      <span className="flex-1" />
      {children}
      {speeds.length > 1 ? (
        <select aria-label="Playback speed" className="h-9 rounded-md border border-[#cfd9ee] bg-white px-2 text-sm" value={rate} onChange={(e) => onRate(Number(e.target.value))}>
          {speeds.map((s) => (
            <option key={s} value={s}>
              {s}×
            </option>
          ))}
        </select>
      ) : (
        <span className="text-sm text-[#5b6786]" title="Speed is locked for this segment">
          1×
        </span>
      )}
      <button type="button" className={plain} onClick={onMute} aria-label={muted ? "Unmute" : "Mute"}>
        {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
      </button>
      {onFullscreen && (
        <button type="button" className={plain} onClick={onFullscreen} aria-label="Full screen">
          <Maximize className="h-5 w-5" />
        </button>
      )}
    </div>
  );
}

export function HoldDialog({ hold, onResume }: { hold: Hold; onResume: () => void }) {
  if (!hold) return null;
  const focus = hold === "focus";
  return (
    <Modal title={focus ? "Paused: you left this tab" : "Are you still watching?"} onClose={onResume}>
      <p className="text-[#3d4b6b]">
        {focus ? "Time only counts while this page is in front of you." : "Nothing has been touched for a while, so playback stopped."}
      </p>
      <button type="button" className={cn(BTN_PRIMARY, "mt-4 h-10")} onClick={onResume}>
        {focus ? "Resume" : "I'm still watching"}
      </button>
    </Modal>
  );
}
