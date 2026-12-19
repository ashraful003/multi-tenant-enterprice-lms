import type { CoverArt, ModuleArt } from "@/lib/learner/catalog";
import { cn } from "@/lib/utils";
import { studioFileHref } from "@/lib/studio/format";

export function PythonLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 110 110" className={className} aria-hidden="true">
      <path d="M54 6c-24 0-22 10-22 10v11h23v4H22S6 29 6 54s14 24 14 24h8V66s-1-14 14-14h23s13 0 13-13V19S80 6 54 6Z" fill="#3b82f6" />
      <circle cx="40" cy="17" r="4" fill="#fff" />
      <path d="M56 104c24 0 22-10 22-10V83H55v-4h33s16 2 16-23-14-24-14-24h-8v12s1 14-14 14H45s-13 0-13 13v20s-2 13 24 13Z" fill="#facc15" />
      <circle cx="70" cy="93" r="4" fill="#fff" />
    </svg>
  );
}

function Frame({ from, to, className, children, label }: { from: string; to: string; className?: string; children: React.ReactNode; label: string }) {
  return (
    <div role="img" aria-label={label} className={cn("relative overflow-hidden", className)} style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}>
      {children}
    </div>
  );
}

export function CourseCover({ art, className, title, thumbnailFileId }: { art: CoverArt; className?: string; title: string; thumbnailFileId?: string }) {
  const label = `${title} cover`;
  if (thumbnailFileId) {
    return (
      <div role="img" aria-label={label} className={cn("relative overflow-hidden bg-[#0b1b4d]", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={studioFileHref(thumbnailFileId, true)}
          alt={label}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }
  switch (art) {
    case "python":
      return (
        <Frame from="#0b1b3f" to="#10306b" className={className} label={label}>
          <div className="absolute inset-0 opacity-30" style={{ backgroundImage: "radial-gradient(circle at 20% 30%, #3b82f6 0, transparent 40%), radial-gradient(circle at 80% 70%, #1e40af 0, transparent 45%)" }} />
          <PythonLogo className="absolute left-1/2 top-1/2 h-[58%] -translate-x-1/2 -translate-y-1/2" />
        </Frame>
      );
    case "webdev":
      return (
        <Frame from="#a78bfa" to="#6d5dfc" className={className} label={label}>
          <svg viewBox="0 0 200 110" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <rect x="20" y="18" width="46" height="30" rx="3" fill="#fff" opacity="0.25" />
            <rect x="140" y="22" width="40" height="26" rx="3" fill="#fff" opacity="0.2" />
            <rect x="62" y="26" width="76" height="50" rx="4" fill="#1e1b4b" />
            <rect x="66" y="30" width="68" height="42" rx="2" fill="#312e81" />
            {[0, 1, 2, 3, 4].map((i) => (
              <rect key={i} x={70} y={34 + i * 7} width={[40, 55, 30, 48, 36][i]} height="3" rx="1.5" fill={["#a5b4fc", "#34d399", "#fbbf24", "#f472b6", "#a5b4fc"][i]} />
            ))}
            <path d="M54 80h92l8 8H46Z" fill="#c7d2fe" />
          </svg>
        </Frame>
      );
    case "database":
      return (
        <Frame from="#0e5a82" to="#0b7aa8" className={className} label={label}>
          <svg viewBox="0 0 200 110" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <g fill="none" stroke="#fff" strokeWidth="6">
              <ellipse cx="100" cy="28" rx="34" ry="11" />
              <path d="M66 28v52c0 6 15 11 34 11s34-5 34-11V28" />
              <path d="M66 46c0 6 15 11 34 11s34-5 34-11M66 63c0 6 15 11 34 11s34-5 34-11" />
            </g>
          </svg>
        </Frame>
      );
    case "uiux":
      return (
        <Frame from="#101a3d" to="#1b2a5e" className={className} label={label}>
          <span className="absolute -left-6 bottom-2 h-16 w-16 rounded-full bg-[#7c3aed]/80" />
          <span className="absolute -right-5 -top-5 h-20 w-20 rounded-full bg-[#fbbf24]" />
          <span className="absolute inset-0 flex items-center justify-center text-[42px] font-extrabold tracking-tight text-white">UI/UX</span>
        </Frame>
      );
    case "ai":
      return (
        <Frame from="#04163b" to="#0a2e6e" className={className} label={label}>
          <svg viewBox="0 0 200 110" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <g stroke="#38bdf8" strokeWidth="1.2" fill="none" opacity="0.8">
              <path d="M62 55c0-24 17-38 38-38s38 14 38 38-17 36-38 36-38-12-38-36Z" />
              <path d="M78 30c6 8 6 16 0 24M122 30c-6 8-6 16 0 24M72 70c10-4 18 0 20 8M128 70c-10-4-18 0-20 8M100 18v74" />
              {[...Array(14)].map((_, i) => (
                <circle key={i} cx={70 + ((i * 37) % 60)} cy={26 + ((i * 23) % 60)} r="1.6" fill="#7dd3fc" />
              ))}
            </g>
            <text x="100" y="66" textAnchor="middle" fontSize="30" fontWeight="800" fill="#e0f2fe" style={{ filter: "drop-shadow(0 0 6px #38bdf8)" }}>
              AI
            </text>
          </svg>
        </Frame>
      );
    case "gears":
      return (
        <Frame from="#b9cdea" to="#d5e2f4" className={className} label={label}>
          <svg viewBox="0 0 200 110" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <Gear cx={88} cy={50} r={22} />
            <Gear cx={124} cy={38} r={13} />
            <Gear cx={120} cy={76} r={15} />
            <Gear cx={62} cy={80} r={11} />
          </svg>
        </Frame>
      );
    case "dsa":
      return (
        <Frame from="#0f172a" to="#1e3a8a" className={className} label={label}>
          <svg viewBox="0 0 200 110" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <g stroke="#93c5fd" strokeWidth="2">
              <path d="M100 22 70 50M100 22l30 28M70 50 55 80M70 50l15 30M130 50l-10 30M130 50l18 30" />
            </g>
            {[
              [100, 22],
              [70, 50],
              [130, 50],
              [55, 80],
              [85, 80],
              [120, 80],
              [148, 80],
            ].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="8" fill={i === 0 ? "#facc15" : "#3b82f6"} stroke="#e0f2fe" strokeWidth="2" />
            ))}
          </svg>
        </Frame>
      );
    case "webdesign":
      return (
        <Frame from="#fde68a" to="#f9a8d4" className={className} label={label}>
          <svg viewBox="0 0 200 110" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <rect x="48" y="18" width="104" height="72" rx="6" fill="#fff" />
            <rect x="48" y="18" width="104" height="12" rx="6" fill="#7c3aed" />
            <rect x="56" y="38" width="40" height="30" rx="3" fill="#c4b5fd" />
            <rect x="102" y="38" width="42" height="6" rx="3" fill="#e9d5ff" />
            <rect x="102" y="50" width="34" height="6" rx="3" fill="#e9d5ff" />
            <rect x="56" y="74" width="88" height="8" rx="4" fill="#fbcfe8" />
          </svg>
        </Frame>
      );
    case "aiintro":
      return (
        <Frame from="#0b3a8c" to="#1d6ff2" className={className} label={label}>
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <rect x="30" y="22" width="40" height="36" rx="8" fill="#dbeafe" />
            <circle cx="42" cy="38" r="5" fill="#1d4ed8" />
            <circle cx="58" cy="38" r="5" fill="#1d4ed8" />
            <rect x="42" y="48" width="16" height="3" rx="1.5" fill="#1d4ed8" />
            <path d="M50 22v-8" stroke="#dbeafe" strokeWidth="3" />
            <circle cx="50" cy="12" r="3" fill="#facc15" />
            <path d="M24 86c4-16 14-24 26-24s22 8 26 24Z" fill="#93c5fd" />
          </svg>
        </Frame>
      );
    case "project":
      return (
        <Frame from="#e2e8f0" to="#cbd5e1" className={className} label={label}>
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <rect x="14" y="18" width="72" height="54" rx="4" fill="#fff" />
            {[0, 1, 2].map((c) => (
              <g key={c}>
                <rect x={20 + c * 22} y="26" width="18" height="4" rx="2" fill="#94a3b8" />
                {[0, 1, 2].slice(0, 3 - (c % 2)).map((r) => (
                  <rect key={r} x={20 + c * 22} y={34 + r * 11} width="18" height="8" rx="2" fill={["#bfdbfe", "#fde68a", "#bbf7d0"][c]} />
                ))}
              </g>
            ))}
            <path d="M30 94c2-12 9-18 20-18s18 6 20 18Z" fill="#1e3a8a" />
            <circle cx="50" cy="66" r="9" fill="#92400e" />
          </svg>
        </Frame>
      );
    case "green":
      return (
        <Frame from="#14532d" to="#16a34a" className={className} label={label}>
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <path d="M50 88V46" stroke="#bbf7d0" strokeWidth="3" />
            <path d="M50 58C30 58 22 44 22 30c16 0 28 10 28 28Z" fill="#4ade80" />
            <path d="M50 50c0-18 12-28 28-28 0 14-8 28-28 28Z" fill="#86efac" />
            <path d="M50 70c-14 0-20-9-20-18 11 0 20 7 20 18Z" fill="#22c55e" />
          </svg>
        </Frame>
      );
  }
}

function Gear({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  const teeth = 8;
  return (
    <g fill="#1e3a8a">
      {[...Array(teeth)].map((_, i) => {
        const a = (i / teeth) * Math.PI * 2;
        return <rect key={i} x={cx - r * 0.18} y={cy - r * 1.28} width={r * 0.36} height={r * 0.5} rx={1} transform={`rotate(${(a * 180) / Math.PI} ${cx} ${cy})`} />;
      })}
      <circle cx={cx} cy={cy} r={r} />
      <circle cx={cx} cy={cy} r={r * 0.4} fill="#d5e2f4" />
    </g>
  );
}

const tileStyles: Record<ModuleArt, { bg: string; fg: string }> = {
  flow: { bg: "bg-[#ede9fe]", fg: "text-[#7c3aed]" },
  code: { bg: "bg-[#dbeafe]", fg: "text-[#1a5cff]" },
  braces: { bg: "bg-[#fde2e4]", fg: "text-[#b91c1c]" },
  js: { bg: "bg-[#fef3c7]", fg: "text-[#ca8a04]" },
  project: { bg: "bg-[#ede9fe]", fg: "text-[#6d28d9]" },
  doc: { bg: "bg-[#dcfce7]", fg: "text-[#16a34a]" },
  data: { bg: "bg-[#e0f2fe]", fg: "text-[#0369a1]" },
  stack: { bg: "bg-[#e0e7ff]", fg: "text-[#4338ca]" },
  chart: { bg: "bg-[#fce7f3]", fg: "text-[#be185d]" },
  rocket: { bg: "bg-[#ffedd5]", fg: "text-[#c2410c]" },
};

/** Square module icon tile (the </>, { }, JS … tiles). */
export function ModuleTile({ art, className, done }: { art: ModuleArt; className?: string; done?: boolean }) {
  const style = done ? { bg: "bg-[#dcfce7]", fg: "text-[#16a34a]" } : tileStyles[art];
  return (
    <div className={cn("flex flex-none items-center justify-center rounded-xl", style.bg, style.fg, className)} aria-hidden="true">
      {done ? (
        <svg viewBox="0 0 24 24" className="h-1/2 w-1/2">
          <path d="M6 2.5h8l5 5V20a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20V4A1.5 1.5 0 0 1 6.5 2.5Z" fill="currentColor" />
          <rect x="8" y="11" width="8" height="1.6" rx="0.8" fill="#fff" />
          <rect x="8" y="14.2" width="8" height="1.6" rx="0.8" fill="#fff" />
          <rect x="8" y="17.4" width="5" height="1.6" rx="0.8" fill="#fff" />
        </svg>
      ) : art === "code" ? (
        <span className="text-[2.2em] font-bold leading-none">&lt;/&gt;</span>
      ) : art === "braces" ? (
        <span className="text-[2.4em] font-bold leading-none">{"{ }"}</span>
      ) : art === "js" ? (
        <span className="text-[2.1em] font-extrabold leading-none">JS</span>
      ) : art === "project" ? (
        <svg viewBox="0 0 24 24" className="h-1/2 w-1/2" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M3 9h18" />
          <circle cx="8" cy="14" r="1.5" fill="currentColor" />
          <path d="M12 14h5" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className="h-1/2 w-1/2" fill="currentColor">
          <path d="M6 2.5h8l5 5V20a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20V4A1.5 1.5 0 0 1 6.5 2.5Z" />
        </svg>
      )}
    </div>
  );
}

/** Wide module banner (Module 3: Control Flow in Python). */
export function ModuleBanner({ lines, className }: { lines: string[]; className?: string }) {
  return (
    <div role="img" aria-label={`${lines[0]} ${lines[1]}`} className={cn("relative overflow-hidden rounded-lg", className)} style={{ background: "linear-gradient(135deg,#3b2a9e,#4f46e5 55%,#6d28d9)" }}>
      <svg viewBox="0 0 240 150" className="absolute left-[2%] top-1/2 h-[80%] w-[44%] -translate-y-1/2" aria-hidden="true">
        <rect x="95" y="10" width="40" height="40" rx="6" transform="rotate(45 115 30)" fill="#8b5cf6" stroke="#ddd6fe" strokeWidth="3" />
        <path d="M115 30v6M112 33h6" stroke="#fff" strokeWidth="3" />
        <path d="M115 58v28M60 70h110M60 70v28M170 70v28" stroke="#fff" strokeWidth="3" fill="none" />
        <path d="M54 94l6 8 6-8M109 82l6 8 6-8M164 94l6 8 6-8" fill="#fff" />
        <rect x="40" y="104" width="40" height="28" rx="4" fill="#facc15" />
        <rect x="150" y="104" width="40" height="28" rx="4" fill="#2dd4bf" />
        <rect x="98" y="112" width="34" height="26" rx="4" fill="#3b82f6" />
        {[112, 120].map((y) => (
          <g key={y}>
            <rect x="48" y={y} width="24" height="3" rx="1.5" fill="#fff" />
            <rect x="158" y={y} width="24" height="3" rx="1.5" fill="#fff" />
          </g>
        ))}
      </svg>
      <div className="absolute left-[49%] right-3 top-1/2 -translate-y-1/2 text-white" style={{ containerType: "inline-size" }}>
        <p className="text-[clamp(16px,13cqw,30px)] font-bold leading-tight">{lines[0]}</p>
        <p className="text-[clamp(16px,13cqw,30px)] font-bold leading-tight">{lines[1]}</p>
        <div className="mt-3 space-y-1 text-[clamp(11px,7.6cqw,17px)] text-[#e0e7ff]">
          {lines.slice(2).map((l) => (
            <p key={l}>{l}</p>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Trophy({ className }: { className?: string }) {
  return (
    <div className={cn("relative flex items-center justify-center rounded-full bg-[#e8f0fd]", className)} aria-hidden="true">
      <Confetti />
      <svg viewBox="0 0 120 120" className="relative h-[62%] w-[62%]">
        <path d="M30 22h60v10c0 20-12 34-30 36-18-2-30-16-30-36Z" fill="#fbbf24" />
        <path d="M30 26H16c0 14 8 24 20 26M90 26h14c0 14-8 24-20 26" stroke="#f59e0b" strokeWidth="6" fill="none" />
        <path d="m60 30 5 10 11 1.5-8 7.5 2 11-10-5.5-10 5.5 2-11-8-7.5 11-1.5Z" fill="#fff" />
        <rect x="54" y="68" width="12" height="16" fill="#f59e0b" />
        <rect x="40" y="84" width="40" height="8" rx="3" fill="#fbbf24" />
        <rect x="34" y="92" width="52" height="12" rx="4" fill="#1e3a8a" />
      </svg>
    </div>
  );
}

export function Confetti({ className }: { className?: string }) {
  const bits = [
    [8, 20, "#1a5cff", 20],
    [88, 12, "#ef4444", -30],
    [92, 60, "#22c55e", 40],
    [6, 70, "#7c3aed", -20],
    [20, 90, "#f59e0b", 10],
    [78, 88, "#1a5cff", -45],
    [50, 4, "#22c55e", 0],
    [96, 36, "#f59e0b", 30],
  ] as const;
  return (
    <svg viewBox="0 0 100 100" className={cn("pointer-events-none absolute -inset-3 h-[calc(100%+24px)] w-[calc(100%+24px)]", className)} aria-hidden="true">
      {bits.map(([x, y, c, rot], i) => (
        <rect key={i} x={x} y={y} width="5" height="2.5" rx="1" fill={c} transform={`rotate(${rot} ${x} ${y})`} />
      ))}
    </svg>
  );
}

export function SuccessCheck({ className }: { className?: string }) {
  return (
    <div className={cn("relative flex items-center justify-center", className)} aria-hidden="true">
      <Confetti />
      <svg viewBox="0 0 100 100" className="relative h-[82%] w-[82%]">
        <circle cx="50" cy="50" r="46" fill="#16a34a" />
        <path d="M29 51l14 14 29-30" stroke="#fff" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </svg>
    </div>
  );
}

export function LearnerIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 150" className={className} aria-hidden="true">
      <path d="M20 100c-6-18 4-34 12-38 4 14 2 28-12 38Z" fill="#16a34a" />
      <path d="M34 106c4-16 18-24 26-24-2 14-12 24-26 24Z" fill="#22c55e" />
      <rect x="22" y="104" width="22" height="22" rx="4" fill="#1e3a8a" />
      <ellipse cx="160" cy="128" rx="22" ry="8" fill="#93c5fd" />
      <ellipse cx="176" cy="124" rx="14" ry="10" fill="#bfdbfe" />
      <path d="M78 128c0-22 18-36 38-36s32 14 32 36Z" fill="#1d4ed8" />
      <circle cx="112" cy="64" r="15" fill="#fcd9b6" />
      <path d="M96 60c0-14 10-20 18-20s16 6 16 16c-6-4-18-4-34 4Z" fill="#1e293b" />
      <rect x="92" y="96" width="46" height="28" rx="3" fill="#1e293b" />
      <rect x="80" y="122" width="72" height="6" rx="3" fill="#334155" />
      <circle cx="115" cy="110" r="3" fill="#94a3b8" />
    </svg>
  );
}

export function ClockDoc({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center justify-center rounded-full bg-[#e8f0fd]", className)} aria-hidden="true">
      <svg viewBox="0 0 100 100" className="h-[78%] w-[78%]">
        <circle cx="42" cy="44" r="26" fill="#fff" stroke="#1a5cff" strokeWidth="6" />
        <path d="M42 30v15l10 6" stroke="#1a5cff" strokeWidth="6" strokeLinecap="round" fill="none" />
        <rect x="56" y="50" width="28" height="36" rx="4" fill="#1a5cff" />
        <rect x="62" y="60" width="16" height="3" rx="1.5" fill="#fff" />
        <rect x="62" y="68" width="16" height="3" rx="1.5" fill="#fff" />
        <rect x="62" y="76" width="10" height="3" rx="1.5" fill="#fff" />
      </svg>
    </div>
  );
}

const certThemes = {
  blue: ["#1a5cff", "#dbeafe"],
  teal: ["#0d9488", "#ccfbf1"],
  purple: ["#7c3aed", "#ede9fe"],
  gold: ["#d97706", "#fef3c7"],
} as const;

export function CertificateThumb({ theme, className, name, title, date, passed }: { theme: keyof typeof certThemes; className?: string; name?: string; title?: string; date?: string; passed?: boolean }) {
  const [main, soft] = certThemes[theme];
  const id = `cert-${theme}`;
  const corner = (t: string) => (
    <g transform={t}>
      <path d="M0 0h30L0 30Z" fill={main} />
      <path d="M0 0h18L0 18Z" fill="#fff" opacity="0.28" />
    </g>
  );
  return (
    <svg viewBox="0 0 172 122" className={className} role="img" aria-label={`Certificate of completion${title ? ` for ${title}` : ""}`}>
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor={soft} stopOpacity="0.55" />
        </linearGradient>
        <radialGradient id={`${id}-gold`} cx="0.35" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#fde68a" />
          <stop offset="0.55" stopColor="#fbbf24" />
          <stop offset="1" stopColor="#d97706" />
        </radialGradient>
      </defs>
      <rect x="0.5" y="0.5" width="171" height="121" rx="3" fill={`url(#${id}-bg)`} stroke={main} strokeWidth="1" />
      <rect x="5" y="5" width="162" height="112" rx="1.5" fill="none" stroke={main} strokeWidth="1.6" />
      <rect x="8" y="8" width="156" height="106" rx="1" fill="none" stroke={main} strokeWidth="0.5" strokeDasharray="1.5 1.2" opacity="0.7" />
      {corner("translate(5 5)")}
      {corner("translate(167 117) rotate(180)")}
      <path d="M167 5h-16l16 16Z" fill={soft} />
      <path d="M5 117h16L5 101Z" fill={soft} />

      <g transform="translate(66 12)">
        <path d="M5 0 9.3 2.5v5L5 10 .7 7.5v-5Z" fill="#1a5cff" />
        <circle cx="5" cy="5" r="1.8" fill="#fff" />
        <text x="12.5" y="7.4" fontSize="6.4" fontWeight="800" fill="#1a3fb8" fontFamily="Inter, Arial, sans-serif">
          Proshikhon
        </text>
      </g>
      <text x="86" y="37" textAnchor="middle" fontSize="12.5" fontWeight="900" letterSpacing="0.6" fill="#0d1b52" fontFamily="Inter, Arial, sans-serif">
        CERTIFICATE
      </text>
      <line x1="44" y1="41.5" x2="62" y2="41.5" stroke={main} strokeWidth="0.6" />
      <line x1="110" y1="41.5" x2="128" y2="41.5" stroke={main} strokeWidth="0.6" />
      <text x="86" y="43.4" textAnchor="middle" fontSize="4.6" fontWeight="700" letterSpacing="0.8" fill="#0d1b52" fontFamily="Inter, Arial, sans-serif">
        OF COMPLETION
      </text>
      <text x="86" y="53" textAnchor="middle" fontSize="3.6" fill="#4b5a7a" fontFamily="Inter, Arial, sans-serif">
        This is to certify that
      </text>
      <text x="86" y="63" textAnchor="middle" fontSize="7.4" fontWeight="700" fontStyle="italic" fill="#0d1b52" fontFamily="Georgia, 'Times New Roman', serif">
        {name ?? "Learner Name"}
      </text>
      <line x1="48" y1="66" x2="124" y2="66" stroke="#9aa6bd" strokeWidth="0.5" />
      <text x="86" y="72.5" textAnchor="middle" fontSize="3.4" fill="#4b5a7a" fontFamily="Inter, Arial, sans-serif">
        {passed ? "has successfully passed" : "has successfully completed"}
      </text>
      <text x="86" y="79" textAnchor="middle" fontSize="4.6" fontWeight="700" fill={main} fontFamily="Inter, Arial, sans-serif">
        {title && title.length > 34 ? `${title.slice(0, 33)}…` : title ?? "Course Title"}
      </text>

      {date && (
        <text x="42" y="98" textAnchor="middle" fontSize="3.6" fontWeight="600" fill="#0d1b52" fontFamily="Inter, Arial, sans-serif">
          {date}
        </text>
      )}
      <line x1="26" y1="100" x2="58" y2="100" stroke="#9aa6bd" strokeWidth="0.5" />
      <text x="42" y="105" textAnchor="middle" fontSize="3" fill="#4b5a7a" fontFamily="Inter, Arial, sans-serif">
        Date
      </text>
      <path d="M72 97c3-5 5-5 6-1s3 3 5-2 3 1 5 2 4-4 6-1" stroke="#0d1b52" strokeWidth="0.7" fill="none" />
      <line x1="68" y1="100" x2="104" y2="100" stroke="#9aa6bd" strokeWidth="0.5" />
      <text x="86" y="105" textAnchor="middle" fontSize="3" fill="#4b5a7a" fontFamily="Inter, Arial, sans-serif">
        Director, Proshikhon
      </text>

      <g transform="translate(138 92)">
        <path d="M-6 6-10 22-5 19-2 24 1 9" fill={main} />
        <path d="M6 6 10 22 5 19 2 24-1 9" fill={main} opacity="0.85" />
        {[...Array(16)].map((_, i) => {
          const a = (i / 16) * Math.PI * 2;
          return <circle key={i} cx={Math.round(Math.cos(a) * 1050) / 100} cy={Math.round(Math.sin(a) * 1050) / 100} r="2" fill="#f59e0b" />;
        })}
        <circle r="10.5" fill={`url(#${id}-gold)`} />
        <circle r="7.6" fill="none" stroke="#fff7d6" strokeWidth="0.6" />
        <path d="m0-4.6 1.4 2.9 3.1.4-2.3 2.2.6 3.1L0 2.5-2.8 4l.6-3.1-2.3-2.2 3.1-.4Z" fill="#fff7d6" />
      </g>
    </svg>
  );
}

/** Full-size standard certificate (details page, full screen and print). Drawn as SVG so it stays crisp at any size. */
export function CertificateDocument({
  name,
  title,
  date,
  kind,
  className,
}: {
  theme?: keyof typeof certThemes;
  name: string;
  title: string;
  date: string;
  kind: "course" | "module" | "exam";
  certId?: string;
  className?: string;
}) {
  const lead = kind === "exam" ? "has successfully passed the" : kind === "module" ? "has successfully completed the module" : "has successfully completed the course";
  const sans = "Inter, 'Segoe UI', Arial, sans-serif";
  const navy = "#0f1f6b";
  /** Faceted blue corner ornament (top-left orientation). */
  const corner = (t: string) => (
    <g transform={t}>
      <path d="M0 0h92L0 92Z" fill="#1d5ef5" />
      <path d="M0 0h92L46 20Z" fill="#3d7bff" />
      <path d="M0 0l46 20L0 92Z" fill="#1649d6" />
      <path d="M0 0l46 20-8 30Z" fill="#6aa0ff" />
      <path d="M46 20 92 0 64 18Z" fill="#9cc2ff" />
      <path d="M46 20 38 50 0 92 20 46Z" fill="#2a6bff" opacity="0.85" />
      <path d="M8 8h58L8 66Z" fill="none" stroke="#dbe8ff" strokeWidth="1.2" opacity="0.7" />
      <path d="M100 6h26M6 100v26" stroke="#b9d0ff" strokeWidth="2" />
    </g>
  );
  return (
    <svg viewBox="0 0 900 600" className={className} role="img" aria-label={`Certificate of completion — ${name}, ${title}`}>
      <defs>
        <linearGradient id="cd-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.6" stopColor="#f5f8ff" />
          <stop offset="1" stopColor="#e9f0fd" />
        </linearGradient>
        <radialGradient id="cd-gold" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#fff1a8" />
          <stop offset="0.45" stopColor="#f8c33a" />
          <stop offset="1" stopColor="#d18a06" />
        </radialGradient>
        <linearGradient id="cd-ribbon" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2f6bff" />
          <stop offset="1" stopColor="#1640c9" />
        </linearGradient>
      </defs>

      <rect width="900" height="600" fill="url(#cd-bg)" />
      <rect x="3" y="3" width="894" height="594" fill="none" stroke="#1d5ef5" strokeWidth="6" />
      <rect x="18" y="18" width="864" height="564" fill="none" stroke="#b7ccf5" strokeWidth="1.5" />
      {corner("translate(3 3)")}
      {corner("translate(897 3) scale(-1 1)")}
      {corner("translate(3 597) scale(1 -1)")}
      {corner("translate(897 597) scale(-1 -1)")}

      <g transform="translate(340 44)">
        <path d="M26 0 50 13v26L26 52 2 39V13Z" fill="#1d5ef5" />
        <path d="M26 0 50 13 26 26 2 13Z" fill="#4f8bff" />
        <path d="M26 26 50 13v26L26 52Z" fill="#1238b8" />
        <path d="M20 19c6-5 16-2 16 7s-10 12-16 7" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" />
        <text x="60" y="30" fontSize="31" fontWeight="700" fill="#1a46c9" fontFamily={sans} letterSpacing="-0.5">
          Proshikhon
        </text>
        <text x="61" y="48" fontSize="13" fontWeight="800" fill="#1a46c9" fontFamily={sans}>
          Learn•Grow•Perform
        </text>
      </g>

      <text x="450" y="172" textAnchor="middle" fontSize="64" fontWeight="900" textLength="424" lengthAdjust="spacingAndGlyphs" fill={navy} fontFamily={sans}>
        CERTIFICATE
      </text>
      <text x="450" y="212" textAnchor="middle" fontSize="27" fontWeight="800" textLength="262" lengthAdjust="spacingAndGlyphs" fill={navy} fontFamily={sans}>
        OF COMPLETION
      </text>
      <text x="450" y="262" textAnchor="middle" fontSize="20" fill="#0d1b52" fontFamily={sans}>
        This is to certify that
      </text>
      <text x="450" y="316" textAnchor="middle" fontSize="40" fontWeight="800" fill={navy} fontFamily={sans}>
        {name}
      </text>
      <line x1="238" y1="340" x2="662" y2="340" stroke="#8ea4cf" strokeWidth="1.4" />
      <text x="450" y="378" textAnchor="middle" fontSize="20" fill="#0d1b52" fontFamily={sans}>
        {lead}
      </text>
      <text x="450" y="410" textAnchor="middle" fontSize="23" fontWeight="800" fill={navy} fontFamily={sans}>
        {title}
      </text>
      <text x="450" y="444" textAnchor="middle" fontSize="18" fill="#1f3a9f" fontFamily={sans}>
        We appreciate your dedication and commitment to learning.
      </text>

      <text x="245" y="512" textAnchor="middle" fontSize="16" fill="#0d1b52" fontFamily={sans}>
        {date}
      </text>
      <line x1="160" y1="522" x2="330" y2="522" stroke="#8ea4cf" strokeWidth="1.4" />
      <text x="245" y="545" textAnchor="middle" fontSize="13" fill="#1f2f5c" fontFamily={sans}>
        Date of Completion
      </text>

      <g fill="none" stroke="#0d1b52" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M610 516c4-14 10-30 14-34 4-3 4 8 0 22-2 8-4 12-6 12" />
        <path d="M611 500c6-2 14-2 20 0" />
        <path d="M628 510c2-4 4-6 6-4m6 4h2m4 0h2" />
        <path d="M660 506c0-10 6-18 12-14 4 3-2 10-8 11 6 1 8 6 14 6 4 0 6-6 8-6s0 6 4 6 4-6 6-6 2 6 6 6 4-6 6-6 0 6 4 6 6-4 10-8" />
      </g>
      <line x1="600" y1="522" x2="780" y2="522" stroke="#8ea4cf" strokeWidth="1.4" />
      <text x="690" y="542" textAnchor="middle" fontSize="14" fontWeight="600" fill="#0d1b52" fontFamily={sans}>
        Dr. A. Rahman
      </text>
      <text x="690" y="560" textAnchor="middle" fontSize="13" fill="#1f2f5c" fontFamily={sans}>
        Director, Proshikhon
      </text>

      <g transform="translate(738 138)">
        <path d="M-24 30-44 106-22 94-8 116 8 42" fill="url(#cd-ribbon)" />
        <path d="M24 30 44 106 22 94 8 116-8 42" fill="url(#cd-ribbon)" />
        <path d="M-24 30-44 106-22 94Z" fill="#0f2f9e" opacity="0.35" />
        {[...Array(28)].map((_, i) => {
          const a = (i / 28) * Math.PI * 2;
          return <circle key={i} cx={Math.round(Math.cos(a) * 5200) / 100} cy={Math.round(Math.sin(a) * 5200) / 100} r="7.5" fill="#e9a613" />;
        })}
        <circle r="52" fill="url(#cd-gold)" />
        <circle r="42" fill="none" stroke="#fde68a" strokeWidth="2.5" />
        <circle r="38" fill="#f2b420" />
        <circle r="38" fill="url(#cd-gold)" opacity="0.6" />
        <path d="m0-25 7.3 15 16.5 2.4-12 11.6 2.8 16.4L0 12.6l-14.6 7.8 2.8-16.4-12-11.6 16.5-2.4Z" fill="#d18a06" />
        <path d="m0-25 7.3 15 16.5 2.4-12 11.6 2.8 16.4L0 12.6l-14.6 7.8 2.8-16.4-12-11.6 16.5-2.4Z" fill="#f9d25b" transform="scale(0.86)" />
      </g>
    </svg>
  );
}

export function Seal({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 120" className={className} aria-hidden="true">
      <path d="M30 70 18 116l16-8 10 12 8-44M70 70l12 46-16-8-10 12-8-44" fill="#1a5cff" />
      <circle cx="50" cy="48" r="40" fill="#fbbf24" />
      <circle cx="50" cy="48" r="30" fill="#f59e0b" />
      <path d="m50 26 7 14 15 2-11 10 3 15-14-7-14 7 3-15-11-10 15-2Z" fill="#fde68a" />
    </svg>
  );
}

export function MountainScene({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1200 200" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e9f2ff" />
          <stop offset="1" stopColor="#c9dcf7" />
        </linearGradient>
        <linearGradient id="far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9fbde8" />
          <stop offset="1" stopColor="#6f97d6" />
        </linearGradient>
        <linearGradient id="near" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3d63b8" />
          <stop offset="1" stopColor="#1c3a86" />
        </linearGradient>
      </defs>
      <rect width="1200" height="200" fill="url(#sky)" />
      <path d="M0 186 160 176 300 182 430 168 520 150 590 120 650 138 720 84 790 118 850 70 910 104 960 40 1020 92 1080 62 1140 96 1200 78V200H0Z" fill="url(#far)" opacity="0.75" />
      <path d="M720 84 736 98 752 92 790 118 766 110 744 114Z M850 70 866 86 884 80 910 104 886 96 866 100Z M960 40 980 60 1000 52 1020 92 994 80 974 86Z" fill="#fff" opacity="0.9" />
      <path d="M0 196 240 190 420 194 560 180 640 164 700 176 780 140 860 170 930 128 990 112 1060 150 1120 130 1200 146V200H0Z" fill="url(#near)" />
      <path d="M990 112 1006 128 1022 122 1040 138 1018 132 1002 138Z" fill="#fff" opacity="0.85" />
      <g transform="translate(960 22)">
        <circle cx="0" cy="0" r="4" fill="#0d1b52" />
        <path d="M-3 4h6l2 14h-4l-1-7-1 7h-4Z" fill="#0d1b52" />
      </g>
    </svg>
  );
}

/** Title-card slide shown in the video player (course logo, big title, tagline and code). */
export function LessonSlide({ cover, title, tagline, code, className, thumbnailFileId }: { cover: CoverArt; title: string; tagline?: string; code?: string[]; className?: string; thumbnailFileId?: string }) {
  const words = title.split(" ");
  const half = Math.max(1, Math.floor(words.length / 2));
  if (thumbnailFileId) {
    return (
      <div className={cn("relative aspect-[16/7.2] w-full overflow-hidden bg-[#0b1b4d]", className)} style={{ containerType: "inline-size" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={studioFileHref(thumbnailFileId, true)}
          alt={`${title} cover`}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent flex flex-col justify-end p-5 md:p-8">
          <p className="text-[clamp(16px,4.5cqw,36px)] font-bold leading-tight text-white drop-shadow-md">{title}</p>
          {tagline && <p className="mt-1 text-[clamp(11px,2.2cqw,18px)] text-[#dbeafe] drop-shadow">{tagline}</p>}
        </div>
      </div>
    );
  }
  return (
    <div className={cn("relative aspect-[16/7.2] w-full overflow-hidden", className)} style={{ containerType: "inline-size", background: "radial-gradient(circle at 30% 40%, #173a7a 0, #0b1b3f 55%, #081430 100%)" }}>
      <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "linear-gradient(#3b82f6 1px, transparent 1px), linear-gradient(90deg, #3b82f6 1px, transparent 1px)", backgroundSize: "80px 80px" }} />
      <div className="absolute left-[5%] top-1/2 h-[46%] -translate-y-1/2">
        {cover === "python" ? <PythonLogo className="h-full" /> : <CourseCover art={cover} title={title} className="aspect-square h-full rounded-2xl" />}
      </div>
      <div className="absolute left-[31%] top-1/2 max-w-[42%] -translate-y-1/2 text-white">
        <p className="text-[clamp(14px,5.6cqw,52px)] font-bold leading-tight">{words.slice(0, half).join(" ")}</p>
        <p className="text-[clamp(14px,5.6cqw,52px)] font-bold leading-tight">{words.slice(half).join(" ")}</p>
        {tagline && <p className="mt-3 text-[clamp(10px,2.3cqw,22px)] text-[#dbeafe]">{tagline}</p>}
      </div>
      {code && code.length > 0 && (
        <pre className="absolute right-[4%] top-1/2 hidden -translate-y-1/2 border-l border-white/10 pl-5 font-mono text-[clamp(8px,1.55cqw,16px)] leading-[1.9] text-[#dbeafe] md:block">{code.join("\n")}</pre>
      )}
    </div>
  );
}

export function MicTile({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center justify-center rounded-3xl bg-gradient-to-br from-[#4f7dff] to-[#3b3fd8] shadow-[0_0_60px_rgba(59,130,246,.45)]", className)} aria-hidden="true">
      <svg viewBox="0 0 64 64" className="h-1/2 w-1/2" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round">
        <rect x="22" y="6" width="20" height="34" rx="10" />
        <path d="M14 30c0 10 8 18 18 18s18-8 18-18M32 48v10M22 58h20" />
      </svg>
    </div>
  );
}

export function MiniMountains({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 70" className={className} aria-hidden="true">
      <path d="M0 70 40 34 62 52 96 12 124 40 160 22V70Z" fill="#bcd3f5" />
      <path d="M40 70 78 40 96 52 124 26 160 50V70Z" fill="#8fb2ea" />
      <path d="M96 12v-14" stroke="#0d1b52" strokeWidth="1.5" />
      <path d="M96-2l12 4-12 4Z" fill="#ef4444" />
    </svg>
  );
}

export function Waveform({ progress, className }: { progress: number; className?: string }) {
  const bars = 72;
  return (
    <svg viewBox={`0 0 ${bars * 6} 60`} preserveAspectRatio="none" className={className} aria-hidden="true">
      {[...Array(bars)].map((_, i) => {
        const h = Math.round((8 + Math.abs(Math.sin(i * 1.7) * 22 + Math.sin(i * 0.45) * 18) + (i % 9 === 0 ? 10 : 0)) * 100) / 100;
        return <rect key={i} x={i * 6} y={30 - h / 2} width="3" height={h} rx="1.5" fill={i / bars <= progress ? "#e0e7ff" : "#3b82f6"} opacity={i / bars <= progress ? 1 : 0.75} />;
      })}
    </svg>
  );
}
