import { MyExams, type ExamRow } from "@/components/learn/MyExams";
import { courses as legacyCourses, quiz as legacyQuiz } from "@/lib/data/learnCourse";
import { learnerHref } from "@/lib/learner/catalog";
import { learnerTasks } from "@/lib/learner/content";
import { bestAttempt, isLessonDone, latestAttempt, lessonState, moduleLocked, quizAttempts } from "@/lib/learner/progress";
import { loadLearner } from "@/lib/server/learnerPage";
import { isEnrolled, myCourses } from "@/lib/server/learnerRepository";
import { getAttempt } from "@/lib/server/quizRepository";

export const dynamic = "force-dynamic";

export default async function MyExamsPage() {
  const { learner, snap } = await loadLearner("/learn/exams");

  const catalogRows: ExamRow[] = myCourses(snap)
    .filter((course) => isEnrolled(snap, course.id))
    .flatMap((course) =>
    course.modules.flatMap((mod) => {
      const items: ExamRow[] = [];
      const lessonsDone = mod.lessons.filter((l) => isLessonDone(snap, course.id, l.id)).length;
      const lessonsTotal = mod.lessons.length;
      const modHref = learnerHref.mod(course.id, mod.id);

      // 1. Lesson-level quizzes in this module
      for (const lesson of mod.lessons) {
        if (!lesson.quiz) continue;
        const q = lesson.quiz;
        const attempts = quizAttempts(snap, course.id, q.id);
        const latest = latestAttempt(snap, course.id, q.id);
        const best = bestAttempt(snap, course.id, q.id);
        const state = lessonState(snap, course, mod, lesson);
        const unlocked = state !== "locked";
        const lHref = learnerHref.lesson(course.id, mod.id, lesson.id);

        items.push({
          id: `${course.id}:${q.id}`,
          quizId: q.id,
          courseId: course.id,
          courseTitle: course.title,
          moduleId: mod.id,
          moduleLabel: `Module ${mod.number}: ${mod.title}`,
          instructor: course.instructor.name,
          title: q.title,
          summary: lesson.subtitle,
          category: "lesson_quiz",
          categoryLabel: "Lesson Quiz",
          questionType: q.questionType,
          questionCount: q.questions.length,
          timeLimitMinutes: q.timeLimitMinutes,
          passingPercent: q.passingPercent,
          scheduledLabel: `Target ${mod.targetDate}`,
          unlocked,
          lockedReason: unlocked ? undefined : `Complete earlier lessons in Module ${mod.number} (${mod.title}) to unlock this quiz.`,
          lessonsDone,
          lessonsTotal,
          quizHref: lHref,
          resultHref: lHref,
          moduleHref: modHref,
          canRetake: unlocked,
          attemptsCount: attempts.length,
          bestPercent: best ? best.percent : null,
          latestAttempt: latest
            ? {
                correct: latest.correct,
                total: latest.total,
                percent: latest.percent,
                passed: latest.passed,
                timeTakenSeconds: latest.timeTakenSeconds,
                submittedAt: latest.submittedAt,
              }
            : null,
        });
      }

      // 2. Module-level quiz / Final exam
      if (mod.quiz) {
        const q = mod.quiz;
        const attempts = quizAttempts(snap, course.id, q.id);
        const latest = latestAttempt(snap, course.id, q.id);
        const best = bestAttempt(snap, course.id, q.id);
        const isFinalExam = /exam/i.test(q.title);
        const qHref = learnerHref.moduleQuiz(course.id, mod.id);
        const rHref = learnerHref.moduleQuizResult(course.id, mod.id);
        const unlocked = !moduleLocked(snap, course, mod) && mod.lessons.every((l) => isLessonDone(snap, course.id, l.id));
        const taskMatch = learnerTasks.find((t) => t.type === "Exam" && t.href === qHref);

        items.push({
          id: `${course.id}:${q.id}`,
          quizId: q.id,
          courseId: course.id,
          courseTitle: course.title,
          moduleId: mod.id,
          moduleLabel: `Module ${mod.number}: ${mod.title}`,
          instructor: course.instructor.name,
          title: q.title,
          summary: isFinalExam
            ? `Comprehensive final assessment covering ${course.title}.`
            : `Assess your mastery of Module ${mod.number}: ${mod.title}.`,
          category: isFinalExam ? "final_exam" : "module_quiz",
          categoryLabel: isFinalExam ? "Final Exam" : "Module Quiz",
          questionType: q.questionType,
          questionCount: q.questions.length,
          timeLimitMinutes: q.timeLimitMinutes,
          passingPercent: q.passingPercent,
          scheduledLabel: taskMatch ? `Scheduled ${taskMatch.dueLabel}` : `Target ${mod.targetDate}`,
          countdownLabel: taskMatch?.daysLeft,
          unlocked,
          lockedReason: unlocked
            ? undefined
            : moduleLocked(snap, course, mod)
              ? `Complete previous modules in ${course.title} first.`
              : `Complete all lessons in Module ${mod.number} (${mod.title}) to unlock this ${isFinalExam ? "exam" : "quiz"}.`,
          lessonsDone,
          lessonsTotal,
          quizHref: qHref,
          resultHref: latest ? rHref : qHref,
          moduleHref: modHref,
          canRetake: unlocked,
          attemptsCount: attempts.length,
          bestPercent: best ? best.percent : null,
          latestAttempt: latest
            ? {
                correct: latest.correct,
                total: latest.total,
                percent: latest.percent,
                passed: latest.passed,
                timeTakenSeconds: latest.timeTakenSeconds,
                submittedAt: latest.submittedAt,
              }
            : null,
        });
      }

      return items;
    }),
  );

  // Legacy Machine Learning course quiz (only if enrolled)
  const legacyRows: ExamRow[] = legacyCourses
    .filter((course) => isEnrolled(snap, course.id))
    .map((course) => {
    const state = getAttempt(learner.email, course.id);
    const result = state?.result ?? null;
    const quizHref = `/learn/courses/${course.id}/quizzes/${legacyQuiz.id}`;
    const courseHref = `/learn/courses/${course.id}/lectures/lecture-01`;

    return {
      id: `${course.id}:${legacyQuiz.id}`,
      quizId: legacyQuiz.id,
      courseId: course.id,
      courseTitle: course.title,
      moduleLabel: "Lecture 01: Fundamentals",
      instructor: course.instructor,
      title: legacyQuiz.title,
      summary: legacyQuiz.summary,
      category: "module_quiz",
      categoryLabel: "Course Quiz",
      questionType: "Single Choice",
      questionCount: legacyQuiz.questions.length,
      timeLimitMinutes: legacyQuiz.timeLimitMinutes,
      passingPercent: legacyQuiz.passingScore,
      scheduledLabel: result ? "Completed" : "Open Assessment",
      unlocked: true,
      lessonsDone: course.completedLessons,
      lessonsTotal: course.lessons.length,
      quizHref,
      resultHref: quizHref,
      moduleHref: courseHref,
      canRetake: false,
      attemptsCount: result ? 1 : 0,
      bestPercent: result ? result.percent : null,
      latestAttempt: result
        ? {
            correct: result.score,
            total: result.total,
            percent: result.percent,
            passed: result.passed,
            timeTakenSeconds: result.timeTakenSeconds,
            submittedAt: result.submittedAt,
          }
        : null,
    };
  });

  return <MyExams rows={[...catalogRows, ...legacyRows]} />;
}
