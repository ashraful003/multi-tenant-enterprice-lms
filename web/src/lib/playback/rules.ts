/**
 * What the player and the lesson screens need to know about watching. The rule itself, how much of a
 * report is believed, is enforced by the API (backend/src/modules/learning-records/playback.rules.ts).
 */

/** Share of a lesson that must be watched before it counts as complete. Must match the API. */
export const REQUIRED_WATCH_PERCENT = 90;
/** How often the player reports while playing. */
export const REPORT_EVERY_SEC = 10;

/** Built-in demo lessons have no media file; their simulated video runs shorter than its label. */
const SIMULATED_VIDEO_SCALE = 0.21;

export interface TimedLesson {
  kind: string;
  minutes: number;
  media?: { fileId?: string; durationSec?: number };
}

export const isWatchLesson = (lesson: { kind: string }) => lesson.kind === "video" || lesson.kind === "audio";

/** The length a lesson is held to. The web server sends it to the API and the player uses the same number. */
export function lessonDurationSec(lesson: TimedLesson) {
  const labelled = lesson.minutes * 60;
  let seconds = labelled;
  if (lesson.media?.fileId) seconds = lesson.media.durationSec || labelled;
  else if (lesson.kind === "video") seconds = labelled * SIMULATED_VIDEO_SCALE;
  return Math.max(1, Math.round(seconds));
}

export const requiredSec = (durationSec: number) => Math.ceil((durationSec * REQUIRED_WATCH_PERCENT) / 100);
