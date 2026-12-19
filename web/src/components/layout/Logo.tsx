import Link from "next/link";
import { cn } from "@/lib/utils";

export function ProshikhonCapMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("h-9 w-9 flex-none", className)} aria-hidden="true">
      <defs>
        <linearGradient id="pk-cap-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3b82f6" />
          <stop offset="55%" stopColor="#1d4ed8" />
          <stop offset="100%" stopColor="#1e3a8a" />
        </linearGradient>
        <linearGradient id="pk-cap-facet" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M20 2.5 L35 10.5 V26.5 L20 37.5 L5 26.5 V10.5 Z"
        fill="url(#pk-cap-bg)"
      />
      <path
        d="M20 2.5 L35 10.5 L20 19.5 L5 10.5 Z"
        fill="url(#pk-cap-facet)"
      />
      {/* Graduation cap */}
      <path
        d="M20 11 L31 16.2 L20 21.4 L9 16.2 Z"
        fill="#ffffff"
      />
      <path
        d="M13.5 19.3 V24.2 C13.5 26.2 16.4 27.8 20 27.8 C23.6 27.8 26.5 26.2 26.5 24.2 V19.3 L20 22.5 Z"
        fill="#dbeafe"
      />
      <path
        d="M29.2 17.2 V23.5"
        stroke="#93c5fd"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="29.2" cy="24.2" r="1.3" fill="#60a5fa" />
    </svg>
  );
}

export function Logo({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <Link href="/" className={cn("inline-flex items-center gap-2.5", className)}>
      <ProshikhonCapMark className={compact ? "h-8 w-8" : "h-9 w-9"} />
      <span className="leading-none">
        <span className={cn("block font-extrabold tracking-tight text-[#0f1b3d]", compact ? "text-base" : "text-[19px]")}>
          Proshikhon
        </span>
        <span className="mt-1 block whitespace-nowrap text-[9.5px] font-bold uppercase tracking-[0.12em] text-[#2563eb]">
          Learn &middot; Grow &middot; Perform
        </span>
      </span>
    </Link>
  );
}
