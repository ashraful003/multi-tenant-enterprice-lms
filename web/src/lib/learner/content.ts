import { learnerHref } from "./catalog";

export type TaskType = "Assignment" | "Lesson" | "Exam" | "Reading";
export type TaskStatus = "todo" | "in_progress" | "completed";

export interface LearnerTask {
  id: string;
  title: string;
  course: string;
  type: TaskType;
  due: string;
  dueLabel: string;
  daysLeft?: string;
  status: TaskStatus;
  href: string;
}

const py = "programming-with-python";
const web = "web-development-fundamentals";

export const learnerTasks: LearnerTask[] = [
  { id: "t1", title: "Submit Project Proposal", course: "Web Development Fundamentals", type: "Assignment", due: "2025-03-25", dueLabel: "Mar 25, 2025", daysLeft: "2 days left", status: "todo", href: learnerHref.assignment(web, "module-2") },
  { id: "t2", title: "Complete Module 3: CSS Basics", course: "Web Development Fundamentals", type: "Lesson", due: "2025-03-26", dueLabel: "Mar 26, 2025", daysLeft: "3 days left", status: "in_progress", href: learnerHref.mod(web, "module-2") },
  { id: "t3", title: "Midterm Exam", course: "Programming with Python", type: "Exam", due: "2025-03-28", dueLabel: "Mar 28, 2025", daysLeft: "5 days left", status: "todo", href: learnerHref.moduleQuiz(py, "module-8") },
  { id: "t4", title: "Submit UI Design", course: "UI/UX Design Principles", type: "Assignment", due: "2025-03-30", dueLabel: "Mar 30, 2025", daysLeft: "7 days left", status: "todo", href: learnerHref.course("ui-ux-design-principles") },
  { id: "t5", title: "Watch: Introduction to Databases", course: "Database Management Systems", type: "Lesson", due: "2025-03-31", dueLabel: "Mar 31, 2025", daysLeft: "8 days left", status: "todo", href: learnerHref.lesson("database-management-systems", "module-1", "1-1") },
  { id: "t6", title: "Read: Software Engineering Overview", course: "Software Engineering", type: "Reading", due: "2025-04-02", dueLabel: "Apr 02, 2025", daysLeft: "10 days left", status: "todo", href: learnerHref.course("software-engineering") },
  { id: "t7", title: "Group Assignment", course: "Software Engineering", type: "Assignment", due: "2025-04-05", dueLabel: "Apr 05, 2025", daysLeft: "13 days left", status: "todo", href: learnerHref.course("software-engineering") },
  { id: "t8", title: "Watch: For Loops in Python", course: "Programming with Python", type: "Lesson", due: "2025-03-27", dueLabel: "Mar 27, 2025", daysLeft: "4 days left", status: "in_progress", href: learnerHref.lesson(py, "module-3", "3-3") },
  { id: "t9", title: "Listen: Introduction to Data Structures", course: "Data Structures and Algorithms", type: "Lesson", due: "2025-03-29", dueLabel: "Mar 29, 2025", daysLeft: "6 days left", status: "in_progress", href: learnerHref.lesson("data-structures-and-algorithms", "module-2", "2-4") },
  { id: "t10", title: "Complete Module 1", course: "Machine Learning Basics", type: "Lesson", due: "2025-03-20", dueLabel: "Mar 20, 2025", status: "completed", href: learnerHref.moduleComplete(web, "module-1") },
  { id: "t11", title: "Quiz 1", course: "Machine Learning Basics", type: "Exam", due: "2025-03-18", dueLabel: "Mar 18, 2025", status: "completed", href: learnerHref.lesson(web, "module-1", "1-6") },
  { id: "t12", title: "Read: AI in Modern World", course: "Artificial Intelligence", type: "Reading", due: "2025-03-15", dueLabel: "Mar 15, 2025", status: "completed", href: learnerHref.course("artificial-intelligence-basics") },
];

export const TASKS_TODAY = "2025-03-18";

export type NotificationTopic = "assignments" | "exams" | "courses" | "announcements" | "messages" | "certificates";
export type NotificationIcon = "assignment" | "module" | "exam" | "certificate" | "announcement" | "reminder" | "message" | "enrolled";

export interface LearnerNotification {
  id: string;
  title: string;
  body: string;
  time: string;
  topic: NotificationTopic;
  icon: NotificationIcon;
  unreadByDefault: boolean;
  href: string;
}

export const learnerNotifications: LearnerNotification[] = [
  { id: "n1", title: "New Assignment Posted", body: 'A new assignment "Submit Project Proposal" has been posted in Web Development Fundamentals.', time: "10 minutes ago", topic: "assignments", icon: "assignment", unreadByDefault: true, href: learnerHref.assignment(web, "module-2") },
  { id: "n2", title: "Module Published", body: "Module 3: CSS Basics is now available. Start learning now!", time: "1 hour ago", topic: "courses", icon: "module", unreadByDefault: true, href: learnerHref.mod(web, "module-2") },
  { id: "n3", title: "Exam Schedule Released", body: "Your midterm exam for Programming with Python has been scheduled on Mar 28, 2025.", time: "3 hours ago", topic: "exams", icon: "exam", unreadByDefault: true, href: learnerHref.moduleQuiz(py, "module-8") },
  { id: "n4", title: "Certificate Earned", body: "Congratulations! You have earned a certificate for Machine Learning Basics.", time: "1 day ago", topic: "assignments", icon: "certificate", unreadByDefault: false, href: "/learn/certificates" },
  { id: "n5", title: "General Announcement", body: "The platform will undergo scheduled maintenance on Mar 30, 2025 from 12:00 AM to 2:00 AM (BDT).", time: "1 day ago", topic: "announcements", icon: "announcement", unreadByDefault: false, href: "/help" },
  { id: "n6", title: "Assignment Deadline Reminder", body: 'Your assignment "UI Design Principles" is due in 2 days.', time: "2 days ago", topic: "assignments", icon: "reminder", unreadByDefault: false, href: "/learn/tasks" },
  { id: "n7", title: "New Message from Instructor", body: "You have a new message from Dr. Arif Hossain regarding your project proposal.", time: "2 days ago", topic: "messages", icon: "message", unreadByDefault: false, href: "/learn/messages" },
  { id: "n8", title: "You're Enrolled in a New Course", body: 'You have been enrolled in "Database Management Systems".', time: "3 days ago", topic: "courses", icon: "enrolled", unreadByDefault: false, href: learnerHref.course("database-management-systems") },
  { id: "n9", title: "Quiz Results Available", body: "Your results for Quiz 1: Machine Learning Basics are now available.", time: "4 days ago", topic: "exams", icon: "exam", unreadByDefault: false, href: "/learn/tasks" },
  { id: "n10", title: "Assignment Graded", body: 'Your assignment "HTML Page Structure" has been graded. Score: 92%.', time: "5 days ago", topic: "assignments", icon: "assignment", unreadByDefault: false, href: "/learn/assignments" },
  { id: "n11", title: "New Course Available", body: "Sustainability and Green Skills is now open for enrollment.", time: "6 days ago", topic: "courses", icon: "enrolled", unreadByDefault: false, href: learnerHref.course("sustainability-and-green-skills") },
  { id: "n12", title: "Holiday Schedule", body: "Live sessions will pause during the Eid holidays. Recorded lessons remain available.", time: "1 week ago", topic: "announcements", icon: "announcement", unreadByDefault: false, href: "/help" },
];

export const notificationPrefs = [
  { key: "assignments", label: "Assignments" },
  { key: "exams", label: "Exams" },
  { key: "courses", label: "Course Updates" },
  { key: "announcements", label: "Announcements" },
  { key: "messages", label: "Messages" },
  { key: "certificates", label: "Certificates" },
] as const;

export type NotificationPrefKey = (typeof notificationPrefs)[number]["key"];

export interface LearnerCertificate {
  id: string;
  title: string;
  kind: "course" | "exam";
  typeLabel: string;
  description: string;
  issued: string;
  status: "Completed" | "Passed";
  courseId: string;
  theme: "blue" | "teal" | "purple" | "gold";
}

export const courseReviews = [
  { author: "Sadia Khan", rating: 5, time: "2 weeks ago", text: "Clear explanations and great practice exercises. The projects really helped me understand the concepts." },
  { author: "Tanvir Hasan", rating: 5, time: "1 month ago", text: "The instructor explains everything step by step. Highly recommended for beginners." },
  { author: "Mehedi Alam", rating: 4, time: "1 month ago", text: "Very good course. I'd love a few more advanced examples in the later modules." },
  { author: "Rumana Akter", rating: 5, time: "2 months ago", text: "Well structured and easy to follow. The quizzes are a nice way to check progress." },
];

export const seedDiscussion = [
  { author: "Tanvir Hasan", time: "2 days ago", text: "Is there a quick way to remember when to use a while loop instead of a for loop?" },
  { author: "Dr. Arif Hossain", time: "2 days ago", text: "Use for when you know how many times to repeat, and while when you repeat until a condition changes." },
  { author: "Sadia Khan", time: "1 day ago", text: "The examples in this lesson were really helpful, thanks!" },
];

export const seedQuestions = [
  { author: "Mehedi Alam", time: "3 days ago", text: "Can range() count backwards?", answer: "Yes — pass a negative step, for example range(10, 0, -1)." },
  { author: "Rumana Akter", time: "1 day ago", text: "Do the practice exercises count towards the final grade?", answer: "No, they're for practice only. Assignments and the final exam are graded." },
];
