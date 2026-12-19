"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { lms, useLms } from "@/lib/lmsClient";

interface Named {
  id: string;
  name: string;
}
interface JobRole {
  id: string;
  code: string;
  title: string;
  department: Named | null;
  _count: { users: number };
}
interface Assignment {
  id: string;
  isMandatory: boolean;
  dueDays: number | null;
  recertIntervalMonths: number | null;
  course: { title: string; status: string };
  jobRole: { title: string } | null;
  department: Named | null;
}
interface Member {
  userId: string;
  fullName: string;
  email: string;
  role: string;
  department: string | null;
  jobRoleIds: string[];
}
interface Options {
  departments: Named[];
  courses: { id: string; title: string }[];
}
interface ImportResult {
  row: number;
  email?: string;
  status: "created" | "updated" | "failed";
  enrolled?: number;
  error?: string;
}

const card = "rounded-xl border border-[#e3e9f5] bg-white p-5 shadow-sm";
const field = "h-10 rounded-md border border-[#cfd9ee] bg-white px-3 text-sm text-[#0d1b52]";
const primary = "h-10 rounded-md bg-[#1a5cff] px-4 text-sm font-semibold text-white hover:bg-[#1450e6] disabled:opacity-60";

function Section({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <section className={card}>
      <h2 className="text-lg font-bold text-[#0d1b52]">{title}</h2>
      <p className="mb-3 text-sm text-[#5b6786]">{hint}</p>
      {children}
    </section>
  );
}

export function JobRoles() {
  const roles = useLms<JobRole[]>("job-roles");
  const rules = useLms<Assignment[]>("role-assignments");
  const members = useLms<Member[]>("job-roles/members");
  const options = useLms<Options>("job-roles/options");
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [report, setReport] = useState<ImportResult[] | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (work: () => Promise<string>) => {
    setBusy(true);
    try {
      setNotice({ ok: true, text: await work() });
      await Promise.all([roles.reload(), rules.reload(), members.reload(), options.reload()]);
    } catch (e) {
      setNotice({ ok: false, text: (e as Error).message });
    }
    setBusy(false);
  };

  const submit = (handler: (form: FormData) => Promise<string>) => (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    run(async () => {
      const message = await handler(new FormData(form));
      form.reset();
      return message;
    });
  };

  const addRole = submit(async (form) => {
    await lms("job-roles", {
      body: { code: form.get("code"), title: form.get("title"), departmentId: form.get("departmentId") || null },
    });
    return "Job role added.";
  });

  const addRule = submit(async (form) => {
    const [kind, id] = String(form.get("target")).split(":");
    const saved = await lms<{ enrolled: number }>("role-assignments", {
      body: {
        courseId: form.get("courseId"),
        [kind === "role" ? "jobRoleId" : "departmentId"]: id,
        isMandatory: form.get("mandatory") === "on",
        dueDays: Number(form.get("dueDays")) || null,
        recertIntervalMonths: Number(form.get("recert")) || null,
      },
    });
    return `Assignment saved. ${saved.enrolled} enrolment(s) created.`;
  });

  const importCsv = submit(async (form) => {
    const file = form.get("file") as File;
    const results = await lms<ImportResult[]>("provisioning/employees", { body: { csv: await file.text() } });
    setReport(results);
    const failed = results.filter((r) => r.status === "failed").length;
    return `Imported ${results.length - failed} of ${results.length} rows.`;
  });

  const toggle = (member: Member, roleId: string) =>
    run(async () => {
      const next = member.jobRoleIds.includes(roleId)
        ? member.jobRoleIds.filter((id) => id !== roleId)
        : [...member.jobRoleIds, roleId];
      await lms(`job-roles/users/${member.userId}`, { method: "PUT", body: { jobRoleIds: next } });
      return `Job roles updated for ${member.fullName}. Matching training is being assigned.`;
    });

  const remove = (path: string, what: string) => {
    if (!window.confirm(`Delete ${what}? Existing enrolments are kept.`)) return;
    run(async () => {
      await lms(path, { method: "DELETE" });
      return "Deleted.";
    });
  };

  const error = roles.error || rules.error || members.error || options.error;

  return (
    <AppShell screenLabel="Job Roles">
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0d1b52] sm:text-3xl">Job Roles &amp; Auto-enrolment</h1>
          <p className="mt-1 text-sm text-[#5b6786]">Job roles decide which training each person gets. They are separate from sign-in permissions.</p>
        </div>
        {error && <p role="alert" className="rounded-md bg-[#fdecec] p-4 text-[#b42318]">{error}</p>}
        {notice && (
          <p role="status" className={`rounded-md p-3 text-sm ${notice.ok ? "bg-[#e8f7ee] text-[#15803d]" : "bg-[#fdecec] text-[#b42318]"}`}>
            {notice.text}
          </p>
        )}

        <Section title="Job roles" hint="For example Security Guard, QA Inspector or Machine Operator.">
          <form onSubmit={addRole} className="mb-3 flex flex-wrap gap-2">
            <input name="code" required placeholder="Code (e.g. QA-01)" aria-label="Job role code" className={field} />
            <input name="title" required placeholder="Title" aria-label="Job role title" className={`${field} min-w-[220px]`} />
            <select name="departmentId" aria-label="Department" className={field}>
              <option value="">No department</option>
              {options.data?.departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            <button type="submit" disabled={busy} className={primary}>
              Add job role
            </button>
          </form>
          <ul className="divide-y divide-[#eef2fa]">
            {roles.data?.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span>
                  <b className="text-[#0d1b52]">{r.title}</b> <span className="text-[#5b6786]">{r.code}</span>
                  {r.department && <span className="text-[#5b6786]"> · {r.department.name}</span>}
                </span>
                <span className="flex items-center gap-3 text-[#5b6786]">
                  {r._count.users} people
                  <button type="button" aria-label={`Delete ${r.title}`} onClick={() => remove(`job-roles/${r.id}`, `the job role "${r.title}"`)}>
                    <Trash2 className="h-4 w-4 text-[#c62828]" />
                  </button>
                </span>
              </li>
            ))}
            {roles.data && !roles.data.length && <li className="py-2 text-sm text-[#5b6786]">No job roles yet.</li>}
          </ul>
        </Section>

        <Section title="Automatic assignments" hint="Everyone with the job role, or in the department, is enrolled in the course.">
          <form onSubmit={addRule} className="mb-3 flex flex-wrap items-center gap-2">
            <select name="target" required aria-label="Job role or department" className={field} defaultValue="">
              <option value="" disabled>
                Job role or department…
              </option>
              <optgroup label="Job roles">
                {roles.data?.map((r) => (
                  <option key={r.id} value={`role:${r.id}`}>
                    {r.title}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Departments">
                {options.data?.departments.map((d) => (
                  <option key={d.id} value={`dept:${d.id}`}>
                    {d.name}
                  </option>
                ))}
              </optgroup>
            </select>
            <select name="courseId" required aria-label="Course" className={`${field} max-w-[320px]`} defaultValue="">
              <option value="" disabled>
                Course…
              </option>
              {options.data?.courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            <label className="flex items-center gap-1.5 text-sm text-[#0d1b52]">
              <input type="checkbox" name="mandatory" defaultChecked /> Mandatory
            </label>
            <input name="dueDays" type="number" min={1} placeholder="Due in days" aria-label="Due in days" className={`${field} w-32`} />
            <input name="recert" type="number" min={1} placeholder="Recert months" aria-label="Recertification interval in months" className={`${field} w-36`} />
            <button type="submit" disabled={busy} className={primary}>
              Assign
            </button>
          </form>
          <ul className="divide-y divide-[#eef2fa]">
            {rules.data?.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span>
                  <b className="text-[#0d1b52]">{a.jobRole?.title ?? a.department?.name}</b> → {a.course.title}
                  <span className="text-[#5b6786]">
                    {" "}
                    · {a.isMandatory ? "mandatory" : "optional"}
                    {a.dueDays ? ` · due in ${a.dueDays} days` : ""}
                    {a.recertIntervalMonths ? ` · every ${a.recertIntervalMonths} months` : ""}
                  </span>
                </span>
                <button type="button" aria-label="Delete assignment" onClick={() => remove(`role-assignments/${a.id}`, "this automatic assignment")}>
                  <Trash2 className="h-4 w-4 text-[#c62828]" />
                </button>
              </li>
            ))}
            {rules.data && !rules.data.length && <li className="py-2 text-sm text-[#5b6786]">No automatic assignments yet.</li>}
          </ul>
        </Section>

        <Section title="Import employees" hint="CSV (also usable for HR exports) with the header: email,full_name,department,job_roles,employee_id. Separate several job role codes with ;">
          <form onSubmit={importCsv} className="flex flex-wrap items-center gap-2">
            <input name="file" type="file" accept=".csv,text/csv" required aria-label="CSV file" className="text-sm" />
            <button type="submit" disabled={busy} className={primary}>
              Import and enrol
            </button>
          </form>
          {report && (
            <ul className="mt-3 max-h-56 overflow-auto text-sm">
              {report.map((r) => (
                <li key={r.row} className={r.status === "failed" ? "text-[#b42318]" : "text-[#3d4b6b]"}>
                  Row {r.row} {r.email}: {r.status === "failed" ? r.error : `${r.status}, ${r.enrolled} course(s) assigned`}
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="People" hint="Tick the job roles each person holds.">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-[#5b6786]">
                <tr>
                  <th className="py-2 pr-4">Name</th>
                  <th className="pr-4">Department</th>
                  <th>Job roles</th>
                </tr>
              </thead>
              <tbody>
                {members.data?.map((m) => (
                  <tr key={m.userId} className="border-t border-[#eef2fa]">
                    <td className="py-2 pr-4">
                      <b className="text-[#0d1b52]">{m.fullName}</b>
                      <div className="text-[#5b6786]">{m.email}</div>
                    </td>
                    <td className="pr-4">{m.department ?? "—"}</td>
                    <td>
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        {roles.data?.map((r) => (
                          <label key={r.id} className="flex items-center gap-1.5">
                            <input type="checkbox" checked={m.jobRoleIds.includes(r.id)} disabled={busy} onChange={() => toggle(m, r.id)} />
                            {r.title}
                          </label>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      </div>
    </AppShell>
  );
}
