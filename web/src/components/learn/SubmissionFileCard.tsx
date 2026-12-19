"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Download, Loader2, X } from "lucide-react";
import { formatBytes } from "@/lib/assignmentSubmission";
import { cn } from "@/lib/utils";

const IMAGE_EXT = ["png", "jpg", "jpeg", "gif", "webp", "bmp", "svg"];
const TEXT_EXT = ["txt", "csv", "tsv", "md", "py", "json", "ipynb", "js", "ts", "tsx", "jsx", "html", "css", "xml", "log", "r", "sql", "java", "c", "cpp", "yaml", "yml"];

export function extensionOf(name: string) {
  const parts = name.toLowerCase().split(".");
  return parts.length > 1 ? parts.pop()! : "";
}

const typeLabels: Record<string, string> = {
  pdf: "PDF Document",
  doc: "Word Document",
  docx: "Word Document",
  xls: "Excel Spreadsheet",
  xlsx: "Excel Spreadsheet",
  csv: "CSV File",
  ppt: "PowerPoint Presentation",
  pptx: "PowerPoint Presentation",
  ipynb: "Jupyter Notebook",
  py: "Python Script",
  zip: "ZIP Archive",
  rar: "RAR Archive",
  txt: "Text File",
  md: "Markdown File",
  json: "JSON File",
  mp4: "MP4 Video",
  mp3: "MP3 Audio",
};

export function fileTypeLabel(name: string) {
  const ext = extensionOf(name);
  if (IMAGE_EXT.includes(ext)) return `Image (${ext.toUpperCase()})`;
  return typeLabels[ext] ?? (ext ? `${ext.toUpperCase()} File` : "File");
}

type Preview = { kind: "image" | "pdf"; url: string } | { kind: "text"; text: string; truncated: boolean } | { kind: "none" };

const TEXT_PREVIEW_BYTES = 4000;

function usePreview(blob: Blob | null, name: string, maxTextBytes = TEXT_PREVIEW_BYTES): Preview | null {
  const [preview, setPreview] = useState<Preview | null>(null);

  useEffect(() => {
    if (!blob) {
      setPreview(null);
      return;
    }
    const ext = extensionOf(name);
    let url: string | null = null;
    let cancelled = false;

    if (IMAGE_EXT.includes(ext)) {
      url = URL.createObjectURL(ext === "svg" ? new Blob([blob], { type: "image/svg+xml" }) : blob);
      setPreview({ kind: "image", url });
    } else if (ext === "pdf") {
      url = URL.createObjectURL(new Blob([blob], { type: "application/pdf" }));
      setPreview({ kind: "pdf", url });
    } else if (TEXT_EXT.includes(ext)) {
      blob
        .slice(0, maxTextBytes)
        .text()
        .then((text) => {
          if (!cancelled) setPreview({ kind: "text", text, truncated: blob.size > maxTextBytes });
        });
    } else {
      setPreview({ kind: "none" });
    }

    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [blob, name, maxTextBytes]);

  return preview;
}

interface SubmissionFileCardProps {
  name: string;
  size: number;
  blob: Blob | null;
  loading?: boolean;
  icon: ReactNode;
  actions?: ReactNode;
  caption?: ReactNode;
  className?: string;
  showPreview?: boolean;
}

export function SubmissionFileCard({ name, size, blob, loading, icon, actions, caption, className, showPreview = true }: SubmissionFileCardProps) {
  const preview = usePreview(showPreview ? blob : null, name);

  return (
    <div className={cn("overflow-hidden rounded-lg border border-[#cfd8e8] bg-white", className)}>
      <div className="flex items-center gap-3 p-3">
        {icon}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold text-[#0d1b52]" title={name}>
            {name}
          </p>
          <p className="text-sm text-[#4b5a7a]">
            {formatBytes(size)} <span className="mx-1 text-[#9aa6bd]">|</span> {fileTypeLabel(name)}
          </p>
          {caption}
        </div>
        {actions && <div className="flex flex-none items-center gap-1.5">{actions}</div>}
      </div>

      {!showPreview ? null : loading && !preview ? (
        <div className="flex items-center justify-center gap-2 border-t border-[#e9eef7] bg-[#f7f9fd] py-6 text-sm text-[#4b5a7a]">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading preview…
        </div>
      ) : preview?.kind === "image" ? (
        <div className="flex justify-center border-t border-[#e9eef7] bg-[#f7f9fd] p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview.url} alt={`Preview of ${name}`} className="max-h-56 max-w-full rounded object-contain" />
        </div>
      ) : preview?.kind === "pdf" ? (
        <iframe src={preview.url} title={`Preview of ${name}`} className="h-64 w-full border-t border-[#e9eef7] bg-[#f7f9fd]" />
      ) : preview?.kind === "text" ? (
        <div className="border-t border-[#e9eef7] bg-[#0f172a]">
          <pre className="max-h-48 overflow-auto p-3 font-mono text-xs leading-relaxed text-slate-100">{preview.text}</pre>
          {preview.truncated && <p className="border-t border-white/10 px-3 py-1.5 text-[11px] text-slate-400">Preview shows the beginning of the file.</p>}
        </div>
      ) : preview?.kind === "none" ? (
        <p className="border-t border-[#e9eef7] bg-[#f7f9fd] px-3 py-2.5 text-xs text-[#4b5a7a]">No preview for this file type — it will be submitted as is.</p>
      ) : null}
    </div>
  );
}

const FULL_TEXT_BYTES = 2 * 1024 * 1024;

interface FileViewerModalProps {
  name: string;
  size: number;
  blob: Blob | null;
  loading: boolean;
  error?: string | null;
  icon: ReactNode;
  downloadHref: string;
  onClose: () => void;
}

export function FileViewerModal({ name, size, blob, loading, error, icon, downloadHref, onClose }: FileViewerModalProps) {
  const preview = usePreview(blob, name, FULL_TEXT_BYTES);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d1b52]/60 p-3 sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`View ${name}`}
    >
      <div className="flex max-h-full w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-[#e3e9f5] p-3 sm:px-5">
          {icon}
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-semibold text-[#0d1b52]" title={name}>
              {name}
            </p>
            <p className="text-sm text-[#4b5a7a]">
              {formatBytes(size)} <span className="mx-1 text-[#9aa6bd]">|</span> {fileTypeLabel(name)}
            </p>
          </div>
          <a
            href={downloadHref}
            className="flex h-9 flex-none items-center gap-2 rounded-md border border-[#1a5cff] px-3 text-sm font-medium text-[#1a3fb8] hover:bg-[#eef3ff]"
          >
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">Download</span>
          </a>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close viewer"
            autoFocus
            className="flex h-9 w-9 flex-none items-center justify-center rounded-md text-[#3d4b6b] hover:bg-[#f3f6fb]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-auto bg-[#f7f9fd]">
          {error ? (
            <p className="p-10 text-center text-sm text-rose-600">{error}</p>
          ) : loading || !preview ? (
            <div className="flex items-center justify-center gap-2 p-16 text-sm text-[#4b5a7a]">
              <Loader2 className="h-5 w-5 animate-spin" />
              Loading file…
            </div>
          ) : preview.kind === "image" ? (
            <div className="flex justify-center p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview.url} alt={name} className="max-h-[78vh] max-w-full rounded object-contain" />
            </div>
          ) : preview.kind === "pdf" ? (
            <iframe src={preview.url} title={name} className="block h-[80vh] w-full" />
          ) : preview.kind === "text" ? (
            <div className="bg-[#0f172a]">
              <pre className="max-h-[78vh] overflow-auto whitespace-pre p-4 font-mono text-[13px] leading-relaxed text-slate-100">{preview.text}</pre>
              {preview.truncated && (
                <p className="border-t border-white/10 px-4 py-2 text-xs text-slate-400">The file is large — download it to see the rest.</p>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 p-12 text-center">
              {icon}
              <p className="text-[15px] font-medium text-[#0d1b52]">{fileTypeLabel(name)} files can&apos;t be displayed in the browser.</p>
              <p className="text-sm text-[#4b5a7a]">Download the file to open it in its app.</p>
              <a
                href={downloadHref}
                className="mt-1 flex h-10 items-center gap-2 rounded-md bg-[#1a5cff] px-5 text-sm font-medium text-white hover:bg-[#1450e6]"
              >
                <Download className="h-4 w-4" />
                Download {name}
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
