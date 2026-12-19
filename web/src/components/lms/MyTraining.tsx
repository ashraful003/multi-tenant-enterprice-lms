"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Award, BookOpen, Clock, PlayCircle, ShieldCheck } from "lucide-react";
import { SharedShell } from "@/components/layout/SharedShell";
import { Bar, BTN_OUTLINE, BTN_PRIMARY, CARD, Crumbs, NAVY, PageTitle, Panel, Pill, useToast } from "@/components/learner/kit";
import { formatDate, formatDuration, lms, useLms } from "@/lib/lmsClient";
import { cn } from "@/lib/utils";

interface Card {
  courseId: string;
  title: string;
  assignmentSource: "role_auto" | "admin_assigned" | "self_elective";
  isMandatory: boolean;
  dueAt: string | null;
  isOverdue: boolean;
  status: string;
  isRecertification: boolean;
  progressPct: number;
  passThresholdPct: number;
  segmentCount: number;
  segmentsCompleted: number;
  totalDurationSec: number;
}

interface Dashboard {
  user: { fullName: string; department: string | null; jobRoles: string[] };
  continueLearning: null | {
    courseId: string;
    segmentId: string;
    title: string;
    segmentTitle: string;
    segmentType: string;
    resumePositionSec: number;
    resumeSlidePage: number | null;
    coveragePct: number;
  };
  roleAssignedModules: Card[];
  electiveModules: Card[];
  otherAvailableModules: { courseId: string; title: string; summary: string | null; isEnrolled: boolean; totalDurationSec: number; segmentCount: number }[];
  certificates: { certificateNumber: string; title: string; issuedAt: string; expiresAt: string | null; state: string }[];
  certificatesSummary: { activeCount: number; expiringSoonCount: number; expiredCount: number };
}

const TABS = ["All", "Overdue", "In Progress", "Not Started", "Completed"] as const;
const inTab = (card: Card, tab: (typeof TABS)[number]) =>
  tab === "All" ||
  (tab === "Overdue" && card.isOverdue) ||
  (tab === "In Progress" && (card.status === "in_progress" || card.status === "pending_grading")) ||
  (tab === "Not Started" && card.status === "not_started") ||
  (tab === "Completed" && card.status === "completed");

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

function ModuleCard({ card, jobRoles }: { card: Card; jobRoles: string[] }) {
  return (
    <Link href={`/learn/training/${card.courseId}`} className={cn(CARD, "block p-4 transition-shadow hover:shadow-md")}>
      <div className="flex flex-wrap items-center gap-2">
        {card.isMandatory ? <Pill tone="blue">Mandatory</Pill> : <Pill tone="gray">Optional</Pill>}
        {card.assignmentSource === "role_auto" && jobRoles[0] && <Pill tone="purple">{jobRoles[0]}</Pill>}
        {card.isRecertification && <Pill tone="amber">Recertification</Pill>}
        {card.status === "pending_grading" && <Pill tone="amber">Awaiting grading</Pill>}
        {card.status === "completed" && <Pill tone="green">Completed</Pill>}
      </div>
      <h3 className={cn("mt-2 text-lg font-bold leading-snug", NAVY)}>{card.title}</h3>
      <div className="mt-2 flex items-center gap-3">
        <Bar value={card.progressPct} className="flex-1" />
        <span className="text-sm font-semibold text-[#3d4b6b]">{Math.round(card.progressPct)}%</span>
      </div>
      <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#5b6786]">
        {card.segmentCount > 0 && (
          <span>
            {card.segmentsCompleted}/{card.segmentCount} segments
          </span>
        )}
        {card.totalDurationSec > 0 && <span>{formatDuration(card.totalDurationSec)}</span>}
        <span>Pass ≥ {card.passThresholdPct}%</span>
        {card.dueAt && card.status !== "completed" && (
          <span className={cn("inline-flex items-center gap-1", card.isOverdue && "font-semibold text-[#c62828]")}>
            {card.isOverdue ? <AlertTriangle className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
            {card.isOverdue ? "Overdue since" : "Due"} {formatDate(card.dueAt)}
          </span>
        )}
      </p>
    </Link>
  );
}

function Training() {
  const { data, error, reload } = useLms<Dashboard>("learner/dashboard");
  const [tab, setTab] = useState<(typeof TABS)[number]>("All");
  const [busy, setBusy] = useState<string | null>(null);
  const toast = useToast();
  const router = useRouter();

  if (error) return <p role="alert" className="mt-6 rounded-md bg-[#fdecec] p-4 text-[#b42318]">{error}</p>;
  if (!data) return <p className="mt-6 text-[#5b6786]">Loading your training…</p>;

  const enroll = async (courseId: string) => {
    setBusy(courseId);
    try {
      await lms(`learner/courses/${courseId}/enroll`, { method: "POST", body: {} });
      toast("You're enrolled. It's listed under your electives.");
      await reload();
    } catch (e) {
      toast((e as Error).message);
    }
    setBusy(null);
  };

  const resume = data.continueLearning;
  const assigned = data.roleAssignedModules.filter((c) => inTab(c, tab));
  const alerts = data.certificates.filter((c) => c.state !== "ACTIVE" && c.state !== "RENEWED");

  return (
    <div className="mt-5 space-y-6">
      {resume && (
        <section className={cn(CARD, "flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-[#eef3ff] to-white p-6")}>
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-[#1a5cff]">Continue learning</p>
            <h2 className={cn("mt-1 text-2xl font-extrabold", NAVY)}>{resume.title}</h2>
            <p className="mt-1 text-[#3d4b6b]">
              {resume.segmentTitle} · {resume.segmentType === "doc_slide_group" ? `slide ${resume.resumeSlidePage}` : `at ${clock(resume.resumePositionSec)}`} ·{" "}
              {resume.coveragePct}% watched
            </p>
          </div>
          <button type="button" className={cn(BTN_PRIMARY, "h-11")} onClick={() => router.push(`/learn/training/${resume.courseId}?segment=${resume.segmentId}`)}>
            <PlayCircle className="h-5 w-5" /> Resume
          </button>
        </section>
      )}

      <Panel title="My Role Training">
        <div role="tablist" aria-label="Filter training" className="mb-4 flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={cn("rounded-full border px-3.5 py-1 text-sm font-medium", tab === t ? "border-[#1a5cff] bg-[#1a5cff] text-white" : "border-[#dbe5f7] text-[#1a3fb8]")}
            >
              {t} ({data.roleAssignedModules.filter((c) => inTab(c, t)).length})
            </button>
          ))}
        </div>
        {assigned.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {assigned.map((c) => (
              <ModuleCard key={c.courseId} card={c} jobRoles={data.user.jobRoles} />
            ))}
          </div>
        ) : (
          <p className="text-[#5b6786]">{data.roleAssignedModules.length ? "Nothing in this filter." : "No training has been assigned to you yet."}</p>
        )}
      </Panel>

      {data.electiveModules.length > 0 && (
        <Panel title="My Electives">
          <div className="grid gap-4 md:grid-cols-2">
            {data.electiveModules.map((c) => (
              <ModuleCard key={c.courseId} card={c} jobRoles={[]} />
            ))}
          </div>
        </Panel>
      )}

      <Panel title="Explore Other Modules">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.otherAvailableModules.map((m) => (
            <article key={m.courseId} className={cn(CARD, "flex flex-col p-4")}>
              <h3 className={cn("font-bold leading-snug", NAVY)}>{m.title}</h3>
              <p className="mt-1 line-clamp-2 flex-1 text-sm text-[#5b6786]">{m.summary}</p>
              <p className="mt-2 flex items-center gap-3 text-sm text-[#5b6786]">
                <BookOpen className="h-4 w-4" />
                {m.segmentCount ? `${m.segmentCount} segments · ` : ""}
                {formatDuration(m.totalDurationSec)}
              </p>
              {m.isEnrolled ? (
                <Link href={`/learn/training/${m.courseId}`} className={cn(BTN_OUTLINE, "mt-3 h-9 text-sm")}>
                  Open
                </Link>
              ) : (
                <button type="button" disabled={busy === m.courseId} onClick={() => enroll(m.courseId)} className={cn(BTN_OUTLINE, "mt-3 h-9 text-sm")}>
                  {busy === m.courseId ? "Enrolling…" : "Enroll"}
                </button>
              )}
            </article>
          ))}
          {!data.otherAvailableModules.length && <p className="text-[#5b6786]">No other modules are open for self-enrolment.</p>}
        </div>
      </Panel>

      <Panel title="My Certificates">
        <p className="mb-3 flex flex-wrap gap-4 text-sm text-[#3d4b6b]">
          <span>{data.certificatesSummary.activeCount} active</span>
          <span>{data.certificatesSummary.expiringSoonCount} expiring within 30 days</span>
          <span>{data.certificatesSummary.expiredCount} need recertification</span>
        </p>
        {alerts.map((c) => (
          <p key={c.certificateNumber} role="alert" className="mb-2 flex items-center gap-2 rounded-md bg-[#fff6e5] px-3 py-2 text-sm text-[#8a5a00]">
            <AlertTriangle className="h-4 w-4" />
            {c.title}: {c.state === "EXPIRING_SOON" ? `expires ${formatDate(c.expiresAt)}` : c.state === "RECERT_REQUIRED" ? "recertification required" : "revoked"}
          </p>
        ))}
        <ul className="divide-y divide-[#eef2fa]">
          {data.certificates.map((c) => (
            <li key={c.certificateNumber} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
              <span className="flex items-center gap-2">
                <Award className="h-5 w-5 text-[#f59e0b]" />
                <span className={cn("font-semibold", NAVY)}>{c.title}</span>
                <span className="text-sm text-[#5b6786]">
                  issued {formatDate(c.issuedAt)}
                  {c.expiresAt && ` · ${c.state === "RENEWED" ? "expired" : "valid until"} ${formatDate(c.expiresAt)}`}
                </span>
                {c.state === "RENEWED" && <Pill tone="gray">Renewed</Pill>}
                {c.state === "RECERT_REQUIRED" && <Pill tone="red">Recertification required</Pill>}
              </span>
              <span className="flex items-center gap-3 text-sm font-medium">
                <a className="text-[#1a5cff] hover:underline" href={`/api/lms/learner/certificates/${encodeURIComponent(c.certificateNumber)}/pdf`}>
                  Download PDF
                </a>
                <Link className="inline-flex items-center gap-1 text-[#1a5cff] hover:underline" href={`/verify/${encodeURIComponent(c.certificateNumber)}`}>
                  <ShieldCheck className="h-4 w-4" /> Verify link
                </Link>
              </span>
            </li>
          ))}
          {!data.certificates.length && <li className="py-2 text-[#5b6786]">Certificates appear here when you complete a module.</li>}
        </ul>
      </Panel>
    </div>
  );
}

export function MyTraining() {
  return (
    <SharedShell>
      <Crumbs items={[{ label: "Learner Web", href: "/learn" }, { label: "My Training" }]} />
      <PageTitle title="My Training" subtitle="Your role training, electives and certificates." className="mt-2" />
      <Training />
    </SharedShell>
  );
}
