import { mkdir, writeFile } from 'fs/promises';
import { join } from 'path';
import { probe, runTool } from './media-tools';

export const LADDER = [
  { height: 1080, videoKbps: 4500, audioKbps: 128 },
  { height: 720, videoKbps: 2500, audioKbps: 128 },
  { height: 480, videoKbps: 1200, audioKbps: 96 },
  { height: 360, videoKbps: 700, audioKbps: 96 },
  { height: 144, videoKbps: 150, audioKbps: 48 },
];

/** Rungs no larger than the source; a tiny source still gets the smallest rung. */
export function ladderFor(sourceHeight: number) {
  const rungs = LADDER.filter((r) => r.height <= sourceHeight + 8);
  return rungs.length ? rungs : [LADDER[LADDER.length - 1]];
}

const vttTime = (seconds: number) => new Date(Math.round(seconds * 1000)).toISOString().slice(11, 23);

export function spriteVtt(durationSec: number, everySec: number, columns = 10, width = 160, height = 90) {
  const count = Math.min(100, Math.max(1, Math.ceil(durationSec / everySec)));
  const cues = Array.from({ length: count }, (_, i) => {
    const from = vttTime(i * everySec);
    const to = vttTime(Math.min(durationSec, (i + 1) * everySec));
    const x = (i % columns) * width;
    const y = Math.floor(i / columns) * height;
    return `${from} --> ${to}\nsprite.jpg#xywh=${x},${y},${width},${height}`;
  });
  return `WEBVTT\n\n${cues.join('\n\n')}\n`;
}

/** Loudest sample in each of `buckets` slices of mono 16-bit audio, scaled so the peak is 1. */
export function waveformPeaks(pcm: Buffer, buckets = 1000): number[] {
  const samples = Math.floor(pcm.length / 2);
  if (!samples) return [];
  const count = Math.min(buckets, samples);
  const peaks = new Array<number>(count).fill(0);
  for (let i = 0; i < samples; i++) {
    const bucket = Math.min(count - 1, Math.floor((i * count) / samples));
    peaks[bucket] = Math.max(peaks[bucket], Math.abs(pcm.readInt16LE(i * 2)));
  }
  const top = Math.max(...peaks) || 1;
  return peaks.map((p) => Math.round((p / top) * 1000) / 1000);
}

/** §5.1 Video worker: adaptive HLS, 64 kbps AAC, thumbnail sprite and waveform peaks. */
export async function processVideo(source: string, outDir: string) {
  const info = await probe(source);
  if (!info.height || !info.durationSec) throw new Error('The file has no readable video stream');

  const hls = join(outDir, 'hls');
  const master = ['#EXTM3U', '#EXT-X-VERSION:3'];
  for (const rung of ladderFor(info.height)) {
    const dir = join(hls, String(rung.height));
    await mkdir(dir, { recursive: true });
    const width = Math.round((info.width * rung.height) / info.height / 2) * 2;
    await runTool(
      'ffmpeg',
      [
        '-y',
        '-i',
        source,
        '-map',
        '0:v:0',
        '-map',
        '0:a:0?',
        '-vf',
        `scale=${width}:${rung.height}`,
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-pix_fmt',
        'yuv420p',
        '-b:v',
        `${rung.videoKbps}k`,
        '-maxrate',
        `${Math.round(rung.videoKbps * 1.1)}k`,
        '-bufsize',
        `${rung.videoKbps * 2}k`,
        // a keyframe every 6 seconds so every rendition cuts at the same places
        '-force_key_frames',
        'expr:gte(t,n_forced*6)',
        '-sc_threshold',
        '0',
        '-c:a',
        'aac',
        '-b:a',
        `${rung.audioKbps}k`,
        '-ac',
        '2',
        '-hls_time',
        '6',
        '-hls_playlist_type',
        'vod',
        '-hls_segment_filename',
        join(dir, 'seg_%04d.ts'),
        join(dir, 'index.m3u8'),
      ],
      { timeoutMs: 6 * 3600_000 },
    );
    const bandwidth = (rung.videoKbps + rung.audioKbps) * 1100;
    master.push(
      `#EXT-X-STREAM-INF:BANDWIDTH=${bandwidth},RESOLUTION=${width}x${rung.height}`,
      `${rung.height}/index.m3u8`,
    );
  }
  await writeFile(join(hls, 'master.m3u8'), master.join('\n') + '\n');

  const every = Math.max(1, Math.ceil(info.durationSec / 100));
  await runTool('ffmpeg', [
    '-y',
    '-i',
    source,
    '-vf',
    `fps=1/${every},scale=160:90:force_original_aspect_ratio=decrease,pad=160:90:(ow-iw)/2:(oh-ih)/2,tile=10x10`,
    '-frames:v',
    '1',
    '-q:v',
    '5',
    join(outDir, 'sprite.jpg'),
  ]);
  await writeFile(join(outDir, 'thumbnails.vtt'), spriteVtt(info.durationSec, every));

  let peaks: number[] = [];
  if (info.hasAudio) {
    await runTool('ffmpeg', [
      '-y',
      '-i',
      source,
      '-vn',
      '-c:a',
      'aac',
      '-b:a',
      '64k',
      join(outDir, 'audio.m4a'),
    ]);
    const { stdout } = await runTool('ffmpeg', [
      '-i',
      source,
      '-vn',
      '-ac',
      '1',
      '-ar',
      '4000',
      '-f',
      's16le',
      '-',
    ]);
    peaks = waveformPeaks(stdout);
  }
  await writeFile(join(outDir, 'peaks.json'), JSON.stringify({ durationSec: info.durationSec, peaks }));

  return { durationSec: info.durationSec, hasAudio: info.hasAudio };
}
