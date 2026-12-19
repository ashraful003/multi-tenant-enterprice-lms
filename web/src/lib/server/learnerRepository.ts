import "server-only";
import { getDb } from "./db";
import { saveFileSubmission, readSubmittedFileById } from "./submissionRepository";
import { instructorReply, onEnroll, onProgress, onReview, setSubmissionNote } from "./bridge";
import { demoUsers } from "@/lib/session";
import { getSession } from "./authSession";
import { allCourses, allLessons, enrolledCourseIds, findQuiz, getCourse, recommendedCourses, registerDynamicCourses, type Course, type Instructor, type Module, type Assignment, type Quiz, type QuizQuestion } from "@/lib/learner/catalog";
import { learnerNotifications, notificationPrefs, type NotificationPrefKey } from "@/lib/learner/content";
import type { CompletionEvent, LearnerSnapshot, QuizAttemptSummary, SubmissionSummary } from "@/lib/learner/progress";
import type { StudioAssignment, StudioCourse, StudioExam, StudioQuestion } from "@/lib/studio/types";

/** The signed-in learner, or null when the visitor isn't signed in as a Learner. */
export function currentLearner(): { email: string; name: string } | null {
  // identity comes only from the verified session — never from editable cookies
  const session = getSession();
  if (!session || session.role !== "learner" || session.mustChangePassword) return null;
  const email = session.email;
  const row = getDb().prepare("SELECT full_name FROM users WHERE email = ?").get(email) as { full_name: string } | undefined;
  return { email, name: row?.full_name ?? demoUsers.learner.name };
}

const DAY = 86_400_000;

/** Starting progress for the built-in demo learner so every screen has realistic data. Runs once per account. */
export function ensureSeed(email: string) {
  const db = getDb();
  if (email !== demoUsers.learner.email) return;
  if (db.prepare("SELECT 1 FROM learner_seed WHERE email = ?").get(email)) return;

  const plan: Record<string, (moduleIndex: number, lessonIndex: number) => boolean> = {
    "programming-with-python": (m, l) => m < 2 || (m === 2 && l < 2),
    "web-development-fundamentals": (m) => m === 0,
    "ui-ux-design-principles": (m) => m < 3,
    "artificial-intelligence-basics": () => true,
    "introduction-to-web-design": () => true,
    "data-structures-and-algorithms": (m, l) => m === 0 || (m === 1 && l < 3),
  };
  const insertLesson = db.prepare("INSERT OR IGNORE INTO lesson_progress (email, course_id, lesson_id, completed_at) VALUES (?, ?, ?, ?)");
  const now = Date.now();
  let n = 0;
  for (const [courseId, done] of Object.entries(plan)) {
    const course = getCourse(courseId)!;
    course.modules.forEach((mod, m) =>
      mod.lessons.forEach((lesson, l) => {
        if (!done(m, l)) return;
        // Spread completions over the last 12 days so the streak and weekly activity are realistic.
        const at = new Date(now - (11 - (n++ % 12)) * DAY - (n % 5) * 3_600_000);
        insertLesson.run(email, courseId, lesson.id, at.toISOString().replace("T", " ").slice(0, 19));
      }),
    );
  }

  const web = getCourse("web-development-fundamentals")!;
  for (const quizId of ["web-1-6-quiz", "web-m1-quiz"]) {
    const found = findQuiz(web, quizId)!;
    const answers = found.quiz.questions.map((q, i) => (i === 6 ? (q.answer + 1) % q.options.length : q.answer));
    insertAttempt(email, web.id, quizId, answers, [], quizId === "web-1-6-quiz" ? 252 : 505, new Date(now - 6 * DAY).toISOString());
  }
  db.prepare("INSERT INTO learner_seed (email) VALUES (?)").run(email);
}

function insertAttempt(email: string, courseId: string, quizId: string, answers: (number | null)[], flagged: number[], timeTaken: number, submittedAt: string) {
  const course = getEnrichedCourse(courseId) ?? getCourse(courseId);
  const found = course ? findQuiz(course, quizId) : undefined;
  const quiz = found?.quiz;
  const total = quiz?.questions?.length || (Array.isArray(answers) ? answers.length : 1) || 1;
  const correct = quiz ? quiz.questions.filter((q, i) => answers[i] === q.answer).length : 0;
  const percent = Math.round((correct / total) * 100);
  const passingPercent = quiz?.passingPercent ?? 70;
  return getDb()
    .prepare(
      `INSERT INTO learner_quiz_attempts (email, course_id, quiz_id, answers, flagged, correct, total, percent, passed, time_taken, submitted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(email, courseId, quizId, JSON.stringify(answers), JSON.stringify(flagged), correct, total, percent, percent >= passingPercent ? 1 : 0, timeTaken, submittedAt);
}

function parseList<T>(json: string): T[] {
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

const sqliteToIso = (value: string) => (value.includes("T") ? value : `${value.replace(" ", "T")}Z`);

function parseJsonSafe<T>(val: unknown, fallback: T): T {
  if (typeof val !== "string") return fallback;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

export function getAssignmentsForCourse(courseId: string): Assignment[] {
  try {
    const db = getDb();
    const rows = db.prepare("SELECT data FROM trainer_docs WHERE kind = 'assignments'").all() as { data: string }[];
    const list: Assignment[] = [];
    let idx = 1;
    for (const r of rows) {
      try {
        const sa = JSON.parse(r.data) as StudioAssignment;
        if (sa && sa.courseId === courseId && (sa.status === "Published" || !sa.status)) {
          const due = sa.dueDate ? new Date(sa.dueDate) : new Date(Date.now() + 7 * 86400000);
          const dueLabel = `${due.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}, ${sa.dueTime || "11:59 PM"}`;
          list.push({
            id: sa.id,
            number: idx++,
            title: sa.title,
            subtitle: sa.description || sa.instructions || "Complete the assignment tasks as instructed.",
            dueLabel,
            dueCountdown: "Due soon",
            points: sa.totalMarks || 100,
            type: sa.type || "Individual Project",
            attempts: sa.settings?.multiple ? 3 : 1,
            acceptExtension: ".zip",
            maxMb: 25,
            intro: sa.description || sa.instructions || "Review the requirements carefully before submission.",
            instructions: sa.instructions ? sa.instructions.split("\n").filter(Boolean) : [sa.description || "Follow the course guidelines."],
            submissionFormat: "ZIP archive (.zip) containing all project files or documents.",
            guidelines: [
              "Ensure all required files are included.",
              "Check your code and work before submitting.",
              "Submit before the deadline to avoid late penalty."
            ],
            rubric: (sa.rubric || []).map((rb) => ({
              criterion: rb.criterion,
              points: rb.max,
              description: rb.description || "",
            })),
            resources: (sa.resources || []).map((res) => ({
              name: res.name,
              kind: res.kind === "PDF" ? "doc" : "folder",
              resourceId: res.id,
            })),
          });
        }
      } catch {}
    }
    return list;
  } catch {
    return [];
  }
}

export function getOrGenerateQuiz(courseId: string, id: string, title: string, durationMin: number, category = "General"): Quiz {
  const db = getDb();
  const cleanTopic = title.replace(/(Quiz|Module|Lesson|\d+|Review|Check|Final|Midterm|Mini|:)/gi, "").trim() || category || "General";
  
  const questions: QuizQuestion[] = [];
  try {
    const qRows = db.prepare("SELECT data FROM trainer_docs WHERE kind = 'questions'").all() as { data: string }[];
    for (const qr of qRows) {
      try {
        const sq = JSON.parse(qr.data) as StudioQuestion;
        if (sq && sq.text && sq.options && sq.options.length >= 2) {
          const match =
            sq.topic?.toLowerCase().includes(cleanTopic.toLowerCase()) ||
            sq.tags?.some((t) => t.toLowerCase().includes(cleanTopic.toLowerCase())) ||
            sq.text?.toLowerCase().includes(cleanTopic.toLowerCase()) ||
            sq.topic?.toLowerCase().includes(category.toLowerCase());
          if (match) {
            questions.push({
              prompt: sq.text,
              options: sq.options,
              answer: Array.isArray(sq.correct) && sq.correct.length ? sq.correct[0] : 0,
              explanation: sq.explanation || "Correct answer according to core course principles.",
              topic: sq.topic || cleanTopic,
            });
            if (questions.length >= 5) break;
          }
        }
      } catch {}
    }
  } catch {}

  if (questions.length === 0) {
    const subject = cleanTopic || category || "Course Material";
    questions.push(
      {
        prompt: `What is the primary objective of studying ${subject}?`,
        options: [
          `To understand and apply core principles of ${subject}`,
          `To memorize syntax without practical implementation`,
          `To replace existing standard industry frameworks`,
          `None of the above`
        ],
        answer: 0,
        explanation: `Studying ${subject} aims to provide a solid foundation and practical ability to build real-world solutions.`,
        topic: subject,
      },
      {
        prompt: `Which of the following represents a best practice when working with ${subject}?`,
        options: [
          `Ignoring error handling and edge cases`,
          `Writing modular, reusable, and well-structured code or workflows`,
          `Hardcoding configurations into core logic`,
          `Skipping documentation and tests`
        ],
        answer: 1,
        explanation: `Modular and well-structured patterns ensure maintainability and scalability in ${subject}.`,
        topic: subject,
      },
      {
        prompt: `When troubleshooting issues in ${subject}, what should be the first step?`,
        options: [
          `Delete the entire codebase or project`,
          `Check logs, inspect errors, and isolate the failing component`,
          `Deploy immediately to production without testing`,
          `Ignore warning messages`
        ],
        answer: 1,
        explanation: `Inspecting logs and identifying the failure point enables systematic debugging.`,
        topic: subject,
      },
      {
        prompt: `Why is continuous testing and review important in ${subject}?`,
        options: [
          `It slows down delivery unnecessarily`,
          `It ensures stability, prevents regressions, and improves quality`,
          `It has no measurable impact on outcomes`,
          `It only applies to small hobby projects`
        ],
        answer: 1,
        explanation: `Regular testing and verification guarantee reliability and high product quality.`,
        topic: subject,
      }
    );
  }

  return {
    id: id.endsWith("-quiz") ? id : `${id}-quiz`,
    title: title.includes("Quiz") ? title : `${title} Quiz`,
    kind: "lesson",
    timeLimitMinutes: Math.max(5, durationMin || 10),
    passingPercent: 70,
    questionType: "Single Choice",
    questions,
    relatedResources: [],
  };
}

function getExamsForCourse(courseId: string, category: string): Quiz[] {
  const db = getDb();
  const quizzes: Quiz[] = [];
  try {
    const rows = db.prepare("SELECT data FROM trainer_docs WHERE kind = 'exams'").all() as { data: string }[];
    const qRows = db.prepare("SELECT data FROM trainer_docs WHERE kind = 'questions'").all() as { data: string }[];
    const questionMap = new Map<string, StudioQuestion>();
    for (const qr of qRows) {
      try {
        const sq = JSON.parse(qr.data) as StudioQuestion;
        if (sq?.id) questionMap.set(sq.id, sq);
      } catch {}
    }

    for (const r of rows) {
      try {
        const e = JSON.parse(r.data) as StudioExam;
        if (e && e.courseId === courseId) {
          const questions: QuizQuestion[] = [];
          for (const s of e.sections || []) {
            for (const it of s.items || []) {
              const q = questionMap.get(it.questionId);
              if (q && q.text && q.options?.length >= 2) {
                questions.push({
                  prompt: q.text,
                  options: q.options,
                  answer: Array.isArray(q.correct) && q.correct.length ? q.correct[0] : 0,
                  explanation: q.explanation || "Correct answer from course evaluation rubric.",
                  topic: q.topic || s.title || e.title,
                });
              }
            }
          }
          if (questions.length === 0) {
            const gen = getOrGenerateQuiz(courseId, e.id, e.title, e.durationMin || 30, category);
            questions.push(...gen.questions);
          }
          quizzes.push({
            id: e.id,
            title: e.title,
            kind: "module",
            timeLimitMinutes: e.durationMin || 30,
            passingPercent: e.passing || 60,
            questionType: "Multiple Choice",
            questions,
            relatedResources: [],
          });
        }
      } catch {}
    }
  } catch {}
  return quizzes;
}

function dbRowToCourse(row: Record<string, unknown>): Course {
  const id = String(row.id);
  const title = String(row.title);
  const subtitle = String(row.subtitle || "");
  const summary = String(row.summary || "");
  const category = String(row.category || "General");
  const level = String(row.level || "Beginner");
  const durationLabel = String(row.duration_label || "6 Hours");
  const hours = Number(row.hours || 6);
  const enrolledLearners = Number(row.enrolled_learners || 0);
  const rating = Number(row.rating || 4.8);
  const reviewsCount = Number(row.reviews_count || 0);
  const instructorName = String(row.instructor_name || "Ahmad Rahman");
  const coverArtList = ["python", "webdev", "database", "uiux", "ai", "gears", "dsa", "webdesign", "aiintro", "project", "green"];
  const rawCover = String(row.cover || "webdev");
  const cover = (coverArtList.includes(rawCover) ? rawCover : "webdev") as Course["cover"];
  const about = String(row.about || summary || "");
  const learn = parseJsonSafe<string[]>(row.learn, ["Master core concepts", "Practical hands-on exercises"]);
  const requirements = parseJsonSafe<string[]>(row.requirements, ["Basic computer knowledge"]);
  const modulesRaw = parseJsonSafe<unknown[]>(row.modules, []);
  const resourcesRaw = parseJsonSafe<unknown[]>(row.resources, []);
  const courseAssignments = getAssignmentsForCourse(id);
  const courseExams = getExamsForCourse(id, category);

  const modules: Module[] = modulesRaw.map((m: any, mIdx: number) => {
    let modAssignment = m.assignment;
    if (!modAssignment && courseAssignments.length > 0) {
      modAssignment = courseAssignments[mIdx % courseAssignments.length];
    }

    const lessons = (Array.isArray(m.lessons) ? m.lessons : []).map((l: any, lIdx: number) => {
      const isQuiz = String(l.kind || l.type || "").toLowerCase() === "quiz";
      const isAssignment = String(l.kind || l.type || "").toLowerCase() === "assignment";
      const kind = isQuiz ? "quiz" : isAssignment ? "assignment" : (["video", "audio", "reading"].includes(String(l.kind).toLowerCase()) ? String(l.kind).toLowerCase() : "video");
      
      let quiz = l.quiz;
      if (isQuiz) {
        quiz = quiz && Array.isArray(quiz.questions) && quiz.questions.length > 0 ? quiz : getOrGenerateQuiz(id, String(l.id || `les-${mIdx + 1}-${lIdx + 1}`), String(l.title || `Lesson ${lIdx + 1}`), Number(l.minutes || 10), category);
      }

      return {
        id: String(l.id || `les-${mIdx + 1}-${lIdx + 1}`),
        number: String(l.number || `${mIdx + 1}.${lIdx + 1}`),
        title: String(l.title || `Lesson ${lIdx + 1}`),
        subtitle: String(l.subtitle || ""),
        kind: kind as any,
        minutes: Number(l.minutes || 10),
        durationLabel: String(l.durationLabel || `${l.minutes || 10} min`),
        about: String(l.about || ""),
        objectives: Array.isArray(l.objectives) ? l.objectives : [],
        topics: Array.isArray(l.topics) ? l.topics : [],
        resources: Array.isArray(l.resources) ? l.resources : [],
        article: Array.isArray(l.article) ? l.article : undefined,
        transcript: Array.isArray(l.transcript) ? l.transcript : undefined,
        codeArt: Array.isArray(l.codeArt) ? l.codeArt : undefined,
        tagline: l.tagline ? String(l.tagline) : undefined,
        quiz,
        media: l.media ? {
          fileId: l.media.fileId ? String(l.media.fileId) : undefined,
          fileName: l.media.fileName ? String(l.media.fileName) : undefined,
          durationSec: l.media.durationSec ? Number(l.media.durationSec) : undefined,
          format: l.media.format ? String(l.media.format) : undefined,
          sizeBytes: l.media.sizeBytes ? Number(l.media.sizeBytes) : undefined,
          resolution: l.media.resolution ? String(l.media.resolution) : undefined,
        } : undefined,
        videoUrl: l.videoUrl ? String(l.videoUrl) : (l.media?.fileId ? `/api/trainer/files/${encodeURIComponent(l.media.fileId)}?inline=1` : undefined),
      };
    });

    let modQuiz = m.quiz;
    const quizLesson = lessons.find((l: any) => l.kind === "quiz");
    if (!modQuiz && quizLesson) {
      modQuiz = { ...(quizLesson.quiz || getOrGenerateQuiz(id, quizLesson.id, quizLesson.title, 15, category)), id: `${m.id || `mod-${mIdx + 1}`}-quiz`, kind: "module" };
    }
    if (!modQuiz && courseExams.length > 0) {
      modQuiz = courseExams[mIdx % courseExams.length];
    }

    return {
      id: String(m.id || `mod-${mIdx + 1}`),
      number: Number(m.number || mIdx + 1),
      title: String(m.title || `Module ${mIdx + 1}`),
      subtitle: String(m.subtitle || ""),
      type: String(m.type || "Module"),
      level: String(m.level || level),
      estimatedHours: Number(m.estimatedHours || 1),
      targetDate: String(m.targetDate || "Flexible"),
      objectives: Array.isArray(m.objectives) ? m.objectives : [],
      proTip: String(m.proTip || "Review the key takeaways for better retention."),
      art: (m.art || "code") as any,
      artLines: Array.isArray(m.artLines) ? m.artLines : ["// Module overview"],
      lessons,
      quiz: modQuiz,
      assignment: modAssignment,
      resources: Array.isArray(m.resources) ? m.resources : [],
      learned: Array.isArray(m.learned) ? m.learned : [],
    };
  });

  if (courseAssignments.length > 0 && modules.length > 0 && !modules[0].assignment) {
    modules[0].assignment = courseAssignments[0];
  }

  const instructor: Instructor = {
    name: instructorName,
    title: "Lead Instructor",
    bio: "Experienced trainer delivering industry-focused courses.",
    courses: 4,
    learners: "2.5K",
    rating: 4.8,
    avatarUrl: null,
  };

  const updatedAt = String(row.updated_at || row.created_at || new Date().toISOString());
  const lastUpdated = new Date(updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const thumbnailFileId = row.thumbnail_file_id ? String(row.thumbnail_file_id) : undefined;
  const promoVideoRaw = row.promo_video
    ? parseJsonSafe<{ name: string; size?: number; fileId?: string; url?: string } | undefined>(row.promo_video, undefined)
    : undefined;
  const promoVideo = promoVideoRaw ? {
    ...promoVideoRaw,
    url: promoVideoRaw.url || (promoVideoRaw.fileId ? `/api/trainer/files/${encodeURIComponent(promoVideoRaw.fileId)}?inline=1` : undefined),
  } : undefined;

  const course: Course = {
    id,
    title,
    subtitle,
    summary,
    category,
    level,
    durationLabel,
    hours,
    enrolledLearners,
    lastUpdated,
    rating,
    reviewsCount,
    instructor,
    cover,
    thumbnailFileId,
    imageUrl: thumbnailFileId ? `/api/trainer/files/${encodeURIComponent(thumbnailFileId)}?inline=1` : undefined,
    promoVideo,
    about,
    learn,
    requirements,
    moduleLayout: "detailed",
    modules,
    resources: resourcesRaw as any,
    recommended: Number(row.recommended) === 1,
  };
  registerDynamicCourses([course]);
  return course;
}

function studioCourseToLearnerCourse(sc: StudioCourse, trainerEmail: string, trainerName: string): Course {
  const coverArtList = ["python", "webdev", "database", "uiux", "ai", "gears", "dsa", "webdesign", "aiintro", "project", "green"];
  const rawCover = sc.cover || "webdev";
  const cover = (coverArtList.includes(rawCover) ? rawCover : (
    sc.category?.toLowerCase().includes("python") ? "python" :
    sc.category?.toLowerCase().includes("ai") ? "ai" :
    sc.category?.toLowerCase().includes("design") ? "uiux" : "webdev"
  )) as Course["cover"];

  const hours = Math.max(1, Math.round((sc.estimatedMin || 60) / 60));
  const updatedAt = sc.updatedAt || sc.createdAt || new Date().toISOString();
  const lastUpdated = new Date(updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const courseAssignments = getAssignmentsForCourse(sc.id);

  const modules: Module[] = (sc.modules || []).map((m, mIdx) => {
    let modAssignment = (m as any).assignment;
    if (!modAssignment && courseAssignments.length > 0) {
      modAssignment = courseAssignments[mIdx % courseAssignments.length];
    }

    const lessons = (m.lessons || []).map((l, lIdx) => {
      const isQuiz = String(l.type || "").toLowerCase() === "quiz";
      const isAssignment = String(l.type || "").toLowerCase() === "assignment";
      const kind = isQuiz ? "quiz" : isAssignment ? "assignment" : (l.type?.toLowerCase() === "reading" ? "reading" : l.type?.toLowerCase() === "audio" ? "audio" : "video");

      let quiz = (l as any).quiz;
      if (isQuiz) {
        quiz = quiz && Array.isArray(quiz.questions) && quiz.questions.length > 0 ? quiz : getOrGenerateQuiz(sc.id, l.id || `les-${mIdx + 1}-${lIdx + 1}`, l.title || `Lesson ${lIdx + 1}`, l.durationMin || 10, sc.category);
      }

      return {
        id: l.id || `les-${mIdx + 1}-${lIdx + 1}`,
        number: `${mIdx + 1}.${lIdx + 1}`,
        title: l.title || `Lesson ${lIdx + 1}`,
        subtitle: l.description || "",
        kind: kind as any,
        minutes: l.durationMin || 10,
        durationLabel: `${l.durationMin || 10} min`,
        about: l.description || "",
        objectives: l.objectives || [],
        topics: l.tags || [],
        resources: (l.resources || []).map((r) => ({ id: r.id, name: r.name, format: (r.kind === "PDF" ? "PDF" : "DOCX") as any })),
        article: l.content ? [{ type: "p" as const, text: l.content }] : undefined,
        quiz,
        media: l.media ? {
          fileId: l.media.fileId,
          fileName: l.media.fileName,
          durationSec: l.media.durationSec,
          format: l.media.format,
          sizeBytes: l.media.sizeBytes,
          resolution: l.media.resolution,
        } : undefined,
        videoUrl: l.media?.fileId ? `/api/trainer/files/${encodeURIComponent(l.media.fileId)}?inline=1` : undefined,
      };
    });

    let modQuiz = (m as any).quiz;
    const quizLesson = lessons.find((l: any) => l.kind === "quiz");
    if (!modQuiz && quizLesson) {
      modQuiz = { ...(quizLesson.quiz || getOrGenerateQuiz(sc.id, quizLesson.id, quizLesson.title, 15, sc.category)), id: `${m.id || `mod-${mIdx + 1}`}-quiz`, kind: "module" };
    }
    const courseExams = getExamsForCourse(sc.id, sc.category || "Technology");
    if (!modQuiz && courseExams.length > 0) {
      modQuiz = courseExams[mIdx % courseExams.length];
    }

    return {
      id: m.id || `mod-${mIdx + 1}`,
      number: mIdx + 1,
      title: m.title || `Module ${mIdx + 1}`,
      subtitle: m.description || "",
      type: "Module",
      level: sc.level || "Beginner",
      estimatedHours: Math.max(1, Math.round((m.durationMin || 60) / 60)),
      targetDate: "Flexible",
      objectives: m.outcomes || [],
      proTip: "Review the practice exercises to reinforce your learning.",
      art: "code" as const,
      artLines: ["// Module overview", "// Step by step learning"],
      lessons,
      quiz: modQuiz,
      assignment: modAssignment,
      resources: (m.resources || []).map((r) => ({ id: r.id, name: r.name, format: (r.kind === "PDF" ? "PDF" : "DOCX") as any })),
      learned: m.outcomes || [],
    };
  });

  if (courseAssignments.length > 0 && modules.length > 0 && !modules[0].assignment) {
    modules[0].assignment = courseAssignments[0];
  }

  const instructor: Instructor = {
    name: trainerName || "Ahmad Rahman",
    title: "Lead Instructor",
    bio: "Experienced instructor passionate about delivering high-quality learning.",
    courses: 4,
    learners: "2.5K",
    rating: sc.rating || 4.8,
    avatarUrl: null,
  };

  const course: Course = {
    id: sc.id,
    title: sc.title,
    subtitle: sc.subtitle || sc.description?.slice(0, 100) || "",
    summary: sc.description || sc.subtitle || "",
    category: sc.category || "General",
    level: sc.level || "Beginner",
    durationLabel: `${hours} Hours`,
    hours,
    enrolledLearners: sc.enrolled || 0,
    lastUpdated,
    rating: sc.rating || 4.8,
    reviewsCount: sc.reviews || 0,
    instructor,
    cover,
    thumbnailFileId: sc.thumbnailFileId,
    imageUrl: sc.thumbnailFileId ? `/api/trainer/files/${encodeURIComponent(sc.thumbnailFileId)}?inline=1` : undefined,
    promoVideo: sc.promoVideo ? {
      name: sc.promoVideo.name,
      size: sc.promoVideo.size,
      fileId: sc.promoVideo.fileId,
      url: sc.promoVideo.fileId ? `/api/trainer/files/${encodeURIComponent(sc.promoVideo.fileId)}?inline=1` : undefined,
    } : undefined,
    about: sc.overview || sc.description || "",
    learn: sc.objectives?.length ? sc.objectives : ["Master key concepts", "Hands-on practical experience"],
    requirements: sc.prerequisites ? [sc.prerequisites] : ["Basic computer literacy"],
    moduleLayout: "detailed",
    modules,
    resources: [],
    recommended: false,
  };
  registerDynamicCourses([course]);
  return course;
}

export function getPublishedDatabaseCourses(): Course[] {
  const db = getDb();
  const result: Course[] = [];
  const seenIds = new Set<string>();

  // 1. From dedicated courses table
  try {
    const rows = db.prepare("SELECT * FROM courses WHERE status = 'Published'").all() as Record<string, unknown>[];
    for (const row of rows) {
      const course = dbRowToCourse(row);
      result.push(course);
      seenIds.add(course.id);
    }
  } catch (e) {
    console.error("Error reading courses table:", e);
  }

  // 2. From trainer_docs table
  try {
    const trainerUsers = db.prepare("SELECT email, full_name, avatar FROM users WHERE role = 'trainer'").all() as { email: string; full_name: string; avatar: string | null }[];
    const trainerMap = new Map(trainerUsers.map((u) => [u.email, u]));

    const docs = db.prepare("SELECT email, data FROM trainer_docs WHERE kind = 'courses'").all() as { email: string; data: string }[];
    for (const doc of docs) {
      try {
        const sc = JSON.parse(doc.data) as StudioCourse;
        if (sc && sc.status === "Published") {
          const tUser = trainerMap.get(doc.email);
          const c = studioCourseToLearnerCourse(sc, doc.email, tUser?.full_name || "Ahmad Rahman");
          if (tUser?.avatar) c.instructor.avatarUrl = tUser.avatar;

          if (!seenIds.has(sc.id)) {
            result.push(c);
            seenIds.add(c.id);
          } else {
            // Update existing entry with media/thumbnail if it was loaded from an un-synced table row
            const existing = result.find((x) => x.id === sc.id);
            if (existing) {
              if (c.thumbnailFileId && !existing.thumbnailFileId) {
                existing.thumbnailFileId = c.thumbnailFileId;
                existing.imageUrl = c.imageUrl;
              }
              if (c.promoVideo && !existing.promoVideo) {
                existing.promoVideo = c.promoVideo;
              }
              if (c.modules) {
                existing.modules = c.modules;
              }
            }
          }

          // Auto-sync into dedicated courses table with media, thumbnail, and promo video
          try {
            const mappedModules = c.modules;
            const hours = c.hours;
            db.prepare(`
              INSERT INTO courses
              (id, title, subtitle, summary, category, level, duration_label, hours, enrolled_learners, rating, reviews_count, instructor_email, instructor_name, tenant, cover, about, learn, requirements, modules, resources, recommended, status, thumbnail_file_id, promo_video, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
              ON CONFLICT(id) DO UPDATE SET
                thumbnail_file_id = COALESCE(excluded.thumbnail_file_id, courses.thumbnail_file_id),
                promo_video = COALESCE(excluded.promo_video, courses.promo_video),
                modules = excluded.modules,
                cover = excluded.cover,
                status = excluded.status,
                updated_at = datetime('now')
            `).run(
              c.id, c.title, c.subtitle, c.summary, c.category, c.level,
              c.durationLabel, hours, c.enrolledLearners, c.rating, c.reviewsCount,
              doc.email, c.instructor.name, "Acme Corp", c.cover, c.about,
              JSON.stringify(c.learn), JSON.stringify(c.requirements),
              JSON.stringify(mappedModules), JSON.stringify([]), 0, "Published",
              c.thumbnailFileId ?? null,
              c.promoVideo ? JSON.stringify(c.promoVideo) : null,
            );
          } catch {}
        }
      } catch {}
    }
  } catch (e) {
    console.error("Error reading trainer_docs courses:", e);
  }

  return result;
}

export function getSnapshot(email: string): LearnerSnapshot {
  ensureSeed(email);
  const db = getDb();
  const dbCourses = getPublishedDatabaseCourses();
  const courseIds = new Set([...allCourses.map((c) => c.id), ...dbCourses.map((c) => c.id)]);

  const lessonRows = db.prepare("SELECT course_id, lesson_id, completed_at FROM lesson_progress WHERE email = ? ORDER BY completed_at").all(email) as {
    course_id: string;
    lesson_id: string;
    completed_at: string;
  }[];
  const completed: Record<string, string[]> = {};
  const events: CompletionEvent[] = [];
  for (const row of lessonRows) {
    if (!courseIds.has(row.course_id)) continue;
    (completed[row.course_id] ??= []).push(row.lesson_id);
    events.push({ courseId: row.course_id, lessonId: row.lesson_id, at: sqliteToIso(row.completed_at) });
  }

  const attempts = db
    .prepare("SELECT id, course_id, quiz_id, answers, flagged, correct, total, percent, passed, time_taken, submitted_at FROM learner_quiz_attempts WHERE email = ? ORDER BY id")
    .all(email) as {
    id: number;
    course_id: string;
    quiz_id: string;
    answers: string;
    flagged: string;
    correct: number;
    total: number;
    percent: number;
    passed: number;
    time_taken: number;
    submitted_at: string;
  }[];
  const quizAttempts: QuizAttemptSummary[] = attempts.map((a) => ({
    id: Number(a.id),
    courseId: a.course_id,
    quizId: a.quiz_id,
    answers: parseList<number | null>(a.answers),
    flagged: parseList<number>(a.flagged),
    correct: Number(a.correct),
    total: Number(a.total),
    percent: Number(a.percent),
    passed: Number(a.passed) === 1,
    timeTakenSeconds: Number(a.time_taken),
    submittedAt: a.submitted_at,
  }));

  const submissionRows = db
    .prepare("SELECT id, course_id, assignment_id, file_name, file_size, comment, submitted_at FROM assignment_submissions WHERE email = ? AND kind = 'file' ORDER BY id")
    .all(email) as { id: number; course_id: string; assignment_id: string; file_name: string; file_size: number; comment: string; submitted_at: string }[];
  const submissions: SubmissionSummary[] = submissionRows
    .filter((s) => courseIds.has(s.course_id))
    .map((s) => ({
      id: Number(s.id),
      courseId: s.course_id,
      assignmentId: s.assignment_id,
      fileName: s.file_name,
      fileSize: Number(s.file_size),
      comment: s.comment ?? "",
      submittedAt: sqliteToIso(s.submitted_at),
    }));

  const enrolled = (db.prepare("SELECT course_id FROM learner_enrollments WHERE email = ? ORDER BY enrolled_at").all(email) as { course_id: string }[]).map((r) => r.course_id);
  const bookmarks = (db.prepare("SELECT item_key FROM learner_bookmarks WHERE email = ?").all(email) as { item_key: string }[]).map((r) => r.item_key);

  return { completed, events, quizAttempts, submissions, enrolled, bookmarks };
}

function enrichCoursesWithTrainers(courses: Course[]): Course[] {
  try {
    const trainers = getDb()
      .prepare(`SELECT full_name, bio, avatar FROM users WHERE role = 'trainer'`)
      .all() as { full_name: string; bio: string; avatar: string | null }[];

    if (!trainers.length) return courses;

    return courses.map((course) => {
      const match =
        trainers.find(
          (t) =>
            t.full_name.toLowerCase() === course.instructor.name.toLowerCase() ||
            course.instructor.name.toLowerCase().includes("ahmad") ||
            course.instructor.name.toLowerCase().includes("arif"),
        ) || trainers[0];

      if (match) {
        return {
          ...course,
          instructor: {
            ...course.instructor,
            name: course.instructor.name || match.full_name,
            bio: course.instructor.bio || match.bio,
            avatarUrl: course.instructor.avatarUrl || match.avatar || null,
          },
        };
      }
      return course;
    });
  } catch {
    return courses;
  }
}

/** Courses in "My Courses": the assigned catalog plus any recommended course the learner enrolled in, plus all published courses. */
export function myCourses(snap: LearnerSnapshot): Course[] {
  const dbCourses = getPublishedDatabaseCourses();
  registerDynamicCourses(dbCourses);

  const extra = recommendedCourses.filter((c) => snap.enrolled.includes(c.id));
  const baseList = [...allCourses.filter((c) => enrolledCourseIds.includes(c.id)), ...extra];

  const map = new Map<string, Course>();
  for (const c of baseList) map.set(c.id, c);
  for (const c of dbCourses) map.set(c.id, c);

  return enrichCoursesWithTrainers(Array.from(map.values()));
}

export function getEnrichedCourse(courseId: string): Course | undefined {
  const db = getDb();
  // 1. Check database first (synced from backend API)
  try {
    const row = db.prepare("SELECT * FROM courses WHERE id = ?").get(courseId) as Record<string, unknown> | undefined;
    if (row && String(row.status) === "Published") {
      const course = dbRowToCourse(row);
      registerDynamicCourses([course]);
      return enrichCoursesWithTrainers([course])[0];
    }
  } catch {}

  // 2. From trainer_docs
  try {
    const doc = db.prepare("SELECT email, data FROM trainer_docs WHERE kind = 'courses' AND id = ?").get(courseId) as { email: string; data: string } | undefined;
    if (doc) {
      const sc = JSON.parse(doc.data) as StudioCourse;
      if (sc && sc.status === "Published") {
        const tUser = db.prepare("SELECT full_name, avatar FROM users WHERE email = ?").get(doc.email) as { full_name: string; avatar: string | null } | undefined;
        const course = studioCourseToLearnerCourse(sc, doc.email, tUser?.full_name || "Ahmad Rahman");
        if (tUser?.avatar) course.instructor.avatarUrl = tUser.avatar;
        registerDynamicCourses([course]);
        return enrichCoursesWithTrainers([course])[0];
      }
    }
  } catch {}

  // 3. Fallback to static catalog
  const staticCourse = getCourse(courseId);
  if (staticCourse) return enrichCoursesWithTrainers([staticCourse])[0];

  return undefined;
}

export function isEnrolled(snap: LearnerSnapshot, courseId: string) {
  return enrolledCourseIds.includes(courseId) || snap.enrolled.includes(courseId);
}

export function enroll(email: string, courseId: string) {
  const res = getDb().prepare("INSERT OR IGNORE INTO learner_enrollments (email, course_id) VALUES (?, ?)").run(email, courseId);
  if (Number(res.changes) > 0) onEnroll(email, courseId);
}

export function setLessonDone(email: string, courseId: string, lessonId: string, done: boolean) {
  const db = getDb();
  if (done) db.prepare("INSERT OR IGNORE INTO lesson_progress (email, course_id, lesson_id) VALUES (?, ?, ?)").run(email, courseId, lessonId);
  else db.prepare("DELETE FROM lesson_progress WHERE email = ? AND course_id = ? AND lesson_id = ?").run(email, courseId, lessonId);
  onProgress(email, courseId);
}

export function recordQuizAttempt(email: string, courseId: string, quizId: string, answers: (number | null)[], flagged: number[], timeTaken: number) {
  const result = insertAttempt(email, courseId, quizId, answers, flagged, timeTaken, new Date().toISOString());
  return Number(result.lastInsertRowid);
}

export function saveSubmission(email: string, courseId: string, assignmentId: string, fileName: string, bytes: Buffer, comment: string) {
  const saved = saveFileSubmission(email, courseId, assignmentId, fileName, bytes);
  getDb().prepare("UPDATE assignment_submissions SET comment = ? WHERE id = ?").run(comment, saved.id);
  if (comment) setSubmissionNote(saved.id, comment);
  return saved.id;
}

export function readSubmission(email: string, submissionId: number) {
  return readSubmittedFileById(email, submissionId);
}

export function toggleBookmark(email: string, key: string, on: boolean) {
  const db = getDb();
  if (on) db.prepare("INSERT OR IGNORE INTO learner_bookmarks (email, item_key) VALUES (?, ?)").run(email, key);
  else db.prepare("DELETE FROM learner_bookmarks WHERE email = ? AND item_key = ?").run(email, key);
}

export function getNote(email: string, key: string) {
  const row = getDb().prepare("SELECT body, updated_at FROM learner_notes WHERE email = ? AND item_key = ?").get(email, key) as { body: string; updated_at: string } | undefined;
  return row ? { body: row.body, updatedAt: sqliteToIso(row.updated_at) } : { body: "", updatedAt: null };
}

export function saveNote(email: string, key: string, body: string) {
  getDb()
    .prepare(
      `INSERT INTO learner_notes (email, item_key, body, updated_at) VALUES (?, ?, ?, datetime('now'))
       ON CONFLICT(email, item_key) DO UPDATE SET body = excluded.body, updated_at = excluded.updated_at`,
    )
    .run(email, key, body);
  return getNote(email, key);
}

export interface LearnerPost {
  id: number;
  author: string;
  body: string;
  createdAt: string;
  mine: boolean;
}

export function listPosts(email: string, key: string, kind: "discussion" | "qa"): LearnerPost[] {
  const rows = getDb()
    .prepare("SELECT id, email, author, body, created_at FROM learner_posts WHERE item_key = ? AND kind = ? ORDER BY id DESC")
    .all(key, kind) as { id: number; email: string; author: string; body: string; created_at: string }[];
  return rows.map((r) => ({ id: Number(r.id), author: r.author, body: r.body, createdAt: sqliteToIso(r.created_at), mine: r.email === email }));
}

export function addPost(email: string, author: string, key: string, kind: "discussion" | "qa", body: string) {
  getDb().prepare("INSERT INTO learner_posts (email, author, item_key, kind, body) VALUES (?, ?, ?, ?, ?)").run(email, author, key, kind, body);
  return listPosts(email, key, kind);
}

export interface NotificationView {
  id: string;
  read: boolean;
}

const ago = (ms: number) => {
  const m = Math.max(1, Math.round((Date.now() - ms) / 60_000));
  if (m < 60) return `${m} minute${m === 1 ? "" : "s"} ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
  const d = Math.round(h / 24);
  return `${d} day${d === 1 ? "" : "s"} ago`;
};

function inboxNotifications(email: string) {
  const rows = getDb().prepare("SELECT id, title, body, topic, icon, href, read, at_ms FROM learner_inbox WHERE email = ? AND deleted = 0 ORDER BY at_ms DESC").all(email) as {
    id: number;
    title: string;
    body: string;
    topic: string;
    icon: string;
    href: string;
    read: number;
    at_ms: number;
  }[];
  return rows.map((r) => ({
    id: `inbox-${r.id}`,
    title: r.title,
    body: r.body,
    time: ago(Number(r.at_ms)),
    topic: r.topic as (typeof learnerNotifications)[number]["topic"],
    icon: r.icon as (typeof learnerNotifications)[number]["icon"],
    unreadByDefault: true,
    href: r.href,
    read: Number(r.read) === 1,
  }));
}

/** Notifications the API raised, or the phone app made; the ones raised here are listed from the inbox. */
function sharedNotifications(email: string) {
  const rows = getDb().prepare("SELECT id, title, body, href, category, read, at_ms FROM shared_notifications WHERE email = ? AND web_ref = '' AND deleted = 0 ORDER BY at_ms DESC").all(email) as {
    id: string;
    title: string;
    body: string;
    href: string;
    category: string;
    read: number;
    at_ms: number;
  }[];
  const looks: Record<string, Pick<(typeof learnerNotifications)[number], "topic" | "icon">> = {
    COURSE: { topic: "courses", icon: "module" },
    ASSIGNMENT: { topic: "assignments", icon: "assignment" },
    QUIZ: { topic: "exams", icon: "exam" },
  };
  return rows.map((r) => ({
    id: `shared-${r.id}`,
    title: r.title,
    body: r.body,
    time: ago(Number(r.at_ms)),
    ...(looks[r.category] ?? { topic: "announcements" as const, icon: "announcement" as const }),
    unreadByDefault: true,
    href: r.href.startsWith("/learn") ? r.href : "/learn",
    read: Number(r.read) === 1,
  }));
}

export function notificationStates(email: string) {
  const rows = getDb().prepare("SELECT notification_id, read, deleted FROM learner_notification_state WHERE email = ?").all(email) as {
    notification_id: string;
    read: number;
    deleted: number;
  }[];
  const map = new Map(rows.map((r) => [r.notification_id, r]));
  return [
    ...sharedNotifications(email),
    ...inboxNotifications(email),
    ...learnerNotifications.filter((n) => Number(map.get(n.id)?.deleted ?? 0) !== 1).map((n) => ({ ...n, read: map.has(n.id) ? Number(map.get(n.id)!.read) === 1 : !n.unreadByDefault })),
  ];
}

export function updateNotification(email: string, id: string, change: { read?: boolean; deleted?: boolean }) {
  if (id.startsWith("shared-")) return; // kept by shareNotificationState, with the API's copy
  if (id.startsWith("inbox-")) {
    const rowId = Number(id.slice(6));
    if (change.read !== undefined) getDb().prepare("UPDATE learner_inbox SET read = ? WHERE id = ? AND email = ?").run(change.read ? 1 : 0, rowId, email);
    if (change.deleted) getDb().prepare("UPDATE learner_inbox SET deleted = 1 WHERE id = ? AND email = ?").run(rowId, email);
    return;
  }
  const current = getDb().prepare("SELECT read, deleted FROM learner_notification_state WHERE email = ? AND notification_id = ?").get(email, id) as
    | { read: number; deleted: number }
    | undefined;
  const base = learnerNotifications.find((n) => n.id === id);
  if (!base) return;
  const read = change.read ?? (current ? Number(current.read) === 1 : !base.unreadByDefault);
  const deleted = change.deleted ?? (current ? Number(current.deleted) === 1 : false);
  getDb()
    .prepare(
      `INSERT INTO learner_notification_state (email, notification_id, read, deleted) VALUES (?, ?, ?, ?)
       ON CONFLICT(email, notification_id) DO UPDATE SET read = excluded.read, deleted = excluded.deleted`,
    )
    .run(email, id, read ? 1 : 0, deleted ? 1 : 0);
}

export function notificationPreferences(email: string): Record<NotificationPrefKey, boolean> {
  const rows = getDb().prepare("SELECT pref_key, enabled FROM learner_notification_prefs WHERE email = ?").all(email) as { pref_key: string; enabled: number }[];
  const map = new Map(rows.map((r) => [r.pref_key, Number(r.enabled) === 1]));
  return Object.fromEntries(notificationPrefs.map((p) => [p.key, map.get(p.key) ?? true])) as Record<NotificationPrefKey, boolean>;
}

export function setNotificationPreference(email: string, key: NotificationPrefKey, enabled: boolean) {
  getDb()
    .prepare(
      `INSERT INTO learner_notification_prefs (email, pref_key, enabled) VALUES (?, ?, ?)
       ON CONFLICT(email, pref_key) DO UPDATE SET enabled = excluded.enabled`,
    )
    .run(email, key, enabled ? 1 : 0);
}

export function listReviews(courseId: string) {
  return (
    getDb().prepare("SELECT email, author, rating, body, created_at FROM learner_reviews WHERE course_id = ? ORDER BY created_at DESC").all(courseId) as {
      email: string;
      author: string;
      rating: number;
      body: string;
      created_at: string;
    }[]
  ).map((r) => ({ email: r.email, author: r.author, rating: Number(r.rating), body: r.body, createdAt: sqliteToIso(r.created_at), reply: instructorReply(r.email, courseId) }));
}

export function saveReview(email: string, author: string, courseId: string, rating: number, body: string) {
  getDb()
    .prepare(
      `INSERT INTO learner_reviews (email, course_id, author, rating, body, created_at) VALUES (?, ?, ?, ?, ?, datetime('now'))
       ON CONFLICT(email, course_id) DO UPDATE SET author = excluded.author, rating = excluded.rating, body = excluded.body, created_at = excluded.created_at`,
    )
    .run(email, courseId, author, rating, body);
  onReview(email, author, courseId, rating, body);
}

export function totalLessonsCompleted(snap: LearnerSnapshot) {
  return Object.values(snap.completed).reduce((sum, list) => sum + list.length, 0);
}

export function learningMinutes(snap: LearnerSnapshot) {
  let minutes = 0;
  // every course with something finished, the ones published from the studio included
  for (const [courseId, lessonIds] of Object.entries(snap.completed)) {
    const course = getEnrichedCourse(courseId) ?? getCourse(courseId);
    if (!course) continue;
    const done = new Set(lessonIds);
    for (const { lesson } of allLessons(course)) if (done.has(lesson.id)) minutes += lesson.minutes;
  }
  return minutes;
}

/** Records that the learner has seen the "Module Completed" screen for a module. */
export function markModuleCelebrated(email: string, courseId: string, moduleId: string) {
  getDb().prepare("INSERT OR IGNORE INTO learner_module_celebrations (email, course_id, module_id) VALUES (?, ?, ?)").run(email, courseId, moduleId);
}

export function moduleCelebrated(email: string, courseId: string, moduleId: string) {
  return !!getDb().prepare("SELECT 1 FROM learner_module_celebrations WHERE email = ? AND course_id = ? AND module_id = ?").get(email, courseId, moduleId);
}

/** Records that the learner has opened a module's overview page. */
export function markModuleIntroSeen(email: string, courseId: string, moduleId: string) {
  getDb().prepare("INSERT OR IGNORE INTO learner_module_intros (email, course_id, module_id) VALUES (?, ?, ?)").run(email, courseId, moduleId);
}

export function moduleIntroSeen(email: string, courseId: string, moduleId: string) {
  return !!getDb().prepare("SELECT 1 FROM learner_module_intros WHERE email = ? AND course_id = ? AND module_id = ?").get(email, courseId, moduleId);
}

/** Records that the learner has seen the "Assignment Submitted Successfully" screen for an assignment. */
export function markAssignmentSuccessSeen(email: string, courseId: string, assignmentId: string) {
  getDb().prepare("INSERT OR IGNORE INTO learner_assignment_success_seen (email, course_id, assignment_id) VALUES (?, ?, ?)").run(email, courseId, assignmentId);
}

export function assignmentSuccessSeen(email: string, courseId: string, assignmentId: string) {
  return !!getDb().prepare("SELECT 1 FROM learner_assignment_success_seen WHERE email = ? AND course_id = ? AND assignment_id = ?").get(email, courseId, assignmentId);
}
