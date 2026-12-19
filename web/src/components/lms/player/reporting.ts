"use client";

import { useCallback, useEffect, useRef } from "react";
import { lms, type LmsError } from "@/lib/lmsClient";
import type { Answer, Beat } from "./types";

/**
 * §4.2 D / §8.4: what was played is reported every 10 s and on every pause or change. Reports that
 * cannot be sent wait in IndexedDB and go out, in order and with their own numbers, on reconnect.
 */
const STORE = "beats";

function database() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("proshikhon-player", 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function keep(segmentId: string, beats: Beat[]) {
  try {
    const store = (await database()).transaction(STORE, "readwrite").objectStore(STORE);
    if (beats.length) store.put(beats, segmentId);
    else store.delete(segmentId);
  } catch {
    // private windows may refuse storage; the in-memory queue still works
  }
}

async function kept(segmentId: string): Promise<Beat[]> {
  try {
    const store = (await database()).transaction(STORE, "readonly").objectStore(STORE);
    return await new Promise((resolve) => {
      const request = store.get(segmentId);
      request.onsuccess = () => resolve(request.result ?? []);
      request.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

// signed out counts too: the reports wait until the learner is back
const unreachable = (error: LmsError) => [0, 401, 429].includes(error.status) || error.status >= 500;
/** The server credits at most 120 s at once, so playback stops before more than that is waiting. */
const MAX_WAITING_SEC = 100;
const post = (segmentId: string, beat: Beat) =>
  lms<Answer>(`learner/segments/${segmentId}/heartbeat`, { body: beat, keepalive: true });

/** Sends what an earlier visit could not, before a new play session replaces the one it belongs to. */
export async function sendKept(segmentId: string) {
  for (const beat of await kept(segmentId)) {
    try {
      await post(segmentId, beat);
    } catch (error) {
      if (unreachable(error as LmsError)) return;
    }
  }
  await keep(segmentId, []);
}

interface Handlers {
  onAnswer: (answer: Answer) => void;
  onElsewhere: () => void;
  onBacklog: () => void;
}

export interface Extra {
  playbackRate: number;
  slidePage?: number;
  scrolledToEnd?: boolean;
}

export function useReporter(segmentId: string, playSessionId: string, handlers: Handlers) {
  const queue = useRef<Beat[]>([]);
  const sending = useRef(false);
  const seq = useRef(0);
  const range = useRef<{ from: number; to: number } | null>(null);
  const extra = useRef<Extra>({ playbackRate: 1 });
  const retry = useRef<ReturnType<typeof setTimeout>>();
  const latest = useRef(handlers);
  latest.current = handlers;

  const pump = useCallback(async () => {
    if (sending.current) return;
    sending.current = true;
    clearTimeout(retry.current);
    while (queue.current.length) {
      try {
        const answer = await post(segmentId, queue.current[0]);
        queue.current.shift();
        latest.current.onAnswer(answer);
      } catch (error) {
        const failure = error as LmsError;
        if (unreachable(failure)) {
          retry.current = setTimeout(() => pump(), 5000);
          if (queue.current.reduce((sum, b) => sum + b.rangeEnd - b.rangeStart, 0) > MAX_WAITING_SEC) latest.current.onBacklog();
          break;
        }
        queue.current.shift();
        if (failure.code === "PLAYBACK_ACTIVE_ELSEWHERE") {
          queue.current = [];
          latest.current.onElsewhere();
        }
      }
    }
    await keep(segmentId, queue.current);
    sending.current = false;
  }, [segmentId]);

  /** Reports the stretch played since the last report (or, with nothing played, the page state). */
  const flush = useCallback(
    (state?: Partial<Extra>, visible = true) => {
      extra.current = { ...extra.current, ...state };
      const current = range.current;
      if (!current) return;
      if (current.to - current.from < 0.05 && !state?.scrolledToEnd) return;
      queue.current.push({
        playSessionId,
        seq: ++seq.current,
        rangeStart: Math.round(current.from * 100) / 100,
        rangeEnd: Math.round(current.to * 100) / 100,
        isTabVisible: visible,
        ...extra.current,
      });
      range.current = { from: current.to, to: current.to };
      keep(segmentId, queue.current);
      pump();
    },
    [playSessionId, segmentId, pump],
  );

  /** Follows the playhead; a jump closes the stretch that was playing and starts another. */
  const track = useCallback(
    (position: number) => {
      const current = range.current;
      if (current && position >= current.to - 0.3 && position - current.to <= 1.5) {
        current.to = Math.max(current.to, position);
        return;
      }
      flush();
      range.current = { from: position, to: position };
    },
    [flush],
  );

  /** Closes the current stretch and starts again at `position` (a seek or a new slide). */
  const restart = useCallback(
    (position: number, state?: Partial<Extra>) => {
      flush();
      extra.current = { ...extra.current, ...state };
      range.current = { from: position, to: position };
    },
    [flush],
  );

  useEffect(() => {
    const online = () => pump();
    const leaving = () => flush();
    window.addEventListener("online", online);
    window.addEventListener("pagehide", leaving);
    return () => {
      window.removeEventListener("online", online);
      window.removeEventListener("pagehide", leaving);
      flush();
      clearTimeout(retry.current);
    };
  }, [pump, flush]);

  return { track, flush, restart };
}

export function logEvent(segmentId: string, playSessionId: string, type: string, detail: { positionSec?: number; attemptedRate?: number } = {}) {
  lms(`learner/segments/${segmentId}/events`, {
    body: { playSessionId, type, clientTs: new Date().toISOString(), ...detail },
    keepalive: true,
  }).catch(() => undefined);
}
