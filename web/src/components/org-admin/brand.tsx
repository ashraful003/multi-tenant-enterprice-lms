"use client";
/* eslint-disable @next/next/no-img-element -- previews show uploaded data-URL images, which next/image cannot optimize */

/** Shared by the Organization Profile and Branding Settings screens. */

export const DEFAULT_COVER = "/images/compliance-hero-bg.png";

/** reads an image upload, checks type and size, and scales it down so it stays small in the store */
export function readImage(file: File, opts: { maxMb: number; maxW: number; maxH: number; types?: string[] }): Promise<string> {
  const types = opts.types ?? ["image/png", "image/jpeg", "image/svg+xml", "image/webp"];
  return new Promise((resolve, reject) => {
    if (!types.includes(file.type)) return reject(new Error(`Unsupported file type — use ${types.map((t) => t.split("/")[1].replace("svg+xml", "svg").replace("x-icon", "ico").toUpperCase()).join(", ")}.`));
    if (file.size > opts.maxMb * 1024 * 1024) return reject(new Error(`File is larger than ${opts.maxMb} MB.`));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Couldn't read the file."));
    reader.onload = () => {
      const src = String(reader.result);
      if (file.type === "image/svg+xml" || file.type === "image/x-icon" || file.type === "image/vnd.microsoft.icon") return resolve(src);
      const img = new Image();
      img.onerror = () => reject(new Error("That file isn't a valid image."));
      img.onload = () => {
        const scale = Math.min(1, opts.maxW / img.width, opts.maxH / img.height);
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(src);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL(file.type === "image/jpeg" ? "image/jpeg" : "image/png", 0.86));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

/** opens a file picker and resolves with the chosen file */
export function pickFile(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.click();
  });
}

/** the hexagon mark (used as the default favicon) */
export function HexMark({ size = 28, color = "#2563EB" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 2 28 9v14l-12 7L4 23V9z" fill={color} />
      <path d="M16 2 28 9l-12 7L4 9z" fill="#ffffff" opacity="0.28" />
      <path d="M16 16v14l12-7V9z" fill="#000000" opacity="0.14" />
      <path d="M16 10.5 21 13.4v5.8L16 22l-5-2.8v-5.8z" fill="#ffffff" />
    </svg>
  );
}

/** the "A" logo mark (used as the default company logo) */
export function AMark({ size = 40, color = "#2563EB", accent = "#0EA5E9" }: { size?: number; color?: string; accent?: string }) {
  return (
    <svg width={size} height={size * 0.82} viewBox="0 0 50 41" aria-hidden="true">
      <path d="M25 0 50 41H38L25 18 12 41H0z" fill={color} />
      <path d="M25 18 38 41H26l-7-12z" fill={accent} opacity="0.85" />
    </svg>
  );
}

/** company logo: the uploaded image, or the default A mark with the organization name */
export function CompanyLogo({ src, name, tagline, color, accent, compact }: { src: string; name: string; tagline?: string; color: string; accent: string; compact?: boolean }) {
  if (src) return <img src={src} alt={`${name} logo`} className="max-h-full max-w-full object-contain" />;
  return (
    <span className="flex flex-col items-center leading-none">
      <AMark size={compact ? 26 : 40} color={color} accent={accent} />
      <span className={compact ? "mt-1 text-[11px] font-bold text-[#0f1b3d]" : "mt-1.5 text-[17px] font-bold text-[#0f1b3d]"}>{name}</span>
      {tagline && !compact && <span className="mt-0.5 text-[7px] text-slate-500">{tagline}</span>}
    </span>
  );
}

/** cursive rendering of a signatory's name, used when no signature image is uploaded */
export function SignatureText({ name, className = "" }: { name: string; className?: string }) {
  return <span className={className} style={{ fontFamily: "'Brush Script MT', 'Segoe Script', 'Lucida Handwriting', cursive" }}>{name}</span>;
}

export const isHex = (v: string) => /^#[0-9a-f]{6}$/i.test(v.trim());
