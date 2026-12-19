import type { Course } from "@/lib/data/learnCourse";

export interface LessonState {
  completed: boolean;
  locked: boolean;
}

export function lessonStates(course: Course, completedIds: Iterable<string>): Record<string, LessonState> {
  const done = new Set(completedIds);
  const states: Record<string, LessonState> = {};
  course.lessons.forEach((lesson, index) => {
    const previous = course.lessons[index - 1];
    states[lesson.id] = {
      completed: done.has(lesson.id),
      locked: index > 0 && !done.has(previous.id),
    };
  });
  return states;
}

export interface CourseProgressResponse {
  courseId: string;
  completed: string[];
}
