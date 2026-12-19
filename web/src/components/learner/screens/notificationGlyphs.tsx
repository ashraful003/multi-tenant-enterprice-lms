import { BarChart3, CalendarDays, MessageSquare, Megaphone, Play, Trophy, Users } from "lucide-react";
import type { NotificationIcon } from "@/lib/learner/content";
import { cn } from "@/lib/utils";

const styles: Record<NotificationIcon, { bg: string; fg: string }> = {
  assignment: { bg: "bg-[#fde6e6]", fg: "text-[#ef4444]" },
  module: { bg: "bg-[#dcf5e6]", fg: "text-[#16a34a]" },
  exam: { bg: "bg-[#efe7fd]", fg: "text-[#7c3aed]" },
  certificate: { bg: "bg-[#fdf1d8]", fg: "text-[#f0a30a]" },
  announcement: { bg: "bg-[#e3ecfd]", fg: "text-[#1a5cff]" },
  reminder: { bg: "bg-[#fde6e6]", fg: "text-[#ef4444]" },
  message: { bg: "bg-[#dcf5e6]", fg: "text-[#16a34a]" },
  enrolled: { bg: "bg-[#efe7fd]", fg: "text-[#7c3aed]" },
};

export function NotificationGlyph({ icon, small }: { icon: NotificationIcon; small?: boolean }) {
  const s = styles[icon];
  const cls = small ? "h-5 w-5" : "h-7 w-7";
  return (
    <span className={cn("flex flex-none items-center justify-center rounded-full", s.bg, s.fg, small ? "h-10 w-10" : "h-14 w-14")} aria-hidden="true">
      {icon === "assignment" && <DocGlyph className={cls} />}
      {icon === "module" && <Play className={cn(cls, "fill-current")} />}
      {icon === "exam" && <BarChart3 className={cls} strokeWidth={3} />}
      {icon === "certificate" && <Trophy className={cn(cls, "fill-current")} />}
      {icon === "announcement" && <Megaphone className={cn(cls, "fill-current")} />}
      {icon === "reminder" && <CalendarDays className={cls} strokeWidth={2.4} />}
      {icon === "message" && <MessageSquare className={cn(cls, "fill-current")} />}
      {icon === "enrolled" && <Users className={cn(cls, "fill-current")} />}
    </span>
  );
}

function DocGlyph({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className}>
      <path d="M6 2.5h8l5 5V20a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20V4A1.5 1.5 0 0 1 6.5 2.5Z" fill="currentColor" />
      <rect x="8" y="11" width="8" height="1.6" rx="0.8" fill="#fff" />
      <rect x="8" y="14.2" width="8" height="1.6" rx="0.8" fill="#fff" />
      <rect x="8" y="17.4" width="5" height="1.6" rx="0.8" fill="#fff" />
    </svg>
  );
}
