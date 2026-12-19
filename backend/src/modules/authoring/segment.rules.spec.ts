import { segmentSchema } from './authoring.dto';
import { planSegments } from './segment.rules';

const video = {
  id: '11111111-1111-1111-1111-111111111111',
  assetType: 'VIDEO',
  processingStatus: 'READY',
  totalDurationSec: 600,
  pageCount: 0,
};
const doc = {
  id: '22222222-2222-2222-2222-222222222222',
  assetType: 'PDF',
  processingStatus: 'READY',
  totalDurationSec: 0,
  pageCount: 4,
};
const slides = [1, 2, 3, 4].map((pageNumber) => ({ mediaAssetId: doc.id, pageNumber, audioDurationSec: 10 }));
const make = (extra: object) => segmentSchema.parse({ mediaAssetId: video.id, title: 'S', ...extra });

describe('segment planning', () => {
  it('slices video without re-encoding and times documents by their narration', () => {
    const { errors, planned } = planSegments(
      [
        make({ startSec: 0, endSec: 270 }),
        make({ mediaAssetId: doc.id, slideStartPage: 1, slideEndPage: 3 }),
      ],
      [video, doc],
      slides,
    );
    expect(errors).toEqual([]);
    expect(planned.map((p) => [p.segmentType, p.effectiveDurationSec])).toEqual([
      ['VIDEO_SLICE', 270],
      ['DOC_SLIDE_GROUP', 30],
    ]);
  });

  it('rejects out-of-range slices, shared pages and a dwell time below the narration', () => {
    const { errors } = planSegments(
      [
        make({ startSec: 500, endSec: 700 }),
        make({ mediaAssetId: doc.id, slideStartPage: 1, slideEndPage: 2, minDwellOverrideSec: 5 }),
        make({ mediaAssetId: doc.id, slideStartPage: 2, slideEndPage: 4 }),
      ],
      [video, doc],
      slides,
    );
    expect(errors).toHaveLength(3);
    expect(errors[0]).toContain('600 second video');
    expect(errors[1]).toContain('cannot be shorter');
    expect(errors[2]).toContain('page 2 is already');
  });
});
