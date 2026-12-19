"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { ChevronDown, Search, X, Mail, Phone, Clock, CheckCircle2, AlertCircle, Loader2, ArrowRight, Inbox } from "lucide-react";
import { SharedShell } from "@/components/layout/SharedShell";
import { LearnerPageHeader } from "@/components/layout/learner/LearnerPageHeader";
import {
  BookSolid,
  EnvelopeSolid,
  GearSolid,
  HomeSolid,
  LockSolid,
  QuestionSolid,
  TrophySolid,
  UserCircleSolid,
  type IconProps,
} from "@/components/layout/learner/LearnerIcons";
import { useSession } from "@/components/providers/SessionProvider";
import { faqs, helpCategories, popularTopics, supportContact, visibleFor, type HelpCategoryId } from "@/lib/data/helpCenter";
import {
  MESSAGE_MAX,
  SUBJECT_MAX,
  ticketCategories,
  ticketPriorities,
  type NewTicket,
  type SupportTicket,
  type TicketStatus,
} from "@/lib/supportTickets";
import { cn } from "@/lib/utils";

const NAVY = "text-[#0d1b52]";

const categoryIcons: Record<HelpCategoryId, (props: IconProps) => JSX.Element> = {
  "getting-started": HomeSolid,
  account: LockSolid,
  courses: BookSolid,
  assessments: TrophySolid,
  technical: GearSolid,
  admin: UserCircleSolid,
};

const statusStyles: Record<TicketStatus, { label: string; className: string }> = {
  open: { label: "Open", className: "bg-[#e6effd] text-[#1a5cff]" },
  in_progress: { label: "In progress", className: "bg-amber-50 text-amber-700" },
  resolved: { label: "Resolved", className: "bg-emerald-50 text-emerald-700" },
};

export default function HelpPage() {
  const { user } = useSession();
  return (
    <SharedShell>
      <HelpContent key={user.email} />
    </SharedShell>
  );
}

function HelpContent() {
  const { role } = useSession();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<HelpCategoryId | null>(null);
  const [openFaq, setOpenFaq] = useState<string | null>(null);
  const ticketSection = useRef<HTMLDivElement>(null);
  const faqSection = useRef<HTMLDivElement>(null);

  const categories = visibleFor(helpCategories, role);
  const roleFaqs = useMemo(() => visibleFor(faqs, role), [role]);

  const matches = useMemo(() => {
    const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
    return roleFaqs.filter((faq) => {
      if (category && faq.category !== category) return false;
      if (!tokens.length) return true;
      const haystack = `${faq.question} ${faq.answer.join(" ")}`.toLowerCase();
      return tokens.every((token) => haystack.includes(token));
    });
  }, [roleFaqs, query, category]);

  function pickCategory(id: HelpCategoryId) {
    setCategory((current) => (current === id ? null : id));
    setOpenFaq(null);
    faqSection.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function search(term: string) {
    setQuery(term);
    setCategory(null);
    setOpenFaq(null);
  }

  return (
    <>
      <LearnerPageHeader title="Help & Support" description="Find answers to common questions, follow step-by-step guides, or contact our support team." />

      <section className="relative overflow-hidden rounded-xl bg-gradient-to-r from-[#dbe8fb] via-[#e2edfc] to-[#d3e3fa] px-6 py-8 sm:px-10">
        <div className="pointer-events-none absolute -bottom-24 right-[8%] h-64 w-64 rounded-full bg-[#c4d9f7]" />
        <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-[#cfe0f9]" />
        <div className="relative max-w-2xl">
          <h2 className={cn("text-[26px] font-extrabold tracking-tight", NAVY)}>How can we help you today?</h2>
          <p className="mt-1 text-[15px] text-[#3d4b6b]">Search our help articles or browse a topic below.</p>
          <div className="relative mt-5">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#26407f]" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpenFaq(null);
              }}
              placeholder="Search for answers, e.g. “reset password”"
              aria-label="Search help articles"
              className="h-12 w-full rounded-lg border border-[#b9cdf5] bg-white pl-12 pr-11 text-base text-[#0d1b52] shadow-sm placeholder:text-[#6b7894] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20 [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => search("")}
                className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-[#3d4b6b]">Popular:</span>
            {popularTopics.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => search(topic)}
                className="rounded-full bg-white/80 px-3 py-1 font-medium text-[#1f3a9f] hover:bg-white"
              >
                {topic}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section aria-label="Help topics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {categories.map((c) => {
          const Icon = categoryIcons[c.id];
          const count = roleFaqs.filter((f) => f.category === c.id).length;
          const active = category === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => pickCategory(c.id)}
              aria-pressed={active}
              className={cn(
                "flex items-start gap-4 rounded-lg border bg-white p-5 text-left shadow-[0_1px_3px_rgba(13,27,82,0.05)] transition-colors",
                active ? "border-[#1a5cff] ring-1 ring-[#1a5cff]" : "border-[#e3e9f5] hover:border-[#b9cdf5]",
              )}
            >
              <span className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-[#e6effd] text-[#1a5cff]">
                <Icon className="h-6 w-6" cutout="#e6effd" />
              </span>
              <span className="min-w-0">
                <span className={cn("block text-lg font-bold", NAVY)}>{c.title}</span>
                <span className="mt-0.5 block text-sm leading-snug text-[#4b5a7a]">{c.description}</span>
                <span className="mt-2 block text-sm font-medium text-[#1a5cff]">
                  {count} article{count === 1 ? "" : "s"}
                </span>
              </span>
            </button>
          );
        })}
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-6">
          <section ref={faqSection} className="scroll-mt-24 rounded-lg border border-[#e3e9f5] bg-white p-5 shadow-[0_1px_3px_rgba(13,27,82,0.05)] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className={cn("text-xl font-bold", NAVY)}>
                {category ? helpCategories.find((c) => c.id === category)?.title : "Frequently Asked Questions"}
              </h2>
              {(category || query) && (
                <button type="button" onClick={() => search("")} className="text-sm font-medium text-[#1a5cff] hover:underline">
                  Show all questions
                </button>
              )}
            </div>
            {query && <p className="mt-1 text-sm text-[#4b5a7a]">{matches.length} result{matches.length === 1 ? "" : "s"} for “{query}”</p>}

            {matches.length === 0 ? (
              <div className="mt-5 flex flex-col items-center rounded-lg border border-dashed border-[#cfd8e8] px-6 py-10 text-center">
                <QuestionSolid className="h-10 w-10 text-[#b9cdf5]" />
                <p className={cn("mt-3 font-semibold", NAVY)}>No articles match your search</p>
                <p className="mt-1 max-w-sm text-sm text-[#4b5a7a]">Try other keywords, or send us a ticket and we&apos;ll help you directly.</p>
                <button
                  type="button"
                  onClick={() => ticketSection.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
                  className="mt-4 h-10 rounded-md bg-[#1a5cff] px-5 text-sm font-medium text-white hover:bg-[#1450e6]"
                >
                  Contact Support
                </button>
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-[#eef2f8] border-y border-[#eef2f8]">
                {matches.map((faq) => {
                  const open = openFaq === faq.id;
                  return (
                    <li key={faq.id}>
                      <button
                        type="button"
                        onClick={() => setOpenFaq(open ? null : faq.id)}
                        aria-expanded={open}
                        aria-controls={`faq-${faq.id}`}
                        className="flex w-full items-center justify-between gap-4 py-4 text-left"
                      >
                        <span className={cn("text-base font-semibold", NAVY)}>{faq.question}</span>
                        <ChevronDown className={cn("h-5 w-5 flex-none text-[#3d4b6b] transition-transform", open && "rotate-180")} />
                      </button>
                      {open && (
                        <div id={`faq-${faq.id}`} className="-mt-1 pb-4 text-[15px] leading-relaxed text-[#3d4b6b]">
                          {faq.answer.map((paragraph) => (
                            <p key={paragraph} className="mt-2 first:mt-0">
                              {paragraph}
                            </p>
                          ))}
                          {faq.link && (
                            <Link href={faq.link.href} className="mt-3 inline-flex items-center gap-1.5 font-medium text-[#1a5cff] hover:underline">
                              {faq.link.label}
                              <ArrowRight className="h-4 w-4" />
                            </Link>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <div ref={ticketSection} className="scroll-mt-24">
            <TicketCenter />
          </div>
        </div>

        <aside className="flex flex-col gap-5">
          <SideCard icon={<EnvelopeSolid className="h-6 w-6" cutout="#1a5cff" />} title="Contact Support">
            <p className="text-[15px] text-[#4b5a7a]">Can&apos;t find what you need? Our team is happy to help.</p>
            <ul className="mt-4 space-y-3 text-[15px]">
              <li className="flex items-start gap-3">
                <Mail className="mt-0.5 h-5 w-5 flex-none text-[#1a5cff]" />
                <span>
                  <span className={cn("block font-medium", NAVY)}>Email</span>
                  <a href={`mailto:${supportContact.email}`} className="text-[#1a5cff] hover:underline">
                    {supportContact.email}
                  </a>
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Phone className="mt-0.5 h-5 w-5 flex-none text-[#1a5cff]" />
                <span>
                  <span className={cn("block font-medium", NAVY)}>Phone</span>
                  <a href={`tel:${supportContact.phone.replace(/[^+\d]/g, "")}`} className="text-[#1a5cff] hover:underline">
                    {supportContact.phone}
                  </a>
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 flex-none text-[#1a5cff]" />
                <span>
                  <span className={cn("block font-medium", NAVY)}>Support hours</span>
                  <span className="text-[#4b5a7a]">{supportContact.hours}</span>
                </span>
              </li>
            </ul>
            <button
              type="button"
              onClick={() => ticketSection.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
              className="mt-5 flex h-11 w-full items-center justify-center rounded-md bg-[#1a5cff] text-[15px] font-medium text-white hover:bg-[#1450e6]"
            >
              Submit a Ticket
            </button>
          </SideCard>

          <SideCard icon={<Clock className="h-6 w-6" />} title="Response Times">
            <ul className="space-y-2 text-[15px]">
              {supportContact.responseTimes.map((row) => (
                <li key={row.priority} className="flex items-center justify-between gap-3">
                  <span className={cn("font-medium", NAVY)}>{row.priority} priority</span>
                  <span className="text-right text-[#4b5a7a]">{row.time}</span>
                </li>
              ))}
            </ul>
          </SideCard>

          <SideCard icon={<CheckCircle2 className="h-6 w-6" />} title="System Status">
            <p className="flex items-center gap-2 text-[15px] font-medium text-emerald-700">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              All systems operational
            </p>
            <p className="mt-2 text-sm text-[#4b5a7a]">Scheduled maintenance: Sep 30, 2026, 2:00 – 5:00 AM (BST).</p>
          </SideCard>
        </aside>
      </div>
    </>
  );
}

const emptyTicket: NewTicket = { subject: "", category: "technical", priority: "normal", message: "" };

function TicketCenter() {
  const [form, setForm] = useState<NewTicket>(emptyTicket);
  const [errors, setErrors] = useState<Partial<Record<keyof NewTicket, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<SupportTicket | null>(null);
  const [tickets, setTickets] = useState<SupportTicket[] | null>(null);
  const [loadError, setLoadError] = useState(false);

  const load = useCallback(async () => {
    setLoadError(false);
    try {
      const res = await fetch("/api/support/tickets", { cache: "no-store" });
      if (!res.ok) throw new Error();
      setTickets(((await res.json()) as { tickets: SupportTicket[] }).tickets);
    } catch {
      setLoadError(true);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function update<K extends keyof NewTicket>(key: K, value: NewTicket[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
    setCreated(null);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setCreated(null);
    try {
      const res = await fetch("/api/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrors(json.errors ?? { message: "Couldn't send your ticket. Please try again." });
        return;
      }
      const ticket = json.ticket as SupportTicket;
      setCreated(ticket);
      setTickets((list) => [ticket, ...(list ?? [])]);
      setForm(emptyTicket);
      setErrors({});
    } catch {
      setErrors({ message: "Couldn't reach the server. Check your connection and try again." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <section className="rounded-lg border border-[#e3e9f5] bg-white p-5 shadow-[0_1px_3px_rgba(13,27,82,0.05)] sm:p-6">
        <h2 className={cn("text-xl font-bold", NAVY)}>Submit a Support Ticket</h2>
        <p className="mt-1 text-[15px] text-[#4b5a7a]">Tell us what&apos;s happening and we&apos;ll get back to you by email.</p>

        {created && (
          <p role="status" className="mt-4 flex items-start gap-2 rounded-md bg-emerald-50 px-4 py-3 text-[15px] text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-5 w-5 flex-none" />
            <span>
              Ticket <strong>{created.reference}</strong> created. We&apos;ll reply to your registered email — you can track it below.
            </span>
          </p>
        )}

        <form onSubmit={submit} className="mt-5 grid gap-5 sm:grid-cols-2" noValidate>
          <div className="sm:col-span-2">
            <FieldLabel htmlFor="ticket-subject">Subject</FieldLabel>
            <input
              id="ticket-subject"
              value={form.subject}
              maxLength={SUBJECT_MAX}
              onChange={(e) => update("subject", e.target.value)}
              placeholder="e.g. Lecture video won't play"
              aria-invalid={!!errors.subject}
              className={inputClass(!!errors.subject)}
            />
            <FieldError text={errors.subject} />
          </div>
          <div>
            <FieldLabel htmlFor="ticket-category">Category</FieldLabel>
            <div className="relative">
              <select
                id="ticket-category"
                value={form.category}
                onChange={(e) => update("category", e.target.value as NewTicket["category"])}
                className={cn(inputClass(!!errors.category), "appearance-none pr-10")}
              >
                {ticketCategories.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#3d4b6b]" />
            </div>
            <FieldError text={errors.category} />
          </div>
          <div>
            <span className={cn("mb-2 block text-[15px] font-medium", NAVY)}>Priority</span>
            <div className="flex h-10 items-center gap-6" role="radiogroup" aria-label="Priority">
              {ticketPriorities.map((p) => (
                <label key={p.value} className="flex cursor-pointer items-center gap-2 text-[15px] text-[#1f2f5c]">
                  <input
                    type="radio"
                    name="priority"
                    value={p.value}
                    checked={form.priority === p.value}
                    onChange={() => update("priority", p.value)}
                    className="h-4 w-4 accent-[#1a5cff]"
                  />
                  {p.label}
                </label>
              ))}
            </div>
            <FieldError text={errors.priority} />
          </div>
          <div className="sm:col-span-2">
            <FieldLabel htmlFor="ticket-message">Describe the issue</FieldLabel>
            <textarea
              id="ticket-message"
              value={form.message}
              maxLength={MESSAGE_MAX}
              rows={5}
              onChange={(e) => update("message", e.target.value)}
              placeholder="What were you trying to do, what happened, and on which course or page?"
              aria-invalid={!!errors.message}
              className={cn(inputClass(!!errors.message), "h-auto resize-y py-3 leading-relaxed")}
            />
            <div className="mt-1 flex justify-between gap-3">
              <FieldError text={errors.message} />
              <span className="ml-auto text-sm text-[#4b5a7a]">
                {form.message.length}/{MESSAGE_MAX}
              </span>
            </div>
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={submitting}
              className="flex h-12 items-center gap-2 rounded-md bg-[#1a5cff] px-8 text-base font-medium text-white hover:bg-[#1450e6] disabled:opacity-70"
            >
              {submitting && <Loader2 className="h-5 w-5 animate-spin" />}
              Submit Ticket
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-lg border border-[#e3e9f5] bg-white p-5 shadow-[0_1px_3px_rgba(13,27,82,0.05)] sm:p-6">
        <h2 className={cn("text-xl font-bold", NAVY)}>My Support Tickets</h2>
        {loadError ? (
          <p className="mt-4 flex items-center gap-2 text-sm text-rose-600">
            <AlertCircle className="h-4 w-4" />
            Couldn&apos;t load your tickets.
            <button type="button" onClick={load} className="font-medium underline">
              Try again
            </button>
          </p>
        ) : tickets === null ? (
          <p className="mt-4 flex items-center gap-2 text-sm text-[#4b5a7a]" role="status">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading…
          </p>
        ) : tickets.length === 0 ? (
          <div className="mt-4 flex items-center gap-3 rounded-lg border border-dashed border-[#cfd8e8] px-5 py-6 text-[15px] text-[#4b5a7a]">
            <Inbox className="h-6 w-6 flex-none text-[#9aaccb]" />
            You haven&apos;t opened any tickets yet.
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-[#eef2f8]">
            {tickets.map((ticket) => {
              const status = statusStyles[ticket.status];
              return (
                <li key={ticket.id} className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className={cn("truncate font-semibold", NAVY)}>{ticket.subject}</p>
                    <p className="text-sm text-[#4b5a7a]">
                      {ticket.reference} · {ticketCategories.find((c) => c.value === ticket.category)?.label} ·{" "}
                      {ticketPriorities.find((p) => p.value === ticket.priority)?.label} priority · {formatDate(ticket.createdAt)}
                    </p>
                  </div>
                  <span className={cn("self-start rounded-full px-3 py-1 text-sm font-medium sm:self-center", status.className)}>{status.label}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}

function formatDate(sqliteUtc: string) {
  const date = new Date(`${sqliteUtc.replace(" ", "T")}Z`);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function inputClass(invalid: boolean) {
  return cn(
    "h-10 w-full rounded-md border bg-white px-4 text-[15px] text-[#0d1b52] placeholder:text-slate-400 focus:outline-none focus:ring-2",
    invalid ? "border-rose-300 focus:border-rose-400 focus:ring-rose-100" : "border-[#cfd8e8] focus:border-[#1a5cff] focus:ring-[#1a5cff]/20",
  );
}

function FieldLabel({ htmlFor, children }: { htmlFor: string; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className={cn("mb-2 block text-[15px] font-medium", NAVY)}>
      {children}
    </label>
  );
}

function FieldError({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <p role="alert" className="mt-1.5 flex items-center gap-1.5 text-sm text-rose-600">
      <AlertCircle className="h-4 w-4 flex-none" />
      {text}
    </p>
  );
}

function SideCard({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-[#e3e9f5] bg-white p-5 shadow-[0_1px_3px_rgba(13,27,82,0.05)]">
      <div className="flex items-center gap-4">
        <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-[#1a5cff] text-white">{icon}</span>
        <h3 className={cn("text-lg font-bold", NAVY)}>{title}</h3>
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}
