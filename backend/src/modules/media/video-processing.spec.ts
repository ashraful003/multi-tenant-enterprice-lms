import { ladderFor, spriteVtt, waveformPeaks } from './video-processing';

describe('video processing helpers', () => {
  it('never upscales, but always produces one rendition', () => {
    expect(ladderFor(1080).map((r) => r.height)).toEqual([1080, 720, 480, 360, 144]);
    expect(ladderFor(480).map((r) => r.height)).toEqual([480, 360, 144]);
    expect(ladderFor(90).map((r) => r.height)).toEqual([144]);
  });

  it('writes sprite cues that walk the grid', () => {
    const vtt = spriteVtt(25, 2);
    expect(vtt).toContain('00:00:00.000 --> 00:00:02.000\nsprite.jpg#xywh=0,0,160,90');
    expect(vtt).toContain('sprite.jpg#xywh=0,90,160,90'); // 11th thumbnail starts row two
    expect(vtt).toContain('00:00:24.000 --> 00:00:25.000');
  });

  it('normalises waveform peaks', () => {
    const pcm = Buffer.alloc(8);
    [100, -200, 50, 25].forEach((v, i) => pcm.writeInt16LE(v, i * 2));
    expect(waveformPeaks(pcm, 2)).toEqual([1, 0.25]);
    expect(waveformPeaks(Buffer.alloc(0))).toEqual([]);
  });
});
