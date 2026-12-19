"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { AppShell } from "./AppShell";
import { LearnerShell } from "./learner/LearnerShell";
import { useSession } from "@/components/providers/SessionProvider";
import { learnerNav, trainerNav } from "@/lib/sharedNav";
import { roleLabels, type Role } from "@/lib/session";
import { getUnreadNotificationCount } from "@/lib/notificationsStorage";

const searchPlaceholderByRole: Record<Role, string> = {
  learner: "Search courses, lessons, assignments, or anything...",
  trainer: "Search courses, learners, content, or anything...",
  org_admin: "Search employees, departments, courses, reports...",
  platform_admin: "Search organizations, tenants, infrastructure...",
};

/** Fired by the Notifications screen whenever read/unread state changes. */
export const LEARNER_NOTIFICATIONS_EVENT = "learner-notifications-changed";

/** Fired by the Messages screen with the new unread total. */
export const LEARNER_MESSAGES_EVENT = "learner-messages-changed";

function useLearnerMessagesUnread(enabled: boolean) {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    fetch("/api/learner/messages", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!cancelled && json) setCount(json.unread);
      })
      .catch(() => undefined);
    const onChange = (e: Event) => {
      const detail = (e as CustomEvent<number>).detail;
      if (typeof detail === "number") setCount(detail);
    };
    window.addEventListener(LEARNER_MESSAGES_EVENT, onChange);
    return () => {
      cancelled = true;
      window.removeEventListener(LEARNER_MESSAGES_EVENT, onChange);
    };
  }, [enabled]);
  return count;
}

function useAppNotificationsCount() {
  const { user } = useSession();
  const [count, setCount] = useState<number>(3);
  useEffect(() => {
    const sync = () => {
      setCount(getUnreadNotificationCount(user?.email));
    };
    sync();
    window.addEventListener("proshikhon-notifications-updated", sync);
    window.addEventListener("learner-notifications-changed", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("proshikhon-notifications-updated", sync);
      window.removeEventListener("learner-notifications-changed", sync);
      window.removeEventListener("storage", sync);
    };
  }, [user?.email]);
  return count;
}

/** Fired by trainer screens after something that changes the bell / Messages badge counts. */
export const TRAINER_BADGES_EVENT = "trainer-badges-changed";

function useTrainerBadges(enabled: boolean) {
  const [counts, setCounts] = useState<{ notifications: number; messages: number } | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const load = () =>
      fetch("/api/trainer/summary", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          if (!cancelled && json) setCounts(json);
        })
        .catch(() => undefined);
    void load();
    window.addEventListener(TRAINER_BADGES_EVENT, load);
    return () => {
      cancelled = true;
      window.removeEventListener(TRAINER_BADGES_EVENT, load);
    };
  }, [enabled]);
  return counts;
}

export function SharedShell({ children }: { children: ReactNode }) {
  const { role, user, isSignedIn } = useSession();
  const appNotifCount = useAppNotificationsCount();
  const unreadMessages = useLearnerMessagesUnread(role === "learner" && isSignedIn);
  const trainerBadges = useTrainerBadges(role === "trainer" && isSignedIn);
  const nav = useMemo(() => {
    if (role !== "learner")
      return trainerNav.map((item) => {
        if (item.href === "/studio/messages" && trainerBadges?.messages) return { ...item, badge: trainerBadges.messages };
        if (item.href === "/notifications") return { ...item, badge: appNotifCount > 0 ? appNotifCount : undefined };
        return item;
      });
    return learnerNav.map((item) => {
      if (item.href === "/notifications") return { ...item, badge: appNotifCount > 0 ? appNotifCount : undefined };
      if (item.href === "/learn/messages" && unreadMessages !== null) return { ...item, badge: unreadMessages > 0 ? unreadMessages : undefined };
      return item;
    });
  }, [role, appNotifCount, unreadMessages, trainerBadges]);

  if (role === "learner" || role === "trainer") {
    return (
      <LearnerShell
        nav={nav}
        userName={user.name}
        userAvatar={user.avatarUrl}
        roleLabel={role === "trainer" ? "Instructor" : roleLabels[role]}
        searchPlaceholder={searchPlaceholderByRole[role]}
        notificationCount={appNotifCount}
        notificationsHref="/notifications"
        searchAction={role === "trainer" ? "/studio/search" : "/search"}
        wide={role === "trainer"}
      >
        {children}
      </LearnerShell>
    );
  }

  return (
    <AppShell
      screenLabel="Shared"
      showHeaderTitle={false}
      navVariant={role === "org_admin" ? "org" : "platform"}
      searchPlaceholder={searchPlaceholderByRole[role]}
      sidebarFooter={["People Learn. Organizations Grow.", "Learn · Grow · Perform"]}
      user={{ name: user.name, org: roleLabels[role], avatarUrl: user.avatarUrl }}
      notificationCount={appNotifCount}
    >
      {children}
    </AppShell>
  );
}
