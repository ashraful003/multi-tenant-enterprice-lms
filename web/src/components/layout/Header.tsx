"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "@/components/providers/SessionProvider";
import { Menu, Bell, HelpCircle, ChevronDown, Search } from "lucide-react";
import { Avatar } from "@/components/common/Avatar";
import { cn } from "@/lib/utils";
import { roleLabels } from "@/lib/session";
import { getUnreadNotificationCount } from "@/lib/notificationsStorage";

interface HeaderProps {
  screenLabel: string;
  onMenuClick: () => void;
  showTitle?: boolean;
  searchPlaceholder?: string;
  title?: string;
  badgeText?: string;
  user?: { name: string; org: string; avatarUrl?: string | null };
  notificationCount?: number;
}

export function Header({
  screenLabel,
  onMenuClick,
  showTitle = true,
  searchPlaceholder,
  title,
  badgeText,
  user,
  notificationCount,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [storedCount, setStoredCount] = useState<number>(3);
  const searchRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const session = useSession();

  useEffect(() => {
    const sync = () => {
      setStoredCount(getUnreadNotificationCount(session.user?.email));
    };

    sync();
    fetch("/api/notifications", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (typeof data.unreadCount === "number") {
          setStoredCount(data.unreadCount);
        }
      })
      .catch(() => {});

    window.addEventListener("proshikhon-notifications-updated", sync);
    window.addEventListener("learner-notifications-changed", sync);
    window.addEventListener("storage", sync);

    return () => {
      window.removeEventListener("proshikhon-notifications-updated", sync);
      window.removeEventListener("learner-notifications-changed", sync);
      window.removeEventListener("storage", sync);
    };
  }, [session.user?.email]);

  const currentUser = {
    name: user?.name ?? session.user.name,
    org: user?.org ?? session.user.tenant ?? roleLabels[session.role],
    avatarUrl: user?.avatarUrl ?? session.user.avatarUrl ?? null,
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  function signOut() {
    session.signOut();
    router.push("/login");
  }

  const isPlatform =
    session.role === "platform_admin" ||
    badgeText?.includes("Platform") ||
    title?.includes("Platform");
  const count = notificationCount !== undefined ? notificationCount : storedCount;

  return (
    <header className="sticky top-0 z-30 flex h-16 flex-none items-center gap-4 border-b border-slate-200/70 bg-white px-4 sm:px-7">
      <button
        type="button"
        onClick={onMenuClick}
        className="flex h-9 w-9 flex-none items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      {showTitle && (
        <div className="hidden flex-none items-center gap-3 md:flex">
          <h1 className="text-[19px] font-extrabold tracking-tight text-[#0f1b3d]">
            {title ?? "Organization Dashboard"}
          </h1>
          <span className="rounded-full bg-[#e8f0fe] px-3.5 py-1 text-xs font-semibold text-[#1a5cff]">
            {badgeText ?? `Organization Admin / HR-L&D — ${screenLabel}`}
          </span>
        </div>
      )}

      <form action="/search" role="search" className="mx-auto min-w-0 max-w-[440px] flex-1">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            ref={searchRef}
            type="search"
            name="q"
            placeholder={searchPlaceholder ?? "Search organizations, users, courses, or anything..."}
            className={cn(
              "h-10 w-full rounded-full border border-slate-200/90 bg-[#f5f8fc] pl-10 text-xs text-[#0f1b3d] placeholder:text-slate-400 focus:border-[#2563eb] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563eb]/15 sm:text-[13px]",
              isPlatform || screenLabel === "Screen 7" ? "pr-4" : "pr-14"
            )}
          />
          {!isPlatform && screenLabel !== "Screen 7" && (
            <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded border border-slate-200 bg-white px-1.5 py-0.5 font-sans text-[10px] font-semibold text-slate-400 shadow-2xs">
              ⌘ K
            </kbd>
          )}
        </label>
      </form>

      <div className="ml-auto flex flex-none items-center gap-2 sm:gap-3">
        <Link
          href="/notifications"
          className="relative flex h-9 w-9 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100"
          aria-label={`Notifications (${count} unread)`}
        >
          <Bell className="h-5 w-5" />
          {count > 0 && (
            <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">
              {count}
            </span>
          )}
        </Link>

        <Link
          href="/help"
          className="hidden h-9 w-9 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 sm:flex"
          aria-label="Help"
        >
          <HelpCircle className="h-5 w-5" />
        </Link>

        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2.5 rounded-lg py-1 pl-1 pr-2 hover:bg-slate-50"
          >
            <Avatar
              name={currentUser.name}
              src={currentUser.avatarUrl}
              className={cn(
                "h-9 w-9 ring-2 ring-slate-100",
                isPlatform && "bg-[#1a5cff] text-white font-bold"
              )}
            />
            <span className="hidden text-left leading-tight sm:block">
              <span className="block text-[13.5px] font-bold text-[#0f1b3d]">{currentUser.name}</span>
              <span className="block text-[11.5px] text-slate-500">{currentUser.org}</span>
            </span>
            <ChevronDown className="hidden h-4 w-4 text-slate-400 sm:block" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-full z-40 mt-2 w-48 rounded-xl border border-slate-100 bg-white py-1.5 shadow-popover">
              <Link
                href="/profile"
                onClick={() => setMenuOpen(false)}
                className="block w-full px-3.5 py-2 text-left text-sm text-slate-600 hover:bg-slate-50"
              >
                My Profile
              </Link>
              <Link
                href="/platform-admin/settings"
                onClick={() => setMenuOpen(false)}
                className="block w-full px-3.5 py-2 text-left text-sm text-slate-600 hover:bg-slate-50"
              >
                Platform Settings
              </Link>
              <Link
                href="/account-settings"
                onClick={() => setMenuOpen(false)}
                className="block w-full px-3.5 py-2 text-left text-sm text-slate-600 hover:bg-slate-50"
              >
                Account Settings
              </Link>
              <div className="my-1 border-t border-slate-100" />
              <button
                type="button"
                onClick={signOut}
                className="block w-full px-3.5 py-2 text-left text-sm font-medium text-rose-600 hover:bg-slate-50"
              >
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
