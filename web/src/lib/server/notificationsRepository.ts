import "server-only";
import { getDb } from "./db";
import { demoUsers, type Role } from "@/lib/session";
import { enrolledCourseIds } from "@/lib/learner/catalog";
import { pushLearnerNotice } from "./bridge";
import type { AppNotification } from "@/lib/notificationsStorage";

export function formatTimeAgo(ms: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} hour${diffHour === 1 ? "" : "s"} ago`;
  const diffDay = Math.floor(diffHour / 24);
  return `${diffDay} day${diffDay === 1 ? "" : "s"} ago`;
}

/** Seed the initial default 8 notifications if table is empty */
export function seedDefaultNotificationsIfEmpty() {
  const db = getDb();
  const countRow = db.prepare("SELECT COUNT(*) as c FROM app_notifications").get() as { c: number | bigint };
  if (Number(countRow.c) > 0) return;

  const nowMs = Date.now();
  const defaults = [
    {
      id: "notif-1",
      kind: "announcement",
      category: "announcements",
      title: "New Course Available",
      body: 'A new course "Introduction to Machine Learning" is now available. Start learning today!',
      detailedMessage: 'A comprehensive foundational course "Introduction to Machine Learning" has been published to your organization catalog. This course covers supervised learning, unsupervised learning, neural network basics, and hands-on python assignments. Enroll now to accelerate your AI & ML skillset.',
      actionUrl: "/learn/courses",
      actionLabel: "View Course & Enroll",
      targetRole: "all",
      targetTenant: "all",
      targetEmail: "",
      courseId: null,
      meta: { "Course Code": "ML-101", "Instructor": "Dr. Ahmad Rahman", "Duration": "6 Weeks (18 Hours)", "Department": "Data Science & AI" },
      createdAtMs: nowMs - 2 * 3600_000,
    },
    {
      id: "notif-2",
      kind: "assignment",
      category: "assignments",
      title: "Assignment Deadline Reminder",
      body: 'Your assignment "Data Preprocessing" is due in 2 days (Sep 23, 2026).',
      detailedMessage: 'Reminder: The submission deadline for your assignment "Data Preprocessing" in Python for Data Science is approaching in 2 days on September 23, 2026 at 11:59 PM BST. Please review dataset transformations, ensure tests pass, and submit your notebook via the portal before the cutoff time.',
      actionUrl: "/learn/assignments",
      actionLabel: "Go to Assignment",
      targetRole: "learner",
      targetTenant: "all",
      targetEmail: "",
      courseId: "data-analysis-with-python",
      meta: { "Assignment": "Data Preprocessing & Cleaning", "Course": "Python for Data Science", "Due Date": "Sep 23, 2026, 11:59 PM BST", "Total Marks": "100 Points" },
      createdAtMs: nowMs - 5 * 3600_000,
    },
    {
      id: "notif-3",
      kind: "certificate",
      category: "courses",
      title: "Certificate Earned",
      body: 'Congratulations! You have earned a certificate for "Python for Data Science".',
      detailedMessage: 'Congratulations! You have completed all learning modules, quizzes, and practical projects for "Python for Data Science". Your verified certificate of completion has been generated and added to your verified profile credentials.',
      actionUrl: "/learn/certificates",
      actionLabel: "View & Download Certificate",
      targetRole: "learner",
      targetTenant: "all",
      targetEmail: "",
      courseId: null,
      meta: { "Certificate ID": "CERT-PY-883921-2026", "Course": "Python for Data Science", "Issue Date": "September 22, 2026", "Final Grade": "96% (Grade A+)" },
      createdAtMs: nowMs - 24 * 3600_000,
    },
    {
      id: "notif-4",
      kind: "message",
      category: "courses",
      title: "New Message",
      body: "You have received a new message from your instructor.",
      detailedMessage: 'Your instructor Dr. Ahmad Rahman sent you a message: "Great work on the data pipelines assignment! I noticed an efficient approach you used in pandas grouping. I have left inline feedback and suggestion for the upcoming capstone. Let me know if you would like a brief 1-on-1 review during office hours."',
      actionUrl: "/learn/messages",
      actionLabel: "Open Messages Thread",
      targetRole: "all",
      targetTenant: "all",
      targetEmail: "",
      courseId: null,
      meta: { "From": "Dr. Ahmad Rahman (Instructor)", "Course": "Python for Data Science", "Subject": "Feedback on Data Pipelines Module" },
      createdAtMs: nowMs - 24 * 3600_000,
    },
    {
      id: "notif-5",
      kind: "exam",
      category: "exams",
      title: "Upcoming Exam",
      body: 'Your exam "Machine Learning Basics" is scheduled for Sep 28, 2026.',
      detailedMessage: 'Your proctored evaluation exam "Machine Learning Basics" is scheduled for September 28, 2026 from 10:00 AM to 11:30 AM BST. The exam includes 45 multiple-choice questions and 2 coding problem implementations. Please ensure your camera and quiet environment are prepared.',
      actionUrl: "/learn/exams",
      actionLabel: "Review Exam Guidelines",
      targetRole: "learner",
      targetTenant: "all",
      targetEmail: "",
      courseId: "data-analysis-with-python",
      meta: { "Exam Code": "EXAM-ML-01", "Date & Time": "Sep 28, 2026 (10:00 AM - 11:30 AM)", "Duration": "90 Minutes", "Passing Threshold": "75%" },
      createdAtMs: nowMs - 48 * 3600_000,
    },
    {
      id: "notif-6",
      kind: "system",
      category: "system",
      title: "System Update",
      body: "The platform will undergo maintenance on Sep 30, 2026 from 2:00 AM to 5:00 AM (BST).",
      detailedMessage: "Proshikhon Enterprise platform will undergo scheduled core database maintenance, index rebuilding, and security update deployments on September 30, 2026 between 2:00 AM and 5:00 AM BST. Service may experience brief intermittent pauses during this window.",
      actionUrl: "/notifications",
      actionLabel: "View Details",
      targetRole: "all",
      targetTenant: "all",
      targetEmail: "",
      courseId: null,
      meta: { "Maintenance Window": "Sep 30, 2026, 02:00 AM - 05:00 AM BST", "Affected Scope": "Core LMS Portal & API Gateways", "Expected Downtime": "< 15 minutes" },
      createdAtMs: nowMs - 72 * 3600_000,
    },
    {
      id: "notif-7",
      kind: "suggestion",
      category: "courses",
      title: "Learning Suggestion",
      body: 'Based on your progress, we suggest you enroll in "Deep Learning Fundamentals".',
      detailedMessage: 'Based on your strong performance and completion rate in machine learning prerequisites, our learning engine recommends enrolling in "Deep Learning Fundamentals". This track covers PyTorch, deep neural networks, computer vision, and transformer models.',
      actionUrl: "/learn/courses",
      actionLabel: "Explore Learning Track",
      targetRole: "learner",
      targetTenant: "all",
      targetEmail: "",
      courseId: null,
      meta: { "Recommended Track": "Deep Learning Fundamentals", "Engine": "Curriculum AI Advisor", "Skill Level": "Intermediate to Advanced" },
      createdAtMs: nowMs - 96 * 3600_000,
    },
    {
      id: "notif-8",
      kind: "welcome",
      category: "announcements",
      title: "Welcome to Proshikhon!",
      body: "Complete your profile to get personalized course recommendations.",
      detailedMessage: "Welcome to Proshikhon Enterprise LMS! To help us personalize your learning recommendations, tailor departmental pathways, and connect you with relevant trainers, please complete your profile information and career development goals.",
      actionUrl: "/profile",
      actionLabel: "Complete Profile",
      targetRole: "all",
      targetTenant: "all",
      targetEmail: "",
      courseId: null,
      meta: { "Welcome Stage": "Account Initialized", "Next Steps": "Update Profile & Set Skills", "Support": "support@proshikhon.com" },
      createdAtMs: nowMs - 168 * 3600_000,
    },
  ];

  const insert = db.prepare(`
    INSERT INTO app_notifications (id, kind, category, title, body, detailed_message, action_url, action_label, target_role, target_tenant, target_email, course_id, meta_json, created_at_ms)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  db.exec("BEGIN");
  try {
    for (const d of defaults) {
      insert.run(
        d.id,
        d.kind,
        d.category,
        d.title,
        d.body,
        d.detailedMessage,
        d.actionUrl,
        d.actionLabel,
        d.targetRole,
        d.targetTenant,
        d.targetEmail,
        d.courseId,
        d.meta ? JSON.stringify(d.meta) : null,
        d.createdAtMs,
      );
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

/** Get list of emails for all learners enrolled in a course */
export function getEnrolledLearnersForCourse(courseId: string): string[] {
  const db = getDb();
  const rows = db.prepare("SELECT DISTINCT email FROM learner_enrollments WHERE course_id = ?").all(courseId) as { email: string }[];
  const set = new Set<string>(rows.map((r) => r.email.trim().toLowerCase()));
  if (enrolledCourseIds.includes(courseId)) {
    set.add(demoUsers.learner.email.toLowerCase());
  }
  return Array.from(set);
}

/**
 * Deliver a notification for a course's assignment or quiz ONLY to learners enrolled in that course.
 */
export function notifyCourseEnrolledLearners(courseId: string, notif: {
  id?: string;
  kind: string;
  category: string;
  title: string;
  body: string;
  detailedMessage?: string;
  actionUrl?: string;
  actionLabel?: string;
  meta?: Record<string, string>;
}): number {
  seedDefaultNotificationsIfEmpty();
  const enrolledEmails = getEnrolledLearnersForCourse(courseId);
  if (!enrolledEmails.length) return 0;

  const db = getDb();
  const nowMs = Date.now();
  const insert = db.prepare(`
    INSERT OR REPLACE INTO app_notifications (id, kind, category, title, body, detailed_message, action_url, action_label, target_role, target_tenant, target_email, course_id, meta_json, created_at_ms)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const learnerEmail of enrolledEmails) {
    const id = notif.id ? `${notif.id}-${learnerEmail}` : `notif-${nowMs.toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    insert.run(
      id,
      notif.kind,
      notif.category,
      notif.title,
      notif.body,
      notif.detailedMessage || null,
      notif.actionUrl || null,
      notif.actionLabel || null,
      "learner",
      "all",
      learnerEmail,
      courseId,
      notif.meta ? JSON.stringify(notif.meta) : null,
      nowMs,
    );

    // Also push to learner_inbox for /learn dashboard and learner chat/notices
    pushLearnerNotice(learnerEmail, {
      title: notif.title,
      body: notif.body,
      topic: notif.category,
      icon: notif.kind,
      href: notif.actionUrl || "/learn/assignments",
    });
  }

  return enrolledEmails.length;
}

/**
 * Create a broadcast or role/tenant conditioned notification (Platform Admin, Org Admin, HR Admin).
 */
export function createAppNotification(params: {
  id?: string;
  kind: string;
  category: string;
  title: string;
  body: string;
  detailedMessage?: string;
  actionUrl?: string;
  actionLabel?: string;
  targetRole?: string; // 'all', 'learner', 'trainer', 'org_admin', 'platform_admin'
  targetTenant?: string; // 'all' or specific tenant like 'Acme Corp'
  targetEmail?: string;
  courseId?: string;
  meta?: Record<string, string>;
  createdAtMs?: number;
}): string {
  seedDefaultNotificationsIfEmpty();
  const db = getDb();
  const id = params.id || `notif-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const nowMs = params.createdAtMs || Date.now();

  db.prepare(`
    INSERT OR REPLACE INTO app_notifications (id, kind, category, title, body, detailed_message, action_url, action_label, target_role, target_tenant, target_email, course_id, meta_json, created_at_ms)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    params.kind,
    params.category,
    params.title,
    params.body,
    params.detailedMessage || null,
    params.actionUrl || null,
    params.actionLabel || null,
    params.targetRole || "all",
    params.targetTenant || "all",
    params.targetEmail || "",
    params.courseId || null,
    params.meta ? JSON.stringify(params.meta) : null,
    nowMs,
  );

  // If this announcement targets learners, also push to learner_inbox
  if (params.targetRole === "all" || params.targetRole === "learner") {
    let query = "SELECT email FROM users WHERE role = 'learner'";
    const queryParams: unknown[] = [];
    if (params.targetTenant && params.targetTenant !== "all") {
      query += " AND tenant = ?";
      queryParams.push(params.targetTenant);
    }
    if (params.targetEmail) {
      query += " AND email = ?";
      queryParams.push(params.targetEmail);
    }
    const learners = db.prepare(query).all(...queryParams) as { email: string }[];
    for (const l of learners) {
      pushLearnerNotice(l.email, {
        title: params.title,
        body: params.body,
        topic: params.category,
        icon: params.kind,
        href: params.actionUrl || "/notifications",
      });
    }
  }

  return id;
}

/**
 * Fetch all notifications visible to a specific user according to their role, tenant, email, and enrollments.
 */
export function getNotificationsForUser(email: string, role: Role, tenant?: string): AppNotification[] {
  seedDefaultNotificationsIfEmpty();
  const db = getDb();
  const normalizedEmail = email.trim().toLowerCase();

  // Determine user's enrolled course IDs if learner
  let enrolledSet = new Set<string>();
  if (role === "learner") {
    const enrollRows = db.prepare("SELECT course_id FROM learner_enrollments WHERE email = ?").all(normalizedEmail) as { course_id: string }[];
    enrolledSet = new Set(enrollRows.map((r) => r.course_id));
    if (normalizedEmail === demoUsers.learner.email.toLowerCase()) {
      enrolledCourseIds.forEach((id) => enrolledSet.add(id));
    }
  }

  const rows = db.prepare(`
    SELECT n.*, s.read, s.archived, s.deleted
    FROM app_notifications n
    LEFT JOIN user_notification_state s ON s.notification_id = n.id AND s.email = ?
    WHERE (n.target_email = ? OR n.target_email = '' OR n.target_email IS NULL)
      AND (n.target_role = 'all' OR n.target_role = ?)
      AND (n.target_tenant = 'all' OR n.target_tenant = ? OR n.target_tenant = '' OR n.target_tenant IS NULL)
    ORDER BY n.created_at_ms DESC
  `).all(normalizedEmail, normalizedEmail, role, tenant || "all") as Array<{
    id: string;
    kind: string;
    category: string;
    title: string;
    body: string;
    detailed_message: string | null;
    action_url: string | null;
    action_label: string | null;
    target_role: string;
    target_tenant: string;
    target_email: string;
    course_id: string | null;
    meta_json: string | null;
    created_at_ms: number;
    read: number | null;
    archived: number | null;
    deleted: number | null;
  }>;

  const results: AppNotification[] = [];

  for (const r of rows) {
    if (r.deleted === 1) continue;

    // Condition check: course assignments/quizzes should ONLY be visible to enrolled learners!
    if (r.course_id) {
      if (role === "learner" && !enrolledSet.has(r.course_id)) {
        continue; // Unenrolled learner MUST NOT see this course's assignment or quiz notification
      }
    }

    const isUnread = r.read === null ? true : r.read === 0;

    results.push({
      id: r.id,
      kind: r.kind as AppNotification["kind"],
      category: r.category as AppNotification["category"],
      title: r.title,
      body: r.body,
      time: formatTimeAgo(r.created_at_ms),
      unread: isUnread,
      detailedMessage: r.detailed_message || undefined,
      actionUrl: r.action_url || undefined,
      actionLabel: r.action_label || undefined,
      meta: r.meta_json ? JSON.parse(r.meta_json) : undefined,
    });
  }

  return [...sharedForBell(normalizedEmail), ...results];
}

/** What the API or the phone app raised. The ones raised here are already in the list above. */
function sharedForBell(email: string): AppNotification[] {
  const rows = getDb()
    .prepare("SELECT id, title, body, href, category, read, at_ms FROM shared_notifications WHERE email = ? AND web_ref = '' AND deleted = 0 ORDER BY at_ms DESC")
    .all(email) as { id: string; title: string; body: string; href: string; category: string; read: number; at_ms: number }[];
  const looks: Record<string, Pick<AppNotification, "kind" | "category">> = {
    COURSE: { kind: "course", category: "courses" },
    ASSIGNMENT: { kind: "assignment", category: "assignments" },
    QUIZ: { kind: "exam", category: "exams" },
  };
  return rows.map((r) => ({
    id: `shared-${r.id}`,
    ...(looks[r.category] ?? { kind: "system" as const, category: "system" as const }),
    title: r.title,
    body: r.body,
    time: formatTimeAgo(Number(r.at_ms)),
    unread: Number(r.read) !== 1,
    actionUrl: r.href.startsWith("/") ? r.href : undefined,
  }));
}

/**
 * Update user's notification status (read, unread, archived, deleted).
 */
export function updateUserNotificationState(email: string, notifId: string, change: { read?: boolean; archived?: boolean; deleted?: boolean }) {
  const db = getDb();
  const normalizedEmail = email.trim().toLowerCase();
  const current = db.prepare("SELECT read, archived, deleted FROM user_notification_state WHERE email = ? AND notification_id = ?").get(normalizedEmail, notifId) as
    | { read: number; archived: number; deleted: number }
    | undefined;

  const read = change.read !== undefined ? (change.read ? 1 : 0) : (current?.read ?? 0);
  const archived = change.archived !== undefined ? (change.archived ? 1 : 0) : (current?.archived ?? 0);
  const deleted = change.deleted !== undefined ? (change.deleted ? 1 : 0) : (current?.deleted ?? 0);

  db.prepare(`
    INSERT INTO user_notification_state (email, notification_id, read, archived, deleted, updated_at_ms)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(email, notification_id) DO UPDATE SET
      read = excluded.read,
      archived = excluded.archived,
      deleted = excluded.deleted,
      updated_at_ms = excluded.updated_at_ms
  `).run(normalizedEmail, notifId, read, archived, deleted, Date.now());
}

/**
 * Mark all visible notifications read for this user.
 */
export function markAllUserNotificationsRead(email: string, role: Role, tenant?: string) {
  const notifs = getNotificationsForUser(email, role, tenant);
  for (const n of notifs) {
    updateUserNotificationState(email, n.id, { read: true });
  }
}
