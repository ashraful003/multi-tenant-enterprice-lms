import { canAccess } from "@/lib/access";
import { currentAccountEmail, roleHome, type Role } from "@/lib/session";

export type NotificationCategory = "announcements" | "courses" | "assignments" | "exams" | "system";

export type NotificationKind =
  | "announcement"
  | "course"
  | "assignment"
  | "certificate"
  | "message"
  | "exam"
  | "system"
  | "suggestion"
  | "welcome"
  | "alert";

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  category: NotificationCategory;
  title: string;
  body: string;
  time: string;
  unread: boolean;
  detailedMessage?: string;
  actionUrl?: string;
  actionLabel?: string;
  meta?: Record<string, string>;
}

export const NOTIFICATIONS_STORAGE_KEY = "proshikhon_notifications_data";
export const ARCHIVED_STORAGE_KEY = "proshikhon_archived_notifications";
export const EMAIL_PREF_STORAGE_KEY = "proshikhon_email_notifications";
export const NOTIFICATIONS_UPDATED_EVENT = "proshikhon-notifications-updated";

/** Exact 8 notifications shown in the reference UI (media_1791262953964.jpg) */
export const DEFAULT_NOTIFICATIONS: AppNotification[] = [
  {
    id: "notif-1",
    kind: "announcement",
    category: "announcements",
    title: "New Course Available",
    body: 'A new course "Introduction to Machine Learning" is now available. Start learning today!',
    time: "2 hours ago",
    unread: true,
  },
  {
    id: "notif-2",
    kind: "assignment",
    category: "assignments",
    title: "Assignment Deadline Reminder",
    body: 'Your assignment "Data Preprocessing" is due in 2 days (Sep 23, 2026).',
    time: "5 hours ago",
    unread: true,
  },
  {
    id: "notif-3",
    kind: "certificate",
    category: "courses",
    title: "Certificate Earned",
    body: 'Congratulations! You have earned a certificate for "Python for Data Science".',
    time: "1 day ago",
    unread: true,
  },
  {
    id: "notif-4",
    kind: "message",
    category: "courses",
    title: "New Message",
    body: "You have received a new message from your instructor.",
    time: "1 day ago",
    unread: false,
  },
  {
    id: "notif-5",
    kind: "exam",
    category: "exams",
    title: "Upcoming Exam",
    body: 'Your exam "Machine Learning Basics" is scheduled for Sep 28, 2026.',
    time: "2 days ago",
    unread: false,
  },
  {
    id: "notif-6",
    kind: "system",
    category: "system",
    title: "System Update",
    body: "The platform will undergo maintenance on Sep 30, 2026 from 2:00 AM to 5:00 AM (BST).",
    time: "3 days ago",
    unread: false,
  },
  {
    id: "notif-7",
    kind: "suggestion",
    category: "courses",
    title: "Learning Suggestion",
    body: 'Based on your progress, we suggest you enroll in "Deep Learning Fundamentals".',
    time: "4 days ago",
    unread: false,
  },
  {
    id: "notif-8",
    kind: "welcome",
    category: "announcements",
    title: "Welcome to Proshikhon!",
    body: "Complete your profile to get personalized course recommendations.",
    time: "1 week ago",
    unread: false,
  },
];

export function resolveNotificationStorageKey(email?: string | null): string {
  const accountEmail = (email ?? currentAccountEmail())?.trim().toLowerCase();
  return accountEmail ? `${NOTIFICATIONS_STORAGE_KEY}:${accountEmail}` : NOTIFICATIONS_STORAGE_KEY;
}

export function resolveArchivedStorageKey(email?: string | null): string {
  const accountEmail = (email ?? currentAccountEmail())?.trim().toLowerCase();
  return accountEmail ? `${ARCHIVED_STORAGE_KEY}:${accountEmail}` : ARCHIVED_STORAGE_KEY;
}

export function resolveEmailPrefKey(email?: string | null): string {
  const accountEmail = (email ?? currentAccountEmail())?.trim().toLowerCase();
  return accountEmail ? `${EMAIL_PREF_STORAGE_KEY}:${accountEmail}` : EMAIL_PREF_STORAGE_KEY;
}

function notifySubscribers(unreadCount: number) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(NOTIFICATIONS_UPDATED_EVENT, { detail: unreadCount }));
  window.dispatchEvent(new CustomEvent("learner-notifications-changed", { detail: unreadCount }));
}

export function getStoredNotifications(email?: string | null): AppNotification[] {
  if (typeof window === "undefined") return DEFAULT_NOTIFICATIONS;
  try {
    const key = resolveNotificationStorageKey(email);
    let raw = localStorage.getItem(key);
    if (!raw && key !== NOTIFICATIONS_STORAGE_KEY) {
      raw = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    }
    if (!raw) {
      saveStoredNotifications(DEFAULT_NOTIFICATIONS, email);
      return DEFAULT_NOTIFICATIONS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    saveStoredNotifications(DEFAULT_NOTIFICATIONS, email);
    return DEFAULT_NOTIFICATIONS;
  } catch {
    return DEFAULT_NOTIFICATIONS;
  }
}

export function saveStoredNotifications(list: AppNotification[], email?: string | null) {
  if (typeof window === "undefined") return;
  try {
    const key = resolveNotificationStorageKey(email);
    localStorage.setItem(key, JSON.stringify(list));
    // Keep legacy fallback key in sync
    localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(list));
    const unread = list.filter((n) => n.unread).length;
    notifySubscribers(unread);
  } catch (err) {
    console.error("Failed to save notifications to localStorage:", err);
  }
}

export function getStoredArchivedNotifications(email?: string | null): AppNotification[] {
  if (typeof window === "undefined") return [];
  try {
    const key = resolveArchivedStorageKey(email);
    let raw = localStorage.getItem(key);
    if (!raw && key !== ARCHIVED_STORAGE_KEY) {
      raw = localStorage.getItem(ARCHIVED_STORAGE_KEY);
    }
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveStoredArchivedNotifications(list: AppNotification[], email?: string | null) {
  if (typeof window === "undefined") return;
  try {
    const key = resolveArchivedStorageKey(email);
    localStorage.setItem(key, JSON.stringify(list));
    localStorage.setItem(ARCHIVED_STORAGE_KEY, JSON.stringify(list));
  } catch (err) {
    console.error("Failed to save archived notifications:", err);
  }
}

export function getEmailNotificationsPref(email?: string | null): boolean {
  if (typeof window === "undefined") return true;
  try {
    const key = resolveEmailPrefKey(email);
    let raw = localStorage.getItem(key);
    if (raw === null && key !== EMAIL_PREF_STORAGE_KEY) {
      raw = localStorage.getItem(EMAIL_PREF_STORAGE_KEY);
    }
    if (raw === null) return true;
    return raw === "true";
  } catch {
    return true;
  }
}

export function saveEmailNotificationsPref(enabled: boolean, email?: string | null) {
  if (typeof window === "undefined") return;
  try {
    const key = resolveEmailPrefKey(email);
    localStorage.setItem(key, enabled ? "true" : "false");
    localStorage.setItem(EMAIL_PREF_STORAGE_KEY, enabled ? "true" : "false");
  } catch (err) {
    console.error("Failed to save email notification pref:", err);
  }
}

export function getUnreadNotificationCount(email?: string | null): number {
  if (typeof window === "undefined") return 3;
  try {
    const list = getStoredNotifications(email);
    return list.filter((n) => n.unread).length;
  } catch {
    return 3;
  }
}

export function markAllNotificationsRead(email?: string | null): AppNotification[] {
  const current = getStoredNotifications(email);
  const updated = current.map((n) => ({ ...n, unread: false }));
  saveStoredNotifications(updated, email);
  return updated;
}

export function toggleNotificationRead(id: string, email?: string | null): AppNotification[] {
  const current = getStoredNotifications(email);
  const updated = current.map((n) => (n.id === id ? { ...n, unread: !n.unread } : n));
  saveStoredNotifications(updated, email);
  return updated;
}

export function archiveNotification(id: string, email?: string | null): { items: AppNotification[]; archived: AppNotification[] } {
  const current = getStoredNotifications(email);
  const archived = getStoredArchivedNotifications(email);
  const target = current.find((n) => n.id === id);

  if (!target) return { items: current, archived };

  const updatedItems = current.filter((n) => n.id !== id);
  const updatedArchived = [{ ...target, unread: false }, ...archived];

  saveStoredNotifications(updatedItems, email);
  saveStoredArchivedNotifications(updatedArchived, email);

  return { items: updatedItems, archived: updatedArchived };
}

export function deleteNotification(id: string, email?: string | null): AppNotification[] {
  const current = getStoredNotifications(email);
  const updated = current.filter((n) => n.id !== id);
  saveStoredNotifications(updated, email);
  return updated;
}

export function resetToDefaultNotifications(email?: string | null): AppNotification[] {
  saveStoredNotifications(DEFAULT_NOTIFICATIONS, email);
  saveStoredArchivedNotifications([], email);
  saveEmailNotificationsPref(true, email);
  return DEFAULT_NOTIFICATIONS;
}

export function computeUnreadCounts(items: AppNotification[]) {
  const counts = {
    all: 0,
    unread: 0,
    announcements: 0,
    courses: 0,
    assignments: 0,
    exams: 0,
    system: 0,
  };

  for (const n of items) {
    if (!n.unread) continue;
    counts.all++;
    counts.unread++;
    if (counts[n.category] !== undefined) {
      counts[n.category]++;
    }
  }

  return counts;
}

export function getNotificationFullDetails(notif: AppNotification, role: Role = "learner") {
  // If notification object has an explicitly defined actionUrl, verify access first
  if (notif.detailedMessage && notif.actionUrl && notif.actionLabel && notif.meta) {
    if (canAccess(role, notif.actionUrl)) {
      return {
        detailedMessage: notif.detailedMessage,
        actionUrl: notif.actionUrl,
        actionLabel: notif.actionLabel,
        meta: notif.meta,
      };
    }
  }

  switch (notif.id) {
    case "notif-1": {
      const routeMap: Record<Role, { url: string; label: string }> = {
        learner: { url: "/learn/courses", label: "View Course & Enroll" },
        trainer: { url: "/studio/courses", label: "Manage Course Studio" },
        org_admin: { url: "/courses", label: "View Course Catalog" },
        platform_admin: { url: "/platform-admin/organizations", label: "Manage Platform Courses" },
      };
      const action = routeMap[role] || routeMap.learner;
      return {
        detailedMessage:
          'A comprehensive foundational course "Introduction to Machine Learning" has been published to your organization catalog. This course covers supervised learning, unsupervised learning, neural network basics, and hands-on python assignments. Enroll now to accelerate your AI & ML skillset.',
        actionUrl: action.url,
        actionLabel: action.label,
        meta: {
          "Course Code": "ML-101",
          "Instructor": "Dr. Ahmad Rahman",
          "Duration": "6 Weeks (18 Hours)",
          "Department": "Data Science & AI",
          "Estimated Effort": "3 hrs / week",
        },
      };
    }
    case "notif-2": {
      const routeMap: Record<Role, { url: string; label: string }> = {
        learner: { url: "/learn/assignments", label: "Go to Assignment" },
        trainer: { url: "/studio/assignments", label: "Review Submissions" },
        org_admin: { url: "/assessments", label: "View Assessments" },
        platform_admin: { url: "/platform-admin", label: "View System Overview" },
      };
      const action = routeMap[role] || routeMap.learner;
      return {
        detailedMessage:
          'Reminder: The submission deadline for your assignment "Data Preprocessing" in Python for Data Science is approaching in 2 days on September 23, 2026 at 11:59 PM BST. Please review dataset transformations, ensure tests pass, and submit your notebook via the portal before the cutoff time.',
        actionUrl: action.url,
        actionLabel: action.label,
        meta: {
          "Assignment": "Data Preprocessing & Cleaning",
          "Course": "Python for Data Science",
          "Due Date": "Sep 23, 2026, 11:59 PM BST",
          "Total Marks": "100 Points",
          "Submission Status": role === "learner" ? "Pending Submission" : "Active Assessment",
        },
      };
    }
    case "notif-3": {
      const routeMap: Record<Role, { url: string; label: string }> = {
        learner: { url: "/learn/certificates", label: "View & Download Certificate" },
        trainer: { url: "/studio/certificates", label: "Manage Certificates" },
        org_admin: { url: "/certificates", label: "View Certificates" },
        platform_admin: { url: "/platform-admin", label: "View Platform Overview" },
      };
      const action = routeMap[role] || routeMap.learner;
      return {
        detailedMessage:
          'Congratulations! You have completed all learning modules, quizzes, and practical projects for "Python for Data Science". Your verified certificate of completion has been generated and added to your verified profile credentials.',
        actionUrl: action.url,
        actionLabel: action.label,
        meta: {
          "Certificate ID": "CERT-PY-883921-2026",
          "Course": "Python for Data Science",
          "Issue Date": "September 22, 2026",
          "Final Grade": "96% (Grade A+)",
          "Verification": "Cryptographically Verified",
        },
      };
    }
    case "notif-4": {
      const routeMap: Record<Role, { url: string; label: string }> = {
        learner: { url: "/learn/messages", label: "Open Messages Thread" },
        trainer: { url: "/studio/messages", label: "Open Messages" },
        org_admin: { url: "/announcements", label: "View Announcements" },
        platform_admin: { url: "/platform-admin/support", label: "Open Support Desk" },
      };
      const action = routeMap[role] || routeMap.learner;
      return {
        detailedMessage:
          'Your instructor Dr. Ahmad Rahman sent you a message: "Great work on the data pipelines assignment! I noticed an efficient approach you used in pandas grouping. I have left inline feedback and suggestion for the upcoming capstone. Let me know if you would like a brief 1-on-1 review during office hours."',
        actionUrl: action.url,
        actionLabel: action.label,
        meta: {
          "From": "Dr. Ahmad Rahman (Instructor)",
          "Course": "Python for Data Science",
          "Subject": "Feedback on Data Pipelines Module",
          "Received": "Yesterday, 04:30 PM",
        },
      };
    }
    case "notif-5": {
      const routeMap: Record<Role, { url: string; label: string }> = {
        learner: { url: "/learn/exams", label: "Review Exam Guidelines" },
        trainer: { url: "/studio/assessments", label: "Manage Exams & Quizzes" },
        org_admin: { url: "/assessments", label: "Manage Assessments" },
        platform_admin: { url: "/platform-admin", label: "View System Overview" },
      };
      const action = routeMap[role] || routeMap.learner;
      return {
        detailedMessage:
          'Your proctored evaluation exam "Machine Learning Basics" is scheduled for September 28, 2026 from 10:00 AM to 11:30 AM BST. The exam includes 45 multiple-choice questions and 2 coding problem implementations. Please ensure your camera and quiet environment are prepared.',
        actionUrl: action.url,
        actionLabel: action.label,
        meta: {
          "Exam Code": "EXAM-ML-01",
          "Date & Time": "Sep 28, 2026 (10:00 AM - 11:30 AM)",
          "Duration": "90 Minutes",
          "Passing Threshold": "75%",
          "Format": "Online Proctored",
        },
      };
    }
    case "notif-6": {
      const routeMap: Record<Role, { url: string; label: string }> = {
        learner: { url: "/learn", label: "Go to Dashboard" },
        trainer: { url: "/studio", label: "Return to Studio" },
        org_admin: { url: "/settings", label: "View System Settings" },
        platform_admin: { url: "/platform-admin/infrastructure", label: "View System Status" },
      };
      const action = routeMap[role] || routeMap.platform_admin;
      return {
        detailedMessage:
          "Proshikhon Enterprise platform will undergo scheduled core database maintenance, index rebuilding, and security update deployments on September 30, 2026 between 2:00 AM and 5:00 AM BST. Service may experience brief intermittent pauses during this window.",
        actionUrl: action.url,
        actionLabel: action.label,
        meta: {
          "Maintenance Window": "Sep 30, 2026, 02:00 AM - 05:00 AM BST",
          "Affected Scope": "Core LMS Portal & API Gateways",
          "Expected Downtime": "< 15 minutes",
          "Maintenance ID": "MAINT-2026-09-30",
        },
      };
    }
    case "notif-7": {
      const routeMap: Record<Role, { url: string; label: string }> = {
        learner: { url: "/learn/courses", label: "Explore Learning Track" },
        trainer: { url: "/studio/courses", label: "View Course Catalog" },
        org_admin: { url: "/courses", label: "View Course Catalog" },
        platform_admin: { url: "/platform-admin/organizations", label: "View Platform Courses" },
      };
      const action = routeMap[role] || routeMap.learner;
      return {
        detailedMessage:
          'Based on your strong performance and completion rate in machine learning prerequisites, our learning engine recommends enrolling in "Deep Learning Fundamentals". This track covers PyTorch, deep neural networks, computer vision, and transformer models.',
        actionUrl: action.url,
        actionLabel: action.label,
        meta: {
          "Recommended Track": "Deep Learning Fundamentals",
          "Engine": "Curriculum AI Advisor",
          "Skill Level": "Intermediate to Advanced",
          "Estimated Duration": "8 Weeks",
        },
      };
    }
    case "notif-8": {
      return {
        detailedMessage:
          "Welcome to Proshikhon Enterprise LMS! To help us personalize your learning recommendations, tailor departmental pathways, and connect you with relevant trainers, please complete your profile information and career development goals.",
        actionUrl: "/profile",
        actionLabel: "Complete Profile",
        meta: {
          "Welcome Stage": "Account Initialized",
          "Next Steps": "Update Profile & Set Skills",
          "Support": "support@proshikhon.com",
        },
      };
    }
    default: {
      let targetUrl = notif.actionUrl;
      if (!targetUrl || !canAccess(role, targetUrl)) {
        if (notif.category === "courses") {
          targetUrl = role === "learner" ? "/learn/courses" : role === "trainer" ? "/studio/courses" : role === "org_admin" ? "/courses" : "/platform-admin";
        } else if (notif.category === "assignments") {
          targetUrl = role === "learner" ? "/learn/assignments" : role === "trainer" ? "/studio/assignments" : role === "org_admin" ? "/assessments" : "/platform-admin";
        } else if (notif.category === "exams") {
          targetUrl = role === "learner" ? "/learn/exams" : role === "trainer" ? "/studio/assessments" : role === "org_admin" ? "/assessments" : "/platform-admin";
        } else if (notif.category === "system") {
          targetUrl = role === "platform_admin" ? "/platform-admin/infrastructure" : role === "org_admin" ? "/settings" : role === "trainer" ? "/studio" : "/learn";
        } else {
          targetUrl = roleHome[role] || "/notifications";
        }
      }
      return {
        detailedMessage: notif.detailedMessage || notif.body,
        actionUrl: targetUrl,
        actionLabel: notif.actionLabel || "View Action",
        meta: notif.meta || {
          "Category": notif.category.toUpperCase(),
          "Type": notif.kind,
          "Received": notif.time,
        },
      };
    }
  }
}
