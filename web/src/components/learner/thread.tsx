"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { CheckCircle2, Loader2, MessageSquare, Send } from "lucide-react";
import { Avatar } from "@/components/common/Avatar";
import { seedDiscussion, seedQuestions } from "@/lib/learner/content";
import { cn } from "@/lib/utils";
import { BTN_PRIMARY, NAVY, postJson, useToast } from "./kit";

type Post = { id: number; author: string; body: string; createdAt: string; mine: boolean };

const timeAgo = (iso: string) => {
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} hours ago`;
  return `${Math.floor(s / 86400)} days ago`;
};

/** Discussion or Q&A for a module/lesson — seeded starter posts plus everything learners post (saved in the database). */
export function Thread({ threadKey, kind, onCount }: { threadKey: string; kind: "discussion" | "qa"; onCount?: (n: number) => void }) {
  const toast = useToast();
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const seeds = kind === "qa" ? seedQuestions : seedDiscussion;

  useEffect(() => {
    fetch(`/api/learner/posts?key=${encodeURIComponent(threadKey)}&kind=${kind}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { posts: [] }))
      .then((j) => setPosts(j.posts))
      .catch(() => setPosts([]));
  }, [threadKey, kind]);

  useEffect(() => {
    if (posts) onCount?.(posts.length + seeds.length);
  }, [posts, seeds.length, onCount]);

  async function send() {
    setSaving(true);
    try {
      const res = await postJson<{ posts: Post[] }>("/api/learner/posts", { key: threadKey, kind, body: text });
      setPosts(res.posts);
      setText("");
      toast(kind === "qa" ? "Question posted — your instructor will answer soon" : "Posted to the discussion");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn't post", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="rounded-lg border border-[#e3e9f5] bg-[#f8faff] p-3">
        <label htmlFor={`${threadKey}-${kind}`} className={cn("text-sm font-semibold", NAVY)}>
          {kind === "qa" ? "Ask a question" : "Join the discussion"}
        </label>
        <textarea
          id={`${threadKey}-${kind}`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={3}
          maxLength={1000}
          placeholder={kind === "qa" ? "What would you like to ask the instructor?" : "Share an idea, tip or question with other learners…"}
          className="mt-1.5 w-full rounded-md border border-[#cfd8e8] bg-white px-3 py-2 text-[15px] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20"
        />
        <div className="mt-2 flex justify-end">
          <button type="button" onClick={send} disabled={saving || text.trim().length < 2} className={cn(BTN_PRIMARY, "h-9 text-sm")}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {kind === "qa" ? "Post Question" : "Post"}
          </button>
        </div>
      </div>

      {!posts ? (
        <p className="flex items-center gap-2 py-6 text-sm text-[#4b5a7a]">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-[#eef2f8]">
          {posts.map((p) => (
            <li key={p.id} className="flex gap-3 py-3">
              <Avatar name={p.author} />
              <div className="min-w-0">
                <p className={cn("text-sm font-semibold", NAVY)}>
                  {p.author} {p.mine && <span className="ml-1 rounded bg-[#e3ecfd] px-1.5 py-0.5 text-xs font-medium text-[#1a3fb8]">You</span>}
                  <span className="ml-2 text-xs font-normal text-[#4b5a7a]">{timeAgo(p.createdAt)}</span>
                </p>
                <p className="mt-0.5 whitespace-pre-wrap text-[15px] text-[#1f2f5c]">{p.body}</p>
                {kind === "qa" && <p className="mt-1 text-xs text-[#b45309]">Awaiting instructor answer</p>}
              </div>
            </li>
          ))}
          {seeds.map((s, i) => (
            <li key={`seed-${i}`} className="flex gap-3 py-3">
              <Avatar name={s.author} />
              <div className="min-w-0">
                <p className={cn("text-sm font-semibold", NAVY)}>
                  {s.author} <span className="ml-2 text-xs font-normal text-[#4b5a7a]">{s.time}</span>
                </p>
                <p className="mt-0.5 text-[15px] text-[#1f2f5c]">{s.text}</p>
                {"answer" in s && (
                  <p className="mt-2 flex gap-2 rounded-md bg-[#eaf7ef] px-3 py-2 text-sm text-[#166534]">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none" />
                    <span>
                      <strong>Instructor:</strong> {(s as { answer: string }).answer}
                    </span>
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {posts && posts.length + seeds.length === 0 && (
        <p className="flex items-center gap-2 py-6 text-sm text-[#4b5a7a]">
          <MessageSquare className="h-4 w-4" /> No posts yet.
        </p>
      )}
    </div>
  );
}

export interface NotesHandle {
  focus: () => void;
}

/** Personal notes for a lesson, saved in the database (auto-saves a moment after you stop typing). */
export const NotesPanel = forwardRef<NotesHandle, { noteKey: string }>(function NotesPanel({ noteKey }, ref) {
  const toast = useToast();
  const [body, setBody] = useState<string | null>(null);
  const [savedBody, setSavedBody] = useState("");
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  useImperativeHandle(ref, () => ({ focus: () => area.current?.focus() }));

  useEffect(() => {
    fetch(`/api/learner/notes?key=${encodeURIComponent(noteKey)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { body: "", updatedAt: null }))
      .then((j) => {
        setBody(j.body);
        setSavedBody(j.body);
        setSavedAt(j.updatedAt);
      })
      .catch(() => setBody(""));
  }, [noteKey]);

  async function save(silent = false) {
    if (body === null) return;
    setSaving(true);
    try {
      const res = await postJson<{ body: string; updatedAt: string }>("/api/learner/notes", { key: noteKey, body }, "PUT");
      setSavedBody(res.body);
      setSavedAt(res.updatedAt);
      if (!silent) toast("Notes saved");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn't save notes", "error");
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    if (body === null || body === savedBody) return;
    const t = setTimeout(() => void save(true), 1200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [body]);

  return (
    <div>
      <textarea
        ref={area}
        value={body ?? ""}
        onChange={(e) => setBody(e.target.value)}
        disabled={body === null}
        rows={8}
        maxLength={5000}
        placeholder="Write your notes for this lesson… They're private and saved automatically."
        aria-label="Lesson notes"
        className="w-full rounded-md border border-[#cfd8e8] bg-white px-3 py-2 text-[15px] leading-relaxed focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20"
      />
      <div className="mt-2 flex items-center justify-between text-xs text-[#4b5a7a]">
        <span>{saving ? "Saving…" : body !== savedBody ? "Unsaved changes" : savedAt ? `Saved ${new Date(savedAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}` : "Not saved yet"}</span>
        <button type="button" onClick={() => save()} disabled={saving || body === null} className={cn(BTN_PRIMARY, "h-8 px-3 text-xs")}>
          Save Notes
        </button>
      </div>
    </div>
  );
});
