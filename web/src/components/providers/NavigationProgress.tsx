"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";

/*
 * Instant feedback for in-app navigation. A click on an in-app link starts a thin progress bar
 * right away and marks the link as "pending", so sidebars can highlight the destination before
 * the next screen has arrived. In development it also compiles the sidebar screens in the
 * background, so the first click on each one doesn't wait for the compiler.
 */

let pendingPath: string | null = null;
const listeners = new Set<() => void>();
function setPending(path: string | null) {
  if (pendingPath === path) return;
  pendingPath = path;
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** The path being navigated to (right after the click), otherwise the current path. */
export function useOptimisticPathname(): string {
  const pathname = usePathname();
  const pending = useSyncExternalStore(subscribe, () => pendingPath, () => null);
  return pending ?? pathname;
}

/** In-app destination path of a click, or null when the browser should handle it as usual. */
function destinationOf(event: MouseEvent): string | null {
  // runs in the capture phase, before next/link takes over the click (it always cancels the default)
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  const anchor = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
  if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return null;
  const url = new URL(anchor.href, location.href);
  if (url.origin !== location.origin || url.pathname.startsWith("/api/")) return null;
  // only a change of screen; a new ?tab= or #hash on the same screen has nothing to wait for
  return url.pathname === location.pathname ? null : url.pathname;
}

const WARMED_KEY = "proshikhon.devWarmed";

export function NavigationProgress() {
  const pathname = usePathname();
  const [progress, setProgress] = useState<number | null>(null);
  const timers = useRef<number[]>([]);
  const active = useRef(false);

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  // start on click
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const path = destinationOf(event);
      if (!path) return;
      clearTimers();
      active.current = true;
      setPending(path);
      setProgress(8);
      // ease towards 90% while the screen loads
      const steps = [[120, 30], [400, 55], [900, 72], [1800, 84], [3500, 90]] as const;
      for (const [delay, value] of steps) timers.current.push(window.setTimeout(() => setProgress((p) => (p === null ? p : Math.max(p, value))), delay));
      // never leave the bar or the pending highlight behind (e.g. a link that was cancelled)
      timers.current.push(window.setTimeout(() => setPending(null), 15000));
      timers.current.push(window.setTimeout(() => setProgress(null), 15000));
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  // finish when the new screen is in place
  useEffect(() => {
    setPending(null);
    if (!active.current) return;
    active.current = false;
    clearTimers();
    setProgress(100);
    timers.current.push(window.setTimeout(() => setProgress(null), 250));
  }, [pathname]);

  // development only: compile this screen's sidebar destinations in the background
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    let cancelled = false;
    const abort = new AbortController();
    const start = window.setTimeout(async () => {
      let warmed: string[] = [];
      try {
        warmed = JSON.parse(sessionStorage.getItem(WARMED_KEY) || "[]");
      } catch {
        warmed = [];
      }
      // only the main sidebar (marked data-app-nav), never the links inside a screen
      const links = [...document.querySelectorAll<HTMLAnchorElement>("[data-app-nav] a[href^='/']")]
        .map((a) => new URL(a.href).pathname)
        .filter((p, i, all) => all.indexOf(p) === i && p !== location.pathname && !p.startsWith("/api/") && !warmed.includes(p));
      for (const path of links) {
        if (cancelled) return;
        try {
          await fetch(path, { credentials: "same-origin", signal: abort.signal });
          warmed.push(path);
          try {
            sessionStorage.setItem(WARMED_KEY, JSON.stringify(warmed));
          } catch {
            // storage unavailable: warm-up just repeats next time
          }
        } catch {
          return;
        }
      }
    }, 1500);
    return () => {
      // the user moved on: never compete with the screen they asked for
      cancelled = true;
      abort.abort();
      window.clearTimeout(start);
    };
  }, [pathname]);

  if (progress === null) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[200] h-[3px]">
      <div
        className="h-full bg-[#1a5cff] shadow-[0_0_8px_rgba(26,92,255,0.6)] transition-[width,opacity] duration-200 ease-out"
        style={{ width: `${progress}%`, opacity: progress >= 100 ? 0 : 1 }}
      />
    </div>
  );
}
