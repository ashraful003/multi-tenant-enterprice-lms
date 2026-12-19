"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, ChevronLeft, ChevronRight, ClipboardCheck, X } from "lucide-react";
import { cn } from "@/lib/utils";

// Shared building blocks of the Organization Admin screens.

const fmt = (n: number) => n.toLocaleString("en-US");


export function Trend({ children }: { children: ReactNode }) {
  return <span className="inline-flex items-center gap-1 font-medium text-emerald-600"><ArrowUp className="h-3.5 w-3.5 stroke-[2.5]" />{children}</span>;
}

/** KPI tile: a link (href) or a filter toggle (onClick + active). */
export function Kpi({ href, onClick, active, icon, tone, label, value, sub }: { href?: string; onClick?: () => void; active?: boolean; icon: ReactNode; tone: string; label: string; value: string; sub: ReactNode }) {
  const cls = cn(
    "flex items-start gap-2.5 rounded-2xl border bg-white px-3 py-3.5 text-left shadow-[0_1px_3px_rgba(15,27,61,0.04)] transition-all hover:border-[#bfd6fd] hover:shadow-md",
    active ? "border-[#1a5cff] ring-1 ring-[#1a5cff]/20" : "border-slate-200/80",
  );
  const body = (
    <>
      <span className={cn("flex h-10 w-10 flex-none items-center justify-center rounded-xl", tone)}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] font-medium leading-tight text-[#334155]">{label}</span>
        <span className="mt-0.5 block text-[24px] font-extrabold leading-tight text-[#0f1b3d]">{value}</span>
        <span className="mt-0.5 block text-[10.5px] leading-tight">{sub}</span>
      </span>
    </>
  );
  return href ? <Link href={href} className={cls}>{body}</Link> : <button type="button" onClick={onClick} aria-pressed={active} className={cls}>{body}</button>;
}

export function Card({ title, href, onAction, hint, children }: { title: string; href?: string; onAction?: () => void; hint?: string; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-[16px] font-bold text-[#0f1b3d]" title={hint}>{title}</h2>
        {href && <Link href={href} className="flex-none text-[12.5px] font-semibold text-[#1a5cff] hover:underline">View all</Link>}
        {!href && onAction && <button type="button" onClick={onAction} className="flex-none text-[12.5px] font-semibold text-[#1a5cff] hover:underline">View all</button>}
      </div>
      {children}
    </section>
  );
}

export function QuickAction({ icon, tone, title, sub, onClick, href }: { icon: ReactNode; tone: string; title: string; sub: string; onClick?: () => void; href?: string }) {
  const inner = (
    <>
      <span className="flex items-start justify-between">{icon}<ChevronRight className="h-4 w-4 opacity-70" /></span>
      <span className="mt-3 block text-[13px] font-bold">{title}</span>
      <span className="block text-[11px] text-slate-500">{sub}</span>
    </>
  );
  const cls = cn("block rounded-xl p-3.5 text-left transition-shadow hover:shadow-md", tone);
  return href ? <Link href={href} className={cls}>{inner}</Link> : <button type="button" onClick={onClick} className={cls}>{inner}</button>;
}

export function Donut({ rows, total, centerLabel = "Employees", onSelect, active }: { rows: { key: string; label: string; color: string; value: number }[]; total: number; centerLabel?: string; onSelect?: (key: string) => void; active?: string | null }) {
  const r = 50;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="relative h-[116px] w-[116px] flex-none">
      <svg viewBox="0 0 130 130" className="h-full w-full -rotate-90">
        <circle cx="65" cy="65" r={r} fill="none" stroke="#f1f5f9" strokeWidth="16" />
        {total > 0 && rows.map((row) => {
          if (!row.value) return null;
          const len = (row.value / total) * c;
          const el = <circle key={row.key} cx="65" cy="65" r={r} fill="none" stroke={row.color} strokeWidth="16" strokeDasharray={`${Math.max(len - 1.5, 0.5)} ${c}`} strokeDashoffset={-offset} opacity={active && active !== row.key ? 0.3 : 1} className={onSelect ? "cursor-pointer" : undefined} onClick={onSelect ? () => onSelect(row.key) : undefined}><title>{`${row.label}: ${row.value}`}</title></circle>;
          offset += len;
          return el;
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[22px] font-extrabold leading-none text-[#0f1b3d]">{fmt(total)}</span>
        <span className="mt-1 text-[11px] text-slate-500">{centerLabel}</span>
      </div>
    </div>
  );
}

export function Initials({ name }: { name: string }) {
  const parts = name.trim().split(/\s+/);
  const tones = ["bg-violet-100 text-violet-700", "bg-sky-100 text-sky-700", "bg-emerald-100 text-emerald-700", "bg-amber-100 text-amber-700", "bg-rose-100 text-rose-700"];
  const tone = tones[name.length % tones.length];
  return <span className={cn("flex h-6 w-6 flex-none items-center justify-center rounded-full text-[9.5px] font-bold", tone)}>{((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase()}</span>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-5 text-center text-xs text-slate-500">{children}</p>;
}

export function Detail({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0"><dt className="text-slate-400">{label}</dt><dd className="mt-0.5 break-words font-semibold text-[#0f1b3d]">{value}</dd></div>;
}

export function Footer({ children }: { children: ReactNode }) {
  return <div className="mt-5 flex flex-wrap items-center justify-end gap-2">{children}</div>;
}

export function PrimaryButton({ children, onClick, disabled }: { children: ReactNode; onClick: () => void; disabled?: boolean }) {
  return <button type="button" onClick={onClick} disabled={disabled} className="inline-flex items-center gap-1.5 rounded-lg bg-[#1a5cff] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1450e6] disabled:opacity-50">{children}</button>;
}

export function ModalShell({ title, subtitle, onClose, children }: { title: string; subtitle?: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-100 bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div><h3 className="text-base font-bold text-[#0f1b3d]">{title}</h3>{subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}</div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export interface FieldDef {
  name: string;
  label: string;
  type?: string;
  placeholder?: string;
  options?: string[];
  initial?: string;
}

export function FormModal({ title, subtitle, fields, submitLabel, onClose, onSubmit }: {
  title: string;
  subtitle: string;
  fields: FieldDef[];
  submitLabel: string;
  onClose: () => void;
  /** returns an error message, or null when the form was accepted */
  onSubmit: (values: Record<string, string>) => string | null;
}) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map((f) => [f.name, f.initial ?? (f.options ? f.options[0] : "")])),
  );
  const [error, setError] = useState<string | null>(null);
  const input = "h-9 w-full rounded-lg border border-slate-200 px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none";
  return (
    <ModalShell title={title} subtitle={subtitle} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setError(onSubmit(values));
        }}
        className="grid grid-cols-2 gap-3 text-xs font-medium text-slate-600"
      >
        {fields.map((f) => (
          <label key={f.name} className={cn("flex flex-col gap-1", (f.name === "title" || f.name === "name" || f.name === "plan") && "col-span-2")}>
            {f.label}
            {f.options ? (
              <select value={values[f.name]} onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))} className={input}>
                {f.options.map((o) => <option key={o}>{o}</option>)}
              </select>
            ) : (
              <input type={f.type ?? "text"} value={values[f.name]} placeholder={f.placeholder} onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))} className={input} />
            )}
          </label>
        ))}
        {error && <p className="col-span-2 text-[11.5px] text-rose-600">{error}</p>}
        <div className="col-span-2 mt-2 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
          <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-[#1a5cff] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1450e6]"><ClipboardCheck className="h-3.5 w-3.5" />{submitLabel}</button>
        </div>
      </form>
    </ModalShell>
  );
}

export interface OrgHeroStat {
  icon: ReactNode;
  label: string;
  href?: string;
  onClick?: () => void;
}

/** Organization Admin hero: greeting, description, info row and tagline over a mountain illustration. */
export function OrgHero({ title, description, stats, tagline = "Investing in people today for a brighter tomorrow." }: {
  title: ReactNode;
  description: ReactNode;
  stats: OrgHeroStat[];
  tagline?: string;
}) {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-[#dce9fd] bg-[linear-gradient(90deg,#edf4ff_0%,#e9f2ff_50%,#e3eefd_100%)] px-6 py-5 sm:px-8">
      {/* snowy peaks and pine trees, softened to the header's pale blue; both edges fade out */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/studio-hero-blank.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 hidden max-w-none select-none md:block"
        style={{
          width: "55%",
          left: "46%",
          filter: "saturate(0.62) brightness(1.08)",
          WebkitMaskImage: "linear-gradient(to right, transparent 0%, black 16%, black 80%, transparent 100%)",
          maskImage: "linear-gradient(to right, transparent 0%, black 16%, black 80%, transparent 100%)",
        }}
      />
      <div className="relative z-10 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="min-w-0">
          <h1 className="flex flex-wrap items-center gap-2 text-[26px] font-extrabold tracking-[-0.02em] text-[#0a1636]">{title}</h1>
          <p className="mt-1 text-[14px] text-[#33476b]">{description}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-7 gap-y-2 text-[12.5px] text-[#33476b]">
            {stats.map((s) => {
              const inner = (
                <>
                  <span className="text-[#1a5cff]">{s.icon}</span>
                  {s.label}
                </>
              );
              if (s.href) return <Link key={s.label} href={s.href} className="flex items-center gap-1.5 hover:text-[#1a5cff]">{inner}</Link>;
              if (s.onClick) return <button key={s.label} type="button" onClick={s.onClick} className="flex items-center gap-1.5 hover:text-[#1a5cff]">{inner}</button>;
              return <span key={s.label} className="flex items-center gap-1.5">{inner}</span>;
            })}
          </div>
        </div>
        <div className="max-w-[150px] flex-none lg:mr-2">
          <p className="text-[15px] leading-snug text-[#1e3a6e]">{tagline}</p>
          <span className="mt-2.5 block h-[2.5px] w-7 rounded-full bg-[#1e3a6e]" />
        </div>
      </div>
    </section>
  );
}

/* ---------- directory screens (Departments, Learning Plans) ---------- */

export function KpiTile({ onClick, active, icon, tone, label, value, sub }: { onClick: () => void; active?: boolean; icon: ReactNode; tone: string; label: string; value: string; sub: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={cn("flex items-start gap-3 rounded-2xl border bg-white px-3.5 py-3.5 text-left shadow-[0_1px_3px_rgba(15,27,61,0.04)] transition-all hover:border-[#bfd6fd] hover:shadow-md", active ? "border-[#1a5cff] ring-1 ring-[#1a5cff]/20" : "border-slate-200/80")}>
      <span className={cn("flex h-11 w-11 flex-none items-center justify-center rounded-xl", tone)}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] font-medium leading-tight text-[#334155]">{label}</span>
        <span className="mt-1 block text-[24px] font-extrabold leading-tight text-[#0f1b3d]">{value}</span>
        <span className="mt-1 block text-[11px] leading-tight">{sub}</span>
      </span>
    </button>
  );
}

/** "+20% from last month"; `invert` makes an increase bad (red), e.g. at-risk counts */
export function TrendText({ value, suffix, invert }: { value: number; suffix: string; invert?: boolean }) {
  const up = value >= 0;
  const good = invert ? value <= 0 : up;
  return (
    <span className={cn("inline-flex items-center gap-1 font-medium", good ? "text-emerald-600" : "text-rose-600")}>
      {up ? <ArrowUp className="h-3.5 w-3.5 stroke-[2.5]" /> : <ArrowDown className="h-3.5 w-3.5 stroke-[2.5]" />}
      {up ? "+" : "−"}{Math.abs(value)}{suffix}
    </span>
  );
}

export function Panel({ title, onViewAll, children }: { title: string; onViewAll: () => void; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-[16px] font-bold text-[#0f1b3d]">{title}</h2>
        <button type="button" onClick={onViewAll} className="flex-none text-[12.5px] font-semibold text-[#1a5cff] hover:underline">View all</button>
      </div>
      {children}
    </section>
  );
}

export function Quick({ icon, tone, title, sub, onClick, href }: { icon: ReactNode; tone: string; title: string; sub: string; onClick?: () => void; href?: string }) {
  const cls = cn("flex items-center gap-2.5 rounded-xl p-3 text-left transition-shadow hover:shadow-md", tone);
  const inner = (
    <>
      <span className="flex-none">{icon}</span>
      <span className="min-w-0">
        <span className="block text-[12.5px] font-semibold leading-tight text-[#0f1b3d]">{title}</span>
        <span className="mt-0.5 block text-[11px] leading-tight text-slate-500">{sub}</span>
      </span>
    </>
  );
  return href ? <Link href={href} className={cls}>{inner}</Link> : <button type="button" onClick={onClick} className={cls}>{inner}</button>;
}

/** clickable donut; `size` in px, `stroke` ring thickness, `gap` white space between slices (0 = seamless) */
export function BigDonut({ rows, total, active, onSelect, centerLabel = "Employees", size = 128, stroke = 20, gap = 1.5, large }: { rows: { key: string; label: string; color: string; value: number }[]; total: number; active: string | null; onSelect: (key: string) => void; centerLabel?: string; size?: number; stroke?: number; gap?: number; large?: boolean }) {
  const r = 62 - stroke / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="relative flex-none" style={{ width: size, height: size }}>
      <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
        <circle cx="70" cy="70" r={r} fill="none" stroke="#f1f5f9" strokeWidth={stroke} />
        {rows.map((row) => {
          if (!row.value) return null;
          const len = (row.value / total) * c;
          const el = (
            <circle key={row.key} cx="70" cy="70" r={r} fill="none" stroke={row.color} strokeWidth={stroke} strokeDasharray={`${Math.max(len - gap, 0.5)} ${c}`} strokeDashoffset={-offset}
              opacity={active && active !== row.key ? 0.3 : 1} className="cursor-pointer" onClick={() => onSelect(row.key)}>
              <title>{`${row.label}: ${row.value}`}</title>
            </circle>
          );
          offset += len;
          return el;
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        {/* 4+ digit totals ("1,240") get a smaller size so they sit comfortably inside the ring */}
        <span className={cn("font-extrabold leading-none text-[#0f1b3d]", fmt(total).length > 4 ? "text-[21px]" : large ? "text-[27px]" : "text-[24px]")}>{fmt(total)}</span>
        <span className={cn("mt-1 max-w-[84px] text-center leading-tight", fmt(total).length > 4 ? "text-[11px] text-[#334155]" : large ? "text-[12.5px] text-[#334155]" : "text-[12px] text-slate-500")}>{centerLabel}</span>
      </div>
    </div>
  );
}

export function Select({ value, onChange, options, label, className }: { value: string; onChange: (v: string) => void; options: readonly string[]; label: string; className?: string }) {
  return (
    <div className={cn("relative", className)}>
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-2.5 pr-7 text-[12.5px] font-medium text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none">
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
    </div>
  );
}

export type SortState<K extends string> = { key: K; dir: "asc" | "desc" } | null;

/** sortable column header: asc → desc → off; `idleIcon` shows the neutral arrow while inactive */
export function SortHead<K extends string>({ label, k, sort, setSort, idleIcon }: { label: string; k: K; sort: SortState<K>; setSort: (s: SortState<K>) => void; idleIcon?: boolean }) {
  const active = sort?.key === k;
  return (
    <button type="button" onClick={() => setSort(!active ? { key: k, dir: "asc" } : sort.dir === "asc" ? { key: k, dir: "desc" } : null)}
      className={cn("inline-flex items-center gap-1 font-semibold", active ? "text-[#1a5cff]" : "hover:text-[#1a5cff]")}>
      {label}
      {active ? (sort.dir === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />) : idleIcon && <ArrowUpDown className="h-3 w-3 text-slate-400" />}
    </button>
  );
}

/** pager: every page when there are few, otherwise a sliding window of five (`edges` adds "… last") */
export function Pages({ page, total, onChange, edges }: { page: number; total: number; onChange: (p: number) => void; edges?: boolean }) {
  const start = total <= 7 ? 1 : Math.min(Math.max(1, page - 2), total - 4);
  const count = total <= 7 ? total : 5;
  const base = "flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-[12px] font-semibold";
  return (
    <div className="flex items-center gap-1">
      <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => onChange(page - 1)} className={cn(base, "border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40")}><ChevronLeft className="h-4 w-4" /></button>
      {Array.from({ length: count }, (_, i) => start + i).map((p) => (
        <button key={p} type="button" onClick={() => onChange(p)} className={cn(base, p === page ? "bg-[#1a5cff] text-white" : "text-slate-700 hover:bg-slate-100")}>{p}</button>
      ))}
      {edges && start + count - 1 < total && (
        <>
          {start + count < total && <span className="px-1 text-slate-400">…</span>}
          <button type="button" onClick={() => onChange(total)} className={cn(base, "text-slate-700 hover:bg-slate-100")}>{total}</button>
        </>
      )}
      <button type="button" aria-label="Next page" disabled={page >= total} onClick={() => onChange(page + 1)} className={cn(base, "border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40")}><ChevronRight className="h-4 w-4" /></button>
    </div>
  );
}

export function Small({ children, onClick, icon }: { children: ReactNode; onClick: () => void; icon: ReactNode }) {
  return <button type="button" onClick={onClick} className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11.5px] font-semibold text-slate-700 hover:bg-slate-50">{icon}{children}</button>;
}

export function MenuItem({ children, icon, onClick, danger }: { children: ReactNode; icon: ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button type="button" role="menuitem" onClick={onClick} className={cn("flex w-full items-center gap-2 px-3 py-2 text-left text-[12.5px]", danger ? "text-rose-600 hover:bg-rose-50" : "text-slate-700 hover:bg-slate-50")}>
      <span className={danger ? "" : "text-slate-400"}>{icon}</span>{children}
    </button>
  );
}

/* ---------- Trainers / Sessions designs ---------- */

/** pale sky, blue peaks and a pine forest on the right (Compliance design); the image fades in from the left */
function AlpineBackdrop() {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/images/compliance-hero-bg.png" alt="" aria-hidden="true" className="pointer-events-none absolute -right-[80px] top-0 hidden h-full w-auto max-w-none select-none md:block"
      style={{ WebkitMaskImage: "linear-gradient(to right, transparent 0%, black 34%, black 100%)", maskImage: "linear-gradient(to right, transparent 0%, black 34%, black 100%)" }} />
  );
}

/**
 * Hero with a breadcrumb line, title and description over the mountain backdrop, plus either a short
 * quote (Trainers / Sessions) or an info row with a tagline (Assessments).
 */
export function QuoteHero({ breadcrumb, title, description, quote, stats, tagline, backdrop = "studio" }: { breadcrumb: string; title: string; description: string; quote?: [string, string]; stats?: OrgHeroStat[]; tagline?: string; backdrop?: "studio" | "alpine" }) {
  return (
    <section className={cn("relative overflow-hidden rounded-2xl border border-[#dce9fd] px-6 py-5 sm:px-8", backdrop === "alpine" ? "bg-[linear-gradient(90deg,#f4f8ff_0%,#ecf4ff_45%,#e2eefd_100%)]" : "bg-[linear-gradient(90deg,#edf4ff_0%,#e9f2ff_50%,#e3eefd_100%)]")}>
      {backdrop === "alpine" ? <AlpineBackdrop /> : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/images/studio-hero-blank.jpg" alt="" aria-hidden="true" className="pointer-events-none absolute bottom-0 hidden max-w-none select-none md:block"
          style={{ width: "55%", left: "46%", filter: "saturate(0.62) brightness(1.08)", WebkitMaskImage: "linear-gradient(to right, transparent 0%, black 16%, black 80%, transparent 100%)", maskImage: "linear-gradient(to right, transparent 0%, black 16%, black 80%, transparent 100%)" }} />
      )}
      <div className="relative z-10 flex flex-col justify-between gap-3 lg:flex-row">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-[#1a5cff]">{breadcrumb}</p>
          <h1 className="mt-1 text-[30px] font-extrabold tracking-[-0.02em] text-[#0a1636]">{title}</h1>
          <p className="mt-1 max-w-[720px] text-[14px] text-[#33476b]">{description}</p>
          {stats && stats.length > 0 && (
            <div className={cn("mt-3 flex flex-wrap items-center gap-y-2 text-[12.5px] text-[#33476b]", backdrop === "alpine" ? "gap-x-5 [text-shadow:0_0_6px_rgba(255,255,255,0.95),0_0_2px_rgba(255,255,255,0.9)]" : "gap-x-7")}>
              {stats.map((s) => {
                const inner = (
                  <>
                    <span className="text-[#1a5cff]">{s.icon}</span>
                    {s.label}
                  </>
                );
                if (s.href) return <Link key={s.label} href={s.href} className="flex items-center gap-1.5 hover:text-[#1a5cff]">{inner}</Link>;
                if (s.onClick) return <button key={s.label} type="button" onClick={s.onClick} className="flex items-center gap-1.5 hover:text-[#1a5cff]">{inner}</button>;
                return <span key={s.label} className="flex items-center gap-1.5">{inner}</span>;
              })}
            </div>
          )}
        </div>
        {quote && <p className="flex-none text-[14px] font-semibold leading-snug text-[#1e3a6e] lg:mr-24 lg:mt-3">“ {quote[0]}<br />&nbsp;&nbsp;{quote[1]} ”</p>}
        {tagline && (
          <div className={cn("flex-none lg:mr-2", backdrop === "alpine" ? "max-w-[170px] lg:-mt-1 lg:self-start" : "max-w-[150px] lg:self-center")}>
            <p className={cn("whitespace-pre-line text-[15px] leading-snug text-[#1e3a6e]", backdrop === "alpine" && "font-medium text-[#1a3aa8] [text-shadow:0_0_8px_rgba(255,255,255,0.95),0_0_2px_rgba(255,255,255,0.9)]")}>{tagline}</p>
            <span className="mt-2.5 block h-[2.5px] w-7 rounded-full bg-[#1e3a6e]" />
          </div>
        )}
      </div>
    </section>
  );
}

/** KPI tile (Trainers / Sessions designs): icon, label, value with a trend pill, caption; `invert` = a rise is bad */
export function PillKpi({ icon, tone, label, value, trend, suffix, decimals, sub, onClick, active, invert }: { icon: ReactNode; tone: string; label: string; value: string; trend: number; suffix: string; decimals?: boolean; sub: string; onClick: () => void; active?: boolean; invert?: boolean }) {
  const up = trend >= 0;
  const good = invert ? false : up;
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={cn("flex items-start gap-3 rounded-2xl border bg-white px-3.5 py-3.5 text-left shadow-[0_1px_3px_rgba(15,27,61,0.04)] transition-all hover:border-[#bfd6fd] hover:shadow-md", active ? "border-[#1a5cff] ring-1 ring-[#1a5cff]/20" : "border-slate-200/80")}>
      <span className={cn("flex h-11 w-11 flex-none items-center justify-center rounded-xl", tone)}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] font-medium leading-tight text-[#334155]">{label}</span>
        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-[24px] font-extrabold leading-none text-[#0f1b3d]">{value}</span>
          <span className={cn("inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold", good ? "bg-[#dcfce7] text-[#15803d]" : "bg-[#ffe4e6] text-[#e11d48]")}>
            {up ? "▲" : "▼"} {up ? "+" : "−"}{decimals ? Math.abs(trend).toFixed(1) : Math.abs(trend)}{suffix}
          </span>
        </span>
        <span className="mt-1.5 block text-[11px] leading-tight text-slate-500">{sub}</span>
      </span>
    </button>
  );
}

export function PersonAvatar({ name, url, size }: { name: string; url?: string; size: number }) {
  const [broken, setBroken] = useState(false);
  const initials = name.replace(/^Dr\.\s*/, "").split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase();
  const tones = ["bg-blue-100 text-blue-700", "bg-emerald-100 text-emerald-700", "bg-amber-100 text-amber-700", "bg-violet-100 text-violet-700", "bg-rose-100 text-rose-700", "bg-sky-100 text-sky-700"];
  const tone = tones[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % tones.length];
  if (url && !broken) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" onError={() => setBroken(true)} className="flex-none rounded-full object-cover ring-1 ring-slate-200" style={{ width: size, height: size }} />;
  }
  return <span className={cn("flex flex-none items-center justify-center rounded-full font-bold ring-1 ring-slate-200", tone)} style={{ width: size, height: size, fontSize: size * 0.32 }}>{initials}</span>;
}

export function ActionRow({ icon, tone, title, sub, onClick, href, badge }: { icon: ReactNode; tone: string; title: string; sub: string; onClick?: () => void; href?: string; badge?: number }) {
  const inner = (
    <>
      <span className={cn("flex h-8 w-8 flex-none items-center justify-center rounded-lg text-white", tone)}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12.5px] font-semibold text-[#0f1b3d]">{title}</span>
        <span className="block truncate text-[11px] text-slate-500">{sub}</span>
      </span>
      {!!badge && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10.5px] font-bold text-white">{badge}</span>}
      <ChevronRight className="h-4 w-4 flex-none text-slate-500" />
    </>
  );
  const cls = "flex items-center gap-3 rounded-xl border border-slate-100 px-3 py-2 transition hover:border-[#bfd6fd] hover:bg-[#f8fbff]";
  return href ? <Link href={href} className={cls}>{inner}</Link> : <button type="button" onClick={onClick} className={cn(cls, "w-full text-left")}>{inner}</button>;
}

/** monthly rate (solid line with area) against a target (dashed line); the latest — or hovered — point gets a badge */
export function TargetLineChart({ points, seriesLabel, targetLabel, ariaLabel, countLabel = "sessions", max = 100, unit = "%" }: { points: { label: string; target: number; value: number | null; sessions?: number }[]; seriesLabel: string; targetLabel: string; ariaLabel: string; countLabel?: string; max?: number; unit?: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const gradientId = `trend-${ariaLabel.replace(/\W+/g, "-")}`;
  const W = 400;
  const H = 190;
  const L = 36;
  const R = 18;
  const T = 38;
  const B = 24;
  const x = (i: number) => L + (i * (W - L - R)) / (points.length - 1);
  const y = (v: number) => T + ((max - Math.min(v, max)) * (H - T - B)) / max;
  const pts = points.map((p, i) => (p.value === null ? null : { ...p, i, cx: x(i), cy: y(p.value) })).filter((p): p is NonNullable<typeof p> => p !== null);
  const line = pts.map((p, k) => `${k ? "L" : "M"}${p.cx},${p.cy}`).join(" ");
  const area = pts.length ? `${line} L${pts[pts.length - 1].cx},${y(0)} L${pts[0].cx},${y(0)} Z` : "";
  const target = points.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.target)}`).join(" ");
  const shown = (hover !== null ? pts.find((p) => p.i === hover) : undefined) ?? pts[pts.length - 1];
  const badgeW = 46;
  const badgeX = shown ? Math.min(Math.max(shown.cx - badgeW / 2, L), W - R - badgeW + 8) : 0;
  return (
    <div>
      <div className="mb-1 flex items-center gap-5 text-[12px] text-[#1e3a6e]">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#1a5cff]" />{seriesLabel}</span>
        <span className="flex items-center gap-1.5">
          <svg width="26" height="8" viewBox="0 0 26 8" aria-hidden="true"><path d="M1 4h18" stroke="#5b6b8c" strokeWidth="1.6" strokeDasharray="4 3" /><path d="M18 1l5 3-5 3" fill="none" stroke="#5b6b8c" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          {targetLabel}
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={ariaLabel}>
        <defs>
          <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.04" />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(max * f)).map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#f1f5f9" />
            <text x={L - 7} y={y(v) + 3.5} textAnchor="end" fontSize="10" fill="#1e3a6e">{v}{unit}</text>
          </g>
        ))}
        {points.map((p, i) => <text key={p.label} x={x(i)} y={H - 6} textAnchor="middle" fontSize="10" fill="#1e3a6e">{p.label}</text>)}
        {area && <path d={area} fill={`url(#${gradientId})`} />}
        <path d={target} fill="none" stroke="#5b6b8c" strokeWidth="1.6" strokeDasharray="6 4" strokeLinecap="round" />
        {line && <path d={line} fill="none" stroke="#1a5cff" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" />}
        {pts.map((p) => (
          <g key={p.i} onMouseEnter={() => setHover(p.i)} onMouseLeave={() => setHover(null)}>
            <circle cx={p.cx} cy={p.cy} r="12" fill="transparent" />
            <circle cx={p.cx} cy={p.cy} r={p === shown ? 5 : 4.5} fill="#fff" stroke="#1a5cff" strokeWidth="2.4" />
            <title>{`${p.label}: ${p.value}${unit} (target ${p.target}${unit}${p.sessions !== undefined ? `, ${p.sessions} ${countLabel}` : ""})`}</title>
          </g>
        ))}
        {shown && (
          <g pointerEvents="none">
            <rect x={badgeX} y={shown.cy - 34} width={badgeW} height="22" rx="6" fill="#1a5cff" />
            <path d={`M${shown.cx - 5},${shown.cy - 12.5} L${shown.cx},${shown.cy - 7.5} L${shown.cx + 5},${shown.cy - 12.5} Z`} fill="#1a5cff" />
            <text x={badgeX + badgeW / 2} y={shown.cy - 18.5} textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#fff">{shown.value}{unit}</text>
          </g>
        )}
      </svg>
    </div>
  );
}
