import { allLessons, learnerHref, type Course, type Lesson, type Module } from "./catalog";

export interface QuizAttemptSummary {
  id: number;
  courseId: string;
  quizId: string;
  answers: (number | null)[];
  flagged: number[];
  correct: number;
  total: number;
  percent: number;
  passed: boolean;
  timeTakenSeconds: number;
  submittedAt: string;
}

export interface SubmissionSummary {
  id: number;
  courseId: string;
  assignmentId: string;
  fileName: string;
  fileSize: number;
  comment: string;
  submittedAt: string;
}

export interface CompletionEvent {
  courseId: string;
  lessonId: string;
  at: string;
}

export interface LearnerSnapshot {
  completed: Record<string, string[]>;
  events: CompletionEvent[];
  quizAttempts: QuizAttemptSummary[];
  submissions: SubmissionSummary[];
  enrolled: string[];
  bookmarks: string[];
}

export type LessonState = "completed" | "current" | "available" | "locked";
export type ModuleState = "completed" | "in_progress" | "not_started" | "locked";
export type CourseStatus = "In Progress" | "Completed" | "Not Started";

export function isLessonDone(snap: LearnerSnapshot, courseId: string, lessonId: string) {
  return (snap.completed[courseId] ?? []).includes(lessonId);
}

export function quizAttempts(snap: LearnerSnapshot, courseId: string, quizId: string) {
  return snap.quizAttempts.filter((a) => a.courseId === courseId && a.quizId === quizId).sort((a, b) => b.id - a.id);
}

export function latestAttempt(snap: LearnerSnapshot, courseId: string, quizId: string) {
  return quizAttempts(snap, courseId, quizId)[0] ?? null;
}

export function bestAttempt(snap: LearnerSnapshot, courseId: string, quizId: string) {
  return quizAttempts(snap, courseId, quizId).sort((a, b) => b.percent - a.percent)[0] ?? null;
}

export function quizPassed(snap: LearnerSnapshot, courseId: string, quizId: string) {
  return quizAttempts(snap, courseId, quizId).some((a) => a.passed);
}

export function submissionsFor(snap: LearnerSnapshot, courseId: string, assignmentId: string) {
  return snap.submissions.filter((s) => s.courseId === courseId && s.assignmentId === assignmentId).sort((a, b) => b.id - a.id);
}

export function moduleComplete(snap: LearnerSnapshot, course: Course, mod: Module) {
  const lessonsDone = mod.lessons.every((l) => isLessonDone(snap, course.id, l.id));
  const quizDone = !mod.quiz || quizPassed(snap, course.id, mod.quiz.id);
  const assignmentDone = !mod.assignment || submissionsFor(snap, course.id, mod.assignment.id).length > 0;
  return lessonsDone && quizDone && assignmentDone;
}

export function moduleLocked(snap: LearnerSnapshot, course: Course, mod: Module) {
  const index = course.modules.indexOf(mod);
  return index > 0 && !moduleComplete(snap, course, course.modules[index - 1]);
}

export function moduleState(snap: LearnerSnapshot, course: Course, mod: Module): ModuleState {
  if (moduleLocked(snap, course, mod)) return "locked";
  if (moduleComplete(snap, course, mod)) return "completed";
  const started = mod.lessons.some((l) => isLessonDone(snap, course.id, l.id));
  return started ? "in_progress" : "not_started";
}

function rawLessonOpen(snap: LearnerSnapshot, course: Course, mod: Module, lesson: Lesson) {
  if (moduleLocked(snap, course, mod)) return false;
  if (isLessonDone(snap, course.id, lesson.id)) return true;
  if (lesson.kind === "reading") return true;
  const index = mod.lessons.indexOf(lesson);
  if (lesson.kind === "quiz") return mod.lessons.slice(0, index).every((l) => isLessonDone(snap, course.id, l.id));
  const flat = allLessons(course);
  const at = flat.findIndex((x) => x.lesson.id === lesson.id && x.mod.id === mod.id);
  if (at <= 0) return true;
  const prev = flat[at - 1];
  if (prev.mod.id !== mod.id) return true;
  return isLessonDone(snap, course.id, prev.lesson.id);
}

export function nextLesson(snap: LearnerSnapshot, course: Course): { mod: Module; lesson: Lesson } | null {
  for (const item of allLessons(course)) {
    if (isLessonDone(snap, course.id, item.lesson.id)) continue;
    if (rawLessonOpen(snap, course, item.mod, item.lesson)) return item;
  }
  return null;
}

export function lessonState(snap: LearnerSnapshot, course: Course, mod: Module, lesson: Lesson): LessonState {
  if (isLessonDone(snap, course.id, lesson.id)) return "completed";
  if (!rawLessonOpen(snap, course, mod, lesson)) return "locked";
  const next = nextLesson(snap, course);
  return next && next.lesson.id === lesson.id && next.mod.id === mod.id ? "current" : "available";
}

export interface NextStep {
  kind: "lesson" | "quiz" | "assignment" | "done";
  label: string;
  href: string;
}

export function nextStep(snap: LearnerSnapshot, course: Course): NextStep {
  for (const mod of course.modules) {
    if (moduleLocked(snap, course, mod)) break;
    const lesson = mod.lessons.find((l) => !isLessonDone(snap, course.id, l.id) && rawLessonOpen(snap, course, mod, l));
    if (lesson) return { kind: "lesson", label: `${lesson.number} ${lesson.title}`, href: learnerHref.lesson(course.id, mod.id, lesson.id) };
    if (mod.lessons.some((l) => !isLessonDone(snap, course.id, l.id))) continue;
    if (mod.quiz && !quizPassed(snap, course.id, mod.quiz.id)) return { kind: "quiz", label: mod.quiz.title, href: learnerHref.moduleQuiz(course.id, mod.id) };
    if (mod.assignment && submissionsFor(snap, course.id, mod.assignment.id).length === 0) {
      return { kind: "assignment", label: mod.assignment.title, href: learnerHref.assignment(course.id, mod.id) };
    }
  }
  const first = course.modules[0];
  return { kind: "done", label: "Review course", href: first ? learnerHref.mod(course.id, first.id) : learnerHref.course(course.id) };
}

export interface CourseProgress {
  completedLessons: number;
  totalLessons: number;
  percent: number;
  status: CourseStatus;
  modulesCompleted: number;
  totalModules: number;
  assignmentsSubmitted: number;
  totalAssignments: number;
  examsPassed: number;
  totalExams: number;
  minutesLeft: number;
}

export function courseProgress(snap: LearnerSnapshot, course: Course): CourseProgress {
  const lessons = allLessons(course);
  const done = lessons.filter((x) => isLessonDone(snap, course.id, x.lesson.id));
  const percent = lessons.length ? Math.round((done.length / lessons.length) * 100) : 0;
  const assignments = course.modules.filter((m) => m.assignment);
  const exams = course.modules.filter((m) => m.quiz);
  return {
    completedLessons: done.length,
    totalLessons: lessons.length,
    percent,
    status: percent >= 100 ? "Completed" : percent === 0 ? "Not Started" : "In Progress",
    modulesCompleted: course.modules.filter((m) => moduleComplete(snap, course, m)).length,
    totalModules: course.modules.length,
    assignmentsSubmitted: assignments.filter((m) => submissionsFor(snap, course.id, m.assignment!.id).length > 0).length,
    totalAssignments: assignments.length,
    examsPassed: exams.filter((m) => quizPassed(snap, course.id, m.quiz!.id)).length,
    totalExams: exams.length,
    minutesLeft: lessons.filter((x) => !isLessonDone(snap, course.id, x.lesson.id)).reduce((sum, x) => sum + x.lesson.minutes, 0),
  };
}

export function moduleProgress(snap: LearnerSnapshot, course: Course, mod: Module) {
  const done = mod.lessons.filter((l) => isLessonDone(snap, course.id, l.id)).length;
  const total = mod.lessons.length;
  const minutesLeft = mod.lessons.filter((l) => !isLessonDone(snap, course.id, l.id)).reduce((s, l) => s + l.minutes, 0);
  return { done, total, percent: total ? Math.round((done / total) * 100) : 0, minutesLeft };
}

export function formatMinutes(minutes: number) {
  const m = Math.round(minutes);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h}h ${rest}m` : `${h}h`;
}

export function formatHoursLeft(minutes: number) {
  const hours = Math.ceil(minutes / 60);
  return `${hours} ${hours === 1 ? "hour" : "hours"} left`;
}

export function formatDuration(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m} min ${s} sec`;
}

export function formatClock(seconds: number) {
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

export function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function firstName(name: string) {
  return name.trim().split(/\s+/).filter((p) => !/^(md\.?|mr\.?|ms\.?|dr\.?)$/i.test(p))[0] ?? name;
}

export function learningStreak(events: CompletionEvent[], now = new Date()) {
  const days = new Set(events.map((e) => new Date(e.at).toDateString()));
  let streak = 0;
  const cursor = new Date(now);
  if (!days.has(cursor.toDateString())) cursor.setDate(cursor.getDate() - 1);
  while (days.has(cursor.toDateString())) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
