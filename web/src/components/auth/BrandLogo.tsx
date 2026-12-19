import Link from "next/link";
import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 52" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="bm-top" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#38bdf8" />
          <stop offset="1" stopColor="#2563eb" />
        </linearGradient>
        <linearGradient id="bm-left" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d4ed8" />
          <stop offset="1" stopColor="#1e3a8a" />
        </linearGradient>
        <linearGradient id="bm-right" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7c3aed" />
          <stop offset="1" stopColor="#4338ca" />
        </linearGradient>
      </defs>
      <path d="M24 2 L45 14 L24 26 L3 14 Z" fill="url(#bm-top)" />
      <path d="M3 14 L24 26 L24 50 L3 38 Z" fill="url(#bm-left)" />
      <path d="M45 14 L24 26 L24 50 L45 38 Z" fill="url(#bm-right)" />
      <path d="M31 22 A 9 9 0 1 0 32 31" stroke="#fff" strokeWidth="3.4" fill="none" strokeLinecap="round" />
      <circle cx="24" cy="27" r="3" fill="#fff" />
    </svg>
  );
}

export function BrandLogo({ className, href = "/", compact }: { className?: string; href?: string; compact?: boolean }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2", className)}>
      <BrandMark className={cn("flex-none", compact ? "h-9 w-9" : "h-10 w-10 sm:h-11 sm:w-11")} />
      <span className="leading-none">
        <span className={cn("block font-bold tracking-tight text-brand-600", compact ? "text-[21px]" : "text-[22px] sm:text-2xl")}>
          Proshikhon
        </span>
        <span className={cn("mt-0.5 block font-bold text-ink-900", compact ? "text-[10px]" : "text-[11px] sm:text-xs")}>
          Learn<span className="text-brand-600">•</span>Grow<span className="text-brand-600">•</span>Perform
        </span>
      </span>
    </Link>
  );
}
