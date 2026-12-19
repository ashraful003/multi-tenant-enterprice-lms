import { cn } from "@/lib/utils";
import { studioFileHref } from "@/lib/studio/format";
import type { StudioCourse } from "@/lib/studio/types";
import { StudioCover } from "./art";

const CODE = [
  [18, "#c084fc", 34],
  [24, "#60a5fa", 52],
  [24, "#34d399", 40],
  [30, "#fbbf24", 28],
  [30, "#60a5fa", 46],
  [24, "#f472b6", 36],
  [18, "#a5b4fc", 22],
  [24, "#34d399", 50],
  [30, "#60a5fa", 30],
  [24, "#fbbf24", 42],
] as const;

/** Dark "developer desk" picture: a laptop with coloured code and glowing floating icons (design thumbnail). */
export function CodeThumb({ caption, sub, className }: { caption?: string; sub?: string; className?: string }) {
  return (
    <div role="img" aria-label={caption ? `${caption} thumbnail` : "Course thumbnail"} className={cn("relative overflow-hidden text-white", className)} style={{ background: "radial-gradient(120% 110% at 30% 20%, #16244d 0%, #0a1330 55%, #050a1c 100%)", containerType: "inline-size" }}>
      <svg viewBox="0 0 320 170" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <radialGradient id="ct-glow" cx="0.6" cy="0.35" r="0.6">
            <stop offset="0" stopColor="#3b82f6" stopOpacity="0.35" />
            <stop offset="1" stopColor="#3b82f6" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="ct-screen" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0d1733" />
            <stop offset="1" stopColor="#091026" />
          </linearGradient>
        </defs>
        <rect width="320" height="170" fill="url(#ct-glow)" />
        {/* blurred bokeh */}
        <circle cx="38" cy="40" r="10" fill="#60a5fa" opacity="0.18" />
        <circle cx="60" cy="118" r="6" fill="#93c5fd" opacity="0.14" />
        <circle cx="286" cy="128" r="8" fill="#60a5fa" opacity="0.12" />
        {/* laptop screen */}
        <g transform="translate(96 22) skewX(-4)">
          <rect x="0" y="0" width="150" height="98" rx="5" fill="#1e293b" />
          <rect x="4" y="4" width="142" height="90" rx="3" fill="url(#ct-screen)" />
          {CODE.map(([x, c, w], i) => (
            <rect key={i} x={x - 8} y={11 + i * 8} width={w} height="3" rx="1.5" fill={c} opacity="0.9" />
          ))}
          {CODE.slice(0, 8).map(([, c, w], i) => (
            <rect key={`b${i}`} x={70 + (i % 3) * 6} y={15 + i * 9} width={w * 0.8} height="2.5" rx="1.2" fill={c} opacity="0.55" />
          ))}
        </g>
        {/* laptop base */}
        <path d="M78 124h192l12 10H66Z" fill="#334155" />
        <path d="M66 134h216v3H66Z" fill="#1e293b" />
        {/* floating glass icons */}
        <g transform="translate(262 30)">
          <rect width="30" height="26" rx="6" fill="#1d4ed8" opacity="0.35" stroke="#60a5fa" strokeOpacity="0.8" />
          <path d="M9 16c0-4 3-6 6-6s5 2 5 5M19 11l3 2-3 2" fill="none" stroke="#bfdbfe" strokeWidth="1.8" strokeLinecap="round" />
        </g>
        <g transform="translate(270 78)">
          <rect width="26" height="24" rx="6" fill="#1d4ed8" opacity="0.3" stroke="#60a5fa" strokeOpacity="0.7" />
          <path d="M8 16l6-8 4 5M16 16h4" fill="none" stroke="#bfdbfe" strokeWidth="1.8" strokeLinecap="round" />
        </g>
        {/* desk items */}
        <rect x="22" y="96" width="14" height="30" rx="3" fill="#1e3a5f" opacity="0.7" />
        <rect x="40" y="104" width="10" height="22" rx="3" fill="#1e3a5f" opacity="0.55" />
      </svg>
      {caption && (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/55 to-transparent px-[6cqw] pb-[4.5cqw] pt-[7cqw]">
          <p className="truncate text-[5.6cqw] font-bold leading-tight">{caption.replace(/^Complete /, "")}</p>
          {sub && <p className="truncate text-[4.4cqw] text-white/85">{sub}</p>}
        </div>
      )}
    </div>
  );
}

/** Course picture used in the assessment / grading headers: an uploaded thumbnail, the code-desk photo for web courses, else the course poster. */
export function CourseThumb({ course, caption, sub, className }: { course: Pick<StudioCourse, "cover" | "title" | "thumbnailFileId">; caption?: string; sub?: string; className?: string }) {
  if (course.thumbnailFileId)
    return (
      <div className={cn("relative overflow-hidden bg-[#0b1b4d]", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={studioFileHref(course.thumbnailFileId, true)} alt={`${course.title} thumbnail`} className="h-full w-full object-cover" />
      </div>
    );
  if (course.cover === "webdev") return <CodeThumb caption={caption} sub={sub} className={className} />;
  return <StudioCover art={course.cover} title={course.title} className={className} />;
}
