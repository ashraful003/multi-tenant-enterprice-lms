import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { HeroBackdrop } from "./HeroBackdrop";

export interface BannerStat {
  icon: LucideIcon;
  label: string;
}

interface PageBannerProps {
  heading: ReactNode;
  emoji?: string;
  badge?: string;
  description: string;
  stats: BannerStat[];
  sideText: string;
}

export function PageBanner({ heading, emoji, badge, description, stats, sideText }: PageBannerProps) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-[#dce9fd] bg-[linear-gradient(90deg,#edf4ff_0%,#e9f2ff_50%,#e3eefd_100%)] px-5 py-6 text-[#0a1636] shadow-card sm:px-8 sm:py-7">
      <HeroBackdrop />

      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-xl">
          <h2 className="flex flex-wrap items-center gap-2.5 text-2xl font-bold sm:text-[28px]">
            {heading} {emoji}
            {badge && (
              <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700 sm:text-sm">
                {badge}
              </span>
            )}
          </h2>
          <p className="mt-1.5 text-sm text-[#33476b] sm:text-[15px]">{description}</p>
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#33476b]">
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <span key={stat.label} className="flex items-center gap-1.5">
                  <Icon className="h-4 w-4 text-[#1a5cff]" />
                  {stat.label}
                </span>
              );
            })}
          </div>
        </div>

        <div className="relative max-w-[220px] text-right text-sm leading-snug text-[#1e3a6e] lg:pr-4">
          <p>{sideText}</p>
          <span className="mt-2 inline-block h-0.5 w-10 rounded-full bg-[#1e3a6e]" />
        </div>
      </div>
    </div>
  );
}
