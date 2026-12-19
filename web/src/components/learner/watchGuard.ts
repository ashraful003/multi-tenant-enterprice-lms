"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { REPORT_EVERY_SEC, requiredSec } from "@/lib/playback/rules";

const NO_SKIPPING = "Fast-forwarding is off until you've watched this part.";
const FOCUS_LOST = "Paused because this window lost focus.";
const ELSEWHERE = "This lesson is playing in another tab or device.";
const NOT_SAVING = "Your watch time isn't being saved. Check your connection.";
const WENT_BACK = "Some watch time wasn't saved, so playback went back to where it was.";
/** If the server is this far behind the player, go back to what was saved. */
const RESYNC_SEC = 15;

interface Controls {
  pause: () => void;
  seek: (seconds: number) => void;
}

interface PlaybackReply {
  sessionId: string;
  watchedSec: number;
  completed: boolean;
  moduleComplete: boolean;
}

async function send(body: Record<string, unknown>): Promise<PlaybackReply> {
  // keepalive lets the last report out while the page is closing
  const res = await fetch("/api/learner/playback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), keepalive: true });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw Object.assign(new Error(json?.error ?? "Couldn't save your watch time."), { code: json?.code as string | undefined });
  return json as PlaybackReply;
}

export interface WatchGuardOptions {
  courseId: string;
  moduleId: string;
  lessonId: string;
  durationSec: number;
  /** Verified watch time when the page loaded */
  savedSec: number;
  /** A completed lesson can be reviewed freely */
  completed: boolean;
  onCompleted: () => void;
}

/**
 * Keeps one lesson's playback honest in the browser: no seeking past what was watched, pause when
 * the window loses focus, and a position report every few seconds. The server has the final say on
 * what counts; this only stops the player getting ahead of it.
 */
export function useWatchGuard({ courseId, moduleId, lessonId, durationSec, savedSec, completed, onCompleted }: WatchGuardOptions) {
  const [watchedSec, setWatchedSec] = useState(savedSec);
  const [playing, setPlaying] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const state = useRef({ session: null as Promise<string> | null, saved: savedSec, reached: savedSec, position: 0, completed, playing: false, moduleDone: false, queue: Promise.resolve() });
  state.current.completed = completed;
  const controls = useRef<Controls | null>(null);
  const completedHandler = useRef(onCompleted);
  completedHandler.current = onCompleted;

  const report = useCallback(() => {
    const s = state.current;
    const position = s.position; // read now, before a seek moves it
    const session = s.session;
    s.queue = s.queue.then(async () => {
      if (s.completed || !session || position <= s.saved) return;
      try {
        const reply = await send({ action: "report", sessionId: await session, position });
        s.saved = reply.watchedSec;
        setWatchedSec(reply.watchedSec);
        setNotice((n) => (n === NOT_SAVING ? null : n));
        if (reply.completed) {
          s.completed = true;
          s.moduleDone = reply.moduleComplete;
          completedHandler.current();
        } else if (position - reply.watchedSec > RESYNC_SEC) {
          s.reached = reply.watchedSec;
          controls.current?.seek(reply.watchedSec);
          setNotice(WENT_BACK);
        }
      } catch (e) {
        if ((e as { code?: string }).code === "PLAYBACK_ACTIVE_ELSEWHERE") {
          s.session = null;
          controls.current?.pause();
          setNotice(ELSEWHERE);
        } else setNotice(NOT_SAVING);
      }
    });
    return s.queue;
  }, []);

  const setPlayback = useCallback(
    (on: boolean) => {
      const s = state.current;
      if (on === s.playing) return;
      s.playing = on;
      setPlaying(on);
      if (!on) {
        void report();
        return;
      }
      setNotice(null);
      if (s.completed || s.session) return;
      // opening a player takes over from any other tab or device
      s.session = send({ action: "start", courseId, moduleId, lessonId }).then((reply) => {
        s.saved = reply.watchedSec;
        return reply.sessionId;
      });
      s.session.catch(() => {
        s.session = null;
        setNotice(NOT_SAVING);
      });
    },
    [courseId, moduleId, lessonId, report],
  );

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => void report(), REPORT_EVERY_SEC * 1000);
    return () => clearInterval(timer);
  }, [playing, report]);

  useEffect(() => {
    const lose = () => {
      const s = state.current;
      if (!s.playing || s.completed) return;
      controls.current?.pause();
      setNotice(FOCUS_LOST);
    };
    const onVisibility = () => {
      if (document.hidden) lose();
    };
    window.addEventListener("blur", lose);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("blur", lose);
      document.removeEventListener("visibilitychange", onVisibility);
      void report(); // leaving the lesson
    };
  }, [report]);

  /** Furthest point the learner may seek to right now. */
  const seekLimit = useCallback(() => {
    const s = state.current;
    return s.completed ? Number.POSITIVE_INFINITY : Math.max(s.reached, s.saved);
  }, []);

  const allowSeek = useCallback(
    (target: number) => {
      const limit = seekLimit();
      if (target <= limit + 0.5) return target;
      setNotice(NO_SKIPPING);
      return limit;
    },
    [seekLimit],
  );

  /** Call with every new position that playback itself produces. */
  const advance = useCallback((position: number) => {
    const s = state.current;
    s.position = position;
    s.reached = Math.max(s.reached, position);
  }, []);

  const attach = useCallback((c: Controls) => {
    controls.current = c;
  }, []);

  /** Final report when playback ends. Resolves true if this visit completed the module. */
  const finish = useCallback(async () => {
    const s = state.current;
    await report();
    if (!s.completed && s.position > s.saved + 0.5) {
      await new Promise((r) => setTimeout(r, 2000));
      await report();
    }
    // at the end but still short of the mark: something went unsaved, so go back to what counted
    if (!s.completed && s.saved < requiredSec(durationSec)) {
      s.reached = s.saved;
      controls.current?.seek(s.saved);
      setNotice(WENT_BACK);
    }
    const moduleDone = s.moduleDone;
    s.moduleDone = false; // announce it once, not again on a replay
    return moduleDone;
  }, [report, durationSec]);

  const resumeAt = completed || savedSec >= durationSec - 1 ? 0 : savedSec;

  return { completed, watchedSec, durationSec, resumeAt, notice, setPlayback, advance, allowSeek, seekLimit, attach, report, finish };
}

export type WatchGuard = ReturnType<typeof useWatchGuard>;
