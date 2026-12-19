"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays, CheckCircle2, Download, Eye, FileText, Info, Pencil, Plus, Trash2, Users, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { fmtDate } from "@/lib/studio/format";
import type { CertificateRequest, CertificateTemplate, IssuedCertificate } from "@/lib/studio/types";
import { StudioCertificate } from "../art";
import { BTN, BTN_LIGHT, BTN_WHITE, Badge, ConfirmModal, Field, INPUT, MUTED, Modal, NAVY, Pagination, SCARD, SearchBox, Select, Studio, StudioHero, UnderlineTabs, inputCls, useStudio } from "../kit";

type Tab = "issued" | "templates" | "requests";
const longDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

export function Certificates({ certificates, templates, requests }: { certificates: IssuedCertificate[]; templates: CertificateTemplate[]; requests: CertificateRequest[] }) {
  const { run } = useStudio();
  const [tab, setTab] = useState<Tab>("issued");
  const [q, setQ] = useState("");
  const [course, setCourse] = useState("All Courses");
  const [status, setStatus] = useState("All Statuses");
  const [time, setTime] = useState("All Time");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string | null>(null);
  const [templateId, setTemplateId] = useState<string>((templates.find((t) => t.id === "tpl-completion") ?? templates[0])?.id ?? "");
  const [editor, setEditor] = useState<null | { template?: CertificateTemplate }>(null);
  const [confirm, setConfirm] = useState<null | { title: string; body: string; confirm: string; run: () => Promise<unknown> }>(null);

  const sorted = useMemo(() => [...certificates].sort((a, b) => b.issueDate.localeCompare(a.issueDate) || a.id.localeCompare(b.id)), [certificates]);
  const latest = sorted[0] ? new Date(sorted[0].issueDate) : new Date();
  const sameMonth = (iso: string) => {
    const d = new Date(iso);
    return d.getUTCFullYear() === latest.getUTCFullYear() && d.getUTCMonth() === latest.getUTCMonth();
  };
  const courses = useMemo(() => ["All Courses", ...Array.from(new Set(certificates.map((c) => c.courseTitle))).sort()], [certificates]);
  const rows = sorted
    .filter((c) => !q.trim() || `${c.learnerName} ${c.email} ${c.courseTitle} ${c.id}`.toLowerCase().includes(q.trim().toLowerCase()))
    .filter((c) => course === "All Courses" || c.courseTitle === course)
    .filter((c) => status === "All Statuses" || c.status === status)
    .filter((c) => {
      if (time === "All Time") return true;
      const days = (latest.getTime() - new Date(c.issueDate).getTime()) / 86_400_000;
      return time === "This Month" ? sameMonth(c.issueDate) : time === "Last 3 Months" ? days <= 92 : days <= 365;
    });
  useEffect(() => setPage(1), [q, course, status, time]);
  const pages = Math.max(1, Math.ceil(rows.length / 10));
  const preview = certificates.find((c) => c.id === selected) ?? rows[0] ?? sorted[0];
  const tpl = templates.find((t) => t.id === templateId) ?? templates[0];
  const pending = requests.filter((r) => r.status === "Pending");

  return (
    <Studio>
      <StudioHero title="Certificate Management" screen="Screen 17" subtitle="Create, manage and issue certificates for your learners." tagline={["Teach", "Inspire", "Empower", "a Brighter Tomorrow"]} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { icon: <FileText className="h-7 w-7" />, v: certificates.length, l: "Certificates Issued", tone: "bg-[#efe7fd] text-[#7c3aed]" },
          { icon: <Users className="h-7 w-7" />, v: new Set(certificates.map((c) => c.email)).size, l: "Unique Learners", tone: "bg-[#e3ecfd] text-[#1a5cff]" },
          { icon: <CheckCircle2 className="h-7 w-7" />, v: certificates.filter((c) => sameMonth(c.issueDate)).length, l: "Issued This Month", tone: "bg-[#dcf5e6] text-[#16a34a]" },
        ].map((s) => (
          <div key={s.l} className={cn(SCARD, "flex items-center gap-4 p-4")}>
            <span className={cn("flex h-14 w-14 items-center justify-center rounded-xl", s.tone)}>{s.icon}</span>
            <span>
              <span className="block text-[26px] font-extrabold text-[#0b1f8f]">{s.v}</span>
              <span className={cn("block text-sm", NAVY)}>{s.l}</span>
            </span>
          </div>
        ))}
        <div className={cn(SCARD, "flex items-center justify-center p-4")}>
          <button type="button" onClick={() => setEditor({})} className={cn(BTN, "h-12 w-full whitespace-nowrap px-3 text-sm")}>
            <Plus className="h-5 w-5" /> Create Certificate Template
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <section className={cn(SCARD, "p-4")}>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <UnderlineTabs<Tab>
              value={tab}
              onChange={setTab}
              tabs={[
                { id: "issued", label: "Issued Certificates" },
                { id: "templates", label: `Templates (${templates.length})` },
                { id: "requests", label: `Pending Requests${pending.length ? ` (${pending.length})` : ""}` },
              ]}
            />
            {tab === "issued" && (
              <a href="/api/trainer/files/export-certificates" download className={cn(BTN_LIGHT, "mb-1 h-10 text-sm")}>
                <Download className="h-4 w-4" /> Export List
              </a>
            )}
          </div>

          {tab === "issued" && (
            <>
              <SearchBox value={q} onChange={setQ} placeholder="Search by learner name, email or course..." className="mt-4 max-w-md" />
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <Select value={course} onChange={setCourse} options={courses} label="Course" />
                <Select value={status} onChange={setStatus} options={["All Statuses", "Issued", "Revoked"]} label="Status" />
                <label className="relative block">
                  <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a5cff]" />
                  <select value={time} onChange={(e) => setTime(e.target.value)} aria-label="Issue date range" className={inputCls("h-10 appearance-none pl-9")}>
                    {["All Time", "This Month", "Last 3 Months", "Last 12 Months"].map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-[12px] [&_td]:whitespace-nowrap [&_td]:px-1.5 [&_th]:px-1.5">
                  <thead>
                    <tr className={cn("border-b border-[#e3e9f5] bg-[#f7f9fd] font-semibold", NAVY)}>
                      <th className="px-2 py-2">#</th>
                      <th className="px-2 py-2">Learner Name</th>
                      <th className="px-2 py-2">Course Title</th>
                      <th className="px-2 py-2">Issue Date</th>
                      <th className="px-2 py-2">Certificate ID</th>
                      <th className="px-2 py-2">Status</th>
                      <th className="px-2 py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.slice((page - 1) * 10, page * 10).map((c, i) => (
                      <tr key={c.id} className={cn("border-b border-[#eef2f8] text-[#0d1b52]", preview?.id === c.id && "bg-[#eef3ff]")}>
                        <td className="px-2 py-2">{(page - 1) * 10 + i + 1}</td>
                        <td className="px-2 py-2">{c.learnerName}</td>
                        <td className="px-2 py-2">{c.courseTitle}</td>
                        <td className="px-2 py-2">{fmtDate(c.issueDate)}</td>
                        <td className="px-2 py-2">{c.id}</td>
                        <td className="px-2 py-2">
                          <Badge>{c.status}</Badge>
                        </td>
                        <td className="px-2 py-2">
                          <button
                            type="button"
                            onClick={() => setSelected(c.id)}
                            aria-pressed={preview?.id === c.id}
                            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#dbe5f7] bg-[#f5f8ff] px-3 text-xs font-medium text-[#1a3fb8] hover:bg-[#e8f0ff]"
                          >
                            <Eye className="h-3.5 w-3.5 fill-[#1a3fb8] text-white" strokeWidth={2.4} /> View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {rows.length === 0 && <p className={cn("py-8 text-center text-sm", MUTED)}>No certificates match your filters.</p>}
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[13px] text-[#0d1b52]">
                <span>
                  Showing {rows.length ? (page - 1) * 10 + 1 : 0} - {Math.min(page * 10, rows.length)} of {rows.length} certificates
                </span>
                <Pagination page={page} pages={pages} onPage={setPage} />
              </div>
            </>
          )}

          {tab === "templates" && (
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {templates.map((t) => (
                <div key={t.id} className={cn("rounded-lg border p-3", t.id === tpl?.id ? "border-[#1a5cff] ring-2 ring-[#1a5cff]/20" : "border-[#e3e9f5]")}>
                  <button type="button" onClick={() => setTemplateId(t.id)} className="block w-full" aria-label={`Preview ${t.name}`}>
                    <StudioCertificate name="Learner Name" course="Course Title" date={longDate(new Date().toISOString())} title={t.title} message={t.message} signatory={t.signatory} accent={t.accent} className="rounded border border-[#eef2f8]" />
                  </button>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span>
                      <span className={cn("block text-sm font-semibold", NAVY)}>{t.name}</span>
                      <span className={cn("block text-xs", MUTED)}>Created {fmtDate(t.createdAt)}</span>
                    </span>
                    <span className="flex gap-1">
                      <a href={`/api/trainer/files/template-${t.id}`} download aria-label={`Download ${t.name} preview`} className="p-1.5 text-[#1a5cff] hover:bg-[#eef3fd]">
                        <Download className="h-4 w-4" />
                      </a>
                      <button type="button" aria-label={`Edit ${t.name}`} onClick={() => setEditor({ template: t })} className="p-1.5 text-[#1a5cff] hover:bg-[#eef3fd]">
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${t.name}`}
                        disabled={templates.length <= 1}
                        onClick={() => setConfirm({ title: "Delete template?", body: `"${t.name}" will be removed. Issued certificates are not affected.`, confirm: "Delete", run: () => run("certificate.template", { id: t.id, delete: true }, { success: "Template deleted." }) })}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-30"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </span>
                  </div>
                </div>
              ))}
              <button type="button" onClick={() => setEditor({})} className="flex min-h-[200px] flex-col items-center justify-center rounded-lg border-2 border-dashed border-[#bcd0f7] text-sm font-semibold text-[#1a3fb8] hover:bg-[#f7f9fd]">
                <Plus className="h-6 w-6" /> New Template
              </button>
            </div>
          )}

          {tab === "requests" && (
            <ul className="mt-4 divide-y divide-[#eef2f8]">
              {requests.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
                  <span className="min-w-0 flex-1">
                    <span className={cn("block text-sm font-semibold", NAVY)}>{r.learnerName}</span>
                    <span className={cn("block text-xs", MUTED)}>
                      {r.courseTitle} • requested {fmtDate(r.requestedAt)}
                    </span>
                  </span>
                  {r.status === "Pending" ? (
                    <>
                      <button type="button" onClick={() => run("certificate.request", { requestId: r.id, approve: false }, { success: "Request rejected." })} className={cn(BTN_WHITE, "h-9 text-sm text-rose-600")}>
                        <XCircle className="h-4 w-4" /> Reject
                      </button>
                      <button type="button" onClick={() => run("certificate.request", { requestId: r.id, approve: true }, { success: `Certificate issued to ${r.learnerName}.` })} className={cn(BTN, "h-9 text-sm")}>
                        <CheckCircle2 className="h-4 w-4" /> Approve &amp; Issue
                      </button>
                    </>
                  ) : (
                    <Badge>{r.status}</Badge>
                  )}
                </li>
              ))}
              {requests.length === 0 && <li className={cn("py-8 text-center text-sm", MUTED)}>No certificate requests.</li>}
            </ul>
          )}
        </section>

        <section className={cn(SCARD, "p-4")}>
          <div className="flex items-center justify-between">
            <h2 className={cn("text-[18px] font-bold", NAVY)}>Certificate Preview</h2>
            {tab === "templates" && tpl ? (
              <a href={`/api/trainer/files/template-${tpl.id}`} download className={cn(BTN_LIGHT, "h-10 text-sm")}>
                <Download className="h-4 w-4" /> Download
              </a>
            ) : (
              preview && (
                <a href={`/api/trainer/files/certificate-${preview.id}`} download className={cn(BTN_LIGHT, "h-10 text-sm")}>
                  <Download className="h-4 w-4" /> Download
                </a>
              )
            )}
          </div>
          {tpl && (
            <div className="relative mt-3">
              <StudioCertificate
                name={tab === "templates" || !preview ? "Learner Name" : preview.learnerName}
                course={tab === "templates" || !preview ? "Course Title" : preview.courseTitle}
                date={tab === "templates" || !preview ? longDate(new Date().toISOString()) : longDate(preview.issueDate)}
                title={tpl.title}
                message={tpl.message}
                signatory={tpl.signatory}
                accent={tpl.accent}
                className="rounded-lg border border-[#e3e9f5] shadow-sm"
              />
              {preview?.status === "Revoked" && tab === "issued" && <span className="absolute right-4 top-4 rotate-12 rounded border-2 border-rose-600 px-2 py-0.5 text-sm font-bold text-rose-600">REVOKED</span>}
            </div>
          )}
          <label className="mt-3 flex items-center gap-2 text-sm text-[#0d1b52]">
            Template:
            <select value={tpl?.id} onChange={(e) => setTemplateId(e.target.value)} className={inputCls("h-9 w-auto flex-1 py-1")} aria-label="Preview template">
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <p className="mt-3 flex gap-2 rounded-lg bg-[#eef3fd] p-3 text-[13px] text-[#26407f]">
            <Info className="mt-0.5 h-5 w-5 flex-none fill-[#1a5cff] text-white" />
            This is a preview of the certificate template. Learner details, course name and issue date will be automatically updated when the certificate is issued.
          </p>
          {tab === "issued" && preview && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#26407f]">
              <span>
                Viewing <span className="font-semibold text-[#0b1f8f]">{preview.id}</span> · {preview.learnerName}
              </span>
              {preview.status === "Issued" ? (
                <button
                  type="button"
                  onClick={() => setConfirm({ title: "Revoke certificate?", body: `${preview.learnerName}'s certificate ${preview.id} will no longer verify.`, confirm: "Revoke", run: () => run("certificate.status", { certificateId: preview.id, status: "Revoked" }, { success: "Certificate revoked." }) })}
                  className="font-medium text-rose-600 hover:underline"
                >
                  Revoke certificate
                </button>
              ) : (
                <button type="button" onClick={() => run("certificate.status", { certificateId: preview.id, status: "Issued" }, { success: "Certificate restored." })} className="font-medium text-[#1a5cff] hover:underline">
                  Restore certificate
                </button>
              )}
            </div>
          )}
        </section>
      </div>

      {editor && <TemplateEditor template={editor.template} onClose={() => setEditor(null)} onSaved={(id) => { setTemplateId(id); setTab("templates"); }} />}
      {confirm && <ConfirmModal title={confirm.title} body={confirm.body} confirm={confirm.confirm} danger onConfirm={confirm.run} onClose={() => setConfirm(null)} />}
    </Studio>
  );
}

function TemplateEditor({ template, onClose, onSaved }: { template?: CertificateTemplate; onClose: () => void; onSaved: (id: string) => void }) {
  const { run, busy } = useStudio();
  const [f, setF] = useState({
    name: template?.name ?? "",
    title: template?.title ?? "Certificate of Completion",
    message: template?.message ?? "We acknowledge your dedication and commitment to learning. Keep growing and make an impact!",
    accent: template?.accent ?? ("gold" as CertificateTemplate["accent"]),
    signatory: template?.signatory ?? "Dr. Arif Hossain",
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  return (
    <Modal title={template ? "Edit Certificate Template" : "Create Certificate Template"} onClose={onClose} wide>
      <form
        className="grid grid-cols-1 gap-4 md:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const res = await run<{ id: string }>("certificate.template", { ...f, id: template?.id }, { success: template ? "Template updated." : "Template created." });
          if (res?.id) {
            onSaved(res.id);
            onClose();
          }
        }}
      >
        <div className="space-y-3">
          <Field label="Template name" required>
            <input value={f.name} onChange={(e) => set("name", e.target.value)} maxLength={80} required className={INPUT} placeholder="e.g. Bootcamp Completion" />
          </Field>
          <Field label="Certificate title" required>
            <input value={f.title} onChange={(e) => set("title", e.target.value)} maxLength={80} required className={INPUT} />
          </Field>
          <Field label="Message" required hint={`${f.message.length}/300`}>
            <textarea value={f.message} onChange={(e) => set("message", e.target.value)} maxLength={300} rows={3} required className={INPUT} />
          </Field>
          <Field label="Signatory" required>
            <input value={f.signatory} onChange={(e) => set("signatory", e.target.value)} maxLength={80} required className={INPUT} />
          </Field>
          <div>
            <span className={cn("mb-1.5 block text-[13px] font-medium", NAVY)}>Accent colour</span>
            <div className="flex gap-2">
              {(["gold", "blue", "green", "purple"] as const).map((a) => (
                <button key={a} type="button" onClick={() => set("accent", a)} aria-pressed={f.accent === a} aria-label={a} className={cn("h-9 w-9 rounded-full ring-offset-2", f.accent === a && "ring-2 ring-[#1a5cff]")} style={{ background: { gold: "#d4a93a", blue: "#1a5cff", green: "#16a34a", purple: "#7c3aed" }[a] }} />
              ))}
            </div>
          </div>
        </div>
        <div>
          <span className={cn("mb-1.5 block text-[13px] font-medium", NAVY)}>Live preview</span>
          <StudioCertificate name="Learner Name" course="Course Title" date={longDate(new Date().toISOString())} title={f.title || "Certificate"} message={f.message} signatory={f.signatory} accent={f.accent} className="rounded-lg border border-[#e3e9f5]" />
        </div>
        <div className="flex justify-end gap-3 md:col-span-2">
          <button type="button" onClick={onClose} className={cn(BTN_LIGHT, "h-10")}>
            Cancel
          </button>
          <button type="submit" disabled={busy !== null} className={cn(BTN, "h-10")}>
            {template ? "Save Template" : "Create Template"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
