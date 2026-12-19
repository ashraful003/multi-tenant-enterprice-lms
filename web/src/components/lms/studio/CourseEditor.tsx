"use client";

import { useState, type FormEvent } from "react";
import { SharedShell } from "@/components/layout/SharedShell";
import { CARD, Crumbs, PageTitle, Pill, ToastProvider, useToast } from "@/components/learner/kit";
import { lms, LmsError, useLms } from "@/lib/lmsClient";
import { cn } from "@/lib/utils";
import { ModuleEditor, type ModuleData } from "./ModuleEditor";
import { field, outline, primary } from "./types";

interface Tree {
  id: string;
  title: string;
  status: string;
  version: number;
  draftVersion: number | null;
  locked: boolean;
  modules: ModuleData[];
}

function Editor({ courseId }: { courseId: string }) {
  const course = useLms<Tree>(`trainer/courses/${courseId}`);
  const toast = useToast();
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const notify = (text: string, ok = true) => toast(text, ok ? "ok" : "error");

  const act = async (work: () => Promise<unknown>, done: string) => {
    setBusy(true);
    setProblem(null);
    try {
      await work();
      notify(done);
      await course.reload();
    } catch (e) {
      // the publish gate explains itself: keep its message on screen
      if ((e as LmsError).status === 422) setProblem((e as Error).message);
      else notify((e as Error).message, false);
    }
    setBusy(false);
  };

  const addModule = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const title = new FormData(form).get("title");
    act(async () => {
      await lms(`trainer/courses/${courseId}/modules`, { body: { title } });
      form.reset();
    }, "Module added.");
  };

  if (course.error) return <p role="alert" className="mt-4 rounded-md bg-[#fdecec] p-4 text-[#b42318]">{course.error}</p>;
  const data = course.data;
  if (!data) return <p className="mt-4 text-[#5b6786]">Loading…</p>;

  return (
    <>
      <PageTitle title={data.title} className="mt-2" />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {data.status === "PUBLISHED" ? <Pill tone="green">Published v{data.version}</Pill> : <Pill tone="gray">Draft</Pill>}
        {data.draftVersion && <Pill tone="amber">Editing version {data.draftVersion}</Pill>}
        {data.locked ? (
          <button type="button" className={outline} disabled={busy} onClick={() => act(() => lms(`trainer/courses/${courseId}/new-version`, { body: {} }), "Draft version created. Learners already enrolled stay on the published one.")}>
            Edit as new version
          </button>
        ) : (
          <button type="button" className={primary} disabled={busy} onClick={() => act(() => lms(`trainer/courses/${courseId}/publish`, { body: {} }), "Published.")}>
            {data.draftVersion ? `Publish version ${data.draftVersion}` : "Publish"}
          </button>
        )}
      </div>
      {problem && (
        <p role="alert" className="mt-3 rounded-md border border-[#f4c7c3] bg-[#fdecec] p-3 font-medium text-[#b42318]">
          Not published. {problem}
        </p>
      )}

      <div className="mt-5 space-y-5">
        {data.modules.map((module, i) => (
          <section key={module.id} className={cn(CARD, "p-4")}>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 className="text-lg font-bold text-[#0d1b52]">
                Module {i + 1}: {module.title}
              </h3>
              {!data.locked && (
                <button
                  type="button"
                  className="text-sm text-[#c62828] hover:underline"
                  onClick={() => window.confirm(`Delete the module "${module.title}" and its segments?`) && act(() => lms(`trainer/modules/${module.id}`, { method: "DELETE" }), "Module deleted.")}
                >
                  Delete module
                </button>
              )}
            </div>
            <ModuleEditor module={module} locked={data.locked} notify={notify} onChange={course.reload} />
          </section>
        ))}
        {!data.locked && (
          <form onSubmit={addModule} className={cn(CARD, "flex flex-wrap gap-2 p-4")}>
            <input name="title" required placeholder="New module title" aria-label="Module title" className={cn(field, "min-w-[260px] flex-1")} />
            <button type="submit" disabled={busy} className={outline}>
              Add module
            </button>
          </form>
        )}
      </div>
    </>
  );
}

export function CourseEditor({ courseId }: { courseId: string }) {
  return (
    <SharedShell>
      <ToastProvider>
        <Crumbs items={[{ label: "Trainer Studio", href: "/studio" }, { label: "Training Studio", href: "/studio/training" }, { label: "Course" }]} />
        <Editor courseId={courseId} />
      </ToastProvider>
    </SharedShell>
  );
}
