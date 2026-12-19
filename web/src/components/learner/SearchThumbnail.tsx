import type { SearchThumb } from "@/lib/data/sharedSearch";
import { Avatar } from "@/components/common/Avatar";
import { cn } from "@/lib/utils";

export function SearchThumbnail({ kind, name, className }: { kind: SearchThumb; name: string; className?: string }) {
  const box = cn("flex h-[88px] w-[108px] flex-none items-center justify-center overflow-hidden rounded-lg", className);

  switch (kind) {
    case "neural":
      return (
        <div className={cn(box, "bg-[#07123a]")}>
          <svg viewBox="0 0 108 88" className="h-full w-full" aria-hidden="true">
            <defs>
              <radialGradient id="st-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0" stopColor="#7dd3fc" stopOpacity="0.95" />
                <stop offset="0.45" stopColor="#2563eb" stopOpacity="0.5" />
                <stop offset="1" stopColor="#07123a" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width="108" height="88" fill="#081544" />
            <circle cx="54" cy="44" r="38" fill="url(#st-glow)" />
            <g stroke="#93c5fd" strokeWidth="0.7" opacity="0.8">
              {[
                [30, 30, 54, 44],
                [30, 58, 54, 44],
                [78, 30, 54, 44],
                [78, 58, 54, 44],
                [42, 18, 54, 44],
                [66, 70, 54, 44],
                [30, 30, 42, 18],
                [78, 58, 66, 70],
                [20, 44, 30, 30],
                [88, 44, 78, 58],
              ].map(([x1, y1, x2, y2], i) => (
                <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />
              ))}
            </g>
            {[
              [54, 44, 3.2],
              [30, 30, 2],
              [30, 58, 2],
              [78, 30, 2],
              [78, 58, 2],
              [42, 18, 1.6],
              [66, 70, 1.6],
              [20, 44, 1.4],
              [88, 44, 1.4],
            ].map(([cx, cy, r], i) => (
              <circle key={i} cx={cx} cy={cy} r={r} fill="#e0f2fe" />
            ))}
          </svg>
        </div>
      );
    case "chart":
      return (
        <div className={cn(box, "bg-gradient-to-br from-[#1d4ed8] to-[#0b2a8a]")}>
          <svg viewBox="0 0 108 88" className="h-14 w-16" aria-hidden="true">
            <path d="M14 70 H 94" stroke="#bfdbfe" strokeWidth="2" />
            {[
              [22, 44],
              [40, 30],
              [58, 50],
              [76, 18],
            ].map(([x, y], i) => (
              <rect key={i} x={x} y={y} width="12" height={70 - y} rx="2" fill={i === 3 ? "#7dd3fc" : "#93c5fd"} />
            ))}
            <path d="M18 52 L 46 36 L 64 46 L 90 16" stroke="#fde68a" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      );
    case "book":
      return (
        <div className={cn(box, "bg-gradient-to-br from-[#4f46e5] to-[#1e1b8f]")}>
          <svg viewBox="0 0 24 24" className="h-11 w-11 text-white" aria-hidden="true" fill="currentColor">
            <path d="M11.2 5.6 C 9 4.2 5.4 3.8 2 4.4 V 19.2 C 5.4 18.6 9 19 11.2 20.4 Z" opacity="0.95" />
            <path d="M12.8 5.6 C 15 4.2 18.6 3.8 22 4.4 V 19.2 C 18.6 18.6 15 19 12.8 20.4 Z" opacity="0.8" />
          </svg>
        </div>
      );
    case "play":
      return (
        <div className={cn(box, "bg-[#e6effd]")}>
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#1a5cff] shadow-md">
            <svg viewBox="0 0 24 24" className="ml-1 h-6 w-6 text-white" aria-hidden="true" fill="currentColor">
              <path d="M7 4.5 L 19 12 L 7 19.5 Z" />
            </svg>
          </span>
        </div>
      );
    case "python":
      return (
        <div className={cn(box, "bg-[#eef1f6]")}>
          <svg viewBox="0 0 64 64" className="h-14 w-14" aria-hidden="true">
            <path d="M31 6 C 18 6 19 12 19 12 V 19 H 32 V 21 H 13 C 13 21 6 20 6 33 C 6 46 12 45 12 45 H 17 V 38 C 17 38 17 32 23 32 H 36 C 36 32 42 32 42 26 V 13 C 42 13 43 6 31 6 Z" fill="#3a76c4" />
            <circle cx="24.5" cy="12.5" r="2.3" fill="#fff" />
            <path d="M33 58 C 46 58 45 52 45 52 V 45 H 32 V 43 H 51 C 51 43 58 44 58 31 C 58 18 52 19 52 19 H 47 V 26 C 47 26 47 32 41 32 H 28 C 28 32 22 32 22 38 V 51 C 22 51 21 58 33 58 Z" fill="#f7c948" />
            <circle cx="39.5" cy="51.5" r="2.3" fill="#fff" />
          </svg>
        </div>
      );
    case "document":
      return (
        <div className={cn(box, "bg-[#ece6fb]")}>
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#6d3ce8] shadow-md">
            <svg viewBox="0 0 24 24" className="h-7 w-7" aria-hidden="true">
              <rect x="4" y="3" width="16" height="18" rx="2.5" fill="#fff" />
              <path d="M8 9 h 8 M8 12.5 h 8 M8 16 h 5" stroke="#6d3ce8" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </span>
        </div>
      );
    case "person":
      return (
        <div className={cn(box, "bg-gradient-to-b from-[#e8eef8] to-[#d5deed]")}>
          <Avatar name={name} className="!h-16 !w-16 !text-xl ring-4 ring-white" />
        </div>
      );
    case "certificate":
      return (
        <div className={cn(box, "bg-gradient-to-br from-[#bcd6fb] to-[#8fb8f5]")}>
          <svg viewBox="0 0 108 88" className="h-full w-full" aria-hidden="true">
            <rect x="18" y="16" width="72" height="54" rx="6" fill="#1a5cff" />
            <rect x="22" y="20" width="64" height="46" rx="4" fill="#fff" />
            <path d="M34 34 h 40 M38 42 h 32 M42 50 h 24" stroke="#3b82f6" strokeWidth="3" strokeLinecap="round" />
            <path d="M30 20 h 48" stroke="#dbeafe" strokeWidth="4" />
          </svg>
        </div>
      );
  }
}
