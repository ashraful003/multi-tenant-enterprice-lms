import { probe, runTool } from './media-tools';

const ENCODE = [
  '-af',
  'loudnorm=I=-16:TP=-1.5:LRA=11',
  '-ar',
  '44100',
  '-ac',
  '1',
  '-c:a',
  'libmp3lame',
  '-b:a',
  '96k',
];

/**
 * Trims (optional), loudness-normalises and encodes narration to MP3, returning its exact length.
 * `-ss/-to` come after `-i` so browser recordings without a seek index still cut accurately.
 */
export async function encodeNarration(
  source: string,
  target: string,
  trim: { start?: number; end?: number } = {},
) {
  const args = ['-y', '-i', source, '-vn'];
  if (trim.start) args.push('-ss', trim.start.toFixed(3));
  if (trim.end) args.push('-to', trim.end.toFixed(3));
  await runTool('ffmpeg', [...args, ...ENCODE, target]);
  const { durationSec } = await probe(target);
  if (durationSec < 0.3) throw new Error('The recording is too short');
  return Math.round(durationSec * 100) / 100;
}
