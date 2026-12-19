"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, ChevronLeft, ChevronRight, Loader2, Mail, MessageSquare, Megaphone, MoreHorizontal, Play, Settings, Trophy, CalendarCheck } from "lucide-react";
import { LEARNER_NOTIFICATIONS_EVENT } from "@/components/layout/SharedShell";
import { notificationPrefs, type LearnerNotification, type NotificationPrefKey } from "@/lib/learner/content";
import { cn } from "@/lib/utils";
import { BellSolid } from "@/components/layout/learner/LearnerIcons";
import { CARD, Crumbs, NAVY, PageTitle, useToast } from "../kit";
import { NotificationGlyph } from "./notificationGlyphs";

type Item = LearnerNotification & { read: boolean };
type Data = { items: Item[]; unread: number; prefs: Record<NotificationPrefKey, boolean> };
type Tab = "all" | "unread" | "assignments" | "exams" | "courses" | "announcements";

const tabs: { id: Tab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "assignments", label: "Assignments" },
  { id: "exams", label: "Exams" },
  { id: "courses", label: "Courses" },
  { id: "announcements", label: "Announcements" },
];

const PAGE = 8;

/** Which Notification Settings switch controls a notification. */
function prefFor(n: LearnerNotification): NotificationPrefKey {
  if (n.icon === "certificate") return "certificates";
  return n.topic;
}

const prefIcons: Record<NotificationPrefKey, React.ReactNode> = {
  assignments: <BellSolid className="h-5 w-5" />,
  exams: <DocIcon />,
  courses: <Play className="h-5 w-5 fill-current" />,
  announcements: <Megaphone className="h-5 w-5 fill-current" />,
  messages: <MessageSquare className="h-5 w-5 fill-current" />,
  certificates: <Trophy className="h-5 w-5 fill-current" />,
};

export function LearnerNotifications() {
  const router = useRouter();
  const toast = useToast();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("all");
  const [page, setPage] = useState(1);
  const [menu, setMenu] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showMuted, setShowMuted] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const apply = useCallback((next: Data) => {
    setData(next);
    window.dispatchEvent(new CustomEvent(LEARNER_NOTIFICATIONS_EVENT, { detail: next.unread }));
  }, []);

  useEffect(() => {
    fetch("/api/learner/notifications", { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw new Error((await r.json().catch(() => null))?.error ?? "Couldn't load notifications.");
        return r.json();
      })
      .then(apply)
      .catch((e) => setError(e.message));
  }, [apply]);

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => !menuRef.current?.contains(e.target as Node) && setMenu(null);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  async function patch(body: Record<string, unknown>, success?: string) {
    setBusy(true);
    try {
      const res = await fetch("/api/learner/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error ?? "Couldn't update.");
      apply(json);
      if (success) toast(success);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn't update.", "error");
    } finally {
      setBusy(false);
      setMenu(null);
    }
  }

  function open(n: Item) {
    if (!n.read) void patch({ id: n.id, read: true });
    router.push(n.href);
  }

  const all = data?.items ?? [];
  // notifications from switched-off topics stay hidden unless the learner asks to see them
  const muted = data ? all.filter((n) => !data.prefs[prefFor(n)]) : [];
  const items = showMuted ? all : all.filter((n) => !muted.includes(n));
  const counts: Record<Tab, number> = {
    all: items.length,
    unread: items.filter((n) => !n.read).length,
    assignments: items.filter((n) => n.topic === "assignments").length,
    exams: items.filter((n) => n.topic === "exams").length,
    courses: items.filter((n) => n.topic === "courses").length,
    announcements: items.filter((n) => n.topic === "announcements").length,
  };
  const filtered = items.filter((n) => (tab === "all" ? true : tab === "unread" ? !n.read : n.topic === tab));
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const current = Math.min(page, pages);
  const shown = filtered.slice((current - 1) * PAGE, current * PAGE);

  return (
    <>
      <div>
        <Crumbs items={[{ label: "Learner Web", href: "/learn" }, { label: "Notifications" }]} />
        <PageTitle title="Notifications" subtitle="Stay updated with important announcements and activity alerts." className="mt-2" />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className={cn(CARD, "min-w-0 p-3 sm:p-4")}>
          <div className="flex items-center justify-between gap-2 border-b border-[#eef2f8]">
            <div className="flex overflow-x-auto" role="tablist">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => {
                    setTab(t.id);
                    setPage(1);
                  }}
                  className={cn("whitespace-nowrap border-b-[3px] px-4 py-3 text-[15px]", tab === t.id ? "border-[#1a5cff] font-semibold text-[#1a3fb8]" : "border-transparent text-[#3d4b6b] hover:text-[#0d1b52]")}
                >
                  {t.label} ({counts[t.id]})
                </button>
              ))}
            </div>
          </div>

          {muted.length > 0 && (
            <p className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md bg-[#f3f7fd] px-3 py-2 text-sm text-[#3d4b6b]">
              <span>
                {showMuted ? "Showing" : "Hiding"} {muted.length} notification{muted.length === 1 ? "" : "s"} from topics you turned off in Notification Settings.
              </span>
              <button type="button" onClick={() => { setShowMuted(!showMuted); setPage(1); }} className="font-medium text-[#1a3fb8] hover:underline">
                {showMuted ? "Hide them" : "Show them"}
              </button>
            </p>
          )}

          {!data && !error && (
            <p className="flex items-center justify-center gap-2 py-16 text-sm text-[#4b5a7a]">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading notifications…
            </p>
          )}
          {error && <p className="py-16 text-center text-sm text-rose-600">{error}</p>}
          {data && shown.length === 0 && <p className="py-16 text-center text-sm text-[#4b5a7a]">{tab === "unread" ? "You're all caught up — no unread notifications." : "No notifications here."}</p>}

          <ul className="divide-y divide-[#eef2f8]">
            {shown.map((n) => (
              <li key={n.id} className="relative flex items-start gap-4 px-1 py-4">
                <span className={cn("mt-6 h-2.5 w-2.5 flex-none rounded-full", n.read ? "bg-transparent" : "bg-[#1a5cff]")} aria-label={n.read ? undefined : "Unread"} />
                <button type="button" onClick={() => open(n)} className="flex min-w-0 flex-1 items-start gap-4 text-left">
                  <NotificationGlyph icon={n.icon} />
                  <span className="min-w-0 flex-1">
                    <span className={cn("block text-[16px]", n.read ? "font-semibold" : "font-bold", NAVY)}>{n.title}</span>
                    <span className="mt-0.5 block text-[15px] leading-snug text-[#3d4b6b]">{n.body}</span>
                  </span>
                </button>
                <span className="mt-1 hidden w-28 flex-none text-right text-[15px] text-[#4b5a7a] sm:block">{n.time}</span>
                <div ref={menu === n.id ? menuRef : undefined} className="relative flex-none">
                  <button type="button" onClick={() => setMenu(menu === n.id ? null : n.id)} aria-label={`Actions for ${n.title}`} aria-expanded={menu === n.id} className="flex h-8 w-8 items-center justify-center rounded-md text-[#3d4b6b] hover:bg-[#f3f6fb]">
                    <MoreHorizontal className="h-5 w-5" />
                  </button>
                  {menu === n.id && (
                    <div className="absolute right-0 z-20 mt-1 w-48 rounded-md border border-[#e3e9f5] bg-white py-1 text-sm shadow-lg">
                      <button type="button" onClick={() => open(n)} className="block w-full px-3 py-2 text-left hover:bg-[#f3f7ff]">
                        Open
                      </button>
                      <button type="button" onClick={() => patch({ id: n.id, read: !n.read }, n.read ? "Marked as unread" : "Marked as read")} className="block w-full px-3 py-2 text-left hover:bg-[#f3f7ff]">
                        {n.read ? "Mark as unread" : "Mark as read"}
                      </button>
                      <button type="button" onClick={() => patch({ id: n.id, deleted: true }, "Notification deleted")} className="block w-full px-3 py-2 text-left text-rose-600 hover:bg-rose-50">
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>

          {data && filtered.length > 0 && (
            <div className="flex items-center justify-between border-t border-[#eef2f8] px-1 pt-3 text-[15px] text-[#4b5a7a]">
              <span>
                Showing {(current - 1) * PAGE + 1}–{Math.min(current * PAGE, filtered.length)} of {filtered.length} notifications
              </span>
              <div className="flex items-center gap-2">
                <PageButton label="Previous page" disabled={current === 1} onClick={() => setPage(current - 1)}>
                  <ChevronLeft className="h-4 w-4" />
                </PageButton>
                {[...Array(pages)].map((_, i) => (
                  <PageButton key={i} label={`Page ${i + 1}`} active={current === i + 1} onClick={() => setPage(i + 1)}>
                    {i + 1}
                  </PageButton>
                ))}
                <PageButton label="Next page" disabled={current === pages} onClick={() => setPage(current + 1)}>
                  <ChevronRight className="h-4 w-4" />
                </PageButton>
              </div>
            </div>
          )}
        </section>

        <aside className="flex flex-col gap-5">
          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-xl font-bold", NAVY)}>Unread Notifications</h2>
            <button type="button" onClick={() => { setTab("unread"); setPage(1); }} className="mt-3 flex w-full items-center gap-4 rounded-lg bg-[#fdeeee] p-4 text-left hover:bg-[#fbe4e4]">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#fbd9d9] text-[#ef4444]">
                <BellSolid className="h-7 w-7" />
              </span>
              <span>
                <span className={cn("block text-2xl font-bold", NAVY)}>{counts.unread}</span>
                <span className="block text-[15px] text-[#1f2f5c]">You have {counts.unread} unread notification{counts.unread === 1 ? "" : "s"}.</span>
              </span>
            </button>
            {counts.unread > 0 && (
              <button type="button" disabled={busy} onClick={() => patch({ allRead: true }, "All notifications marked as read")} className="mt-2 text-sm font-medium text-[#1a3fb8] hover:underline">
                Mark all as read
              </button>
            )}
          </section>

          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-xl font-bold", NAVY)}>Notification Settings</h2>
            <p className="mt-1 text-[15px] text-[#4b5a7a]">Manage what notifications you want to receive.</p>
            <ul className="mt-3 space-y-1">
              {notificationPrefs.map((p) => {
                const on = data?.prefs[p.key] ?? true;
                return (
                  <li key={p.key} className="flex items-center gap-3 py-1.5">
                    <span className="flex w-6 justify-center text-[#3d4b6b]">{prefIcons[p.key]}</span>
                    <span className="flex-1 text-[15px] text-[#1f2f5c]">{p.label}</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={on}
                      aria-label={`${p.label} notifications`}
                      disabled={!data || busy}
                      onClick={() => patch({ pref: p.key, enabled: !on }, `${p.label} notifications ${on ? "off" : "on"}`)}
                      className={cn("relative h-6 w-11 flex-none rounded-full transition-colors disabled:opacity-60", on ? "bg-[#1a5cff]" : "bg-[#cfd8e8]")}
                    >
                      <span className={cn("absolute left-0 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform", on ? "translate-x-[22px]" : "translate-x-0.5")} />
                    </button>
                  </li>
                );
              })}
            </ul>
            <Link href="/account-settings" className="mt-4 flex h-11 items-center justify-center gap-2 rounded-md border border-[#dbe5f7] bg-[#eef3fd] text-[15px] font-medium text-[#1a3fb8] hover:bg-[#e2eafc]">
              <Settings className="h-5 w-5 fill-[#1a5cff] text-white" />
              Go to Settings
            </Link>
          </section>

          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-xl font-bold", NAVY)}>Quick Actions</h2>
            <ul className="mt-2 space-y-1">
              {[
                { href: "/learn/messages", label: "View Messages", icon: <Mail className="h-5 w-5 fill-[#1a5cff] text-white" /> },
                { href: "/learn/tasks", label: "Check My Tasks", icon: <CalendarCheck className="h-5 w-5" /> },
                { href: "/learn/courses", label: "Browse My Courses", icon: <BookOpen className="h-5 w-5 fill-[#1a5cff]" /> },
                { href: "/learn/certificates", label: "View Certificates", icon: <Trophy className="h-5 w-5 fill-[#1a5cff]" /> },
              ].map((a) => (
                <li key={a.href}>
                  <Link href={a.href} className="flex items-center gap-4 rounded-md px-1 py-2 text-[15px] font-medium text-[#1a3fb8] hover:bg-[#f3f7ff]">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#eef3fd] text-[#1a5cff]">{a.icon}</span>
                    {a.label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </>
  );
}

function PageButton({ children, onClick, disabled, active, label }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; active?: boolean; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-current={active ? "page" : undefined}
      className={cn("flex h-9 min-w-9 items-center justify-center rounded-md border px-2 text-sm font-medium disabled:opacity-40", active ? "border-[#1a5cff] bg-[#1a5cff] text-white" : "border-[#dbe5f7] bg-[#f3f7fd] text-[#1a3fb8] hover:bg-[#e2eafc]")}
    >
      {children}
    </button>
  );
}

function DocIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path d="M6 2.5h8l5 5V20a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20V4A1.5 1.5 0 0 1 6.5 2.5Z" fill="currentColor" />
      <rect x="8" y="11" width="8" height="1.6" rx="0.8" fill="#fff" />
      <rect x="8" y="14.2" width="8" height="1.6" rx="0.8" fill="#fff" />
    </svg>
  );
}
