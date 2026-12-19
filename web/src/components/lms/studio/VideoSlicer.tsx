"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Scissors, X } from "lucide-react";
import { useLms } from "@/lib/lmsClient";
import { HlsVideo } from "../HlsVideo";
import { clock, outline, primary, type AssetDetail } from "./types";

interface Thumb {
  from: number;
  url: string;
  x: number;
  y: number;
}

function useThumbnails(vttUrl: string | null) {
  const [thumbs, setThumbs] = useState<Thumb[]>([]);
  useEffect(() => {
    if (!vttUrl) return;
    fetch(vttUrl)
      .then((r) => r.text())
      .then((text) => {
        const found = [...text.matchAll(/(\d\d):(\d\d):(\d\d\.\d+) --> \S+\s+(\S+)#xywh=(\d+),(\d+)/g)];
        setThumbs(found.map((m) => ({ from: Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]), url: new URL(m[4], vttUrl).href, x: Number(m[5]), y: Number(m[6]) })));
      })
      .catch(() => setThumbs([]));
  }, [vttUrl]);
  return thumbs;
}

/** §5.2 logical slicing: cut markers on the waveform become segments; nothing is re-encoded. */
export function VideoSlicer({ assetId, locked, onSlices }: { assetId: string; locked: boolean; onSlices: (slices: [number, number][]) => void }) {
  const asset = useLms<AssetDetail>(`trainer/media/${assetId}`);
  const [peaks, setPeaks] = useState<number[]>([]);
  const [cuts, setCuts] = useState<number[]>([]);
  const [time, setTime] = useState(0);
  const [hover, setHover] = useState<{ x: number; at: number } | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const thumbs = useThumbnails(asset.data?.thumbnailsUrl ?? null);
  const duration = asset.data?.durationSec ?? 0;

  useEffect(() => {
    if (!asset.data?.peaksUrl) return;
    fetch(asset.data.peaksUrl)
      .then((r) => r.json())
      .then((json) => setPeaks(json.peaks))
      .catch(() => setPeaks([]));
  }, [asset.data?.peaksUrl]);

  if (asset.error) return <p role="alert" className="text-sm text-[#b42318]">{asset.error}</p>;
  if (!asset.data?.hlsUrl) return <p className="text-sm text-[#5b6786]">Loading video…</p>;

  const at = (e: MouseEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - box.left, at: ((e.clientX - box.left) / box.width) * duration };
  };
  const thumb = hover ? [...thumbs].reverse().find((t) => t.from <= hover.at) : undefined;
  const bounds = [0, ...cuts, duration];

  return (
    <div className="space-y-2">
      <HlsVideo ref={video} src={asset.data.hlsUrl} controls className="max-h-72 w-full rounded-lg bg-black" onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)} />
      <div
        className="relative h-16 cursor-pointer rounded-md bg-[#eef3fd]"
        role="slider"
        aria-label="Timeline"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(time)}
        tabIndex={0}
        onMouseMove={(e) => setHover(at(e))}
        onMouseLeave={() => setHover(null)}
        onClick={(e) => (video.current!.currentTime = at(e).at)}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") video.current!.currentTime -= 1;
          if (e.key === "ArrowRight") video.current!.currentTime += 1;
        }}
      >
        <svg viewBox={`0 0 ${Math.max(1, peaks.length)} 100`} preserveAspectRatio="none" className="h-full w-full">
          {peaks.map((p, i) => (
            <rect key={i} x={i} y={50 - p * 48} width={0.8} height={Math.max(1, p * 96)} fill="#7ea2f5" />
          ))}
        </svg>
        <span className="pointer-events-none absolute inset-y-0 w-0.5 bg-[#0d1b52]" style={{ left: `${(time / duration) * 100}%` }} />
        {cuts.map((cut) => (
          <span key={cut} className="pointer-events-none absolute inset-y-0 w-0.5 bg-[#dc2626]" style={{ left: `${(cut / duration) * 100}%` }} />
        ))}
        {hover && thumb && (
          <span
            className="pointer-events-none absolute bottom-full mb-1 h-[90px] w-[160px] -translate-x-1/2 rounded border-2 border-white shadow-lg"
            style={{ left: hover.x, backgroundImage: `url(${thumb.url})`, backgroundPosition: `-${thumb.x}px -${thumb.y}px` }}
          />
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-[#5b6786]">
          {clock(time)} / {clock(duration)}
        </span>
        <button
          type="button"
          className={outline}
          disabled={locked || time < 1 || time > duration - 1}
          onClick={() => setCuts((c) => [...new Set([...c, Math.floor(video.current!.currentTime)])].sort((a, b) => a - b))}
        >
          <Scissors className="h-4 w-4" /> Cut here
        </button>
        {cuts.map((cut) => (
          <span key={cut} className="inline-flex items-center gap-1 rounded-full bg-[#fde6e6] px-2.5 py-0.5 text-[#c62828]">
            {clock(cut)}
            <button type="button" aria-label={`Remove cut at ${clock(cut)}`} onClick={() => setCuts((c) => c.filter((x) => x !== cut))}>
              <X className="h-3.5 w-3.5" />
            </button>
          </span>
        ))}
        <button type="button" className={primary} disabled={locked} onClick={() => onSlices(bounds.slice(1).map((end, i) => [bounds[i], end]))}>
          Make {bounds.length - 1} segment{bounds.length > 2 ? "s" : ""}
        </button>
      </div>
    </div>
  );
}
