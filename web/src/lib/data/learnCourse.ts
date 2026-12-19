export interface CourseLesson {
  id: string;
  number: number;
  title: string;
  duration: string;
  locked: boolean;
}

export interface Course {
  id: string;
  title: string;
  instructor: string;
  lessons: CourseLesson[];
  completedLessons: number;
}

const lessonTitles: [string, string][] = [
  ["Lecture 01: Fundamentals, Concepts and Real-World Applications", "45:12"],
  ["Lecture 02: Types of Machine Learning", "38:25"],
  ["Lecture 03: Data and its Importance", "52:10"],
  ["Lecture 04: Data Preprocessing", "47:33"],
  ["Lecture 05: Feature Engineering", "41:20"],
  ["Lecture 06: Model Evaluation", "36:18"],
  ["Lecture 07: Overfitting and Regularization", "49:05"],
  ["Lecture 08: Real-World Case Studies", "42:17"],
  ["Lecture 09: Linear Regression", "44:02"],
  ["Lecture 10: Logistic Regression", "39:48"],
  ["Lecture 11: Decision Trees", "43:30"],
  ["Lecture 12: Ensemble Methods", "46:11"],
  ["Lecture 13: Support Vector Machines", "40:27"],
  ["Lecture 14: Clustering", "37:54"],
  ["Lecture 15: Dimensionality Reduction", "41:06"],
  ["Lecture 16: Intro to Neural Networks", "50:40"],
  ["Lecture 17: Model Deployment Basics", "35:22"],
  ["Lecture 18: Capstone Walkthrough", "55:00"],
];

export const courses: Course[] = [
  {
    id: "intro-to-machine-learning",
    title: "Introduction to Machine Learning",
    instructor: "Dr. Ahmad Rahman",
    completedLessons: 1,
    lessons: lessonTitles.map(([title, duration], i) => ({
      id: `lecture-${String(i + 1).padStart(2, "0")}`,
      number: i + 1,
      title,
      duration,
      locked: i > 0,
    })),
  },
];

export function getCourse(courseId: string) {
  return courses.find((course) => course.id === courseId);
}

export const lectureDetails: Record<
  string,
  { summary: string; about: string; level: string; materials: string; tags: string[]; transcript: string[] }
> = {
  "lecture-01": {
    summary: "Learn the basic concepts of machine learning, different types of ML, and how it is used in real-world scenarios.",
    about:
      "In this lecture, we will explore the fundamental concepts of machine learning, understand what machine learning is, how it works, and see real-world applications in various industries.",
    level: "Beginner",
    materials: "Slides, Sample Code",
    tags: ["Machine Learning", "Introduction", "AI", "Real-World Applications"],
    transcript: [
      "00:00 — Welcome to Introduction to Machine Learning.",
      "01:24 — What do we mean when we say a computer can learn?",
      "06:50 — Supervised, unsupervised and reinforcement learning.",
      "18:32 — Real-world applications: recommendations, fraud detection, vision.",
      "34:10 — How a typical ML project is structured.",
      "43:40 — Summary and what's next in Lecture 02.",
    ],
  },
};

export const lectureDiscussions = [
  { author: "Tanvir Hasan", time: "2 days ago", text: "Is supervised learning always better when labelled data is available?" },
  { author: "Dr. Ahmad Rahman", time: "2 days ago", text: "Not always — it depends on labelling cost and the problem. We'll compare them in Lecture 02." },
  { author: "Sadia Khan", time: "1 day ago", text: "The fraud detection example at 18:32 was really helpful, thanks!" },
];

export const assignment = {
  id: "data-preprocessing",
  title: "Data Preprocessing Assignment",
  summary: "Apply data preprocessing techniques on a given dataset and submit your analysis.",
  description:
    "In this assignment, you will work with a sample dataset to perform data preprocessing. You are expected to clean the data, handle missing values, encode categorical features, normalize/standardize the data, and prepare it for machine learning model training.",
  objectives: [
    "Understand and apply data preprocessing techniques",
    "Handle missing values, duplicates, and outliers",
    "Apply appropriate feature encoding and scaling methods",
    "Prepare a clean dataset ready for model training",
    "Submit a Jupyter Notebook with explanation and code",
  ],
  instructions: [
    "Download the provided dataset.",
    "Perform the required preprocessing steps.",
    "Explain each step with proper comments.",
    "Visualize important transformations (before/after).",
    "Submit your Jupyter Notebook (.ipynb) file.",
  ],
  resourceIds: ["sample-dataset", "assignment-template", "preprocessing-guidelines"],
  details: {
    dueDate: "Sep 23, 2026",
    dueTime: "11:59 PM",
    totalPoints: 100,
    type: "Individual Assignment",
    status: "Open",
    attempts: "1 attempt",
    fileFormat: "Any file type",
    maxFileSizeMb: 50,
  },
  rubric: [
    { criterion: "Data Cleaning", points: 25 },
    { criterion: "Feature Encoding", points: 25 },
    { criterion: "Feature Scaling", points: 20 },
    { criterion: "Code Explanation", points: 20 },
    { criterion: "Visualization", points: 10 },
  ],
};

export interface QuizQuestion {
  prompt: string;
  options: string[];
  answer: number;
}

export const quiz = {
  id: "quiz-01",
  title: "Quiz 01: Fundamentals of Machine Learning",
  summary: "Test your understanding of the key concepts covered in Lecture 01.",
  timeLimitMinutes: 10,
  passingScore: 70,
  questions: [
    {
      prompt: "Which of the following best describes Machine Learning?",
      options: [
        "A programming language for creating intelligent systems",
        "A subset of AI that enables computers to learn from data without being explicitly programmed",
        "A type of database management system",
        "A tool for creating graphical user interfaces",
      ],
      answer: 1,
    },
    {
      prompt: "Which type of learning uses labelled training data?",
      options: ["Supervised learning", "Unsupervised learning", "Reinforcement learning", "Transfer learning"],
      answer: 0,
    },
    {
      prompt: "Grouping customers by purchasing behaviour without labels is an example of…",
      options: ["Regression", "Classification", "Clustering", "Reinforcement learning"],
      answer: 2,
    },
    {
      prompt: "What is a 'feature' in machine learning?",
      options: ["The model's final prediction", "An input variable used to make predictions", "A bug in the training code", "The learning rate"],
      answer: 1,
    },
    {
      prompt: "Which of these is a real-world application of machine learning?",
      options: ["Email spam filtering", "Compiling source code", "Formatting a hard drive", "Rendering HTML"],
      answer: 0,
    },
    {
      prompt: "Overfitting means the model…",
      options: [
        "Performs well on new data but poorly on training data",
        "Performs well on training data but poorly on new data",
        "Has too few parameters",
        "Trains too quickly",
      ],
      answer: 1,
    },
    {
      prompt: "Why do we split data into training and test sets?",
      options: ["To speed up training", "To evaluate how the model generalizes", "To reduce dataset size", "To remove outliers"],
      answer: 1,
    },
    {
      prompt: "Predicting a house price from its size is a…",
      options: ["Classification problem", "Clustering problem", "Regression problem", "Ranking problem"],
      answer: 2,
    },
    {
      prompt: "In reinforcement learning, an agent learns by…",
      options: ["Copying labelled examples", "Receiving rewards or penalties for actions", "Grouping similar data points", "Reducing dimensions"],
      answer: 1,
    },
    {
      prompt: "Which step usually comes first in an ML project?",
      options: ["Model deployment", "Hyperparameter tuning", "Understanding and collecting data", "Monitoring in production"],
      answer: 2,
    },
  ] satisfies QuizQuestion[],
};
