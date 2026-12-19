"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { ArrowLeft, BellOff, BellRing, BookOpen, Check, CheckCheck, Download, FileText, Info, Loader2, Mail, MessageSquarePlus, Paperclip, Search, Send, Users, X } from "lucide-react";
import { LEARNER_MESSAGES_EVENT, SharedShell } from "@/components/layout/SharedShell";
import { Avatar } from "@/components/common/Avatar";
import { ATTACHMENT_MAX_MB, MESSAGE_MAX, type ChatMessage, type ConversationSummary, type MessageContact } from "@/lib/learner/messages";
import { cn } from "@/lib/utils";
import { CARD, Crumbs, Modal, NAVY, PageTitle, useToast } from "../kit";


type Contact = Omit<MessageContact, "autoReply">;
type Thread = { contact: Contact; messages: ChatMessage[]; typing: boolean; muted: boolean };
type Filter = "all" | "unread" | "instructors" | "groups";

const filters: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "instructors", label: "Instructors" },
  { id: "groups", label: "Groups" },
];

const kindBadge: Record<Contact["kind"], string> = {
  instructor: "bg-[#e3ecfd] text-[#1a3fb8]",
  peer: "bg-[#dcf5e6] text-[#15803d]",
  group: "bg-[#efe7fd] text-[#6d28d9]",
  support: "bg-[#fff4d6] text-[#b45309]",
};

function sizeLabel(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function listTime(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const y = new Date(now);
  y.setDate(now.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function dayLabel(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return "Today";
  const y = new Date(now);
  y.setDate(now.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", year: "numeric" });
}

function ContactAvatar({ contact, size = "md" }: { contact: Contact; size?: "md" | "lg" }) {
  const box = size === "lg" ? "h-20 w-20" : "h-11 w-11";
  return (
    <span className="relative flex-none">
      {contact.kind === "group" ? (
        <span className={cn("flex items-center justify-center rounded-full bg-[#efe7fd] text-[#6d28d9]", box)}>
          <Users className={size === "lg" ? "h-9 w-9" : "h-5 w-5"} />
        </span>
      ) : contact.kind === "support" ? (
        <span className={cn("flex items-center justify-center rounded-full bg-[#1a5cff] text-white", box)}>
          <Mail className={size === "lg" ? "h-9 w-9" : "h-5 w-5"} />
        </span>
      ) : (
        <Avatar name={contact.name.replace(/^(Dr|Ms|Mr)\.\s/, "")} className={size === "lg" ? "!h-20 !w-20 !text-2xl" : "!h-11 !w-11 !text-sm"} />
      )}
      {contact.online && <span className={cn("absolute bottom-0 right-0 rounded-full border-2 border-white bg-[#16a34a]", size === "lg" ? "h-5 w-5" : "h-3 w-3")} aria-label="Online" />}
    </span>
  );
}

export function Messages() {
  const toast = useToast();
  const [conversations, setConversations] = useState<ConversationSummary[] | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [thread, setThread] = useState<Thread | null>(null);
  const [loadingThread, setLoadingThread] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [showInfo, setShowInfo] = useState(true);
  const [newOpen, setNewOpen] = useState(false);
  const [mobileChat, setMobileChat] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);

  const loadList = useCallback(async () => {
    const res = await fetch("/api/learner/messages", { cache: "no-store" });
    if (!res.ok) return;
    const json = (await res.json()) as { conversations: ConversationSummary[]; unread: number };
    setConversations(json.conversations);
    window.dispatchEvent(new CustomEvent(LEARNER_MESSAGES_EVENT, { detail: json.unread }));
    return json.conversations;
  }, []);

  const openThread = useCallback(
    async (id: string, quiet = false) => {
      setActiveId(id);
      if (!quiet) {
        setLoadingThread(true);
        setMobileChat(true);
      }
      try {
        const res = await fetch(`/api/learner/messages?contact=${encodeURIComponent(id)}`, { cache: "no-store" });
        if (!res.ok) throw new Error();
        setThread((await res.json()) as Thread);
        await loadList();
      } catch {
        if (!quiet) toast("Couldn't open this conversation.", "error");
      } finally {
        setLoadingThread(false);
      }
    },
    [loadList, toast],
  );

  // First load: open ?contact= if given, otherwise the most recent conversation.
  useEffect(() => {
    void (async () => {
      const list = await loadList();
      const wanted = new URLSearchParams(window.location.search).get("contact");
      const first = list?.find((c) => c.contact.id === wanted) ?? list?.[0];
      if (first) {
        setMobileChat(!!wanted);
        await openThread(first.contact.id, !wanted);
      }
    })();
  }, [loadList, openThread]);

  // While the other side is "typing", poll until the reply lands.
  useEffect(() => {
    if (!thread?.typing || !activeId) return;
    const t = setTimeout(() => void openThread(activeId, true), 1500);
    return () => clearTimeout(t);
  }, [thread, activeId, openThread]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [thread?.messages.length, thread?.typing, activeId]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (conversations ?? [])
      .filter((c) => (filter === "unread" ? c.unread > 0 : filter === "instructors" ? c.contact.kind === "instructor" : filter === "groups" ? c.contact.kind === "group" : true))
      .filter((c) => !q || `${c.contact.name} ${c.contact.courseTitle ?? ""} ${c.last?.body ?? ""}`.toLowerCase().includes(q));
  }, [conversations, filter, query]);

  const totalUnread = (conversations ?? []).reduce((s, c) => s + c.unread, 0);

  function pickFile(f: File | undefined) {
    if (!f) return;
    if (f.size > ATTACHMENT_MAX_MB * 1024 * 1024) {
      toast(`Attachments can be up to ${ATTACHMENT_MAX_MB} MB.`, "error");
      return;
    }
    setFile(f);
    textarea.current?.focus();
  }

  async function send() {
    if (!activeId || sending || (!draft.trim() && !file)) return;
    setSending(true);
    try {
      const form = new FormData();
      form.set("contact", activeId);
      form.set("body", draft);
      if (file) form.set("file", file);
      const res = await fetch("/api/learner/messages", { method: "POST", body: form });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error ?? "Couldn't send your message.");
      setThread(json as Thread);
      setDraft("");
      setFile(null);
      await loadList();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn't send your message.", "error");
    } finally {
      setSending(false);
    }
  }

  function onKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send();
    }
  }

  async function toggleMute() {
    if (!thread) return;
    const res = await fetch("/api/learner/messages", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contact: thread.contact.id, muted: !thread.muted }) });
    if (!res.ok) return toast("Couldn't update notifications.", "error");
    setThread((await res.json()) as Thread);
    await loadList();
    toast(thread.muted ? "Notifications turned on for this chat" : "Chat muted — you won't be notified");
  }

  const sharedFiles = (thread?.messages ?? []).filter((m) => m.file);
  const grouped = useMemo(() => {
    const out: { day: string; items: ChatMessage[] }[] = [];
    for (const m of thread?.messages ?? []) {
      const day = dayLabel(m.at);
      if (out[out.length - 1]?.day !== day) out.push({ day, items: [] });
      out[out.length - 1].items.push(m);
    }
    return out;
  }, [thread]);

  return (
    <SharedShell>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Crumbs items={[{ label: "Learner Web", href: "/learn" }, { label: "Messages" }]} />
          <PageTitle title="Messages" subtitle="Chat with your instructors, classmates and the support team." className="mt-2" />
        </div>
        <button type="button" onClick={() => setNewOpen(true)} className="inline-flex h-11 items-center gap-2 self-start rounded-md bg-[#1a5cff] px-5 text-[15px] font-medium text-white hover:bg-[#1450e6] sm:self-auto">
          <MessageSquarePlus className="h-5 w-5" /> New Message
        </button>
      </div>

      <div className={cn("grid h-[calc(100vh-210px)] min-h-[560px] grid-cols-1 gap-4", showInfo ? "lg:grid-cols-[320px_minmax(0,1fr)] 2xl:grid-cols-[320px_minmax(0,1fr)_290px]" : "lg:grid-cols-[320px_minmax(0,1fr)]")}>
        {/* Conversation list */}
        <section className={cn(CARD, "flex min-h-0 flex-col overflow-hidden", mobileChat && "hidden lg:flex")}>
          <div className="border-b border-[#eef2f8] p-3">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7a869f]" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search conversations..." aria-label="Search conversations" className="h-10 w-full rounded-md border border-[#cfd8e8] bg-[#f8faff] pl-9 pr-3 text-sm text-[#0d1b52] focus:border-[#1a5cff] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20" />
            </label>
            <div className="mt-3 flex gap-1.5 overflow-x-auto" role="tablist">
              {filters.map((f) => (
                <button key={f.id} type="button" role="tab" aria-selected={filter === f.id} onClick={() => setFilter(f.id)} className={cn("whitespace-nowrap rounded-full px-3 py-1 text-[13px] font-medium", filter === f.id ? "bg-[#1a5cff] text-white" : "bg-[#eef3fd] text-[#1a3fb8] hover:bg-[#e2eafc]")}>
                  {f.label}
                  {f.id === "unread" && totalUnread > 0 ? ` (${totalUnread})` : ""}
                </button>
              ))}
            </div>
          </div>
          <ul className="min-h-0 flex-1 overflow-y-auto">
            {!conversations && (
              <li className="flex items-center justify-center gap-2 py-12 text-sm text-[#4b5a7a]">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading…
              </li>
            )}
            {conversations && visible.length === 0 && <li className="py-12 text-center text-sm text-[#4b5a7a]">No conversations found.</li>}
            {visible.map((c) => {
              const active = c.contact.id === activeId;
              return (
                <li key={c.contact.id}>
                  <button type="button" onClick={() => void openThread(c.contact.id)} aria-current={active ? "true" : undefined} className={cn("flex w-full items-start gap-3 border-l-[3px] px-3 py-3 text-left", active ? "border-[#1a5cff] bg-[#eef3fd]" : "border-transparent hover:bg-[#f8faff]")}>
                    <ContactAvatar contact={c.contact} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className={cn("truncate text-[15px]", c.unread ? "font-bold" : "font-semibold", NAVY)}>{c.contact.name}</span>
                        <span className={cn("flex-none text-xs", c.unread ? "font-semibold text-[#1a5cff]" : "text-[#7a869f]")}>{c.last ? listTime(c.last.at) : ""}</span>
                      </span>
                      <span className="mt-0.5 flex items-center justify-between gap-2">
                        <span className={cn("truncate text-[13px]", c.unread ? "font-medium text-[#1f2f5c]" : "text-[#4b5a7a]")}>
                          {c.last?.fromMe && "You: "}
                          {c.last?.body || (c.last?.file ? `📎 ${c.last.file.name}` : "")}
                        </span>
                        {c.muted ? (
                          <BellOff className="h-3.5 w-3.5 flex-none text-[#9aa6bd]" aria-label="Muted" />
                        ) : c.unread > 0 ? (
                          <span className="flex h-5 min-w-5 flex-none items-center justify-center rounded-full bg-[#1a5cff] px-1.5 text-[11px] font-semibold text-white">{c.unread}</span>
                        ) : null}
                      </span>
                      <span className={cn("mt-1 inline-block rounded px-1.5 py-0.5 text-[11px] font-medium", kindBadge[c.contact.kind])}>{c.contact.role}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Chat */}
        <section className={cn(CARD, "flex min-h-0 flex-col overflow-hidden", !mobileChat && "hidden lg:flex")}>
          {!thread ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center text-[#4b5a7a]">
              {loadingThread ? <Loader2 className="h-6 w-6 animate-spin" /> : <Mail className="h-12 w-12 text-[#9bbcf5]" />}
              <p>{loadingThread ? "Opening conversation…" : "Select a conversation to start chatting."}</p>
            </div>
          ) : (
            <>
              <header className="flex items-center gap-3 border-b border-[#eef2f8] px-4 py-3">
                <button type="button" onClick={() => setMobileChat(false)} className="flex h-9 w-9 items-center justify-center rounded-md text-[#3d4b6b] hover:bg-[#f3f6fb] lg:hidden" aria-label="Back to conversations">
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <ContactAvatar contact={thread.contact} />
                <div className="min-w-0 flex-1">
                  <p className={cn("truncate text-[16px] font-bold", NAVY)}>{thread.contact.name}</p>
                  <p className="truncate text-[13px] text-[#4b5a7a]">
                    {thread.typing ? (
                      <span className="font-medium text-[#1a5cff]">typing…</span>
                    ) : thread.contact.kind === "group" ? (
                      `${thread.contact.members} members · ${thread.contact.courseTitle}`
                    ) : (
                      <>
                        <span className={thread.contact.online ? "text-[#16a34a]" : undefined}>{thread.contact.online ? "Online" : "Offline"}</span>
                        {thread.contact.courseTitle ? ` · ${thread.contact.role}, ${thread.contact.courseTitle}` : ` · ${thread.contact.role}`}
                      </>
                    )}
                  </p>
                </div>
                <button type="button" onClick={toggleMute} className="flex h-9 w-9 items-center justify-center rounded-md text-[#3d4b6b] hover:bg-[#f3f6fb]" aria-label={thread.muted ? "Unmute conversation" : "Mute conversation"} title={thread.muted ? "Unmute" : "Mute"}>
                  {thread.muted ? <BellOff className="h-5 w-5" /> : <BellRing className="h-5 w-5" />}
                </button>
                <button type="button" onClick={() => setShowInfo((s) => !s)} aria-pressed={showInfo} className={cn("hidden h-9 w-9 items-center justify-center rounded-md hover:bg-[#f3f6fb] 2xl:flex", showInfo ? "text-[#1a5cff]" : "text-[#3d4b6b]")} aria-label="Conversation details" title="Details">
                  <Info className="h-5 w-5" />
                </button>
              </header>

              <div className="min-h-0 flex-1 overflow-y-auto bg-[#f8faff] px-4 py-4">
                {grouped.map((g) => (
                  <div key={g.day}>
                    <div className="my-3 flex items-center gap-3 text-xs text-[#7a869f]">
                      <span className="h-px flex-1 bg-[#e3e9f5]" />
                      {g.day}
                      <span className="h-px flex-1 bg-[#e3e9f5]" />
                    </div>
                    <ul className="space-y-2.5">
                      {g.items.map((m) => (
                        <li key={m.id} className={cn("flex gap-2", m.fromMe ? "justify-end" : "justify-start")}>
                          <div className={cn("max-w-[78%] rounded-2xl px-4 py-2.5 shadow-sm", m.fromMe ? "rounded-br-sm bg-[#1a5cff] text-white" : "rounded-bl-sm bg-white text-[#1f2f5c]")}>
                            {!m.fromMe && thread.contact.kind === "group" && <p className="mb-0.5 text-xs font-semibold text-[#6d28d9]">{m.author}</p>}
                            {m.body && <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed">{m.body}</p>}
                            {m.file && (
                              <a href={m.file.href} download className={cn("mt-1.5 flex items-center gap-3 rounded-lg px-3 py-2", m.fromMe ? "bg-white/15 hover:bg-white/25" : "bg-[#eef3fd] hover:bg-[#e2eafc]")}>
                                <FileText className={cn("h-8 w-8 flex-none", m.fromMe ? "text-white" : "text-[#1a5cff]")} />
                                <span className="min-w-0">
                                  <span className="block truncate text-sm font-medium">{m.file.name}</span>
                                  <span className={cn("block text-xs", m.fromMe ? "text-white/80" : "text-[#4b5a7a]")}>{sizeLabel(m.file.size)}</span>
                                </span>
                                <Download className="h-4 w-4 flex-none" />
                              </a>
                            )}
                            <p className={cn("mt-1 flex items-center justify-end gap-1 text-[11px]", m.fromMe ? "text-white/80" : "text-[#7a869f]")}>
                              {new Date(m.at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                              {m.fromMe && (thread.typing || m.id.startsWith("seed") ? <CheckCheck className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />)}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                {thread.typing && (
                  <div className="mt-2.5 flex">
                    <span className="flex items-center gap-1 rounded-2xl rounded-bl-sm bg-white px-4 py-3 shadow-sm" aria-label="Typing">
                      {[0, 150, 300].map((d) => (
                        <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-[#9aa6bd]" style={{ animationDelay: `${d}ms` }} />
                      ))}
                    </span>
                  </div>
                )}
                <div ref={bottom} />
              </div>

              <div className="border-t border-[#eef2f8] p-3">
                {file && (
                  <div className="mb-2 flex items-center gap-3 rounded-lg bg-[#eef3fd] px-3 py-2">
                    <Paperclip className="h-4 w-4 text-[#1a5cff]" />
                    <span className="min-w-0 flex-1 truncate text-sm text-[#1f2f5c]">
                      {file.name} <span className="text-[#4b5a7a]">({sizeLabel(file.size)})</span>
                    </span>
                    <button type="button" onClick={() => setFile(null)} aria-label="Remove attachment" className="text-[#3d4b6b] hover:text-rose-600">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}
                <div className="flex items-end gap-2">
                  <button type="button" onClick={() => fileInput.current?.click()} className="flex h-11 w-11 flex-none items-center justify-center rounded-md text-[#3d4b6b] hover:bg-[#f3f6fb]" aria-label="Attach a file" title={`Attach a file (up to ${ATTACHMENT_MAX_MB} MB)`}>
                    <Paperclip className="h-5 w-5" />
                  </button>
                  <input
                    ref={fileInput}
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      pickFile(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                  <textarea
                    ref={textarea}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value.slice(0, MESSAGE_MAX))}
                    onKeyDown={onKey}
                    rows={1}
                    placeholder="Write a message…"
                    aria-label="Write a message"
                    className="max-h-32 min-h-11 flex-1 resize-none rounded-md border border-[#cfd8e8] px-3 py-2.5 text-[15px] text-[#0d1b52] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20"
                  />
                  <button type="button" onClick={() => void send()} disabled={sending || (!draft.trim() && !file)} className="flex h-11 flex-none items-center gap-2 rounded-md bg-[#1a5cff] px-4 text-[15px] font-medium text-white hover:bg-[#1450e6] disabled:cursor-not-allowed disabled:bg-[#9db8f5]" aria-label="Send message">
                    {sending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
                    <span className="hidden sm:inline">Send</span>
                  </button>
                </div>
                <p className="mt-1.5 text-[11px] text-[#7a869f]">Press Enter to send, Shift + Enter for a new line.</p>
              </div>
            </>
          )}
        </section>

        {/* Details */}
        {showInfo && thread && (
          <aside className={cn(CARD, "hidden min-h-0 flex-col overflow-y-auto p-5 2xl:flex")}>
            <div className="flex flex-col items-center text-center">
              <ContactAvatar contact={thread.contact} size="lg" />
              <p className={cn("mt-3 text-lg font-bold", NAVY)}>{thread.contact.name}</p>
              <span className={cn("mt-1 rounded px-2 py-0.5 text-xs font-medium", kindBadge[thread.contact.kind])}>{thread.contact.role}</span>
              {thread.contact.kind !== "group" && <p className={cn("mt-1 text-sm", thread.contact.online ? "text-[#16a34a]" : "text-[#7a869f]")}>{thread.contact.online ? "● Online now" : "Offline"}</p>}
            </div>
            <dl className="mt-5 space-y-3 border-t border-[#eef2f8] pt-4 text-sm">
              {thread.contact.courseTitle && (
                <div>
                  <dt className="text-xs text-[#7a869f]">Course</dt>
                  <dd>
                    <Link href={thread.contact.courseHref ?? "/learn/courses"} className="flex items-center gap-1.5 font-medium text-[#1a3fb8] hover:underline">
                      <BookOpen className="h-4 w-4" /> {thread.contact.courseTitle}
                    </Link>
                  </dd>
                </div>
              )}
              {thread.contact.email && (
                <div>
                  <dt className="text-xs text-[#7a869f]">Email</dt>
                  <dd>
                    <a href={`mailto:${thread.contact.email}`} className="break-all font-medium text-[#1a3fb8] hover:underline">
                      {thread.contact.email}
                    </a>
                  </dd>
                </div>
              )}
              {thread.contact.members && (
                <div>
                  <dt className="text-xs text-[#7a869f]">Members</dt>
                  <dd className="font-medium text-[#1f2f5c]">{thread.contact.members} learners and instructors</dd>
                </div>
              )}
            </dl>
            <div className="mt-5 border-t border-[#eef2f8] pt-4">
              <p className={cn("text-sm font-bold", NAVY)}>Shared Files ({sharedFiles.length})</p>
              {sharedFiles.length === 0 ? (
                <p className="mt-2 text-sm text-[#7a869f]">No files shared yet.</p>
              ) : (
                <ul className="mt-2 space-y-1">
                  {sharedFiles.map((m) => (
                    <li key={m.id}>
                      <a href={m.file!.href} download className="flex items-center gap-2 rounded-md px-1 py-1.5 text-sm text-[#1f2f5c] hover:bg-[#f3f7ff]">
                        <FileText className="h-5 w-5 flex-none text-[#1a5cff]" />
                        <span className="min-w-0 flex-1 truncate">{m.file!.name}</span>
                        <Download className="h-4 w-4 flex-none text-[#1a3fb8]" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="mt-5 border-t border-[#eef2f8] pt-4">
              <button type="button" onClick={toggleMute} className="flex w-full items-center justify-between rounded-md px-1 py-1.5 text-sm text-[#1f2f5c] hover:bg-[#f3f7ff]">
                <span className="flex items-center gap-2">
                  {thread.muted ? <BellOff className="h-5 w-5 text-[#7a869f]" /> : <BellRing className="h-5 w-5 text-[#1a5cff]" />}
                  Notifications
                </span>
                <span role="switch" aria-checked={!thread.muted} className={cn("relative h-6 w-11 rounded-full transition-colors", thread.muted ? "bg-[#cfd8e8]" : "bg-[#1a5cff]")}>
                  <span className={cn("absolute left-0 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform", thread.muted ? "translate-x-0.5" : "translate-x-[22px]")} />
                </span>
              </button>
              <Link href="/help" className="mt-2 flex items-center gap-2 rounded-md px-1 py-1.5 text-sm text-[#1a3fb8] hover:bg-[#f3f7ff]">
                <Info className="h-5 w-5" /> Report a problem
              </Link>
            </div>
          </aside>
        )}
      </div>

      {newOpen && (
        <Modal title="New Message" onClose={() => setNewOpen(false)}>
          <p className="text-sm text-[#4b5a7a]">Choose who you want to message.</p>
          <ul className="mt-3 max-h-[60vh] space-y-1 overflow-y-auto">
            {(conversations ?? []).map((c) => (
              <li key={c.contact.id}>
                <button
                  type="button"
                  onClick={() => {
                    setNewOpen(false);
                    void openThread(c.contact.id).then(() => setTimeout(() => textarea.current?.focus(), 100));
                  }}
                  className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-[#f3f7ff]"
                >
                  <ContactAvatar contact={c.contact} />
                  <span className="min-w-0">
                    <span className={cn("block truncate font-semibold", NAVY)}>{c.contact.name}</span>
                    <span className="block truncate text-xs text-[#4b5a7a]">
                      {c.contact.role}
                      {c.contact.courseTitle ? ` · ${c.contact.courseTitle}` : ""}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Modal>
      )}
    </SharedShell>
  );
}
