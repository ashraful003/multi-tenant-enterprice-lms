import type { ReactNode } from "react";
import { HeroBackdrop } from "./HeroBackdrop";
import type { BannerStat } from "./PageBanner";

interface PageHeroProps {
  breadcrumb?: string;
  heading: string;
  emoji?: string;
  badge?: string;
  badgeAbove?: boolean;
  description: string;
  stats?: BannerStat[];
  quote?: string;
  sideText?: string;
  sideTextUnderline?: boolean;
  sideLines?: string[];
  sideLinesAccentFrom?: number;
  sideDescription?: string;
  /** "light": blue, medium-weight, left-aligned side lines (Platform Admin screens 6–11) */
  sideTone?: "bold" | "light";
  actions?: ReactNode;
}

export function PageHero({
  breadcrumb,
  heading,
  emoji,
  badge,
  badgeAbove,
  description,
  stats,
  quote,
  sideText,
  sideTextUnderline,
  sideLines,
  sideLinesAccentFrom = 3,
  sideDescription,
  sideTone = "bold",
  actions,
}: PageHeroProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#dce9fd] bg-[linear-gradient(90deg,#e8f2ff_0%,#ecf4ff_45%,#e3effe_100%)] px-6 py-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)] sm:px-8 sm:py-6">
      <HeroBackdrop />

      <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl">
          {breadcrumb && <p className="text-sm font-medium text-slate-500">{breadcrumb}</p>}
          {badge && badgeAbove && (
            <span className="mb-1.5 inline-block rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700 sm:text-sm">
              {badge}
            </span>
          )}
          <h2 className="mt-1 flex flex-wrap items-center gap-2.5 text-3xl font-bold text-ink-900 sm:text-4xl">
            {heading} {emoji}
            {badge && !badgeAbove && (
              <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700 sm:text-sm">
                {badge}
              </span>
            )}
          </h2>
          <p className="mt-2 max-w-xl text-sm text-slate-600 sm:text-[15px]">{description}</p>
          {stats && (
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
              {stats.map((stat) => {
                const Icon = stat.icon;
                return (
                  <span key={stat.label} className="flex items-center gap-1.5">
                    <Icon className="h-4 w-4 text-brand-500" />
                    {stat.label}
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {actions && <div className="flex flex-none flex-wrap items-start gap-2.5">{actions}</div>}

        {quote && (
          <blockquote className="max-w-[220px] flex-none text-right text-base font-medium italic leading-snug text-brand-700">
            &ldquo;{quote}&rdquo;
          </blockquote>
        )}
        {sideText && (
          <div className="max-w-[220px] flex-none text-right">
            <p className="text-sm leading-snug text-slate-600">{sideText}</p>
            {sideTextUnderline && (
              <span className="mt-2 inline-block h-0.5 w-10 rounded-full bg-brand-300" />
            )}
          </div>
        )}
        {sideLines && (
          <div className={sideTone === "light" ? "max-w-[220px] flex-none text-left leading-tight" : "max-w-[240px] flex-none text-right leading-tight"}>
            {sideLines.map((line, i) => (
              <p
                key={line}
                className={
                  sideTone === "light"
                    ? "text-[17px] font-medium text-[#1d4ed8]"
                    : i < sideLinesAccentFrom
                      ? "text-lg font-bold text-ink-900 sm:text-xl"
                      : "text-lg font-bold text-brand-600 sm:text-xl"
                }
              >
                {line}
              </p>
            ))}
            {sideDescription && (
              <>
                <span className="mt-2 inline-block h-0.5 w-10 rounded-full bg-brand-300" />
                <p className={sideTone === "light" ? "mt-2 text-[12.5px] leading-snug text-[#33476b]" : "mt-2 text-sm leading-snug text-slate-500"}>{sideDescription}</p>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
