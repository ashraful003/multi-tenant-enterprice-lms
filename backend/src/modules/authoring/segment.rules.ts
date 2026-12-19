import type { SegmentDto } from './authoring.dto';

export interface AssetShape {
  id: string;
  assetType: string;
  processingStatus: string;
  totalDurationSec: number;
  pageCount: number;
}

export interface SlideShape {
  mediaAssetId: string;
  pageNumber: number;
  audioDurationSec: number;
}

const round = (value: number) => Math.round(value * 100) / 100;

/**
 * §5.2: checks one module's segment list and works out each segment's length. Video segments are
 * logical slices of the asset; document segments are page groups timed by their narration.
 */
export function planSegments(segments: SegmentDto[], assets: AssetShape[], slides: SlideShape[]) {
  const errors: string[] = [];
  const taken = new Set<string>();

  const planned = segments.map((segment, index) => {
    const label = `Segment ${index + 1} ("${segment.title}")`;
    const asset = assets.find((a) => a.id === segment.mediaAssetId);
    if (!asset || asset.processingStatus !== 'READY') {
      errors.push(`${label}: the file is not ready`);
      return null;
    }

    if (asset.assetType === 'VIDEO') {
      const start = segment.startSec ?? 0;
      const end = segment.endSec ?? asset.totalDurationSec;
      if (end <= start || end > asset.totalDurationSec + 0.5) {
        errors.push(
          `${label}: choose a start and end inside the ${Math.floor(asset.totalDurationSec)} second video`,
        );
        return null;
      }
      const clampedEnd = Math.min(end, asset.totalDurationSec);
      return {
        ...segment,
        segmentType: 'VIDEO_SLICE' as const,
        startSec: start,
        endSec: clampedEnd,
        slideStartPage: null,
        slideEndPage: null,
        minDwellOverrideSec: null,
        effectiveDurationSec: round(clampedEnd - start),
      };
    }

    const from = segment.slideStartPage ?? 1;
    const to = segment.slideEndPage ?? asset.pageCount;
    if (from > to || to > asset.pageCount) {
      errors.push(`${label}: choose pages between 1 and ${asset.pageCount}`);
      return null;
    }
    for (let page = from; page <= to; page++) {
      const key = `${asset.id}:${page}`;
      if (taken.has(key)) errors.push(`${label}: page ${page} is already in another segment`);
      taken.add(key);
    }
    const audio = slides
      .filter((s) => s.mediaAssetId === asset.id && s.pageNumber >= from && s.pageNumber <= to)
      .reduce((sum, s) => sum + s.audioDurationSec, 0);
    const override = segment.minDwellOverrideSec ?? null;
    if (override !== null && override < audio) {
      errors.push(`${label}: the minimum time cannot be shorter than its narration (${Math.ceil(audio)} s)`);
    }
    return {
      ...segment,
      segmentType: 'DOC_SLIDE_GROUP' as const,
      startSec: 0,
      endSec: 0,
      slideStartPage: from,
      slideEndPage: to,
      minDwellOverrideSec: override,
      effectiveDurationSec: round(Math.max(audio, override ?? 0)),
    };
  });

  return { errors, planned: planned.filter((p): p is NonNullable<typeof p> => p !== null) };
}
