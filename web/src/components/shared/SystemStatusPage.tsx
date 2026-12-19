import Link from "next/link";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Logo } from "@/components/layout/Logo";
import { cn } from "@/lib/utils";

interface SystemStatusPageProps {
  code?: string;
  icon: LucideIcon;
  tone: "brand" | "rose" | "amber";
  title: string;
  message: ReactNode;
  actions: { label: string; href: string; primary?: boolean }[];
  children?: ReactNode;
}

const toneStyles = {
  brand: { bubble: "bg-brand-50 text-brand-600", code: "text-brand-100" },
  rose: { bubble: "bg-rose-50 text-rose-600", code: "text-rose-100" },
  amber: { bubble: "bg-amber-50 text-amber-600", code: "text-amber-100" },
};

export function SystemStatusPage({ code, icon: Icon, tone, title, message, actions, children }: SystemStatusPageProps) {
  const styles = toneStyles[tone];
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-blue-50 via-white to-brand-50">
      <header className="flex h-16 flex-none items-center px-4 sm:h-20 sm:px-10">
        <Logo />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="relative w-full max-w-xl text-center">
          {code && (
            <p
              aria-hidden="true"
              className={cn("pointer-events-none absolute inset-x-0 -top-16 select-none text-[140px] font-extrabold leading-none sm:text-[180px]", styles.code)}
            >
              {code}
            </p>
          )}
          <div className="relative">
            <span className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-white shadow-card">
              <span className={cn("flex h-20 w-20 items-center justify-center rounded-full", styles.bubble)}>
                <Icon className="h-10 w-10" />
              </span>
            </span>
            {code && <p className="mt-6 text-sm font-semibold uppercase tracking-widest text-slate-400">Error {code}</p>}
            <h1 className="mt-2 text-3xl font-bold text-ink-900 sm:text-4xl">{title}</h1>
            <div className="mx-auto mt-3 max-w-md text-base text-slate-500">{message}</div>
            {children}
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              {actions.map((action) => (
                <Link
                  key={action.label}
                  href={action.href}
                  className={cn(
                    "flex h-11 items-center rounded-lg px-6 text-sm font-semibold",
                    action.primary ? "bg-brand-600 text-white hover:bg-brand-700" : "border border-brand-200 bg-white text-brand-700 hover:bg-brand-50",
                  )}
                >
                  {action.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </main>
      <footer className="px-4 py-4 text-center text-sm text-slate-400">© 2024 Proshikhon. All rights reserved.</footer>
    </div>
  );
}
