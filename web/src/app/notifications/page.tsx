"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  Bell,
  BellOff,
  BellRing,
  BookOpen,
  Calendar,
  Check,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  Filter,
  List,
  Mail,
  Megaphone,
  MessageSquare,
  MoreVertical,
  RotateCcw,
  Settings,
  Tag,
  Trash2,
  Trophy,
  Users,
  X,
  Zap,
} from "lucide-react";
import { SharedShell } from "@/components/layout/SharedShell";
import { useSession } from "@/components/providers/SessionProvider";
import {
  type AppNotification,
  type NotificationCategory,
  type NotificationKind,
  getStoredNotifications,
  saveStoredNotifications,
  getStoredArchivedNotifications,
  saveStoredArchivedNotifications,
  getEmailNotificationsPref,
  saveEmailNotificationsPref,
  markAllNotificationsRead,
  toggleNotificationRead,
  archiveNotification,
  deleteNotification,
  resetToDefaultNotifications,
  computeUnreadCounts,
  getNotificationFullDetails,
  NOTIFICATIONS_UPDATED_EVENT,
} from "@/lib/notificationsStorage";
import { cn } from "@/lib/utils";

type FilterId = "all" | "unread" | NotificationCategory;

interface FilterTab {
  id: FilterId;
  label: string;
}

const TABS: FilterTab[] = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "announcements", label: "Announcements" },
  { id: "courses", label: "Courses" },
  { id: "assignments", label: "Assignments" },
  { id: "exams", label: "Exams" },
  { id: "system", label: "System" },
];

export default function NotificationsPage() {
  return (
    <SharedShell>
      <NotificationsMainView />
    </SharedShell>
  );
}

function NotificationsMainView() {
  const router = useRouter();
  const { role, user } = useSession();
  const [isPlatformAdmin, setIsPlatformAdmin] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [archived, setArchived] = useState<AppNotification[]>([]);
  const [emailEnabled, setEmailEnabled] = useState<boolean>(true);
  const [selectedFilter, setSelectedFilter] = useState<FilterId>("all");
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [isArchivedModalOpen, setIsArchivedModalOpen] = useState(false);
  const [selectedNotif, setSelectedNotif] = useState<AppNotification | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const checkRole = () => {
      if (role === "platform_admin") return true;
      if (typeof document !== "undefined") {
        const match = document.cookie.match(/(?:^|; )proshikhon_role=([^;]*)/);
        if (match && decodeURIComponent(match[1]) === "platform_admin") return true;
      }
      return false;
    };
    setIsPlatformAdmin(checkRole());
  }, [role]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // 1. Initial load from localStorage and sync from server API
  useEffect(() => {
    const loadedItems = getStoredNotifications(user?.email);
    const loadedArchived = getStoredArchivedNotifications(user?.email);
    const emailPref = getEmailNotificationsPref(user?.email);
    setItems(loadedItems);
    setArchived(loadedArchived);
    setEmailEnabled(emailPref);

    const handleStorageUpdate = () => {
      setItems(getStoredNotifications(user?.email));
      setArchived(getStoredArchivedNotifications(user?.email));
      setEmailEnabled(getEmailNotificationsPref(user?.email));
    };

    const syncServerNotifs = async () => {
      try {
        const res = await fetch("/api/notifications", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.items)) {
            setItems(data.items);
            saveStoredNotifications(data.items, user?.email);
          }
        }
      } catch {}
    };

    syncServerNotifs();

    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, handleStorageUpdate);
    window.addEventListener("storage", handleStorageUpdate);

    return () => {
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, handleStorageUpdate);
      window.removeEventListener("storage", handleStorageUpdate);
    };
  }, [user?.email]);

  // Close kebab menu on outside click
  useEffect(() => {
    if (!activeMenuId) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setActiveMenuId(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [activeMenuId]);

  // Compute unread counts dynamically
  const unreadCounts = useMemo(() => computeUnreadCounts(items), [items]);

  // Filtered notifications
  const filteredNotifications = useMemo(() => {
    return items.filter((n) => {
      if (selectedFilter === "all") return true;
      if (selectedFilter === "unread") return n.unread;
      return n.category === selectedFilter;
    });
  }, [items, selectedFilter]);

  // Actions that persist to localStorage & server
  const handleMarkAllRead = () => {
    const updated = markAllNotificationsRead(user?.email);
    setItems(updated);
    showToast("All notifications marked as read");
    fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ allRead: true }),
    }).catch(() => {});
  };

  const handleToggleRead = (id: string) => {
    const updated = toggleNotificationRead(id, user?.email);
    setItems(updated);
    setActiveMenuId(null);
    const target = updated.find((n) => n.id === id);
    if (target) {
      fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, read: !target.unread }),
      }).catch(() => {});
    }
  };

  const handleArchive = (id: string) => {
    const result = archiveNotification(id, user?.email);
    setItems(result.items);
    setArchived(result.archived);
    setActiveMenuId(null);
    showToast("Notification moved to archive");
    fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, archived: true }),
    }).catch(() => {});
  };

  const handleDelete = (id: string) => {
    const updated = deleteNotification(id, user?.email);
    setItems(updated);
    setActiveMenuId(null);
    showToast("Notification deleted");
    fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, deleted: true }),
    }).catch(() => {});
  };

  const handleOpenDetails = (notif: AppNotification) => {
    if (notif.unread) {
      const updated = toggleNotificationRead(notif.id, user?.email);
      setItems(updated);
      setSelectedNotif({ ...notif, unread: false });
      fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: notif.id, read: true }),
      }).catch(() => {});
    } else {
      setSelectedNotif(notif);
    }
  };

  const handleToggleReadInModal = () => {
    if (!selectedNotif) return;
    const updated = toggleNotificationRead(selectedNotif.id, user?.email);
    setItems(updated);
    const nextUnread = !selectedNotif.unread;
    setSelectedNotif((prev) => (prev ? { ...prev, unread: nextUnread } : null));
    showToast(`Marked as ${selectedNotif.unread ? "read" : "unread"}`);
    fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: selectedNotif.id, read: !nextUnread }),
    }).catch(() => {});
  };

  const handleArchiveInModal = () => {
    if (!selectedNotif) return;
    const notifId = selectedNotif.id;
    const result = archiveNotification(notifId, user?.email);
    setItems(result.items);
    setArchived(result.archived);
    setSelectedNotif(null);
    showToast("Notification moved to archive");
    fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: notifId, archived: true }),
    }).catch(() => {});
  };

  const handleDeleteInModal = () => {
    if (!selectedNotif) return;
    const notifId = selectedNotif.id;
    const updated = deleteNotification(notifId, user?.email);
    setItems(updated);
    setSelectedNotif(null);
    showToast("Notification deleted");
    fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: notifId, deleted: true }),
    }).catch(() => {});
  };

  const handleToggleEmail = () => {
    const next = !emailEnabled;
    setEmailEnabled(next);
    saveEmailNotificationsPref(next, user?.email);
    showToast(`Email notifications ${next ? "enabled" : "disabled"}`);
  };

  const handleResetData = () => {
    const reset = resetToDefaultNotifications(user?.email);
    setItems(reset);
    setArchived([]);
    setEmailEnabled(true);
    showToast("Notifications reset to default demo data");
  };

  const handleRestoreArchived = (id: string) => {
    const target = archived.find((a) => a.id === id);
    if (!target) return;
    const newArchived = archived.filter((a) => a.id !== id);
    const newItems = [{ ...target, unread: false }, ...items];
    saveStoredNotifications(newItems, user?.email);
    saveStoredArchivedNotifications(newArchived, user?.email);
    setItems(newItems);
    setArchived(newArchived);
    showToast("Notification restored to inbox");
  };

  // Helper for notification icons and color themes
  const renderIcon = (kind: NotificationKind) => {
    switch (kind) {
      case "announcement":
        return (
          <div className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-[#e0edff] text-[#1a5cff]">
            <Megaphone className="h-6 w-6" />
          </div>
        );
      case "assignment":
        return (
          <div className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-[#dcfce7] text-[#16a34a]">
            <FileText className="h-6 w-6" />
          </div>
        );
      case "certificate":
        return (
          <div className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-[#fef3c7] text-[#d97706]">
            <Trophy className="h-6 w-6" />
          </div>
        );
      case "message":
        return (
          <div className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-[#f3e8ff] text-[#9333ea]">
            <MessageSquare className="h-6 w-6" />
          </div>
        );
      case "exam":
        return (
          <div className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-[#ffe4e6] text-[#e11d48]">
            <Calendar className="h-6 w-6" />
          </div>
        );
      case "system":
        return (
          <div className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-[#f1f5f9] text-[#64748b]">
            <Settings className="h-6 w-6" />
          </div>
        );
      case "suggestion":
        return (
          <div className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-[#e0edff] text-[#1a5cff]">
            <BookOpen className="h-6 w-6" />
          </div>
        );
      case "welcome":
      default:
        return (
          <div className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-[#ede9fe] text-[#7c3aed]">
            <Users className="h-6 w-6" />
          </div>
        );
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Toast popup */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-xl animate-in fade-in slide-in-from-bottom-2">
          <Check className="h-4 w-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* =====================================================================
          PAGE HEADER
          ===================================================================== */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#0f172a] sm:text-4xl">
            Notifications
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-slate-500">
            Stay updated with the latest activities, announcements, and important information.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* USER REQUIREMENT: Show Notification Alerts button ONLY when user role is platform admin */}
          {isPlatformAdmin && (
            <Link
              href="/platform-admin/settings/notifications"
              className="inline-flex items-center gap-2 rounded-lg border border-amber-400 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-900 hover:bg-amber-100 transition shadow-xs"
              title="Open Platform Notification Alerts & System Rules Screen"
            >
              <BellRing className="h-4 w-4 text-amber-600 animate-pulse" />
              <span>Notification Alerts</span>
            </Link>
          )}

          {/* Mark All as Read button */}
          <button
            type="button"
            onClick={handleMarkAllRead}
            disabled={unreadCounts.unread === 0}
            className="inline-flex items-center gap-2 rounded-lg border border-[#1a5cff] bg-white px-4 py-2 text-sm font-semibold text-[#1a5cff] hover:bg-blue-50/80 transition shadow-xs disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Check className="h-4 w-4 text-[#1a5cff]" />
            <span>Mark All as Read</span>
          </button>
        </div>
      </div>

      {/* =====================================================================
          HORIZONTAL TABS
          ===================================================================== */}
      <div className="flex items-center gap-4 sm:gap-7 border-b border-slate-200 overflow-x-auto no-scrollbar pt-1">
        {TABS.map((tab) => {
          const isActive = selectedFilter === tab.id;
          const count = unreadCounts[tab.id];

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedFilter(tab.id)}
              className={cn(
                "-mb-px whitespace-nowrap pb-3.5 text-sm sm:text-[14.5px] font-medium transition-colors border-b-2 cursor-pointer",
                isActive
                  ? "border-[#1a5cff] font-bold text-[#1a5cff]"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              )}
            >
              <span>{tab.label}</span>
              {tab.id !== "all" && (
                <span className={cn("ml-1.5", isActive ? "text-[#1a5cff]" : "text-slate-400")}>
                  ({count})
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* =====================================================================
          MAIN 2-COLUMN GRID
          ===================================================================== */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* LEFT COLUMN: NOTIFICATION CARDS LIST */}
        <div className="min-w-0">
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs divide-y divide-slate-100">
            {filteredNotifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-blue-500">
                  <BellOff className="h-8 w-8" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">No notifications found</h3>
                <p className="mt-1 text-sm text-slate-500 max-w-sm">
                  {selectedFilter === "unread"
                    ? "You are all caught up! No unread notifications in your inbox."
                    : `No notifications under the "${selectedFilter}" category.`}
                </p>
                <button
                  type="button"
                  onClick={handleResetData}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-50 px-4 py-2 text-xs font-semibold text-[#1a5cff] hover:bg-blue-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Restore Demo Notifications</span>
                </button>
              </div>
            ) : (
              filteredNotifications.map((notif) => (
                <div
                  key={notif.id}
                  onClick={() => handleOpenDetails(notif)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleOpenDetails(notif);
                    }
                  }}
                  title="Click to view notification details"
                  className={cn(
                    "group relative flex items-start gap-4 p-4 sm:p-5 transition-all cursor-pointer hover:bg-slate-50/90 active:scale-[0.999]",
                    notif.unread && "bg-[#f8faff] hover:bg-[#f0f6ff]"
                  )}
                >
                  {/* Left Icon Disc */}
                  {renderIcon(notif.kind)}

                  {/* Content (Title & Subtitle) */}
                  <div className="min-w-0 flex-1 pt-0.5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h4 className="text-[15px] sm:text-[16px] font-bold text-slate-900 leading-snug group-hover:text-[#1a5cff] transition-colors">
                          {notif.title}
                        </h4>
                        <p className="mt-1 text-[13px] sm:text-[13.5px] text-slate-600 leading-relaxed line-clamp-2">
                          {notif.body}
                        </p>
                      </div>

                      {/* Right Meta: Time, Unread Dot, Kebab Menu, Chevron */}
                      <div className="flex flex-none items-center gap-2.5 sm:gap-3">
                        <span className="text-xs text-slate-400 font-normal whitespace-nowrap">
                          {notif.time}
                        </span>

                        {notif.unread && (
                          <span
                            className="h-2.5 w-2.5 rounded-full bg-[#1a5cff] flex-none"
                            title="Unread"
                          />
                        )}

                        <div
                          className="relative"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveMenuId(activeMenuId === notif.id ? null : notif.id);
                            }}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 transition"
                            aria-label={`Actions for ${notif.title}`}
                          >
                            <MoreVertical className="h-4.5 w-4.5" />
                          </button>

                          {activeMenuId === notif.id && (
                            <div
                              ref={menuRef}
                              className="absolute right-0 top-full z-20 mt-1 w-48 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg animate-in fade-in-50 zoom-in-95"
                            >
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleToggleRead(notif.id);
                                }}
                                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#1a5cff]"
                              >
                                <Check className="h-3.5 w-3.5" />
                                <span>Mark as {notif.unread ? "read" : "unread"}</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleArchive(notif.id);
                                }}
                                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#1a5cff]"
                              >
                                <Archive className="h-3.5 w-3.5" />
                                <span>Archive</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDelete(notif.id);
                                }}
                                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Delete</span>
                              </button>
                            </div>
                          )}
                        </div>

                        <ChevronRight className="h-4.5 w-4.5 text-slate-300 group-hover:text-[#1a5cff] group-hover:translate-x-0.5 transition flex-none" />
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* =====================================================================
            RIGHT COLUMN: WIDGET CARDS
            ===================================================================== */}
        <div className="space-y-5">
          {/* Card 1: Notification Filters */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <h3 className="flex items-center gap-2.5 text-[15.5px] font-bold text-slate-900 mb-3.5">
              <Filter className="h-5 w-5 text-[#1a5cff]" />
              <span>Notification Filters</span>
            </h3>

            <div className="space-y-1">
              {[
                { id: "all", label: "All Notifications", icon: List },
                { id: "unread", label: "Unread", icon: null, isDot: true },
                { id: "announcements", label: "Announcements", icon: Megaphone },
                { id: "courses", label: "Courses", icon: BookOpen },
                { id: "assignments", label: "Assignments", icon: FileText },
                { id: "exams", label: "Exams", icon: Calendar },
                { id: "system", label: "System", icon: Settings },
              ].map((f) => {
                const isActive = selectedFilter === f.id;
                const count = unreadCounts[f.id as FilterId];
                const IconComponent = f.icon;

                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSelectedFilter(f.id as FilterId)}
                    className={cn(
                      "flex w-full items-center justify-between rounded-xl px-3.5 py-2 text-[13.5px] font-medium transition cursor-pointer",
                      isActive
                        ? "bg-[#eef4ff] font-bold text-[#1a5cff]"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      {f.isDot ? (
                        <span
                          className={cn(
                            "h-2.5 w-2.5 rounded-full flex-none",
                            isActive ? "bg-[#1a5cff]" : "bg-[#1a5cff]"
                          )}
                        />
                      ) : IconComponent ? (
                        <IconComponent
                          className={cn("h-4 w-4 flex-none", isActive ? "text-[#1a5cff]" : "text-slate-500")}
                        />
                      ) : null}
                      <span>{f.label}</span>
                    </div>

                    <span
                      className={cn(
                        "text-xs font-semibold",
                        isActive ? "text-[#1a5cff]" : "text-slate-500"
                      )}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Card 2: Email Notifications */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2.5 text-[15.5px] font-bold text-slate-900">
                <Mail className="h-5 w-5 text-[#1a5cff]" />
                <span>Email Notifications</span>
              </h3>

              {/* Toggle switch */}
              <button
                type="button"
                role="switch"
                aria-checked={emailEnabled}
                onClick={handleToggleEmail}
                className={cn(
                  "relative inline-flex h-6 w-11 flex-none items-center rounded-full transition-colors cursor-pointer focus:outline-hidden",
                  emailEnabled ? "bg-[#1a5cff]" : "bg-slate-300"
                )}
              >
                <span
                  className={cn(
                    "inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-xs",
                    emailEnabled ? "translate-x-6" : "translate-x-1"
                  )}
                />
              </button>
            </div>

            <p className="mt-2 text-xs text-slate-500 leading-relaxed">
              Receive important notifications via email.
            </p>
          </div>

          {/* Card 3: Quick Actions */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <h3 className="flex items-center gap-2.5 text-[15.5px] font-bold text-slate-900 mb-3">
              <Zap className="h-5 w-5 text-[#1a5cff]" />
              <span>Quick Actions</span>
            </h3>

            <div className="space-y-1">
              <button
                type="button"
                onClick={handleMarkAllRead}
                disabled={unreadCounts.unread === 0}
                className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-[13.5px] font-semibold text-[#1a5cff] hover:bg-blue-50/70 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Check className="h-4 w-4" />
                <span>Mark All as Read</span>
              </button>

              <Link
                href="/account-settings"
                className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-[13.5px] font-semibold text-[#1a5cff] hover:bg-blue-50/70 transition"
              >
                <Settings className="h-4 w-4" />
                <span>Notification Settings</span>
              </Link>

              <button
                type="button"
                onClick={() => setIsArchivedModalOpen(true)}
                className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-[13.5px] font-semibold text-[#1a5cff] hover:bg-blue-50/70 transition cursor-pointer"
              >
                <Archive className="h-4 w-4" />
                <span>
                  View Archived Notifications
                  {archived.length > 0 && ` (${archived.length})`}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          ARCHIVED NOTIFICATIONS MODAL
          ===================================================================== */}
      {isArchivedModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <Archive className="h-5 w-5 text-[#1a5cff]" />
                <h3 className="text-lg font-bold text-slate-900">
                  Archived Notifications ({archived.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsArchivedModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <div className="my-4 max-h-[60vh] overflow-y-auto divide-y divide-slate-100">
              {archived.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  No archived notifications yet.
                </div>
              ) : (
                archived.map((item) => (
                  <div key={item.id} className="flex items-start justify-between gap-4 py-3.5">
                    <div>
                      <p className="font-bold text-sm text-slate-900">{item.title}</p>
                      <p className="text-xs text-slate-600 mt-0.5">{item.body}</p>
                      <span className="text-[11px] text-slate-400 mt-1 inline-block">{item.time}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRestoreArchived(item.id)}
                      className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex-none"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Restore</span>
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsArchivedModalOpen(false)}
                className="rounded-xl bg-slate-100 px-5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          NOTIFICATION DETAILS MODAL
          ===================================================================== */}
      {selectedNotif && (() => {
        const details = getNotificationFullDetails(selectedNotif, role);

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Notification Details"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto animate-in fade-in duration-150"
            onClick={() => setSelectedNotif(null)}
          >
            <div
              className="relative w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-150 my-8"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Top Bar */}
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-6 py-4">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100/70 px-3 py-1 text-xs font-semibold text-[#1a5cff] capitalize">
                    <Tag className="h-3 w-3" />
                    {selectedNotif.category}
                  </span>
                  {selectedNotif.unread ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-[#1a5cff] border border-blue-200">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#1a5cff] animate-pulse" />
                      Unread
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                      <Check className="h-3 w-3 text-emerald-600" />
                      Read
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedNotif(null)}
                  className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 transition"
                  aria-label="Close details"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Modal Content */}
              <div className="p-6 space-y-5">
                {/* Header Section: Icon, Title, and Time */}
                <div className="flex items-start gap-4">
                  {renderIcon(selectedNotif.kind)}
                  <div className="min-w-0 flex-1">
                    <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 leading-snug">
                      {selectedNotif.title}
                    </h3>
                    <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      <span>{selectedNotif.time}</span>
                    </div>
                  </div>
                </div>

                {/* Detailed Description Box */}
                <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 sm:p-5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Notification Details
                  </h4>
                  <p className="text-[14.5px] text-slate-700 leading-relaxed font-normal whitespace-pre-line">
                    {details.detailedMessage}
                  </p>
                </div>

                {/* Metadata Grid */}
                {details.meta && Object.keys(details.meta).length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Additional Information
                    </h4>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {Object.entries(details.meta).map(([key, val]) => (
                        <div
                          key={key}
                          className="flex flex-col justify-center rounded-xl border border-slate-100 bg-white p-3 shadow-2xs"
                        >
                          <span className="text-[11px] font-medium text-slate-400">{key}</span>
                          <span className="text-[13px] font-semibold text-slate-800 mt-0.5 truncate">
                            {val}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-6 py-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleReadInModal}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
                  >
                    <Check className="h-3.5 w-3.5 text-slate-500" />
                    <span>Mark as {selectedNotif.unread ? "Read" : "Unread"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleArchiveInModal}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
                  >
                    <Archive className="h-3.5 w-3.5 text-slate-500" />
                    <span>Archive</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDeleteInModal}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/60 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-100 transition shadow-2xs"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                    <span>Delete</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedNotif(null)}
                    className="rounded-lg px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200/70 transition"
                  >
                    Close
                  </button>

                  {details.actionUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = details.actionUrl;
                        setSelectedNotif(null);
                        router.push(target);
                      }}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#1a5cff] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1450e6] transition shadow-xs cursor-pointer"
                    >
                      <span>{details.actionLabel || "View Action"}</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
