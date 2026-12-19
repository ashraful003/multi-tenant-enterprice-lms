import { learnerHref } from "./catalog";

export type ContactKind = "instructor" | "peer" | "group" | "support";

export interface MessageContact {
  id: string;
  name: string;
  kind: ContactKind;
  role: string;
  courseTitle?: string;
  courseHref?: string;
  email?: string;
  members?: number;
  online: boolean;
  /** Canned reply sent a few seconds after the learner writes (simulates the other side). */
  autoReply: (firstName: string) => { from: string; body: string };
}

export interface SeedMessage {
  from: "me" | "them";
  /** Group chats: who wrote it. */
  author?: string;
  body: string;
  minutesAgo: number;
  file?: { name: string; size: number; resourceId: string };
}

export interface ChatMessage {
  id: string;
  fromMe: boolean;
  author: string;
  body: string;
  at: string;
  file?: { name: string; size: number; href: string };
}

export interface ConversationSummary {
  contact: Omit<MessageContact, "autoReply">;
  last: ChatMessage | null;
  unread: number;
  muted: boolean;
}

export const MESSAGE_MAX = 2000;
export const ATTACHMENT_MAX_MB = 10;

const web = "web-development-fundamentals";
const py = "programming-with-python";

export const messageContacts: MessageContact[] = [
  {
    id: "arif-hossain",
    name: "Dr. Arif Hossain",
    kind: "instructor",
    role: "Instructor",
    courseTitle: "Programming with Python",
    courseHref: learnerHref.course(py),
    email: "arif.hossain@proshikhon.org",
    online: true,
    autoReply: (n) => ({ from: "Dr. Arif Hossain", body: `Thanks, ${n}! I've received your message and will get back to you shortly. Meanwhile, keep practising the loop exercises.` }),
  },
  {
    id: "farzana-rahman",
    name: "Ms. Farzana Rahman",
    kind: "instructor",
    role: "Instructor",
    courseTitle: "Web Development Fundamentals",
    courseHref: learnerHref.course(web),
    email: "farzana.rahman@proshikhon.org",
    online: true,
    autoReply: (n) => ({ from: "Ms. Farzana Rahman", body: `Hi ${n}, thanks for reaching out! I'll review this and reply within a day.` }),
  },
  {
    id: "web-dev-group",
    name: "Web Dev Fundamentals — Class Group",
    kind: "group",
    role: "Course Group",
    courseTitle: "Web Development Fundamentals",
    courseHref: learnerHref.course(web),
    members: 42,
    online: false,
    autoReply: () => ({ from: "Sadia Khan", body: "Good point! 👍 Let's discuss it in the next live session." }),
  },
  {
    id: "tanvir-ahmed",
    name: "Dr. Tanvir Ahmed",
    kind: "instructor",
    role: "Instructor",
    courseTitle: "Database Management Systems",
    courseHref: learnerHref.course("database-management-systems"),
    email: "tanvir.ahmed@proshikhon.org",
    online: false,
    autoReply: (n) => ({ from: "Dr. Tanvir Ahmed", body: `Hello ${n}, message received. I'll answer after today's class.` }),
  },
  {
    id: "sadia-khan",
    name: "Sadia Khan",
    kind: "peer",
    role: "Learner",
    courseTitle: "Web Development Fundamentals",
    courseHref: learnerHref.course(web),
    online: true,
    autoReply: () => ({ from: "Sadia Khan", body: "Sure! Let me check and get back to you 😊" }),
  },
  {
    id: "proshikhon-support",
    name: "Proshikhon Support",
    kind: "support",
    role: "Support Team",
    email: "support@proshikhon.org",
    online: true,
    autoReply: () => ({ from: "Proshikhon Support", body: "Thanks for contacting Proshikhon Support. A team member will respond within 24 hours. For urgent issues, you can also raise a ticket from Help & Support." }),
  },
];

export const seedMessages: Record<string, SeedMessage[]> = {
  "arif-hossain": [
    { from: "them", body: "Hello! Welcome to Programming with Python. Let me know if you have any questions about the course.", minutesAgo: 60 * 24 * 6 },
    { from: "me", body: "Thank you, sir! I'm excited to start.", minutesAgo: 60 * 24 * 6 - 12 },
    { from: "them", body: "I reviewed your project proposal. The idea is good — please add a short section about the data you'll use.", minutesAgo: 60 * 24 * 2 },
    { from: "them", body: "Here is a template you can follow.", minutesAgo: 60 * 24 * 2 - 1, file: { name: "Project Proposal Template (PDF)", size: 184_000, resourceId: "py-syllabus" } },
    { from: "them", body: "Also, don't forget: Lesson 3.3 (For Loops) has a practice exercise worth trying before the midterm.", minutesAgo: 95 },
  ],
  "farzana-rahman": [
    { from: "them", body: "Hi! Module 3: CSS Basics is now published. Start with 2.1 Introduction to CSS.", minutesAgo: 60 * 24 * 3 },
    { from: "me", body: "Thanks! Is the assignment due on Sep 25?", minutesAgo: 60 * 24 * 3 - 20 },
    { from: "them", body: "Yes — Sep 25, 11:59 PM. Submit a ZIP with your HTML and CSS files.", minutesAgo: 60 * 24 * 3 - 25 },
    { from: "them", body: "Great work on Module 1 by the way! 👏", minutesAgo: 60 * 5 },
  ],
  "web-dev-group": [
    { from: "them", author: "Ms. Farzana Rahman", body: "Welcome everyone to the Web Development Fundamentals class group! Use this space to help each other.", minutesAgo: 60 * 24 * 10 },
    { from: "them", author: "Tanvir Hasan", body: "Does anyone have a good resource for Flexbox?", minutesAgo: 60 * 24 },
    { from: "them", author: "Sadia Khan", body: "Try the CSS Layout lesson notes — the Flexbox section is really clear.", minutesAgo: 60 * 23 },
    { from: "them", author: "Mehedi Alam", body: "Live Q&A session tomorrow at 8 PM. Bring your questions!", minutesAgo: 40 },
  ],
  "tanvir-ahmed": [{ from: "them", body: "Welcome to Database Management Systems. The first lesson is ready whenever you are.", minutesAgo: 60 * 24 * 3 }],
  "sadia-khan": [
    { from: "them", body: "Hey! Did you finish the HTML Basics quiz?", minutesAgo: 60 * 26 },
    { from: "me", body: "Yes, I got 9/10! Question 7 tricked me 😅", minutesAgo: 60 * 25 },
    { from: "them", body: "Haha same. Want to study for the CSS quiz together this weekend?", minutesAgo: 60 * 3 },
  ],
  "proshikhon-support": [{ from: "them", body: "Hi! 👋 This is Proshikhon Support. Message us any time if you face a problem with your account, courses or certificates.", minutesAgo: 60 * 24 * 14 }],
};

/** Unread counts for a learner who hasn't opened the conversation yet. */
export const seedUnread: Record<string, number> = {
  "arif-hossain": 2,
  "farzana-rahman": 1,
  "web-dev-group": 3,
  "tanvir-ahmed": 0,
  "sadia-khan": 1,
  "proshikhon-support": 0,
};

export function publicContact({ autoReply: _autoReply, ...c }: MessageContact): Omit<MessageContact, "autoReply"> {
  return c;
}
