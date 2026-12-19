export type LessonKind = "video" | "audio" | "reading" | "quiz" | "assignment";
export type ResourceFormat = "PDF" | "ZIP" | "PY" | "DOCX" | "LINK";
export type CoverArt = "python" | "webdev" | "database" | "uiux" | "ai" | "gears" | "dsa" | "webdesign" | "aiintro" | "project" | "green";
export type ModuleArt = "flow" | "code" | "braces" | "js" | "project" | "doc" | "data" | "stack" | "chart" | "rocket";

export interface Resource {
  id: string;
  name: string;
  format: ResourceFormat;
}

export type ArticleBlock =
  | { type: "p"; text: string }
  | { type: "h"; text: string }
  | { type: "takeaway"; title: string; text: string }
  | { type: "code"; lines: string[] }
  | { type: "table"; head: string[]; rows: string[][] };

export interface Lesson {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  kind: LessonKind;
  minutes: number;
  durationLabel: string;
  about: string;
  objectives: string[];
  topics: string[];
  resources: Resource[];
  article?: ArticleBlock[];
  transcript?: string[];
  codeArt?: string[];
  tagline?: string;
  quiz?: Quiz;
  media?: {
    fileId?: string;
    fileName?: string;
    durationSec?: number;
    format?: string;
    sizeBytes?: number;
    resolution?: string;
  };
  videoUrl?: string;
}

export interface QuizQuestion {
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
  topic: string;
}

export interface Quiz {
  id: string;
  title: string;
  kind: "lesson" | "module";
  timeLimitMinutes: number;
  passingPercent: number;
  questionType: "Single Choice" | "Multiple Choice";
  questions: QuizQuestion[];
  relatedResources: Resource[];
}

export interface Assignment {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  dueLabel: string;
  dueCountdown: string;
  points: number;
  type: string;
  attempts: number;
  acceptExtension: string;
  maxMb: number;
  intro: string;
  instructions: string[];
  submissionFormat: string;
  guidelines: string[];
  rubric: { criterion: string; points: number; description: string }[];
  resources: { name: string; kind: "doc" | "folder" | "video" | "book"; resourceId: string }[];
}

export interface Module {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  type: string;
  level: string;
  estimatedHours: number;
  targetDate: string;
  objectives: string[];
  proTip: string;
  art: ModuleArt;
  artLines: string[];
  lessons: Lesson[];
  quiz?: Quiz;
  assignment?: Assignment;
  resources: Resource[];
  learned: string[];
}

export interface Instructor {
  name: string;
  title: string;
  bio: string;
  courses: number;
  learners: string;
  rating: number;
  avatarUrl?: string | null;
}

export interface Course {
  id: string;
  title: string;
  subtitle: string;
  summary: string;
  category: string;
  level: string;
  durationLabel: string;
  hours: number;
  enrolledLearners: number;
  lastUpdated: string;
  rating: number;
  reviewsCount: number;
  instructor: Instructor;
  cover: CoverArt;
  thumbnailFileId?: string;
  imageUrl?: string;
  promoVideo?: {
    name: string;
    size?: number;
    fileId?: string;
    url?: string;
  };
  about: string;
  learn: string[];
  requirements: string[];
  moduleLayout: "detailed" | "tabs";
  modules: Module[];
  resources: Resource[];
  recommended?: boolean;
}

export const categories = [
  "Programming",
  "Web Development",
  "Database",
  "Artificial Intelligence",
  "Design",
  "Software Engineering",
  "Others",
] as const;

const instructors = {
  arif: { name: "Dr. Arif Hossain", title: "Assistant Professor, CSE", bio: "Teaches programming and data science with 12 years of university and industry experience.", courses: 6, learners: "8.2K", rating: 4.8 },
  farzana: { name: "Ms. Farzana Rahman", title: "Senior Web Engineer", bio: "Front-end engineer who has shipped products used by millions and mentors new developers.", courses: 4, learners: "5.6K", rating: 4.7 },
  tanvir: { name: "Dr. Tanvir Ahmed", title: "Professor, Database Systems", bio: "Researches query optimisation and teaches relational and NoSQL database design.", courses: 3, learners: "3.1K", rating: 4.6 },
  nabila: { name: "Ms. Nabila Karim", title: "Lead Product Designer", bio: "Designs learning products and teaches user-centred design and prototyping.", courses: 3, learners: "2.9K", rating: 4.8 },
  sadiqur: { name: "Dr. Sadiqur Rahman", title: "AI Research Lead", bio: "Works on applied machine learning and explains AI concepts in plain language.", courses: 5, learners: "9.4K", rating: 4.9 },
  rakib: { name: "Mr. Rakib Hasan", title: "Engineering Manager", bio: "Leads software teams and teaches agile delivery, testing and architecture.", courses: 2, learners: "1.8K", rating: 4.5 },
  mahmud: { name: "Dr. Mahmudul Hasan", title: "Associate Professor, CSE", bio: "Specialises in algorithms and competitive programming coaching.", courses: 4, learners: "4.7K", rating: 4.7 },
} satisfies Record<string, Instructor>;

const r = (id: string, name: string, format: ResourceFormat): Resource => ({ id, name, format });

const lessonResources = (key: string): Resource[] => [
  r(`${key}-slides`, "Slide (PDF)", "PDF"),
  r(`${key}-code`, "Code Example (PY)", "PY"),
  r(`${key}-exercise`, "Practice Exercise (PDF)", "PDF"),
  r(`${key}-dataset`, "Dataset (ZIP)", "ZIP"),
];

function lesson(
  key: string,
  number: string,
  title: string,
  subtitle: string,
  kind: LessonKind,
  minutes: number,
  extra: Partial<Lesson> = {},
): Lesson {
  const durationLabel = kind === "audio" ? `${Math.floor(minutes)}:${String(Math.round((minutes % 1) * 60)).padStart(2, "0")}` : minutes >= 60 ? `${minutes / 60} hr` : `${minutes} min`;
  return {
    id: number.replace(".", "-"),
    number,
    title,
    subtitle,
    kind,
    minutes,
    durationLabel,
    about: `In this lesson, you will learn ${subtitle.charAt(0).toLowerCase()}${subtitle.slice(1).replace(/\.$/, "")}. We work through clear explanations and practical examples you can reuse.`,
    objectives: [`Explain the key ideas behind ${title.toLowerCase()}`, `Apply ${title.toLowerCase()} in a small example`, "Recognise common mistakes and how to avoid them", "Practise with the exercise for this lesson"],
    topics: ["Core concepts", "Worked examples", "Common pitfalls", "Practice exercise"],
    resources: lessonResources(key),
    ...extra,
  };
}

function genericModules(courseKey: string, titles: [string, string, string[]][], levels: string[] = []): Module[] {
  return titles.map(([title, subtitle, lessonTitles], m) => ({
    id: `module-${m + 1}`,
    number: m + 1,
    title,
    subtitle,
    type: "Core Module",
    level: levels[m] ?? "Beginner",
    estimatedHours: Math.max(2, Math.round((lessonTitles.length * 40) / 60)),
    targetDate: `Apr ${String(4 + m * 7).padStart(2, "0")}, 2025`,
    objectives: [`Understand the fundamentals of ${title.toLowerCase()}`, `Apply ${title.toLowerCase()} to realistic problems`, "Complete the practice activities for each lesson", "Prepare for the next module"],
    proTip: "Take short notes after each lesson and revisit them before starting the next module.",
    art: (["doc", "data", "chart", "stack", "rocket"] as ModuleArt[])[m % 5],
    artLines: [title.split(" ").slice(0, 2).join(" "), title.split(" ").slice(2).join(" ") || "Essentials", "Learn", "Practise", "Apply"],
    lessons: lessonTitles.map((lt, i) =>
      lesson(`${courseKey}-${m + 1}-${i + 1}`, `${m + 1}.${i + 1}`, lt, `Learn ${lt.toLowerCase()} step by step.`, i === lessonTitles.length - 1 && lessonTitles.length > 3 ? "reading" : "video", [35, 40, 45, 30, 50][i % 5]),
    ),
    resources: [r(`${courseKey}-m${m + 1}-slides`, "Module Slides (PDF)", "PDF"), r(`${courseKey}-m${m + 1}-code`, "Code Examples (ZIP)", "ZIP"), r(`${courseKey}-m${m + 1}-exercises`, "Practice Exercises (PDF)", "PDF"), r(`${courseKey}-m${m + 1}-reading`, "Additional Reading Links", "LINK")],
    learned: [`The basics of ${title.toLowerCase()}`, "Hands-on practice with real examples", "How the pieces fit together"],
  }));
}

const htmlQuizQuestions: QuizQuestion[] = [
  { prompt: "Which of the following tags is used to define the main heading of a web page?", options: ["<p>", "<h1>", "<div>", "<span>"], answer: 1, explanation: "The <h1> tag is used to define the main heading of a web page. It represents the most important heading.", topic: "HTML Elements" },
  { prompt: "What does HTML stand for?", options: ["HyperText Markup Language", "HighText Machine Language", "Hyperlink and Text Markup Language", "Home Tool Markup Language"], answer: 0, explanation: "HTML stands for HyperText Markup Language — the standard markup language for web pages.", topic: "HTML Structure" },
  { prompt: "Which HTML tag is used to create a hyperlink?", options: ["<link>", "<a>", "<href>", "<hyperlink>"], answer: 1, explanation: "The <a> (anchor) tag creates hyperlinks; its href attribute holds the destination.", topic: "Links and Navigation" },
  { prompt: "Which tag makes text bold and marks it as important?", options: ["<b>", "<strong>", "<em>", "<mark>"], answer: 1, explanation: "<strong> marks important text, which browsers show in bold.", topic: "Text Formatting" },
  { prompt: "Which attribute provides alternative text for an image?", options: ["title", "src", "alt", "href"], answer: 2, explanation: "The alt attribute describes the image for screen readers and when the image can't load.", topic: "Images and Media" },
  { prompt: "Where should the <title> element be placed?", options: ["Inside <body>", "Inside <head>", "After </html>", "Inside <footer>"], answer: 1, explanation: "<title> belongs in the <head> section and sets the text shown in the browser tab.", topic: "HTML Structure" },
  { prompt: "Which tag creates an unordered (bulleted) list?", options: ["<ol>", "<li>", "<ul>", "<list>"], answer: 2, explanation: "<ul> creates an unordered list; each item goes inside <li>.", topic: "HTML Elements" },
  { prompt: "Which attribute opens a link in a new tab?", options: ['target="_blank"', 'rel="new"', 'open="tab"', 'href="new"'], answer: 0, explanation: 'target="_blank" tells the browser to open the link in a new tab or window.', topic: "Links and Navigation" },
  { prompt: "Which tag is used to embed an image?", options: ["<image>", "<img>", "<pic>", "<src>"], answer: 1, explanation: "<img> embeds an image; it is a void element with src and alt attributes.", topic: "Images and Media" },
  { prompt: "Which tag emphasises text, usually shown in italics?", options: ["<i>", "<em>", "<italic>", "<emph>"], answer: 1, explanation: "<em> adds emphasis, which browsers render in italics.", topic: "Text Formatting" },
];

const cssQuizQuestions: QuizQuestion[] = [
  { prompt: "What does CSS stand for?", options: ["Cascading Style Sheets", "Creative Style System", "Computer Style Sheets", "Colorful Style Syntax"], answer: 0, explanation: "CSS stands for Cascading Style Sheets.", topic: "CSS Basics" },
  { prompt: "Which selector targets an element with id=\"header\"?", options: [".header", "#header", "header", "*header"], answer: 1, explanation: "The # prefix selects by id.", topic: "Selectors" },
  { prompt: "Which property changes the text colour?", options: ["font-color", "text-color", "color", "foreground"], answer: 2, explanation: "The color property sets the text colour.", topic: "Colors and Backgrounds" },
  { prompt: "Which property sets the space inside an element's border?", options: ["margin", "padding", "spacing", "gap"], answer: 1, explanation: "Padding is the space between the content and the border.", topic: "Box Model" },
  { prompt: "Which value makes a container a flex container?", options: ["display: flex", "position: flex", "flex: container", "layout: flex"], answer: 0, explanation: "display: flex turns an element into a flex container.", topic: "Layout" },
  { prompt: "Which property sets the font size?", options: ["text-size", "font-size", "font-style", "size"], answer: 1, explanation: "font-size controls the size of the text.", topic: "Text and Fonts" },
  { prompt: "Which selector targets all elements with class=\"card\"?", options: ["#card", "card", ".card", "*card"], answer: 2, explanation: "The . prefix selects by class.", topic: "Selectors" },
  { prompt: "Which property adds space outside an element's border?", options: ["padding", "border-spacing", "margin", "outline"], answer: 2, explanation: "Margin is the space outside the border.", topic: "Box Model" },
  { prompt: "Which property sets a background image?", options: ["background-image", "image", "bg-image", "background-src"], answer: 0, explanation: "background-image sets an image behind the content.", topic: "Colors and Backgrounds" },
  { prompt: "Which CSS layout uses rows and columns in two dimensions?", options: ["Flexbox", "Grid", "Float", "Inline"], answer: 1, explanation: "CSS Grid is a two-dimensional layout system.", topic: "Layout" },
];

const jsQuizQuestions: QuizQuestion[] = [
  { prompt: "Which keyword declares a block-scoped variable that can be reassigned?", options: ["var", "let", "const", "static"], answer: 1, explanation: "let is block-scoped and can be reassigned.", topic: "Variables" },
  { prompt: "Which method prints a message to the browser console?", options: ["print()", "console.log()", "echo()", "write()"], answer: 1, explanation: "console.log() writes to the developer console.", topic: "Basics" },
  { prompt: "What is the result of typeof []?", options: ['"array"', '"object"', '"list"', '"undefined"'], answer: 1, explanation: "Arrays are objects in JavaScript, so typeof returns \"object\".", topic: "Types" },
  { prompt: "Which operator checks value and type equality?", options: ["==", "=", "===", "!="], answer: 2, explanation: "=== compares both value and type.", topic: "Operators" },
  { prompt: "How do you select an element by id?", options: ["document.query(id)", "document.getElementById()", "document.id()", "select()"], answer: 1, explanation: "document.getElementById() returns the element with that id.", topic: "DOM" },
  { prompt: "Which loop runs at least once?", options: ["for", "while", "do...while", "for...of"], answer: 2, explanation: "do...while checks its condition after the first run.", topic: "Control Flow" },
  { prompt: "Which method adds an item to the end of an array?", options: ["push()", "pop()", "shift()", "unshift()"], answer: 0, explanation: "push() appends to the end of an array.", topic: "Arrays" },
  { prompt: "Which event fires when a button is clicked?", options: ["onhover", "click", "press", "submit"], answer: 1, explanation: "The click event fires on a mouse click or tap.", topic: "DOM" },
  { prompt: "What does JSON.parse() do?", options: ["Turns an object into text", "Turns JSON text into a value", "Validates HTML", "Parses CSS"], answer: 1, explanation: "JSON.parse() converts a JSON string into a JavaScript value.", topic: "Types" },
  { prompt: "Which keyword defines a function?", options: ["func", "def", "function", "fn"], answer: 2, explanation: "The function keyword declares a function.", topic: "Functions" },
];

const quizResources = (key: string): Resource[] => [
  r(`${key}-cheatsheet`, "HTML Cheat Sheet (PDF)", "PDF"),
  r(`${key}-tagref`, "HTML Tag Reference (PDF)", "PDF"),
  r(`${key}-practice`, "Practice Exercises (ZIP)", "ZIP"),
];

const htmlArticle: ArticleBlock[] = [
  { type: "h", text: "HTML Basics" },
  { type: "p", text: "HTML (HyperText Markup Language) is the standard language used to create web pages. It provides the structural foundation of a website. With HTML, you can define headings, paragraphs, links, images, tables and more." },
  { type: "h", text: "1. What is HTML?" },
  { type: "p", text: "HTML stands for HyperText Markup Language. It uses a set of predefined tags to structure content in a web browser. HTML is not a programming language, but a markup language." },
  { type: "takeaway", title: "Key Takeaway", text: "HTML tells the browser what content to display and how to structure it." },
  { type: "h", text: "2. Basic HTML Structure" },
  { type: "p", text: "Every HTML document follows a basic structure:" },
  {
    type: "code",
    lines: [
      "<!DOCTYPE html>",
      '<html lang="en">',
      "  <head>",
      '    <meta charset="UTF-8">',
      "    <title>My First Web Page</title>",
      "  </head>",
      "  <body>",
      "    <h1>Hello, World!</h1>",
      "    <p>This is my first HTML page.</p>",
      "  </body>",
      "</html>",
    ],
  },
  { type: "h", text: "3. Common HTML Tags" },
  { type: "p", text: "Here are some commonly used HTML tags:" },
  {
    type: "table",
    head: ["Tag", "Description", "Example"],
    rows: [
      ["<h1> – <h6>", "Heading tags", "<h1>Heading</h1>"],
      ["<p>", "Paragraph", "<p>Some text</p>"],
      ["<a>", "Hyperlink", '<a href="/about">About</a>'],
      ["<img>", "Image", '<img src="logo.png" alt="Logo">'],
      ["<ul>, <li>", "Unordered list and list item", "<ul><li>Item</li></ul>"],
      ["<table>", "Table", "<table><tr><td>Cell</td></tr></table>"],
    ],
  },
  { type: "h", text: "4. Summary" },
  { type: "p", text: "HTML gives every web page its structure. In the next lessons you will use headings, paragraphs, links, images, lists and tables to build complete pages." },
];

function readingArticle(title: string, points: string[]): ArticleBlock[] {
  return [
    { type: "h", text: title },
    { type: "p", text: `This reading introduces ${title.toLowerCase()} and shows how it is used on real web pages.` },
    { type: "h", text: "1. Overview" },
    { type: "p", text: points[0] },
    { type: "takeaway", title: "Key Takeaway", text: points[1] },
    { type: "h", text: "2. Example" },
    { type: "code", lines: points.slice(2) },
    { type: "h", text: "3. Summary" },
    { type: "p", text: `You now know the essentials of ${title.toLowerCase()}. Try the example yourself before moving on.` },
  ];
}

const pythonExamQuestions: QuizQuestion[] = [
  { prompt: "What is the output of print(2 ** 3)?", options: ["6", "8", "9", "5"], answer: 1, explanation: "** is exponentiation: 2 to the power 3 is 8.", topic: "Operators" },
  { prompt: "Which keyword starts a function definition?", options: ["func", "function", "def", "lambda"], answer: 2, explanation: "Functions are defined with def.", topic: "Functions" },
  { prompt: "What does len([1, 2, 3]) return?", options: ["2", "3", "4", "Error"], answer: 1, explanation: "len() returns the number of items: 3.", topic: "Data Types" },
  { prompt: "Which loop repeats while a condition is true?", options: ["for", "while", "repeat", "loop"], answer: 1, explanation: "A while loop runs as long as its condition is true.", topic: "Control Flow" },
  { prompt: "Which statement skips to the next loop iteration?", options: ["break", "pass", "continue", "skip"], answer: 2, explanation: "continue jumps to the next iteration.", topic: "Control Flow" },
  { prompt: "How do you open a file for reading?", options: ['open("f.txt", "r")', 'read("f.txt")', 'file("f.txt")', 'open("f.txt", "w")'], answer: 0, explanation: 'Mode "r" opens a file for reading.', topic: "Files" },
  { prompt: "Which block handles exceptions?", options: ["try / except", "if / else", "catch / throw", "do / while"], answer: 0, explanation: "try / except catches and handles exceptions.", topic: "Exceptions" },
  { prompt: "Which library is used for DataFrames?", options: ["NumPy", "Pandas", "Matplotlib", "Requests"], answer: 1, explanation: "Pandas provides the DataFrame type.", topic: "Libraries" },
  { prompt: "What type is the value 3.14?", options: ["int", "str", "float", "bool"], answer: 2, explanation: "Numbers with a decimal point are floats.", topic: "Data Types" },
  { prompt: "What does range(3) produce?", options: ["1, 2, 3", "0, 1, 2", "0, 1, 2, 3", "3"], answer: 1, explanation: "range(3) yields 0, 1 and 2.", topic: "Control Flow" },
];

function practiceAssignment(courseKey: string, number: number, mod: Module): Assignment {
  return {
    id: `${courseKey}-assignment-${number}`,
    number,
    title: `Assignment ${number}: ${mod.title} Practice`,
    subtitle: `Apply what you learned in Module ${mod.number} (${mod.title}).`,
    dueLabel: mod.targetDate + ", 11:59 PM",
    dueCountdown: "Upcoming",
    points: 100,
    type: "Individual Assignment",
    attempts: 3,
    acceptExtension: ".zip",
    maxMb: 10,
    intro: `Complete the practice project for ${mod.title}. Your submission should include:`,
    instructions: ["Well-structured source code for each exercise.", "Comments explaining your approach.", "A short README describing how to run your code.", "Test cases or sample output for each exercise."],
    submissionFormat: "Submit your project as a ZIP file containing your code and README.",
    guidelines: ["Submit a single ZIP file.", "Maximum file size: 10 MB", "File format: .zip only", "Ensure your code is well structured and commented.", "Include a README with run instructions."],
    rubric: [
      { criterion: "Correctness", points: 40, description: "The code runs and solves each exercise." },
      { criterion: "Code Quality", points: 30, description: "Readable, well-named and commented code." },
      { criterion: "Documentation", points: 15, description: "A clear README with run instructions." },
      { criterion: "Testing", points: 15, description: "Sample output or tests for each exercise." },
    ],
    resources: [
      { name: `${mod.title} Cheat Sheet`, kind: "doc", resourceId: `${courseKey}-a${number}-cheatsheet` },
      { name: "Starter Project Template", kind: "folder", resourceId: `${courseKey}-a${number}-template` },
      { name: "Walkthrough Video Notes", kind: "video", resourceId: `${courseKey}-a${number}-walkthrough` },
      { name: `Module ${mod.number} Lesson Notes`, kind: "book", resourceId: `${courseKey}-a${number}-notes` },
    ],
  };
}

const pythonModules: Module[] = (() => {
  const mods = genericModules("py", [
    ["Getting Started with Python", "Install Python, write your first program and learn how code runs.", ["Why Python?", "Installing Python", "Your First Program", "Running Scripts"]],
    ["Data Types and Variables", "Work with numbers, strings, booleans and variables.", ["Numbers and Math", "Strings", "Booleans", "Variables and Naming"]],
    ["Control Flow in Python", "", []],
    ["Functions and Modular Code", "Write reusable functions and organise code into modules.", ["Defining Functions", "Parameters and Returns", "Scope", "Modules and Imports"]],
    ["Files and Exceptions", "Read and write files and handle errors gracefully.", ["Reading Files", "Writing Files", "Exceptions", "Context Managers"]],
    ["Popular Python Libraries", "Use NumPy, Pandas and Matplotlib for data work.", ["NumPy Arrays", "Pandas DataFrames", "Cleaning Data", "Plotting with Matplotlib"]],
    ["Working with Data", "Combine your skills to analyse real datasets.", ["Loading Datasets", "Grouping and Aggregating", "Visual Storytelling", "Exporting Results"]],
    ["Final Project", "Build and present a complete Python project.", ["Project Planning", "Building the Project", "Testing and Presenting"]],
  ]);
  mods[2] = {
    id: "module-3",
    number: 3,
    title: "Control Flow in Python",
    subtitle: "Learn how to make decisions and repeat actions in Python using if statements, loops and more.",
    type: "Core Module",
    level: "Beginner",
    estimatedHours: 6,
    targetDate: "Mar 26, 2025",
    objectives: ["Understand how control flow works in Python", "Use if, elif, else statements", "Implement for and while loops", "Apply loop control statements", "Solve problems using control flow logic"],
    proTip: "Practice the code examples in an online compiler to strengthen your understanding.",
    art: "flow",
    artLines: ["Control Flow", "in Python", "Make Decisions", "Repeat Actions", "Build Smarter Programs"],
    lessons: [
      lesson("py-3-1", "3.1", "Introduction to Control Flow", "Understanding decision making in programming", "video", 45),
      lesson("py-3-2", "3.2", "If Statements", "Write conditional statements using if, elif, else", "video", 60),
      lesson("py-3-3", "3.3", "For Loops", "Repeat actions using for loops", "video", 60, {
        about: "In this lesson, you will learn how to use for loops in Python to repeat actions efficiently. We will cover different ways to iterate over sequences, use the range() function, and work with real-world examples.",
        objectives: ["Understand the syntax of for loops", "Use range() to generate sequences", "Iterate over lists, strings and other iterable objects", "Solve practical problems using for loops"],
        topics: ["Syntax and structure", "Using range()", "Looping through lists and strings", "Nested for loops", "Practical examples"],
        codeArt: ["for i in range(5):", "    print(i)", "", "for item in items:", "    print(item)"],
        tagline: "Iterate • Repeat • Build More",
      }),
      lesson("py-3-4", "3.4", "While Loops", "Use while loops for repeated execution", "video", 60),
      lesson("py-3-5", "3.5", "Loop Control Statements", "Break, continue and pass statements", "reading", 45, {
        article: readingArticle("Loop Control Statements", [
          "Python gives you three statements to control loops: break stops the loop, continue skips to the next iteration, and pass does nothing as a placeholder.",
          "Use break to exit early, continue to skip an item, and pass when a statement is required but no action is needed.",
          "for n in range(10):",
          "    if n == 3:",
          "        continue",
          "    if n == 7:",
          "        break",
          "    print(n)",
        ]),
      }),
    ],
    resources: [r("py-m3-slides", "Module Slides (PDF)", "PDF"), r("py-m3-code", "Code Examples (ZIP)", "ZIP"), r("py-m3-exercises", "Practice Exercises (PDF)", "PDF"), r("py-m3-reading", "Additional Reading Links", "LINK")],
    learned: ["Making decisions with if, elif and else", "Repeating work with for and while loops", "Controlling loops with break, continue and pass"],
  };
  [3, 4, 5, 6, 7].forEach((index, n) => {
    mods[index].assignment = practiceAssignment("py", n + 1, mods[index]);
  });
  mods[7].quiz = {
    id: "py-final-exam",
    title: "Final Exam: Programming with Python",
    kind: "module",
    timeLimitMinutes: 15,
    passingPercent: 60,
    questionType: "Multiple Choice",
    questions: pythonExamQuestions,
    relatedResources: [r("py-exam-guide", "Exam Study Guide (PDF)", "PDF"), r("py-exam-practice", "Practice Problems (ZIP)", "ZIP")],
  };
  return mods;
})();

const webModules: Module[] = [
  {
    id: "module-1",
    number: 1,
    title: "HTML Basics",
    subtitle: "Learn the structure of web pages with HTML elements, links, images, lists and tables.",
    type: "Core Module",
    level: "Beginner",
    estimatedHours: 2,
    targetDate: "Sep 20, 2025",
    objectives: ["Understand how the web works", "Write a valid HTML document", "Use headings, paragraphs, links and images", "Build lists and tables"],
    proTip: "Open your browser's developer tools and inspect real pages to see HTML in action.",
    art: "code",
    artLines: ["HTML", "Basics", "Structure", "Content", "Build Pages"],
    lessons: [
      lesson("web-1-1", "1.1", "What is the Web?", "Understand how browsers, servers and web pages work together.", "video", 15, {
        codeArt: ["GET /index.html", "200 OK", "", "<html>", "  ...", "</html>"],
        tagline: "Browsers • Servers • Pages",
      }),
      lesson("web-1-2", "1.2", "HTML Basics (Reading)", "Read and learn the fundamental concepts of HTML, the building block of web pages.", "reading", 20, {
        article: htmlArticle,
        resources: [r("web-1-2-notes", "HTML Notes (PDF)", "PDF"), r("web-1-2-tagref", "HTML Tag Reference (PDF)", "PDF"), r("web-1-2-examples", "Example Files (ZIP)", "ZIP"), r("web-1-2-reading", "Additional Reading (DOCX)", "DOCX")],
      }),
      lesson("web-1-3", "1.3", "Headings and Paragraphs", "Structure text content with headings and paragraphs.", "reading", 15, {
        article: readingArticle("Headings and Paragraphs", [
          "HTML has six heading levels, <h1> to <h6>, and the <p> element for paragraphs. Headings create an outline of your page.",
          "Use exactly one <h1> per page and keep heading levels in order.",
          "<h1>My Blog</h1>",
          "<h2>Latest Post</h2>",
          "<p>Welcome to my first post.</p>",
        ]),
      }),
      lesson("web-1-4", "1.4", "Links and Images", "Connect pages with links and add images.", "reading", 15, {
        article: readingArticle("Links and Images", [
          "The <a> element creates links using the href attribute, and <img> shows images using src and alt.",
          "Always describe images with meaningful alt text.",
          '<a href="/about">About me</a>',
          '<img src="profile.jpg" alt="My profile photo">',
        ]),
      }),
      lesson("web-1-5", "1.5", "Lists and Tables", "Organise content with lists and tables.", "reading", 20, {
        article: readingArticle("Lists and Tables", [
          "Use <ul> and <ol> for lists and <table> with <tr>, <th> and <td> for tabular data.",
          "Tables are for data, not for page layout.",
          "<ul>",
          "  <li>HTML</li>",
          "  <li>CSS</li>",
          "</ul>",
        ]),
      }),
      lesson("web-1-6", "1.6", "Quiz: HTML Basics", "Test your understanding of the key concepts from this module.", "quiz", 10, {
        quiz: {
          id: "web-1-6-quiz",
          title: "1.6 Quiz: HTML Basics",
          kind: "lesson",
          timeLimitMinutes: 10,
          passingPercent: 60,
          questionType: "Single Choice",
          questions: htmlQuizQuestions,
          relatedResources: quizResources("web-1-6"),
        },
      }),
    ],
    quiz: {
      id: "web-m1-quiz",
      title: "Quiz: HTML Basics",
      kind: "module",
      timeLimitMinutes: 10,
      passingPercent: 60,
      questionType: "Multiple Choice",
      questions: [htmlQuizQuestions[1], htmlQuizQuestions[5], htmlQuizQuestions[2], htmlQuizQuestions[3], htmlQuizQuestions[4], htmlQuizQuestions[0], htmlQuizQuestions[7], htmlQuizQuestions[6], htmlQuizQuestions[8], htmlQuizQuestions[9]],
      relatedResources: quizResources("web-m1"),
    },
    resources: [r("web-m1-slides", "Module Slides (PDF)", "PDF"), r("web-m1-code", "Code Examples (ZIP)", "ZIP"), r("web-m1-exercises", "Practice Exercises (PDF)", "PDF"), r("web-m1-reading", "Additional Reading Links", "LINK")],
    learned: ["Understanding the basics of web development", "Working with HTML elements and structure", "Adding text, links, images, lists and tables", "Hands-on practice and real-world examples", "Completing a quiz to test your knowledge"],
  },
  {
    id: "module-2",
    number: 2,
    title: "CSS Basics",
    subtitle: "Learn how to style web pages using CSS, including colors, layout, and more.",
    type: "Core Module",
    level: "Beginner",
    estimatedHours: 2,
    targetDate: "Sep 27, 2025",
    objectives: ["Understand the purpose of CSS", "Learn different types of CSS selectors", "Apply colors, backgrounds and fonts", "Use the CSS box model", "Create layouts using Flexbox and Grid"],
    proTip: "Change one CSS property at a time in the browser's developer tools to see its effect instantly.",
    art: "braces",
    artLines: ["CSS", "Basics", "Style", "Layout", "Design"],
    lessons: [
      lesson("web-2-1", "2.1", "Introduction to CSS", "What is CSS and why do we use it?", "video", 12, { codeArt: ["h1 {", "  color: #1a5cff;", "  font-size: 32px;", "}"], tagline: "Style • Colour • Layout" }),
      lesson("web-2-2", "2.2", "CSS Selectors", "Targeting HTML elements", "video", 18, { codeArt: [".card { }", "#header { }", "nav a:hover { }"], tagline: "Select • Target • Style" }),
      lesson("web-2-3", "2.3", "Colors and Backgrounds", "Styling with colors, background images and gradients", "video", 20, { codeArt: ["body {", "  background: linear-gradient(", "    #1a5cff, #7c3aed);", "}"], tagline: "Colour • Gradient • Image" }),
      lesson("web-2-4", "2.4", "Text and Fonts", "Working with text styles and fonts", "video", 18, { codeArt: ["p {", "  font-family: Inter;", "  line-height: 1.6;", "}"], tagline: "Fonts • Sizes • Spacing" }),
      lesson("web-2-5", "2.5", "Box Model", "Understanding margin, border, padding and content", "video", 22, { codeArt: [".box {", "  margin: 16px;", "  padding: 24px;", "  border: 1px solid;", "}"], tagline: "Margin • Border • Padding" }),
      lesson("web-2-6", "2.6", "CSS Layout (Flexbox & Grid)", "Creating responsive layouts with Flexbox and Grid", "video", 25, { codeArt: [".row { display: flex; }", ".grid {", "  display: grid;", "  gap: 16px;", "}"], tagline: "Flexbox • Grid • Responsive" }),
    ],
    quiz: {
      id: "web-m2-quiz",
      title: "Quiz: CSS Basics",
      kind: "module",
      timeLimitMinutes: 10,
      passingPercent: 60,
      questionType: "Multiple Choice",
      questions: cssQuizQuestions,
      relatedResources: [r("web-m2-cheatsheet", "CSS Cheat Sheet (PDF)", "PDF"), r("web-m2-props", "CSS Property Reference (PDF)", "PDF"), r("web-m2-practice", "Practice Exercises (ZIP)", "ZIP")],
    },
    assignment: {
      id: "web-assignment-1",
      number: 1,
      title: "Assignment 1: Your First Web Page",
      subtitle: "Build a simple web page using the concepts learned in Module 2 (HTML & CSS).",
      dueLabel: "Sep 25, 2025, 11:59 PM",
      dueCountdown: "2 days left",
      points: 100,
      type: "Individual Assignment",
      attempts: 3,
      acceptExtension: ".zip",
      maxMb: 10,
      intro: "Create a simple and responsive personal profile web page using HTML and CSS. Your page should include the following elements:",
      instructions: [
        "A proper HTML document structure (<!DOCTYPE html>, <html>, <head>, <body>).",
        "A clear page title and headings.",
        "A short personal introduction (name, department, and a brief bio).",
        "A profile image (you can use any image).",
        "Some basic styling using CSS (colors, fonts, layout).",
        "A navigation menu with at least 3 links (e.g., Home, About, Contact).",
        "Make the page responsive (should look good on both desktop and mobile).",
      ],
      submissionFormat: "Submit your project as a ZIP file containing the HTML and CSS files.",
      guidelines: [
        "Submit your project as a ZIP file containing HTML and CSS files.",
        "Maximum file size: 10 MB",
        "File format: .zip only",
        "Ensure your code is well structured and commented.",
        "Test your page on both desktop and mobile before submission.",
      ],
      rubric: [
        { criterion: "HTML Structure", points: 20, description: "Valid document structure with head, body, title and semantic elements." },
        { criterion: "Content", points: 20, description: "Title, headings, introduction and a profile image with alt text." },
        { criterion: "CSS Styling", points: 25, description: "Consistent colours, fonts and spacing applied with CSS." },
        { criterion: "Navigation", points: 15, description: "A menu with at least three working links." },
        { criterion: "Responsiveness", points: 20, description: "The page adapts cleanly to mobile and desktop widths." },
      ],
      resources: [
        { name: "HTML & CSS Cheat Sheet", kind: "doc", resourceId: "web-a1-cheatsheet" },
        { name: "Sample Project Template", kind: "folder", resourceId: "web-a1-template" },
        { name: "How to Create a Responsive Layout", kind: "video", resourceId: "web-a1-responsive" },
        { name: "Module 2 Lesson Notes", kind: "book", resourceId: "web-a1-notes" },
      ],
    },
    resources: [r("web-m2-slides", "Module Slides (PDF)", "PDF"), r("web-m2-code", "Code Examples (ZIP)", "ZIP"), r("web-m2-exercises", "Practice Exercises (PDF)", "PDF"), r("web-m2-reading", "Additional Reading Links", "LINK")],
    learned: ["Styling pages with selectors and properties", "Working with colours, backgrounds and fonts", "Applying the box model", "Building layouts with Flexbox and Grid"],
  },
  {
    id: "module-3",
    number: 3,
    title: "JavaScript Fundamentals",
    subtitle: "Understand the basics of JavaScript and make your web pages interactive.",
    type: "Core Module",
    level: "Beginner",
    estimatedHours: 3,
    targetDate: "Oct 04, 2025",
    objectives: ["Write JavaScript variables and functions", "Use conditions and loops", "Select and change page elements", "Respond to user events"],
    proTip: "Use console.log() generously while learning — it shows exactly what your code is doing.",
    art: "js",
    artLines: ["JavaScript", "Fundamentals", "Logic", "DOM", "Events"],
    lessons: [
      lesson("web-3-1", "3.1", "Introduction to JavaScript", "What JavaScript does in the browser.", "video", 15, { codeArt: ['console.log("Hello");'], tagline: "Logic • DOM • Events" }),
      lesson("web-3-2", "3.2", "Variables and Types", "Store data with let, const and types.", "video", 20, { codeArt: ["let score = 10;", 'const name = "Niloy";'] }),
      lesson("web-3-3", "3.3", "Functions", "Write reusable blocks of code.", "video", 20, { codeArt: ["function greet(name) {", "  return `Hi ${name}`;", "}"] }),
      lesson("web-3-4", "3.4", "The DOM", "Select and update page elements.", "video", 25, { codeArt: ['const el = document', '  .getElementById("title");', 'el.textContent = "Hi";'] }),
      lesson("web-3-5", "3.5", "Events", "Respond to clicks and input.", "reading", 20, {
        article: readingArticle("Events", [
          "Events let your page react to the user: clicks, key presses, form submissions and more.",
          "Attach handlers with addEventListener instead of inline attributes.",
          'button.addEventListener("click", () => {',
          '  alert("Clicked!");',
          "});",
        ]),
      }),
    ],
    quiz: {
      id: "web-m3-quiz",
      title: "Quiz: JavaScript Fundamentals",
      kind: "module",
      timeLimitMinutes: 10,
      passingPercent: 60,
      questionType: "Multiple Choice",
      questions: jsQuizQuestions,
      relatedResources: [r("web-m3-cheatsheet", "JavaScript Cheat Sheet (PDF)", "PDF"), r("web-m3-practice", "Practice Exercises (ZIP)", "ZIP")],
    },
    resources: [r("web-m3-slides", "Module Slides (PDF)", "PDF"), r("web-m3-code", "Code Examples (ZIP)", "ZIP"), r("web-m3-exercises", "Practice Exercises (PDF)", "PDF"), r("web-m3-reading", "Additional Reading Links", "LINK")],
    learned: ["Writing variables, functions and conditions", "Changing pages with the DOM", "Handling user events"],
  },
  ...genericModules(
    "web4",
    [
      ["Mini Project", "Build a simple project using HTML, CSS and JavaScript.", ["Planning Your Project", "Building the Layout", "Adding Interactivity", "Final Touches"]],
      ["Publishing Your Site", "Put your project online and share it with the world.", ["Hosting Options", "Deploying Your Site", "Next Steps"]],
    ],
    ["Intermediate", "Beginner"],
  ).map((m, i) => ({ ...m, id: `module-${4 + i}`, number: 4 + i, lessons: m.lessons.map((l, j) => ({ ...l, id: `${4 + i}-${j + 1}`, number: `${4 + i}.${j + 1}` })), art: (i === 0 ? "project" : "rocket") as ModuleArt })),
];

const dsaModules: Module[] = (() => {
  const mods = genericModules("dsa", [
    ["Algorithm Basics", "How to think about algorithms and measure their cost.", ["What is an Algorithm?", "Pseudocode", "Big-O Notation", "Recursion"]],
    ["Core Data Structures", "", []],
    ["Sorting and Searching", "Classic algorithms for ordering and finding data.", ["Linear and Binary Search", "Bubble and Insertion Sort", "Merge Sort", "Quick Sort"]],
    ["Graphs and Trees in Practice", "Traverse and search non-linear structures.", ["Tree Traversals", "Breadth-First Search", "Depth-First Search", "Shortest Paths"]],
  ]);
  const audio = (id: string, number: string, title: string, subtitle: string, minutes: number, extra: Partial<Lesson> = {}) =>
    lesson(`dsa-${id}`, number, title, subtitle, "audio", minutes, extra);
  mods[1] = {
    ...mods[1],
    title: "Core Data Structures",
    subtitle: "Listen and learn the building blocks of efficient algorithms.",
    art: "stack",
    artLines: ["Core Data", "Structures", "Arrays", "Stacks", "Trees"],
    lessons: [
      { ...audio("2-1", "7.5", "Time and Space Complexity", "Measure how algorithms grow with input size.", 15 + 20 / 60), id: "2-1" },
      { ...audio("2-2", "7.6", "Arrays and Lists", "Store ordered collections of data.", 20 + 15 / 60), id: "2-2" },
      { ...audio("2-3", "7.7", "Stacks and Queues", "Last-in-first-out and first-in-first-out structures.", 18 + 40 / 60), id: "2-3" },
      {
        ...audio("2-4", "8.1", "Introduction to Data Structures", "Listen and learn the core concepts of data structures.", 18 + 25 / 60, {
          about: "In this audio lesson, you will get an introduction to data structures, their importance in problem solving, and how they are used in real-world applications.",
          objectives: ["Understand what data structures are", "Learn why data structures are important", "Explore common types of data structures", "See real-world use cases"],
          topics: ["Definition of data structure", "Types of data structures (Array, Linked List, Stack, Queue, Tree, Graph)", "Applications in problem solving", "Choosing the right data structure"],
          tagline: "Understand the building blocks of efficient algorithms.",
          transcript: [
            "00:00 — Welcome to this audio lesson on data structures.",
            "01:10 — A data structure is a way of organising data so it can be used efficiently.",
            "04:05 — Arrays and linked lists store items in order; stacks and queues control the order of access.",
            "09:30 — Trees and graphs model hierarchies and networks, like folders or road maps.",
            "14:20 — Choosing the right structure depends on the operations you need most.",
            "17:40 — Summary and what's next: trees and graphs.",
          ],
          resources: [r("dsa-2-4-slides", "Audio Slides (PDF)", "PDF"), r("dsa-2-4-summary", "Summary Notes (PDF)", "PDF"), r("dsa-2-4-reading", "Additional Reading (DOCX)", "DOCX"), r("dsa-2-4-code", "Example Code (ZIP)", "ZIP")],
        }),
        id: "2-4",
      },
      { ...audio("2-5", "8.2", "Trees and Graphs", "Model hierarchies and networks.", 22 + 10 / 60), id: "2-5" },
    ],
  };
  return mods;
})();

const baseCourses: Course[] = [
  {
    id: "programming-with-python",
    title: "Programming with Python",
    subtitle: "Learn Python programming from basics to advanced with hands-on projects.",
    summary: "Learn Python from the basics to real-world projects.",
    category: "Programming",
    level: "Beginner to Intermediate",
    durationLabel: "8 weeks (32 hours)",
    hours: 32,
    enrolledLearners: 1245,
    lastUpdated: "Mar 10, 2025",
    rating: 4.8,
    reviewsCount: 128,
    instructor: instructors.arif,
    cover: "python",
    about: "This course will take you from the fundamentals of Python programming to more advanced topics through practical examples and real-world projects. You'll learn how to write clean code, solve problems, and build applications using Python.",
    learn: ["Understand Python syntax and core concepts", "Work with data types, variables, and control flow", "Write functions and modular code", "Handle files and exceptions", "Use popular Python libraries (NumPy, Pandas, Matplotlib)", "Build real-world projects"],
    requirements: ["No prior programming experience required", "A computer with internet access", "A willingness to learn and practice"],
    moduleLayout: "detailed",
    modules: pythonModules,
    resources: [r("py-syllabus", "Course Syllabus (PDF)", "PDF"), r("py-setup", "Python Setup Guide (PDF)", "PDF"), r("py-starter", "Starter Code (ZIP)", "ZIP")],
  },
  {
    id: "web-development-fundamentals",
    title: "Web Development Fundamentals",
    subtitle: "Learn the basics of web development using HTML, CSS and JavaScript.",
    summary: "Learn the basics of web development using HTML, CSS and JavaScript.",
    category: "Web Development",
    level: "Intermediate",
    durationLabel: "6 weeks (18 hours)",
    hours: 18,
    enrolledLearners: 2310,
    lastUpdated: "Sep 02, 2025",
    rating: 4.7,
    reviewsCount: 96,
    instructor: instructors.farzana,
    cover: "webdev",
    about: "Build a solid foundation in web development. You'll structure pages with HTML, style them with CSS, add interactivity with JavaScript and finish with a mini project you can publish.",
    learn: ["Structure pages with semantic HTML", "Style pages with CSS, Flexbox and Grid", "Add interactivity with JavaScript", "Build and publish a small website"],
    requirements: ["Basic computer skills", "A modern web browser", "A code editor such as VS Code"],
    moduleLayout: "tabs",
    modules: webModules,
    resources: [r("web-syllabus", "Course Syllabus (PDF)", "PDF"), r("web-starter", "Starter Files (ZIP)", "ZIP")],
  },
  {
    id: "database-management-systems",
    title: "Database Management Systems",
    subtitle: "Design, query and manage relational databases.",
    summary: "Design and query relational databases with SQL.",
    category: "Database",
    level: "Intermediate",
    durationLabel: "6 weeks (20 hours)",
    hours: 20,
    enrolledLearners: 980,
    lastUpdated: "Feb 18, 2025",
    rating: 4.6,
    reviewsCount: 64,
    instructor: instructors.tanvir,
    cover: "database",
    about: "Learn how databases store and organise data. You'll model data, write SQL queries, normalise schemas and understand transactions.",
    learn: ["Model data with entities and relationships", "Write SQL queries with joins and aggregates", "Normalise database schemas", "Understand transactions and indexing"],
    requirements: ["Basic computer skills", "No prior database experience needed"],
    moduleLayout: "detailed",
    modules: genericModules("db", [
      ["Database Concepts", "What databases are and why we use them.", ["What is a Database?", "Relational Model", "Keys and Relationships", "Database Design Basics"]],
      ["SQL Essentials", "Query and change data with SQL.", ["SELECT Queries", "Filtering and Sorting", "Joins", "Aggregates"]],
      ["Normalisation", "Design clean, consistent schemas.", ["Functional Dependencies", "1NF to 3NF", "Denormalisation", "Case Study"]],
      ["Transactions and Indexes", "Keep data correct and fast.", ["ACID Properties", "Isolation Levels", "Indexes", "Query Plans"]],
    ]),
    resources: [r("db-syllabus", "Course Syllabus (PDF)", "PDF")],
  },
  {
    id: "ui-ux-design-principles",
    title: "UI/UX Design Principles",
    subtitle: "Design usable, accessible and beautiful interfaces.",
    summary: "Design usable, accessible and beautiful interfaces.",
    category: "Design",
    level: "Beginner",
    durationLabel: "5 weeks (15 hours)",
    hours: 15,
    enrolledLearners: 1520,
    lastUpdated: "Jan 22, 2025",
    rating: 4.8,
    reviewsCount: 88,
    instructor: instructors.nabila,
    cover: "uiux",
    about: "Learn the principles behind great user experiences: research, information architecture, visual design and usability testing.",
    learn: ["Apply core usability principles", "Create wireframes and prototypes", "Use colour, type and layout effectively", "Test designs with real users"],
    requirements: ["No design experience needed", "Curiosity about how people use products"],
    moduleLayout: "detailed",
    modules: genericModules("ux", [
      ["Design Thinking", "Understand users and frame problems.", ["What is UX?", "User Research", "Personas", "Journey Maps"]],
      ["Information Architecture", "Organise content so people can find it.", ["Content Inventory", "Navigation Patterns", "Card Sorting", "Sitemaps"]],
      ["Visual Design", "Use colour, type and layout well.", ["Colour Theory", "Typography", "Grids and Spacing", "Design Systems"]],
      ["Prototyping and Testing", "Validate ideas before building.", ["Wireframes", "Interactive Prototypes", "Usability Testing", "Iterating on Feedback"]],
    ]),
    resources: [r("ux-syllabus", "Course Syllabus (PDF)", "PDF")],
  },
  {
    id: "artificial-intelligence-basics",
    title: "Artificial Intelligence Basics",
    subtitle: "Understand what AI is, how it works and where it is used.",
    summary: "Understand what AI is, how it works and where it is used.",
    category: "Artificial Intelligence",
    level: "Beginner",
    durationLabel: "4 weeks (12 hours)",
    hours: 12,
    enrolledLearners: 3400,
    lastUpdated: "Dec 12, 2024",
    rating: 4.9,
    reviewsCount: 210,
    instructor: instructors.sadiqur,
    cover: "ai",
    about: "A friendly introduction to artificial intelligence: search, machine learning, neural networks and responsible AI.",
    learn: ["Explain key AI concepts", "Understand how machine learning works", "Recognise real-world AI applications", "Discuss the ethics of AI"],
    requirements: ["No technical background required"],
    moduleLayout: "detailed",
    modules: genericModules("ai", [
      ["What is AI?", "History, goals and types of AI.", ["Defining Intelligence", "A Short History of AI", "Narrow vs General AI"]],
      ["Machine Learning", "How machines learn from data.", ["Learning from Data", "Supervised Learning", "Unsupervised Learning"]],
      ["Neural Networks", "The ideas behind deep learning.", ["Neurons and Layers", "Training Networks", "Deep Learning Today"]],
      ["Responsible AI", "Using AI safely and fairly.", ["Bias and Fairness", "Privacy", "The Future of AI"]],
    ]),
    resources: [r("ai-syllabus", "Course Syllabus (PDF)", "PDF")],
  },
  {
    id: "software-engineering",
    title: "Software Engineering",
    subtitle: "Plan, build and ship reliable software as a team.",
    summary: "Plan, build and ship reliable software as a team.",
    category: "Software Engineering",
    level: "Intermediate",
    durationLabel: "6 weeks (18 hours)",
    hours: 18,
    enrolledLearners: 760,
    lastUpdated: "Feb 05, 2025",
    rating: 4.5,
    reviewsCount: 41,
    instructor: instructors.rakib,
    cover: "gears",
    about: "Learn how professional teams build software: requirements, design, testing, version control and agile delivery.",
    learn: ["Gather and write requirements", "Design maintainable systems", "Test and review code", "Work in agile teams"],
    requirements: ["Some programming experience"],
    moduleLayout: "detailed",
    modules: genericModules("se", [
      ["Software Process", "Lifecycles and agile methods.", ["The Software Lifecycle", "Agile and Scrum", "Estimation", "Team Roles"]],
      ["Requirements and Design", "From ideas to architecture.", ["User Stories", "UML Basics", "Design Principles", "Architecture Patterns"]],
      ["Quality and Testing", "Build software you can trust.", ["Unit Testing", "Integration Testing", "Code Review", "Continuous Integration"]],
      ["Delivery", "Ship and maintain software.", ["Version Control", "Releases", "Monitoring", "Maintenance"]],
    ]),
    resources: [r("se-syllabus", "Course Syllabus (PDF)", "PDF")],
  },
  {
    id: "data-structures-and-algorithms",
    title: "Data Structures and Algorithms",
    subtitle: "Master the building blocks of efficient programs.",
    summary: "Master the building blocks of efficient programs.",
    category: "Programming",
    level: "Intermediate",
    durationLabel: "8 weeks (28 hours)",
    hours: 28,
    enrolledLearners: 1870,
    lastUpdated: "Mar 01, 2025",
    rating: 4.7,
    reviewsCount: 112,
    instructor: instructors.mahmud,
    cover: "dsa",
    about: "Learn how to choose and implement data structures and algorithms. Lessons include short audio explanations you can listen to anywhere.",
    learn: ["Analyse time and space complexity", "Use arrays, lists, stacks and queues", "Work with trees and graphs", "Implement classic sorting and searching algorithms"],
    requirements: ["Comfortable with one programming language"],
    moduleLayout: "detailed",
    modules: dsaModules,
    resources: [r("dsa-syllabus", "Course Syllabus (PDF)", "PDF")],
  },
  {
    id: "introduction-to-web-design",
    title: "Introduction to Web Design",
    subtitle: "Plan and design attractive, usable websites.",
    summary: "Plan and design attractive, usable websites.",
    category: "Others",
    level: "Beginner",
    durationLabel: "3 weeks (9 hours)",
    hours: 9,
    enrolledLearners: 1340,
    lastUpdated: "Nov 20, 2024",
    rating: 4.6,
    reviewsCount: 57,
    instructor: instructors.farzana,
    cover: "webdesign",
    about: "Learn the visual side of the web: layout, colour, typography and designing for mobile first.",
    learn: ["Plan a website's structure", "Choose colours and fonts", "Design mobile-first layouts"],
    requirements: ["No experience needed"],
    moduleLayout: "detailed",
    modules: genericModules("wd", [
      ["Planning a Website", "Goals, audience and structure.", ["Site Goals", "Know Your Audience", "Sitemaps"]],
      ["Visual Design for the Web", "Colour, type and imagery.", ["Colour", "Typography", "Imagery"]],
      ["Mobile-First Design", "Design for small screens first.", ["Why Mobile First", "Breakpoints", "Touch-Friendly UI"]],
    ]),
    resources: [r("wd-syllabus", "Course Syllabus (PDF)", "PDF")],
  },
];

export const recommendedCourses: (Course & { recommendedLevel: string; recommendedTime: string })[] = [
  {
    id: "introduction-to-artificial-intelligence",
    title: "Introduction to Artificial Intelligence",
    subtitle: "Discover how AI systems think, learn and act.",
    summary: "Discover how AI systems think, learn and act.",
    category: "Artificial Intelligence",
    level: "Beginner",
    durationLabel: "2h 45m",
    hours: 3,
    enrolledLearners: 4120,
    lastUpdated: "Mar 05, 2025",
    rating: 4.7,
    reviewsCount: 73,
    instructor: instructors.sadiqur,
    cover: "aiintro",
    about: "A short, practical tour of artificial intelligence for everyone.",
    learn: ["Explain what AI can and can't do", "Recognise AI in everyday products"],
    requirements: ["None"],
    moduleLayout: "detailed",
    modules: genericModules("iai", [["AI Today", "Where AI shows up in daily life.", ["AI Around Us", "How AI Learns", "Limits of AI"]]]),
    resources: [r("iai-syllabus", "Course Syllabus (PDF)", "PDF")],
    recommended: true,
    recommendedLevel: "Beginner",
    recommendedTime: "2h 45m",
  },
  {
    id: "project-management-essentials",
    title: "Project Management Essentials",
    subtitle: "Plan, run and deliver projects on time.",
    summary: "Plan, run and deliver projects on time.",
    category: "Others",
    level: "Intermediate",
    durationLabel: "3h 20m",
    hours: 3,
    enrolledLearners: 2280,
    lastUpdated: "Feb 26, 2025",
    rating: 4.6,
    reviewsCount: 49,
    instructor: instructors.rakib,
    cover: "project",
    about: "Learn practical project management: scope, schedule, risk and communication.",
    learn: ["Define project scope", "Build a schedule", "Manage risks and stakeholders"],
    requirements: ["None"],
    moduleLayout: "detailed",
    modules: genericModules("pm", [["Project Foundations", "Scope, time and cost.", ["Defining Scope", "Scheduling", "Managing Risk", "Communicating"]]]),
    resources: [r("pm-syllabus", "Course Syllabus (PDF)", "PDF")],
    recommended: true,
    recommendedLevel: "Intermediate",
    recommendedTime: "3h 20m",
  },
  {
    id: "sustainability-and-green-skills",
    title: "Sustainability and Green Skills",
    subtitle: "Build skills for a sustainable workplace.",
    summary: "Build skills for a sustainable workplace.",
    category: "Others",
    level: "Beginner",
    durationLabel: "2h 15m",
    hours: 2,
    enrolledLearners: 1690,
    lastUpdated: "Mar 08, 2025",
    rating: 4.8,
    reviewsCount: 35,
    instructor: instructors.nabila,
    cover: "green",
    about: "Understand sustainability at work and practical green skills for every role.",
    learn: ["Explain sustainability goals", "Reduce waste and energy at work"],
    requirements: ["None"],
    moduleLayout: "detailed",
    modules: genericModules("gs", [["Green Skills", "Everyday sustainable practice.", ["Why Sustainability", "Energy and Waste", "Green Habits"]]]),
    resources: [r("gs-syllabus", "Course Syllabus (PDF)", "PDF")],
    recommended: true,
    recommendedLevel: "Beginner",
    recommendedTime: "2h 15m",
  },
];

export const enrolledCourseIds = baseCourses.map((c) => c.id);
export const allCourses: Course[] = [...baseCourses, ...recommendedCourses];

const dynamicCourses = new Map<string, Course>();

export function registerDynamicCourses(courses: Course[]) {
  if (!Array.isArray(courses)) return;
  let changed = false;
  for (const c of courses) {
    if (c && c.id) {
      dynamicCourses.set(c.id, c);
      changed = true;
    }
  }
  if (changed && typeof window !== "undefined") {
    try {
      const arr = Array.from(dynamicCourses.values());
      localStorage.setItem("learner_dynamic_courses", JSON.stringify(arr));
    } catch {}
  }
}

if (typeof window !== "undefined") {
  try {
    const raw = localStorage.getItem("learner_dynamic_courses");
    if (raw) {
      const arr = JSON.parse(raw) as Course[];
      if (Array.isArray(arr)) {
        // Purge any dummy courses from localStorage
        const cleanArr = arr.filter((c) => c && c.id && !c.id.startsWith("crs-"));
        if (cleanArr.length !== arr.length) {
          localStorage.setItem("learner_dynamic_courses", JSON.stringify(cleanArr));
        }
        for (const c of cleanArr) {
          if (c && c.id) dynamicCourses.set(c.id, c);
        }
      }
    }
  } catch {}
}

export function getCourse(courseId: string): Course | undefined {
  return dynamicCourses.get(courseId) ?? allCourses.find((c) => c.id === courseId);
}

export function getModule(course: Course, moduleId: string): Module | undefined {
  return course.modules.find((m) => m.id === moduleId);
}

export function getLesson(mod: Module, lessonId: string): Lesson | undefined {
  return mod.lessons.find((l) => l.id === lessonId);
}

export function allLessons(course: Course): { mod: Module; lesson: Lesson }[] {
  return course.modules.flatMap((mod) => mod.lessons.map((lesson) => ({ mod, lesson })));
}

export function findResource(resourceId: string): { resource: Resource; course: Course } | null {
  for (const course of allCourses) {
    for (const res of course.resources) if (res.id === resourceId) return { resource: res, course };
    for (const m of course.modules) {
      for (const res of m.resources) if (res.id === resourceId) return { resource: res, course };
      for (const l of m.lessons) {
        for (const res of l.resources) if (res.id === resourceId) return { resource: res, course };
        for (const res of l.quiz?.relatedResources ?? []) if (res.id === resourceId) return { resource: res, course };
      }
      for (const res of m.quiz?.relatedResources ?? []) if (res.id === resourceId) return { resource: res, course };
      for (const a of m.assignment?.resources ?? []) if (a.resourceId === resourceId) return { resource: { id: a.resourceId, name: a.name, format: a.kind === "folder" ? "ZIP" : "PDF" }, course };
    }
  }
  return null;
}

export function findQuiz(course: Course, quizId: string): { mod: Module; quiz: Quiz; lesson?: Lesson } | null {
  for (const mod of course.modules) {
    if (mod.quiz && (mod.quiz.id === quizId || mod.id === quizId || `${mod.id}-quiz` === quizId)) return { mod, quiz: mod.quiz };
    for (const l of mod.lessons) {
      if (l.quiz && (l.quiz.id === quizId || l.id === quizId || `${l.id}-quiz` === quizId)) return { mod, quiz: l.quiz, lesson: l };
    }
  }
  return null;
}

export function findAssignment(course: Course, assignmentId: string): { mod: Module; assignment: Assignment } | null {
  for (const mod of course.modules) {
    if (mod.assignment && (mod.assignment.id === assignmentId || mod.id === assignmentId)) return { mod, assignment: mod.assignment };
  }
  // Fallback: if course has an assignment on any module, return the first matching one
  for (const mod of course.modules) {
    if (mod.assignment) return { mod, assignment: mod.assignment };
  }
  return null;
}

export const learnerHref = {
  course: (c: string) => `/learn/courses/${c}`,
  path: (c: string) => `/learn/courses/${c}/path`,
  mod: (c: string, m: string) => `/learn/courses/${c}/modules/${m}`,
  lesson: (c: string, m: string, l: string) => `/learn/courses/${c}/modules/${m}/lessons/${l}`,
  moduleComplete: (c: string, m: string) => `/learn/courses/${c}/modules/${m}/complete`,
  moduleQuiz: (c: string, m: string) => `/learn/courses/${c}/modules/${m}/quiz`,
  moduleQuizResult: (c: string, m: string) => `/learn/courses/${c}/modules/${m}/quiz/result`,
  assignment: (c: string, m: string) => `/learn/courses/${c}/modules/${m}/assignment`,
  assignmentSubmit: (c: string, m: string) => `/learn/courses/${c}/modules/${m}/assignment/submit`,
  assignmentSubmitted: (c: string, m: string) => `/learn/courses/${c}/modules/${m}/assignment/submitted`,
  assignmentNext: (c: string, m: string) => `/learn/courses/${c}/modules/${m}/assignment/next`,
};
