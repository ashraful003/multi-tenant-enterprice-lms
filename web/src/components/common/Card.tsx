import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface CardProps {
  children: ReactNode;
  className?: string;
  noPadding?: boolean;
}

export function Card({ children, className, noPadding }: CardProps) {
  return (
    <div
      className={cn(
        "rounded-xl border border-slate-100 bg-white shadow-card",
        !noPadding && "p-5",
        className,
      )}
    >
      {children}
    </div>
  );
}

interface CardHeaderProps {
  title: string;
  action?: ReactNode;
  className?: string;
}

export function CardHeader({ title, action, className }: CardHeaderProps) {
  return (
    <div className={cn("mb-4 flex items-center justify-between gap-3", className)}>
      <h3 className="text-base font-semibold text-ink-900">{title}</h3>
      {action}
    </div>
  );
}

export function ViewAllLink({ onClick, label = "View all" }: { onClick?: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-sm font-medium text-brand-600 hover:text-brand-700"
    >
      {label}
    </button>
  );
}
