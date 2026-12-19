"use client";

import { useState, type ReactNode } from "react";
import { Sidebar, type NavVariant } from "./Sidebar";
import { Header } from "./Header";

interface AppShellProps {
  screenLabel: string;
  children: ReactNode;
  showHeaderTitle?: boolean;
  searchPlaceholder?: string;
  navVariant?: NavVariant;
  sidebarFooter?: [string, string];
  headerTitle?: string;
  headerBadge?: string;
  user?: { name: string; org: string; avatarUrl?: string | null };
  showFooter?: boolean;
  notificationCount?: number;
}

export function AppShell({
  screenLabel,
  children,
  showHeaderTitle,
  searchPlaceholder,
  navVariant,
  sidebarFooter,
  headerTitle,
  headerBadge,
  user,
  showFooter = true,
  notificationCount,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-[#f6f8fc]">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} navVariant={navVariant} footer={sidebarFooter} />
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <Header
          screenLabel={screenLabel}
          onMenuClick={() => setMobileOpen(true)}
          showTitle={showHeaderTitle}
          searchPlaceholder={searchPlaceholder}
          title={headerTitle}
          badgeText={headerBadge}
          user={user}
          notificationCount={notificationCount}
        />
        <main className="flex-1 px-4 py-5 sm:px-5 sm:py-5 lg:px-5">
          <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-5">{children}</div>
        </main>
        {showFooter && (
          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 px-4 py-3.5 text-xs text-slate-500 sm:px-7">
            <span>© 2024 Proshikhon. All rights reserved.</span>
            <span className="font-medium text-slate-500">Learn &middot; Grow &middot; Perform</span>
          </footer>
        )}
      </div>
    </div>
  );
}
