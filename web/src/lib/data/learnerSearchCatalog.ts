import type { SearchResult } from "./sharedSearch";

const lecture = "/learn/courses/intro-to-machine-learning/lectures/lecture-01";
const assignment = "/learn/courses/intro-to-machine-learning/assignments/data-preprocessing";

type Level = NonNullable<SearchResult["level"]>;

function course(
  id: string,
  title: string,
  description: string,
  author: string,
  hours: number,
  level: Level,
  rating: string,
  category: string,
  thumb: SearchResult["thumb"] = "neural",
): SearchResult {
  return {
    id,
    type: "Course",
    title,
    description,
    meta: [],
    details: [
      { icon: "author", text: `By ${author}` },
      { icon: "clock", text: `${hours} hours` },
      { icon: "level", text: level },
      { icon: "star", text: rating },
    ],
    category,
    level,
    durationHours: hours,
    thumb,
    cta: "View Course",
    href: lecture,
  };
}

function lesson(
  id: string,
  title: string,
  description: string,
  author: string,
  minutes: number,
  level: Level,
  rating: string,
  category: string,
  thumb: SearchResult["thumb"] = "play",
): SearchResult {
  return {
    id,
    type: "Lesson",
    title,
    description,
    meta: [],
    details: [
      { icon: "author", text: `By ${author}` },
      { icon: "clock", text: `${minutes} minutes` },
      { icon: "levelBox", text: level },
      { icon: "star", text: rating },
    ],
    category,
    level,
    durationHours: minutes / 60,
    thumb,
    cta: "View Lesson",
    href: lecture,
  };
}

function task(id: string, title: string, description: string, due: string, level: Level, points: number, category: string, hours: number): SearchResult {
  return {
    id,
    type: "Assignment",
    title,
    description,
    meta: [],
    details: [
      { icon: "calendar", text: `Due ${due}`, tone: "danger" },
      { icon: "levelBox", text: level },
      { icon: "points", text: `${points} points` },
    ],
    category,
    level,
    durationHours: hours,
    thumb: "document",
    cta: "View Assignment",
    href: assignment,
  };
}

function instructor(id: string, name: string, description: string, courses: number, learners: string, rating: string, category: string): SearchResult {
  return {
    id,
    type: "Instructor",
    title: name,
    description,
    meta: [],
    details: [
      { icon: "courses", text: `${courses} Courses` },
      { icon: "learners", text: `${learners} Learners` },
      { icon: "star", text: rating },
    ],
    category,
    thumb: "person",
    cta: "View Profile",
    href: "/profile",
  };
}

function certificate(id: string, title: string, description: string, courses: number, level: Level, category: string, hours: number): SearchResult {
  return {
    id,
    type: "Certificate",
    title,
    description,
    meta: [],
    details: [
      { icon: "courses", text: `${courses} Courses` },
      { icon: "clock", text: "Self-paced" },
      { icon: "levelBox", text: level },
    ],
    category,
    level,
    durationHours: hours,
    thumb: "certificate",
    cta: "View Details",
    href: "/learn/certificates",
  };
}

export const learnerSearchCatalog: SearchResult[] = [
  course(
    "c-intro-ml",
    "Introduction to Machine Learning",
    "Learn the fundamental concepts of machine learning, types of algorithms, and real-world applications.",
    "Dr. Ahmad Rahman",
    12,
    "Beginner",
    "4.8 (1.2K)",
    "Data Science",
  ),
  lesson(
    "l-ml-python",
    "Machine Learning with Python - Getting Started",
    "A step-by-step guide to setting up your environment and building your first ML model.",
    "Nusrat Jahan",
    45,
    "Beginner",
    "4.6 (856)",
    "Programming",
    "python",
  ),
  task(
    "a-preprocessing",
    "Machine Learning Project - Data Preprocessing",
    "Apply preprocessing techniques on a given dataset and submit your analysis.",
    "Sep 30, 2026",
    "Intermediate",
    100,
    "Data Science",
    6,
  ),
  instructor(
    "i-ahmad",
    "Dr. Ahmad Rahman",
    "Expert in Machine Learning, Deep Learning and AI with 10+ years of experience.",
    24,
    "10K+",
    "4.9 (2.1K)",
    "Artificial Intelligence",
  ),
  certificate(
    "r-ml-fundamentals",
    "Machine Learning Fundamentals Certificate",
    "Earn a certificate after completing all modules and assessments.",
    2,
    "Beginner",
    "Data Science",
    24,
  ),

  course("c-deep", "Deep Learning Fundamentals", "Neural networks, backpropagation and training deep models — the next step after machine learning basics.", "Dr. Ahmad Rahman", 18, "Intermediate", "4.7 (860)", "Artificial Intelligence"),
  course("c-sklearn", "Machine Learning with Scikit-learn", "Build, tune and evaluate classic machine learning models with scikit-learn pipelines.", "Nusrat Jahan", 10, "Intermediate", "4.7 (1.4K)", "Programming", "chart"),
  course("c-business", "Applied Machine Learning for Business", "Turn business questions into machine learning problems and measure the impact of models.", "Farhana Akter", 8, "Beginner", "4.5 (640)", "Business", "chart"),
  course("c-math", "Mathematics for Machine Learning", "Linear algebra, calculus and probability essentials for understanding machine learning.", "Dr. Kamal Hossain", 16, "Intermediate", "4.6 (910)", "Mathematics", "book"),
  course("c-supervised", "Supervised Machine Learning", "Regression and classification algorithms, bias-variance trade-offs and model selection.", "Dr. Ahmad Rahman", 14, "Intermediate", "4.8 (1.1K)", "Data Science"),
  course("c-unsupervised", "Unsupervised Machine Learning", "Clustering, dimensionality reduction and anomaly detection with real datasets.", "Nusrat Jahan", 11, "Intermediate", "4.6 (720)", "Data Science", "chart"),
  course("c-mlops", "Machine Learning Engineering & MLOps", "Deploy, monitor and retrain machine learning models in production.", "Tanvir Hasan", 20, "Advanced", "4.7 (530)", "Programming"),
  course("c-nlp", "Natural Language Processing with Machine Learning", "Text classification, embeddings and transformers for language tasks.", "Dr. Ahmad Rahman", 15, "Advanced", "4.8 (690)", "Artificial Intelligence"),
  course("c-vision", "Computer Vision with Machine Learning", "Image classification and object detection with convolutional neural networks.", "Dr. Ahmad Rahman", 17, "Advanced", "4.7 (610)", "Artificial Intelligence"),
  course("c-finance", "Machine Learning for Finance", "Credit scoring, fraud detection and forecasting with machine learning.", "Farhana Akter", 9, "Intermediate", "4.4 (380)", "Business", "chart"),
  course("c-rl", "Reinforcement Learning Basics", "Agents, rewards and policies — how reinforcement learning extends machine learning.", "Tanvir Hasan", 7, "Intermediate", "4.5 (290)", "Artificial Intelligence"),
  course("c-features", "Feature Engineering for Machine Learning", "Create, select and transform features that make machine learning models better.", "Nusrat Jahan", 6, "Intermediate", "4.6 (840)", "Data Science", "book"),
  course("c-eval", "Machine Learning Model Evaluation", "Metrics, cross-validation and error analysis for trustworthy machine learning.", "Dr. Kamal Hossain", 5, "Intermediate", "4.5 (470)", "Statistics", "chart"),
  course("c-timeseries", "Time Series Forecasting with Machine Learning", "Forecast demand and trends using classical and machine learning methods.", "Dr. Kamal Hossain", 9, "Advanced", "4.4 (330)", "Statistics", "chart"),
  course("c-ethics", "Responsible Machine Learning", "Fairness, privacy and explainability in machine learning systems.", "Farhana Akter", 4, "Beginner", "4.7 (520)", "Artificial Intelligence", "book"),
  course("c-capstone", "Machine Learning Capstone Project", "Plan, build and present an end-to-end machine learning project.", "Dr. Ahmad Rahman", 22, "Advanced", "4.9 (410)", "Data Science"),
  course("c-design", "Machine Learning for Designers", "Design intuitive product experiences powered by machine learning.", "Sadia Khan", 3, "Beginner", "4.5 (260)", "Design", "book"),

  lesson("l-lecture01", "Lecture 01: Fundamentals of Machine Learning", "What machine learning is, how it works, and where it is used in industry.", "Dr. Ahmad Rahman", 45, "Beginner", "4.8 (1.0K)", "Data Science"),
  lesson("l-types", "Lecture 02: Types of Machine Learning", "Supervised, unsupervised and reinforcement machine learning compared.", "Dr. Ahmad Rahman", 38, "Beginner", "4.7 (940)", "Data Science"),
  lesson("l-data", "Lecture 03: Data and its Importance in Machine Learning", "Why data quality decides how well machine learning models perform.", "Dr. Ahmad Rahman", 52, "Beginner", "4.6 (880)", "Data Science"),
  lesson("l-preprocessing", "Lecture 04: Data Preprocessing for Machine Learning", "Cleaning, encoding and scaling data before training.", "Dr. Ahmad Rahman", 47, "Intermediate", "4.7 (760)", "Data Science"),
  lesson("l-linear", "Linear Regression for Machine Learning", "Fit, interpret and evaluate your first regression model.", "Dr. Kamal Hossain", 40, "Beginner", "4.6 (650)", "Mathematics"),
  lesson("l-gradient", "Gradient Descent Explained", "The optimisation algorithm behind most machine learning models.", "Dr. Kamal Hossain", 35, "Intermediate", "4.8 (590)", "Mathematics"),
  lesson("l-trees", "Decision Trees and Random Forests", "Tree-based machine learning models and when to use them.", "Nusrat Jahan", 43, "Intermediate", "4.7 (610)", "Data Science"),
  lesson("l-overfit", "Overfitting and Regularization in Machine Learning", "Spot overfitting and fix it with regularization and validation.", "Dr. Ahmad Rahman", 49, "Intermediate", "4.6 (540)", "Statistics"),
  lesson("l-neural", "Intro to Neural Networks", "From perceptrons to multi-layer networks in modern machine learning.", "Dr. Ahmad Rahman", 51, "Intermediate", "4.8 (720)", "Artificial Intelligence"),
  lesson("l-pandas", "Pandas for Machine Learning Workflows", "Load, explore and prepare datasets with pandas.", "Nusrat Jahan", 30, "Beginner", "4.5 (480)", "Programming", "python"),
  lesson("l-deploy", "Deploying a Machine Learning Model", "Package a trained model and serve predictions through an API.", "Tanvir Hasan", 36, "Advanced", "4.4 (310)", "Programming"),

  task("a-regression", "Machine Learning Lab - House Price Regression", "Train and evaluate a regression model on housing data.", "Oct 07, 2026", "Beginner", 50, "Data Science", 3),
  task("a-classification", "Machine Learning Lab - Spam Classifier", "Build a text classifier and report precision and recall.", "Oct 14, 2026", "Intermediate", 80, "Artificial Intelligence", 5),
  task("a-clustering", "Customer Segmentation with Machine Learning", "Cluster customers and explain each segment to a business audience.", "Oct 21, 2026", "Intermediate", 80, "Business", 5),
  task("a-math", "Machine Learning Math Problem Set", "Linear algebra and probability exercises for machine learning.", "Oct 10, 2026", "Intermediate", 40, "Mathematics", 2),
  task("a-capstone", "Machine Learning Capstone Proposal", "Submit the proposal and dataset plan for your capstone project.", "Nov 04, 2026", "Advanced", 100, "Data Science", 12),

  instructor("i-nusrat", "Nusrat Jahan", "Data scientist teaching practical machine learning with Python.", 12, "6K+", "4.7 (1.3K)", "Programming"),
  instructor("i-kamal", "Dr. Kamal Hossain", "Statistician focused on the mathematics of machine learning.", 8, "3K+", "4.6 (740)", "Mathematics"),
  instructor("i-tanvir", "Tanvir Hasan", "ML engineer covering deployment and MLOps for machine learning systems.", 6, "2K+", "4.5 (420)", "Artificial Intelligence"),

  certificate("r-ml-practitioner", "Applied Machine Learning Practitioner Certificate", "Complete the applied machine learning track and capstone to earn this certificate.", 4, "Advanced", "Artificial Intelligence", 60),
];
