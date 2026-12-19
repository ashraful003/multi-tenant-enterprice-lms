"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type Hold = "focus" | "idle" | null;

/**
 * §4.2 B: playback stops the moment the tab is hidden or the window loses focus, and (optionally)
 * when nobody has touched anything for a while. The learner has to confirm before it goes on.
 */
export function useAttention(options: {
  playing: () => boolean;
  stop: () => void;
  requireTabFocus: boolean;
  idleSec: number | null;
  onHold: (hold: "focus" | "idle") => void;
}) {
  const [hold, setHold] = useState<Hold>(null);
  const latest = useRef(options);
  latest.current = options;
  const lastTouch = useRef(Date.now());

  useEffect(() => {
    const lose = () => {
      const { playing, stop, requireTabFocus, onHold } = latest.current;
      if (!requireTabFocus || !playing()) return;
      stop();
      setHold("focus");
      onHold("focus");
    };
    const visibility = () => document.hidden && lose();
    const touch = () => (lastTouch.current = Date.now());
    const touches = ["pointermove", "pointerdown", "keydown", "scroll", "touchstart"] as const;
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("blur", lose);
    touches.forEach((name) => window.addEventListener(name, touch, { capture: true, passive: true }));
    const timer = setInterval(() => {
      const { playing, stop, idleSec, onHold } = latest.current;
      if (!playing()) {
        lastTouch.current = Date.now();
      } else if (idleSec && Date.now() - lastTouch.current > idleSec * 1000) {
        stop();
        setHold("idle");
        onHold("idle");
      }
    }, 1000);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("blur", lose);
      touches.forEach((name) => window.removeEventListener(name, touch, { capture: true }));
      clearInterval(timer);
    };
  }, []);

  const release = useCallback(() => {
    lastTouch.current = Date.now();
    setHold(null);
  }, []);
  return { hold, release };
}

/** Player shortcuts; typing in a field is left alone. */
export function useShortcuts(keys: Record<string, () => void>) {
  const latest = useRef(keys);
  latest.current = keys;
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, select, [role=dialog]") || event.ctrlKey || event.metaKey || event.altKey) return;
      // Space on a focused button already presses it
      if (event.key === " " && target.closest("button")) return;
      const action = latest.current[event.key.length === 1 ? event.key.toLowerCase() : event.key];
      if (!action) return;
      event.preventDefault();
      action();
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, []);
}
