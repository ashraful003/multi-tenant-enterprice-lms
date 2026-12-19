import 'package:proshikhon/domain/entities/course.dart';
import 'package:proshikhon/domain/entities/lesson.dart';

class CourseSeed {
  const CourseSeed({
    required this.id,
    required this.title,
    required this.subtitle,
    required this.description,
    required this.instructor,
    required this.instructorTitle,
    required this.categoryId,
    required this.image,
    required this.difficulty,
    required this.rating,
    required this.ratingCount,
    required this.learners,
    required this.daysAgo,
    required this.outcomes,
    required this.audience,
    required this.tags,
    required this.sections,
    required this.quiz,
    this.featured = false,
    this.popular = false,
  });

  final String id;
  final String title;
  final String subtitle;
  final String description;
  final String instructor;
  final String instructorTitle;
  final String categoryId;
  final String image;
  final Difficulty difficulty;
  final double rating;
  final int ratingCount;
  final int learners;
  final int daysAgo;
  final List<String> outcomes;
  final List<String> audience;
  final List<String> tags;
  final List<SectionSeed> sections;
  final List<QuestionSeed> quiz;
  final bool featured;
  final bool popular;
}

class SectionSeed {
  const SectionSeed(this.title, this.lessons);
  final String title;
  final List<LessonSeed> lessons;
}

class LessonSeed {
  const LessonSeed(
    this.title,
    this.summary,
    this.seconds, {
    this.type = LessonType.video,
  });
  final String title;
  final String summary;
  final int seconds;
  final LessonType type;
}

class QuestionSeed {
  const QuestionSeed(this.question, this.options, this.answer, this.why);
  final String question;
  final List<String> options;
  final int answer;
  final String why;
}

const _r = LessonType.reading;

const List<CourseSeed> catalogSeed = [
  // 1. Web Development Fundamentals
  CourseSeed(
    id: 'web-development-fundamentals',
    title: 'Web Development Fundamentals',
    subtitle: 'HTML5, CSS3, Modern JavaScript ES6+, Responsive Design & DOM APIs',
    description:
        'Master the essentials of the modern web platform from layout algorithms to asynchronous JavaScript and responsive interfaces.',
    instructor: 'Ahmad Rahman',
    instructorTitle: 'Lead Web Architect, Dhaka',
    categoryId: 'web_dev',
    image: 'web_dev',
    difficulty: Difficulty.beginner,
    rating: 4.9,
    ratingCount: 42,
    learners: 215,
    daysAgo: 10,
    featured: true,
    popular: true,
    outcomes: [
      'Build semantic and accessible HTML5 documents',
      'Create responsive layouts using Flexbox and CSS Grid',
      'Master asynchronous JavaScript (Promises, Async/Await, Fetch API)',
      'Debug and profile web performance in Chrome DevTools',
    ],
    audience: ['Frontend developers', 'Full-stack engineers', 'Web apprentices'],
    tags: ['html5', 'css3', 'javascript', 'responsive', 'webdev'],
    sections: [
      SectionSeed('Semantic HTML5 & Document Structure', [
        LessonSeed('Introduction to HTML5 & Document Hierarchy', 'Understanding DOM trees, head, and semantic sections.', 1200),
        LessonSeed('Accessible Forms & Client-Side Validation', 'Building user-friendly forms with HTML5 constraints.', 900, type: _r),
      ]),
      SectionSeed('Modern CSS3 Layouts & Responsive Design', [
        LessonSeed('Mastering Flexbox & Alignment', '1D Layouts for navigation bars, cards, and toolbars.', 1500),
        LessonSeed('CSS Grid Architecture for Web Apps', '2D Layouts, grid areas, and template columns.', 1600),
      ]),
    ],
    quiz: [
      QuestionSeed(
        'Which HTML5 element represents the primary content of a document?',
        ['<section>', '<main>', '<article>', '<content>'],
        1,
        '<main> represents the dominant content of the <body> of a document.',
      ),
      QuestionSeed(
        'What is the default flex-direction in CSS Flexbox?',
        ['column', 'row', 'row-reverse', 'initial'],
        1,
        'CSS Flexbox default flex-direction is row along the inline axis.',
      ),
    ],
  ),

  // 2. Programming with Python for Enterprise
  CourseSeed(
    id: 'programming-with-python-enterprise',
    title: 'Programming with Python for Enterprise',
    subtitle: 'Core Syntax, Object-Oriented Design, Automation, and Testing',
    description:
        'Production-ready Python development for enterprise software engineering, data workflows, and backend microservices.',
    instructor: 'Tanvir Hasan',
    instructorTitle: 'Senior Python Engineer, Dhaka',
    categoryId: 'programming',
    image: 'python',
    difficulty: Difficulty.intermediate,
    rating: 4.8,
    ratingCount: 58,
    learners: 340,
    daysAgo: 15,
    featured: true,
    popular: true,
    outcomes: [
      'Master Pythonic data structures & comprehensions',
      'Design OOP class hierarchies and context managers',
      'Automate file and network operations with robust exception handling',
      'Write comprehensive unit tests with pytest',
    ],
    audience: ['Python developers', 'Backend engineers', 'Automation specialists'],
    tags: ['python', 'oop', 'testing', 'enterprise'],
    sections: [
      SectionSeed('Python Essentials & Data Structures', [
        LessonSeed('Pythonic Syntax & Built-in Collections', 'Comprehensions, unpacking, and slicing.', 1100),
        LessonSeed('Advanced Dict & Set Operations', 'Hash tables, set theory, and memoization in Python.', 950, type: _r),
      ]),
      SectionSeed('OOP & Error Handling', [
        LessonSeed('Class Design & Polymorphism', 'Encapsulation and custom context managers.', 1400),
        LessonSeed('Enterprise Exception Hierarchy & Logging', 'Graceful failure modes and pino/logging integration.', 1050),
      ]),
    ],
    quiz: [
      QuestionSeed(
        'Which Python collection guarantees unique elements and O(1) average lookup?',
        ['list', 'tuple', 'set', 'dict_keys'],
        2,
        'Sets use hash tables underneath to guarantee uniqueness and O(1) membership tests.',
      ),
    ],
  ),

  // 3. Enterprise Artificial Intelligence & Machine Learning
  CourseSeed(
    id: 'enterprise-ai-ml',
    title: 'Enterprise Artificial Intelligence & Machine Learning',
    subtitle: 'Supervised Learning, Neural Networks, Large Language Models & Prompt Engineering',
    description:
        'Comprehensive enterprise AI from data preprocessing, Scikit-learn, and neural architectures to LLM integration and evaluation.',
    instructor: 'Ahmad Rahman',
    instructorTitle: 'Lead AI Researcher, Dhaka',
    categoryId: 'database',
    image: 'ai_ml',
    difficulty: Difficulty.advanced,
    rating: 4.9,
    ratingCount: 89,
    learners: 512,
    daysAgo: 20,
    featured: true,
    popular: true,
    outcomes: [
      'Train and evaluate supervised classification models',
      'Implement convolutional and transformer neural networks',
      'Deploy fine-tuned LLMs with RAG architecture',
      'Monitor model drift and bias in enterprise production pipelines',
    ],
    audience: ['Data scientists', 'AI engineers', 'Technical product managers'],
    tags: ['ai', 'machine-learning', 'llm', 'rag', 'data-science'],
    sections: [
      SectionSeed('Foundations of Machine Learning', [
        LessonSeed('Supervised Learning Workflow', 'Data prep, model selection, and cross-validation.', 1600),
        LessonSeed('Gradient Descent & Loss Functions', 'Mathematical foundations of optimization.', 1300, type: _r),
      ]),
      SectionSeed('Deep Learning & Generative AI', [
        LessonSeed('Transformers and Attention Mechanisms', 'Self-attention, encoders, and decoders.', 1800),
        LessonSeed('Retrieval Augmented Generation (RAG)', 'Vector embeddings, chunking, and similarity search.', 1500),
      ]),
    ],
    quiz: [
      QuestionSeed(
        'What does RAG stand for in modern LLM architecture?',
        ['Recurrent Attention Generation', 'Retrieval-Augmented Generation', 'Rapid Adaptive Gradient', 'Recursive Auto-encoder Graph'],
        1,
        'RAG stands for Retrieval-Augmented Generation, combining external knowledge retrieval with LLM synthesis.',
      ),
    ],
  ),

  // 4. Cloud Architecture & DevOps with AWS & Docker
  CourseSeed(
    id: 'cloud-architecture-devops',
    title: 'Cloud Architecture & DevOps with AWS & Docker',
    subtitle: 'Containerization, CI/CD Pipelines, Microservices, and Cloud Security',
    description:
        'Build, package, and deploy scalable cloud-native architectures on AWS using Docker, ECS, Terraform, and automated GitHub Actions.',
    instructor: 'Farhan Kabir',
    instructorTitle: 'Principal Cloud Architect',
    categoryId: 'cloud',
    image: 'cloud',
    difficulty: Difficulty.intermediate,
    rating: 4.9,
    ratingCount: 76,
    learners: 430,
    daysAgo: 25,
    featured: true,
    popular: true,
    outcomes: [
      'Design multi-stage Docker builds with minimal attack surfaces',
      'Orchestrate microservices with AWS ECS and RDS',
      'Implement zero-downtime blue/green deployment pipelines',
      'Apply cloud security policies and IAM least-privilege access',
    ],
    audience: ['DevOps engineers', 'Cloud architects', 'Backend engineers'],
    tags: ['aws', 'docker', 'devops', 'cicd', 'cloud'],
    sections: [
      SectionSeed('Docker & Containerization Mastery', [
        LessonSeed('Creating Production Dockerfiles', 'Layer caching, security, and minimal base images.', 1400),
        LessonSeed('Docker Compose for Multi-Container Systems', 'Networking, volumes, and environment injection.', 1200),
      ]),
      SectionSeed('CI/CD and Cloud Infrastructure', [
        LessonSeed('GitHub Actions Pipeline Engineering', 'Automated testing, linting, and registry publishing.', 1500),
        LessonSeed('AWS IAM & Least Privilege Architecture', 'Role-based policies and credential rotation.', 1100, type: _r),
      ]),
    ],
    quiz: [
      QuestionSeed(
        'What is the primary benefit of multi-stage Docker builds?',
        ['Faster download speed only', 'Significantly smaller final image size and reduced attack surface', 'Automatic container restart', 'Direct access to host kernel'],
        1,
        'Multi-stage builds leave compiler toolchains behind, yielding lean, secure production container images.',
      ),
    ],
  ),

  // 5. Modern UI/UX Design & Design Systems
  CourseSeed(
    id: 'modern-ui-ux-design',
    title: 'Modern UI/UX Design & Design Systems',
    subtitle: 'User Research, Figma Prototyping, Usability Testing, and Accessible Interfaces',
    description:
        'Create intuitive, accessible, and delight-driven product experiences with structured Figma design systems, tokens, and WCAG standards.',
    instructor: 'Nusrat Jahan',
    instructorTitle: 'Lead Product Designer',
    categoryId: 'uiux',
    image: 'uiux',
    difficulty: Difficulty.beginner,
    rating: 4.9,
    ratingCount: 64,
    learners: 380,
    daysAgo: 12,
    featured: true,
    popular: true,
    outcomes: [
      'Conduct empirical user research and card sorting studies',
      'Build cohesive design token systems in Figma with auto-layout',
      'Prototype interactive micro-animations and user journeys',
      'Validate accessibility compliance against WCAG 2.2 AA standards',
    ],
    audience: ['Product designers', 'UI/UX practitioners', 'Frontend developers'],
    tags: ['uiux', 'figma', 'design-systems', 'accessibility'],
    sections: [
      SectionSeed('Design Thinking & Information Architecture', [
        LessonSeed('Foundations of Information Hierarchy', 'Guiding user attention through visual weight.', 1000),
        LessonSeed('Affordances and Signifiers in Digital Interfaces', 'Psychological cues in UI components.', 850, type: _r),
      ]),
      SectionSeed('Figma Systems & Accessible Components', [
        LessonSeed('Mastering Auto-Layout & Component Sets', 'Responsive frames, variants, and component properties.', 1500),
        LessonSeed('WCAG 2.2 AA Color Contrast Auditing', 'Ratios, states, and screen reader affordances.', 900, type: _r),
      ]),
    ],
    quiz: [
      QuestionSeed(
        'What is the minimum contrast ratio required by WCAG 2.2 AA for normal body text?',
        ['3:1', '4.5:1', '7:1', '2:1'],
        1,
        'WCAG AA requires at least 4.5:1 contrast for normal text and 3:1 for large text.',
      ),
    ],
  ),

  // 6. Cybersecurity & Data Privacy Compliance
  CourseSeed(
    id: 'cybersecurity-data-privacy',
    title: 'Cybersecurity & Data Privacy Compliance',
    subtitle: 'Threat Modeling, Network Defense, OWASP Top 10, and GDPR Compliance',
    description:
        'Enterprise cybersecurity defense covering attack vectors, vulnerability mitigation, secure authentication, and data compliance.',
    instructor: 'Arif Chowdhury',
    instructorTitle: 'Information Security Officer',
    categoryId: 'security',
    image: 'security',
    difficulty: Difficulty.advanced,
    rating: 4.8,
    ratingCount: 52,
    learners: 290,
    daysAgo: 18,
    featured: true,
    popular: true,
    outcomes: [
      'Identify and remediate OWASP Top 10 web vulnerabilities',
      'Implement cryptographic safeguards for sensitive data at rest and in transit',
      'Establish incident response procedures and threat modeling frameworks',
      'Audit compliance requirements across GDPR, ISO 27001, and SOC2',
    ],
    audience: ['Security engineers', 'System administrators', 'Compliance officers'],
    tags: ['cybersecurity', 'owasp', 'gdpr', 'infosec', 'encryption'],
    sections: [
      SectionSeed('Web Application Security & OWASP Top 10', [
        LessonSeed('Preventing Injection & SQL Attacks', 'Parameterized queries and input sanitization.', 1300),
        LessonSeed('Cross-Site Scripting (XSS) & Content Security Policy', 'Sanitizing outputs and enforcing CSP headers.', 1200),
      ]),
      SectionSeed('Identity, Access & Cryptography', [
        LessonSeed('Modern Authentication: OAuth 2.1 & JWT Rotation', 'Refresh token family rotation and revocation.', 1400),
        LessonSeed('Data Privacy Engineering under GDPR', 'Right to erasure, data minimization, and encryption.', 1000, type: _r),
      ]),
    ],
    quiz: [
      QuestionSeed(
        'Which technique reliably prevents SQL injection vulnerabilities?',
        ['String concatenation', 'Parameterized prepared statements', 'Regex stripping of words', 'Client-side HTML validation'],
        1,
        'Parameterized prepared statements ensure input is treated strictly as data, never executable SQL.',
      ),
    ],
  ),

  // 7. Strategic Leadership & Executive Decision Making
  CourseSeed(
    id: 'strategic-leadership-decision-making',
    title: 'Strategic Leadership & Executive Decision Making',
    subtitle: 'High-Performance Teams, Strategic Alignment, Change Management & Coaching',
    description:
        'Develop executive presence, lead organizational transformation, build psychological safety, and make high-stakes data-informed decisions.',
    instructor: 'Ahmad Rahman',
    instructorTitle: 'Executive Leadership Coach',
    categoryId: 'career',
    image: 'leadership',
    difficulty: Difficulty.advanced,
    rating: 4.9,
    ratingCount: 38,
    learners: 195,
    daysAgo: 30,
    featured: false,
    popular: true,
    outcomes: [
      'Foster psychological safety and high-trust team cultures',
      'Formulate and communicate cross-functional strategic OKRs',
      'Navigate organizational change management with minimal friction',
      'Execute rigorous decision frameworks under ambiguous conditions',
    ],
    audience: ['Engineering managers', 'Directors', 'Executive leaders'],
    tags: ['leadership', 'strategy', 'management', 'coaching'],
    sections: [
      SectionSeed('Foundations of Executive Leadership', [
        LessonSeed('Building Psychological Safety', 'Unlocking innovation and candid feedback.', 1100),
        LessonSeed('The Situational Leadership Model', 'Directing, coaching, supporting, and delegating.', 950, type: _r),
      ]),
      SectionSeed('Strategic Execution & Alignment', [
        LessonSeed('Formulating Measurable OKRs', 'Connecting daily sprint execution to quarterly vision.', 1250),
        LessonSeed('Crisis Decision Making & Risk Registers', 'Structured trade-off analysis under uncertainty.', 1150),
      ]),
    ],
    quiz: [
      QuestionSeed(
        'According to Google Project Aristotle, what is the single most critical factor in high-performing teams?',
        ['Raw individual IQ', 'Psychological safety', 'Colocated office seating', 'Seniority of team lead'],
        1,
        'Psychological safety allows members to take risks and voice concerns without fear of retribution.',
      ),
    ],
  ),

  // 8. Agile Project Management & Scrum Mastery
  CourseSeed(
    id: 'agile-project-management-scrum',
    title: 'Agile Project Management & Scrum Mastery',
    subtitle: 'Sprint Planning, Kanban, Backlog Grooming, Jira Workflows & Retrospectives',
    description:
        'Master agile product delivery with Scrum ceremonies, velocity metrics, continuous iteration, and stakeholder expectation alignment.',
    instructor: 'Nusrat Jahan',
    instructorTitle: 'Agile Coach & Scrum Practitioner',
    categoryId: 'career',
    image: 'leadership',
    difficulty: Difficulty.intermediate,
    rating: 4.8,
    ratingCount: 47,
    learners: 310,
    daysAgo: 22,
    featured: false,
    popular: true,
    outcomes: [
      'Facilitate effective Scrum events (Sprint Planning, Daily Scrum, Retrospectives)',
      'Prioritize product backlogs using WSJF and Value vs Effort matrix',
      'Measure sprint burndown, team velocity, and cycle time metrics',
      'Manage cross-team dependencies and risk registers',
    ],
    audience: ['Scrum Masters', 'Agile project managers', 'Product owners'],
    tags: ['agile', 'scrum', 'kanban', 'jira', 'project-management'],
    sections: [
      SectionSeed('The Scrum Framework & Artifacts', [
        LessonSeed('Scrum Roles & Accountabilities', 'Product Owner, Scrum Master, and Developers.', 1050),
        LessonSeed('Effective Backlog Refinement', 'Story estimation, Acceptance Criteria, and INVEST.', 950, type: _r),
      ]),
      SectionSeed('Continuous Improvement & Delivery', [
        LessonSeed('Facilitating High-Impact Retrospectives', 'Actionable continuous improvement experiments.', 1150),
        LessonSeed('Kanban Principles: WIP Limits & Flow', 'Optimizing lead time and eliminating bottlenecks.', 1000),
      ]),
    ],
    quiz: [
      QuestionSeed(
        'In Scrum, who is exclusively accountable for maximizing the value of the product?',
        ['Scrum Master', 'Product Owner', 'Development Team Lead', 'Project Manager'],
        1,
        'The Product Owner is explicitly accountable for maximizing product value and managing the Product Backlog.',
      ),
    ],
  ),

  // 9. Data Structures, Algorithms & Problem Solving
  CourseSeed(
    id: 'data-structures-algorithms',
    title: 'Data Structures, Algorithms & Problem Solving',
    subtitle: 'Arrays, Hash Tables, Trees, Graphs, Dynamic Programming & Big-O Optimization',
    description:
        'The definitive algorithmic foundations course: asymptotic analysis, non-linear structures, graph traversal, and dynamic programming.',
    instructor: 'Tanvir Hasan',
    instructorTitle: 'Competitive Programming Coach',
    categoryId: 'programming',
    image: 'python',
    difficulty: Difficulty.advanced,
    rating: 4.9,
    ratingCount: 95,
    learners: 620,
    daysAgo: 35,
    featured: true,
    popular: true,
    outcomes: [
      'Calculate asymptotic time and space complexities with Big-O notation',
      'Implement balanced binary search trees and heap structures',
      'Execute graph search algorithms (BFS, DFS, Dijkstra, TopoSort)',
      'Formulate dynamic programming recurrence relations for optimization problems',
    ],
    audience: ['Software engineers', 'CS students', 'Technical interview candidates'],
    tags: ['algorithms', 'data-structures', 'dsa', 'graphs', 'optimization'],
    sections: [
      SectionSeed('Big-O Analysis & Linear Structures', [
        LessonSeed('Understanding Asymptotic Time Complexity', 'Best, average, and worst-case performance.', 1300),
        LessonSeed('Arrays vs Linked Lists in Cache Memory', 'Cache locality and performance implications.', 1100, type: _r),
      ]),
      SectionSeed('Non-Linear Structures & Graphs', [
        LessonSeed('Binary Search Trees and AVL Balancing', 'Logarithmic lookups, insertions, and deletions.', 1400),
        LessonSeed('Graph Traversals: BFS, DFS and Shortest Path', 'Breadth-first exploration and Dijkstra algorithm.', 1600),
      ]),
    ],
    quiz: [
      QuestionSeed(
        'What is the average time complexity for searching an element in a Hash Table?',
        ['O(n)', 'O(log n)', 'O(1)', 'O(n log n)'],
        2,
        'Hash tables provide O(1) expected constant time lookup with good hash distribution.',
      ),
    ],
  ),

  // 10. Cross-Platform Mobile App Development with Flutter
  CourseSeed(
    id: 'mobile-app-dev-flutter',
    title: 'Cross-Platform Mobile App Development with Flutter',
    subtitle: 'Dart, Riverpod State Management, Clean Architecture, REST APIs & Offline Storage',
    description:
        'Architect and ship enterprise-grade iOS and Android applications with Flutter, Riverpod, Clean Architecture, Hive, and REST API integration.',
    instructor: 'Ashraful Islam',
    instructorTitle: 'Senior Flutter Specialist, Dhaka',
    categoryId: 'mobile_dev',
    image: 'flutter',
    difficulty: Difficulty.intermediate,
    rating: 4.9,
    ratingCount: 112,
    learners: 780,
    daysAgo: 8,
    featured: true,
    popular: true,
    outcomes: [
      'Architect apps using Clean Architecture (Domain, Data, Presentation)',
      'Manage complex state reactively with Flutter Riverpod',
      'Integrate authenticated REST APIs with offline Hive caching',
      'Generate and print official credential certificates directly on device',
    ],
    audience: ['Mobile engineers', 'Flutter developers', 'Frontend engineers expanding to mobile'],
    tags: ['flutter', 'dart', 'riverpod', 'hive', 'mobile-dev'],
    sections: [
      SectionSeed('Flutter UI Composition & Widget Tree', [
        LessonSeed('Widget Architecture & Composition', 'Building responsive screen layouts.', 1350),
        LessonSeed('Stateful vs Stateless and Element Lifecycle', 'Rendering cycles and reconciliation in Flutter.', 1100, type: _r),
      ]),
      SectionSeed('State Management & Clean Architecture', [
        LessonSeed('Riverpod 2.x State Management', 'Providers, Notifiers, and AsyncValue handling.', 1600),
        LessonSeed('Offline Hive Database & REST Synchronization', 'Resilient local-first caching patterns.', 1450),
      ]),
    ],
    quiz: [
      QuestionSeed(
        'Which Riverpod class is specifically designed to handle asynchronous states (data, loading, error)?',
        ['StateProvider', 'AsyncValue', 'FutureNotifier', 'ChangeNotifier'],
        1,
        'AsyncValue<T> represents pattern-matchable states for asynchronous operations: data, loading, and error.',
      ),
    ],
  ),
];
