"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LIVE_SYNC_MS, onLiveSync } from "@/lib/liveSync";

/**
 * Server-rendered screens show records that other accounts change too (a learner's submission,
 * an Organization Admin's edit of a course, …). Re-render them with the newest data when the tab
 * comes back into view and regularly while it is visible. Client state (open panels, typed text)
 * is kept by `router.refresh()`.
 */
const SKIP = [
  // these pages record "seen" while rendering, or run a timer
  /\/modules\/[^/]+\/complete$/,
  /\/assignment\/submitted$/,
  /\/quiz(\/|$)/,
  /\/quizzes\//,
  /^\/learn\/training\//,
];

export function LiveRefresh({ intervalMs = LIVE_SYNC_MS }: { intervalMs?: number }) {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (SKIP.some((re) => re.test(pathname))) return;
    return onLiveSync(() => router.refresh(), intervalMs);
  }, [router, pathname, intervalMs]);

  return null;
}
