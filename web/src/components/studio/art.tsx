import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { studioFileHref } from "@/lib/studio/format";
import type { CoverArt } from "@/lib/studio/types";

/** Snowy blue mountains + pine forest used across the Trainer Studio hero banners. */
export function StudioMountains({ className }: { className?: string }) {
  const trees = [...Array(34)].map((_, i) => {
    const x = 330 + i * 26 + ((i * 37) % 11);
    const h = 44 + ((i * 53) % 34);
    return { x, h };
  });
  return (
    <svg viewBox="0 0 1200 220" preserveAspectRatio="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="st-sky" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.35" stopColor="#f3f7ff" />
          <stop offset="1" stopColor="#dbe8ff" />
        </linearGradient>
        <linearGradient id="st-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6d97f2" />
          <stop offset="1" stopColor="#a9c4f7" />
        </linearGradient>
        <linearGradient id="st-near" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1f4fd6" />
          <stop offset="1" stopColor="#123a9e" />
        </linearGradient>
        <linearGradient id="st-right" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0.7" stopColor="#eef4ff" stopOpacity="0" />
          <stop offset="0.8" stopColor="#eef4ff" stopOpacity="0.94" />
          <stop offset="1" stopColor="#e6efff" stopOpacity="0.96" />
        </linearGradient>
        <linearGradient id="st-fade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="1" />
          <stop offset="0.42" stopColor="#fff" stopOpacity="0.9" />
          <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="1200" height="220" fill="url(#st-sky)" />
      <path d="M380 220 470 150 540 170 620 96 680 130 760 40 820 92 880 60 950 118 1010 84 1080 130 1140 100 1200 120V220Z" fill="url(#st-far)" opacity="0.8" />
      <path d="M620 96 640 114 652 108 668 124 646 120 632 126Z M760 40 776 62 792 54 806 76 786 70 770 78 758 70 744 76Z M880 60 896 78 908 72 922 90 902 86 888 92Z M1010 84 1024 98 1036 94 1048 106 1030 104 1018 108Z" fill="#fff" />
      <path d="M430 220 540 172 610 186 700 120 760 150 840 88 900 130 980 100 1060 150 1130 128 1200 150V220Z" fill="url(#st-near)" />
      <path d="M700 120 716 136 728 130 742 146 722 142 708 148Z M840 88 858 106 870 100 886 118 864 114 850 120 838 112Z M980 100 996 116 1008 110 1022 126 1002 122 988 128Z" fill="#e8f0ff" />
      <path d="M760 40 752 16" stroke="#0d1b52" strokeWidth="2" />
      <path d="M752 16 766 21 753 26Z" fill="#1a5cff" />
      {trees.map((t, i) => (
        <path key={i} d={`M${t.x} ${220 - t.h} l${t.h * 0.22} ${t.h} h-${t.h * 0.44} Z`} fill={i % 3 === 0 ? "#0b2a6f" : "#123a8f"} />
      ))}
      <rect width="1200" height="220" fill="url(#st-right)" />
      <rect width="1200" height="220" fill="url(#st-fade)" />
    </svg>
  );
}

/** Small mountain decoration used in footer banners. */
export function MountainCorner({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 80" className={className} aria-hidden="true">
      <path d="M0 80 50 40 76 56 116 12 150 44 200 26V80Z" fill="#9dbcf5" />
      <path d="M116 12 126 26 134 22 142 34 128 30 118 36Z" fill="#fff" />
      <path d="M40 80 88 46 110 60 150 30 200 58V80Z" fill="#1f4fd6" />
      {[120, 134, 148, 162, 176, 190].map((x, i) => (
        <path key={x} d={`M${x} ${80 - 20 - (i % 3) * 5} l6 ${20 + (i % 3) * 5} h-12Z`} fill="#0b2a6f" />
      ))}
    </svg>
  );
}

const coverStyles: Record<CoverArt, { from: string; to: string; accent: string; glyph: ReactNode; words: [string, string] }> = {
  webdev: { from: "#0b1b4d", to: "#123a9e", accent: "#60a5fa", glyph: <path d="M8 7 3 12l5 5M16 7l5 5-5 5M13.5 5l-3 14" />, words: ["Web Development", "BOOTCAMP"] },
  python: { from: "#0b1b3f", to: "#10306b", accent: "#facc15", glyph: <path d="M12 3c-4 0-4 2-4 3v2h4v1H6c-2 0-3 2-3 4s1 4 3 4h2v-3c0-2 1-3 3-3h4c2 0 3-1 3-3V6c0-2-2-3-6-3Zm6 6v3c0 2-1 3-3 3h-4c-2 0-3 1-3 3v1c0 2 2 3 4 3 4 0 4-2 4-3v-2h-4v-1h6c2 0 3-2 3-4s-1-4-3-4Z" />, words: ["Data Analysis", "PYTHON"] },
  marketing: { from: "#1d1b4d", to: "#4c1d95", accent: "#f472b6", glyph: <path d="M3 11v2l12 5V6L3 11Zm12-5 5-2v16l-5-2M6 13l1 6h3l-1-5" />, words: ["Digital", "MARKETING"] },
  leadership: { from: "#0f2a4a", to: "#1e4f7a", accent: "#fbbf24", glyph: <path d="M12 7a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-7 3a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm14 0a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM6 21v-5a6 6 0 0 1 12 0v5M1 21v-3a4 4 0 0 1 4-4M23 21v-3a4 4 0 0 0-4-4" />, words: ["Leadership &", "TEAM MGMT"] },
  ai: { from: "#07123a", to: "#1b2f8a", accent: "#22d3ee", glyph: <path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3M7 7h10v10H7ZM10 10h4v4h-4Z" />, words: ["AI for", "EVERYONE"] },
  communication: { from: "#0f2f5e", to: "#1d5fa8", accent: "#34d399", glyph: <path d="M4 5h11a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H9l-4 3v-3H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm16 4h1a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-1v3l-3-3" />, words: ["Effective", "COMMUNICATION"] },
  project: { from: "#1f2937", to: "#374151", accent: "#fb923c", glyph: <path d="M4 4h16v16H4ZM8 9h8M8 13h5M8 17h7" />, words: ["Project", "MANAGEMENT"] },
  design: { from: "#3b0764", to: "#7c3aed", accent: "#fde047", glyph: <path d="M12 3a9 9 0 1 0 0 18c1 0 2-1 2-2s-1-1-1-2 1-2 2-2h2a4 4 0 0 0 4-4c0-5-4-8-9-8ZM7 12h.01M9 8h.01M14 7h.01M17 10h.01" />, words: ["Graphic", "DESIGN"] },
  productivity: { from: "#064e3b", to: "#0f766e", accent: "#a7f3d0", glyph: <path d="M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />, words: ["Productivity", "MASTERY"] },
  english: { from: "#1e3a8a", to: "#2563eb", accent: "#fca5a5", glyph: <path d="M4 5h9M8 5v2c0 4-2 7-4 8M6 10c1 2 3 4 6 5M13 20l4-10 4 10M14.5 17h5" />, words: ["Business", "ENGLISH"] },
  data: { from: "#052e16", to: "#15803d", accent: "#bbf7d0", glyph: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />, words: ["Excel for", "ANALYTICS"] },
  generic: { from: "#0b1b4d", to: "#1a5cff", accent: "#93c5fd", glyph: <path d="M9 8 5 12l4 4M15 8l4 4-4 4" />, words: ["New", "COURSE"] },
};

/** Dark "poster" thumbnail for a studio course (or the uploaded thumbnail). */
export function StudioCover({ art, title, thumbnailFileId, className, detailed, duration, tags }: { art: CoverArt; title: string; thumbnailFileId?: string; className?: string; detailed?: boolean; duration?: string; tags?: string[] }) {
  if (thumbnailFileId) {
    return (
      <div className={cn("relative overflow-hidden bg-[#0b1b4d]", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={studioFileHref(thumbnailFileId, true)} alt={`${title} thumbnail`} className="h-full w-full object-cover" />
        {duration && <span className="absolute bottom-2 right-2 rounded bg-black/60 px-1.5 py-0.5 text-[11px] text-white">{duration}</span>}
      </div>
    );
  }
  const s = coverStyles[art] ?? coverStyles.generic;
  const words = art === "generic" ? splitTitle(title) : s.words;
  if (detailed) {
    const chips = (tags ?? []).slice(0, 5).map((t) => (t === "JavaScript" ? "JS" : t));
    return (
      <div
        role="img"
        aria-label={`${title} cover`}
        className={cn("relative overflow-hidden text-white shadow-[inset_0_0_0_1px_rgba(147,197,253,.18)]", className)}
        style={{ background: "radial-gradient(120% 90% at 18% 18%, #16358f 0%, #0d2266 45%, #081644 100%)", containerType: "inline-size" }}
      >
        <div className="absolute inset-0 opacity-40" style={{ backgroundImage: `radial-gradient(circle at 85% 12%, ${s.accent}55 0, transparent 40%)` }} />
        <span className="absolute left-[6.5%] top-[11%] flex aspect-square w-[23%] items-center justify-center rounded-[2.4cqw] border-[0.8cqw] bg-[#0f2a78]/60" style={{ borderColor: "#4f8bff", boxShadow: "0 0 14px #3b82f666" }}>
          <svg viewBox="0 0 24 24" className="h-[52%] w-[52%]" fill="none" stroke="#6fa8ff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            {s.glyph}
          </svg>
        </span>
        <span className="absolute left-[35%] right-[3%] top-[9%] leading-[1.08]">
          {/^complete\b/i.test(title) && <span className="block text-[5.6cqw] font-medium text-white/95">Complete</span>}
          <span className="block truncate text-[6.5cqw] font-bold tracking-[-0.01em]">{words[0]}</span>
          <span className="block truncate text-[8.4cqw] font-extrabold tracking-[0.02em]">{words[1]}</span>
        </span>
        {chips.length > 0 && (
          <span className="absolute left-[6.5%] right-[4%] top-[56%] flex gap-[1.8cqw] overflow-hidden">
            {chips.map((t, i) => (
              <span key={t} className={cn("flex-none rounded-[1.4cqw] border border-white/35 px-[2.2cqw] py-[1.1cqw] text-[3.9cqw] font-medium leading-none", i === chips.length - 1 ? "bg-white/20" : "bg-white/[0.08]")}>
                {t}
              </span>
            ))}
          </span>
        )}
        <span className="absolute bottom-[12%] left-[6.5%] text-[3.2cqw] text-white/90">Build Real Projects&nbsp;•&nbsp;From Zero to Hero</span>
        {duration && (
          <span className="absolute bottom-[9.5%] right-[3.5%] flex items-center gap-[1.4cqw] rounded-[1.6cqw] bg-black/45 px-[2cqw] py-[1.1cqw] text-[3.9cqw] font-semibold leading-none">
            <svg viewBox="0 0 24 24" className="h-[3.9cqw] w-[3.9cqw]" aria-hidden="true">
              <circle cx="12" cy="12" r="10" fill="#fff" />
              <path d="M12 6.5V12l3.5 2" stroke="#0b1433" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            </svg>
            {duration}
          </span>
        )}
      </div>
    );
  }
  return (
    <div role="img" aria-label={`${title} cover`} className={cn("relative overflow-hidden text-white", className)} style={{ background: `linear-gradient(135deg, ${s.from}, ${s.to})`, containerType: "inline-size" }}>
      <div className="absolute inset-0 opacity-25" style={{ backgroundImage: `radial-gradient(circle at 80% 20%, ${s.accent} 0, transparent 45%)` }} />
      <div className="absolute inset-0 flex items-center gap-[5cqw] px-[6cqw]">
        <span className="flex h-[30cqw] w-[30cqw] max-h-[80%] flex-none items-center justify-center rounded-[3cqw] border-2" style={{ borderColor: s.accent, boxShadow: `0 0 18px ${s.accent}55` }}>
          <svg viewBox="0 0 24 24" className="h-1/2 w-1/2" fill="none" stroke={s.accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            {s.glyph}
          </svg>
        </span>
        <span className="min-w-0 leading-[1.05]">
          {detailed && <span className="block text-[5.5cqw] font-medium opacity-90">Complete</span>}
          <span className={cn("block font-bold", art === "generic" ? "line-clamp-2 text-[6cqw]" : "text-[7.4cqw]")}>{words[0]}</span>
          <span className={cn("block font-extrabold tracking-wide", art === "generic" ? "line-clamp-2 text-[5.4cqw] normal-case" : "text-[8.6cqw]")}>{words[1]}</span>
        </span>
      </div>
      {detailed && tags && tags.length > 0 && (
        <div className="absolute bottom-[20%] left-[6cqw] flex gap-[1.5cqw]">
          {tags.slice(0, 5).map((t) => (
            <span key={t} className="rounded border border-white/40 bg-white/10 px-[1.6cqw] py-[0.5cqw] text-[3.4cqw]">
              {t}
            </span>
          ))}
        </div>
      )}
      {detailed && <span className="absolute bottom-[6%] left-[6cqw] text-[3.4cqw] opacity-90">Build Real Projects • From Zero to Hero</span>}
      {duration && <span className="absolute bottom-[5%] right-[3cqw] rounded bg-black/50 px-[1.6cqw] py-[0.4cqw] text-[3.4cqw] font-semibold">{duration}</span>}
    </div>
  );
}

function splitTitle(title: string): [string, string] {
  const w = title.split(" ");
  const half = Math.max(1, Math.ceil(w.length / 2));
  return [w.slice(0, half).join(" "), w.slice(half).join(" ") || " "];
}

/** Dark forest title card used as the poster for studio video / audio lessons. */
export function ForestPoster({ title, subtitle, wave, className }: { title: string; subtitle?: string; wave?: boolean; className?: string }) {
  const words = title.split(" ");
  const half = Math.ceil(words.length / 2);
  return (
    <div className={cn("relative aspect-video w-full overflow-hidden", className)} style={{ containerType: "inline-size", background: "linear-gradient(180deg,#0b1d4f 0%,#123a8f 55%,#0a1a44 100%)" }}>
      <svg viewBox="0 0 400 225" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <path d="M0 150 60 110 110 135 170 90 230 130 290 95 350 125 400 105V225H0Z" fill="#1d4fb8" opacity="0.55" />
        {[...Array(26)].map((_, i) => {
          const x = i * 16 - 4;
          const h = 38 + ((i * 29) % 30);
          return <path key={i} d={`M${x} ${225 - h} l${h * 0.2} ${h} h-${h * 0.4}Z`} fill={i % 2 ? "#071536" : "#0b1f4f"} />;
        })}
      </svg>
      <div className={cn("absolute inset-x-0 text-center text-white", wave ? "top-[12%]" : "top-[9%]")}>
        <p className="text-[6.4cqw] font-bold leading-tight [text-shadow:0_2px_8px_rgba(0,0,0,.4)]">{words.slice(0, half).join(" ")}</p>
        <p className="text-[6.4cqw] font-bold leading-tight [text-shadow:0_2px_8px_rgba(0,0,0,.4)]">{words.slice(half).join(" ")}</p>
        {subtitle && <p className="mt-[17cqw] text-[3.4cqw] text-white/90">{subtitle}</p>}
      </div>
      {wave && (
        <svg viewBox="0 0 300 50" className="absolute left-[24%] top-[52%] h-[16%] w-[62%]" aria-hidden="true">
          {[...Array(60)].map((_, i) => {
            const h = Math.round((6 + Math.abs(Math.sin(i * 1.3) * 18 + Math.sin(i * 0.37) * 14)) * 100) / 100;
            return <rect key={i} x={i * 5} y={25 - h / 2} width="2.6" height={h} rx="1.3" fill="#e0e7ff" />;
          })}
        </svg>
      )}
    </div>
  );
}

/** Light title slide used by the lesson player preview. */
export function LessonTitleSlide({ moduleLabel, title, topics, badge }: { moduleLabel: string; title: string; topics: string[]; badge: string }) {
  // "Introduction to HTML" -> "Introduction" / "to HTML": first line is the longest leading word, rest wraps below.
  const words = title.split(" ");
  const first = words.length > 2 ? words[0] : words.slice(0, Math.ceil(words.length / 2)).join(" ");
  const rest = title.slice(first.length).trim();
  return (
    <div className="relative aspect-video w-full overflow-hidden bg-gradient-to-br from-[#f7faff] via-[#eef4ff] to-[#d9e7ff]" style={{ containerType: "inline-size" }}>
      <div className="absolute -right-[8%] -top-[26%] h-[92%] w-[52%] rounded-full bg-[#c9ddff]/70" />
      <div className="absolute -bottom-[30%] right-[18%] h-[60%] w-[40%] rounded-full bg-[#dbe8ff]/80" />
      <div className="absolute left-[6%] top-[8%] flex items-center gap-[1.2cqw]">
        <svg viewBox="0 0 24 24" className="h-[5.2cqw] w-[5.2cqw]" aria-hidden="true">
          <path d="M12 1.5 21.5 7v10L12 22.5 2.5 17V7Z" fill="#1a5cff" />
          <path d="M12 1.5 21.5 7 12 12.4 2.5 7Z" fill="#3b82f6" />
          <circle cx="12" cy="12.6" r="4.2" fill="none" stroke="#fff" strokeWidth="2" />
          <circle cx="12" cy="12.6" r="1.4" fill="#fff" />
        </svg>
        <span className="leading-none">
          <span className="block text-[3.3cqw] font-extrabold tracking-tight text-[#0b1f8f]">Proshikhon</span>
          <span className="block text-[1.5cqw] font-medium text-[#1a3fb8]">Learn • Grow • Perform</span>
        </span>
      </div>
      <span className="absolute left-[6%] top-[24%] rounded-[1cqw] bg-[#1a5cff] px-[2.2cqw] py-[0.9cqw] text-[2.3cqw] font-semibold text-white shadow-sm">{moduleLabel}</span>
      <p className="absolute left-[6%] top-[36%] max-w-[56%] text-[7.2cqw] font-black leading-[1.02] tracking-[-0.02em] text-[#0b1433]">
        <span className="block whitespace-nowrap">{first}</span>
        {rest && <span className="block">{rest}</span>}
      </p>
      <p className="absolute bottom-[17%] left-[6%] flex items-center gap-[1.8cqw] text-[2.1cqw] font-medium text-[#26407f]">
        {topics.map((t, i) => (
          <span key={t} className="flex items-center gap-[1.8cqw]">
            {i > 0 && <span className="h-[2.6cqw] w-px bg-[#26407f]/60" />}
            {t}
          </span>
        ))}
      </p>
      <div className="absolute right-[9%] top-[15%] flex h-[50%] w-[27%] flex-col items-center justify-center rounded-[2cqw] bg-white shadow-[0_8px_24px_rgba(26,92,255,.18)]">
        <span className="text-[3.3cqw] font-black tracking-wide text-[#0b1433]">{badge.toUpperCase().slice(0, 10)}</span>
        <span className="mt-[1cqw] flex h-[15cqw] w-[13cqw] items-center justify-center bg-[#e44d26] text-[8.6cqw] font-black text-white [clip-path:polygon(0_0,100%_0,92%_88%,50%_100%,8%_88%)]">
          {badge.toUpperCase() === "HTML" ? "5" : badge.charAt(0).toUpperCase()}
        </span>
      </div>
      <span className="absolute bottom-[14%] right-[5%] flex h-[13cqw] w-[13cqw] items-center justify-center rounded-[2cqw] bg-gradient-to-br from-[#3b82f6] to-[#1a5cff] shadow-lg" aria-hidden="true">
        <svg viewBox="0 0 24 24" className="h-[7cqw] w-[7cqw]" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 7 3 12l5 5M16 7l5 5-5 5M13.5 5l-3 14" />
        </svg>
      </span>
    </div>
  );
}

/** Rendered preview of a learner's portfolio website submission. */
export function PortfolioPreview({ name, compact }: { name: string; compact?: boolean }) {
  const first = name.split(" ")[0];
  if (compact)
    return (
      <div className="relative overflow-hidden rounded-md bg-[#0b0f1c] text-white" style={{ containerType: "inline-size" }}>
        <svg viewBox="0 0 400 160" className="block w-full" aria-hidden="true">
          <defs>
            <linearGradient id="pp-wall" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#0b0f1c" />
              <stop offset="0.45" stopColor="#141a2c" />
              <stop offset="1" stopColor="#3a3f4a" />
            </linearGradient>
            <linearGradient id="pp-desk" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#6b4a2f" />
              <stop offset="1" stopColor="#3b2819" />
            </linearGradient>
            <radialGradient id="pp-lamp" cx="0.85" cy="0.2" r="0.6">
              <stop offset="0" stopColor="#f5deb3" stopOpacity="0.35" />
              <stop offset="1" stopColor="#f5deb3" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="400" height="160" fill="url(#pp-wall)" />
          <rect width="400" height="160" fill="url(#pp-lamp)" />
          <rect x="190" y="128" width="210" height="32" fill="url(#pp-desk)" />
          {/* plant */}
          <path d="M252 128h18l-3-18h-12Z" fill="#8a8f98" />
          {[[-14, -22], [-8, -30], [0, -34], [8, -30], [14, -22], [-18, -12], [18, -12]].map(([dx, dy], i) => (
            <path key={i} d={`M261 110 q${dx / 2} ${dy / 2 - 4} ${dx} ${dy} q${-dx / 3} ${-dy / 5} ${-dx} ${-dy}Z`} fill={i % 2 ? "#3f7d3a" : "#2f6a2c"} />
          ))}
          {/* laptop */}
          <path d="M288 70 360 56 372 118 300 128Z" fill="#1c1f26" />
          <path d="M292 73 357 60 367 114 302 123Z" fill="#0e1016" />
          <path d="M296 128 374 118 386 124 306 136Z" fill="#9aa0a8" />
        </svg>
        <div className="absolute inset-x-0 top-0 flex items-center justify-between px-[5cqw] pt-[2.4cqw] text-[2.4cqw]">
          <span className="font-semibold">Portfolio</span>
          <span className="flex gap-[2.6cqw] text-[2cqw] text-white/85">
            <span>Home</span>
            <span>About</span>
            <span>Projects</span>
            <span>Contact</span>
          </span>
        </div>
        <div className="absolute left-[5cqw] top-[27%]">
          <p className="text-[6cqw] font-bold leading-tight">Hi, I&apos;m {first}</p>
          <p className="mt-[0.6cqw] text-[2.5cqw] font-medium text-[#60a5fa]">A Passionate Web Developer</p>
          <p className="mt-[0.4cqw] text-[2.1cqw] text-white/80">I build modern and responsive websites</p>
          <span className="mt-[2.6cqw] inline-block rounded-[0.8cqw] bg-[#2563eb] px-[2.4cqw] py-[1.1cqw] text-[1.9cqw] font-semibold">View My Work</span>
        </div>
      </div>
    );
  return (
    <div className="overflow-hidden rounded-lg border border-[#e3e9f5] bg-[#f3f4f6]" style={{ containerType: "inline-size" }}>
      <div className="relative bg-[#0b1020] px-[5cqw] pb-[6cqw] pt-[3cqw] text-white">
        <div className="flex items-center justify-between text-[2.2cqw]">
          <span className="font-semibold">{compact ? "Portfolio" : name}</span>
          <span className="flex gap-[3cqw] text-[1.8cqw] text-white/80">
            <span>Home</span>
            <span>About</span>
            <span>Projects</span>
            <span>Skills</span>
            <span>Contact</span>
          </span>
        </div>
        <div className="mt-[6cqw] flex items-center justify-between gap-[4cqw]">
          <div>
            <p className="text-[3.4cqw] font-semibold">Hi, I&apos;m</p>
            <p className="text-[5.2cqw] font-bold leading-tight">{compact ? first : name}</p>
            <p className="mt-[1.5cqw] max-w-[40cqw] text-[1.9cqw] text-white/80">A passionate web developer who loves building clean and modern websites.</p>
            <span className="mt-[2.5cqw] inline-block rounded-[0.8cqw] bg-[#2f3cff] px-[2.4cqw] py-[1cqw] text-[1.8cqw] font-semibold">View My Work</span>
          </div>
          <div className="relative h-[30cqw] w-[30cqw] flex-none overflow-hidden rounded-full bg-gradient-to-b from-[#1e3a8a] to-[#0f172a]">
            <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
              <path d="M0 70 25 50 45 62 70 38 100 58V100H0Z" fill="#1d4ed8" opacity="0.5" />
              {[...Array(16)].map((_, i) => (
                <circle key={i} cx={8 + i * 6} cy={78 + (i % 3) * 3} r="0.9" fill="#fbbf24" />
              ))}
              <circle cx="58" cy="60" r="7" fill="#0b1020" />
              <path d="M49 100 52 70h12l3 30Z" fill="#0b1020" />
            </svg>
          </div>
        </div>
      </div>
      {!compact && (
        <div className="py-[3cqw] text-center">
          <p className="text-[2.6cqw] font-bold text-[#111827]">My Projects</p>
          <p className="text-[1.7cqw] text-[#4b5563]">Here are some of my recent works.</p>
        </div>
      )}
    </div>
  );
}

const accents = {
  gold: { a: "#d4a93a", b: "#1a4fd8" },
  blue: { a: "#1a5cff", b: "#0b1f8f" },
  green: { a: "#16a34a", b: "#0f5132" },
  purple: { a: "#7c3aed", b: "#3b0764" },
} as const;

/** Certificate artwork used by the studio certificate preview (template driven). */
export function StudioCertificate({ name, course, date, title, message, signatory, accent = "gold", className }: { name: string; course: string; date: string; title: string; message: string; signatory: string; accent?: keyof typeof accents; className?: string }) {
  const c = accents[accent];
  const words = message.split(" ");
  const mid = Math.ceil(words.length / 2);
  return (
    <svg viewBox="0 0 420 300" className={cn("w-full", className)} role="img" aria-label={`${title} for ${name}`}>
      <rect width="420" height="300" fill="#fffdf7" />
      <rect x="8" y="8" width="404" height="284" fill="none" stroke={c.a} strokeWidth="2" />
      <path d="M8 8h70L8 70Z" fill={c.b} />
      <path d="M8 8h70L30 22Z" fill={c.a} opacity="0.8" />
      <path d="M412 292h-70l70-62Z" fill={c.b} />
      <path d="M412 292h-70l48-14Z" fill={c.a} opacity="0.8" />
      <g transform="translate(160 26)">
        <path d="M10 0 20 6v12L10 24 0 18V6Z" fill="#1a5cff" />
        <text x="26" y="13" fontSize="15" fontWeight="800" fill="#0b1f8f" fontFamily="Inter, Arial, sans-serif">
          Proshikhon
        </text>
        <text x="26" y="23" fontSize="6.5" fill="#1a3fb8" fontFamily="Inter, Arial, sans-serif">
          Learn • Grow • Perform
        </text>
      </g>
      <text x="210" y="80" textAnchor="middle" fontSize="20" fontFamily="Georgia, serif" fill="#0d1b52">
        {title}
      </text>
      <text x="210" y="100" textAnchor="middle" fontSize="8" fill="#26407f" fontFamily="Inter, Arial, sans-serif">
        This is to certify that
      </text>
      <text x="210" y="124" textAnchor="middle" fontSize="18" fontWeight="700" fill="#0b1433" fontFamily="Inter, Arial, sans-serif">
        {name}
      </text>
      <text x="210" y="140" textAnchor="middle" fontSize="8" fill="#26407f" fontFamily="Inter, Arial, sans-serif">
        has successfully completed the course
      </text>
      <text x="210" y="160" textAnchor="middle" fontSize="15" fontWeight="700" fill="#0b1f8f" fontFamily="Inter, Arial, sans-serif">
        {course}
      </text>
      <text x="210" y="174" textAnchor="middle" fontSize="7.5" fill="#26407f" fontFamily="Inter, Arial, sans-serif">
        offered by <tspan fontWeight="700">Proshikhon.</tspan>
      </text>
      <text x="210" y="194" textAnchor="middle" fontSize="7.5" fill="#0d1b52" fontFamily="Inter, Arial, sans-serif">
        {words.slice(0, mid).join(" ")}
      </text>
      <text x="210" y="205" textAnchor="middle" fontSize="7.5" fill="#0d1b52" fontFamily="Inter, Arial, sans-serif">
        {words.slice(mid).join(" ")}
      </text>
      <g transform="translate(90 246)" fontFamily="Inter, Arial, sans-serif">
        <text textAnchor="middle" fontSize="7.5" fontWeight="600" fill="#0d1b52">
          {date}
        </text>
        <line x1="-30" x2="30" y1="4" y2="4" stroke="#94a3b8" />
        <text y="14" textAnchor="middle" fontSize="6.5" fill="#26407f">
          Issue Date
        </text>
      </g>
      <g transform="translate(210 240)">
        <path d="M-12 12-18 38-6 32 0 42 6 32 18 38 12 12Z" fill={c.a} opacity="0.85" />
        <circle r="20" fill={c.a} />
        <circle r="15" fill="none" stroke="#fff7d6" strokeWidth="1.5" />
        <path d="m0-8 2.4 5 5.4.6-4 3.8 1 5.4L0 4.2l-4.8 2.6 1-5.4-4-3.8 5.4-.6Z" fill="#fff7d6" />
      </g>
      <g transform="translate(330 246)" fontFamily="Inter, Arial, sans-serif">
        <text x="0" y="-1" textAnchor="middle" fontSize="16" fill="#0b1433" style={{ fontFamily: "var(--font-signature), 'Brush Script MT', cursive" }} transform="rotate(-5)">
          {signatureName(signatory)}
        </text>
        <line x1="-30" x2="30" y1="4" y2="4" stroke="#94a3b8" />
        <text y="14" textAnchor="middle" fontSize="7" fontWeight="600" fill="#0d1b52">
          {signatory}
        </text>
        <text y="23" textAnchor="middle" fontSize="6.5" fill="#26407f">
          Instructor
        </text>
      </g>
    </svg>
  );
}

/** "Dr. Arif Hossain" -> "Arif Hossain": the name as it's written in a signature (titles dropped). */
export function signatureName(name: string) {
  const clean = name.replace(/^(dr|mr|mrs|ms|prof|md)\.?\s+/i, "").trim();
  return clean || name;
}
