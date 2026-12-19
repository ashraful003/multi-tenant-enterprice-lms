"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { BarChart3, BookOpen, CalendarDays, CheckCircle2, ChevronLeft, Copy, Download, ExternalLink, Eye, FileBadge, FolderOpen, Link2, Maximize, Printer, Quote, Search, Share2, ShieldCheck, User, Loader2 } from "lucide-react";
import { SharedShell } from "@/components/layout/SharedShell";
import { useSession } from "@/components/providers/SessionProvider";
import { learnerHref } from "@/lib/learner/catalog";
import type { LearnerCertificate } from "@/lib/learner/content";
import { cn } from "@/lib/utils";
import { CertificateDocument, CertificateThumb, Confetti, MiniMountains, Seal } from "../art";
import { BTN_OUTLINE, BTN_PRIMARY, CARD, Crumbs, Modal, NAVY, NeedHelp, fileHref, useToast } from "../kit";

type Tab = "all" | "course" | "exam";

export function MyCertificates({ certificates }: { certificates: LearnerCertificate[] }) {
  const { user } = useSession();
  const [tab, setTab] = useState<Tab>("all");
  const [query, setQuery] = useState("");
  const [verify, setVerify] = useState(false);
  const course = certificates.filter((c) => c.kind === "course");
  const exam = certificates.filter((c) => c.kind === "exam");
  const q = query.trim().toLowerCase();
  const visible = certificates.filter((c) => (tab === "all" ? true : c.kind === tab)).filter((c) => !q || `${c.title} ${c.typeLabel} ${c.description}`.toLowerCase().includes(q));

  return (
    <SharedShell>
      <Crumbs items={[{ label: "LearnerWeb", href: "/learn" }, { label: "My Certificates" }]} />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_356px]">
        <div className="flex min-w-0 flex-col gap-5">
          <section className="relative flex items-center gap-8 overflow-hidden rounded-xl bg-gradient-to-r from-[#e8f0fd] to-[#eef4fe] px-8 py-6">
            <div className="relative h-36 w-40 flex-none">
              <Confetti />
              <svg viewBox="0 0 120 120" className="relative h-full w-full" aria-hidden="true">
                <path d="M30 22h60v10c0 20-12 34-30 36-18-2-30-16-30-36Z" fill="#fbbf24" />
                <path d="M30 26H16c0 14 8 24 20 26M90 26h14c0 14-8 24-20 26" stroke="#f59e0b" strokeWidth="6" fill="none" />
                <path d="m60 30 5 10 11 1.5-8 7.5 2 11-10-5.5-10 5.5 2-11-8-7.5 11-1.5Z" fill="#fff" />
                <rect x="54" y="68" width="12" height="16" fill="#f59e0b" />
                <rect x="34" y="88" width="52" height="16" rx="4" fill="#1e3a8a" />
              </svg>
            </div>
            <div>
              <h1 className={cn("text-[34px] font-extrabold leading-tight tracking-tight", NAVY)}>Your Achievements Matter!</h1>
              <p className="mt-2 max-w-[460px] text-[18px] leading-relaxed text-[#1f3a9f]">Here are your earned certificates. Keep learning and unlock new opportunities!</p>
            </div>
          </section>

          <h2 className={cn("text-[26px] font-bold", NAVY)}>My Certificates</h2>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="flex flex-wrap gap-2 lg:flex-nowrap" role="tablist">
              {[
                { id: "all" as Tab, label: `All Certificates (${certificates.length})` },
                { id: "course" as Tab, label: `Course Certificates (${course.length})` },
                { id: "exam" as Tab, label: `Exam Certificates (${exam.length})` },
              ].map((t) => (
                <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={cn("h-11 whitespace-nowrap rounded-full border px-4 text-[14px]", tab === t.id ? "border-[#1a5cff] bg-[#eef3fd] font-semibold text-[#1a3fb8]" : "border-[#e3e9f5] bg-white text-[#1f2f5c] hover:bg-[#f3f7ff]")}>
                  {t.label}
                </button>
              ))}
            </div>
            <label className="relative lg:ml-auto lg:w-52">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#3d4b6b]" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search certificates..." aria-label="Search certificates" className="h-11 w-full rounded-md border border-[#cfd8e8] pl-10 pr-3 text-[15px] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20" />
            </label>
          </div>

          <ul className="space-y-3">
            {visible.length === 0 && <li className={cn(CARD, "p-10 text-center text-sm text-[#4b5a7a]")}>{certificates.length ? "No certificates match your search." : "No certificates yet. Finish a course to earn one."}</li>}
            {visible.map((c) => (
              <li key={c.id} className={cn(CARD, "flex flex-col gap-5 px-4 py-3 md:flex-row md:items-center")}>
                <Link href={`/learn/certificates/${c.id}`} className="flex-none">
                  <CertificateThumb theme={c.theme} name={user.name} title={c.title} date={c.issued} passed={c.kind === "exam"} className="h-[122px] w-[172px] drop-shadow-sm" />
                </Link>
                <div className="min-w-0 flex-1">
                  <h3 className={cn("text-[18px] font-bold leading-snug", NAVY)}>{c.title}</h3>
                  <p className="text-[15px] text-[#1a3fb8]">{c.typeLabel}</p>
                  <p className="mt-0.5 text-[14px] leading-snug text-[#3d4b6b]">{c.description}</p>
                  <p className="mt-2 flex flex-wrap items-center gap-5 text-[14px] text-[#3d4b6b]">
                    <span className="flex items-center gap-2">
                      <CalendarDays className="h-5 w-5" /> {c.issued}
                    </span>
                    <span className="flex items-center gap-2 rounded-full bg-[#dcf5e6] px-4 py-1 text-[#166534]">
                      <CheckCircle2 className="h-5 w-5 fill-[#16a34a] text-white" /> {c.status}
                    </span>
                  </p>
                </div>
                <div className="flex flex-none flex-row gap-3 md:w-[164px] md:flex-col">
                  <a href={fileHref(`certificate-${c.id}`)} download className={cn(BTN_PRIMARY, "h-11 flex-1 text-[16px] md:flex-none")}>
                    <Download className="h-5 w-5" /> Download
                  </a>
                  <Link href={`/learn/certificates/${c.id}`} className={cn(BTN_OUTLINE, "h-10 flex-1 whitespace-nowrap px-2 text-[14px] md:flex-none")}>
                    <Eye className="h-5 w-5 flex-none text-[#1a3fb8]" strokeWidth={2.5} /> View Certificate
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <aside className="flex flex-col gap-5">
          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Certificate Summary</h2>
            <div className="mt-3 flex items-center gap-5">
              <span className="flex h-24 w-24 items-center justify-center rounded-full bg-[#e3ecfd]">
                <Seal className="h-16 w-16" />
              </span>
              <span>
                <span className={cn("block text-[44px] font-bold leading-none", NAVY)}>{certificates.length}</span>
                <span className="block text-[17px] text-[#1f2f5c]">Certificates Earned</span>
              </span>
            </div>
            <ul className="mt-4 space-y-3 text-[17px] text-[#1f2f5c]">
              <li className="flex items-center gap-4">
                <CheckCircle2 className="h-6 w-6 fill-[#16a34a] text-white" /> <strong className="w-6">{course.length}</strong> Course Certificates
              </li>
              <li className="flex items-center gap-4">
                <ShieldCheck className="h-6 w-6 fill-[#1a5cff] text-white" /> <strong className="w-6">{exam.length}</strong> Exam Certificate{exam.length === 1 ? "" : "s"}
              </li>
            </ul>
          </section>
          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Quick Links</h2>
            <ul className="mt-2">
              <li>
                <a href={fileHref("certificates-all")} download className="flex items-center gap-4 rounded-md px-1 py-2 text-[16px] font-medium text-[#1a3fb8] hover:bg-[#f3f7ff]">
                  <Download className="h-6 w-6 text-[#1a5cff]" /> Download All Certificates
                </a>
              </li>
              <li>
                <Link href="/learn/courses" className="flex items-center gap-4 rounded-md px-1 py-2 text-[16px] font-medium text-[#1a3fb8] hover:bg-[#f3f7ff]">
                  <FolderOpen className="h-6 w-6 fill-[#1a5cff] text-[#1a5cff]" /> My Courses
                </Link>
              </li>
              <li>
                <Link href="/learn#progress" className="flex items-center gap-4 rounded-md px-1 py-2 text-[16px] font-medium text-[#1a3fb8] hover:bg-[#f3f7ff]">
                  <BarChart3 className="h-6 w-6 text-[#1a5cff]" strokeWidth={3} /> View Learning Progress
                </Link>
              </li>
              <li>
                <button type="button" onClick={() => setVerify(true)} className="flex w-full items-center gap-4 rounded-md px-1 py-2 text-left text-[16px] font-medium text-[#1a3fb8] hover:bg-[#f3f7ff]">
                  <ExternalLink className="h-6 w-6 text-[#1a5cff]" /> Verify a Certificate
                </button>
              </li>
            </ul>
          </section>
          <NeedHelp text="If you have any questions about your certificates, we're here to help!" />
          <section className="relative overflow-hidden rounded-xl bg-[#eef3fd] p-5">
            <div className="relative flex gap-3 pr-10">
              <Quote className="mt-1 h-7 w-7 flex-none fill-[#1a5cff] text-[#1a5cff]" />
              <div>
                <p className={cn("text-[17px] font-semibold leading-snug", NAVY)}>&ldquo;Education is the key to unlocking a brighter future.&rdquo;</p>
                <p className="mt-2 text-[15px] text-[#3d4b6b]">— Keep Learning!</p>
              </div>
            </div>
            <div className="h-12" />
            <MiniMountains className="absolute -bottom-1 right-0 h-20 w-40" />
          </section>
        </aside>
      </div>
      {verify && <VerifyModal certificates={certificates} onClose={() => setVerify(false)} />}
    </SharedShell>
  );
}

function VerifyModal({ certificates, onClose }: { certificates: LearnerCertificate[]; onClose: () => void }) {
  const [id, setId] = useState("");
  const [result, setResult] = useState<LearnerCertificate | null | undefined>(undefined);
  return (
    <Modal title="Verify a Certificate" onClose={onClose}>
      <p className="text-[15px] text-[#3d4b6b]">Enter a certificate ID (for example {certificates[0]?.id ?? "PR-WD-2026-0001"}) to confirm it was issued by Proshikhon.</p>
      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setResult(certificates.find((c) => c.id.toUpperCase() === id.trim().toUpperCase()) ?? null);
        }}
      >
        <input value={id} onChange={(e) => setId(e.target.value)} placeholder="Certificate ID" aria-label="Certificate ID" className="h-11 flex-1 rounded-md border border-[#cfd8e8] px-3 text-[15px] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20" />
        <button type="submit" disabled={!id.trim()} className={cn(BTN_PRIMARY, "h-11")}>
          Verify
        </button>
      </form>
      {result === null && <p className="mt-4 rounded-lg bg-[#fdeeee] p-3 text-[15px] text-[#b91c1c]">No certificate found with that ID. Check the ID and try again.</p>}
      {result && (
        <div className="mt-4 rounded-lg bg-[#eaf7ef] p-4 text-[15px] text-[#166534]">
          <p className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="h-5 w-5 fill-[#16a34a] text-white" /> Verified — authentic certificate
          </p>
          <p className="mt-1 text-[#1f2f5c]">
            {result.title} · {result.typeLabel} · Issued {result.issued}
          </p>
          <Link href={`/learn/certificates/${result.id}`} className="mt-2 inline-block font-medium text-[#1a3fb8] underline">
            Open certificate
          </Link>
        </div>
      )}
    </Modal>
  );
}

export function CertificateDetails({ cert }: { cert: LearnerCertificate }) {
  const { user } = useSession();
  const toast = useToast();
  const frame = useRef<HTMLDivElement>(null);
  const verifyUrl = `https://proshikhon.org/verify/${cert.id}`;
  const info = useMemo(
    () => [
      { icon: <User className="h-6 w-6" />, label: "Course Title", value: cert.title },
      { icon: <FileBadge className="h-6 w-6" />, label: "Certificate Type", value: cert.typeLabel },
      { icon: <CalendarDays className="h-6 w-6" />, label: "Date of Completion", value: cert.issued },
      { icon: <CalendarDays className="h-6 w-6" />, label: "Certificate ID", value: cert.id },
      { icon: <FileBadge className="h-6 w-6" />, label: "Issued By", value: "Proshikhon – Learn • Grow • Perform" },
    ],
    [cert],
  );

  function fullscreen() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void frame.current?.requestFullscreen?.();
  }

  const [sharing, setSharing] = useState(false);

  /** Shares the certificate PDF itself (native share sheet); falls back to downloading it and copying the verification link. */
  async function sharePdf() {
    setSharing(true);
    try {
      const res = await fetch(fileHref(`certificate-${cert.id}`), { cache: "no-store" });
      if (!res.ok) throw new Error("Couldn't prepare the certificate PDF.");
      const blob = await res.blob();
      const fileName = `${cert.title.replace(/[^\w&\- ]+/g, "").trim()} Certificate.pdf`;
      const file = new File([blob], fileName, { type: "application/pdf" });
      const text = `My ${cert.typeLabel} for ${cert.title} from Proshikhon. Verify: ${verifyUrl}`;
      if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: `${cert.title} Certificate`, text });
          toast("Certificate PDF shared");
        } catch (err) {
          if ((err as Error).name !== "AbortError") throw err;
        }
        return;
      }
      const url = URL.createObjectURL(file);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      try {
        await navigator.clipboard.writeText(text);
        toast("This browser can't share files directly — the PDF was downloaded and a share message with the verification link was copied.");
      } catch {
        toast("This browser can't share files directly — the certificate PDF was downloaded so you can attach it.");
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : "Couldn't share the certificate.", "error");
    } finally {
      setSharing(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(verifyUrl);
      toast("Verification link copied");
    } catch {
      toast("Couldn't copy the link", "error");
    }
  }

  return (
    <SharedShell>
      <style>{`@media print { body * { visibility: hidden !important; } #certificate-print, #certificate-print * { visibility: visible !important; } #certificate-print { position: fixed; inset: 0; margin: auto; width: 100%; } }`}</style>
      <Crumbs items={[{ label: "LearnerWeb", href: "/learn" }, { label: "My Certificates", href: "/learn/certificates" }, { label: "Certificate Details" }]} />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_356px]">
        <section className="min-w-0 rounded-xl bg-[#f3f7fd] p-4 sm:p-5">
          <h1 className={cn("text-[26px] font-bold", NAVY)}>Certificate Details</h1>
          <div ref={frame} className="mt-4 flex items-center justify-center bg-[#f3f7fd]">
            <div id="certificate-print" className="w-full max-w-[760px] shadow-[0_6px_24px_-10px_rgba(13,27,82,0.35)]">
              <CertificateDocument theme={cert.theme} name={user.name} title={cert.title} date={cert.issued} kind={cert.kind === "exam" ? "exam" : /module/i.test(cert.typeLabel) ? "module" : "course"} certId={cert.id} className="block h-auto w-full" />
            </div>
          </div>
          <div className="mt-4 flex justify-center">
            <button type="button" onClick={fullscreen} className={cn(BTN_OUTLINE, "h-11 border-[#cfd8e8] text-[16px]")}>
              <Maximize className="h-5 w-5" /> Open in Full Screen
            </button>
          </div>
          <div className={cn(CARD, "mt-4 p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Certificate Information</h2>
            <dl className="mt-3 space-y-3">
              {info.map((r) => (
                <div key={r.label} className="grid grid-cols-[32px_190px_1fr] items-center gap-3 text-[16px]">
                  <span className="text-[#1a5cff]">{r.icon}</span>
                  <dt className="text-[#1f2f5c]">{r.label}</dt>
                  <dd className="break-all text-[#1f2f5c]">{r.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <aside className="flex flex-col gap-5">
          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Verification Status</h2>
            <div className="mt-3 flex gap-4 border-b border-[#eef2f8] pb-4">
              <CheckCircle2 className="h-14 w-14 flex-none fill-[#16a34a] text-white" />
              <div>
                <p className="text-2xl font-bold text-[#16a34a]">Verified</p>
                <p className="text-[15px] text-[#1f2f5c]">This certificate is authentic and issued by Proshikhon.</p>
              </div>
            </div>
            <dl className="mt-4 space-y-3 text-[14px]">
              <div className="grid grid-cols-[24px_110px_1fr] items-center gap-2">
                <CalendarDays className="h-5 w-5 text-[#3d4b6b]" />
                <dt className="text-[#3d4b6b]">Issue Date</dt>
                <dd className="text-[#1f2f5c]">{cert.issued}</dd>
              </div>
              <div className="grid grid-cols-[24px_110px_1fr] items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#3d4b6b]" />
                <dt className="text-[#3d4b6b]">Valid Status</dt>
                <dd className="font-medium text-[#16a34a]">Valid</dd>
              </div>
              <div className="grid grid-cols-[24px_110px_1fr] items-start gap-2">
                <Link2 className="h-5 w-5 text-[#3d4b6b]" />
                <dt className="text-[#3d4b6b]">Verification Link</dt>
                <dd>
                  <span className="break-all text-[#1a3fb8]">{verifyUrl}</span>
                  <button type="button" onClick={copy} className="mt-1 flex items-center gap-1 text-[#1a3fb8] hover:underline">
                    <Copy className="h-4 w-4" /> Copy Link
                  </button>
                </dd>
              </div>
            </dl>
          </section>
          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Actions</h2>
            <div className="mt-3 space-y-3">
              <a href={fileHref(`certificate-${cert.id}`)} download className={cn(BTN_PRIMARY, "h-12 w-full text-[16px]")}>
                <Download className="h-5 w-5" /> Download Certificate
              </a>
              <button type="button" onClick={sharePdf} disabled={sharing} className={cn(BTN_OUTLINE, "h-12 w-full text-[16px]")}>
                {sharing ? <Loader2 className="h-5 w-5 animate-spin" /> : <Share2 className="h-5 w-5" />} Share Certificate
              </button>
              <button type="button" onClick={() => window.print()} className={cn(BTN_OUTLINE, "h-12 w-full text-[16px]")}>
                <Printer className="h-5 w-5" /> Print Certificate
              </button>
            </div>
          </section>
          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Related Links</h2>
            <ul className="mt-2">
              <li>
                <Link href="/learn/certificates" className="flex items-center gap-4 rounded-md px-1 py-2 text-[16px] font-medium text-[#1a3fb8] hover:bg-[#f3f7ff]">
                  <ChevronLeft className="h-6 w-6" /> Back to My Certificates
                </Link>
              </li>
              <li>
                <Link href={learnerHref.course(cert.courseId)} className="flex items-center gap-4 rounded-md px-1 py-2 text-[16px] font-medium text-[#1a3fb8] hover:bg-[#f3f7ff]">
                  <BookOpen className="h-6 w-6 fill-[#1a5cff] text-[#1a5cff]" /> Go to Course
                </Link>
              </li>
              <li>
                <Link href="/learn#progress" className="flex items-center gap-4 rounded-md px-1 py-2 text-[16px] font-medium text-[#1a3fb8] hover:bg-[#f3f7ff]">
                  <BarChart3 className="h-6 w-6 text-[#1a5cff]" strokeWidth={3} /> View Learning Progress
                </Link>
              </li>
            </ul>
          </section>
          <NeedHelp text="If you have any questions about this certificate, we're here to help!" />
        </aside>
      </div>
    </SharedShell>
  );
}
