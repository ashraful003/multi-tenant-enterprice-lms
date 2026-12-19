const time = (seconds: number) => new Date(Math.round(seconds * 1000)).toISOString().slice(11, 23);

export function sentences(script: string): string[] {
  return script
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?।])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** WebVTT for narration of known length: each sentence gets time in proportion to its length. */
export function captionsVtt(script: string, durationSec: number): string {
  const lines = sentences(script);
  const total = lines.reduce((sum, line) => sum + line.length, 0);
  let at = 0;
  const cues = lines.map((line) => {
    const from = at;
    at += (line.length / total) * durationSec;
    return `${time(from)} --> ${time(at)}\n${line}`;
  });
  return `WEBVTT\n\n${cues.join('\n\n')}\n`;
}
