import Image from "next/image";
import Link from "next/link";
import type { ComponentType, ReactNode } from "react";

import { ArrowLeft } from "lucide-react";
import { Caveat } from "next/font/google";
import { cn } from "@/lib/utils";
import { AuthIllustration } from "./AuthIllustration";
import { BrandLogo } from "./BrandLogo";

const handwriting = Caveat({ subsets: ["latin"], weight: ["600"], display: "swap" });

export interface AuthFeature {
  icon: ComponentType<{ className?: string }>;
  tone: string;
  title: string;
  description: string;
}

interface AuthLayoutProps {
  backLink?: { href: string; label: string };
  heading: ReactNode;
  description: string;
  features: AuthFeature[];
  artwork?: {
    src: string;
    alt: string;
    width: number;
    height: number;
    handwritingClassName?: string;
  };
  showPlane?: boolean;
  children: ReactNode;
}

export function AccentWord({ children, underline }: { children: ReactNode; underline?: boolean | "short" }) {
  return (
    <span className="relative inline-block text-brand-600">
      {children}
      {underline === "short" && (
        <svg viewBox="0 0 200 10" preserveAspectRatio="none" className="absolute -bottom-2 left-[20%] h-2 w-[62%]" aria-hidden="true">
          <defs>
            <linearGradient id="accent-short" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" stopColor="#14b8a6" />
              <stop offset="1" stopColor="#2563eb" />
            </linearGradient>
          </defs>
          <path d="M3 8 C 60 1, 140 1, 197 5" stroke="url(#accent-short)" strokeWidth="4" fill="none" strokeLinecap="round" />
        </svg>
      )}
      {underline === true && (
        <svg viewBox="0 0 200 12" preserveAspectRatio="none" className="absolute -bottom-1.5 left-0 h-2.5 w-full" aria-hidden="true">
          <path d="M3 9 C 60 2, 140 2, 197 6" stroke="#2563eb" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </svg>
      )}
    </span>
  );
}

export function AuthLayout({ backLink, heading, description, features, artwork, showPlane, children }: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="flex h-16 flex-none items-center justify-between px-4 sm:h-[76px] sm:px-10 lg:px-14">
        <BrandLogo />
        {backLink && (
          <Link
            href={backLink.href}
            className="flex items-center gap-2 text-sm font-medium text-brand-600 hover:text-brand-700 sm:text-[15px]"
          >
            <ArrowLeft className="h-4 w-4" />
            {backLink.label}
          </Link>
        )}
      </header>

      <main className="relative flex flex-1 flex-col overflow-hidden bg-[#eef4fd]">
        <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 1440 900" preserveAspectRatio="none" aria-hidden="true">
          <path d="M620 0 C 540 180, 700 320, 640 520 C 600 660, 700 800, 760 900 L 1440 900 L 1440 0 Z" fill="#e3edfb" />
          <path d="M0 620 C 180 560, 260 700, 340 760 C 420 820, 520 820, 600 900 L 0 900 Z" fill="#dce8fa" />
          <path d="M900 0 C 1000 120, 1200 60, 1440 140 L 1440 0 Z" fill="#f4f8fe" />
        </svg>

        <div className="relative mx-auto grid w-full max-w-[1320px] flex-1 grid-cols-1 gap-10 px-4 py-8 sm:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)] lg:gap-14 lg:px-14 lg:py-0">
          <section className="relative flex max-w-[600px] flex-col lg:pt-10">
            {showPlane && <PaperPlane className="absolute right-0 top-16 hidden h-[150px] w-[130px] xl:block" />}
            <h1 className="text-[36px] font-extrabold leading-[1.1] tracking-tight text-[#0d1b52] sm:text-[44px]">{heading}</h1>
            <p className="mt-4 max-w-[400px] text-base leading-relaxed text-[#4b5a7a] sm:text-[17px]">{description}</p>

            <ul className="mt-7 space-y-3.5">
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <li key={feature.title} className="flex items-center gap-5">
                    <span className={cn("flex h-14 w-14 flex-none items-center justify-center rounded-full", feature.tone)}>
                      <Icon className="h-6 w-6" />
                    </span>
                    <span>
                      <span className="block text-base font-bold text-[#0d1b52]">{feature.title}</span>
                      <span className="mt-0.5 block text-sm text-[#4b5a7a]">{feature.description}</span>
                    </span>
                  </li>
                );
              })}
            </ul>

            <div className={cn("relative mt-auto hidden pt-8 lg:block", artwork ? "-ml-14 w-[calc(100%+5.5rem)]" : "pb-6")}>
              {artwork ? (
                <Image
                  src={artwork.src}
                  alt={artwork.alt}
                  width={artwork.width}
                  height={artwork.height}
                  priority
                  sizes="600px"
                  className="relative h-auto w-full [-webkit-mask-composite:source-in] [-webkit-mask-image:linear-gradient(to_right,transparent,#000_4%,#000_97.5%,transparent),linear-gradient(to_bottom,transparent,#000_14%)] [mask-composite:intersect] [mask-image:linear-gradient(to_right,transparent,#000_4%,#000_97.5%,transparent),linear-gradient(to_bottom,transparent,#000_14%)]"
                />
              ) : (
                <AuthIllustration className="relative w-full" />
              )}
              <div
                className={cn(
                  handwriting.className,
                  "absolute -rotate-[10deg] text-[28px] leading-[1.08] text-[#0d1b52] xl:text-[31px]",
                  artwork ? (artwork.handwritingClassName ?? "bottom-[56%] right-[9%]") : "right-[4%] top-[-22%]",
                )}
              >
                People
                <br />
                <span className="ml-1">Learn</span>
                <br />
                Organizations
                <br />
                <span className="ml-5">Grow</span>
                <svg viewBox="0 0 120 20" className="ml-3 mt-1 h-4 w-24" aria-hidden="true">
                  <path d="M6 16 C 40 8, 80 5, 116 2" stroke="#2563eb" strokeWidth="2.2" fill="none" strokeLinecap="round" />
                  <path d="M22 18 C 52 12, 80 10, 100 8" stroke="#2563eb" strokeWidth="1.4" fill="none" strokeLinecap="round" />
                </svg>
              </div>
            </div>
          </section>

          <section className="flex items-start justify-center lg:justify-end lg:py-10">
            <div className="w-full max-w-[560px] rounded-2xl bg-white p-6 shadow-[0_8px_40px_-12px_rgba(15,27,61,0.18)] sm:px-12 sm:py-11">
              {children}
            </div>
          </section>
        </div>
      </main>

      <footer className="flex flex-col gap-2 bg-white px-4 py-4 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-10 lg:px-14">
        <span>© 2024 Proshikhon. All rights reserved.</span>
        <span className="flex flex-wrap gap-x-3 gap-y-1">
          <Link href="/help" className="hover:text-ink-900">Privacy Policy</Link>
          <span className="text-slate-300">|</span>
          <Link href="/help" className="hover:text-ink-900">Terms of Service</Link>
          <span className="text-slate-300">|</span>
          <Link href="/help" className="hover:text-ink-900">Help &amp; Support</Link>
        </span>
      </footer>
    </div>
  );
}

function PaperPlane({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 130 150" className={className} aria-hidden="true">
      <path
        d="M84 34 C 74 46, 70 58, 62 70 C 52 84, 34 82, 38 70 C 42 58, 60 64, 58 82 C 56 104, 30 128, 4 144"
        stroke="#3b82f6"
        strokeWidth="1.8"
        strokeDasharray="4 5"
        fill="none"
        strokeLinecap="round"
      />
      <g transform="translate(80 4)">
        <path d="M0 22 L 44 0 L 28 36 L 19 25 Z" fill="#ffffff" stroke="#2563eb" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M44 0 L 19 25 L 17 36 L 23 27" fill="#dbeafe" stroke="#2563eb" strokeWidth="2.2" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

export function AuthCardIcon({ icon: Icon }: { icon: ComponentType<{ className?: string }> }) {
  return (
    <span className="mx-auto flex h-[112px] w-[112px] items-center justify-center rounded-full bg-[#e6effd] text-[#0d63f3]">
      <Icon className="h-14 w-14" />
    </span>
  );
}
