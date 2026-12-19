"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ChevronDown, ChevronLeft, ChevronRight, Loader2, MoreHorizontal, Search } from "lucide-react";
import { SharedShell, TRAINER_BADGES_EVENT } from "@/components/layout/SharedShell";
import { Modal, useToast } from "@/components/learner/kit";
import { cn } from "@/lib/utils";
import { initials } from "@/lib/studio/format";
import { StudioMountains } from "./art";

export { Modal, useToast };

export const NAVY = "text-[#0d1b52]";
export const MUTED = "text-[#4b5a7a]";
export const SCARD = "rounded-xl border border-[#e3e9f5] bg-white shadow-[0_1px_4px_rgba(13,27,82,0.06)]";
export const BTN = "inline-flex items-center justify-center gap-2 rounded-md bg-[#1a5cff] px-4 font-medium text-white transition-colors hover:bg-[#1450e6] disabled:cursor-not-allowed disabled:bg-[#9db8f5]";
export const BTN_LIGHT = "inline-flex items-center justify-center gap-2 rounded-md border border-[#d5e1f7] bg-[#eef3fd] px-4 font-medium text-[#1a3fb8] transition-colors hover:bg-[#e2eafc] disabled:cursor-not-allowed disabled:opacity-60";
export const BTN_WHITE = "inline-flex items-center justify-center gap-2 rounded-md border border-[#d5e1f7] bg-white px-4 font-medium text-[#1a3fb8] transition-colors hover:bg-[#f3f7ff] disabled:cursor-not-allowed disabled:opacity-60";
export const BTN_DANGER = "inline-flex items-center justify-center gap-2 rounded-md border border-rose-200 bg-white px-4 font-medium text-rose-600 transition-colors hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60";
export const INPUT = "w-full rounded-md border border-[#cfd8e8] bg-white px-3 py-2 text-sm text-[#0d1b52] placeholder:text-[#8190ad] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20 disabled:bg-[#f5f7fb]";

/* ------------------------------------------------------------------ page chrome */

export function Studio({ children }: { children: ReactNode }) {
  return <SharedShell>{children}</SharedShell>;
}

/**
 * Dashboard banner artwork. "Teach…" has its tagline painted into the image; every other studio
 * page uses the same artwork with the painted words removed and its own tagline drawn on top.
 */
const heroArt: Record<string, { src: string; overlay: boolean }> = {
  Teach: { src: "/images/studio-hero-art.jpg", overlay: false },
  "Share Knowledge": { src: "/images/studio-hero-blank.jpg", overlay: true },
  "Question Details": { src: "/images/studio-hero-blank.jpg", overlay: false },
};

export function StudioHero({ title, subtitle, tagline, wave, screen }: { title: ReactNode; subtitle: ReactNode; tagline: string[]; wave?: boolean; screen?: string }) {
  const art = heroArt[tagline[0]];
  if (art) {
    return (
      <section className="relative -mx-4 -mt-5 overflow-hidden bg-gradient-to-b from-[#e3f0fd] via-[#f2f9fe] to-[#f4fafd] sm:-mx-6 lg:-mx-8 md:h-[136px]">
        <div className="pointer-events-none absolute right-0 top-0 hidden h-full w-[46%] select-none md:block xl:w-[50%] 2xl:w-[58%]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={art.src}
            alt=""
            aria-hidden="true"
            className="h-full w-full object-cover object-right"
            style={{ maskImage: "linear-gradient(to right, transparent 0, #000 12%)", WebkitMaskImage: "linear-gradient(to right, transparent 0, #000 12%)" }}
          />
          {art.overlay && (
            <p aria-hidden="true" className="absolute right-[4%] top-1/2 -translate-y-1/2 whitespace-nowrap text-[15px] font-medium leading-[1.2] tracking-[-0.01em] text-[#1515f0] [text-shadow:0_0_8px_rgba(255,255,255,.95)] xl:text-[16px] 2xl:text-[18px]">
              {tagline.map((t) => (
                <span key={t} className="block">
                  {t}
                </span>
              ))}
              <span className="mt-1.5 block h-[3px] w-10 rounded bg-[#1515f0]" />
            </p>
          )}
        </div>
        <div className="relative flex h-full flex-col justify-center px-6 py-4 sm:px-8">
          <p className="flex items-center gap-2 text-[14px] font-medium text-[#0d1b52]">
            Trainer / Instructor Studio
            {screen && (
              <>
                <span aria-hidden="true">—</span>
                <span className="rounded-md bg-[#e9f5fe] px-3 py-0.5 font-bold text-[#0b1f8f]">{screen}</span>
              </>
            )}
          </p>
          <h1 className="mt-1 text-[30px] font-extrabold leading-[1.1] tracking-[-0.02em] text-[#1b27d6] sm:text-[34px]">
            {title}
            {wave && (
              <span aria-hidden="true" className="ml-2 inline-block align-[-2px] text-[28px]">
                👋
              </span>
            )}
          </h1>
          <p className="mt-1 max-w-[560px] text-[14.5px] leading-snug text-[#2433c4] md:max-w-[40%]">{subtitle}</p>
          <p className="sr-only">{tagline.join(", ")}</p>
        </div>
      </section>
    );
  }
  return (
    <section className="relative -mx-4 -mt-5 overflow-hidden sm:-mx-6 lg:-mx-8">
      <StudioMountains className="absolute inset-0 h-full w-full" />
      <div className="relative grid min-h-[150px] gap-4 px-6 py-5 sm:px-8 md:grid-cols-[1fr_auto] md:items-center">
        <div className="max-w-[640px]">
          <p className="text-[15px] font-medium text-[#0d1b52]">Trainer / Instructor Studio</p>
          <h1 className="mt-1 flex items-center gap-2 text-[32px] font-extrabold leading-tight tracking-tight text-[#0b1f8f] sm:text-[36px]">
            {title}
            {wave && (
              <span aria-hidden="true" className="text-[30px]">
                👋
              </span>
            )}
          </h1>
          <p className="mt-1 text-[15px] leading-snug text-[#1f3a9f]">{subtitle}</p>
        </div>
        <p className="relative hidden text-left text-[19px] font-medium leading-[1.2] text-[#0b1f8f] lg:block">
          {tagline.map((t) => (
            <span key={t} className="block">
              {t}
            </span>
          ))}
          <span className="mt-1.5 block h-[3px] w-10 rounded bg-[#1a5cff]" />
        </p>
      </div>
    </section>
  );
}

/** Header used by the grading / question screens (no mountain hero). */
export function PlainHeader({ crumbs, title, subtitle, actions }: { crumbs: { label: string; href?: string }[]; title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-[#4b5a7a]">
          {crumbs.map((c, i) => (
            <span key={`${c.label}-${i}`} className="flex items-center gap-2">
              {i > 0 && <ChevronRight className="h-3.5 w-3.5" />}
              {c.href && i < crumbs.length - 1 ? (
                <Link href={c.href} className="hover:text-[#1a5cff] hover:underline">
                  {c.label}
                </Link>
              ) : (
                <span className={i === crumbs.length - 1 ? "font-medium text-[#1a5cff]" : undefined} aria-current={i === crumbs.length - 1 ? "page" : undefined}>
                  {c.label}
                </span>
              )}
            </span>
          ))}
        </nav>
        <h1 className={cn("mt-2 text-[28px] font-extrabold leading-tight", NAVY)}>{title}</h1>
        {subtitle && <p className={cn("mt-1 text-[15px]", MUTED)}>{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function Card({ title, icon, action, children, className, bodyClass }: { title?: ReactNode; icon?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={cn(SCARD, "p-3.5", className)}>
      {(title || action) && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          {title && (
            <h2 className={cn("flex min-w-0 items-center gap-2 whitespace-nowrap text-[15px] font-bold leading-tight", NAVY)}>
              {icon && <span className="text-[#1a5cff] [&>svg]:h-5 [&>svg]:w-5">{icon}</span>}
              {title}
            </h2>
          )}
          {action}
        </div>
      )}
      <div className={bodyClass}>{children}</div>
    </section>
  );
}

export function ViewAll({ href, onClick, children = "View All" }: { href?: string; onClick?: () => void; children?: ReactNode }) {
  const cls = "whitespace-nowrap text-sm font-medium text-[#1a3fb8] hover:text-[#1a5cff] hover:underline";
  return href ? (
    <Link href={href} className={cls}>
      {children}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {children}
    </button>
  );
}

export function StatCard({ icon, label, value, delta, up = true, href, onClick, active, note, iconClass }: { icon: ReactNode; label: string; value: ReactNode; delta?: string; up?: boolean; href?: string; onClick?: () => void; active?: boolean; note?: ReactNode; iconClass?: string }) {
  const body = (
    <>
      <span className={cn("flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-[#eef3fd] text-[#1a5cff] [&>svg]:h-6 [&>svg]:w-6", iconClass)}>{icon}</span>
      <span className="min-w-0">
        <span className={cn("block text-[13px] font-medium leading-tight", NAVY)}>{label}</span>
        <span className="block text-[26px] font-extrabold leading-tight text-[#0b1f8f]">{value}</span>
        {delta && (
          <span className="flex items-center gap-1 whitespace-nowrap text-[11.5px]">
            {up ? <ArrowUp className="h-3.5 w-3.5 text-[#16a34a]" strokeWidth={3} /> : <ArrowDown className="h-3.5 w-3.5 text-[#dc2626]" strokeWidth={3} />}
            <span className={cn("font-semibold", up ? "text-[#16a34a]" : "text-[#dc2626]")}>{delta}</span>
            <span className={MUTED}>vs. last month</span>
          </span>
        )}
        {note && <span className={cn("block text-[13px]", MUTED)}>{note}</span>}
      </span>
    </>
  );
  const cls = cn(SCARD, "flex min-w-0 items-center gap-2.5 overflow-hidden p-3 text-left", (href || onClick) && "transition-shadow hover:shadow-md", active && "ring-2 ring-[#1a5cff]");
  if (onClick)
    return (
      <button type="button" onClick={onClick} aria-pressed={active} className={cls}>
        {body}
      </button>
    );
  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

const statusTones: Record<string, string> = {
  Published: "bg-[#dcf5e6] text-[#15803d]",
  Approved: "bg-[#dcf5e6] text-[#15803d]",
  Graded: "bg-[#dcf5e6] text-[#15803d]",
  Issued: "bg-[#dcf5e6] text-[#15803d]",
  Completed: "bg-[#dcf5e6] text-[#15803d]",
  Active: "bg-[#dcf5e6] text-[#15803d]",
  Pass: "bg-[#dcf5e6] text-[#15803d]",
  Passed: "bg-[#dcf5e6] text-[#15803d]",
  Ready: "bg-[#dcf5e6] text-[#15803d]",
  Draft: "bg-[#ffedd5] text-[#c2410c]",
  Pending: "bg-[#fff4d6] text-[#b45309]",
  Review: "bg-[#fff4d6] text-[#b45309]",
  "In Review": "bg-[#e3ecfd] text-[#1a3fb8]",
  Processing: "bg-[#e3ecfd] text-[#1a3fb8]",
  Upcoming: "bg-[#e3ecfd] text-[#1a3fb8]",
  "Live Online": "bg-[#e3ecfd] text-[#1a3fb8]",
  Webinar: "bg-[#e3ecfd] text-[#1a3fb8]",
  Late: "bg-[#fde6e6] text-[#dc2626]",
  Fail: "bg-[#fde6e6] text-[#dc2626]",
  Failed: "bg-[#fde6e6] text-[#dc2626]",
  Rejected: "bg-[#fde6e6] text-[#dc2626]",
  Revoked: "bg-[#fde6e6] text-[#dc2626]",
  "At Risk": "bg-[#fde6e6] text-[#dc2626]",
  Cancelled: "bg-[#fde6e6] text-[#dc2626]",
  Revision: "bg-[#efe7fd] text-[#6d28d9]",
  Archived: "bg-[#e5e7eb] text-[#4b5563]",
  "Not Started": "bg-[#e5e7eb] text-[#4b5563]",
};

export function Badge({ children, tone, className }: { children: ReactNode; tone?: string; className?: string }) {
  const key = typeof children === "string" ? children : "";
  return <span className={cn("inline-flex items-center justify-center whitespace-nowrap rounded-md px-2.5 py-0.5 text-xs font-medium", tone ?? statusTones[key] ?? "bg-[#eceef3] text-[#4b5a7a]", className)}>{children}</span>;
}

export function Initials({ name, className, tone }: { name: string; className?: string; tone?: number }) {
  const tones = ["bg-[#e3ecfd] text-[#1a3fb8]", "bg-[#efe7fd] text-[#6d28d9]", "bg-[#fde7f0] text-[#be185d]", "bg-[#fff1e0] text-[#c2410c]", "bg-[#dcf5e6] text-[#15803d]", "bg-[#e0f7fa] text-[#0e7490]"];
  const idx = tone ?? [...name].reduce((s, c) => s + c.charCodeAt(0), 0) % tones.length;
  return <span className={cn("flex h-9 w-9 flex-none items-center justify-center rounded-full text-[13px] font-semibold", tones[idx], className)}>{initials(name)}</span>;
}

/* ------------------------------------------------------------------ controls */

export function SearchBox({ value, onChange, placeholder, className }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string }) {
  return (
    <label className={cn("relative block", className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1f3a9f]" />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className={inputCls("h-10 pl-9")} />
    </label>
  );
}

export function Select({ value, onChange, options, label, className }: { value: string; onChange: (v: string) => void; options: (string | { value: string; label: string })[]; label: string; className?: string }) {
  // Compact dropdowns (given a fixed width) grow to fit their longest option so the text is never cut off.
  const fixed = /(^|\s)w-/.test(className ?? "");
  const longest = Math.max(...options.map((o) => (typeof o === "string" ? o : o.label).length));
  return (
    <label className={cn("relative block", fixed && "flex-none", className)} style={fixed ? { minWidth: `calc(${longest * 0.62}em + 48px)` } : undefined}>
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} className={inputCls("h-10 appearance-none pr-8")}>
        {options.map((o) => {
          const v = typeof o === "string" ? o : o.value;
          return (
            <option key={v} value={v}>
              {typeof o === "string" ? o : o.label}
            </option>
          );
        })}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0d1b52]" />
    </label>
  );
}

export function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn("relative h-6 w-11 flex-none rounded-full transition-colors disabled:opacity-50", checked ? "bg-[#1a5cff]" : "bg-[#cfd8e8]")}
    >
      <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", checked ? "left-[22px]" : "left-0.5")} />
    </button>
  );
}

export function Field({ label, children, hint, required, className }: { label: ReactNode; children: ReactNode; hint?: ReactNode; required?: boolean; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className={cn("mb-1.5 block text-[13px] font-medium", NAVY)}>
        {label}
        {required && <span className="text-rose-500"> *</span>}
      </span>
      {children}
      {hint && <span className={cn("mt-1 block text-xs", MUTED)}>{hint}</span>}
    </label>
  );
}

export type MenuItem = { label: string; onClick?: () => void; href?: string; danger?: boolean; download?: boolean; icon?: ReactNode };

export function ActionMenu({ items, label = "More actions", className, trigger }: { items: MenuItem[]; label?: string; className?: string; trigger?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div ref={ref} className={cn("relative inline-block", className)}>
      <button type="button" aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)} className={trigger ? undefined : "flex h-8 w-8 items-center justify-center rounded-md text-[#1a3fb8] hover:bg-[#eef3fd]"}>
        {trigger ?? <MoreHorizontal className="h-5 w-5" strokeWidth={3} />}
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-40 mt-1 min-w-[190px] rounded-lg border border-[#e3e9f5] bg-white py-1.5 text-left shadow-lg">
          {items.map((it) => {
            const cls = cn("flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-[#f3f6fb]", it.danger ? "text-rose-600" : "text-[#0d1b52]");
            return it.href ? (
              it.download ? (
                <a key={it.label} role="menuitem" href={it.href} download className={cls} onClick={() => setOpen(false)}>
                  {it.icon}
                  {it.label}
                </a>
              ) : (
                <Link key={it.label} role="menuitem" href={it.href} className={cls} onClick={() => setOpen(false)}>
                  {it.icon}
                  {it.label}
                </Link>
              )
            ) : (
              <button
                key={it.label}
                type="button"
                role="menuitem"
                className={cls}
                onClick={() => {
                  setOpen(false);
                  it.onClick?.();
                }}
              >
                {it.icon}
                {it.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function Pagination({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  if (pages <= 1) return null;
  const list: (number | "…")[] = [];
  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || Math.abs(i - page) <= 1) list.push(i);
    else if (list[list.length - 1] !== "…") list.push("…");
  }
  return (
    <nav aria-label="Pagination" className="flex items-center gap-1">
      <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)} className="flex h-8 w-8 items-center justify-center rounded-md text-[#1a3fb8] hover:bg-[#eef3fd] disabled:opacity-40">
        <ChevronLeft className="h-4 w-4" />
      </button>
      {list.map((p, i) =>
        p === "…" ? (
          <span key={`e${i}`} className="px-1 text-sm text-[#4b5a7a]">
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            aria-current={p === page ? "page" : undefined}
            onClick={() => onPage(p)}
            className={cn("h-8 min-w-8 rounded-md px-2 text-sm font-medium", p === page ? "bg-[#1a5cff] text-white" : "text-[#0d1b52] hover:bg-[#eef3fd]")}
          >
            {p}
          </button>
        ),
      )}
      <button type="button" aria-label="Next page" disabled={page >= pages} onClick={() => onPage(page + 1)} className="flex h-8 w-8 items-center justify-center rounded-md text-[#1a3fb8] hover:bg-[#eef3fd] disabled:opacity-40">
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange, className, bar }: { tabs: { id: T; label: ReactNode; icon?: ReactNode }[]; value: T; onChange: (t: T) => void; className?: string; bar?: boolean }) {
  if (bar)
    return (
      <div role="tablist" className={cn("flex overflow-x-auto rounded-lg border border-[#dbe5f7] bg-white", className)}>
        {tabs.map((t, i) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={value === t.id}
            onClick={() => onChange(t.id)}
            className={cn(
              "inline-flex h-11 min-w-[120px] flex-1 items-center justify-center gap-2 whitespace-nowrap px-4 text-[14px] font-semibold transition-colors [&>svg]:h-[18px] [&>svg]:w-[18px] [&>svg]:[stroke-width:2.4]",
              i > 0 && "border-l border-[#dbe5f7]",
              value === t.id ? "bg-[#1a5cff] text-white [&>svg]:text-white" : "text-[#0b1f8f] hover:bg-[#f3f7ff] [&>svg]:text-[#1a5cff]",
            )}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>
    );
  return (
    <div role="tablist" className={cn("flex flex-wrap gap-1.5", className)}>
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={cn(
            "inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-[13px] font-medium transition-colors [&>svg]:h-4 [&>svg]:w-4",
            value === t.id ? "border-[#1a5cff] bg-[#1a5cff] text-white" : "border-[#e3e9f5] bg-white text-[#1a3fb8] hover:bg-[#f3f7ff]",
          )}
        >
          {t.icon}
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function UnderlineTabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: ReactNode }[]; value: T; onChange: (t: T) => void }) {
  return (
    <div role="tablist" className="flex gap-5 border-b border-[#e3e9f5]">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={cn("-mb-px border-b-2 pb-2.5 text-sm font-medium", value === t.id ? "border-[#1a5cff] text-[#1a5cff]" : "border-transparent text-[#4b5a7a] hover:text-[#0d1b52]")}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function ConfirmModal({ title, body, confirm, danger, onConfirm, onClose }: { title: string; body: ReactNode; confirm: string; danger?: boolean; onConfirm: () => Promise<unknown> | void; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal title={title} onClose={onClose}>
      <div className={cn("text-sm", MUTED)}>{body}</div>
      <div className="mt-5 flex justify-end gap-3">
        <button type="button" onClick={onClose} className={cn(BTN_LIGHT, "h-10")}>
          Cancel
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await onConfirm();
              onClose();
            } finally {
              setBusy(false);
            }
          }}
          className={cn(danger ? "inline-flex items-center justify-center gap-2 rounded-md bg-rose-600 px-4 font-medium text-white hover:bg-rose-700" : BTN, "h-10")}
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          {confirm}
        </button>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ data hooks */

export class StudioError extends Error {}

/** Runs a trainer action on the server, toasts the outcome and refreshes the page data. */
export function useStudio() {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  const run = useCallback(
    async <T = { ok: boolean; id?: string },>(action: string, payload: Record<string, unknown>, opts: { success?: string; refresh?: boolean; key?: string; quiet?: boolean } = {}): Promise<T | null> => {
      setBusy(opts.key ?? action);
      try {
        const res = await fetch("/api/trainer/actions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, payload }) });
        const json = await res.json().catch(() => null);
        if (!res.ok) throw new StudioError(json?.error ?? "Something went wrong. Please try again.");
        if (opts.success) toast(opts.success);
        if (opts.refresh !== false) router.refresh();
        if (/^(notification|conversation)\./.test(action)) window.dispatchEvent(new Event(TRAINER_BADGES_EVENT));
        return json as T;
      } catch (err) {
        if (!opts.quiet) toast(err instanceof Error ? err.message : "Something went wrong.", "error");
        return null;
      } finally {
        setBusy(null);
      }
    },
    [router, toast],
  );

  const upload = useCallback(
    async (file: File): Promise<{ id: string; name: string; size: number } | null> => {
      setBusy("upload");
      try {
        if (file.size <= 10 * 1024 * 1024) {
          const form = new FormData();
          form.append("file", file);
          const res = await fetch("/api/trainer/files", { method: "POST", body: form });
          const json = await res.json().catch(() => null);
          if (!res.ok) throw new Error(json?.error ?? "Upload failed.");
          return json;
        }

        // High-speed parallel chunked upload for 3 GB - 6 GB+ files
        let lastPct = -1;
        const saved = await uploadLargeFileParallel(file, {
          onProgress: (pct, speedMBps, eta) => {
            if (pct >= lastPct + 15 || pct === 100) {
              lastPct = pct;
              const mbUploaded = ((file.size * (pct / 100)) / (1024 * 1024)).toFixed(0);
              const mbTotal = (file.size / (1024 * 1024)).toFixed(0);
              if (pct < 100) {
                toast(`Uploading: ${pct}% (${mbUploaded} / ${mbTotal} MB) • ${speedMBps} MB/s • ~${eta}s left`);
              }
            }
          },
        });
        toast(`Upload complete: ${file.name} (${(file.size / (1024 * 1024)).toFixed(0)} MB)`, "ok");
        return saved;
      } catch (err) {
        toast(err instanceof Error ? err.message : "Upload failed.", "error");
        return null;
      } finally {
        setBusy(null);
      }
    },
    [toast],
  );

  return { run, upload, busy, toast, router };
}

/** High-speed parallel chunked uploader supporting files up to 10 GB+ */
export async function uploadLargeFileParallel(
  file: File,
  opts?: { onProgress?: (percent: number, speedMbps: number, etaSeconds: number) => void },
): Promise<{ id: string; name: string; size: number }> {
  const CHUNK_SIZE = 12 * 1024 * 1024; // 12 MB chunks for optimal high-throughput transfer
  const CONCURRENCY = 6; // 6 parallel chunk streams
  const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
  const uploadId = "upl_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 9);

  // 1. Initialize chunked session
  const initForm = new FormData();
  initForm.append("action", "init");
  initForm.append("uploadId", uploadId);
  initForm.append("fileName", file.name);
  initForm.append("totalSize", String(file.size));
  initForm.append("totalChunks", String(totalChunks));
  initForm.append("chunkSize", String(CHUNK_SIZE));

  const initRes = await fetch("/api/trainer/files/chunk", { method: "POST", body: initForm });
  if (!initRes.ok) {
    const err = await initRes.json().catch(() => null);
    throw new Error(err?.error || "Failed to initialize high-speed upload session.");
  }

  let nextIndex = 0;
  let bytesUploaded = 0;
  const startTime = Date.now();

  async function worker() {
    while (nextIndex < totalChunks) {
      const idx = nextIndex++;
      const start = idx * CHUNK_SIZE;
      const end = Math.min(file.size, (idx + 1) * CHUNK_SIZE);
      const chunkBlob = file.slice(start, end);

      const chunkForm = new FormData();
      chunkForm.append("uploadId", uploadId);
      chunkForm.append("chunkIndex", String(idx));
      chunkForm.append("chunkSize", String(CHUNK_SIZE));
      chunkForm.append("chunk", chunkBlob, file.name);

      let success = false;
      let attempts = 0;
      while (!success && attempts < 3) {
        attempts++;
        try {
          const res = await fetch("/api/trainer/files/chunk", { method: "POST", body: chunkForm });
          if (res.ok) {
            success = true;
          } else {
            await new Promise((r) => setTimeout(r, 400 * attempts));
          }
        } catch {
          await new Promise((r) => setTimeout(r, 400 * attempts));
        }
      }

      if (!success) {
        throw new Error(`Upload stalled at chunk ${idx + 1} of ${totalChunks}. Please check your connection.`);
      }

      bytesUploaded += (end - start);
      const elapsed = (Date.now() - startTime) / 1000;
      const speedMBps = elapsed > 0 ? (bytesUploaded / (1024 * 1024)) / elapsed : 0;
      const remainingBytes = file.size - bytesUploaded;
      const eta = speedMBps > 0 ? Math.round((remainingBytes / (1024 * 1024)) / speedMBps) : 0;
      const pct = Math.min(99, Math.round((bytesUploaded / file.size) * 100));

      opts?.onProgress?.(pct, Math.round(speedMBps * 10) / 10, eta);
    }
  }

  // Run 6 concurrent workers
  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, totalChunks) }, () => worker()),
  );

  // 2. Finalize
  const finalForm = new FormData();
  finalForm.append("action", "finalize");
  finalForm.append("uploadId", uploadId);
  finalForm.append("fileName", file.name);
  finalForm.append("totalSize", String(file.size));

  const finalRes = await fetch("/api/trainer/files/chunk", { method: "POST", body: finalForm });
  if (!finalRes.ok) {
    const err = await finalRes.json().catch(() => null);
    throw new Error(err?.error || "Failed to finalize video upload.");
  }

  const finalJson = await finalRes.json();
  opts?.onProgress?.(100, 0, 0);
  return finalJson.file;
}

/** Opens a hidden file picker and resolves with the chosen file. */
export function pickFile(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.oncancel = () => resolve(null);
    input.click();
  });
}

/** Reads a media file's duration in the browser (seconds), or null. */
export function mediaDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const el = document.createElement(file.type.startsWith("audio") ? "audio" : "video");
    const url = URL.createObjectURL(file);
    el.preload = "metadata";
    let done = false;
    const finish = (val: number | null) => {
      if (done) return;
      done = true;
      try {
        URL.revokeObjectURL(url);
      } catch {}
      resolve(val);
    };
    el.onloadedmetadata = () => {
      finish(Number.isFinite(el.duration) ? el.duration : null);
    };
    el.onerror = () => {
      finish(null);
    };
    el.src = url;
    // Allow up to 15 seconds for 5+ hour large videos without hanging
    setTimeout(() => finish(null), 15000);
  });
}

export function downloadUrl(href: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = "";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/* ------------------------------------------------------------------ charts */

export function BarChart({ data, legend, height = 190, max, step }: { data: { label: string; a: number; b?: number }[]; legend?: [string, string?]; height?: number; max?: number; step?: number }) {
  const top = max ?? Math.max(10, Math.ceil(Math.max(...data.flatMap((d) => [d.a, d.b ?? 0])) / 100) * 100);
  const s = step ?? top / 5;
  const ticks = [...Array(Math.round(top / s) + 1)].map((_, i) => i * s);
  const W = 420;
  const H = height;
  const left = 40;
  const bottom = 22;
  const plotH = H - bottom - 8;
  const slot = (W - left) / data.length;
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={legend ? `${legend.filter(Boolean).join(" and ")} chart` : "Bar chart"}>
        {ticks.map((t) => {
          const y = 8 + plotH - (t / top) * plotH;
          return (
            <g key={t}>
              <line x1={left} x2={W} y1={y} y2={y} stroke="#e8edf6" />
              <text x={left - 6} y={y + 4} textAnchor="end" fontSize="11" fill="#0d1b52">
                {t.toLocaleString()}
              </text>
            </g>
          );
        })}
        {data.map((d, i) => {
          const bw = d.b === undefined ? slot * 0.4 : slot * 0.28;
          const x0 = left + i * slot + (d.b === undefined ? (slot - bw) / 2 : slot * 0.18);
          const ha = (d.a / top) * plotH;
          const hb = ((d.b ?? 0) / top) * plotH;
          return (
            <g key={d.label}>
              <rect x={x0} y={8 + plotH - ha} width={bw} height={ha} rx="2" fill="#1a5cff">
                <title>{`${d.label}: ${d.a}`}</title>
              </rect>
              {d.b !== undefined && (
                <rect x={x0 + bw + 2} y={8 + plotH - hb} width={bw} height={hb} rx="2" fill="#8fb5ff">
                  <title>{`${d.label}: ${d.b}`}</title>
                </rect>
              )}
              <text x={left + i * slot + slot / 2} y={H - 5} textAnchor="middle" fontSize="11" fill="#0d1b52">
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
      {legend && (
        <div className="mt-2 flex flex-wrap justify-center gap-5 text-[13px] text-[#0d1b52]">
          <span className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded-sm bg-[#1a5cff]" />
            {legend[0]}
          </span>
          {legend[1] && (
            <span className="flex items-center gap-2">
              <span className="h-3.5 w-3.5 rounded-sm bg-[#8fb5ff]" />
              {legend[1]}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export function Donut({ segments, size = 120, stroke = 18, children }: { segments: { value: number; color: string; label?: string }[]; size?: number; stroke?: number; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  let acc = 0;
  return (
    <div className="relative flex-none" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="-rotate-90" width={size} height={size} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e8edf6" strokeWidth={stroke} />
        {segments.map((s, i) => {
          const len = (s.value / total) * c;
          const el = <circle key={i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={s.color} strokeWidth={stroke} strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-acc} />;
          acc += len;
          return el;
        })}
      </svg>
      {children && <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>}
    </div>
  );
}

export function RingIcon({ value, size = 34, stroke = 6 }: { value: number; size?: number; stroke?: number }) {
  return <Donut size={size} stroke={stroke} segments={[{ value, color: "#1a5cff" }, { value: 100 - value, color: "transparent" }]} />;
}

export function LineChart({ series, labels, height = 180, max }: { series: { name: string; color: string; values: number[]; dashed?: boolean }[]; labels: string[]; height?: number; max?: number }) {
  const W = 520;
  const H = height;
  const left = 34;
  const bottom = 22;
  const plotH = H - bottom - 8;
  const top = max ?? Math.max(10, Math.ceil(Math.max(...series.flatMap((s) => s.values)) / 40) * 40);
  const n = Math.max(1, (series[0]?.values.length ?? 1) - 1);
  const x = (i: number) => left + (i / n) * (W - left - 6);
  const y = (v: number) => 8 + plotH - (v / top) * plotH;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(top * f));
  const labelEvery = Math.max(1, Math.ceil(labels.length / 7));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={series.map((s) => s.name).join(" and ")}>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={left} x2={W} y1={y(t)} y2={y(t)} stroke="#e8edf6" />
          <text x={left - 6} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#0d1b52">
            {t}
          </text>
        </g>
      ))}
      {series.map((s) => (
        <g key={s.name}>
          <polyline points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(" ")} fill="none" stroke={s.color} strokeWidth="2.2" strokeDasharray={s.dashed ? "5 4" : undefined} />
          {!s.dashed && <polygon points={`${x(0)},${y(0)} ${s.values.map((v, i) => `${x(i)},${y(v)}`).join(" ")} ${x(s.values.length - 1)},${y(0)}`} fill={s.color} opacity="0.08" />}
        </g>
      ))}
      {labels.map((l, i) =>
        i % labelEvery === 0 || i === labels.length - 1 ? (
          <text key={`${l}-${i}`} x={x(i)} y={H - 5} textAnchor="middle" fontSize="11" fill="#0d1b52">
            {l}
          </text>
        ) : null,
      )}
    </svg>
  );
}

export function ProgressBar({ value, className, color = "#1a5cff" }: { value: number; className?: string; color?: string }) {
  return (
    <span className={cn("block h-2.5 overflow-hidden rounded-full bg-[#e3e9f5]", className)} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <span className="block h-full rounded-full" style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: color }} />
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className={cn("py-8 text-center text-sm", MUTED)}>{children}</p>;
}

/** INPUT plus overrides — drops the base width / padding / size / background classes an override replaces (cn() doesn't merge Tailwind conflicts). */
export function inputCls(...extra: (string | false | null | undefined)[]) {
  const e = cn(...extra);
  let base = INPUT;
  if (/(^|\s)!?(w-|flex-1)/.test(e)) base = base.replace("w-full ", "");
  if (/(^|\s)py-/.test(e)) base = base.replace(" py-2", "");
  if (/(^|\s)pl-/.test(e)) base = base.replace(" px-3", " pr-3");
  if (/(^|\s)text-(xs|sm|base|\[\d)/.test(e)) base = base.replace(" text-sm", "");
  if (/(^|\s)bg-/.test(e)) base = base.replace(" bg-white", "");
  if (/(^|\s)text-\[#/.test(e)) base = base.replace(" text-[#0d1b52]", "");
  return cn(base, e);
}
