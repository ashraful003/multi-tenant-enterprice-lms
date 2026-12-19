export interface SegmentDraft {
  id?: string;
  mediaAssetId: string;
  title: string;
  startSec?: number;
  endSec?: number;
  slideStartPage?: number;
  slideEndPage?: number;
  minDwellOverrideSec?: number | null;
  minWatchPct: number;
  maxPlaybackRate: number;
  requireTabFocus: boolean;
  allowSeekAfterComplete: boolean;
  isSequential: boolean;
}

export interface AssetSummary {
  id: string;
  filename: string;
  type: "VIDEO" | "PDF" | "DOCX" | "PPTX";
  status: "UPLOADING" | "QUEUED" | "PROCESSING" | "READY" | "FAILED";
  error: string | null;
  durationSec: number;
  pageCount: number;
}

export interface Slide {
  id: string;
  pageNumber: number;
  imageUrl: string;
  narrationScript: string | null;
  voiceoverMode: string | null;
  audioUrl: string | null;
  audioDurationSec: number;
}

export interface AssetDetail extends AssetSummary {
  hlsUrl: string | null;
  peaksUrl: string | null;
  thumbnailsUrl: string | null;
  slides: Slide[];
}

export const newSegment = (mediaAssetId: string, title: string, extra: Partial<SegmentDraft> = {}): SegmentDraft => ({
  mediaAssetId,
  title,
  minWatchPct: 90,
  maxPlaybackRate: 1,
  requireTabFocus: true,
  allowSeekAfterComplete: true,
  isSequential: true,
  ...extra,
});

export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

export const field = "h-9 rounded-md border border-[#cfd9ee] bg-white px-2.5 text-sm text-[#0d1b52] disabled:bg-[#f2f4f9]";
export const primary = "inline-flex h-9 items-center gap-2 rounded-md bg-[#1a5cff] px-3.5 text-sm font-semibold text-white hover:bg-[#1450e6] disabled:opacity-60";
export const outline = "inline-flex h-9 items-center gap-2 rounded-md border border-[#1a5cff] bg-white px-3.5 text-sm font-medium text-[#1a3fb8] hover:bg-[#eef3ff] disabled:opacity-50";
