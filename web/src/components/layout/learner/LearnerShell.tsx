"use client";

import { useOptimisticPathname } from "@/components/providers/NavigationProgress";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, Menu, Search, X } from "lucide-react";
import { BrandLogo } from "@/components/auth/BrandLogo";
import { Avatar } from "@/components/common/Avatar";
import { useSession } from "@/components/providers/SessionProvider";
import type { NavItem } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { BellSolid, QuestionSolid, learnerNavIcons } from "./LearnerIcons";

interface LearnerShellProps {
  nav: NavItem[];
  userName: string;
  userAvatar?: string | null;
  roleLabel: string;
  searchPlaceholder: string;
  notificationCount?: number;
  notificationsHref?: string;
  searchAction?: string;
  wide?: boolean;
  children: ReactNode;
}

export function LearnerShell({ nav, userName, userAvatar, roleLabel, searchPlaceholder, notificationCount = 3, notificationsHref = "/notifications", searchAction = "/search", wide, children }: LearnerShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-white">
      <aside className="no-scrollbar sticky top-0 hidden h-screen w-[216px] flex-none flex-col overflow-y-auto border-r border-[#e6ecf7] bg-white lg:flex">
        <SidebarContent nav={nav} />
      </aside>

      <div className={cn("fixed inset-0 z-40 lg:hidden", drawerOpen ? "pointer-events-auto" : "pointer-events-none")} aria-hidden={!drawerOpen}>
        <div className={cn("absolute inset-0 bg-ink-900/40 transition-opacity", drawerOpen ? "opacity-100" : "opacity-0")} onClick={() => setDrawerOpen(false)} />
        <aside
          className={cn(
            "no-scrollbar absolute inset-y-0 left-0 flex w-64 max-w-[85vw] flex-col overflow-y-auto bg-white shadow-popover transition-transform duration-200",
            drawerOpen ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="absolute right-2 top-3 flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
          <SidebarContent nav={nav} onNavigate={() => setDrawerOpen(false)} />
        </aside>
      </div>

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <LearnerHeader
          userName={userName}
          userAvatar={userAvatar}
          roleLabel={roleLabel}
          searchPlaceholder={searchPlaceholder}
          onMenuClick={() => setDrawerOpen(true)}
          notificationCount={notificationCount}
          notificationsHref={notificationsHref}
          searchAction={searchAction}
        />
        {/* learner screens use the same standard gutters as the admin screens (20px, content up to 1600px) */}
        <main className={cn("flex-1 px-4 pb-8 pt-5", wide ? "sm:px-6 lg:px-8" : "sm:px-5")}>
          <div className={cn("mx-auto flex w-full flex-col gap-5", wide ? "max-w-[1560px]" : "max-w-[1600px]")}>{children}</div>
        </main>
      </div>
    </div>
  );
}

function sectionFor(pathname: string): string | null {
  if (/^\/learn\/courses\/[^/]+\/assignments\//.test(pathname)) return "/learn/assignments";
  return null;
}

/** Trainer Studio: which sidebar item owns a page (the owning item is shown solid, as in the designs). */
function studioSection(pathname: string): string | null {
  if (!pathname.startsWith("/studio")) return null;
  if (pathname === "/studio") return "/studio";
  if (pathname.startsWith("/studio/courses/new")) return "/studio/courses/new";
  if (/^\/studio\/courses\/[^/]+\/(builder|modules)/.test(pathname) || pathname.startsWith("/studio/builder")) return "/studio/builder";
  if (pathname.startsWith("/studio/courses")) return "/studio/courses";
  if (/^\/studio\/assignments\/[^/]+\//.test(pathname)) return "/studio/assessments";
  const first = pathname.split("/")[2];
  return first ? `/studio/${first}` : null;
}

function SidebarContent({ nav, onNavigate }: { nav: NavItem[]; onNavigate?: () => void }) {
  // the clicked destination highlights at once, before its screen has loaded
  const pathname = useOptimisticPathname();
  return (
    <>
      <div className="flex h-[60px] flex-none items-center px-4">
        <BrandLogo compact />
      </div>
      <nav data-app-nav className="flex-none space-y-0.5 px-2.5 py-2">
        {nav.map((item) => {
          const studio = studioSection(pathname);
          const section = sectionFor(pathname);
          const isCurrent = studio ? item.href === studio : pathname === item.href;
          const isParent = !studio && !isCurrent && (section ? item.href === section : !item.exact && pathname.startsWith(`${item.href}/`));
          const Icon = learnerNavIcons[item.href];
          const Fallback = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={isCurrent ? "page" : isParent ? "location" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-[14.5px] font-medium transition-colors",
                isCurrent
                  ? "bg-[#1a5cff] text-white shadow-sm"
                  : isParent
                    ? "bg-[#dce8fd] text-[#1a4fd6]"
                    : "text-[#1f3a9f] hover:bg-[#eef3ff]",
              )}
            >
              {Icon ? (
                <Icon
                  className={cn("h-[21px] w-[21px] flex-none", isCurrent ? "text-white" : isParent ? "text-[#1a5cff]" : "text-[#26407f]")}
                  cutout={isCurrent ? "#1a5cff" : isParent ? "#dce8fd" : "#fff"}
                />
              ) : (
                <Fallback className="h-[21px] w-[21px] flex-none" />
              )}
              <span className="flex-1 whitespace-nowrap">{item.label}</span>
              {item.badge !== undefined && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#ef2b2b] px-1.5 text-[11px] font-semibold text-white">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
      <SidebarFooter />
    </>
  );
}

function SidebarFooter() {
  return (
    <div className="mt-auto flex-none pb-5 pt-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/sidebar-mountain.png" alt="" aria-hidden="true" className="block w-full select-none px-1" />
      <div className="px-4 pt-3">
        <p className="whitespace-nowrap text-[18px] font-medium leading-[1.15] tracking-tight text-[#1a1fd6]">
          People
          <br />
          Learn
          <br />
          Organizations Grow
        </p>
        <p className="mt-2.5 text-[12px] leading-snug text-[#4b5a7a]">
          © 2024 Proshikhon.
          <br />
          All rights reserved.
        </p>
      </div>
    </div>
  );
}

function LearnerHeader({
  userName,
  userAvatar,
  roleLabel,
  searchPlaceholder,
  onMenuClick,
  notificationCount,
  notificationsHref,
  searchAction,
}: {
  userName: string;
  userAvatar?: string | null;
  roleLabel: string;
  searchPlaceholder: string;
  onMenuClick: () => void;
  notificationCount: number;
  notificationsHref: string;
  searchAction: string;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const router = useRouter();
  const session = useSession();

  function signOut() {
    session.signOut();
    router.push("/login");
  }

  return (
    <header className="sticky top-0 z-30 flex h-[60px] flex-none items-center gap-3 border-b border-[#e6ecf7] bg-gradient-to-r from-[#f5f8ff] via-white to-[#f5f8ff] px-4 sm:px-6">
      <button
        type="button"
        onClick={onMenuClick}
        className="flex h-9 w-9 flex-none items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      <form action={searchAction} role="search" className="relative min-w-0 max-w-[510px] flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#1f3a9f]" />
        <input
          type="search"
          name="q"
          placeholder={searchPlaceholder}
          aria-label="Search"
          className="h-9 w-full rounded-md border border-[#b9cdf5] bg-[#eef4ff] pl-10 pr-3 text-sm text-[#0d1b52] placeholder:text-[#26407f] focus:border-[#1a5cff] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20"
        />
      </form>

      <div className="ml-auto flex flex-none items-center gap-3 sm:gap-4">
        <Link href={notificationsHref} className="relative text-[#1a5cff]" aria-label={`Notifications (${notificationCount} unread)`}>
          <BellSolid className="h-7 w-7" />
          {notificationCount > 0 && (
            <span className="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-[#ef2b2b] px-0.5 text-[10px] font-semibold text-white">
              {notificationCount}
            </span>
          )}
        </Link>
        <Link href="/help" className="hidden text-[#1a5cff] sm:block" aria-label="Help & Support">
          <QuestionSolid className="h-7 w-7" />
        </Link>
        <span className="hidden h-8 w-px bg-[#dbe3f3] sm:block" aria-hidden="true" />

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2.5 rounded-lg py-1 pl-1 pr-1.5 hover:bg-[#eef3ff]"
            aria-expanded={menuOpen}
          >
            <Avatar
              name={userName}
              src={userAvatar !== undefined ? userAvatar : session.user.avatarUrl}
              className="!h-10 !w-10 ring-2 ring-white"
            />
            <span className="hidden text-left leading-tight sm:block">
              <span className="block text-[15px] font-semibold text-[#0d1b52]">{userName}</span>
              <span className="block text-xs text-[#26407f]">{roleLabel}</span>
            </span>
            <ChevronDown className="hidden h-5 w-5 text-[#26407f] sm:block" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-full z-40 mt-2 w-44 rounded-lg border border-slate-100 bg-white py-1.5 shadow-popover">
              <Link href="/profile" className="block w-full px-3 py-2 text-left text-sm text-slate-600 hover:bg-slate-50">
                My Profile
              </Link>
              <Link href="/account-settings" className="block w-full px-3 py-2 text-left text-sm text-slate-600 hover:bg-slate-50">
                Account Settings
              </Link>
              <button type="button" onClick={signOut} className="block w-full px-3 py-2 text-left text-sm text-rose-600 hover:bg-slate-50">
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
