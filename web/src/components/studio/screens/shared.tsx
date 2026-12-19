"use client";

import { useMemo, useState } from "react";
import type { StudioCourse, StudioData } from "@/lib/studio/types";
import { ActionMenu, BTN, BTN_LIGHT, INPUT, Modal, type MenuItem, useStudio } from "../kit";

export function useCourseStats(data: Pick<StudioData, "courses" | "learners" | "attempts" | "reviews">) {
  return useMemo(() => {
    const learners = data.learners.length;
    const completion = learners ? Math.round(data.learners.reduce((s, l) => s + l.progress, 0) / learners) : 0;
    const rated = data.courses.filter((c) => c.reviews > 0);
    const reviewCount = rated.reduce((s, c) => s + c.reviews, 0);
    const rating = reviewCount ? Math.round((rated.reduce((s, c) => s + c.rating * c.reviews, 0) / reviewCount) * 10) / 10 : 0;
    return {
      learners,
      completion,
      rating,
      reviewCount,
      pendingAttempts: data.attempts.filter((a) => a.manual === "Pending").length,
      unansweredReviews: data.reviews.filter((r) => !r.reply).length,
    };
  }, [data.courses, data.learners, data.attempts, data.reviews]);
}

/** The ⋯ menu shown next to a course everywhere in the studio. */
export function CourseMenu({ course, onDelete, extra = [] }: { course: StudioCourse; onDelete?: (fn: () => Promise<unknown>) => void; extra?: MenuItem[] }) {
  const { run, router } = useStudio();
  const items: MenuItem[] = [
    { label: "View Details", href: `/studio/courses/${course.id}` },
    { label: "Edit in Course Builder", href: `/studio/courses/${course.id}/builder` },
    { label: "Preview as Learner", href: `/studio/courses/${course.id}/preview` },
    ...extra,
    {
      label: "Duplicate Course",
      onClick: async () => {
        const res = await run<{ id: string }>("course.duplicate", { courseId: course.id }, { success: "Course duplicated as a draft." });
        if (res?.id) router.push(`/studio/courses/${res.id}`);
      },
    },
    course.status === "Published"
      ? { label: "Move to Draft", onClick: () => run("course.setStatus", { courseId: course.id, status: "Draft" }, { success: "Course moved to draft." }) }
      : { label: "Publish Course", onClick: () => run("course.setStatus", { courseId: course.id, status: "Published" }, { success: "Course published." }) },
    course.status === "Archived"
      ? { label: "Restore Course", onClick: () => run("course.setStatus", { courseId: course.id, status: "Draft" }, { success: "Course restored as a draft." }) }
      : { label: "Archive Course", onClick: () => run("course.setStatus", { courseId: course.id, status: "Archived" }, { success: "Course archived." }) },
  ];
  if (onDelete && course.enrolled === 0) {
    items.push({ label: "Delete Course", danger: true, onClick: () => onDelete(() => run("course.delete", { courseId: course.id }, { success: "Course deleted." })) });
  }
  return <ActionMenu items={items} label={`Actions for ${course.title}`} />;
}

/** Choose one of the trainer's courses (used by quick actions such as Duplicate / Settings). */
export function CoursePicker({ courses, title, confirm, onPick, onClose }: { courses: StudioCourse[]; title: string; confirm: string; onPick: (c: StudioCourse) => Promise<unknown> | void; onClose: () => void }) {
  const [id, setId] = useState(courses[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  return (
    <Modal title={title} onClose={onClose}>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-[#0d1b52]">Course</span>
        <select value={id} onChange={(e) => setId(e.target.value)} className={INPUT}>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
      </label>
      <div className="mt-5 flex justify-end gap-3">
        <button type="button" onClick={onClose} className={`${BTN_LIGHT} h-10`}>
          Cancel
        </button>
        <button
          type="button"
          disabled={!id || busy}
          onClick={async () => {
            const c = courses.find((x) => x.id === id);
            if (!c) return;
            setBusy(true);
            try {
              await onPick(c);
              onClose();
            } finally {
              setBusy(false);
            }
          }}
          className={`${BTN} h-10`}
        >
          {confirm}
        </button>
      </div>
    </Modal>
  );
}
