"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  FileText,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  RotateCw,
  Maximize,
  Heart,
  CheckCircle2,
  MoreHorizontal,
  Copy,
  Check,
  Mail,
  Send,
  Share2,
  X,
  Users,
} from "lucide-react";
import { SharedShell } from "@/components/layout/SharedShell";
import {
  BookSolid,
  CalendarSolid,
  DocumentSolid,
  DownloadSolid,
  ExternalLinkSolid,
  KebabIcon,
  PersonSolid,
} from "@/components/layout/learner/LearnerIcons";
import { FileKindIcon } from "@/components/shared/SharedCards";
import { Card } from "@/components/common/Card";
import { FileBadge } from "./FileBadge";
import { SlideArtwork } from "./SlideArtwork";
import { VideoPlayer } from "./VideoPlayer";
import { getMediaFile, getSlideForPage, relatedFileIds, type MediaFile } from "@/lib/data/mediaFiles";
import { triggerMediaFileDownload } from "@/lib/fileDownload";
import { cn } from "@/lib/utils";
import { accountStorage } from "@/lib/clientStorage";

const ZOOM_STEPS = [50, 75, 100, 125, 150];
const THUMBS_VISIBLE = 5;
/** per-account (see lib/clientStorage) */
const FAVORITES_STORAGE_KEY = "proshikhon-favorite-files";

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
  }
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function MediaViewer({ file }: { file: MediaFile }) {
  const materialsHref = `/learn/courses/${file.course.id}/lectures/lecture-01?tab=resources`;
  const [favorite, setFavorite] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = accountStorage.get(FAVORITES_STORAGE_KEY);
      if (raw) {
        const ids: string[] = JSON.parse(raw);
        setFavorite(ids.includes(file.id));
      }
    } catch {
    }
  }, [file.id]);

  function handleDownload() {
    setDownloading(true);
    triggerMediaFileDownload(file);
    setStatus(`Downloaded "${file.name}" (${file.size}) to your device.`);
    setTimeout(() => setDownloading(false), 900);
  }

  async function handleOpenShare() {
    const url = typeof window !== "undefined" ? window.location.href : "";
    await copyTextToClipboard(url);
    setShareOpen(true);
    setStatus(`Share link copied to clipboard for "${file.name}".`);
  }

  function handleToggleFavorite() {
    const next = !favorite;
    setFavorite(next);
    try {
      const raw = accountStorage.get(FAVORITES_STORAGE_KEY);
      const current: string[] = raw ? JSON.parse(raw) : [];
      const updated = next
        ? Array.from(new Set([...current, file.id]))
        : current.filter((id) => id !== file.id);
      accountStorage.set(FAVORITES_STORAGE_KEY, JSON.stringify(updated));
    } catch {
    }
    setStatus(next ? `Added "${file.name}" to your favorites.` : `Removed "${file.name}" from your favorites.`);
  }

  const related = relatedFileIds.filter((id) => id !== file.id).map(getMediaFile).filter((f): f is MediaFile => !!f);

  return (
    <SharedShell>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] font-medium text-[#1f3a9f]">
            {[
              { label: "Courses", href: "/learn/courses" },
              { label: file.course.title, href: `/learn/courses/${file.course.id}/lectures/lecture-01` },
              { label: "Learning Materials", href: materialsHref },
            ].map((crumb) => (
              <span key={crumb.label} className="flex items-center gap-3">
                <Link href={crumb.href} className="hover:underline">
                  {crumb.label}
                </Link>
                <ChevronRight className="h-4 w-4" />
              </span>
            ))}
            <span aria-current="page">{file.name}</span>
          </nav>
          <h1 className="mt-4 text-[36px] font-extrabold leading-tight tracking-tight text-[#0d1b52]">File / Media Viewer</h1>
          <p className="mt-1 text-base text-[#4b5a7a]">View, download, and manage your files and media.</p>
        </div>
        <Link
          href={materialsHref}
          className="flex h-11 flex-none items-center gap-3 self-start rounded-md border border-[#1a5cff] bg-white px-6 text-base font-medium text-[#1a3fb8] hover:bg-[#eef3ff] sm:mt-9"
        >
          <ArrowLeft className="h-5 w-5" />
          Back to Materials
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_346px]">
        <div className="min-w-0">
          {file.kind === "video" ? (
            <VideoPlayer
              title="Introduction to Machine Learning"
              subtitle="Lecture 01: Fundamentals, Concepts and Real-World Applications"
              presenter={["Presented by", "Dr. Ahmad Rahman", "September 2026"]}
              duration={file.duration ?? "0:00"}
            />
          ) : file.kind === "pdf" || file.kind === "slides" ? (
            <DocumentViewer file={file} onDownload={handleDownload} onShare={handleOpenShare} />
          ) : (
            <DataPreview file={file} />
          )}
        </div>

        <aside className="flex flex-col gap-5">
          <section className="rounded-lg border border-[#e3e9f5] bg-white p-5 shadow-[0_1px_3px_rgba(13,27,82,0.05)]">
            <h3 className="text-xl font-bold text-[#0d1b52]">File Details</h3>
            <div className="mt-4 flex items-center gap-4">
              <FileBadge kind={file.kind} size="lg" />
              <div className="min-w-0">
                <p className="truncate text-[17px] font-bold text-[#0d1b52]">{file.name}</p>
                <p className="mt-0.5 text-[15px] text-[#4b5a7a]">
                  {file.size}
                  {file.pages && ` | ${file.pages} pages`}
                  {file.duration && ` | ${file.duration}`}
                </p>
              </div>
            </div>
            <dl className="mt-5 space-y-3.5 border-b border-[#e9eef7] pb-5 text-sm">
              <DetailRow icon={<BookSolid className="h-[18px] w-[18px]" />} label="Course">
                <Link href={`/learn/courses/${file.course.id}/lectures/lecture-01`} className="text-[#1a5cff] hover:underline">
                  {file.course.title}
                </Link>
              </DetailRow>
              <DetailRow icon={<PersonSolid className="h-[18px] w-[18px]" />} label="Uploaded by">
                {file.uploadedBy}
              </DetailRow>
              <DetailRow icon={<CalendarSolid className="h-[18px] w-[18px]" />} label="Uploaded on">
                {file.uploadedOn}
              </DetailRow>
              <DetailRow icon={<DocumentSolid className="h-[18px] w-[18px]" />} label="File type">
                {file.typeLabel}
              </DetailRow>
            </dl>

            <h4 className="mt-4 text-lg font-bold text-[#0d1b52]">Actions</h4>
            <div className="mt-3 space-y-2.5">
              <button
                type="button"
                onClick={handleDownload}
                className="flex h-11 w-full items-center justify-center gap-2.5 rounded-md bg-[#1a5cff] text-base font-medium text-white transition-colors hover:bg-[#1450e6] active:bg-[#0f3ec2]"
              >
                <DownloadSolid className="h-5 w-5" />
                {downloading ? "Downloading..." : "Download File"}
              </button>
              <button
                type="button"
                onClick={handleOpenShare}
                className="flex h-11 w-full items-center justify-center gap-2.5 rounded-md border border-[#1a5cff] text-base font-medium text-[#1a3fb8] transition-colors hover:bg-[#eef3ff] active:bg-[#dce7ff]"
              >
                <ExternalLinkSolid className="h-5 w-5 text-[#1a5cff]" />
                Share File
              </button>
              <button
                type="button"
                onClick={handleToggleFavorite}
                aria-pressed={favorite}
                className={cn(
                  "flex h-11 w-full items-center justify-center gap-2.5 rounded-md border text-base font-medium transition-colors",
                  favorite
                    ? "border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100"
                    : "border-[#1a5cff] text-[#1a3fb8] hover:bg-[#eef3ff]",
                )}
              >
                <Heart className={cn("h-5 w-5 text-[#1a5cff]", favorite && "fill-rose-500 text-rose-500")} />
                {favorite ? "Added to Favorites" : "Add to Favorites"}
              </button>
              {status && (
                <p role="status" className="flex items-start gap-2 rounded-md bg-[#eef3ff] px-3 py-2.5 text-xs font-medium text-[#1a3fb8]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none text-[#1a5cff]" />
                  <span>{status}</span>
                </p>
              )}
            </div>
          </section>

          <section className="rounded-lg border border-[#e3e9f5] bg-white p-5 shadow-[0_1px_3px_rgba(13,27,82,0.05)]">
            <h3 className="text-xl font-bold text-[#0d1b52]">Related Files</h3>
            <ul className="mt-3 space-y-1">
              {related.map((f) => (
                <li key={f.id}>
                  <Link href={`/files/${f.id}`} title={f.name} className="flex items-center gap-3.5 rounded-md px-1 py-2 hover:bg-[#f5f8ff]">
                    <FileBadge kind={f.kind} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-[#0d1b52]">{f.name}</span>
                      <span className="mt-0.5 block text-[13px] text-[#4b5a7a]">
                        {f.size} <span className="mx-1 text-[#9aa6bd]">|</span> {f.uploadedOn.split(",").slice(0, 2).join(",")}
                      </span>
                    </span>
                    <KebabIcon className="h-5 w-5 flex-none text-[#3d4b6b]" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      {shareOpen && (
        <ShareFileModal
          file={file}
          onClose={() => setShareOpen(false)}
          onShared={(message) => {
            setStatus(message);
            setShareOpen(false);
          }}
        />
      )}
    </SharedShell>
  );
}

function ShareFileModal({
  file,
  onClose,
  onShared,
}: {
  file: MediaFile;
  onClose: () => void;
  onShared: (message: string) => void;
}) {
  const shareUrl = typeof window !== "undefined" ? window.location.href : `http://localhost:3000/files/${file.id}`;
  const [copied, setCopied] = useState(true);
  const [recipient, setRecipient] = useState("");
  const [permission, setPermission] = useState<"view" | "download">("download");
  const [note, setNote] = useState("");

  const quickGroups = [
    "ML Cohort — All Enrolled Learners",
    "Dr. Nusrat Jahan (Instructor)",
    "Study Group A — Data Science Team",
  ];

  async function handleCopy() {
    const ok = await copyTextToClipboard(shareUrl);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  function handleSendInvite(e: FormEvent) {
    e.preventDefault();
    const target = recipient.trim() || "Enrolled Course Learners";
    const accessLabel = permission === "download" ? "view & download" : "view-only";
    onShared(`Shared "${file.name}" (${accessLabel} access) with ${target}.`);
  }

  async function handleNativeShare() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: file.name,
          text: `${file.name} — ${file.course.title}`,
          url: shareUrl,
        });
        onShared(`Shared "${file.name}" via system share sheet.`);
        return;
      } catch {
      }
    }
    await handleCopy();
    onShared(`Link copied to clipboard for "${file.name}".`);
  }

  const mailtoHref = `mailto:?subject=${encodeURIComponent(`Course Material: ${file.name}`)}&body=${encodeURIComponent(
    `Hi,\n\nHere is the link to "${file.name}" from the course "${file.course.title}":\n${shareUrl}\n`,
  )}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-file-title"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-xl border border-[#e3e9f5] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#e9eef7] px-6 py-4">
          <div className="flex items-center gap-3">
            <FileBadge kind={file.kind} />
            <div>
              <h2 id="share-file-title" className="text-lg font-bold text-[#0d1b52]">
                Share File
              </h2>
              <p className="text-xs text-[#4b5a7a]">
                {file.name} ({file.size})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share modal"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[#3d4b6b]">
              Direct Course Link
            </label>
            <div className="mt-1.5 flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="h-10 flex-1 rounded-md border border-[#d5deef] bg-[#f8faff] px-3 text-sm text-[#0d1b52] focus:border-[#1a5cff] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleCopy}
                className={cn(
                  "flex h-10 items-center gap-1.5 rounded-md px-4 text-sm font-semibold transition-colors",
                  copied
                    ? "bg-emerald-600 text-white"
                    : "bg-[#1a5cff] text-white hover:bg-[#1450e6]",
                )}
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? "Copied!" : "Copy Link"}
              </button>
            </div>
          </div>

          <form onSubmit={handleSendInvite} className="space-y-3 border-t border-[#e9eef7] pt-4">
            <label className="block text-xs font-semibold uppercase tracking-wide text-[#3d4b6b]">
              Share with Learners or Colleagues
            </label>
            <div className="flex flex-wrap gap-1.5">
              {quickGroups.map((group) => (
                <button
                  key={group}
                  type="button"
                  onClick={() => setRecipient(group)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                    recipient === group
                      ? "border-[#1a5cff] bg-[#eef3ff] text-[#1a3fb8]"
                      : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100",
                  )}
                >
                  <Users className="h-3 w-3" />
                  {group}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_170px]">
              <input
                type="text"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder="Enter name, email, or select a group above..."
                className="h-10 rounded-md border border-[#d5deef] px-3 text-sm text-[#0d1b52] focus:border-[#1a5cff] focus:outline-none"
              />
              <select
                value={permission}
                onChange={(e) => setPermission(e.target.value as "view" | "download")}
                aria-label="Access permission"
                className="h-10 rounded-md border border-[#d5deef] bg-white px-2.5 text-sm text-[#0d1b52] focus:border-[#1a5cff] focus:outline-none"
              >
                <option value="download">Can view & download</option>
                <option value="view">View only</option>
              </select>
            </div>

            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add an optional note (e.g., Please review slides 2–12 before quiz)..."
              className="h-10 w-full rounded-md border border-[#d5deef] px-3 text-sm text-[#0d1b52] focus:border-[#1a5cff] focus:outline-none"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <div className="flex items-center gap-2">
                <a
                  href={mailtoHref}
                  onClick={() => onShared(`Opened email client to share "${file.name}".`)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Mail className="h-3.5 w-3.5 text-[#1a5cff]" />
                  Email
                </a>
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Share2 className="h-3.5 w-3.5 text-[#1a5cff]" />
                  System Share
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-10 rounded-md border border-slate-200 px-4 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex h-10 items-center gap-2 rounded-md bg-[#1a5cff] px-5 text-sm font-semibold text-white hover:bg-[#1450e6]"
                >
                  <Send className="h-4 w-4" />
                  Share File
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

function DetailRow({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3.5">
      <span className="mt-0.5 flex-none text-[#5b6479]">{icon}</span>
      <dt className="w-[92px] flex-none text-[#3d4b6b]">{label}</dt>
      <dd className="min-w-0 text-[#0d1b52]">{children}</dd>
    </div>
  );
}

function DocumentViewer({
  file,
  onDownload,
  onShare,
}: {
  file: MediaFile;
  onDownload: () => void;
  onShare: () => void;
}) {
  const pages = file.pages ?? 1;
  const [page, setPage] = useState(1);
  const [zoomIndex, setZoomIndex] = useState(2);
  const [rotation, setRotation] = useState(0);
  const [thumbStart, setThumbStart] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const frame = useRef<HTMLDivElement>(null);

  const zoom = ZOOM_STEPS[zoomIndex];
  const currentSlide = getSlideForPage(file, page);

  function go(n: number) {
    const clamped = Math.min(pages, Math.max(1, n));
    setPage(clamped);
    if (clamped - 1 < thumbStart) setThumbStart(clamped - 1);
    if (clamped - 1 >= thumbStart + THUMBS_VISIBLE) setThumbStart(clamped - THUMBS_VISIBLE);
  }

  function fullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else frame.current?.requestFullscreen?.();
  }

  const thumbs = Array.from({ length: pages }, (_, i) => i + 1).slice(thumbStart, thumbStart + THUMBS_VISIBLE);

  return (
    <div ref={frame} className="overflow-hidden rounded-md border border-[#e3e9f5] bg-[#4a4d55] shadow-[0_1px_3px_rgba(13,27,82,0.08)]">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-[#2a2d34] px-5 py-4 text-white sm:flex-nowrap">
        <span className="flex min-w-0 items-center gap-2.5 text-[15px]">
          <FileText className="h-6 w-6 flex-none" strokeWidth={1.6} />
          <span className="truncate">{file.name}</span>
        </span>
        <span className="hidden h-7 w-px bg-white/25 sm:block" aria-hidden="true" />
        <span className="flex flex-none items-center gap-2.5 text-base">
          <button type="button" onClick={() => go(page - 1)} disabled={page === 1} aria-label="Previous page" className="disabled:opacity-40">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <input
            value={page}
            onChange={(e) => go(Number(e.target.value) || 1)}
            aria-label="Page number"
            className="h-8 w-9 rounded bg-white/10 text-center text-base"
          />
          <span>/ {pages}</span>
          <button type="button" onClick={() => go(page + 1)} disabled={page === pages} aria-label="Next page" className="disabled:opacity-40">
            <ChevronRight className="h-5 w-5" />
          </button>
        </span>
        <span className="hidden h-7 w-px bg-white/25 sm:block" aria-hidden="true" />
        <span className="flex flex-none items-center gap-3 text-base">
          <button type="button" onClick={() => setZoomIndex((z) => Math.max(0, z - 1))} aria-label="Zoom out" className="text-white/70 hover:text-white">
            <Minus className="h-5 w-5" />
          </button>
          <span className="w-[62px] rounded bg-white/10 py-1 text-center">{zoom}%</span>
          <button type="button" onClick={() => setZoomIndex((z) => Math.min(ZOOM_STEPS.length - 1, z + 1))} aria-label="Zoom in">
            <Plus className="h-5 w-5" />
          </button>
        </span>
        <span className="hidden h-7 w-px bg-white/25 sm:block" aria-hidden="true" />
        <span className="flex flex-1 items-center gap-5">
          <button type="button" onClick={() => setRotation((r) => (r + 90) % 360)} aria-label="Rotate">
            <RotateCw className="h-5 w-5" />
          </button>
          <button type="button" onClick={fullscreen} aria-label="Fullscreen">
            <Maximize className="h-5 w-5" />
          </button>
          <span className="relative ml-auto flex items-center gap-5">
            <button type="button" onClick={onDownload} aria-label="Download" title="Download File" className="hover:text-brand-300">
              <DownloadSolid className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="More options"
              aria-expanded={menuOpen}
              className="hover:text-brand-300"
            >
              <KebabIcon className="h-5 w-5" />
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-9 z-20 w-48 rounded-md border border-slate-700 bg-[#1f2229] py-1.5 text-sm text-white shadow-xl">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onDownload();
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left hover:bg-white/10"
                >
                  <DownloadSolid className="h-4 w-4" />
                  Download File
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onShare();
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left hover:bg-white/10"
                >
                  <ExternalLinkSolid className="h-4 w-4" />
                  Share File
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setZoomIndex(2);
                    setRotation(0);
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left hover:bg-white/10"
                >
                  <RotateCw className="h-4 w-4" />
                  Reset View (100%)
                </button>
              </div>
            )}
          </span>
        </span>
      </div>

      <div className="flex h-[440px] items-center justify-center overflow-auto p-4 sm:h-[588px]">
        <div
          className="aspect-[573/565] flex-none shadow-2xl transition-transform"
          style={{ width: `${(zoom / 100) * 573}px`, maxWidth: zoom <= 100 ? "100%" : undefined, maxHeight: zoom <= 100 ? "100%" : undefined, transform: `rotate(${rotation}deg)` }}
        >
          <SlideArtwork
            page={page}
            title={currentSlide.title}
            subtitle={currentSlide.subtitle}
            bullets={currentSlide.bullets}
            footer={currentSlide.footer}
          />
        </div>
      </div>

      <div className="flex items-center gap-3 border-t border-[#e3e9f5] bg-white px-4 py-4">
        <button
          type="button"
          onClick={() => setThumbStart((s) => Math.max(0, s - THUMBS_VISIBLE))}
          disabled={thumbStart === 0}
          className="text-[#3d4b6b] disabled:opacity-30"
          aria-label="Previous thumbnails"
        >
          <ChevronLeft className="h-7 w-7" strokeWidth={1.6} />
        </button>
        <div className="grid flex-1 grid-cols-3 gap-5 sm:grid-cols-6">
          {thumbs.map((n) => {
            const active = n === page;
            const thumbSlide = getSlideForPage(file, n);
            return (
              <button
                key={n}
                type="button"
                onClick={() => go(n)}
                aria-label={`Page ${n}`}
                aria-current={active ? "page" : undefined}
                className={cn("group text-[15px]", n > thumbs[0] + 2 && "hidden sm:block")}
              >
                <span
                  className={cn(
                    "block overflow-hidden rounded-md border-2",
                    active ? "border-[#1a5cff] bg-[#1a5cff]" : "border-[#dfe5ef] group-hover:border-[#b9cdf5]",
                  )}
                >
                  <span className="pointer-events-none block aspect-[100/82] bg-white">
                    <SlideArtwork
                      page={n}
                      title={thumbSlide.title}
                      subtitle={thumbSlide.subtitle}
                      bullets={thumbSlide.bullets}
                      footer={thumbSlide.footer}
                    />
                  </span>
                  {active && <span className="block py-1 text-white">{n}</span>}
                </span>
                {!active && <span className="mt-1.5 block text-[#1f2f5c]">{n}</span>}
              </button>
            );
          })}
          {thumbStart + THUMBS_VISIBLE < pages && (
            <button
              type="button"
              onClick={() => setThumbStart((s) => Math.min(pages - THUMBS_VISIBLE, s + THUMBS_VISIBLE))}
              className="hidden aspect-[100/110] items-center justify-center self-start rounded-md border border-[#e3e9f5] bg-[#f1f4f9] text-[#3d4b6b] sm:flex"
              aria-label="More pages"
            >
              <MoreHorizontal className="h-7 w-7" />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => setThumbStart((s) => Math.min(Math.max(0, pages - THUMBS_VISIBLE), s + THUMBS_VISIBLE))}
          disabled={thumbStart + THUMBS_VISIBLE >= pages}
          className="text-[#3d4b6b] disabled:opacity-30"
          aria-label="Next thumbnails"
        >
          <ChevronRight className="h-7 w-7" strokeWidth={1.6} />
        </button>
      </div>
    </div>
  );
}

const csvPreview = [
  ["customer_id", "age", "income", "city", "signup_date", "churned"],
  ["C-1001", "34", "54,000", "Dhaka", "2025-01-14", "0"],
  ["C-1002", "", "38,500", "Chattogram", "2025-02-03", "1"],
  ["C-1003", "41", "", "Sylhet", "2025-02-18", "0"],
  ["C-1004", "29", "61,200", "Dhaka", "", "0"],
  ["C-1005", "52", "72,800", "Khulna", "2025-03-09", "1"],
];

const notebookCells = [
  "import pandas as pd\nimport numpy as np",
  "df = pd.read_csv('Sample_Dataset.csv')\ndf.head()",
  "# TODO: handle missing values\ndf.isna().sum()",
  "# TODO: encode categorical features and scale numeric ones",
];

function DataPreview({ file }: { file: MediaFile }) {
  return (
    <Card noPadding className="overflow-hidden">
      <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3 text-sm font-medium text-ink-900">
        <FileKindIcon kind={file.kind} />
        {file.name}
        <span className="ml-auto text-xs font-normal text-slate-500">Preview</span>
      </div>
      {file.kind === "spreadsheet" ? (
        <div className="overflow-x-auto p-4">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                {csvPreview[0].map((h) => (
                  <th key={h} className="px-3 py-2 font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {csvPreview.slice(1).map((row) => (
                <tr key={row[0]} className="border-b border-slate-100">
                  {row.map((cell, i) => (
                    <td key={i} className={cn("px-3 py-2", cell === "" ? "bg-rose-50 text-rose-400" : "text-slate-700")}>
                      {cell === "" ? "NaN" : cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-xs text-slate-500">Showing first 5 of 2,000 rows. Missing values are highlighted.</p>
        </div>
      ) : (
        <div className="space-y-3 p-4">
          {notebookCells.map((cell, i) => (
            <div key={i} className="flex gap-3">
              <span className="w-10 flex-none pt-2 text-right font-mono text-xs text-slate-400">[{i + 1}]</span>
              <pre className="flex-1 overflow-x-auto rounded-lg bg-slate-900 p-3 font-mono text-xs leading-relaxed text-slate-100">{cell}</pre>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
