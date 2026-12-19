import type {
  ActivityEntry,
  CertificateRequest,
  CertificateTemplate,
  CoverArt,
  Difficulty,
  ExamAttempt,
  IssuedCertificate,
  LessonType,
  LiveSession,
  MediaItem,
  QuestionStatus,
  QuestionType,
  StudioAssignment,
  StudioCourse,
  StudioConversation,
  StudioData,
  StudioExam,
  StudioLearner,
  StudioLesson,
  StudioModule,
  StudioNotification,
  StudioQuestion,
  StudioResource,
  StudioReview,
  StudioSubmission,
} from "./types";

let seed = 20251210;
const rand = () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};
const pick = <T,>(list: T[]) => list[Math.floor(rand() * list.length)];
const iso = (y: number, m: number, d: number, h = 10, min = 0) => new Date(Date.UTC(y, m - 1, d, h - 6, min)).toISOString();

const firstNames = ["Sadia", "Rafiul", "Tasnima", "Mehedi", "Safwan", "Nusrat", "Ahnaf", "Israt", "Tanvir", "Fariha", "Rafi", "Mitu", "Nabil", "Imran", "Tania", "Sumaiya", "Junaid", "Tanzila", "Fahim", "Labiba", "Siam", "Mim", "Sabbir", "Anika", "Rakib", "Farzana", "Arif", "Nadia", "Shakil", "Tahmid", "Raisa", "Zarif", "Maliha", "Riyad", "Samira", "Hasib", "Afsana", "Nayeem", "Lamia", "Omar"];
const lastNames = ["Sultana", "Karim", "Ahmed", "Hasan", "Nayeem", "Rahman", "Adnan", "Faria", "Jahan", "Tabassum", "Afrin", "Farhana", "Hossain", "Akter", "Khan", "Islam", "Chowdhury", "Nur", "Sarker", "Mahmud", "Uddin", "Alam", "Siddique", "Haque", "Das", "Roy", "Bari", "Kabir", "Mollah", "Talukder"];
const emailOf = (name: string) => `${name.toLowerCase().replace(/[^a-z]+/g, ".").replace(/\.$/, "")}@example.com`;

let idCounter = 0;
const uid = (prefix: string) => `${prefix}-${(++idCounter).toString(36)}`;

function lesson(title: string, type: LessonType, durationMin: number, status: "Published" | "Draft" = "Published", extra: Partial<StudioLesson> = {}): StudioLesson {
  return {
    id: uid("l"),
    title,
    type,
    durationMin,
    status,
    description: `Learn ${title.toLowerCase()} with clear explanations and practical examples.`,
    content: `In this lesson, we will explore ${title.toLowerCase()} in detail.\n\nYou will learn:\n- The key concepts\n- Common patterns and examples\n- Best practices\n- Real-world use cases`,
    objectives: [`Understand ${title.toLowerCase()}`, "Apply the concepts in a small project", "Avoid common mistakes"],
    completionMode: type === "Quiz" ? "quiz" : "viewed",
    resources: [],
    chapters: [],
    captions: [],
    transcript: [],
    allowDownloads: true,
    discussion: true,
    tags: [],
    level: "Beginner",
    ...extra,
  };
}

const res = (name: string, kind: StudioResource["kind"], sizeBytes: number, addedAt: string): StudioResource => ({ id: uid("r"), name, kind, sizeBytes, addedAt });

function mod(title: string, description: string, lessons: StudioLesson[], extra: Partial<StudioModule> = {}): StudioModule {
  return {
    id: uid("m"),
    title,
    description,
    durationMin: lessons.reduce((s, l) => s + l.durationMin, 0),
    visibility: "Published",
    outcomes: [`Understand ${title.toLowerCase()}`, "Practise with hands-on exercises", "Build confidence for the next module"],
    completion: { mode: "all", count: 4, score: 70 },
    lessons,
    resources: [],
    ...extra,
  };
}

function genericLessons(topic: string, count: number, totalMin: number) {
  const titles = ["Introduction", "Core Concepts", "Hands-on Practice", "Deep Dive", "Common Patterns", "Real-World Example", "Best Practices", "Tools & Workflow", "Project Walkthrough", "Review & Quiz"];
  const per = Math.max(8, Math.round(totalMin / count));
  return Array.from({ length: count }, (_, i) => lesson(`${topic}: ${titles[i % titles.length]}`, i === count - 1 ? "Quiz" : i === 5 ? "Assignment" : i === 6 ? "Live Session" : i % 3 === 1 ? "Reading" : "Video", per));
}

function webDevModules(): StudioModule[] {
  const m1 = mod("Getting Started with Web Development", "Introduction to web development fundamentals, tools, and setup.", [
    lesson("What is Web Development?", "Video", 12),
    lesson("Setting Up Your Development Environment", "Reading", 10),
    lesson("Your First Web Page", "Video", 18),
    lesson("Web Development Tools Overview", "Reading", 15, "Draft"),
    lesson("Module 1 Quiz", "Quiz", 10),
  ]);
  const html = mod(
    "HTML Fundamentals",
    "Learn HTML structure, elements, and best practices. Build a strong foundation for modern web development.",
    [
      lesson("Introduction to HTML", "Video", 12, "Published", {
        description: "Watch and learn about HTML, its purpose, and how it works in web development.",
        content: "In this lesson, you will learn what HTML is, why it is important, and how it works. We will explore the basic structure of an HTML document, common elements, and real-world use cases.",
        objectives: ["Understand what HTML is and its role in web development", "Identify the basic structure of an HTML document", "Recognize common HTML elements and their usage", "See real-world examples of HTML in websites"],
        media: { fileName: "introduction-to-html.mp4", sizeBytes: 198_000_000, format: "MP4", durationSec: 756, resolution: "1920 × 1080", processing: "Complete" },
        tags: ["HTML", "Web Development"],
        resources: [res("HTML_Introduction_Slides.pdf", "PDF", 1_200_000, iso(2024, 3, 9)), res("Starter_Files.zip", "Archive", 980_000, iso(2024, 3, 9)), res("Glossary.txt", "Text", 8_000, iso(2024, 3, 9))],
        transcript: [
          { time: "00:00", text: "Welcome to Introduction to HTML." },
          { time: "00:45", text: "HTML stands for HyperText Markup Language." },
          { time: "02:10", text: "Every page starts with a doctype and an html element." },
          { time: "05:30", text: "Headings, paragraphs and links are the most common elements." },
          { time: "09:15", text: "Let's look at how real websites use HTML." },
        ],
      }),
      lesson("HTML Tags & Elements", "Reading", 18),
      lesson("Forms & Input", "Video", 20, "Published", {
        description: "Learn how to create and work with HTML forms and different input types. Understand form structure, validation, and best practices for collecting user data.",
        content:
          "In this lesson, we will explore HTML forms and input elements in detail. Forms are essential for collecting user information, and HTML provides various input types to handle different kinds of data.\n\nYou will learn:\n- The structure of an HTML form\n- Common input types (text, email, password, number, date, etc.)\n- Form labels and validation\n- Best practices for accessible forms\n- Real-world examples and hands-on practice",
        objectives: ["Understand the structure of an HTML form", "Learn different input types and their use cases", "Implement form labels and validation", "Apply best practices for accessible forms", "Build a complete and functional contact form"],
        media: { fileName: "html-forms-lesson3.mp4", sizeBytes: 245_000_000, format: "MP4", durationSec: 754, resolution: "1920 × 1080", processing: "Complete" },
        resources: [res("HTML_Forms_Guide.pdf", "PDF", 2_800_000, iso(2024, 3, 10)), res("Form_Example.zip", "Archive", 1_500_000, iso(2024, 3, 10)), res("Input_Types_Reference.pdf", "PDF", 640_000, iso(2024, 3, 10))],
        chapters: [
          { id: uid("c"), time: "00:00", title: "Introduction" },
          { id: uid("c"), time: "01:40", title: "Form structure" },
          { id: uid("c"), time: "04:20", title: "Input types" },
          { id: uid("c"), time: "08:05", title: "Labels and validation" },
          { id: uid("c"), time: "10:50", title: "Accessible forms" },
        ],
        captions: [{ id: uid("cap"), language: "English", fileName: "html-forms-lesson3.en.vtt" }],
        tags: ["HTML", "Forms"],
      }),
      lesson("Semantic HTML Audio Guide", "Audio", 18, "Published", {
        description: "Listen and learn the key concepts of semantic HTML, with real-world examples and best practices.",
        content: "In this audio lesson, we will explore the importance of semantic HTML, common semantic elements, and how they improve accessibility, SEO, and maintainability. This audio guide provides clear explanations and practical examples to help you understand and apply semantic HTML in real projects.",
        media: { fileName: "semantic-html-audio-guide.mp3", sizeBytes: 18_400_000, format: "MP3", durationSec: 1105, bitrate: "320 kbps", processing: "Complete" },
        transcript: [
          { time: "00:00", text: "Welcome to the Semantic HTML Audio Guide." },
          { time: "00:32", text: "Today we'll learn why semantic HTML matters..." },
          { time: "02:15", text: "Let's start with what semantic HTML means..." },
          { time: "04:10", text: "Common semantic elements include header, nav, main..." },
          { time: "07:25", text: "These elements help with accessibility and SEO..." },
          { time: "12:40", text: "Let's look at a real-world example..." },
          { time: "16:05", text: "To summarize, semantic HTML makes your web content..." },
        ],
        chapters: [
          { id: uid("c"), time: "00:00", title: "Introduction" },
          { id: uid("c"), time: "02:15", title: "What is Semantic HTML?" },
          { id: uid("c"), time: "07:25", title: "Common Semantic Elements" },
          { id: uid("c"), time: "12:40", title: "Real-World Example" },
          { id: uid("c"), time: "16:05", title: "Summary & Best Practices" },
        ],
      }),
      lesson("HTML Mini Quiz", "Quiz", 10),
    ],
    {
      outcomes: ["Understand the structure of an HTML document", "Use common HTML elements and attributes", "Create forms and input fields", "Apply semantic HTML for better accessibility", "Build a simple, well-structured web page"],
      resources: [res("HTML_CheatSheet.pdf", "PDF", 245_000, iso(2024, 3, 10)), res("Example_Files.zip", "Archive", 4_200_000, iso(2024, 3, 10)), res("Useful HTML Resources.txt", "Text", 12_000, iso(2024, 3, 9))],
    },
  );
  html.durationMin = 135;
  const rest = [
    mod("CSS Styling and Layouts", "Master CSS styling, layouts, and responsive design.", genericLessons("CSS", 10, 210)),
    mod("JavaScript Essentials", "Learn JavaScript fundamentals and modern ES6+ features.", genericLessons("JavaScript", 10, 260)),
    mod("React for Modern UIs", "Build modern web applications with React.", genericLessons("React", 8, 190)),
    mod("Node.js and Express", "Build backend APIs with Node.js and Express.", genericLessons("Node.js", 8, 190)),
    mod("Full-Stack Project: DevConnect", "Build and ship a complete full-stack project.", genericLessons("DevConnect", 8, 300)),
    mod("Deployment & Next Steps", "Deploy your apps and plan your next steps.", genericLessons("Deployment", 4, 100)),
  ];
  m1.durationMin = 80;
  return [m1, html, ...rest];
}

interface CourseSeed {
  title: string;
  category: string;
  format: StudioCourse["format"];
  enrolled: number;
  completion: number;
  status: StudioCourse["status"];
  updated: [number, number, number];
  rating: number;
  reviews: number;
  cover: CoverArt;
  level: string;
}

const courseSeeds: CourseSeed[] = [
  { title: "Complete Web Development Bootcamp", category: "Technology", format: "Self-Paced", enrolled: 320, completion: 88, status: "Published", updated: [2024, 12, 10], rating: 4.8, reviews: 428, cover: "webdev", level: "Beginner" },
  { title: "Data Analysis with Python", category: "Data & Analytics", format: "Self-Paced", enrolled: 248, completion: 62, status: "Published", updated: [2024, 12, 5], rating: 4.7, reviews: 211, cover: "python", level: "Intermediate" },
  { title: "Digital Marketing Masterclass", category: "Marketing", format: "Self-Paced", enrolled: 186, completion: 40, status: "Draft", updated: [2024, 12, 2], rating: 4.5, reviews: 96, cover: "marketing", level: "Beginner" },
  { title: "Leadership & Team Management", category: "Business", format: "Blended", enrolled: 142, completion: 75, status: "Published", updated: [2024, 11, 28], rating: 4.6, reviews: 88, cover: "leadership", level: "Intermediate" },
  { title: "AI for Everyone", category: "Technology", format: "Self-Paced", enrolled: 96, completion: 28, status: "Review", updated: [2024, 11, 20], rating: 4.4, reviews: 41, cover: "ai", level: "Beginner" },
  { title: "Effective Communication Skills", category: "Personal Development", format: "Self-Paced", enrolled: 210, completion: 68, status: "Published", updated: [2024, 11, 18], rating: 4.5, reviews: 102, cover: "communication", level: "Beginner" },
  { title: "Project Management Fundamentals", category: "Business", format: "Self-Paced", enrolled: 134, completion: 52, status: "Archived", updated: [2024, 11, 10], rating: 4.3, reviews: 57, cover: "project", level: "Intermediate" },
  { title: "Graphic Design for Non-Designers", category: "Design", format: "Self-Paced", enrolled: 87, completion: 36, status: "Published", updated: [2024, 11, 5], rating: 4.4, reviews: 33, cover: "design", level: "Beginner" },
  { title: "Productivity Mastery", category: "Personal Development", format: "Self-Paced", enrolled: 156, completion: 60, status: "Published", updated: [2024, 10, 28], rating: 4.4, reviews: 64, cover: "productivity", level: "Beginner" },
  { title: "Business English Communication", category: "Language", format: "Self-Paced", enrolled: 98, completion: 42, status: "Draft", updated: [2024, 10, 15], rating: 4.2, reviews: 22, cover: "english", level: "Intermediate" },
  { title: "Excel for Business Analytics", category: "Data & Analytics", format: "Self-Paced", enrolled: 175, completion: 58, status: "Published", updated: [2024, 10, 2], rating: 4.6, reviews: 71, cover: "data", level: "Beginner" },
  { title: "Public Speaking Essentials", category: "Personal Development", format: "Blended", enrolled: 64, completion: 47, status: "Published", updated: [2024, 9, 20], rating: 4.5, reviews: 19, cover: "communication", level: "Beginner" },
];

function buildCourses(): StudioCourse[] {
  return courseSeeds.map((c, i) => {
    const modules = i === 0 ? webDevModules() : [
      mod(`${c.title}: Foundations`, `Core ideas behind ${c.title.toLowerCase()}.`, genericLessons(c.title.split(" ")[0], 4, 80)),
      mod(`${c.title}: Practice`, "Apply what you learned with guided practice.", genericLessons("Practice", 4, 90)),
      mod(`${c.title}: Project`, "Bring it all together in a final project.", genericLessons("Project", 3, 70)),
    ];
    if (c.status === "Draft") for (const m of modules) { m.visibility = "Draft"; for (const l of m.lessons) l.status = "Draft"; }
    const updated = iso(c.updated[0], c.updated[1], c.updated[2], 11);
    return {
      id: i === 0 ? "web-dev-bootcamp" : c.title.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/-$/, ""),
      title: c.title,
      subtitle: i === 0 ? "Learn HTML, CSS, JavaScript, React, Node.js and build real-world projects" : `Build practical ${c.category.toLowerCase()} skills with hands-on lessons.`,
      description:
        i === 0
          ? "A comprehensive, project-based web development course for beginners and intermediate learners. Build real-world projects, master modern tools, and kickstart your career as a web developer."
          : `A practical course on ${c.title.toLowerCase()} with real-world examples, exercises and a final project.`,
      overview:
        i === 0
          ? "This hands-on web development bootcamp takes you from complete beginner to job-ready. You’ll learn HTML, CSS, JavaScript, React, and Node.js through practical projects and real-world examples. By the end, you’ll have a strong portfolio and the skills to build modern web applications."
          : undefined,
      category: c.category,
      format: c.format,
      level: c.level,
      language: "English",
      status: c.status,
      enrolled: c.enrolled,
      completionRate: c.completion,
      rating: c.rating,
      reviews: c.reviews,
      createdAt: iso(c.updated[0], Math.max(1, c.updated[1] - 3), 1),
      updatedAt: updated,
      tags: i === 0 ? ["HTML", "CSS", "JavaScript", "React", "Node.js", "Express", "MongoDB"] : [c.category],
      objectives:
        i === 0
          ? ["Build responsive websites using HTML and CSS", "Master JavaScript fundamentals and modern ES6+", "Develop dynamic web applications with React", "Build and deploy backend APIs with Node.js", "Create full-stack projects from scratch", "Prepare for real-world development challenges"]
          : [`Understand the essentials of ${c.title.toLowerCase()}`, "Apply the skills in realistic scenarios", "Complete a portfolio-ready project"],
      targetAudience: "Beginners who want to build practical skills, students and working professionals.",
      prerequisites: "Basic computer knowledge.",
      certification: true,
      visibility: c.status === "Published" ? "Public" : "Private (Only you can see)",
      completionRule: "Learner must complete all lessons",
      coInstructors: i === 0 ? ["Ms. Farzana Rahman"] : [],
      cover: c.cover,
      pricing: { type: "Free", price: 0, access: "Lifetime", enrollment: "Open" },
      wizardStep: 4,
      modules,
      announcements:
        i === 0
          ? [
              { id: uid("a"), title: "New Project Guidelines Published", body: "I've added detailed guidelines for the final project. Please check the curriculum section.", date: iso(2024, 12, 5), pinned: true },
              { id: uid("a"), title: "Live Q&A Session this Friday", body: "Join me for a live Q&A session on project development and career opportunities.", date: iso(2024, 11, 28), pinned: true },
            ]
          : [],
      deadlines: deadlinesFor(i),
    };
  });
}

function deadlinesFor(i: number): StudioCourse["deadlines"] {
  const inDays = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString();
  const dl = (title: string, note: string, d: number, extra: Partial<StudioCourse["deadlines"][number]> = {}) => ({ id: uid("dl"), title, note, due: inDays(d), done: false, ...extra });
  if (i === 0)
    return [
      dl("Review assignment submissions", "Final Project", 3, { count: 28, href: "/studio/assignments/portfolio-website/submissions?status=Pending" }),
      dl("Grade quiz submissions", "JavaScript Fundamentals", 8, { count: 14, href: "/studio/assessments/exams/midterm-assessment/results?filter=pending" }),
      dl("Publish next module", "Deployment & Next Steps", 24),
      dl("Host live Q&A session", "Live Session", 29, { href: "/studio/live-sessions" }),
    ];
  if (i === 2) return [dl("Complete draft module", "Digital Marketing Masterclass", 3)];
  if (i === 9) return [dl("Review course content", "Business English Communication", 8)];
  if (i === 8) return [dl("Publish final version", "Productivity Mastery", 24)];
  return [];
}

const portfolioRubric = [
  { id: "rb-design", criterion: "Design & Layout", description: "Visually appealing, consistent and responsive design.", max: 25 },
  { id: "rb-html", criterion: "HTML Structure", description: "Clean, semantic and well-organized HTML.", max: 25 },
  { id: "rb-css", criterion: "CSS Styling", description: "Well-structured, reusable and properly commented CSS.", max: 25 },
  { id: "rb-resp", criterion: "Responsiveness", description: "Works well on mobile, tablet and desktop.", max: 15 },
  { id: "rb-func", criterion: "Functionality (Contact Form)", description: "All required features work as intended (navigation, links, forms).", max: 10 },
];

function buildAssignments(): StudioAssignment[] {
  const base = (id: string, title: string, due: [number, number, number], marks: number, status: "Published" | "Draft", desc: string): StudioAssignment => ({
    id,
    courseId: "web-dev-bootcamp",
    title,
    description: desc,
    dueDate: iso(due[0], due[1], due[2], 23, 59),
    dueTime: "11:59 PM",
    totalMarks: marks,
    type: "Individual",
    instructions: "",
    settings: { late: true, visible: false, plagiarism: true, multiple: false },
    rubric: [],
    resources: [],
    status,
    createdAt: iso(due[0], due[1], Math.max(1, due[2] - 14)),
    gradingCompleted: false,
  });
  return [
    {
      ...base(
        "portfolio-website",
        "Build a Personal Portfolio Website",
        [2025, 3, 28],
        100,
        "Published",
        "Create a personal portfolio website using HTML and CSS. The website should include an introduction section, skills, projects, and a contact form. Be creative and use proper semantic HTML structure.",
      ),
      instructions: "- Use only HTML and CSS (no JavaScript).\n- Make it responsive.\n- Include at least 3 sections.\n- Submit your source code as a ZIP file.\n- Follow best practices.",
      rubric: portfolioRubric,
    },
    base("landing-page", "Build a Responsive Landing Page", [2025, 3, 10], 80, "Published", "Build a responsive landing page for a product using HTML and CSS."),
    base("flexbox-layout", "Create a CSS Flexbox Layout", [2025, 2, 28], 50, "Published", "Recreate the provided layout using CSS Flexbox."),
    base("navigation-menu", "Design a Navigation Menu", [2025, 2, 15], 40, "Draft", "Design an accessible navigation menu that works on mobile."),
    base("product-card", "Build a Product Card Component", [2025, 2, 1], 30, "Published", "Build a reusable product card component."),
  ];
}

function buildSubmissions(): StudioSubmission[] {
  const named: { name: string; day: number; h: number; m: number; status: "Graded" | "Pending"; marks?: number; late?: boolean }[] = [
    { name: "Nusrat Jahan", day: 28, h: 10, m: 42, status: "Pending" },
    { name: "Tanvir Ahmed", day: 27, h: 20, m: 15, status: "Pending" },
    { name: "Mehedi Hasan", day: 27, h: 17, m: 31, status: "Pending" },
    { name: "Sadia Afrin", day: 26, h: 11, m: 18, status: "Pending" },
    { name: "Rafiul Karim", day: 28, h: 13, m: 24, status: "Pending" },
    { name: "Fariha Tabassum", day: 25, h: 16, m: 12, status: "Pending" },
    { name: "Tasnima Ahmed", day: 28, h: 9, m: 12, status: "Pending" },
    { name: "Nusrat Rahman", day: 28, h: 18, m: 12, status: "Pending" },
    { name: "Israt Faria", day: 28, h: 16, m: 18, status: "Pending" },
    { name: "Sadia Sultana", day: 27, h: 23, m: 24, status: "Graded", marks: 92 },
    { name: "Rafiul Karim Chowdhury", day: 27, h: 22, m: 18, status: "Graded", marks: 88 },
    { name: "Safwan Nayeem", day: 26, h: 19, m: 30, status: "Graded", marks: 85 },
    { name: "Ahnaf Adnan", day: 27, h: 17, m: 50, status: "Graded", marks: 90 },
    { name: "Nusrat Jahan Mim", day: 28, h: 10, m: 40, status: "Graded", marks: 95 },
    { name: "Tanvir Ahmed Siam", day: 27, h: 20, m: 10, status: "Graded", marks: 88 },
    { name: "Mehedi Hasan Rakib", day: 27, h: 17, m: 25, status: "Graded", marks: 76 },
    { name: "Sadia Afrin Lamia", day: 26, h: 11, m: 10, status: "Graded", marks: 62 },
  ];
  const lateNames = ["Mehedi Hasan", "Fariha Tabassum", "Israt Faria", "Nusrat Rahman", "Rafiul Karim"];
  const out: StudioSubmission[] = [];
  const used = new Set(named.map((n) => n.name));
  while (named.length < 42) {
    const name = `${pick(firstNames)} ${pick(lastNames)}`;
    if (used.has(name)) continue;
    used.add(name);
    const graded = named.filter((n) => n.status === "Graded").length < 28;
    const pending = named.filter((n) => n.status === "Pending").length;
    const status = graded ? "Graded" : pending < 14 ? "Pending" : "Graded";
    named.push({ name, day: 20 + Math.floor(rand() * 9), h: 8 + Math.floor(rand() * 14), m: Math.floor(rand() * 60), status, marks: status === "Graded" ? Math.max(48, Math.min(96, Math.round(55 + rand() * 42))) : undefined });
  }
  named.forEach((n, i) => {
    const wasLate = lateNames.includes(n.name);
    const graded = n.status === "Graded";
    const scores: StudioSubmission["rubricScores"] = {};
    if (graded && n.marks !== undefined) {
      let left = n.marks;
      portfolioRubric.forEach((r, j) => {
        const s = j === portfolioRubric.length - 1 ? left : Math.min(r.max, Math.round((n.marks! / 100) * r.max));
        scores[r.id] = { score: Math.max(0, Math.min(r.max, s)), feedback: "" };
        left -= scores[r.id].score ?? 0;
      });
    }
    out.push({
      id: `sub-${i + 1}`,
      assignmentId: "portfolio-website",
      learnerName: n.name,
      email: emailOf(n.name),
      submittedAt: iso(2025, 3, n.day, n.h, n.m),
      fileName: i === 0 ? "portfolio_website.zip" : "portfolio.zip",
      sizeBytes: 4_800_000,
      note: "Here is my final project. I have implemented the required sections (About, Projects, Contact) and made it responsive. Please review. Thank you!",
      liveLink: `https://${n.name.split(" ")[0].toLowerCase()}-portfolio.netlify.app`,
      status: graded ? "Graded" : wasLate ? "Late" : "Pending",
      wasLate,
      marks: graded ? n.marks ?? null : null,
      feedback: graded ? pick(["Excellent work! Clean code and great design.", "Well done! Consider improving responsiveness.", "Good effort. Keep practicing!", "Needs improvement in CSS styling.", "Great structure and styling."]) : "",
      rubricScores: scores,
      draft: false,
      attempts: 1,
      comments: [
        { id: uid("cm"), author: n.name, body: "Please let me know if the contact form works for you.", at: iso(2025, 3, n.day, n.h, n.m + 1) },
        { id: uid("cm"), author: "Dr. Arif Hossain", body: "Thanks! I'll review it this week.", at: iso(2025, 3, n.day, n.h + 2, 0) },
      ],
      history: [{ at: iso(2025, 3, n.day, n.h, n.m), text: "Submission uploaded (portfolio.zip)" }, ...(graded ? [{ at: iso(2025, 3, Math.min(31, n.day + 1), 11, 0), text: `Graded ${n.marks}/100` }] : [])],
    });
  });
  return out;
}

const questionPool: Record<string, { q: string; type: QuestionType; options: string[]; correct: number[]; difficulty: Difficulty }[]> = {
  HTML: [
    { q: "What does HTML stand for?", type: "MCQ", options: ["HyperText Markup Language", "HighText Machine Language", "Hyperlink and Text Markup Language", "Home Tool Markup Language"], correct: [0], difficulty: "Easy" },
    { q: "What is semantic HTML?", type: "MCQ", options: ["HTML that describes the meaning of content", "HTML written with inline styles", "HTML generated by JavaScript", "HTML without any tags"], correct: [0], difficulty: "Medium" },
    { q: "Which HTML tag is used for a hyperlink?", type: "MCQ", options: ["<a>", "<link>", "<href>", "<nav>"], correct: [0], difficulty: "Easy" },
    { q: "Identify the correct HTML5 syntax.", type: "True/False", options: ["True", "False"], correct: [0], difficulty: "Easy" },
    { q: "Which element represents the main content of a page?", type: "MCQ", options: ["<main>", "<section>", "<body>", "<article>"], correct: [0], difficulty: "Easy" },
    { q: "Which attribute provides alternative text for images?", type: "MCQ", options: ["alt", "title", "src", "caption"], correct: [0], difficulty: "Easy" },
  ],
  CSS: [
    { q: "Which CSS property controls text color?", type: "MCQ", options: ["color", "font-color", "text-color", "foreground"], correct: [0], difficulty: "Easy" },
    { q: "Choose the correct CSS selector.", type: "Multiple Select", options: [".card", "#header", "*box", "nav > a"], correct: [0, 1, 3], difficulty: "Medium" },
    { q: "Explain the box model in CSS.", type: "Short Answer", options: [], correct: [], difficulty: "Hard" },
    { q: "Which value makes an element a flex container?", type: "MCQ", options: ["display: flex", "position: flex", "flex: 1", "float: flex"], correct: [0], difficulty: "Easy" },
    { q: "Which unit is relative to the root font size?", type: "MCQ", options: ["rem", "em", "px", "vh"], correct: [0], difficulty: "Medium" },
  ],
  JavaScript: [
    { q: "Explain the purpose of JavaScript variables.", type: "Short Answer", options: [], correct: [], difficulty: "Medium" },
    { q: "Which of the following are JavaScript data types?", type: "Multiple Select", options: ["String", "Number", "Character", "Boolean"], correct: [0, 1, 3], difficulty: "Medium" },
    { q: "Which keyword declares a block-scoped variable?", type: "MCQ", options: ["let", "var", "static", "define"], correct: [0], difficulty: "Easy" },
    { q: "What does === compare?", type: "MCQ", options: ["Value and type", "Only value", "Only type", "References only"], correct: [0], difficulty: "Easy" },
  ],
  "Responsive Design": [
    { q: "What is a responsive layout?", type: "MCQ", options: ["A layout that adapts to screen size", "A layout that loads fast", "A layout with animations", "A fixed-width layout"], correct: [0], difficulty: "Medium" },
    { q: "Which CSS feature applies styles at breakpoints?", type: "MCQ", options: ["Media queries", "Keyframes", "Variables", "Pseudo-classes"], correct: [0], difficulty: "Easy" },
  ],
  Accessibility: [
    { q: "How can you improve web accessibility?", type: "Essay", options: [], correct: [], difficulty: "Hard" },
    { q: "Screen readers rely on semantic markup.", type: "True/False", options: ["True", "False"], correct: [0], difficulty: "Easy" },
  ],
  Forms: [
    { q: "What is the purpose of a form element in HTML?", type: "True/False", options: ["True", "False"], correct: [0], difficulty: "Easy" },
    { q: "Which input type validates email addresses?", type: "MCQ", options: ["email", "text", "mail", "address"], correct: [0], difficulty: "Easy" },
  ],
  Other: [
    { q: "What does DOM stand for?", type: "MCQ", options: ["Document Object Model", "Data Object Model", "Document Oriented Markup", "Display Object Manager"], correct: [0], difficulty: "Easy" },
    { q: "Describe the event loop in JavaScript.", type: "Essay", options: [], correct: [], difficulty: "Hard" },
  ],
};

function buildQuestions(): StudioQuestion[] {
  const first: [string, QuestionType, Difficulty, string, number, QuestionStatus, [number, number, number]][] = [
    ["What does HTML stand for?", "MCQ", "Easy", "HTML Basics", 12, "Approved", [2025, 3, 30]],
    ["Which CSS property controls text color?", "MCQ", "Easy", "CSS", 8, "Approved", [2025, 3, 28]],
    ["Explain the purpose of JavaScript variables.", "Short Answer", "Medium", "JavaScript", 5, "Approved", [2025, 3, 25]],
    ["What is semantic HTML?", "MCQ", "Medium", "HTML", 10, "Draft", [2025, 3, 22]],
    ["Choose the correct CSS selector.", "Multiple Select", "Medium", "CSS", 7, "Approved", [2025, 3, 20]],
    ["What is a responsive layout?", "MCQ", "Medium", "Responsive Design", 9, "In Review", [2025, 3, 18]],
    ["Explain the box model in CSS.", "Short Answer", "Hard", "CSS", 4, "Approved", [2025, 3, 15]],
    ["Which of the following are JavaScript data types?", "Multiple Select", "Medium", "JavaScript", 6, "Approved", [2025, 3, 12]],
    ["How can you improve web accessibility?", "Essay", "Hard", "Accessibility", 3, "Draft", [2025, 3, 10]],
    ["What is the purpose of a form element in HTML?", "True/False", "Easy", "Forms", 11, "Approved", [2025, 3, 8]],
  ];
  const all = Object.values(questionPool).flat();
  const find = (q: string) => all.find((x) => x.q === q)!;
  const out: StudioQuestion[] = [];
  const make = (i: number, text: string, type: QuestionType, difficulty: Difficulty, topic: string, usage: number, status: QuestionStatus, date: string, base?: (typeof all)[number]): StudioQuestion => {
    const src = base ?? find(text);
    const options = type === "True/False" ? ["True", "False"] : src?.options.length ? src.options : [];
    return {
      id: `q-${i + 1}`,
      title: text.length > 40 ? text.slice(0, 40) : text,
      text,
      type,
      options,
      correct: src?.correct ?? [],
      explanation: text === "What does HTML stand for?" ? "HTML stands for HyperText Markup Language. It is the standard markup language used to create and structure content on the web." : `Review the ${topic} lesson for a full explanation.`,
      notes: text === "What does HTML stand for?" ? "This is a fundamental question to assess basic understanding of HTML. Suitable for beginners and introductory level assessments." : "",
      topic,
      difficulty,
      tags: [topic.split(" ")[0], difficulty === "Easy" ? "Basics" : "Practice", type === "MCQ" ? "MCQ" : type, "Web Development"],
      status,
      usage,
      public: false,
      randomize: true,
      inBank: true,
      createdAt: iso(2025, 3, 10, 10, 24),
      updatedAt: date,
      lastUsedAt: usage ? date : undefined,
      stats: { correctRate: 60 + Math.round(rand() * 30), avgTime: 15 + Math.round(rand() * 30), attempts: 40 + Math.round(rand() * 320) },
      history: [
        { at: date, text: "Question approved", icon: "approved" },
        { at: iso(2025, 3, 28, 15, 15), text: "Edited question", icon: "edited" },
        { at: iso(2025, 3, 20, 11, 40), text: "Duplicated question", icon: "duplicated" },
        { at: iso(2025, 3, 15, 9, 12), text: "Imported from CSV", icon: "imported" },
      ],
    };
  };
  first.forEach(([text, type, diff, topic, usage, status, d], i) => out.push(make(i, text, type, diff, topic, usage, status, iso(d[0], d[1], d[2]))));
  out[0].stats = { correctRate: 78, avgTime: 24, attempts: 342 };
  const typeTargets: Record<QuestionType, number> = { MCQ: 102, "True/False": 18, "Short Answer": 12, Essay: 8, "Multiple Select": 5 };
  const topicTargets: Record<string, number> = { HTML: 32, CSS: 28, JavaScript: 25, "Responsive Design": 18, Accessibility: 16, Forms: 12, Other: 14 };
  const countBy = <K extends string>(key: (q: StudioQuestion) => K) => out.reduce((m, q) => ((m[key(q)] = (m[key(q)] ?? 0) + 1), m), {} as Record<K, number>);
  const statusQueue: QuestionStatus[] = [...Array(10).fill("Draft"), ...Array(15).fill("Archived")];
  let i = out.length;
  const topicOf = (q: StudioQuestion) => (q.topic === "HTML Basics" ? "HTML" : q.topic);
  while (out.length < 145) {
    const tc = countBy(topicOf);
    const topic = Object.keys(topicTargets).find((t) => (tc[t] ?? 0) < topicTargets[t]) ?? "Other";
    const yc = countBy((q) => q.type);
    const type = (Object.keys(typeTargets) as QuestionType[]).find((t) => (yc[t] ?? 0) < typeTargets[t] && (topic !== "Other" || t !== "True/False")) ?? "MCQ";
    const pool = questionPool[topic].filter((x) => x.type === type);
    const base = pool.length ? pick(pool) : pick(questionPool[topic]);
    const variant = Math.floor(out.filter((q) => q.text.startsWith(base.q.replace(/\?$/, ""))).length) + 1;
    const text = variant > 1 ? `${base.q.replace(/\?$/, "")} (Set ${variant})${base.q.endsWith("?") ? "?" : ""}` : base.q;
    const status = statusQueue.length && rand() < 0.2 ? statusQueue.shift()! : "Approved";
    const month = 1 + Math.floor(rand() * 3);
    out.push(make(i++, text, type, base.difficulty, topic, Math.floor(rand() * 9), status, iso(2025, month, 1 + Math.floor(rand() * 27)), { ...base, type }));
  }
  let k = 144;
  while (statusQueue.length) {
    if (out[k].status === "Approved") out[k].status = statusQueue.shift()!;
    k--;
  }
  return out;
}

function buildExam(questions: StudioQuestion[]): StudioExam {
  const byText = (t: string) => questions.find((q) => q.text === t)?.id ?? questions[0].id;
  const extra = (t: string, type: QuestionType, topic: string, difficulty: Difficulty) => {
    let q = questions.find((x) => x.text === t);
    if (!q) {
      q = { ...questions[0], id: `q-${questions.length + 1}`, text: t, title: t.slice(0, 40), type, topic, difficulty, options: type === "True/False" ? ["True", "False"] : type === "MCQ" ? ["Option A", "Option B", "Option C", "Option D"] : [], correct: type === "Short Answer" || type === "Essay" ? [] : [0], usage: 1 };
      questions.push(q);
    }
    return q.id;
  };
  return {
    id: "midterm-assessment",
    courseId: "web-dev-bootcamp",
    title: "Midterm Assessment",
    instructions: "This exam covers HTML, CSS, and JavaScript fundamentals. Read each question carefully and choose the best answer. Good luck!",
    durationMin: 90,
    totalMarks: 100,
    passing: 60,
    attempts: 1,
    availableFrom: iso(2025, 3, 20, 9, 0),
    availableUntil: iso(2025, 3, 30, 23, 59),
    status: "Draft",
    settings: { randomizeQuestions: true, randomizeOptions: true, oneAtATime: true, autoSubmit: true, shuffleSections: false, showResult: true },
    sections: [
      {
        id: "sec-html",
        title: "HTML Basics",
        items: [
          { questionId: byText("What does HTML stand for?"), marks: 5 },
          { questionId: extra("Which HTML tag is used for a hyperlink?", "MCQ", "HTML", "Easy"), marks: 5 },
          { questionId: byText("What is the purpose of a form element in HTML?"), marks: 5 },
          { questionId: extra("Identify the correct HTML5 syntax.", "True/False", "HTML", "Easy"), marks: 5 },
        ],
      },
      {
        id: "sec-css",
        title: "CSS Fundamentals",
        items: [
          { questionId: byText("Which CSS property controls text color?"), marks: 10 },
          { questionId: byText("Explain the box model in CSS."), marks: 10 },
          { questionId: byText("What is a responsive layout?"), marks: 10 },
        ],
      },
      {
        id: "sec-js",
        title: "JavaScript Essentials",
        items: [
          { questionId: byText("Explain the purpose of JavaScript variables."), marks: 20 },
          { questionId: byText("Which of the following are JavaScript data types?"), marks: 15 },
          { questionId: extra("How can you improve web accessibility with JavaScript?", "Essay", "Accessibility", "Medium"), marks: 15 },
        ],
      },
    ],
    createdAt: iso(2025, 3, 18, 10, 24),
  };
}

function buildAttempts(): ExamAttempt[] {
  const manualPrompts = [
    { questionId: "m1", prompt: "Explain the purpose of a semantic HTML element.", type: "Essay" as QuestionType, max: 10 },
    { questionId: "m2", prompt: "Compare CSS Flexbox and Grid with use cases.", type: "Short Answer" as QuestionType, max: 10 },
    { questionId: "m3", prompt: "Describe the event loop in JavaScript and how it handles asynchronous code.", type: "Essay" as QuestionType, max: 10 },
  ];
  const named: [string, number, number, number, number, "None" | "Pending" | "Graded", number | null][] = [
    ["Rafi Ahmed", 28, 10, 24, 85, "None", 85],
    ["Sadia Nur", 28, 9, 18, 72, "Pending", null],
    ["Tanvir Karim", 27, 23, 42, 58, "Pending", null],
    ["Mitu Farhana", 27, 20, 15, 78, "Graded", 82],
    ["Nabil Rahman", 27, 14, 30, 45, "Graded", 48],
    ["Fariha Sultana", 26, 22, 12, 90, "None", 90],
    ["Imran Hossain", 26, 17, 48, 65, "Pending", null],
    ["Tania Akter", 25, 21, 36, 88, "Graded", 91],
  ];
  const out: ExamAttempt[] = [];
  const pendingTarget = 10;
  const failTarget = 10;
  let pending = named.filter((n) => n[5] === "Pending").length;
  let failed = named.filter((n) => n[6] !== null && n[6] < 60).length;
  const used = new Set(named.map((n) => n[0]));
  while (named.length < 48) {
    const name = `${pick(firstNames)} ${pick(lastNames)}`;
    if (used.has(name)) continue;
    used.add(name);
    const isPending = pending < pendingTarget;
    if (isPending) {
      pending++;
      named.push([name, 20 + Math.floor(rand() * 8), 8 + Math.floor(rand() * 14), Math.floor(rand() * 60), 50 + Math.floor(rand() * 40), "Pending", null]);
      continue;
    }
    const fail = failed < failTarget && rand() < 0.35;
    if (fail) failed++;
    const score = fail ? 20 + Math.floor(rand() * 39) : 60 + Math.floor(rand() * 39);
    named.push([name, 20 + Math.floor(rand() * 8), 8 + Math.floor(rand() * 14), Math.floor(rand() * 60), score, rand() < 0.5 ? "Graded" : "None", score]);
  }
  while (failed < failTarget) {
    const idx = named.findIndex((n, i) => i > 8 && n[6] !== null && n[6] >= 60);
    named[idx][6] = 30 + Math.floor(rand() * 25);
    named[idx][4] = named[idx][6]!;
    failed++;
  }
  named.forEach(([name, day, h, m, auto, manual, final], i) => {
    out.push({
      id: `att-${i + 1}`,
      examId: "midterm-assessment",
      learnerName: name,
      email: emailOf(name).replace("@example.com", "@email.com"),
      attempt: name === "Imran Hossain" ? 2 : 1,
      submittedAt: iso(2025, 3, day, h, m),
      autoScore: auto,
      manual,
      finalScore: final,
      manualItems: manual === "None" ? [] : manualPrompts.map((p) => ({ ...p, score: manual === "Graded" ? Math.round(p.max * 0.8) : null })),
      feedback: "",
    });
  });
  return out;
}

function buildSessions(): LiveSession[] {
  const timeline = Array.from({ length: 31 }, (_, i) => {
    const t = i * 2;
    const attendees = t < 10 ? Math.round(20 + t * 11) : t > 50 ? Math.round(140 - (t - 50) * 5) : 132 + Math.round(Math.sin(t / 4) * 6);
    return { t: `4:${String(t).padStart(2, "0")}`.replace(/^4:(\d\d)$/, (_m, mm) => (Number(mm) >= 60 ? "5:00" : `4:${mm}`)), attendees, chat: 3 + Math.round(Math.abs(Math.sin(t)) * 18) };
  });
  const upcoming = (id: string, title: string, day: number, start: string, end: string, reg: number, kind: "Live Online" | "Webinar", courseId: string): LiveSession => ({
    id,
    courseId,
    title,
    description: `${title} — join live to ask questions and discuss.`,
    date: iso(2024, 12, day, 10),
    start,
    end,
    kind,
    platform: "Proshikhon Live",
    status: "Upcoming",
    registered: reg,
    attended: 0,
    avgWatchMin: 0,
    chatMessages: 0,
    questions: 0,
    rating: 0,
    responses: 0,
    ratingDist: [0, 0, 0, 0, 0],
    devices: { desktop: 0, mobile: 0, tablet: 0, others: 0 },
    moments: [],
    feedback: [],
    timeline: [],
  });
  return [
    upcoming("qa-web-dev-basics", "Q&A: Web Development Basics", 20, "10:00 AM", "11:00 AM", 45, "Live Online", "web-dev-bootcamp"),
    upcoming("python-projects-review", "Python Projects Review", 22, "2:00 PM", "3:30 PM", 38, "Live Online", "data-analysis-with-python"),
    upcoming("digital-marketing-strategy", "Digital Marketing Strategy", 24, "11:00 AM", "12:00 PM", 52, "Live Online", "digital-marketing-masterclass"),
    upcoming("career-qa", "Career Q&A with Industry Expert", 27, "7:00 PM", "8:00 PM", 67, "Webinar", "web-dev-bootcamp"),
    upcoming("leadership-roundtable", "Leadership Roundtable", 30, "3:00 PM", "4:00 PM", 29, "Live Online", "leadership-and-team-management"),
    {
      id: "html-css-qa",
      courseId: "web-dev-bootcamp",
      title: "Live Q&A: HTML & CSS Basics",
      description: "Interactive session to discuss HTML and CSS basics, common mistakes and best practices.",
      date: iso(2025, 3, 15, 16),
      start: "04:00 PM",
      end: "05:00 PM",
      kind: "Live Online",
      platform: "Proshikhon Live",
      status: "Completed",
      registered: 156,
      attended: 142,
      avgWatchMin: 48,
      chatMessages: 68,
      questions: 24,
      rating: 4.8,
      responses: 98,
      ratingDist: [0, 1, 3, 12, 82],
      devices: { desktop: 58, mobile: 32, tablet: 8, others: 2 },
      moments: [
        { title: "Q&A on CSS Flexbox", time: "4:18 PM", messages: 28 },
        { title: "Live Code Example", time: "4:32 PM", messages: 22 },
        { title: "Best Practices Discussion", time: "4:45 PM", messages: 18 },
      ],
      feedback: [
        { name: "Tasnim Ahmed", rating: 5, text: "Very helpful session! The examples were clear and easy to follow.", ago: "2 hours ago" },
        { name: "Mehedi Hasan", rating: 5, text: "Loved the interactive Q&A part. Learned a lot!", ago: "3 hours ago" },
        { name: "Sumaiya Farah", rating: 4, text: "Great session. Looking forward to more advanced topics.", ago: "4 hours ago" },
        { name: "Rafi Ahmed", rating: 5, text: "The live coding helped me understand Flexbox finally.", ago: "5 hours ago" },
      ],
      timeline,
    },
  ];
}

function buildCertificates(courses: StudioCourse[]): { certificates: IssuedCertificate[]; templates: CertificateTemplate[]; requests: CertificateRequest[] } {
  const firstTen: [string, string, number][] = [
    ["Nusrat Jahan", "HTML & CSS Basics", 28],
    ["Tanvir Ahmed", "Python for Beginners", 26],
    ["Mehedi Hasan", "Web Development", 24],
    ["Sadia Afrin", "UI/UX Design", 22],
    ["Rafiul Karim", "JavaScript Essentials", 20],
    ["Tanzila Islam", "Digital Marketing", 18],
    ["Fahim Chowdhury", "React for Beginners", 16],
    ["Labiba Hasan", "Database Management", 14],
    ["Siam Hossain", "Problem Solving with C++", 12],
    ["Mim Akter", "Machine Learning Basics", 10],
  ];
  const courseTitles = [...firstTen.map((f) => f[1]), ...courses.map((c) => c.title)];
  const learners: string[] = firstTen.map((f) => f[0]);
  while (learners.length < 198) {
    const n = `${pick(firstNames)} ${pick(lastNames)}`;
    if (!learners.includes(n)) learners.push(n);
  }
  const certificates: IssuedCertificate[] = [];
  for (let i = 0; i < 256; i++) {
    const [name, course, day] = i < 10 ? firstTen[i] : [learners[i % 198], pick(courseTitles), 0];
    let date: string;
    if (i < 10) date = iso(2025, 3, day as number);
    else if (i < 12) date = iso(2025, 3, 2 + i - 10);
    else {
      const back = Math.floor((i - 12) * 1.9);
      const d = new Date(Date.UTC(2025, 2, 1));
      d.setUTCDate(d.getUTCDate() - back);
      date = d.toISOString();
    }
    certificates.push({ id: `PRSH-CERT-${String(i + 1).padStart(4, "0")}`, learnerName: name as string, email: emailOf(name as string), courseTitle: course as string, issueDate: date, status: "Issued" });
  }
  return {
    certificates,
    templates: [
      { id: "tpl-completion", name: "Course Completion (Default)", title: "Certificate of Completion", message: "We acknowledge your dedication and commitment to learning. Keep growing and make an impact!", accent: "gold", signatory: "Dr. Arif Hossain", createdAt: iso(2024, 6, 1) },
      { id: "tpl-excellence", name: "Certificate of Excellence", title: "Certificate of Excellence", message: "Awarded for outstanding performance and exceptional results.", accent: "blue", signatory: "Dr. Arif Hossain", createdAt: iso(2024, 9, 1) },
    ],
    requests: [
      { id: "req-1", learnerName: "Sabbir Hossain", email: emailOf("Sabbir Hossain"), courseTitle: "Complete Web Development Bootcamp", requestedAt: iso(2025, 3, 29), status: "Pending" },
      { id: "req-2", learnerName: "Anika Rahman", email: emailOf("Anika Rahman"), courseTitle: "Data Analysis with Python", requestedAt: iso(2025, 3, 28), status: "Pending" },
      { id: "req-3", learnerName: "Zarif Kabir", email: emailOf("Zarif Kabir"), courseTitle: "Leadership & Team Management", requestedAt: iso(2025, 3, 27), status: "Pending" },
    ],
  };
}

function buildMedia(courses: StudioCourse[]): MediaItem[] {
  const out: MediaItem[] = [];
  for (const c of courses.slice(0, 1)) {
    for (const m of c.modules) {
      for (const l of m.lessons) {
        if (l.media) out.push({ id: uid("med"), name: l.media.fileName, kind: l.type === "Audio" ? "Audio" : "Video", sizeBytes: l.media.sizeBytes, uploadedAt: iso(2024, 3, 10), courseId: c.id, status: "Ready" });
        for (const r of l.resources) out.push({ id: uid("med"), name: r.name, kind: r.kind === "PDF" ? "PDF" : r.kind === "Archive" ? "Archive" : "Document", sizeBytes: r.sizeBytes, uploadedAt: r.addedAt, courseId: c.id, status: "Ready" });
      }
      for (const r of m.resources) out.push({ id: uid("med"), name: r.name, kind: r.kind === "PDF" ? "PDF" : r.kind === "Archive" ? "Archive" : "Document", sizeBytes: r.sizeBytes, uploadedAt: r.addedAt, courseId: c.id, status: "Ready" });
    }
  }
  out.push(
    { id: uid("med"), name: "css-flexbox-deep-dive.mp4", kind: "Video", sizeBytes: 312_000_000, uploadedAt: iso(2024, 12, 9), courseId: "web-dev-bootcamp", status: "Processing" },
    { id: uid("med"), name: "react-hooks-intro.mp4", kind: "Video", sizeBytes: 280_000_000, uploadedAt: iso(2024, 12, 9), courseId: "web-dev-bootcamp", status: "Processing" },
    { id: uid("med"), name: "course-cover-webdev.png", kind: "Image", sizeBytes: 820_000, uploadedAt: iso(2024, 11, 2), courseId: "web-dev-bootcamp", status: "Ready" },
  );
  return out;
}

function buildActivity(): ActivityEntry[] {
  const now = Date.now();
  const ago = (h: number) => new Date(now - h * 3_600_000).toISOString();
  const a = (h: number, who: string, text: string, scope: string): ActivityEntry => ({ id: uid("act"), at: ago(h), who, text, scope });
  return [
    a(2, "Sarah Khan", "Completed Lesson: HTML Basics", "learner"),
    a(4, "Md. Rahim", "Asked a question in Q&A", "learner"),
    a(6, "Tasnim Ahmed", "Submitted assignment", "learner"),
    a(24, "Junaid Khan", "Gave a 5-star rating", "learner"),
    a(26, "Sumaiya Farah", "Enrolled in your course", "learner"),
    a(2, "You", "You published a new lesson|AI for Everyone", "course"),
    a(4, "Learner", "A learner enrolled in your course|Complete Web Development Bootcamp", "course"),
    a(6, "You", "You updated course content|Data Analysis with Python", "course"),
    a(24, "Learner", "You received a new rating (5★)|Leadership & Team Management", "course"),
    a(25, "Learner", "A learner completed your course|Effective Communication Skills", "course"),
    a(2, "Md. Rahim", "updated a lesson", "builder"),
    a(4, "Tasnim Ahmed", "added a new quiz", "builder"),
    a(6, "Junaid Khan", "uploaded a video", "builder"),
    a(24, "Sumaiya Farah", "edited module content", "builder"),
    { id: uid("act"), at: iso(2025, 3, 18, 10, 24), who: "You", text: "Exam created", scope: "exam:midterm-assessment" },
    { id: uid("act"), at: iso(2025, 3, 18, 10, 28), who: "You", text: 'Section "JavaScript Essentials" added', scope: "exam:midterm-assessment" },
    { id: uid("act"), at: iso(2025, 3, 18, 10, 35), who: "You", text: "3 questions added from Question Bank", scope: "exam:midterm-assessment" },
    { id: uid("act"), at: iso(2025, 3, 18, 11, 2), who: "You", text: "Exam settings updated", scope: "exam:midterm-assessment" },
    { id: uid("act"), at: iso(2025, 3, 28, 11, 42), who: "You", text: "Manual grade submitted for Rafi Ahmed", scope: "exam-results:midterm-assessment" },
    { id: uid("act"), at: iso(2025, 3, 28, 9, 18), who: "System", text: "Sadia Nur's attempt added to grading queue", scope: "exam-results:midterm-assessment" },
    { id: uid("act"), at: iso(2025, 3, 27, 23, 42), who: "System", text: "Exam attempt submitted by Tanvir Karim", scope: "exam-results:midterm-assessment" },
    { id: uid("act"), at: iso(2025, 3, 27, 20, 22), who: "You", text: "Manual grade submitted for Mitu Farhana", scope: "exam-results:midterm-assessment" },
    { id: uid("act"), at: iso(2025, 3, 27, 14, 30), who: "System", text: "Exam attempt submitted by Nabil Rahman", scope: "exam-results:midterm-assessment" },
  ];
}

function buildLearners(courses: StudioCourse[]): StudioLearner[] {
  const out: StudioLearner[] = [];
  const featured = ["Sarah Khan", "Md. Rahim", "Tasnim Ahmed", "Junaid Khan", "Sumaiya Farah"];
  const names = new Set<string>();
  featured.forEach((n) => names.add(n));
  while (names.size < 742) names.add(`${pick(firstNames)} ${pick(lastNames)}${names.size > 600 ? ` ${pick(["", "Jr."])}`.trimEnd() : ""}`);
  let i = 0;
  const published = courses.filter((c) => c.status !== "Archived");
  for (const name of names) {
    const course = published[i % published.length];
    const r = rand();
    const progress = r < 0.04 ? 0 : r < 0.44 ? 100 : Math.round(45 + rand() * 54);
    const daysAgo = Math.floor(rand() * 40);
    out.push({
      id: `lr-${++i}`,
      name,
      email: emailOf(name),
      courseId: course.id,
      progress,
      lastActive: new Date(Date.now() - daysAgo * 86_400_000).toISOString(),
      status: progress >= 100 ? "Completed" : progress === 0 ? "Not Started" : daysAgo > 21 && progress < 40 ? "At Risk" : "Active",
    });
  }
  return out;
}

const reviewTexts: [number, string][] = [
  [5, "Clear explanations, practical examples and really helpful for my career growth!"],
  [5, "The projects made everything click. Best course I've taken so far."],
  [4, "Great content. Some sections could use more exercises."],
  [5, "Loved the step-by-step approach and the instructor's energy."],
  [5, "Very well structured — I finally understand how everything fits together."],
  [4, "Good pace, and the quizzes help a lot to check understanding."],
  [3, "Useful overall, but a few videos felt a bit rushed."],
  [5, "Excellent course, highly recommended for beginners."],
];

function buildReviews(courses: StudioCourse[]): StudioReview[] {
  const out: StudioReview[] = [];
  const names = ["Sarah Khan", "Junaid Khan", "Tasnim Ahmed", "Md. Rahim", "Sumaiya Farah", "Nusrat Jahan", "Tanvir Ahmed", "Mehedi Hasan"];
  courses.slice(0, 6).forEach((c, ci) => {
    const count = ci === 0 ? 8 : 3;
    for (let i = 0; i < count; i++) {
      const [rating, text] = reviewTexts[(i + ci) % reviewTexts.length];
      const at = new Date(Date.UTC(2024, 11, 10 - i * 2 - ci, 9)).toISOString();
      // The three newest reviews on the first three courses are still waiting for a reply.
      const unanswered = i === 0 && ci < 3;
      out.push({
        id: uid("rev"),
        courseId: c.id,
        learnerName: names[(i + ci * 3) % names.length],
        rating,
        text,
        at,
        reply: unanswered ? undefined : { body: "Thank you so much for the kind words — keep learning!", at },
      });
    }
  });
  return out;
}

function buildConversations(): StudioConversation[] {
  const t = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();
  const convo = (learnerName: string, courseTitle: string, unread: number, messages: [("me" | "them"), string, number][]): StudioConversation => ({
    id: uid("cv"),
    learnerName,
    email: emailOf(learnerName),
    courseTitle,
    unread,
    starred: false,
    archived: false,
    messages: messages.map(([from, body, h]) => ({ id: uid("msg"), from, body, at: t(h) })),
  });
  return [
    convo("Md. Rahim", "Complete Web Development Bootcamp", 1, [
      ["them", "Hi sir, I'm stuck on the portfolio navigation. Should the menu collapse on mobile?", 5],
      ["me", "Yes — use a hamburger button under 768px. Check the Flexbox lesson for the layout.", 4.5],
      ["them", "Thanks! One more question — how should I deploy it?", 4],
    ]),
    convo("Tasnim Ahmed", "Complete Web Development Bootcamp", 1, [["them", "I've submitted my assignment. Could you take a look when you have time?", 6]]),
    convo("Sarah Khan", "Data Analysis with Python", 1, [
      ["me", "Great work on the last quiz, Sarah!", 30],
      ["them", "Thank you! Is there extra practice material for pandas?", 20],
    ]),
    convo("Junaid Khan", "Leadership & Team Management", 0, [
      ["them", "The live session was really helpful.", 50],
      ["me", "Glad to hear it, Junaid. See you at the next one!", 48],
    ]),
  ];
}

function buildNotifications(): StudioNotification[] {
  const t = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();
  const n = (title: string, body: string, h: number, read: boolean, href: string, kind: StudioNotification["kind"]): StudioNotification => ({ id: uid("ntf"), title, body, at: t(h), read, href, kind });
  return [
    n("New assignment submission", "Tasnim Ahmed submitted Build a Personal Portfolio Website.", 1, false, "/studio/assignments/portfolio-website/submissions", "submission"),
    n("New course review", "Sarah Khan left a 5-star review on Complete Web Development Bootcamp.", 3, false, "/studio/courses/web-dev-bootcamp?tab=reviews", "review"),
    n("Live session tomorrow", "Q&A: Web Development Basics starts at 10:00 AM.", 5, false, "/studio/live-sessions", "session"),
    n("New enrollment", "Sumaiya Farah enrolled in Complete Web Development Bootcamp.", 8, false, "/studio/learners", "enrollment"),
    n("New message", "Md. Rahim sent you a message.", 10, false, "/studio/messages", "message"),
    n("Video processing complete", "html-forms-lesson3.mp4 is ready to publish.", 30, true, "/studio/media", "system"),
    n("Exam results ready", "48 learners attempted Midterm Assessment.", 48, true, "/studio/assessments/exams/midterm-assessment/results", "submission"),
  ];
}

export function buildSeed(): StudioData {
  seed = 20251210;
  idCounter = 0;
  const courses = buildCourses();
  const questions = buildQuestions();
  const exams = [buildExam(questions)];
  const certs = buildCertificates(courses);
  return {
    courses,
    assignments: buildAssignments(),
    submissions: buildSubmissions(),
    questions,
    exams,
    attempts: buildAttempts(),
    sessions: buildSessions(),
    certificates: certs.certificates,
    templates: certs.templates,
    requests: certs.requests,
    media: buildMedia(courses),
    activity: buildActivity(),
    learners: buildLearners(courses),
    reviews: buildReviews(courses),
    conversations: buildConversations(),
    notifications: buildNotifications(),
  };
}
