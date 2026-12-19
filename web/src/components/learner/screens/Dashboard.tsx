"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BarChart3, BookOpen, CalendarDays, ChevronRight, Clock, FileText, Flame, Loader2, Lock, Star, Video } from "lucide-react";
import { SharedShell } from "@/components/layout/SharedShell";
import { recommendedCourses, registerDynamicCourses, type Course } from "@/lib/learner/catalog";
import { learnerTasks, type LearnerCertificate, type LearnerNotification } from "@/lib/learner/content";
import { courseProgress, firstName, formatMinutes, learningStreak, nextStep, quizPassed, type LearnerSnapshot } from "@/lib/learner/progress";
import { cn } from "@/lib/utils";
import { CourseCover, MiniMountains } from "../art";
import { BTN_PRIMARY, CARD, NAVY, Ring, postJson, useToast } from "../kit";
import { NotificationGlyph } from "./notificationGlyphs";

interface Props {
  snap: LearnerSnapshot;
  courses: Course[];
  certificates: LearnerCertificate[];
  name: string;
  notifications: (LearnerNotification & { read: boolean })[];
  learningMinutes: number;
  lessonsCompleted: number;
}

const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function Dashboard({ snap, courses, certificates, name, notifications, learningMinutes, lessonsCompleted }: Props) {
  const router = useRouter();
  const toast = useToast();
  const [enrolling, setEnrolling] = useState<string | null>(null);
  const [badge, setBadge] = useState<string | null>(null);

  useEffect(() => {
    if (courses?.length) {
      registerDynamicCourses(courses);
    }
  }, [courses]);

  const progress = useMemo(() => courses.map((c) => ({ course: c, p: courseProgress(snap, c), next: nextStep(snap, c) })), [snap, courses]);
  const inProgress = progress.filter((x) => x.p.status === "In Progress");
  const overall = progress.length ? Math.round(progress.reduce((s, x) => s + x.p.percent, 0) / progress.length) : 0;
  const pendingTasks = learnerTasks.filter((t) => t.status === "todo" && t.daysLeft && parseInt(t.daysLeft) <= 7);
  const upcomingExams = learnerTasks.filter((t) => t.type === "Exam" && t.status !== "completed");
  const todays = learnerTasks.filter((t) => t.status !== "completed").sort((a, b) => a.due.localeCompare(b.due)).slice(0, 3);
  const streak = learningStreak(snap.events);

  const weekly = useMemo(() => {
    const minutes = new Array(7).fill(0);
    const byKey = new Map(courses.map((c) => [c.id, c]));
    const since = Date.now() - 7 * 86_400_000;
    for (const e of snap.events) {
      const at = new Date(e.at);
      if (at.getTime() < since) continue;
      const lesson = byKey.get(e.courseId)?.modules.flatMap((m) => m.lessons).find((l) => l.id === e.lessonId);
      minutes[(at.getDay() + 6) % 7] += lesson?.minutes ?? 30;
    }
    return minutes;
  }, [snap.events, courses]);
  const maxWeekly = Math.max(60, ...weekly);

  const quizzesPassed = snap.quizAttempts.filter((a) => a.passed).length;
  const examPassed = courses.some((c) => c.modules.some((m) => m.quiz && /exam/i.test(m.quiz.title) && quizPassed(snap, c.id, m.quiz.id)));
  const badges = [
    { id: "quick", label: "Quick Learner", earned: lessonsCompleted >= 10, rule: "Complete 10 lessons.", color: "bg-[#fbbf24]", icon: <Star className="h-7 w-7 fill-[#b45309] text-[#b45309]" /> },
    { id: "consistent", label: "Consistent Learner", earned: streak >= 7, rule: "Learn 7 days in a row.", color: "bg-[#16a34a]", icon: <Star className="h-7 w-7 fill-[#fde68a] text-[#fde68a]" /> },
    { id: "task", label: "Task Master", earned: quizzesPassed >= 1, rule: "Pass your first quiz.", color: "bg-[#fbbf24]", icon: <Star className="h-7 w-7 text-[#b45309]" /> },
    { id: "exam", label: "Exam Ready", earned: examPassed, rule: "Pass a final exam.", color: "bg-[#e5e7eb]", icon: <Lock className="h-6 w-6 text-[#6b7280]" /> },
  ];

  async function startLearning(courseId: string) {
    setEnrolling(courseId);
    try {
      const res = await postJson<{ href: string }>("/api/learner/enroll", { courseId });
      toast("You're enrolled! Opening the course…");
      router.push(res.href);
      router.refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Couldn't enroll", "error");
      setEnrolling(null);
    }
  }

  const stats = [
    { value: inProgress.length, label: "Active Courses", hint: "Keep learning!", href: "/learn/courses?tab=in-progress", tone: "bg-[#eef4fd]", iconBg: "bg-[#dbe8fb] text-[#1a5cff]", icon: <BookOpen className="h-7 w-7" /> },
    { value: pendingTasks.length, label: "Pending Tasks", hint: "Due this week", href: "/learn/tasks?tab=todo", tone: "bg-[#fdf2ea]", iconBg: "bg-[#fde3cf] text-[#ea580c]", icon: <FileText className="h-7 w-7" /> },
    { value: upcomingExams.length, label: "Upcoming Exams", hint: "Be prepared", href: "/learn/tasks?type=Exam", tone: "bg-[#f1eefd]", iconBg: "bg-[#e3dcfb] text-[#6d28d9]", icon: <CalendarDays className="h-7 w-7" /> },
    { value: certificates.length, label: "Certificates Earned", hint: "Great progress!", href: "/learn/certificates", tone: "bg-[#eaf7ef]", iconBg: "bg-[#d3f0de] text-[#16a34a]", icon: <BadgeIcon /> },
  ];

  return (
    <SharedShell>
      <section className="relative -mx-4 -mt-5 overflow-hidden bg-[#a9cdf5] sm:-mx-6 lg:-mx-8">
        {/* photo backdrop (the text below is real text, not part of the image) */}
        <Image src="/images/learner-hero-bg.png" alt="" fill priority sizes="100vw" className="object-cover object-[72%_center]" />
        {/* keeps the title readable where the sky is bright on narrow screens */}
        <div className="absolute inset-y-0 left-0 w-[70%] bg-gradient-to-r from-white/45 via-white/15 to-transparent md:w-[45%]" aria-hidden="true" />
        <div className="relative grid min-h-[168px] gap-4 px-6 py-7 sm:px-8 md:grid-cols-[minmax(0,1fr)_auto_minmax(120px,1fr)] md:items-center">
          <div>
            <h1 className={cn("text-[30px] font-extrabold leading-tight tracking-tight sm:text-[38px]", NAVY)}>Learner Dashboard</h1>
            <p className="mt-1 text-lg font-medium text-[#0d1b52] sm:text-xl">Small steps. Big possibilities.</p>
            <p className="text-[15px] text-[#2d3c63]">Learn today for a brighter tomorrow.</p>
          </div>
          <blockquote className="hidden self-start pt-3 font-serif text-[19px] italic leading-snug text-[#1f2f5c] md:block">
            <span className="mr-1 text-2xl leading-none">&ldquo;</span>A better you
            <br />
            <span className="ml-4">builds a brighter tomorrow.</span>
            <span className="ml-0.5 text-2xl leading-none">&rdquo;</span>
            <footer className="mt-2 text-right font-sans text-sm font-semibold not-italic text-[#0d1b52]">— Proshikhon</footer>
          </blockquote>
          <p className="hidden justify-self-end text-left text-sm font-semibold uppercase leading-6 tracking-[0.18em] text-white [text-shadow:0_1px_6px_rgba(5,20,60,.75)] lg:block">
            Learn
            <br />
            Grow
            <br />
            Perform
            <span className="mt-1.5 block h-0.5 w-8 bg-white" />
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className={cn("group flex items-center gap-4 rounded-xl border border-[#e3e9f5] p-4 transition-shadow hover:shadow-md", s.tone)}>
            <span className={cn("flex h-14 w-14 flex-none items-center justify-center rounded-full", s.iconBg)}>{s.icon}</span>
            <span className="min-w-0 flex-1">
              <span className={cn("block text-2xl font-bold", NAVY)}>{s.value}</span>
              <span className={cn("block text-[15px] font-medium", NAVY)}>{s.label}</span>
              <span className="block text-sm text-[#4b5a7a]">{s.hint}</span>
            </span>
            <ChevronRight className="h-5 w-5 text-[#1a3fb8] transition-transform group-hover:translate-x-0.5" />
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_390px]">
        <section className={cn(CARD, "p-4")}>
          <Header title="Continue Learning" href="/learn/courses?tab=in-progress" />
          {inProgress.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#4b5a7a]">No courses in progress. Start one from My Courses.</p>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {inProgress.slice(0, 3).map(({ course, p, next }) => (
                <article key={course.id} className="flex flex-col overflow-hidden rounded-lg border border-[#e3e9f5]">
                  <Link href={`/learn/courses/${course.id}`} className="relative block">
                    <CourseCover art={course.cover} title={course.title} thumbnailFileId={course.thumbnailFileId} className="h-[92px]" />
                    <span className="absolute right-2 top-2 rounded bg-[#e3ecfd] px-2 py-0.5 text-xs font-medium text-[#1a3fb8]">In Progress</span>
                  </Link>
                  <div className="flex flex-1 flex-col p-2.5">
                    <h3 className={cn("text-sm font-bold", NAVY)}>{course.title}</h3>
                    <p className="mt-0.5 line-clamp-2 text-xs text-[#4b5a7a]">{course.summary}</p>
                    <div className="mt-auto flex items-center gap-2 pt-3 text-xs text-[#3d4b6b]">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#e5eaf2]">
                        <div className="h-full rounded-full bg-[#1a5cff]" style={{ width: `${p.percent}%` }} />
                      </div>
                      {p.percent}%
                    </div>
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1 text-xs text-[#3d4b6b]">
                        <Clock className="h-3.5 w-3.5" />
                        {formatMinutes(p.minutesLeft)} left
                      </span>
                      <Link href={next.href} className={cn(BTN_PRIMARY, "h-8 px-3 text-xs")}>
                        Continue <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className={cn(CARD, "p-4")}>
          <Header title="Today's Tasks" href="/learn/tasks" />
          <ul className="divide-y divide-[#eef2f8]">
            {todays.map((t) => {
              const days = parseInt(t.daysLeft ?? "99");
              const pill = days <= 3 ? { label: "Due Soon", cls: "bg-[#fde6e6] text-[#dc2626]" } : days <= 7 ? { label: "This Week", cls: "bg-[#e3ecfd] text-[#1a3fb8]" } : { label: "Upcoming", cls: "bg-[#efe7fd] text-[#6d28d9]" };
              return (
                <li key={t.id}>
                  <Link href={t.href} className="flex items-start gap-3 py-2.5 hover:bg-[#f8faff]">
                    <span className={cn("flex h-10 w-10 flex-none items-center justify-center rounded-lg", t.type === "Lesson" ? "bg-[#e3ecfd] text-[#1a5cff]" : "bg-[#fde6e6] text-[#ef4444]")}>
                      {t.type === "Lesson" ? <Video className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn("block text-sm font-semibold", NAVY)}>{t.title}</span>
                      <span className="block text-xs text-[#4b5a7a]">{t.course}</span>
                      <span className="mt-0.5 flex items-center gap-1 text-xs text-[#4b5a7a]">
                        <CalendarDays className="h-3.5 w-3.5" />
                        {t.dueLabel}
                      </span>
                    </span>
                    <span className={cn("flex-none rounded px-2.5 py-1 text-xs font-medium", pill.cls)}>{pill.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_520px]">
        <section id="progress" className={cn(CARD, "scroll-mt-24 p-4")}>
          <h2 className={cn("text-lg font-bold", NAVY)}>Learning Progress</h2>
          <div className="mt-3 grid grid-cols-1 items-center gap-5 md:grid-cols-[150px_1fr_200px]">
            <Ring value={overall} size={140} stroke={20} color="#1a5cff" track="#dbe8fb">
              <span className={cn("text-2xl font-bold", NAVY)}>{overall}%</span>
              <span className="text-xs text-[#4b5a7a]">
                Overall
                <br />
                Progress
              </span>
            </Ring>
            <div>
              <p className={cn("mb-2 text-sm font-semibold", NAVY)}>Weekly Activity</p>
              <div className="flex h-[120px] items-end gap-3 border-b border-[#e3e9f5] pb-1" role="img" aria-label="Minutes learned per day this week">
                {weekly.map((m, i) => (
                  <div key={weekDays[i]} className="flex flex-1 flex-col items-center justify-end" title={`${weekDays[i]}: ${m} min`}>
                    <div className={cn("w-full max-w-[18px] rounded-t", m ? "bg-[#1a5cff]" : "bg-[#dbe8fb]")} style={{ height: `${Math.max(8, (m / maxWeekly) * 100)}px` }} />
                  </div>
                ))}
              </div>
              <div className="mt-1 flex gap-3 text-[11px] text-[#4b5a7a]">
                {weekDays.map((d) => (
                  <span key={d} className="flex-1 text-center">
                    {d}
                  </span>
                ))}
              </div>
            </div>
            <ul className="space-y-3 rounded-lg bg-[#f3f7fd] p-4">
              <MiniStat icon={<Clock className="h-5 w-5 text-[#1a5cff]" />} value={formatMinutes(learningMinutes)} label="Total Learning Time" />
              <MiniStat icon={<BookOpen className="h-5 w-5 text-[#1a5cff]" />} value={String(inProgress.length)} label="Courses in Progress" />
              <MiniStat icon={<FileText className="h-5 w-5 text-[#16a34a]" />} value={String(lessonsCompleted)} label="Lessons Completed" />
            </ul>
          </div>
        </section>

        <section className={cn(CARD, "relative overflow-hidden p-4")}>
          <MiniMountains className="absolute right-0 top-0 h-24 w-44" />
          <h2 className={cn("text-lg font-bold", NAVY)}>Achievements &amp; Streak</h2>
          <div className="mt-2 flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#fff1e6]">
              <Flame className="h-7 w-7 fill-[#f97316] text-[#ea580c]" />
            </span>
            <div>
              <p className={cn("text-xl font-bold", NAVY)}>{streak}-day streak</p>
              <p className="text-sm text-[#3d4b6b]">{streak > 0 ? `Great consistency, ${firstName(name)}!` : "Complete a lesson today to start a streak."}</p>
            </div>
          </div>
          <p className="absolute right-6 top-12 hidden max-w-[150px] font-serif text-xs italic text-[#3d4b6b] sm:block">&ldquo;Progress today. Opportunities tomorrow.&rdquo;</p>
          <div className="mt-4 grid grid-cols-4 gap-2">
            {badges.map((b) => (
              <button key={b.id} type="button" onClick={() => setBadge(badge === b.id ? null : b.id)} className="group flex flex-col items-center gap-1.5 rounded-lg p-1 text-center hover:bg-[#f3f7fd]" aria-pressed={badge === b.id}>
                <span className={cn("flex h-12 w-12 items-center justify-center rounded-full", b.earned ? b.color : "bg-[#e5e7eb]")}>{b.earned ? b.icon : <Lock className="h-6 w-6 text-[#6b7280]" />}</span>
                <span className={cn("text-xs font-medium", NAVY)}>{b.label}</span>
              </button>
            ))}
          </div>
          {badge && (
            <p role="status" className="mt-2 rounded-md bg-[#f3f7fd] px-3 py-2 text-xs text-[#3d4b6b]">
              <strong className={NAVY}>{badges.find((b) => b.id === badge)!.label}:</strong> {badges.find((b) => b.id === badge)!.rule}{" "}
              {badges.find((b) => b.id === badge)!.earned ? "Earned ✓" : "Not earned yet."}
            </p>
          )}
        </section>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_520px]">
        <section className={cn(CARD, "p-4")}>
          <Header title="Recommended Courses" href="/learn/courses" />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {recommendedCourses.map((c) => {
              const enrolled = snap.enrolled.includes(c.id);
              return (
                <article key={c.id} className="rounded-lg border border-[#e3e9f5] p-2.5">
                  <div className="flex gap-3">
                    <CourseCover art={c.cover} title={c.title} thumbnailFileId={c.thumbnailFileId} className="h-[78px] w-[70px] flex-none rounded-md" />
                    <div className="min-w-0">
                      <h3 className={cn("text-[13px] font-bold leading-snug", NAVY)}>{c.title}</h3>
                      <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#4b5a7a]">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {c.recommendedTime}
                        </span>
                        <span className="flex items-center gap-1">
                          <BarChart3 className="h-3 w-3" />
                          {c.recommendedLevel}
                        </span>
                      </p>
                    </div>
                  </div>
                  {enrolled ? (
                    <Link href={`/learn/courses/${c.id}`} className="mt-2.5 flex h-8 items-center justify-center gap-1.5 rounded-md bg-[#eef3fd] text-xs font-medium text-[#1a3fb8] hover:bg-[#e2eafc]">
                      Continue <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startLearning(c.id)}
                      disabled={enrolling !== null}
                      className="mt-2.5 flex h-8 w-full items-center justify-center gap-1.5 rounded-md bg-[#eef3fd] text-xs font-medium text-[#1a3fb8] hover:bg-[#e2eafc] disabled:opacity-60"
                    >
                      {enrolling === c.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                      Start Learning <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        <section className={cn(CARD, "p-4")}>
          <Header title="Recent Notifications" href="/notifications" />
          <ul className="space-y-1">
            {notifications.map((n) => (
              <li key={n.id}>
                <Link href={n.href} className="flex items-start gap-3 rounded-md px-1 py-1.5 hover:bg-[#f8faff]">
                  <NotificationGlyph icon={n.icon} small />
                  <span className="min-w-0 flex-1">
                    <span className={cn("block text-[13px] font-semibold", NAVY)}>{n.title}</span>
                    <span className="block truncate text-xs text-[#4b5a7a]">{n.body}</span>
                  </span>
                  <span className="flex-none text-xs text-[#4b5a7a]">{n.time}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#eef2f8] pt-4 text-xs text-[#4b5a7a]">
        <span>© 2024 Proshikhon. All rights reserved.</span>
        <span className="flex gap-3">
          <Link href="/help#privacy" className="hover:text-[#1a3fb8]">
            Privacy
          </Link>
          |
          <Link href="/help#terms" className="hover:text-[#1a3fb8]">
            Terms
          </Link>
          |
          <Link href="/help" className="hover:text-[#1a3fb8]">
            Support
          </Link>
        </span>
      </footer>
    </SharedShell>
  );
}

function Header({ title, href }: { title: string; href: string }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className={cn("text-lg font-bold", NAVY)}>{title}</h2>
      <Link href={href} className="flex items-center gap-1.5 text-sm font-medium text-[#1a3fb8] hover:underline">
        View All <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}

function MiniStat({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <li className="flex items-start gap-3">
      <span className="mt-0.5">{icon}</span>
      <span>
        <span className={cn("block font-bold", NAVY)}>{value}</span>
        <span className="block text-xs text-[#4b5a7a]">{label}</span>
      </span>
    </li>
  );
}

function BadgeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7" aria-hidden="true">
      <circle cx="12" cy="9" r="6.5" fill="currentColor" />
      <path d="m9.2 9.2 2 2 3.8-3.8" stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <path d="m8 14-2 7 3-1.5 1.8 2.3L12 15M16 14l2 7-3-1.5-1.8 2.3L12 15" fill="currentColor" />
    </svg>
  );
}

