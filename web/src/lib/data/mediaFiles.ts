export type MediaKind = "pdf" | "slides" | "video" | "audio" | "image" | "notebook" | "spreadsheet";

export interface SlidePage {
  title: string;
  subtitle?: string;
  bullets?: string[];
  footer?: string[];
}

export interface MediaFile {
  id: string;
  name: string;
  kind: MediaKind;
  typeLabel: string;
  size: string;
  pages?: number;
  duration?: string;
  course: { id: string; title: string };
  uploadedBy: string;
  uploadedOn: string;
  pageTitles?: string[];
  slides?: SlidePage[];
}

const mlCourse = { id: "intro-to-machine-learning", title: "Introduction to Machine Learning" };

const defaultFooter = ["Prepared by", "Proshikhon Learning Team", "September 2026"];

const lecture01Slides: SlidePage[] = [
  {
    title: "Introduction to Machine Learning",
    subtitle: "Lecture 01: Fundamentals, Concepts and Real-World Applications",
    footer: defaultFooter,
  },
  {
    title: "Table of Contents",
    subtitle: "Overview of topics covered in Lecture 01",
    bullets: [
      "01. Core Concepts — What is Machine Learning & How It Works",
      "02. Learning Paradigms — Supervised, Unsupervised & Reinforcement Learning",
      "03. End-to-End ML Workflow — Data Collection, Features & Evaluation",
      "04. Generalization — Overfitting, Underfitting & Bias-Variance Trade-off",
    ],
  },
  {
    title: "What is Machine Learning?",
    subtitle: "Enabling computers to learn patterns from data without explicit rules",
    bullets: [
      "Arthur Samuel (1959): Giving computers the ability to learn without being explicitly programmed.",
      "Tom Mitchell (1997): Learning from experience E with respect to task T and performance measure P.",
      "Shifts software design from hand-crafted rules to data-driven statistical models.",
      "Models automatically improve accuracy as more training examples become available.",
    ],
  },
  {
    title: "Types of Machine Learning",
    subtitle: "Three foundational paradigms based on feedback and data structure",
    bullets: [
      "Supervised Learning — Learns a mapping from labeled input-output pairs (X → y).",
      "Unsupervised Learning — Discovers hidden structure and clusters in unlabeled data.",
      "Reinforcement Learning — An agent learns optimal actions through trial-and-error rewards.",
      "Semi-Supervised & Self-Supervised — Bridges small labeled sets with large unlabeled corpora.",
    ],
  },
  {
    title: "Real-World Applications",
    subtitle: "How modern organizations deploy machine learning across industries",
    bullets: [
      "Healthcare — Medical imaging diagnostics, patient risk scoring, and drug discovery.",
      "Finance — Real-time payment fraud detection, credit underwriting, and forecasting.",
      "E-Commerce & Media — Personalized product and course recommendation engines.",
      "Language & Vision — Speech recognition, document OCR, and autonomous navigation.",
    ],
  },
  {
    title: "Supervised Learning",
    subtitle: "Learning predictive models from historical ground-truth labels",
    bullets: [
      "Trained on examples where each input vector X has a known target label y.",
      "Classification: Predicts discrete classes (e.g., spam vs. inbox, churn vs. retained).",
      "Regression: Predicts continuous values (e.g., housing price, monthly demand, revenue).",
      "Key algorithms: Linear & Logistic Regression, Decision Trees, Random Forests, SVMs.",
    ],
  },
  {
    title: "Unsupervised Learning",
    subtitle: "Uncovering intrinsic patterns without predefined target labels",
    bullets: [
      "Explores raw, unlabeled datasets to identify natural groupings or compact representations.",
      "Clustering: Groups similar records together (e.g., customer segmentation with K-Means).",
      "Dimensionality Reduction: Compresses high-dimensional features (e.g., PCA, t-SNE).",
      "Anomaly Detection: Flags unusual observations that deviate from normal behavior.",
    ],
  },
  {
    title: "Reinforcement Learning",
    subtitle: "Goal-directed learning through environment interaction and rewards",
    bullets: [
      "Core loop: Agent observes State (s), takes Action (a), and receives Reward (r).",
      "Objective: Learn a policy π(a|s) that maximizes cumulative long-term reward.",
      "Balances Exploration (testing new actions) with Exploitation (using best known actions).",
      "Used in robotics control, game playing (AlphaGo), and adaptive resource scheduling.",
    ],
  },
  {
    title: "The ML Workflow",
    subtitle: "Iterative lifecycle from business problem to production deployment",
    bullets: [
      "1. Problem Framing & Data Acquisition — Define target metrics and gather datasets.",
      "2. Data Cleaning & Feature Engineering — Handle missing values, encode, and scale.",
      "3. Model Training & Validation — Fit candidate models and tune hyperparameters.",
      "4. Deployment & Monitoring — Serve predictions and track production data drift.",
    ],
  },
  {
    title: "Data Collection",
    subtitle: "Building representative, high-quality datasets for reliable models",
    bullets: [
      "Primary sources: Transactional databases, telemetry logs, surveys, and open benchmarks.",
      "Quality principle: 'Garbage In, Garbage Out' — noisy inputs degrade model accuracy.",
      "Ensure demographic and operational coverage to avoid sampling and selection bias.",
      "Enforce data governance, privacy compliance, and consistent annotation guidelines.",
    ],
  },
  {
    title: "Features and Labels",
    subtitle: "Representing domain observations as structured mathematical inputs",
    bullets: [
      "Features (X): Measurable input attributes (columns) describing each sample.",
      "Label / Target (y): The output variable the model is trained to predict.",
      "Feature Engineering: Transforming raw fields into domain signals (ratios, time windows).",
      "Feature Selection: Removing noisy or collinear variables to boost generalization.",
    ],
  },
  {
    title: "Training vs Testing",
    subtitle: "Splitting datasets to measure generalization on unseen examples",
    bullets: [
      "Training Set (70–80%): Used to optimize model weights and parameters.",
      "Validation Set (10–15%): Used for architecture selection and hyperparameter tuning.",
      "Test Set (10–15%): Held-out dataset evaluated once to report unbiased performance.",
      "K-Fold Cross-Validation: Rotates validation folds to maximize training efficiency.",
    ],
  },
  {
    title: "Model Evaluation",
    subtitle: "Quantifying predictive accuracy with task-appropriate metrics",
    bullets: [
      "Classification Metrics: Accuracy, Precision, Recall, F1-Score, and ROC-AUC.",
      "Confusion Matrix: Summarizes True/False Positives and True/False Negatives.",
      "Regression Metrics: Mean Absolute Error (MAE), Root Mean Squared Error (RMSE), and R².",
      "Select metrics that reflect real business costs of false positives vs. false negatives.",
    ],
  },
  {
    title: "Overfitting",
    subtitle: "When a model memorizes training noise instead of general patterns",
    bullets: [
      "Symptom: Near-perfect training accuracy paired with high validation/test error.",
      "Cause: Model capacity is too complex relative to the size and quality of training data.",
      "Algorithmic remedies: L1/L2 regularization, dropout, tree pruning, and early stopping.",
      "Data remedies: Collect more diverse training samples or apply data augmentation.",
    ],
  },
  {
    title: "Underfitting",
    subtitle: "When a model is too simple to capture underlying relationships",
    bullets: [
      "Symptom: High prediction error on both training and validation datasets.",
      "Cause: Overly restrictive model assumptions or insufficient explanatory features.",
      "Model remedies: Use a more expressive algorithm or add non-linear interactions.",
      "Feature remedies: Engineer richer domain features and reduce regularization strength.",
    ],
  },
  {
    title: "Bias and Variance",
    subtitle: "Balancing model simplicity and flexibility for optimal accuracy",
    bullets: [
      "Bias: Error introduced by simplifying assumptions in the model (causes underfitting).",
      "Variance: Error from excessive sensitivity to small training set fluctuations (overfitting).",
      "Expected Generalization Error = Bias² + Variance + Irreducible Noise.",
      "Optimal model complexity minimizes total error at the bias-variance sweet spot.",
    ],
  },
  {
    title: "Case Study: Spam Filtering",
    subtitle: "Automated binary text classification in communication pipelines",
    bullets: [
      "Objective: Classify incoming messages as Spam (Positive) or Legitimate Ham (Negative).",
      "Features: Token TF-IDF weights, sender domain reputation, and link structure.",
      "Models: Multinomial Naive Bayes, Logistic Regression, and fine-tuned Transformers.",
      "Design constraint: Prioritize ultra-high precision so legitimate mail is never blocked.",
    ],
  },
  {
    title: "Case Study: Recommendations",
    subtitle: "Personalizing courses and products for millions of users",
    bullets: [
      "Collaborative Filtering: Recommends items favored by learners with similar histories.",
      "Content-Based Filtering: Matches item metadata (topic, skill level) to user preferences.",
      "Hybrid Deep Models: Combines user-item embeddings with real-time session context.",
      "Key metrics: Click-Through Rate (CTR), Course Completion Rate, and NDCG@K.",
    ],
  },
  {
    title: "Case Study: Fraud Detection",
    subtitle: "Detecting rare anomalous transactions in real-time payment streams",
    bullets: [
      "Challenge: Severe class imbalance where fraudulent events are < 0.1% of volume.",
      "Features: Transaction velocity, geolocation jump, device fingerprint, and amount z-score.",
      "Architecture: Gradient Boosted Trees (XGBoost) combined with Isolation Forest scores.",
      "Evaluation: Monitored via Precision-Recall AUC and false-alert review bandwidth.",
    ],
  },
  {
    title: "Tools and Libraries",
    subtitle: "Industry-standard open-source ecosystem for machine learning",
    bullets: [
      "Python, NumPy & Pandas — Fast array computing and tabular dataframe processing.",
      "Scikit-Learn — Consistent API for classical ML algorithms, pipelines, and metrics.",
      "PyTorch & TensorFlow — GPU-accelerated neural networks and deep learning workflows.",
      "Jupyter & MLflow — Reproducible notebooks, experiment tracking, and model registry.",
    ],
  },
  {
    title: "Ethics in ML",
    subtitle: "Building fair, explainable, and privacy-preserving AI systems",
    bullets: [
      "Fairness & Bias Auditing: Measure and mitigate disparate impact across user groups.",
      "Explainability (XAI): Use SHAP and feature attribution to justify model decisions.",
      "Data Privacy: Safeguard personal records with anonymization and access controls.",
      "Human-in-the-Loop: Keep human review mandatory for high-stakes decisions.",
    ],
  },
  {
    title: "Summary",
    subtitle: "Key takeaways from Lecture 01: Introduction to Machine Learning",
    bullets: [
      "ML learns predictive patterns from data across Supervised, Unsupervised, and RL tasks.",
      "High-performing models rely on clean data, strong features, and strict train/test splits.",
      "Controlling the Bias-Variance trade-off prevents both underfitting and overfitting.",
      "Production ML pairs rigorous metrics with ethical safeguards and continuous monitoring.",
    ],
  },
  {
    title: "Further Reading",
    subtitle: "Recommended textbooks, documentation, and practice materials",
    bullets: [
      "Book: 'An Introduction to Statistical Learning (ISLR)' — James, Witten, Hastie & Tibshirani.",
      "Book: 'Hands-On Machine Learning with Scikit-Learn & PyTorch' — Aurélien Géron.",
      "Guide: Scikit-Learn User Guide & Tutorials (scikit-learn.org/stable/user_guide.html).",
      "Lab Prep: Download 'Sample_Dataset.csv' and 'Assignment_Template.ipynb' from Resources.",
    ],
  },
  {
    title: "Q & A",
    subtitle: "Open discussion, questions, and next steps",
    bullets: [
      "Post questions anytime in the Lecture 01 Discussions tab to get trainer feedback.",
      "Live Office Hours: Every Thursday at 4:00 PM BST with Dr. Nusrat Jahan.",
      "Complete the Module 01 Practice Quiz to unlock your lesson completion badge.",
      "Next Lesson: Lecture 02 — Supervised Learning (Regression & Classification).",
    ],
  },
];

const lecture01Pages = lecture01Slides.map((s) => s.title);

const lecture02Slides: SlidePage[] = [
  {
    title: "Supervised Learning",
    subtitle: "Lecture 02: Regression, Classification, Loss Functions & Optimization",
    footer: defaultFooter,
  },
  {
    title: "Regression Fundamentals",
    subtitle: "Predicting continuous numerical outcomes from labeled features",
    bullets: [
      "Models a continuous target variable y as a function of input features X.",
      "Linear Regression fits weights w and bias b to minimize squared residual errors.",
      "Polynomial features capture curved, non-linear relationships in tabular data.",
      "Regularized variants (Ridge L2, Lasso L1) shrink weights to prevent overfitting.",
    ],
  },
  {
    title: "Classification Fundamentals",
    subtitle: "Assigning observations into discrete categories with probability scores",
    bullets: [
      "Binary classification predicts one of two classes; multiclass handles 3+ categories.",
      "Logistic Regression passes linear scores through the sigmoid function σ(z) ∈ (0, 1).",
      "Decision boundaries separate feature space into class prediction regions.",
      "Threshold tuning trades off sensitivity (Recall) against specificity (Precision).",
    ],
  },
  {
    title: "Loss Functions",
    subtitle: "Measuring the discrepancy between model predictions and ground truth",
    bullets: [
      "Mean Squared Error (MSE): Penalizes large continuous residuals quadratically.",
      "Mean Absolute Error (MAE): Robust to extreme outliers in regression targets.",
      "Binary Cross-Entropy (Log Loss): Standard objective for probabilistic classifiers.",
      "Hinge Loss: Maximizes the margin between classes in Support Vector Machines.",
    ],
  },
  {
    title: "Gradient Descent",
    subtitle: "Iterative first-order optimization for minimizing training loss",
    bullets: [
      "Computes the gradient ∇L(w) pointing in the direction of steepest loss increase.",
      "Updates parameters opposite the gradient: w ← w − η · ∇L(w) with learning rate η.",
      "Mini-Batch SGD balances computation speed with stable convergence.",
      "Adaptive optimizers (Adam, RMSProp) scale per-parameter learning rates automatically.",
    ],
  },
  {
    title: "Summary & Key Takeaways",
    subtitle: "Recap of Supervised Learning principles and next steps",
    bullets: [
      "Use Regression for continuous targets and Classification for categorical outcomes.",
      "Pair each model family with an appropriate differentiable loss function.",
      "Tune learning rate and regularization using cross-validation on held-out folds.",
      "Next Up: Lecture 03 — Unsupervised Learning (Clustering & Dimensionality Reduction).",
    ],
  },
];

const lecture03Slides: SlidePage[] = [
  {
    title: "Unsupervised Learning",
    subtitle: "Lecture 03: Clustering, K-Means, PCA and Representation Learning",
    footer: defaultFooter,
  },
  {
    title: "Clustering Overview",
    subtitle: "Partitioning unlabeled datasets into homogeneous groups",
    bullets: [
      "Groups data points so intra-cluster similarity is high and inter-cluster similarity is low.",
      "Distance metrics: Euclidean, Manhattan, and Cosine similarity in normalized space.",
      "Approaches include partitioning (K-Means), hierarchical trees, and density-based (DBSCAN).",
      "Evaluated via Silhouette Score, Davies-Bouldin Index, and domain interpretability.",
    ],
  },
  {
    title: "K-Means Algorithm",
    subtitle: "Iterative centroid-based clustering for scalable segmentation",
    bullets: [
      "1. Initialize K cluster centroids using K-Means++ smart seeding.",
      "2. Assignment Step: Assign each point to its nearest centroid by Euclidean distance.",
      "3. Update Step: Recompute each centroid as the mean of its assigned points.",
      "4. Repeat until assignments converge; select K using the Elbow & Silhouette methods.",
    ],
  },
  {
    title: "Principal Component Analysis (PCA)",
    subtitle: "Linear dimensionality reduction via orthogonal variance projection",
    bullets: [
      "Finds orthogonal axes (principal components) that capture maximum data variance.",
      "Computed via eigendecomposition of the covariance matrix or Singular Value Decomposition.",
      "Retains top k components explaining 90–95% of variance while discarding noise.",
      "Speeds up downstream training and enables 2D/3D visualization of complex datasets.",
    ],
  },
  {
    title: "Summary & Practical Guidelines",
    subtitle: "Applying clustering and dimensionality reduction effectively",
    bullets: [
      "Always standardize numerical features (zero mean, unit variance) before K-Means or PCA.",
      "Combine PCA compression with clustering to avoid the curse of dimensionality.",
      "Validate discovered clusters with domain experts to turn segments into actions.",
      "Complete Practice Lab 03 to segment customer behavior on the sample dataset.",
    ],
  },
];

const mlBasicsPresentationSlides: SlidePage[] = [
  {
    title: "ML Basics",
    subtitle: "Executive Slide Deck — Core Concepts & Enterprise Adoption",
    footer: ["Presented by", "Dr. Ahmad Rahman", "September 2026"],
  },
  {
    title: "Agenda",
    subtitle: "Session roadmap and learning objectives",
    bullets: [
      "1. Why Machine Learning Matters for Modern Enterprises",
      "2. Demystifying AI, Machine Learning, and Deep Learning",
      "3. Core Learning Paradigms & High-Impact Use Cases",
      "4. Building a Data-First Culture & Implementation Roadmap",
    ],
  },
  {
    title: "What is ML?",
    subtitle: "From deterministic programming to pattern discovery",
    bullets: [
      "Traditional Software: Rules + Data → Answers (explicitly coded by engineers).",
      "Machine Learning: Data + Historical Answers → Learned Rules (models).",
      "Excels when rules are too complex to code by hand (vision, speech, fraud).",
      "Continuously adapts to changing user behavior and market dynamics.",
    ],
  },
  {
    title: "Types of ML",
    subtitle: "Matching business problems to the right learning paradigm",
    bullets: [
      "Supervised: Demand forecasting, churn prediction, and quality inspection.",
      "Unsupervised: Customer 360 segmentation, catalog tagging, and anomaly detection.",
      "Reinforcement: Dynamic pricing, supply-chain routing, and bidding optimization.",
      "Generative & Foundation Models: Document summarization and knowledge assistants.",
    ],
  },
  {
    title: "Applications",
    subtitle: "Delivering measurable ROI across business units",
    bullets: [
      "Customer Experience: 24/7 intelligent triage and personalized learning paths.",
      "Operations: Predictive maintenance reducing unplanned equipment downtime by 30%.",
      "Risk & Compliance: Automated AML/KYC screening and real-time fraud prevention.",
      "People Analytics: Skill-gap identification and tailored training recommendations.",
    ],
  },
];

const preprocessingSlides: SlidePage[] = [
  {
    title: "Preprocessing Guidelines",
    subtitle: "Standard Operating Procedure for Data Cleaning & Feature Preparation",
    footer: ["Prepared by", "Dr. Ahmad Rahman", "September 2026"],
  },
  {
    title: "Missing Values",
    subtitle: "Diagnosing and imputing incomplete records without data leakage",
    bullets: [
      "Inspect missingness patterns (MCAR, MAR, MNAR) across every column before dropping rows.",
      "Numerical features: Impute with median (skewed data) or mean (symmetric distributions).",
      "Categorical features: Impute with the most frequent category or an explicit 'Unknown' token.",
      "Fit imputers strictly on the training split and transform validation/test splits.",
    ],
  },
  {
    title: "Encoding",
    subtitle: "Converting categorical and text variables into numerical vectors",
    bullets: [
      "One-Hot Encoding: Creates binary indicator columns for nominal categories (e.g., city).",
      "Ordinal Encoding: Preserves natural rank order (e.g., Beginner < Intermediate < Advanced).",
      "Target / Frequency Encoding: Useful for high-cardinality features with cross-validation.",
      "Handle unseen categories gracefully during inference using `handle_unknown='ignore'`.",
    ],
  },
  {
    title: "Scaling",
    subtitle: "Normalizing feature magnitudes for distance- and gradient-based models",
    bullets: [
      "StandardScaler (Z-Score): Centers features to mean 0 and standard deviation 1.",
      "MinMaxScaler: Rescales values into a bounded [0, 1] interval.",
      "RobustScaler: Uses median and interquartile range (IQR) to resist outliers.",
      "Required for Linear Models, SVMs, KNN, K-Means, PCA, and Neural Networks.",
    ],
  },
  {
    title: "Checklist",
    subtitle: "Pre-modeling verification steps before training",
    bullets: [
      "Verify zero data leakage between training and validation/test preprocessing pipelines.",
      "Confirm all missing values are imputed and no NaN or infinite values remain.",
      "Check class balance and apply stratified splitting for classification targets.",
      "Wrap all transformations in a single `scikit-learn` Pipeline for reproducibility.",
    ],
  },
  {
    title: "Submission",
    subtitle: "Deliverables and grading criteria for the preprocessing assignment",
    bullets: [
      "Submit your completed `Assignment_Template.ipynb` with all cell outputs visible.",
      "Include summary statistics before and after imputation, encoding, and scaling.",
      "Document rationale for your chosen imputer and scaler in markdown cells.",
      "Upload before the deadline via the Course Assignments tab for automated grading.",
    ],
  },
];

export const mediaFiles: MediaFile[] = [
  { id: "lecture-01-ml-basics", name: "Lecture_01_ML_Basics.pdf", kind: "pdf", typeLabel: "PDF Document", size: "2.4 MB", pages: 24, course: mlCourse, uploadedBy: "Dr. Nusrat Jahan", uploadedOn: "Sep 15, 2026, 10:24 AM", pageTitles: lecture01Pages, slides: lecture01Slides },
  { id: "lecture-02-supervised-learning", name: "Lecture_02_Supervised_Learning.pdf", kind: "pdf", typeLabel: "PDF Document", size: "1.8 MB", pages: 18, course: mlCourse, uploadedBy: "Dr. Nusrat Jahan", uploadedOn: "Sep 16, 2026, 09:10 AM", pageTitles: lecture02Slides.map((s) => s.title), slides: lecture02Slides },
  { id: "lecture-03-unsupervised-learning", name: "Lecture_03_Unsupervised_Learning.pdf", kind: "pdf", typeLabel: "PDF Document", size: "2.1 MB", pages: 21, course: mlCourse, uploadedBy: "Dr. Nusrat Jahan", uploadedOn: "Sep 18, 2026, 11:45 AM", pageTitles: lecture03Slides.map((s) => s.title), slides: lecture03Slides },
  { id: "ml-basics-slides", name: "ML_Basics_Slides.pptx", kind: "slides", typeLabel: "PowerPoint Presentation", size: "4.3 MB", pages: 32, course: mlCourse, uploadedBy: "Dr. Ahmad Rahman", uploadedOn: "Sep 15, 2026, 08:02 AM", pageTitles: mlBasicsPresentationSlides.map((s) => s.title), slides: mlBasicsPresentationSlides },
  { id: "lecture-01-recording", name: "Lecture_01_Recording.mp4", kind: "video", typeLabel: "MP4 Video", size: "120 MB", duration: "45:12", course: mlCourse, uploadedBy: "Dr. Ahmad Rahman", uploadedOn: "Sep 15, 2026, 06:30 PM" },
  { id: "sample-dataset", name: "Sample_Dataset.csv", kind: "spreadsheet", typeLabel: "CSV File", size: "2.4 MB", course: mlCourse, uploadedBy: "Dr. Ahmad Rahman", uploadedOn: "Sep 14, 2026, 04:15 PM" },
  { id: "assignment-template", name: "Assignment_Template.ipynb", kind: "notebook", typeLabel: "Jupyter Notebook", size: "1.1 MB", course: mlCourse, uploadedBy: "Dr. Ahmad Rahman", uploadedOn: "Sep 14, 2026, 04:20 PM" },
  { id: "preprocessing-guidelines", name: "Preprocessing_Guidelines.pdf", kind: "pdf", typeLabel: "PDF Document", size: "850 KB", pages: 6, course: mlCourse, uploadedBy: "Dr. Ahmad Rahman", uploadedOn: "Sep 14, 2026, 04:22 PM", pageTitles: preprocessingSlides.map((s) => s.title), slides: preprocessingSlides },
];

export function getMediaFile(id: string) {
  return mediaFiles.find((file) => file.id === id);
}

export function getSlideForPage(file: MediaFile, page: number): SlidePage {
  const explicit = file.slides?.[page - 1];
  if (explicit) {
    return {
      ...explicit,
      footer: explicit.footer ?? ["Prepared by", file.uploadedBy || "Proshikhon Learning Team", "September 2026"],
    };
  }
  const baseTitle = file.pageTitles?.[page - 1] ?? `${file.pageTitles?.[0] ?? file.name} — Part ${page}`;
  return {
    title: baseTitle,
    subtitle: `${file.course.title} • Section ${page} of ${file.pages ?? 1}`,
    bullets: [
      `Core concepts and theoretical foundations for ${baseTitle}.`,
      "Step-by-step mathematical formulation and practical intuition.",
      "Worked examples, implementation considerations, and best practices.",
      "Key takeaways and review checkpoints for learners.",
    ],
    footer: ["Prepared by", file.uploadedBy || "Proshikhon Learning Team", "September 2026"],
  };
}

export const relatedFileIds = [
  "lecture-02-supervised-learning",
  "lecture-03-unsupervised-learning",
  "ml-basics-slides",
  "lecture-01-recording",
];
