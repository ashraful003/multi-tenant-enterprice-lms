"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "@/components/providers/SessionProvider";
import { roleLabels } from "@/lib/session";
import { Bell, ChevronDown } from "lucide-react";
import { Avatar } from "@/components/common/Avatar";

export function MinimalHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const router = useRouter();
  const session = useSession();
  const currentUser = { name: session.user.name, role: roleLabels[session.role], org: session.user.tenant ?? roleLabels[session.role], avatarUrl: session.user.avatarUrl };
  function signOut() {
    session.signOut();
    router.push("/login");
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 flex-none items-center gap-3 border-b border-slate-100 bg-white/95 px-4 backdrop-blur sm:px-6">
      <div className="ml-auto flex flex-none items-center gap-3">
        <Link
          href="/notifications"
          className="relative flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          aria-label="Notifications"
        >
          <Bell className="h-5 w-5" />
          <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-semibold text-white">
            3
          </span>
        </Link>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2 rounded-lg py-1 pl-1 pr-2 hover:bg-slate-50"
          >
            <Avatar name={currentUser.name} src={currentUser.avatarUrl} />
            <span className="hidden text-left leading-tight sm:block">
              <span className="block text-sm font-semibold text-ink-900">{currentUser.name}</span>
              <span className="block text-xs text-slate-400">
                {currentUser.role} &middot; {currentUser.org}
              </span>
            </span>
            <ChevronDown className="hidden h-4 w-4 text-slate-400 sm:block" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-full z-40 mt-2 w-44 rounded-lg border border-slate-100 bg-white py-1.5 shadow-popover">
              <Link href="/profile" className="block w-full px-3 py-2 text-left text-sm text-slate-600 hover:bg-slate-50">
                Profile
              </Link>
              <Link href="/account-settings" className="block w-full px-3 py-2 text-left text-sm text-slate-600 hover:bg-slate-50">
                Settings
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
