import "server-only";
import { loadKind } from "./studioRepository";

export function examLites(email: string) {
  return loadKind(email, "exams").map((e) => ({ id: e.id, title: e.title, status: e.status, courseId: e.courseId, questionIds: e.sections.flatMap((s) => s.items.map((i) => i.questionId)), sectionIds: e.sections.map((s) => s.id) }));
}

export function questionTopics(email: string) {
  const base = ["HTML", "HTML Basics", "CSS", "JavaScript", "Responsive Design", "Accessibility", "Forms", "Python Basics", "Other"];
  return Array.from(new Set([...base, ...loadKind(email, "questions").map((q) => q.topic)]));
}
