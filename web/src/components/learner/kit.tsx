"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, ChevronRight, Download, Loader2, X } from "lucide-react";
import { QuestionSolid } from "@/components/layout/learner/LearnerIcons";
import { ticketCategories } from "@/lib/supportTickets";
import { cn } from "@/lib/utils";
import { fileHref } from "@/lib/learner/fileHref";

export const NAVY = "text-[#0d1b52]";
export const BLUE = "text-[#1a5cff]";
export const CARD = "rounded-xl border border-[#e3e9f5] bg-white shadow-[0_1px_3px_rgba(13,27,82,0.05)]";
export const BTN_PRIMARY =
  "inline-flex items-center justify-center gap-2 rounded-md bg-[#1a5cff] px-5 font-medium text-white transition-colors hover:bg-[#1450e6] disabled:cursor-not-allowed disabled:bg-[#9db8f5]";
export const BTN_SOFT =
  "inline-flex items-center justify-center gap-2 rounded-md border border-[#dbe5f7] bg-[#eef3fd] px-5 font-medium text-[#1a3fb8] transition-colors hover:bg-[#e2eafc] disabled:cursor-not-allowed disabled:opacity-60";
export const BTN_OUTLINE =
  "inline-flex items-center justify-center gap-2 rounded-md border border-[#1a5cff] bg-white px-5 font-medium text-[#1a3fb8] transition-colors hover:bg-[#eef3ff] disabled:cursor-not-allowed disabled:opacity-60";

export function Crumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[15px] font-medium text-[#1f3a9f]">
      {items.map((item, i) => (
        <span key={`${item.label}-${i}`} className="flex items-center gap-2.5">
          {i > 0 && <ChevronRight className="h-4 w-4 text-[#1f3a9f]" />}
          {item.href && i < items.length - 1 ? (
            <Link href={item.href} className="hover:underline">
              {item.label}
            </Link>
          ) : (
            <span aria-current={i === items.length - 1 ? "page" : undefined} className={i === items.length - 1 ? "text-[#1a3fb8]" : undefined}>
              {item.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function PageTitle({ title, subtitle, className }: { title: ReactNode; subtitle?: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <h1 className={cn("text-[30px] font-extrabold leading-tight tracking-tight sm:text-[34px]", NAVY)}>{title}</h1>
      {subtitle && <p className="mt-1 text-[17px] text-[#1a3fb8]">{subtitle}</p>}
    </div>
  );
}

export function Panel({ title, action, children, className, id }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={cn(CARD, "scroll-mt-24 p-5", className)}>
      {(title || action) && (
        <div className="mb-3 flex items-center justify-between gap-3">
          {title && <h2 className={cn("text-lg font-bold", NAVY)}>{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

const pillTones = {
  green: "bg-[#dcf5e6] text-[#15803d]",
  greenSolid: "bg-[#16a34a] text-white",
  blue: "bg-[#e3ecfd] text-[#1a3fb8]",
  red: "bg-[#fde6e6] text-[#dc2626]",
  amber: "bg-[#fff4d6] text-[#b45309]",
  gray: "bg-[#eceef3] text-[#4b5a7a]",
  grayDark: "bg-[#5b6479] text-white",
  purple: "bg-[#efe7fd] text-[#6d28d9]",
} as const;

export function Pill({ tone, children, className }: { tone: keyof typeof pillTones; children: ReactNode; className?: string }) {
  return <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1 text-sm font-medium", pillTones[tone], className)}>{children}</span>;
}

export function Bar({ value, className, tone = "green" }: { value: number; className?: string; tone?: "green" | "blue" }) {
  return (
    <div className={cn("h-2.5 overflow-hidden rounded-full bg-[#e5eaf2]", className)} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn("h-full rounded-full transition-[width] duration-500", tone === "green" ? "bg-[#16a34a]" : "bg-[#1a5cff]")} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function Ring({ value, size = 120, stroke = 12, color = "#16a34a", track = "#e5eaf2", children }: { value: number; size?: number; stroke?: number; color?: string; track?: string; children?: ReactNode }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = (Math.max(0, Math.min(100, value)) / 100) * circumference;
  return (
    <div className="relative flex-none" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={track} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${dash} ${circumference - dash}`} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

const formatTone: Record<string, string> = {
  PDF: "text-[#ef4444]",
  ZIP: "text-[#7c3aed]",
  PY: "text-[#7c3aed]",
  DOCX: "text-[#1a5cff]",
  LINK: "text-[#1a5cff]",
};

export function FileGlyph({ format, className }: { format: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("h-6 w-6 flex-none", formatTone[format] ?? "text-[#1a5cff]", className)} aria-hidden="true">
      <path d="M6 2.5h8l5 5V20a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20V4A1.5 1.5 0 0 1 6.5 2.5Z" fill="currentColor" />
      <path d="M14 2.5V7.5h5" fill="#fff" fillOpacity={0.45} />
      <rect x="8" y="11" width="8" height="1.6" rx="0.8" fill="#fff" />
      <rect x="8" y="14.2" width="8" height="1.6" rx="0.8" fill="#fff" />
      <rect x="8" y="17.4" width="5" height="1.6" rx="0.8" fill="#fff" />
    </svg>
  );
}

export { fileHref };

/** Resource row with a working download (or open, for reading links). */
export function ResourceRow({ id, name, format, compact }: { id: string; name: string; format: string; compact?: boolean }) {
  const isLink = format === "LINK";
  return (
    <li>
      <a
        href={fileHref(id)}
        {...(isLink ? { target: "_blank", rel: "noopener noreferrer" } : { download: "" })}
        className={cn("group flex items-center gap-3 rounded-md px-1 text-[15px] text-[#1f2f5c] hover:bg-[#f3f7ff]", compact ? "py-1.5" : "py-2")}
      >
        <FileGlyph format={format} />
        <span className="min-w-0 flex-1 truncate group-hover:text-[#1a3fb8]">{name}</span>
        {isLink ? <ChevronRight className="h-5 w-5 flex-none text-[#1a3fb8]" /> : <Download className="h-5 w-5 flex-none text-[#1a3fb8]" aria-label={`Download ${name}`} />}
      </a>
    </li>
  );
}

export function QuickAction({ icon, children, href, onClick, disabled, active }: { icon: ReactNode; children: ReactNode; href?: string; onClick?: () => void; disabled?: boolean; active?: boolean }) {
  const cls = cn(
    "flex w-full items-center gap-4 rounded-md px-1 py-2 text-left text-[15px] font-medium transition-colors",
    disabled ? "cursor-not-allowed text-[#9aa6bd]" : "text-[#1a3fb8] hover:bg-[#f3f7ff]",
    active && "text-[#16a34a]",
  );
  const content = (
    <>
      <span className="flex h-6 w-6 flex-none items-center justify-center">{icon}</span>
      {children}
    </>
  );
  return (
    <li>
      {href && !disabled ? (
        <Link href={href} className={cls}>
          {content}
        </Link>
      ) : (
        <button type="button" onClick={onClick} disabled={disabled} className={cls}>
          {content}
        </button>
      )}
    </li>
  );
}

export function NeedHelp({ text = "If you have any questions or need support, we're here to help!", className }: { text?: string; className?: string }) {
  return (
    <Panel title={<span className="text-xl">Need Help?</span>} className={className}>
      <p className="text-[16px] leading-[1.7] text-[#3d4b6b]">{text}</p>
      <Link href="/help" className={cn(BTN_SOFT, "mt-4 h-12 w-full rounded-lg text-[16px]")}>
        <QuestionSolid className="h-6 w-6 text-[#1a5cff]" />
        Go to Help &amp; Support
      </Link>
    </Panel>
  );
}

type Toast = { id: number; tone: "ok" | "error"; text: string };
const ToastContext = createContext<(text: string, tone?: Toast["tone"]) => void>(() => undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const next = useRef(1);
  const push = useCallback((text: string, tone: Toast["tone"] = "ok") => {
    const id = next.current++;
    setToasts((t) => [...t, { id, tone, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-5 right-5 z-[60] flex flex-col items-end gap-2" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.tone === "error" ? "alert" : "status"}
            className={cn(
              "pointer-events-auto flex max-w-sm items-center gap-2 rounded-lg px-4 py-3 text-sm font-medium shadow-lg",
              t.tone === "ok" ? "bg-[#0d1b52] text-white" : "bg-rose-600 text-white",
            )}
          >
            {t.tone === "ok" ? <CheckCircle2 className="h-4 w-4 flex-none" /> : <AlertCircle className="h-4 w-4 flex-none" />}
            {t.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d1b52]/50 p-4" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div className={cn("max-h-[90vh] w-full overflow-y-auto rounded-xl bg-white p-6 shadow-2xl", wide ? "max-w-2xl" : "max-w-md")} onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className={cn("text-xl font-bold", NAVY)}>{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" autoFocus className="flex h-8 w-8 items-center justify-center rounded-md text-[#5b6479] hover:bg-[#f3f6fb]">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const inputCls =
  "w-full rounded-md border border-[#cfd8e8] bg-white px-3 py-2 text-[15px] text-[#0d1b52] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20";

/** Report an Issue / Give Feedback — creates a real support ticket. */
export function ReportIssueModal({ context, onClose, kind = "issue" }: { context: string; onClose: () => void; kind?: "issue" | "feedback" }) {
  const toast = useToast();
  const [subject, setSubject] = useState(kind === "issue" ? `Issue: ${context}` : `Feedback: ${context}`);
  const [category, setCategory] = useState<string>(kind === "issue" ? "technical" : "courses");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, category, priority: "normal", message }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.errors ? Object.values(json.errors).join(" ") : json?.error ?? "Couldn't send it.");
      toast(kind === "issue" ? `Issue reported (${json.ticket.reference}). Our team will follow up.` : `Thanks for your feedback (${json.ticket.reference})!`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't send it.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={kind === "issue" ? "Report an Issue" : "Give Feedback"} onClose={onClose}>
      <div className="space-y-4">
        <label className="block">
          <span className={cn("mb-1.5 block text-sm font-medium", NAVY)}>Subject</span>
          <input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={120} className={inputCls} />
        </label>
        <label className="block">
          <span className={cn("mb-1.5 block text-sm font-medium", NAVY)}>Category</span>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls}>
            {ticketCategories.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className={cn("mb-1.5 block text-sm font-medium", NAVY)}>{kind === "issue" ? "What went wrong?" : "Your feedback"}</span>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={5}
            maxLength={2000}
            placeholder={kind === "issue" ? "Describe the problem (at least 20 characters)…" : "Tell us what worked well and what could be better (at least 20 characters)…"}
            className={inputCls}
          />
          <span className="mt-1 block text-right text-xs text-[#4b5a7a]">{message.length}/2000</span>
        </label>
        {error && (
          <p role="alert" className="flex items-start gap-2 text-sm text-rose-600">
            <AlertCircle className="mt-0.5 h-4 w-4 flex-none" />
            {error}
          </p>
        )}
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} className={cn(BTN_SOFT, "h-10")}>
            Cancel
          </button>
          <button type="button" onClick={submit} disabled={saving || message.trim().length < 20} className={cn(BTN_PRIMARY, "h-10")}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Submit
          </button>
        </div>
      </div>
    </Modal>
  );
}

/** Web Share where available, otherwise copies the link. */
export async function shareLink(url: string, title: string, toast: (t: string, tone?: "ok" | "error") => void) {
  const full = new URL(url, window.location.origin).toString();
  try {
    if (navigator.share) {
      await navigator.share({ title, url: full });
      return;
    }
  } catch (err) {
    if ((err as Error).name === "AbortError") return;
  }
  try {
    await navigator.clipboard.writeText(full);
    toast("Link copied to clipboard");
  } catch {
    toast("Couldn't copy the link", "error");
  }
}

export async function postJson<T>(url: string, body: unknown, method = "POST"): Promise<T> {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.error ?? "Something went wrong. Please try again.");
  return json as T;
}

export function Stars({ value, size = "h-4 w-4" }: { value: number; size?: string }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <svg key={n} viewBox="0 0 24 24" className={cn(size, n <= Math.round(value) ? "text-[#f0a30a]" : "text-[#d6deeb]")} aria-hidden="true">
          <path fill="currentColor" d="m12 2.8 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8Z" />
        </svg>
      ))}
    </span>
  );
}
