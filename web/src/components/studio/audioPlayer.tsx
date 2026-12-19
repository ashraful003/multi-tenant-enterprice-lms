"use client";

import { useEffect, useRef, useState } from "react";
import { Maximize, Minimize, Pause, Play, Settings, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";

const SPEEDS = [1, 1.25, 1.5, 2, 0.75];
const clock = (s: number) => {
  const t = Math.max(0, Math.floor(s));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const r = String(t % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`;
};

/**
 * Studio audio player (design: title on a forest backdrop, big play button beside a live waveform,
 * then time · seek · volume · speed · fullscreen). Plays `src` when given, otherwise simulates playback.
 */
export function StudioAudioPlayer({ title, durationSec, src }: { title: string; durationSec: number; src?: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(0);
  const [dur, setDur] = useState(durationSec);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [volume, setVolume] = useState(0.8);
  const [muted, setMuted] = useState(false);
  const [full, setFull] = useState(false);
  const [menu, setMenu] = useState(false);

  // Simulated clock when there's no real file.
  useEffect(() => {
    if (src || !playing) return;
    const t = setInterval(() => {
      setPos((p) => {
        const n = p + 0.25 * speed;
        if (n >= dur) {
          setPlaying(false);
          return dur;
        }
        return n;
      });
    }, 250);
    return () => clearInterval(t);
  }, [src, playing, speed, dur]);

  useEffect(() => {
    if (audio.current) {
      audio.current.playbackRate = speed;
      audio.current.volume = volume;
      audio.current.muted = muted;
    }
  }, [speed, volume, muted]);

  useEffect(() => {
    const on = () => setFull(document.fullscreenElement === box.current);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);

  function toggle() {
    if (src && audio.current) {
      if (audio.current.paused) void audio.current.play().catch(() => setPlaying(false));
      else audio.current.pause();
      return;
    }
    if (pos >= dur) setPos(0);
    setPlaying((p) => !p);
  }
  function seek(t: number) {
    const v = Math.max(0, Math.min(dur, t));
    if (src && audio.current) audio.current.currentTime = v;
    setPos(v);
  }

  const pct = dur ? pos / dur : 0;
  const bars = 64;
  const words = title.split(" ");
  const half = Math.ceil(words.length / 2);

  return (
    <div
      ref={box}
      className={cn("relative flex flex-col overflow-hidden rounded-xl text-white", full ? "h-full justify-center" : "aspect-[16/9.2]")}
      style={{ background: "linear-gradient(180deg,#0b1d4f 0%,#12307a 55%,#0a1a44 100%)", containerType: "inline-size" }}
      aria-label={`${title} audio player`}
    >
      <svg viewBox="0 0 400 225" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full opacity-70" aria-hidden="true">
        <path d="M0 150 60 110 110 135 170 90 230 130 290 95 350 125 400 105V225H0Z" fill="#1d4fb8" opacity="0.45" />
        {[...Array(26)].map((_, i) => {
          const x = i * 16 - 4;
          const h = 42 + ((i * 29) % 34);
          return <path key={i} d={`M${x} ${225 - h} l${h * 0.2} ${h} h-${h * 0.4}Z`} fill={i % 2 ? "#071536" : "#0b1f4f"} />;
        })}
      </svg>
      {src && (
        <audio
          ref={audio}
          src={src}
          preload="metadata"
          onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && setDur(e.currentTarget.duration)}
          onTimeUpdate={(e) => setPos(e.currentTarget.currentTime)}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
        />
      )}

      <p className="relative mt-[7%] text-center text-[6.2cqw] font-bold leading-[1.12] [text-shadow:0_2px_8px_rgba(0,0,0,.45)]">
        {words.slice(0, half).join(" ")}
        <br />
        {words.slice(half).join(" ")}
      </p>

      <div className="relative mt-auto flex items-center gap-[3cqw] px-[4cqw]">
        <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play"} className="flex h-[12cqw] w-[12cqw] flex-none items-center justify-center rounded-full border-[0.6cqw] border-white/90 bg-black/25 transition-colors hover:bg-white/15">
          {playing ? <Pause className="h-[5cqw] w-[5cqw] fill-white" /> : <Play className="ml-[0.6cqw] h-[5cqw] w-[5cqw] fill-white" />}
        </button>
        <svg
          viewBox={`0 0 ${bars * 6} 60`}
          preserveAspectRatio="none"
          className="h-[11cqw] min-w-0 flex-1 cursor-pointer"
          role="slider"
          aria-label="Waveform position"
          aria-valuemin={0}
          aria-valuemax={Math.round(dur)}
          aria-valuenow={Math.round(pos)}
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            seek(((e.clientX - r.left) / r.width) * dur);
          }}
        >
          {[...Array(bars)].map((_, i) => {
            const h = Math.round((8 + Math.abs(Math.sin(i * 1.7) * 22 + Math.sin(i * 0.45) * 18) + (i % 9 === 0 ? 10 : 0)) * 100) / 100;
            return <rect key={i} x={i * 6} y={30 - h / 2} width="3" height={h} rx="1.5" fill={i / bars <= pct ? "#ffffff" : "#8fb5ff"} opacity={i / bars <= pct ? 1 : 0.75} />;
          })}
        </svg>
      </div>

      <div className="relative mb-[3.5cqw] mt-[3cqw] flex items-center gap-[2.4cqw] px-[4cqw] text-[3.1cqw]">
        <span className="whitespace-nowrap tabular-nums">
          {clock(pos)} / {clock(dur)}
        </span>
        <input
          type="range"
          min={0}
          max={Math.max(1, Math.round(dur))}
          step={1}
          value={Math.round(pos)}
          onChange={(e) => seek(Number(e.target.value))}
          aria-label="Seek"
          className="h-1 min-w-0 flex-1 cursor-pointer accent-white"
        />
        <button type="button" onClick={() => setMuted((m) => !m)} aria-label={muted ? "Unmute" : "Mute"} className="hover:text-[#93c5fd]">
          {muted || volume === 0 ? <VolumeX className="h-[4.4cqw] w-[4.4cqw]" /> : <Volume2 className="h-[4.4cqw] w-[4.4cqw]" />}
        </button>
        <span className="relative">
          <button type="button" onClick={() => setMenu((v) => !v)} aria-label={`Settings, speed ${speed}x`} aria-expanded={menu} className="flex hover:text-[#93c5fd]">
            <Settings className="h-[4.4cqw] w-[4.4cqw]" />
          </button>
          {menu && (
            <span className="absolute bottom-full right-0 z-10 mb-2 w-40 rounded-lg bg-[#0b1433]/95 p-2 text-[12px] shadow-lg">
              <span className="block px-1 pb-1 text-white/70">Playback speed</span>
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
              <span className="block px-1 pb-1 pt-2 text-white/70">Volume</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(e) => {
                  setVolume(Number(e.target.value));
                  setMuted(false);
                }}
                aria-label="Volume"
                className="w-full accent-white"
              />
            </span>
          )}
        </span>
        <button
          type="button"
          onClick={() => (document.fullscreenElement ? document.exitFullscreen() : box.current?.requestFullscreen())}
          aria-label={full ? "Exit full screen" : "Full screen"}
          className="hover:text-[#93c5fd]"
        >
          {full ? <Minimize className="h-[4.4cqw] w-[4.4cqw]" /> : <Maximize className="h-[4.4cqw] w-[4.4cqw]" />}
        </button>
      </div>
    </div>
  );
}
