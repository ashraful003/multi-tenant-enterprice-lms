import { cn } from "@/lib/utils";
import type { StatusTone } from "@/lib/types";

const toneStyles: Record<StatusTone, string> = {
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  danger: "bg-rose-500",
  info: "bg-blue-500",
  neutral: "bg-slate-400",
};

interface ProgressBarProps {
  value: number;
  tone?: StatusTone;
  className?: string;
  trackClassName?: string;
}

export function ProgressBar({ value, tone = "info", className, trackClassName }: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-slate-100", trackClassName, className)}>
      <div
        className={cn("h-full rounded-full transition-all", toneStyles[tone])}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
