export type CourseStatus = "Published" | "Draft" | "Review" | "Archived";
export type CourseFormat = "Self-Paced" | "Blended" | "Instructor-Led";
export type LessonType = "Video" | "Reading" | "Quiz" | "Live Session" | "Audio" | "Assignment";
export type ContentStatus = "Published" | "Draft";
export type CoverArt = "webdev" | "python" | "marketing" | "leadership" | "ai" | "communication" | "project" | "design" | "productivity" | "english" | "data" | "generic";

export interface StudioResource {
  id: string;
  name: string;
  kind: "PDF" | "Archive" | "Text" | "Document" | "Slides" | "Image" | "Video" | "Audio" | "Link" | "File";
  sizeBytes: number;
  addedAt: string;
  /** Uploaded file in the trainer file store (downloadable). */
  fileId?: string;
  url?: string;
}

export interface MediaInfo {
  fileName: string;
  sizeBytes: number;
  format: string;
  durationSec: number;
  resolution?: string;
  bitrate?: string;
  fileId?: string;
  processing: "Complete" | "Processing";
}

export interface StudioLesson {
  id: string;
  title: string;
  type: LessonType;
  durationMin: number;
  status: ContentStatus;
  description: string;
  content: string;
  objectives: string[];
  completionMode: "viewed" | "quiz" | "assignment" | "manual";
  resources: StudioResource[];
  media?: MediaInfo;
  chapters: { id: string; time: string; title: string }[];
  captions: { id: string; language: string; fileName: string }[];
  transcript: { time: string; text: string }[];
  allowDownloads: boolean;
  discussion: boolean;
  tags: string[];
  level: string;
}

export interface StudioModule {
  id: string;
  title: string;
  description: string;
  durationMin: number;
  visibility: ContentStatus;
  outcomes: string[];
  completion: { mode: "all" | "count" | "quiz" | "required"; count: number; score: number };
  lessons: StudioLesson[];
  resources: StudioResource[];
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  date: string;
  pinned: boolean;
}

export interface CourseDeadline {
  id: string;
  title: string;
  note: string;
  due: string;
  done: boolean;
  count?: number;
  href?: string;
}

export interface StudioCourse {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  overview?: string;
  category: string;
  format: CourseFormat;
  level: string;
  language: string;
  status: CourseStatus;
  enrolled: number;
  completionRate: number;
  rating: number;
  reviews: number;
  createdAt: string;
  updatedAt: string;
  tags: string[];
  objectives: string[];
  targetAudience: string;
  prerequisites: string;
  certification: boolean;
  visibility: "Private (Only you can see)" | "Organization" | "Public";
  completionRule: string;
  coInstructors: string[];
  cover: CoverArt;
  thumbnailFileId?: string;
  pricing: { type: "Free" | "Paid"; price: number; access: "Lifetime" | "Limited"; enrollment: "Open" | "Approval" };
  wizardStep: number;
  estimatedMin?: number;
  promoVideo?: { name: string; size: number; fileId?: string };
  modules: StudioModule[];
  announcements: Announcement[];
  deadlines: CourseDeadline[];
}

export interface RubricItem {
  id: string;
  criterion: string;
  description: string;
  max: number;
}

export interface StudioAssignment {
  id: string;
  courseId: string;
  title: string;
  description: string;
  dueDate: string;
  dueTime: string;
  totalMarks: number;
  type: "Individual" | "Group";
  instructions: string;
  settings: { late: boolean; visible: boolean; plagiarism: boolean; multiple: boolean };
  rubric: RubricItem[];
  resources: StudioResource[];
  status: "Published" | "Draft";
  createdAt: string;
  gradingCompleted: boolean;
}

export type SubmissionStatus = "Pending" | "Graded" | "Late" | "Revision";

export interface StudioSubmission {
  id: string;
  assignmentId: string;
  learnerName: string;
  email: string;
  submittedAt: string;
  fileName: string;
  sizeBytes: number;
  note: string;
  liveLink?: string;
  status: SubmissionStatus;
  wasLate: boolean;
  marks: number | null;
  feedback: string;
  rubricScores: Record<string, { score: number | null; feedback: string }>;
  draft: boolean;
  attempts: number;
  comments: { id: string; author: string; body: string; at: string }[];
  history: { at: string; text: string }[];
}

export type QuestionType = "MCQ" | "Multiple Select" | "True/False" | "Short Answer" | "Essay";
export type Difficulty = "Easy" | "Medium" | "Hard";
export type QuestionStatus = "Approved" | "Draft" | "In Review" | "Archived";

export interface StudioQuestion {
  id: string;
  title: string;
  text: string;
  type: QuestionType;
  options: string[];
  correct: number[];
  explanation: string;
  notes: string;
  topic: string;
  difficulty: Difficulty;
  tags: string[];
  status: QuestionStatus;
  usage: number;
  public: boolean;
  randomize: boolean;
  inBank: boolean;
  createdAt: string;
  updatedAt: string;
  lastUsedAt?: string;
  stats: { correctRate: number; avgTime: number; attempts: number };
  history: { at: string; text: string; icon: "approved" | "edited" | "duplicated" | "imported" | "created" }[];
}

export interface ExamSection {
  id: string;
  title: string;
  items: { questionId: string; marks: number }[];
}

export interface StudioExam {
  id: string;
  courseId: string;
  title: string;
  instructions: string;
  durationMin: number;
  totalMarks: number;
  passing: number;
  attempts: number;
  availableFrom: string;
  availableUntil: string;
  status: "Draft" | "Published";
  settings: { randomizeQuestions: boolean; randomizeOptions: boolean; oneAtATime: boolean; autoSubmit: boolean; shuffleSections: boolean; showResult: boolean };
  sections: ExamSection[];
  createdAt: string;
}

export interface ExamAttempt {
  id: string;
  examId: string;
  learnerName: string;
  email: string;
  attempt: number;
  submittedAt: string;
  autoScore: number;
  manual: "None" | "Pending" | "Graded";
  finalScore: number | null;
  manualItems: { questionId: string; prompt: string; type: QuestionType; max: number; score: number | null }[];
  feedback: string;
}

export interface LiveSession {
  id: string;
  courseId: string;
  title: string;
  description: string;
  date: string;
  start: string;
  end: string;
  kind: "Live Online" | "Webinar";
  platform: string;
  status: "Upcoming" | "Completed" | "Cancelled";
  registered: number;
  attended: number;
  avgWatchMin: number;
  chatMessages: number;
  questions: number;
  rating: number;
  responses: number;
  ratingDist: number[];
  devices: { desktop: number; mobile: number; tablet: number; others: number };
  moments: { title: string; time: string; messages: number }[];
  feedback: { name: string; rating: number; text: string; ago: string }[];
  timeline: { t: string; attendees: number; chat: number }[];
  recordingFileId?: string;
}

export interface IssuedCertificate {
  id: string;
  learnerName: string;
  email: string;
  courseTitle: string;
  issueDate: string;
  status: "Issued" | "Revoked";
}

export interface CertificateTemplate {
  id: string;
  name: string;
  title: string;
  message: string;
  accent: "blue" | "gold" | "green" | "purple";
  signatory: string;
  createdAt: string;
}

export interface CertificateRequest {
  id: string;
  learnerName: string;
  email: string;
  courseTitle: string;
  requestedAt: string;
  status: "Pending" | "Approved" | "Rejected";
}

export interface MediaItem {
  id: string;
  name: string;
  kind: "Video" | "Audio" | "PDF" | "Image" | "Archive" | "Document";
  sizeBytes: number;
  uploadedAt: string;
  courseId?: string;
  fileId?: string;
  status: "Ready" | "Processing";
}

export interface ActivityEntry {
  id: string;
  at: string;
  who: string;
  text: string;
  scope: string;
}

export interface StudioLearner {
  id: string;
  name: string;
  email: string;
  courseId: string;
  progress: number;
  lastActive: string;
  status: "Active" | "Completed" | "At Risk" | "Not Started";
}

export interface StudioReview {
  id: string;
  courseId: string;
  learnerName: string;
  rating: number;
  text: string;
  at: string;
  reply?: { body: string; at: string };
}

export interface ConversationMessage {
  id: string;
  from: "me" | "them";
  body: string;
  at: string;
  attachment?: { name: string; size: number; fileId?: string };
}

export interface StudioConversation {
  id: string;
  learnerName: string;
  email: string;
  courseTitle: string;
  unread: number;
  starred: boolean;
  archived: boolean;
  messages: ConversationMessage[];
}

export interface StudioNotification {
  id: string;
  title: string;
  body: string;
  at: string;
  read: boolean;
  href: string;
  kind: "submission" | "review" | "session" | "enrollment" | "message" | "system";
}

export interface StudioData {
  courses: StudioCourse[];
  assignments: StudioAssignment[];
  submissions: StudioSubmission[];
  questions: StudioQuestion[];
  exams: StudioExam[];
  attempts: ExamAttempt[];
  sessions: LiveSession[];
  certificates: IssuedCertificate[];
  templates: CertificateTemplate[];
  requests: CertificateRequest[];
  media: MediaItem[];
  activity: ActivityEntry[];
  learners: StudioLearner[];
  reviews: StudioReview[];
  conversations: StudioConversation[];
  notifications: StudioNotification[];
}

export type StudioKind = keyof StudioData;
