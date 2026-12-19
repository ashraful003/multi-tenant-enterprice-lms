"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Building2, FileSearch, Palette, Settings } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface Tab { label: string; href: string; icon: ReactNode }

const GROUPS: Record<"reports" | "settings", Tab[]> = {
  reports: [
    { label: "Reports", href: "/reports", icon: <BarChart3 className="h-4 w-4" /> },
    { label: "Audit Reports & Exports", href: "/reports/audit", icon: <FileSearch className="h-4 w-4" /> },
  ],
  settings: [
    { label: "Settings", href: "/settings", icon: <Settings className="h-4 w-4" /> },
    { label: "Organization Profile", href: "/settings/organization", icon: <Building2 className="h-4 w-4" /> },
    { label: "Branding Settings", href: "/settings/branding", icon: <Palette className="h-4 w-4" /> },
  ],
};

/** links between related screens (Reports ↔ Audit, Settings ↔ Organization Profile ↔ Branding) */
export function SectionTabs({ group }: { group: keyof typeof GROUPS }) {
  const pathname = usePathname();
  return (
    <nav aria-label={group === "reports" ? "Report pages" : "Settings pages"} className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
      {GROUPS[group].map((t) => {
        const active = pathname === t.href;
        return (
          <Link key={t.href} href={t.href} aria-current={active ? "page" : undefined} className={cn("inline-flex items-center gap-2 rounded-xl px-4 py-2 text-[13px] font-semibold transition", active ? "bg-[#1a5cff] text-white shadow-sm" : "text-[#1a3a8a] hover:bg-[#eef4ff]")}>
            {t.icon}{t.label}
          </Link>
        );
      })}
    </nav>
  );
}
