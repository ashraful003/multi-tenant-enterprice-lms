import type { MediaKind } from "@/lib/data/mediaFiles";
import { cn } from "@/lib/utils";

export function FileBadge({ kind, size = "md" }: { kind: MediaKind; size?: "md" | "lg" }) {
  const box = cn("flex flex-none items-center justify-center rounded-md", size === "lg" ? "h-[60px] w-[60px] rounded-lg" : "h-10 w-10");
  const glyph = size === "lg" ? "h-8 w-8" : "h-6 w-6";

  switch (kind) {
    case "pdf":
      return (
        <span className={cn(box, "bg-[#fdeaea] ring-1 ring-[#f8d4d4]")}>
          <svg viewBox="0 0 24 24" className={glyph} aria-hidden="true" fill="none" stroke="#e02424" strokeWidth="1.7" strokeLinejoin="round">
            <path d="M5 19.5 C 8.5 15.5 10.5 10.5 11.3 5.2 C 11.6 3.6 12.9 3.6 13 5.2 C 13.3 9 15.4 12.8 19.4 14.4 C 20.8 15 20.4 16.3 19 16.1 C 14.6 15.4 9.8 16.4 6.2 19.3 C 5 20.2 4.2 19.9 5 19.5 Z" />
          </svg>
        </span>
      );
    case "slides":
      return (
        <span className={cn(box, "bg-[#2f6df0]")}>
          <svg viewBox="0 0 24 24" className={glyph} aria-hidden="true">
            <path d="M6 3 h 9 l 4 4 v 13 a 1 1 0 0 1 -1 1 H 6 a 1 1 0 0 1 -1 -1 V 4 a 1 1 0 0 1 1 -1 Z" fill="#fff" />
            <path d="M8 16 l 3 -3 l 2 2 l 3 -4" stroke="#2f6df0" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      );
    case "video":
      return (
        <span className={cn(box, "bg-[#7c3aed]")}>
          <svg viewBox="0 0 24 24" className={glyph} aria-hidden="true">
            <rect x="3.5" y="4.5" width="17" height="15" rx="3" fill="#fff" />
            <path d="M10 9 L 15.5 12 L 10 15 Z" fill="#7c3aed" />
          </svg>
        </span>
      );
    case "audio":
      return (
        <span className={cn(box, "bg-[#f59e0b]")}>
          <svg viewBox="0 0 24 24" className={glyph} aria-hidden="true" fill="#fff">
            <path d="M9 17.5 V 6 l 10 -2 v 11.5" stroke="#fff" strokeWidth="1.8" fill="none" />
            <circle cx="7" cy="17.5" r="2.5" />
            <circle cx="17" cy="15.5" r="2.5" />
          </svg>
        </span>
      );
    case "spreadsheet":
      return (
        <span className={cn(box, "bg-[#16a34a]")}>
          <svg viewBox="0 0 24 24" className={glyph} aria-hidden="true">
            <rect x="4" y="4" width="16" height="16" rx="2" fill="#fff" />
            <path d="M4 10 h 16 M4 15 h 16 M10 4 v 16" stroke="#16a34a" strokeWidth="1.5" />
          </svg>
        </span>
      );
    case "notebook":
      return (
        <span className={cn(box, "bg-[#f97316]")}>
          <svg viewBox="0 0 24 24" className={glyph} aria-hidden="true" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 8 L 5 12 L 9 16 M15 8 L 19 12 L 15 16" />
          </svg>
        </span>
      );
    case "image":
      return (
        <span className={cn(box, "bg-[#0891b2]")}>
          <svg viewBox="0 0 24 24" className={glyph} aria-hidden="true">
            <rect x="3.5" y="5" width="17" height="14" rx="2" fill="#fff" />
            <path d="M5.5 17 L 10 12 L 13 15 L 15.5 12.5 L 18.5 17 Z" fill="#0891b2" />
            <circle cx="15.5" cy="9" r="1.6" fill="#0891b2" />
          </svg>
        </span>
      );
  }
}
