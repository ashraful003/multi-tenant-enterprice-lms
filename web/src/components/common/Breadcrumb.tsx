import { ChevronRight } from "lucide-react";

interface BreadcrumbProps {
  items: string[];
  activeLabel: string;
}

export function Breadcrumb({ items, activeLabel }: BreadcrumbProps) {
  return (
    <nav className="flex flex-wrap items-center gap-2 text-sm text-slate-500" aria-label="Breadcrumb">
      {items.map((item) => (
        <span key={item} className="flex items-center gap-2">
          <span>{item}</span>
          <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
        </span>
      ))}
      <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700">{activeLabel}</span>
    </nav>
  );
}
