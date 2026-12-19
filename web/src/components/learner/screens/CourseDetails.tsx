"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BarChart3, Bookmark, BookOpen, CalendarDays, CheckCircle2, ChevronRight, Circle, CloudDownload, Clock, GraduationCap, Info, List, Loader2, Lock, Play, Share2, Users } from "lucide-react";
import { SharedShell } from "@/components/layout/SharedShell";
import { Avatar } from "@/components/common/Avatar";
import { getCourse, learnerHref, registerDynamicCourses, type Course, type Instructor } from "@/lib/learner/catalog";
import { courseReviews } from "@/lib/learner/content";
import { courseProgress, moduleProgress, moduleState, nextStep, type LearnerSnapshot } from "@/lib/learner/progress";
import { cn } from "@/lib/utils";
import { studioFileHref } from "@/lib/studio/format";
import { LessonSlide } from "../art";
import { VideoPlayer } from "../player";
import { BTN_PRIMARY, BTN_SOFT, CARD, Crumbs, Modal, NAVY, Pill, QuickAction, ReportIssueModal, ResourceRow, Stars, fileHref, postJson, shareLink, useToast } from "../kit";

type Tab = "overview" | "modules" | "instructors" | "reviews" | "resources";
type Review = { email: string; author: string; rating: number; body: string; createdAt: string; reply?: { body: string; at: string } | null };

export function CourseDetails({
  courseId,
  initialCourse,
  snap,
  enrolled,
  reviews: initialReviews,
  email,
  initialInstructor,
}: {
  courseId: string;
  initialCourse?: Course;
  snap: LearnerSnapshot;
  enrolled: boolean;
  reviews: Review[];
  email: string;
  initialInstructor?: Instructor;
}) {
  const baseCourse = initialCourse ?? getCourse(courseId);
  useEffect(() => {
    if (initialCourse) {
      registerDynamicCourses([initialCourse]);
    }
  }, [initialCourse]);

  const router = useRouter();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("overview");
  const [bookmarked, setBookmarked] = useState(snap.bookmarks.includes(`course:${courseId}`));
  const [report, setReport] = useState(false);
  const [certInfo, setCertInfo] = useState(false);
  const [preview, setPreview] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [reviews, setReviews] = useState(initialReviews);

  if (!baseCourse) {
    return (
      <SharedShell>
        <div className="p-8 text-center text-[#1f2f5c]">
          <h2 className="text-xl font-bold">Course Not Found</h2>
          <p className="mt-2 text-sm text-[#5b6479]">The requested course is not available.</p>
          <Link href="/learn/courses" className="mt-4 inline-block text-[#1a5cff] underline">
            Return to My Courses
          </Link>
        </div>
      </SharedShell>
    );
  }

  const course = initialInstructor ? { ...baseCourse, instructor: initialInstructor } : baseCourse;
  const p = courseProgress(snap, course);
  const next = nextStep(snap, course);

  async function toggleBookmark() {
    try {
      await postJson("/api/learner/bookmarks", { key: `course:${course.id}`, on: !bookmarked });
      setBookmarked(!bookmarked);
      toast(bookmarked ? "Removed from bookmarks" : "Course bookmarked");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn't update bookmark", "error");
    }
  }

  async function enroll() {
    setEnrolling(true);
    try {
      await postJson("/api/learner/enroll", { courseId: course.id });
      toast("You're enrolled!");
      router.refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn't enroll", "error");
    } finally {
      setEnrolling(false);
    }
  }

  const allReviews = [...reviews.map((r) => ({ author: r.author, rating: r.rating, time: new Date(r.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }), text: r.body, mine: r.email === email, reply: r.reply?.body })), ...courseReviews.map((r) => ({ ...r, mine: false }))];
  const statusTone = p.status === "Not Started" ? "gray" : "green";

  const tabs: { id: Tab; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "modules", label: `Modules (${course.modules.length})` },
    { id: "instructors", label: "Instructors" },
    { id: "reviews", label: `Reviews (${course.reviewsCount + reviews.length})` },
    { id: "resources", label: "Resources" },
  ];

  const info = [
    { icon: <GraduationCap className="h-5 w-5" />, label: "Category", value: course.category },
    { icon: <BarChart3 className="h-5 w-5" />, label: "Level", value: course.level },
    { icon: <Clock className="h-5 w-5" />, label: "Duration", value: course.durationLabel },
    { icon: <Users className="h-5 w-5" />, label: "Enrolled Learners", value: `${course.enrolledLearners.toLocaleString("en-US")} learners` },
    { icon: <CalendarDays className="h-5 w-5" />, label: "Last Updated", value: course.lastUpdated },
  ];

  return (
    <SharedShell>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Crumbs items={[{ label: "Learner Web", href: "/learn" }, { label: "My Courses", href: "/learn/courses" }, { label: "Course Details" }]} />
          <h1 className={cn("mt-2 text-[34px] font-extrabold leading-tight tracking-tight", NAVY)}>{course.title}</h1>
          <p className="mt-1 text-[17px] text-[#1a3fb8]">{course.subtitle}</p>
        </div>
        {enrolled && (
          <Pill tone={statusTone} className="mt-2 self-start px-4 py-2.5 text-lg sm:mr-56">
            {p.status === "Completed" ? <CheckCircle2 className="h-6 w-6" /> : <Play className="h-6 w-6 rounded-full bg-[#16a34a] fill-white p-1 text-white" />}
            {p.status}
          </Pill>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-5">
          <section className={cn(CARD, "grid gap-5 p-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]")}>
            <button type="button" onClick={() => setPreview(true)} className="group relative overflow-hidden rounded-lg" aria-label="Play course introduction">
              <LessonSlide cover={course.cover} title={course.title} tagline="Build • Practice • Create" thumbnailFileId={course.thumbnailFileId} className="aspect-[16/9]" />
              <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white/80 bg-black/30 transition-transform group-hover:scale-105">
                <Play className="ml-1 h-8 w-8 fill-white text-white" />
              </span>
            </button>
            <dl className="space-y-3.5 text-[15px]">
              <div className="flex items-start gap-3">
                <dt className="flex w-32 flex-none items-center gap-3 text-[#3d4b6b]">
                  <GraduationCap className="h-5 w-5 text-[#3d4b6b]" /> Instructor
                </dt>
                <dd className="flex items-center gap-2">
                  <Avatar name={course.instructor.name} src={course.instructor.avatarUrl} size="lg" />
                  <span>
                    <span className={cn("block font-semibold", NAVY)}>{course.instructor.name}</span>
                    <span className="block text-xs text-[#4b5a7a]">{course.instructor.title}</span>
                  </span>
                </dd>
              </div>
              {info.map((row) => (
                <div key={row.label} className="flex items-center gap-3">
                  <dt className="flex w-32 flex-none items-center gap-3 text-[#3d4b6b]">
                    <span className="text-[#3d4b6b]">{row.icon}</span>
                    {row.label}
                  </dt>
                  <dd className="text-[#1f2f5c]">{row.value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className={cn(CARD, "p-4 sm:p-5")}>
            <div className="flex overflow-x-auto border-b border-[#eef2f8]" role="tablist">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={cn("whitespace-nowrap border-b-[3px] px-6 py-3 text-[16px]", tab === t.id ? "border-[#1a5cff] font-semibold text-[#1a3fb8]" : "border-transparent text-[#3d4b6b] hover:text-[#0d1b52]")}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="pt-5">
              {tab === "overview" && (
                <div className="space-y-6 text-[16px] text-[#1f2f5c]">
                  <div>
                    <h2 className={cn("text-xl font-bold", NAVY)}>About This Course</h2>
                    <p className="mt-2 leading-relaxed">{course.about}</p>
                  </div>
                  <div>
                    <h2 className={cn("text-xl font-bold", NAVY)}>What You Will Learn</h2>
                    <ul className="mt-2 space-y-1.5">
                      {course.learn.map((l) => (
                        <li key={l} className="flex items-center gap-3">
                          <CheckCircle2 className="h-5 w-5 flex-none fill-[#16a34a] text-white" />
                          {l}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h2 className={cn("text-xl font-bold", NAVY)}>Course Requirements</h2>
                    <ul className="mt-2 space-y-1.5">
                      {course.requirements.map((r) => (
                        <li key={r} className="flex items-center gap-3">
                          <span className="ml-1.5 h-2 w-2 flex-none rounded-full bg-[#1f2f5c]" />
                          {r}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {tab === "modules" && (
                <ul className="divide-y divide-[#eef2f8]">
                  {course.modules.map((m) => {
                    const state = enrolled ? moduleState(snap, course, m) : "locked";
                    const mp = moduleProgress(snap, course, m);
                    const locked = state === "locked";
                    const content = (
                      <>
                        <span className={cn("flex h-11 w-11 flex-none items-center justify-center rounded-full font-semibold", state === "completed" ? "bg-[#dcf5e6] text-[#16a34a]" : locked ? "bg-[#eceef3] text-[#5b6479]" : "bg-[#e3ecfd] text-[#1a5cff]")}>
                          {state === "completed" ? <CheckCircle2 className="h-6 w-6" /> : locked ? <Lock className="h-5 w-5" /> : m.number}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={cn("block font-semibold", NAVY)}>
                            Module {m.number}: {m.title}
                          </span>
                          <span className="block text-sm text-[#4b5a7a]">
                            {m.lessons.length} lessons · {mp.done}/{mp.total} completed
                          </span>
                        </span>
                        <Pill tone={state === "completed" ? "green" : state === "in_progress" ? "amber" : locked ? "gray" : "blue"}>
                          {state === "completed" ? "Completed" : state === "in_progress" ? "In Progress" : locked ? "Locked" : "Not Started"}
                        </Pill>
                        {!locked && <ChevronRight className="h-5 w-5 text-[#1a5cff]" />}
                      </>
                    );
                    return (
                      <li key={m.id}>
                        {locked ? (
                          <div className="flex items-center gap-4 py-3 opacity-80" title="Complete the previous module to unlock">
                            {content}
                          </div>
                        ) : (
                          <Link href={learnerHref.mod(course.id, m.id)} className="flex items-center gap-4 py-3 hover:bg-[#f8faff]">
                            {content}
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}

              {tab === "instructors" && (
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <Avatar name={course.instructor.name} src={course.instructor.avatarUrl} className="!h-20 !w-20 !text-2xl" />
                  <div>
                    <h2 className={cn("text-xl font-bold", NAVY)}>{course.instructor.name}</h2>
                    <p className="text-[#4b5a7a]">{course.instructor.title}</p>
                    <p className="mt-3 leading-relaxed text-[#1f2f5c]">{course.instructor.bio}</p>
                    <div className="mt-4 flex flex-wrap gap-6 text-sm text-[#3d4b6b]">
                      <span className="flex items-center gap-1.5">
                        <BookOpen className="h-4 w-4 text-[#1a5cff]" /> {course.instructor.courses} courses
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Users className="h-4 w-4 text-[#1a5cff]" /> {course.instructor.learners} learners
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Stars value={course.instructor.rating} /> {course.instructor.rating}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {tab === "reviews" && <Reviews courseId={course.id} rating={course.rating} count={course.reviewsCount + reviews.length} items={allReviews} enrolled={enrolled} onSaved={setReviews} />}

              {tab === "resources" && (
                <ul className="space-y-1">
                  <ResourceRow id={`syllabus-${course.id}`} name="Course Syllabus (PDF)" format="PDF" />
                  {course.resources
                    .filter((r) => !/syllabus/i.test(r.name))
                    .map((r) => (
                      <ResourceRow key={r.id} id={r.id} name={r.name} format={r.format} />
                    ))}
                  {course.modules.slice(0, 3).flatMap((m) => m.resources.slice(0, 1).map((r) => <ResourceRow key={r.id} id={r.id} name={`Module ${m.number}: ${r.name}`} format={r.format} />))}
                </ul>
              )}
            </div>
          </section>
        </div>

        <aside className="flex flex-col gap-5">
          <section className={cn(CARD, "p-5")}>
            {enrolled ? (
              <>
                <div className="flex items-center justify-between">
                  <h2 className={cn("text-lg font-bold", NAVY)}>Your Progress</h2>
                  <span className={cn("text-lg font-semibold", NAVY)}>{p.percent}%</span>
                </div>
                <div className="mt-3 h-3 overflow-hidden rounded-full bg-[#e5eaf2]">
                  <div className="h-full rounded-full bg-[#16a34a]" style={{ width: `${p.percent}%` }} />
                </div>
                <ul className="mt-4 space-y-3">
                  <ProgressRow tone="bg-[#dcf5e6] text-[#16a34a]" value={`${p.modulesCompleted} / ${p.totalModules}`} label="Modules Completed" icon={<BookOpen className="h-5 w-5" />} />
                  <ProgressRow tone="bg-[#fff1d6] text-[#f59e0b]" value={`${p.completedLessons} / ${p.totalLessons}`} label="Lessons Completed" icon={<List className="h-5 w-5" />} />
                  <ProgressRow tone="bg-[#e3ecfd] text-[#1a5cff]" value={`${p.assignmentsSubmitted} / ${p.totalAssignments}`} label="Assignments Submitted" icon={<CloudDownload className="h-5 w-5 rotate-180" />} />
                  <ProgressRow tone="bg-[#eceef3] text-[#5b6479]" value={`${p.examsPassed} / ${p.totalExams}`} label={course.modules.some((m) => m.quiz && /exam/i.test(m.quiz.title)) ? "Exam Completed" : "Quizzes Passed"} icon={<CheckCircle2 className="h-5 w-5" />} />
                </ul>
                <Link href={next.href} className={cn(BTN_PRIMARY, "mt-5 h-12 w-full text-[16px]")}>
                  <Play className="h-5 w-5 rounded-full bg-white fill-[#1a5cff] p-0.5 text-[#1a5cff]" />
                  {p.status === "Completed" ? "Review Course" : p.status === "Not Started" ? "Start Learning" : "Continue Learning"}
                </Link>
                <Link href={learnerHref.path(course.id)} className={cn(BTN_SOFT, "mt-3 h-11 w-full text-[15px]")}>
                  <List className="h-5 w-5" />
                  View Learning Path
                </Link>
              </>
            ) : (
              <>
                <h2 className={cn("text-lg font-bold", NAVY)}>Start this course</h2>
                <p className="mt-2 text-sm text-[#3d4b6b]">Enroll to track your progress, take quizzes and earn a certificate.</p>
                <button type="button" onClick={enroll} disabled={enrolling} className={cn(BTN_PRIMARY, "mt-4 h-12 w-full text-[16px]")}>
                  {enrolling && <Loader2 className="h-4 w-4 animate-spin" />}
                  Enroll Now
                </button>
              </>
            )}
          </section>

          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Quick Actions</h2>
            <ul className="mt-2">
              <QuickAction icon={<Bookmark className={cn("h-5 w-5 text-[#1a5cff]", bookmarked && "fill-[#1a5cff]")} />} onClick={toggleBookmark}>
                {bookmarked ? "Bookmarked" : "Bookmark Course"}
              </QuickAction>
              <li>
                <a href={fileHref(`syllabus-${course.id}`)} download className="flex w-full items-center gap-4 rounded-md px-1 py-2 text-[15px] font-medium text-[#1a3fb8] hover:bg-[#f3f7ff]">
                  <span className="flex h-6 w-6 items-center justify-center">
                    <CloudDownload className="h-5 w-5 fill-[#1a5cff] text-white" />
                  </span>
                  Download Syllabus
                </a>
              </li>
              <QuickAction icon={<Share2 className="h-5 w-5 text-[#1a5cff]" />} onClick={() => shareLink(learnerHref.course(course.id), course.title, toast)}>
                Share Course
              </QuickAction>
              <QuickAction icon={<Info className="h-5 w-5 fill-[#1a5cff] text-white" />} onClick={() => setReport(true)}>
                Report an Issue
              </QuickAction>
            </ul>
          </section>

          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Certificate</h2>
            <div className="mt-3 flex items-center gap-4">
              <span className="flex h-16 w-16 flex-none items-center justify-center rounded-full bg-[#dcf5e6]">
                <CertIcon />
              </span>
              <p className="text-sm text-[#3d4b6b]">Complete all modules, assignments and the final exam to earn a certificate.</p>
            </div>
            <button type="button" onClick={() => setCertInfo(true)} className={cn(BTN_SOFT, "mt-4 h-11 w-full text-[15px]")}>
              View Certificate Requirements
            </button>
          </section>
        </aside>
      </div>

      {preview && (
        <Modal title={`${course.title} — Introduction`} onClose={() => setPreview(false)} wide>
          {course.promoVideo?.fileId ? (
            <div className="space-y-3">
              <video
                src={studioFileHref(course.promoVideo.fileId, true)}
                controls
                autoPlay
                className="aspect-video w-full rounded-xl bg-black shadow-inner"
              />
              <p className="text-sm font-medium text-[#0d1b52]">{course.promoVideo.name}</p>
            </div>
          ) : (
            <VideoPlayer label="Course introduction video" durationSec={150} art={<LessonSlide cover={course.cover} title={course.title} tagline="Build • Practice • Create" thumbnailFileId={course.thumbnailFileId} />} />
          )}
          <p className="mt-3 text-sm text-[#3d4b6b]">{course.about}</p>
        </Modal>
      )}
      {report && <ReportIssueModal context={course.title} onClose={() => setReport(false)} />}
      {certInfo && (
        <Modal title="Certificate Requirements" onClose={() => setCertInfo(false)}>
          <ul className="space-y-3">
            {[
              { label: "Complete all modules", done: p.modulesCompleted === p.totalModules, detail: `${p.modulesCompleted} of ${p.totalModules} modules` },
              { label: "Submit all assignments", done: p.assignmentsSubmitted === p.totalAssignments, detail: `${p.assignmentsSubmitted} of ${p.totalAssignments} submitted` },
              { label: "Pass the quizzes and final exam", done: p.examsPassed === p.totalExams, detail: `${p.examsPassed} of ${p.totalExams} passed` },
            ].map((r) => (
              <li key={r.label} className="flex items-start gap-3">
                {r.done ? <CheckCircle2 className="mt-0.5 h-5 w-5 flex-none fill-[#16a34a] text-white" /> : <Circle className="mt-0.5 h-5 w-5 flex-none text-[#9aa6bd]" />}
                <span>
                  <span className={cn("block font-medium", NAVY)}>{r.label}</span>
                  <span className="block text-sm text-[#4b5a7a]">{r.detail}</span>
                </span>
              </li>
            ))}
          </ul>
          <Link href="/learn/certificates" className={cn(BTN_SOFT, "mt-5 h-10 w-full text-sm")}>
            View My Certificates
          </Link>
        </Modal>
      )}
    </SharedShell>
  );
}

function ProgressRow({ tone, value, label, icon }: { tone: string; value: string; label: string; icon: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3">
      <span className={cn("flex h-11 w-11 flex-none items-center justify-center rounded-full", tone)}>{icon}</span>
      <span>
        <span className={cn("block font-semibold", NAVY)}>{value}</span>
        <span className="block text-sm text-[#3d4b6b]">{label}</span>
      </span>
    </li>
  );
}

function CertIcon() {
  return (
    <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
      <rect x="4" y="6" width="24" height="18" rx="2" fill="#16a34a" />
      <rect x="8" y="10" width="10" height="2" rx="1" fill="#fff" />
      <rect x="8" y="14" width="8" height="2" rx="1" fill="#fff" />
      <circle cx="22" cy="18" r="4" fill="#fff" />
      <circle cx="22" cy="18" r="2" fill="#16a34a" />
    </svg>
  );
}

function Reviews({
  courseId,
  rating,
  count,
  items,
  enrolled,
  onSaved,
}: {
  courseId: string;
  rating: number;
  count: number;
  items: { author: string; rating: number; time: string; text: string; mine: boolean; reply?: string }[];
  enrolled: boolean;
  onSaved: (r: Review[]) => void;
}) {
  const toast = useToast();
  const mine = items.find((i) => i.mine);
  const [stars, setStars] = useState(mine?.rating ?? 0);
  const [text, setText] = useState(mine?.text ?? "");
  const [saving, setSaving] = useState(false);
  const dist = [5, 4, 3, 2, 1].map((s) => ({ s, pct: [72, 20, 5, 2, 1][5 - s] }));

  async function save() {
    setSaving(true);
    try {
      const res = await postJson<{ reviews: Review[] }>("/api/learner/reviews", { courseId, rating: stars, body: text });
      onSaved(res.reviews);
      toast(mine ? "Your review was updated" : "Thanks for your review!");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn't save your review", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-5 sm:flex-row">
        <div className="text-center sm:w-40">
          <p className={cn("text-5xl font-bold", NAVY)}>{rating.toFixed(1)}</p>
          <Stars value={rating} size="h-5 w-5" />
          <p className="mt-1 text-sm text-[#4b5a7a]">{count} reviews</p>
        </div>
        <ul className="flex-1 space-y-1.5">
          {dist.map((d) => (
            <li key={d.s} className="flex items-center gap-3 text-sm text-[#3d4b6b]">
              <span className="w-10">{d.s} star</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#e5eaf2]">
                <div className="h-full rounded-full bg-[#f0a30a]" style={{ width: `${d.pct}%` }} />
              </div>
              <span className="w-9 text-right">{d.pct}%</span>
            </li>
          ))}
        </ul>
      </div>

      {enrolled && (
        <div className="rounded-lg border border-[#e3e9f5] bg-[#f8faff] p-4">
          <p className={cn("font-semibold", NAVY)}>{mine ? "Update your review" : "Write a review"}</p>
          <div className="mt-2 flex gap-1" role="radiogroup" aria-label="Your rating">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={stars === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setStars(n)}>
                <svg viewBox="0 0 24 24" className={cn("h-7 w-7", n <= stars ? "text-[#f0a30a]" : "text-[#d6deeb]")}>
                  <path fill="currentColor" d="m12 2.8 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8Z" />
                </svg>
              </button>
            ))}
          </div>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={1000} placeholder="What did you like? What could be better? (at least 10 characters)" className="mt-2 w-full rounded-md border border-[#cfd8e8] bg-white px-3 py-2 text-[15px] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20" />
          <div className="mt-2 flex justify-end">
            <button type="button" onClick={save} disabled={saving || stars === 0 || text.trim().length < 10} className={cn(BTN_PRIMARY, "h-10 text-sm")}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {mine ? "Update Review" : "Post Review"}
            </button>
          </div>
        </div>
      )}

      <ul className="divide-y divide-[#eef2f8]">
        {items.map((r, i) => (
          <li key={`${r.author}-${i}`} className="flex gap-3 py-4">
            <Avatar name={r.author} />
            <div>
              <p className={cn("font-semibold", NAVY)}>
                {r.author} {r.mine && <span className="ml-1 rounded bg-[#e3ecfd] px-1.5 py-0.5 text-xs font-medium text-[#1a3fb8]">You</span>}
              </p>
              <p className="flex items-center gap-2 text-xs text-[#4b5a7a]">
                <Stars value={r.rating} /> {r.time}
              </p>
              <p className="mt-1.5 text-[15px] text-[#1f2f5c]">{r.text}</p>
              {r.reply && (
                <p className="mt-2 rounded-md border-l-4 border-[#1a5cff] bg-[#eef3fd] px-3 py-2 text-sm text-[#1f2f5c]">
                  <span className="font-semibold text-[#1a3fb8]">Instructor reply:</span> {r.reply}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
