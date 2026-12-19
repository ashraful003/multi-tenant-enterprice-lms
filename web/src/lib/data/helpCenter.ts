import type { Role } from "@/lib/session";

export type HelpCategoryId = "getting-started" | "account" | "courses" | "assessments" | "technical" | "admin";

export interface HelpCategory {
  id: HelpCategoryId;
  title: string;
  description: string;
  roles?: Role[];
}

export interface Faq {
  id: string;
  category: HelpCategoryId;
  question: string;
  answer: string[];
  link?: { label: string; href: string };
  roles?: Role[];
}

export const helpCategories: HelpCategory[] = [
  { id: "getting-started", title: "Getting Started", description: "Logging in, your dashboard and finding your way around." },
  { id: "account", title: "Account & Security", description: "Passwords, two-factor authentication and your profile." },
  { id: "courses", title: "Courses & Learning", description: "Assigned courses, lessons, progress and materials." },
  { id: "assessments", title: "Assessments & Certificates", description: "Quizzes, assignments, results and certificates." },
  { id: "technical", title: "Technical Issues", description: "Video playback, browsers, the mobile app and notifications." },
  {
    id: "admin",
    title: "Trainers & Admins",
    description: "Managing courses, learners, seats and your organization.",
    roles: ["trainer", "org_admin", "platform_admin"],
  },
];

export const popularTopics = ["reset password", "two-factor", "locked lesson", "certificate", "video not playing", "create account"];

export const faqs: Faq[] = [
  {
    id: "how-to-login",
    category: "getting-started",
    question: "How do I log in to Proshikhon?",
    answer: [
      "Open the Login page and enter the work email and password your organization set up for you, then click Log In.",
      "If your organization uses Google or Microsoft sign-in, choose Continue with Google or Continue with Microsoft instead.",
    ],
    link: { label: "Go to Login", href: "/login" },
  },
  {
    id: "no-account",
    category: "getting-started",
    question: "I don't have an account. How do I join?",
    answer: [
      "Learners can create an account themselves on the Sign Up page — just your name, email and a password.",
      "Trainers and HR / organization admins don’t sign up themselves: your organization admin creates your account and shares your sign-in email and password.",
    ],
    link: { label: "Create an account", href: "/signup" },
  },
  {
    id: "dashboard",
    category: "getting-started",
    question: "Where do I find my courses and deadlines?",
    answer: [
      "Your Dashboard shows what's due next. My Courses lists every course you're enrolled in, and My Tasks collects upcoming assignments, quizzes and exams across all courses.",
    ],
    link: { label: "Open My Courses", href: "/learn/courses" },
    roles: ["learner"],
  },
  {
    id: "forgot-password",
    category: "account",
    question: "I forgot my password. How do I reset it?",
    answer: [
      "On the Login page click Forgot Password?, enter your registered email and choose Send Reset Link.",
      "Open the link (it expires in 30 minutes), set a new password that meets all the requirements, then log in with it.",
    ],
    link: { label: "Reset my password", href: "/forgot-password" },
  },
  {
    id: "change-password",
    category: "account",
    question: "How do I change my password?",
    answer: ["Go to Account Settings → Change Password, enter your current password, then your new password twice and click Update Password."],
    link: { label: "Change password", href: "/account-settings/change-password" },
  },
  {
    id: "two-factor",
    category: "account",
    question: "How do I turn on two-factor authentication?",
    answer: ["Open Account Settings. In the Your Account is Secure card, click Enable Now next to Two-Factor Authentication."],
    link: { label: "Open Account Settings", href: "/account-settings" },
  },
  {
    id: "update-profile",
    category: "account",
    question: "How do I update my name, phone number or photo?",
    answer: [
      "Go to My Profile, edit your details in Personal Information and click Save Changes. Use the camera button on your picture to upload a new photo.",
      "Your email address is managed by your organization and can't be changed here.",
    ],
    link: { label: "Open My Profile", href: "/profile" },
  },
  {
    id: "locked-lesson",
    category: "courses",
    question: "Why is a lesson locked?",
    answer: ["Lessons unlock in order. Finish the current lesson and click Mark as Completed to open the next one."],
    roles: ["learner"],
  },
  {
    id: "progress",
    category: "courses",
    question: "My progress isn't updating. What should I do?",
    answer: [
      "Make sure you clicked Mark as Completed at the end of each lesson — watching the video alone doesn't mark it complete.",
      "If the progress ring still doesn't change after refreshing the page, open a support ticket with the course and lesson name.",
    ],
  },
  {
    id: "materials",
    category: "courses",
    // the link opens a learner lecture, which other roles can't open
    roles: ["learner"],
    question: "Where can I download lecture slides and resources?",
    answer: ["Open the lecture and select the Resources tab. Each file opens in the File Viewer, where you can download it."],
    link: { label: "Browse a lecture's resources", href: "/learn/courses/intro-to-machine-learning/lectures/lecture-01?tab=resources" },
  },
  {
    id: "quiz-timer",
    category: "assessments",
    question: "What happens if the quiz timer runs out?",
    answer: ["Your quiz is submitted automatically with the answers you've given so far. Use Flag for Review to mark questions you want to revisit before time is up."],
  },
  {
    id: "assignment-upload",
    category: "assessments",
    question: "Which files can I submit for an assignment?",
    answer: [
      "Each assignment lists its accepted format and maximum size under Assignment Details — for example Jupyter Notebooks (.ipynb) up to 50 MB.",
      "You can also use Text Submission when the assignment allows it.",
    ],
  },
  {
    id: "certificate",
    category: "assessments",
    question: "When do I receive my certificate?",
    answer: ["Certificates are issued automatically once you complete every module and pass the required assessments. You'll get a notification and find it under My Certificates."],
    link: { label: "Open My Certificates", href: "/learn/certificates" },
  },
  {
    id: "retake",
    category: "assessments",
    question: "Can I retake a quiz?",
    answer: ["If your trainer allows retakes, a Retake Quiz button appears on the results screen. The number of attempts is shown in the quiz information."],
  },
  {
    id: "video",
    category: "technical",
    question: "A video won't play or keeps buffering.",
    answer: [
      "Check your internet connection and refresh the page. Proshikhon works best in the latest Chrome, Edge, Firefox or Safari.",
      "If only one video fails, open a support ticket with the course and lecture name so we can check the file.",
    ],
  },
  {
    id: "mobile",
    category: "technical",
    question: "Is there a mobile app?",
    answer: ["Yes — the Proshikhon app for Android and iOS uses the same account. Log in with your usual email and password."],
  },
  {
    id: "notifications",
    category: "technical",
    question: "I'm not receiving notifications or emails.",
    answer: [
      "Open Notifications and make sure Email Notifications is turned on. Also check your spam folder and add support@proshikhon.com to your contacts.",
    ],
    link: { label: "Open Notifications", href: "/notifications" },
  },
  {
    id: "grading",
    category: "admin",
    question: "Where do I grade submissions?",
    answer: ["Open Grading in Trainer Studio. Submissions awaiting review are listed per course and cohort."],
    roles: ["trainer"],
  },
  {
    id: "add-employees",
    category: "admin",
    question: "How do I add employees to our organization?",
    answer: ["Go to Employees → Add Employee. Enter their name, email, role and a password — they sign in with that email and password. Use Set sign-in password on an existing employee to create or reset their login."],
    link: { label: "Open Employees", href: "/employees" },
    roles: ["org_admin"],
  },
  {
    id: "seats",
    category: "admin",
    question: "We're running out of seats. How do we get more?",
    answer: ["Open Seats to see current usage and request additional seats. Your platform account manager confirms the change."],
    link: { label: "Open Seats", href: "/seats" },
    roles: ["org_admin"],
  },
  {
    id: "tenant-issues",
    category: "admin",
    question: "Where do I see tenant and infrastructure issues?",
    answer: ["Infrastructure Health and Support Sessions in the Platform Admin area show current incidents and open tenant issues."],
    link: { label: "Infrastructure Health", href: "/platform-admin/infrastructure" },
    roles: ["platform_admin"],
  },
];

export const supportContact = {
  email: "support@proshikhon.com",
  phone: "+880 9612-345678",
  hours: "Sunday – Thursday, 9:00 AM – 6:00 PM (BST)",
  responseTimes: [
    { priority: "High", time: "within 4 business hours" },
    { priority: "Normal", time: "within 1 business day" },
    { priority: "Low", time: "within 3 business days" },
  ],
};

export function visibleFor<T extends { roles?: Role[] }>(items: T[], role: Role): T[] {
  return items.filter((item) => !item.roles || item.roles.includes(role));
}
