import "server-only";
import { getDb } from "./db";
import { getItem, loadKind, logActivity, putItem } from "./studioRepository";
import { demoUsers } from "@/lib/session";
import { allLessons, findAssignment, getCourse } from "@/lib/learner/catalog";
import { assignment as legacyAssignment, courses as legacyCourses } from "@/lib/data/learnCourse";
import type { ExamAttempt, StudioAssignment, StudioConversation, StudioCourse, StudioLearner, StudioNotification, StudioReview, StudioSubmission } from "@/lib/studio/types";
import { outgoingNotice, sharedApi } from "./sharedApi";

/**
 * Connects what learners do with what their instructor sees (and back).
 * Every learner course is taught by the demo trainer account; each learner course maps to one studio course.
 */
export const LINKED_TRAINER = demoUsers.trainer.email;

export function trainerForCourse(learnerCourseId: string): string {
  try {
    const db = getDb();
    const cRow = db.prepare("SELECT instructor_email FROM courses WHERE id = ?").get(learnerCourseId) as { instructor_email: string } | undefined;
    if (cRow?.instructor_email) return cRow.instructor_email;

    const doc = db.prepare("SELECT email FROM trainer_docs WHERE kind = 'courses' AND id = ?").get(learnerCourseId) as { email: string } | undefined;
    if (doc?.email) return doc.email;

    const asg = db.prepare("SELECT email FROM trainer_docs WHERE kind = 'assignments' AND (id = ? OR json_extract(data, '$.courseId') = ?)").get(learnerCourseId, learnerCourseId) as { email: string } | undefined;
    if (asg?.email) return asg.email;
  } catch {}
  return LINKED_TRAINER;
}

const COURSE_LINK: Record<string, string> = {
  "web-development-fundamentals": "web-dev-bootcamp",
  "introduction-to-web-design": "web-dev-bootcamp",
  "intro-to-machine-learning": "data-analysis-with-python",
  "programming-with-python": "data-analysis-with-python",
  "database-management-systems": "data-analysis-with-python",
  "data-structures-and-algorithms": "data-analysis-with-python",
  "artificial-intelligence-basics": "ai-for-everyone",
  "introduction-to-artificial-intelligence": "ai-for-everyone",
  "software-engineering": "project-management-fundamentals",
  "project-management-essentials": "project-management-fundamentals",
  "ui-ux-design-principles": "graphic-design-for-non-designers",
  "sustainability-and-green-skills": "effective-communication-skills",
};

export function studioCourseFor(learnerCourseId: string) {
  return COURSE_LINK[learnerCourseId] ?? learnerCourseId;
}

const now = () => new Date().toISOString();
const key = (email: string) => email.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const learnerItemId = (email: string, studioCourseId: string) => `lk-${key(email)}-${studioCourseId}`;
const mirrorAssignmentId = (learnerCourseId: string, assignmentId: string) => `lk-${learnerCourseId}~${assignmentId}`;
const nameOf = (email: string) =>
  (getDb().prepare("SELECT full_name FROM users WHERE email = ?").get(email) as { full_name: string } | undefined)?.full_name ??
  email.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

function safely(fn: () => void) {
  // A bridge failure must never break the learner's own action.
  try {
    fn();
  } catch (e) {
    console.error("[bridge]", e);
  }
}

function notifyTrainer(
  trainerOrNotice: string | Omit<StudioNotification, "id" | "at" | "read">,
  maybeNotice?: Omit<StudioNotification, "id" | "at" | "read">,
) {
  const trainerEmail = typeof trainerOrNotice === "string" ? trainerOrNotice : LINKED_TRAINER;
  const n = typeof trainerOrNotice === "string" ? maybeNotice! : trainerOrNotice;
  if (!n) return;
  putItem(trainerEmail, "notifications", { id: `nt-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, at: now(), read: false, ...n });
}

/* ------------------------------------------------------------------ learner → trainer */

function learnerProgress(email: string, learnerCourseId: string) {
  const course = getCourse(learnerCourseId);
  const total = course ? allLessons(course).length : 0;
  if (!total) return 0;
  const done = getDb().prepare("SELECT COUNT(*) AS n FROM lesson_progress WHERE email = ? AND course_id = ?").get(email, learnerCourseId) as { n: number };
  return Math.min(100, Math.round((Number(done.n) / total) * 100));
}

function upsertLearner(email: string, learnerCourseId: string, isNewEnrollment: boolean) {
  const trainerEmail = trainerForCourse(learnerCourseId);
  const studioCourseId = studioCourseFor(learnerCourseId);
  const course = getItem(trainerEmail, "courses", studioCourseId) as StudioCourse | null;
  if (!course) return;
  const id = learnerItemId(email, studioCourseId);
  const existing = getItem(trainerEmail, "learners", id) as StudioLearner | null;
  const progress = learnerProgress(email, learnerCourseId);
  const learner: StudioLearner = {
    id,
    name: nameOf(email),
    email,
    courseId: studioCourseId,
    progress: Math.max(progress, existing?.progress ?? 0),
    lastActive: now(),
    status: progress >= 100 ? "Completed" : progress > 0 ? "Active" : "Not Started",
  };
  putItem(trainerEmail, "learners", learner);
  if (!existing && isNewEnrollment) {
    course.enrolled += 1;
    putItem(trainerEmail, "courses", course);
    logActivity(trainerEmail, learner.name, `Enrolled in ${course.title}`, `course:${course.id}`);
    notifyTrainer(trainerEmail, { title: "New enrollment", body: `${learner.name} enrolled in ${course.title}.`, href: `/studio/courses/${course.id}?tab=learners`, kind: "enrollment" });
  }
}

export function onEnroll(email: string, learnerCourseId: string) {
  safely(() => upsertLearner(email, learnerCourseId, true));
}

export function onProgress(email: string, learnerCourseId: string) {
  safely(() => upsertLearner(email, learnerCourseId, false));
}

function assignmentInfo(learnerCourseId: string, assignmentId: string) {
  const course = getCourse(learnerCourseId);
  const found = course ? findAssignment(course, assignmentId) : null;
  if (found) return { title: found.assignment.title, description: found.assignment.subtitle, marks: found.assignment.points, courseTitle: course!.title };
  const legacy = legacyCourses.find((c) => c.id === learnerCourseId);
  if (legacy && assignmentId === legacyAssignment.id) return { title: legacyAssignment.title, description: legacyAssignment.summary, marks: legacyAssignment.details.totalPoints, courseTitle: legacy.title };
  return { title: assignmentId.replace(/[-_]+/g, " "), description: "", marks: 100, courseTitle: course?.title ?? learnerCourseId };
}

function ensureMirrorAssignment(learnerCourseId: string, assignmentId: string, trainerEmail = LINKED_TRAINER): StudioAssignment {
  const id = mirrorAssignmentId(learnerCourseId, assignmentId);
  const existing = getItem(trainerEmail, "assignments", id) as StudioAssignment | null;
  if (existing) return existing;
  const info = assignmentInfo(learnerCourseId, assignmentId);
  const a: StudioAssignment = {
    id,
    courseId: studioCourseFor(learnerCourseId),
    title: info.title,
    description: info.description || `Submitted from the learner course "${info.courseTitle}".`,
    dueDate: new Date(Date.now() + 7 * 86_400_000).toISOString(),
    dueTime: "11:59 PM",
    totalMarks: info.marks,
    type: "Individual",
    instructions: "",
    settings: { late: true, visible: true, plagiarism: false, multiple: true },
    rubric: [],
    resources: [],
    status: "Published",
    createdAt: now(),
    gradingCompleted: false,
  };
  putItem(trainerEmail, "assignments", a);
  return a;
}

/** A learner handed in an assignment: it lands in the instructor's grading queue. */
export function onSubmission(email: string, learnerCourseId: string, assignmentId: string, rowId: number, file: { name: string; size: number } | null, text: string | null) {
  safely(() => {
    const trainerEmail = trainerForCourse(learnerCourseId);
    let a = getItem(trainerEmail, "assignments", assignmentId) as StudioAssignment | null;
    if (!a) {
      try {
        const db = getDb();
        const aDoc = db.prepare("SELECT email, data FROM trainer_docs WHERE kind = 'assignments' AND id = ?").get(assignmentId) as { email: string; data: string } | undefined;
        if (aDoc) a = JSON.parse(aDoc.data) as StudioAssignment;
      } catch {}
    }
    if (!a) {
      a = ensureMirrorAssignment(learnerCourseId, assignmentId, trainerEmail);
    }
    const realAssignmentId = a.id;
    const existingSubs = loadKind(trainerEmail, "submissions").filter(
      (s) => (s.assignmentId === realAssignmentId || s.assignmentId.endsWith(`~${realAssignmentId}`)) && s.email === email
    );
    const attempts = existingSubs.length + 1;
    const name = nameOf(email);
    const s: StudioSubmission & { learnerRowId: number } = {
      id: `lks-${rowId}`,
      assignmentId: realAssignmentId,
      learnerName: name,
      email,
      submittedAt: now(),
      fileName: file?.name ?? "Text submission.txt",
      sizeBytes: file?.size ?? Buffer.byteLength(text ?? ""),
      note: text ?? "",
      status: "Pending",
      wasLate: false,
      marks: null,
      feedback: "",
      rubricScores: {},
      draft: false,
      attempts,
      comments: [],
      history: [{ at: now(), text: `Submitted by ${name}` }],
      learnerRowId: rowId,
    };
    putItem(trainerEmail, "submissions", s);
    a.gradingCompleted = false;
    putItem(trainerEmail, "assignments", a);
    logActivity(trainerEmail, name, `Submitted ${a.title}`, "grading");
    notifyTrainer(trainerEmail, {
      title: "New submission",
      body: `${name} submitted "${a.title}".`,
      href: `/studio/assignments/${encodeURIComponent(a.id)}/review?s=${s.id}`,
      kind: "submission",
    });
    upsertLearner(email, learnerCourseId, false);
  });
}

export function setSubmissionNote(rowId: number, note: string) {
  safely(() => {
    const db = getDb();
    const rows = db.prepare("SELECT email, data FROM trainer_docs WHERE kind = 'submissions' AND id = ?").all(`lks-${rowId}`) as { email: string; data: string }[];
    for (const r of rows) {
      try {
        const s = JSON.parse(r.data) as StudioSubmission;
        s.note = note;
        putItem(r.email, "submissions", s);
      } catch {}
    }
  });
}

export interface LearnerGrade {
  status: "Pending" | "Graded" | "Revision";
  marks: number | null;
  total: number;
  feedback: string;
  gradedAt: string | null;
}

/** The instructor's verdict on the learner's latest submission, if any. */
export function gradeFor(email: string, learnerCourseId: string, assignmentId: string): LearnerGrade | null {
  try {
    const db = getDb();
    const rows = db.prepare("SELECT email as trainer_email, data FROM trainer_docs WHERE kind = 'submissions'").all() as { trainer_email: string; data: string }[];
    const mirrorId = mirrorAssignmentId(learnerCourseId, assignmentId);
    const matching: StudioSubmission[] = [];

    for (const row of rows) {
      try {
        const s = JSON.parse(row.data) as StudioSubmission;
        if (s && s.email === email) {
          if (
            s.assignmentId === assignmentId ||
            s.assignmentId === mirrorId ||
            s.assignmentId.endsWith(`~${assignmentId}`) ||
            (s.assignmentId.startsWith("lk-") && s.assignmentId.includes(assignmentId))
          ) {
            matching.push(s);
          }
        }
      } catch {}
    }

    if (matching.length === 0) return null;
    matching.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
    const mine = matching[0];

    let totalMarks = 100;
    try {
      const aDoc = db.prepare("SELECT data FROM trainer_docs WHERE kind = 'assignments' AND (id = ? OR id = ?)").get(mine.assignmentId, assignmentId) as { data: string } | undefined;
      if (aDoc) {
        const aObj = JSON.parse(aDoc.data) as StudioAssignment;
        if (aObj?.totalMarks) totalMarks = aObj.totalMarks;
      } else {
        const info = assignmentInfo(learnerCourseId, assignmentId);
        if (info.marks) totalMarks = info.marks;
      }
    } catch {}

    const graded = mine.status === "Graded";
    const last = [...(mine.history || [])].reverse().find((h) => /^Graded|Revision/.test(h.text));
    return {
      status: graded ? "Graded" : mine.status === "Revision" ? "Revision" : "Pending",
      marks: graded ? mine.marks : null,
      total: totalMarks,
      feedback: graded || mine.status === "Revision" ? mine.feedback : "",
      gradedAt: last?.at ?? mine.submittedAt ?? null,
    };
  } catch (err) {
    console.error("[bridge] gradeFor error:", err);
    return null;
  }
}

/** The learner's own uploaded file behind a bridged submission (for the instructor to download). */
export function learnerSubmissionRow(submissionId: string) {
  const s = getItem(LINKED_TRAINER, "submissions", submissionId) as (StudioSubmission & { learnerRowId?: number }) | null;
  return s?.learnerRowId ? { email: s.email, rowId: s.learnerRowId } : null;
}

/** A learner reviewed a course: it shows in the instructor's reviews. */
export function onReview(email: string, author: string, learnerCourseId: string, rating: number, body: string) {
  safely(() => {
    const studioCourseId = studioCourseFor(learnerCourseId);
    const course = getItem(LINKED_TRAINER, "courses", studioCourseId) as StudioCourse | null;
    if (!course) return;
    const id = `lkr-${key(email)}-${learnerCourseId}`;
    const existing = getItem(LINKED_TRAINER, "reviews", id) as StudioReview | null;
    const review: StudioReview & { link: { email: string; courseId: string } } = { id, courseId: studioCourseId, learnerName: author, rating, text: body, at: now(), reply: existing?.reply, link: { email, courseId: learnerCourseId } };
    putItem(LINKED_TRAINER, "reviews", review);
    if (!existing) {
      course.reviews += 1;
      putItem(LINKED_TRAINER, "courses", course);
      notifyTrainer({ title: "New review", body: `${author} rated ${course.title} ${rating}★.`, href: `/studio/courses/${course.id}?tab=reviews`, kind: "review" });
    }
  });
}

export function instructorReply(email: string, learnerCourseId: string): { body: string; at: string } | null {
  try {
    const r = getItem(LINKED_TRAINER, "reviews", `lkr-${key(email)}-${learnerCourseId}`) as StudioReview | null;
    return r?.reply ?? null;
  } catch {
    return null;
  }
}

const conversationId = (email: string, contactId: string) => `lkc-${key(email)}~${contactId}`;

/** A learner messaged an instructor: the thread appears in the instructor's inbox. */
export function onLearnerMessage(email: string, contact: { id: string; name: string; courseTitle?: string }, body: string, file?: { name: string; size: number }) {
  safely(() => {
    const id = conversationId(email, contact.id);
    const c = (getItem(LINKED_TRAINER, "conversations", id) as (StudioConversation & { link?: { email: string; contactId: string; as: string } }) | null) ?? {
      id,
      learnerName: nameOf(email),
      email,
      courseTitle: contact.courseTitle ?? "",
      unread: 0,
      starred: false,
      archived: false,
      messages: [],
      link: { email, contactId: contact.id, as: contact.name },
    };
    c.messages.push({ id: `m-${Date.now().toString(36)}`, from: "them", body, at: now(), attachment: file ? { name: file.name, size: file.size } : undefined });
    c.unread += 1;
    c.archived = false;
    putItem(LINKED_TRAINER, "conversations", c);
    notifyTrainer({ title: "New message", body: `${c.learnerName}: ${body.slice(0, 80)}`, href: `/studio/messages?c=${encodeURIComponent(id)}`, kind: "message" });
  });
}

/* ------------------------------------------------------------------ trainer → learner */

export function pushLearnerNotice(email: string, n: { title: string; body: string; topic: string; icon: string; href: string }) {
  safely(() => {
    const at = Date.now();
    const added = getDb().prepare("INSERT INTO learner_inbox (email, title, body, topic, icon, href, at_ms) VALUES (?, ?, ?, ?, ?, ?, ?)").run(email, n.title, n.body, n.topic, n.icon, n.href, at);
    // to the phone app too; if the API can't be reached now, the next sync sends it
    void sharedApi.change(email, { notice: outgoingNotice({ ...n, id: Number(added.lastInsertRowid), at_ms: at }) });
  });
}

/** Trainer replied in a bridged conversation: deliver it to the learner's chat. */
export function onTrainerMessage(conversation: StudioConversation & { link?: { email: string; contactId: string; as: string } }, body: string, file?: { name: string; size: number }) {
  if (!conversation.link) return;
  const { email, contactId, as } = conversation.link;
  safely(() => {
    getDb()
      .prepare("INSERT INTO learner_messages (email, contact_id, from_me, author, body, file_name, file_size, at_ms) VALUES (?, ?, 0, ?, ?, ?, ?, ?)")
      .run(email, contactId, as, body || (file ? `Sent a file: ${file.name}` : ""), null, null, Date.now());
    pushLearnerNotice(email, { title: "New Message from Instructor", body: `${as}: ${body.slice(0, 90)}`, topic: "messages", icon: "message", href: `/learn/messages?c=${encodeURIComponent(contactId)}` });
  });
}

export function isLinkedContact(email: string, contactId: string) {
  try {
    return !!getItem(LINKED_TRAINER, "conversations", conversationId(email, contactId));
  } catch {
    return false;
  }
}

/** Trainer graded (or asked for a revision on) a bridged submission. */
export function onGraded(s: StudioSubmission, a: StudioAssignment | null) {
  if (!s.id.startsWith("lks-")) return;
  const rawId = a?.id ?? s.assignmentId;
  let learnerCourseId = "";
  let asgId = "";
  if (rawId.includes("~")) {
    const parts = rawId.replace(/^lk-/, "").split("~");
    learnerCourseId = parts[0];
    asgId = parts[1];
  } else {
    learnerCourseId = a?.courseId ?? "";
    asgId = rawId;
  }

  let modId: string | null = null;
  const staticCourse = getCourse(learnerCourseId);
  if (staticCourse) {
    const found = findAssignment(staticCourse, asgId);
    if (found) modId = found.mod.id;
  }
  if (!modId) {
    try {
      const db = getDb();
      const doc = db.prepare("SELECT data FROM trainer_docs WHERE kind = 'courses' AND id = ?").get(learnerCourseId) as { data: string } | undefined;
      if (doc) {
        const sc = JSON.parse(doc.data) as StudioCourse;
        const mod = sc.modules?.find((m) => (m as any).assignment?.id === asgId || m.lessons?.some((l) => l.id === asgId));
        if (mod) modId = mod.id;
        else if (sc.modules?.[0]) modId = sc.modules[0].id;
      }
    } catch {}
  }

  const href = learnerCourseId && modId ? `/learn/courses/${learnerCourseId}/modules/${modId}/assignment` : "/learn/assignments";
  const title = a?.title ?? "Your assignment";
  if (s.status === "Graded") {
    pushLearnerNotice(s.email, {
      title: "Assignment Graded",
      body: `"${title}" has been graded. Score: ${s.marks}/${a?.totalMarks ?? 100}.${s.feedback ? ` Feedback: ${s.feedback}` : ""}`,
      topic: "assignments",
      icon: "assignment",
      href,
    });
  } else if (s.status === "Revision") {
    pushLearnerNotice(s.email, {
      title: "Revision Requested",
      body: `Your instructor asked for changes to "${title}".${s.feedback ? ` Note: ${s.feedback}` : ""}`,
      topic: "assignments",
      icon: "reminder",
      href,
    });
  }
}

/** A learner completed a quiz/exam attempt: sync to trainer Studio. */
export function onQuizAttempt(email: string, courseId: string, quizId: string, percent: number, passed: boolean, timeTaken: number) {
  safely(() => {
    const trainerEmail = trainerForCourse(courseId);
    const trainerExams = loadKind(trainerEmail, "exams");
    const exam = trainerExams.find((e) => e.id === quizId || e.courseId === courseId);
    const examId = exam?.id ?? quizId;
    const name = nameOf(email);
    const existing = loadKind(trainerEmail, "attempts").filter((at) => at.examId === examId && at.email === email);
    const attemptNumber = existing.length + 1;
    const atId = `att-lq-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const attempt: ExamAttempt = {
      id: atId,
      examId,
      learnerName: name,
      email,
      attempt: attemptNumber,
      submittedAt: now(),
      autoScore: percent,
      manual: "None",
      finalScore: percent,
      manualItems: [],
      feedback: passed ? "Passed automatically." : "Needs improvement.",
    };
    putItem(trainerEmail, "attempts", attempt);
    logActivity(trainerEmail, name, `Completed quiz (${percent}%)`, `exam-results:${examId}`);
    notifyTrainer(trainerEmail, {
      title: "New Quiz Attempt",
      body: `${name} completed quiz (${percent}% - ${passed ? "Passed" : "Failed"}).`,
      href: `/studio/assessments/exams/${encodeURIComponent(examId)}/results`,
      kind: "submission",
    });
  });
}

/** Trainer graded an exam attempt in Studio. */
export function onExamGraded(at: ExamAttempt) {
  safely(() => {
    const db = getDb();
    try {
      db.prepare(
        "UPDATE learner_quiz_attempts SET percent = ?, passed = ? WHERE email = ? AND (quiz_id = ? OR quiz_id LIKE ?)"
      ).run(at.finalScore ?? at.autoScore, (at.finalScore ?? at.autoScore) >= 70 ? 1 : 0, at.email, at.examId, `%${at.examId}%`);
    } catch {}

    pushLearnerNotice(at.email, {
      title: "Quiz / Exam Graded",
      body: `Your exam has been graded by the instructor. Final Score: ${at.finalScore}%.${at.feedback ? ` Feedback: ${at.feedback}` : ""}`,
      topic: "exams",
      icon: "exam",
      href: "/learn/exams",
    });
  });
}

export function onReviewReply(r: StudioReview & { link?: { email: string; courseId: string } }) {
  if (!r.link || !r.reply) return;
  pushLearnerNotice(r.link.email, { title: "Instructor Replied to Your Review", body: r.reply.body.slice(0, 120), topic: "courses", icon: "message", href: `/learn/courses/${r.link.courseId}` });
}

/** A certificate issued by the instructor to a signed-up learner. */
export function onCertificateIssued(learnerEmail: string, courseTitle: string, certificateId: string) {
  pushLearnerNotice(learnerEmail, { title: "Certificate Earned", body: `Congratulations! Your certificate for "${courseTitle}" (${certificateId}) has been issued.`, topic: "assignments", icon: "certificate", href: "/learn/certificates" });
}
