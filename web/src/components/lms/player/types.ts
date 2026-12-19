export type Range = [number, number];

export interface SegmentView {
  id: string;
  title: string;
  learningObjective: string | null;
  type: "video_slice" | "doc_slide_group";
  durationSec: number;
  locked: boolean;
  status: string;
  coveragePct: number;
  quiz: { id: string; title: string; blocking: boolean } | null;
  rewatchRequired?: boolean;
}

export interface CourseView {
  course: { id: string; title: string; summary: string | null; passingScore: number };
  enrollment: { id: string; status: string; progressPct: number; isMandatory: boolean; dueAt: string | null; isRecertification: boolean };
  modules: {
    id: string;
    title: string;
    lessonCount: number;
    finalQuiz: { id: string; title: string; unlocked: boolean } | null;
    segments: SegmentView[];
  }[];
  resumeSegmentId: string | null;
}

export interface SlideMedia {
  page: number;
  offsetSec: number;
  spanSec: number;
  audioDurationSec: number;
  imageUrl: string;
  audioUrl: string;
  captionsUrl: string | null;
  transcript: string;
}

export interface PlaySession {
  playSessionId: string;
  segment: {
    id: string;
    courseId: string;
    title: string;
    learningObjective: string | null;
    durationSec: number;
    minWatchPct: number;
    maxPlaybackRate: number;
    requireTabFocus: boolean;
    allowSeekAfterComplete: boolean;
    idleCheckIntervalSec: number | null;
    quizId: string | null;
  };
  progress: {
    status: string;
    maxWatchedSec: number;
    lastPositionSec: number;
    lastSlidePage: number | null;
    coveragePct: number;
    watchedRanges: Range[];
    scrolledPages: number[];
    firstCompletedAt: string | null;
  };
  media: { kind: "video"; hlsUrl: string; startSec: number; endSec: number } | { kind: "slides"; slides: SlideMedia[] };
}

export interface Answer {
  segmentId: string;
  status: string;
  maxWatchedSec: number;
  uniqueWatchedSec: number;
  coveragePct: number;
  watchedRanges: Range[];
  quizUnlocked: boolean;
  nextSegmentUnlocked: boolean;
  reason: string | null;
  slides?: { page: number; coveragePct: number; complete: boolean }[];
}

export interface Beat {
  playSessionId: string;
  seq: number;
  rangeStart: number;
  rangeEnd: number;
  playbackRate: number;
  isTabVisible: boolean;
  slidePage?: number;
  scrolledToEnd?: boolean;
}

export const DONE = ["completed", "completed_pending_final_review"];

export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
