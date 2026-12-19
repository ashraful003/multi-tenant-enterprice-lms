"use client";

import { AlertTriangle, Loader2 } from "lucide-react";
import type { LoadStatus } from "@/lib/usePlatformCollection";

/** Placeholder shown while a Platform Admin screen loads its data from the local server. */
export function PlatformDataState({ status, onRetry }: { status: LoadStatus; onRetry?: () => void }) {
  if (status === "error") {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 rounded-2xl border border-rose-100 bg-white p-8 text-center">
        <AlertTriangle className="h-8 w-8 text-rose-500" />
        <p className="text-sm font-semibold text-[#0f1b3d]">Could not load data from the local server.</p>
        <p className="text-xs text-slate-500">Make sure the dev server is running, then try again.</p>
        <button
          type="button"
          onClick={() => (onRetry ? onRetry() : window.location.reload())}
          className="rounded-lg bg-[#1a5cff] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1450e6]"
        >
          Retry
        </button>
      </div>
    );
  }
  return (
    <div className="flex min-h-[50vh] items-center justify-center gap-2.5 text-sm font-medium text-slate-500">
      <Loader2 className="h-5 w-5 animate-spin text-[#1a5cff]" />
      Loading data from the local server…
    </div>
  );
}
