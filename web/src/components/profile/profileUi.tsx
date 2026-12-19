"use client";

import type { ReactNode } from "react";
import { Heart, Link2 } from "lucide-react";
import { BarsSolid, GraduationCapSolid, UserCircleSolid } from "@/components/layout/learner/LearnerIcons";
import { cn } from "@/lib/utils";

export const NAVY = "text-[#0d1b52]";

export const inputClass =
  "h-10 w-full rounded-md border border-[#cfd8e8] bg-white px-4 text-[15px] text-[#0d1b52] placeholder:text-slate-400 focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20";

export function HeartIcon({ className }: { className?: string }) {
  return <Heart className={className} strokeWidth={2.2} />;
}

export function LinkIcon({ className }: { className?: string }) {
  return <Link2 className={cn(className, "-rotate-45")} strokeWidth={2.4} />;
}

export const profileSections = [
  { id: "personal", label: "Personal Information", icon: UserCircleSolid },
  { id: "education", label: "Education", icon: GraduationCapSolid },
  { id: "skills", label: "Skills", icon: BarsSolid },
  { id: "interests", label: "Interests", icon: HeartIcon },
  { id: "social", label: "Social Links", icon: LinkIcon },
] as const;

export type ProfileSectionId = (typeof profileSections)[number]["id"];

export function Panel({
  title,
  compact,
  action,
  id,
  children,
}: {
  title: ReactNode;
  compact?: boolean;
  action?: ReactNode;
  id?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 rounded-lg border border-[#e3e9f5] bg-white p-5 shadow-[0_1px_3px_rgba(13,27,82,0.05)]">
      <div className="flex items-center justify-between gap-3">
        <h3 className={cn("flex items-center gap-2.5 font-bold", NAVY, compact ? "text-lg" : "text-xl")}>{title}</h3>
        {action}
      </div>
      <div className={compact ? "mt-3" : "mt-4"}>{children}</div>
    </section>
  );
}

export function Field({ label, htmlFor, hint, children }: { label: string; htmlFor: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className={cn("mb-2 block text-[15px] font-medium", NAVY)}>
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-[#4b5a7a]">{hint}</p>}
    </div>
  );
}

export function formatDate(iso: string) {
  if (!iso) return "";
  const date = new Date(`${iso}T00:00:00`);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function resizeImage(file: File, size: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx || !side) return reject(new Error("Couldn't read that image."));
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Couldn't read that image."));
    };
    img.src = url;
  });
}
