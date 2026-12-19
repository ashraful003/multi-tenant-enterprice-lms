import { cn } from "@/lib/utils";
import type { StatusTone } from "@/lib/types";

const toneStyles: Record<StatusTone, string> = {
  success: "bg-emerald-50 text-emerald-600",
  warning: "bg-amber-50 text-amber-600",
  danger: "bg-rose-50 text-rose-600",
  info: "bg-blue-50 text-blue-600",
  neutral: "bg-slate-100 text-slate-600",
};

const dotStyles: Record<StatusTone, string> = {
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  danger: "bg-rose-500",
  info: "bg-blue-500",
  neutral: "bg-slate-400",
};

interface BadgeProps {
  label: string;
  tone?: StatusTone;
  withDot?: boolean;
  className?: string;
}

export function Badge({ label, tone = "neutral", withDot = true, className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap",
        toneStyles[tone],
        className,
      )}
    >
      {withDot && <span className={cn("h-1.5 w-1.5 rounded-full", dotStyles[tone])} />}
      {label}
    </span>
  );
}
