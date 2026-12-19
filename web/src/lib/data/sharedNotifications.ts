import type { Role } from "@/lib/session";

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
}

export const notificationCategories: { id: NotificationCategory; label: string }[] = [
  { id: "announcements", label: "Announcements" },
  { id: "courses", label: "Courses" },
  { id: "assignments", label: "Assignments" },
  { id: "exams", label: "Exams" },
  { id: "system", label: "System" },
];

export const notificationsByRole: Record<Role, AppNotification[]> = {
  learner: [
    { id: "l1", kind: "announcement", category: "announcements", title: "New Course Available", body: 'A new course "Introduction to Machine Learning" is now available. Start learning today!', time: "2 hours ago", unread: true },
    { id: "l2", kind: "assignment", category: "assignments", title: "Assignment Deadline Reminder", body: 'Your assignment "Data Preprocessing" is due in 2 days (Sep 23, 2026).', time: "5 hours ago", unread: true },
    { id: "l3", kind: "certificate", category: "courses", title: "Certificate Earned", body: 'Congratulations! You have earned a certificate for "Python for Data Science".', time: "1 day ago", unread: true },
    { id: "l4", kind: "message", category: "courses", title: "New Message", body: "You have received a new message from your instructor.", time: "1 day ago", unread: false },
    { id: "l5", kind: "exam", category: "exams", title: "Upcoming Exam", body: 'Your exam "Machine Learning Basics" is scheduled for Sep 28, 2026.', time: "2 days ago", unread: false },
    { id: "l6", kind: "system", category: "system", title: "System Update", body: "The platform will undergo maintenance on Sep 30, 2026 from 2:00 AM to 5:00 AM (BST).", time: "3 days ago", unread: false },
    { id: "l7", kind: "suggestion", category: "courses", title: "Learning Suggestion", body: 'Based on your progress, we suggest you enroll in "Deep Learning Fundamentals".', time: "4 days ago", unread: false },
    { id: "l8", kind: "welcome", category: "announcements", title: "Welcome to Proshikhon!", body: "Complete your profile to get personalized course recommendations.", time: "1 week ago", unread: false },
  ],
  trainer: [
    { id: "t1", kind: "assignment", category: "assignments", title: "Assignment Submitted", body: '14 learners submitted "Data Preprocessing Assignment". 6 are awaiting grading.', time: "1 hour ago", unread: true },
    { id: "t2", kind: "exam", category: "exams", title: "Exam Grading Required", body: '"Machine Learning Basics" has 9 descriptive answers that need manual grading.', time: "3 hours ago", unread: true },
    { id: "t3", kind: "course", category: "courses", title: "Live Class Reminder", body: '"Feature Engineering Q&A" starts tomorrow at 7:00 PM with Cohort ML-Sep-26.', time: "6 hours ago", unread: true },
    { id: "t4", kind: "announcement", category: "courses", title: "Course Approved", body: '"Introduction to Machine Learning" v2 was approved by the Org Admin and is now published.', time: "1 day ago", unread: false },
    { id: "t5", kind: "message", category: "courses", title: "New Discussion Question", body: "Niloy Debnath asked a question in Lecture 01 discussions.", time: "2 days ago", unread: false },
    { id: "t6", kind: "system", category: "system", title: "Video Processed", body: "Lecture_05_Feature_Engineering.mp4 finished transcoding (1080p, 720p, 480p).", time: "3 days ago", unread: false },
  ],
  org_admin: [
    { id: "o1", kind: "alert", category: "courses", title: "Training Incomplete", body: "38 employees in Operations have not completed Fire Safety Refresher.", time: "2 hours ago", unread: true },
    { id: "o2", kind: "exam", category: "exams", title: "Compliance Deadline", body: "Anti-Harassment Policy certification closes in 5 days — completion is at 82%.", time: "4 hours ago", unread: true },
    { id: "o3", kind: "course", category: "courses", title: "Course Approval Requested", body: 'Dr. Ahmad Rahman submitted "Deep Learning Fundamentals" for approval.', time: "1 day ago", unread: true },
    { id: "o4", kind: "announcement", category: "announcements", title: "Seat Utilization at 91%", body: "Acme Corp is using 782 of 860 seats. Consider requesting additional seats.", time: "2 days ago", unread: false },
    { id: "o5", kind: "assignment", category: "assignments", title: "Learning Plan Completed", body: "Engineering onboarding plan was completed by 24 new hires.", time: "3 days ago", unread: false },
    { id: "o6", kind: "system", category: "system", title: "Scheduled Maintenance", body: "The platform will undergo maintenance on Sep 30, 2026 from 2:00 AM to 5:00 AM (BST).", time: "3 days ago", unread: false },
  ],
  platform_admin: [
    { id: "p1", kind: "alert", category: "system", title: "Tenant Issue", body: "ABC Textiles Ltd reports SSO login failures for 12 users since 09:40.", time: "30 minutes ago", unread: true },
    { id: "p2", kind: "system", category: "system", title: "Infrastructure Alert", body: "Database replica db-ap-south-2 replication lag exceeded 30s.", time: "1 hour ago", unread: true },
    { id: "p3", kind: "course", category: "courses", title: "Transcoding Failure", body: "3 jobs failed on node transcoder-04 (codec error). Auto-retry scheduled.", time: "2 hours ago", unread: true },
    { id: "p4", kind: "alert", category: "system", title: "System Health Degraded", body: "API p95 latency reached 820ms in ap-south-1 for 10 minutes.", time: "5 hours ago", unread: false },
    { id: "p5", kind: "announcement", category: "announcements", title: "New Organization Onboarded", body: "Northwind Logistics completed onboarding with 1,200 seats.", time: "1 day ago", unread: false },
  ],
};
