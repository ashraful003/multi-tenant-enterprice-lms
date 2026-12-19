"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SharedShell } from "@/components/layout/SharedShell";
import { CARD, Crumbs, PageTitle, Pill, useToast, ToastProvider } from "@/components/learner/kit";
import { lms, useLms } from "@/lib/lmsClient";
import { cn } from "@/lib/utils";
import { field, primary } from "./types";

interface CourseRow {
  id: string;
  title: string;
  status: string;
  version: number;
  draftVersion: number | null;
  catalogVisibility: string;
  moduleCount: number;
  segmentCount: number;
}

function Courses() {
  const courses = useLms<CourseRow[]>("trainer/courses");
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const create = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      const course = await lms<{ id: string }>("trainer/courses", {
        body: {
          title: form.get("title"),
          catalogVisibility: form.get("visibility"),
          passingScore: Number(form.get("pass")) || 70,
          validityMonths: Number(form.get("validity")) || null,
        },
      });
      router.push(`/studio/training/${course.id}`);
    } catch (e) {
      toast((e as Error).message, "error");
      setBusy(false);
    }
  };

  return (
    <div className="mt-5 space-y-5">
      <form onSubmit={create} className={cn(CARD, "flex flex-wrap items-center gap-2 p-4")}>
        <input name="title" required minLength={3} placeholder="New course title" aria-label="Course title" className={cn(field, "min-w-[260px] flex-1")} />
        <select name="visibility" aria-label="Catalogue visibility" className={field}>
          <option value="org_wide">Anyone in the organization can enrol</option>
          <option value="assigned_only">Assigned people only</option>
        </select>
        <input name="pass" type="number" min={1} max={100} defaultValue={70} aria-label="Pass mark in percent" className={cn(field, "w-24")} />
        <input name="validity" type="number" min={1} placeholder="Valid months" aria-label="Certificate validity in months" className={cn(field, "w-36")} />
        <button type="submit" disabled={busy} className={primary}>
          Create course
        </button>
      </form>
      {courses.error && <p role="alert" className="rounded-md bg-[#fdecec] p-4 text-[#b42318]">{courses.error}</p>}
      <ul className="space-y-3">
        {courses.data?.map((c) => (
          <li key={c.id}>
            <Link href={`/studio/training/${c.id}`} className={cn(CARD, "flex flex-wrap items-center justify-between gap-3 p-4 hover:shadow-md")}>
              <span>
                <b className="text-[#0d1b52]">{c.title}</b>
                <span className="block text-sm text-[#5b6786]">
                  {c.moduleCount} module(s) · {c.segmentCount} segment(s)
                </span>
              </span>
              <span className="flex gap-2">
                {c.status === "PUBLISHED" ? <Pill tone="green">Published v{c.version}</Pill> : <Pill tone="gray">Draft</Pill>}
                {c.draftVersion && <Pill tone="amber">Editing v{c.draftVersion}</Pill>}
              </span>
            </Link>
          </li>
        ))}
        {courses.data && !courses.data.length && <li className="text-[#5b6786]">No courses yet. Create the first one above.</li>}
      </ul>
    </div>
  );
}

export function TrainingStudio() {
  return (
    <SharedShell>
      <ToastProvider>
        <Crumbs items={[{ label: "Trainer Studio", href: "/studio" }, { label: "Training Studio" }]} />
        <PageTitle title="Training Studio" subtitle="Video and narrated documents, split into segments learners must complete." className="mt-2" />
        <Courses />
      </ToastProvider>
    </SharedShell>
  );
}
