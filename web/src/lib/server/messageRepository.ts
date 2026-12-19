import "server-only";
import fs from "node:fs";
import path from "node:path";
import { getDb } from "./db";
import { messageContacts, publicContact, seedMessages, seedUnread, type ChatMessage, type ConversationSummary, type MessageContact } from "@/lib/learner/messages";
import { fileHref } from "@/lib/learner/fileHref";
import { onLearnerMessage } from "./bridge";

const UPLOAD_ROOT = path.join(process.cwd(), "data", "uploads");
/** How long the simulated other side "types" before its reply appears. */
const REPLY_DELAY_MS = 4000;

interface Row {
  id: number;
  from_me: number;
  author: string;
  body: string;
  file_name: string | null;
  file_size: number | null;
  at_ms: number;
}

export function getContact(id: string) {
  return messageContacts.find((c) => c.id === id);
}

function state(email: string, contactId: string) {
  return getDb().prepare("SELECT last_read_ms, muted FROM learner_message_state WHERE email = ? AND contact_id = ?").get(email, contactId) as
    | { last_read_ms: number | null; muted: number }
    | undefined;
}

function thread(email: string, contact: MessageContact, now = Date.now()): ChatMessage[] {
  const seeds: ChatMessage[] = (seedMessages[contact.id] ?? []).map((m, i) => ({
    id: `seed-${i}`,
    fromMe: m.from === "me",
    author: m.from === "me" ? "You" : m.author ?? contact.name,
    body: m.body,
    at: new Date(now - m.minutesAgo * 60_000).toISOString(),
    file: m.file ? { name: m.file.name, size: m.file.size, href: fileHref(m.file.resourceId) } : undefined,
  }));
  const rows = getDb()
    .prepare("SELECT id, from_me, author, body, file_name, file_size, at_ms FROM learner_messages WHERE email = ? AND contact_id = ? AND at_ms <= ? ORDER BY at_ms, id")
    .all(email, contact.id, now) as Row[];
  const saved: ChatMessage[] = rows.map((r) => ({
    id: String(r.id),
    fromMe: Number(r.from_me) === 1,
    author: Number(r.from_me) === 1 ? "You" : r.author,
    body: r.body,
    at: new Date(Number(r.at_ms)).toISOString(),
    file: r.file_name ? { name: r.file_name, size: Number(r.file_size ?? 0), href: `/api/learner/messages?file=${r.id}` } : undefined,
  }));
  return [...seeds, ...saved].sort((a, b) => a.at.localeCompare(b.at));
}

function unreadCount(email: string, contact: MessageContact, now = Date.now()) {
  const st = state(email, contact.id);
  if (!st?.last_read_ms) {
    const replies = getDb().prepare("SELECT COUNT(*) AS n FROM learner_messages WHERE email = ? AND contact_id = ? AND from_me = 0 AND at_ms <= ?").get(email, contact.id, now) as { n: number };
    return (seedUnread[contact.id] ?? 0) + Number(replies.n);
  }
  const n = getDb()
    .prepare("SELECT COUNT(*) AS n FROM learner_messages WHERE email = ? AND contact_id = ? AND from_me = 0 AND at_ms > ? AND at_ms <= ?")
    .get(email, contact.id, st.last_read_ms, now) as { n: number };
  return Number(n.n);
}

export function listConversations(email: string): ConversationSummary[] {
  const now = Date.now();
  return messageContacts
    .map((c) => {
      const msgs = thread(email, c, now);
      return { contact: publicContact(c), last: msgs[msgs.length - 1] ?? null, unread: unreadCount(email, c, now), muted: Number(state(email, c.id)?.muted ?? 0) === 1 };
    })
    .sort((a, b) => (b.last?.at ?? "").localeCompare(a.last?.at ?? ""));
}

export function totalUnread(email: string) {
  const now = Date.now();
  return messageContacts.reduce((sum, c) => sum + (Number(state(email, c.id)?.muted ?? 0) === 1 ? 0 : unreadCount(email, c, now)), 0);
}

export function getThread(email: string, contactId: string) {
  const contact = getContact(contactId);
  if (!contact) return null;
  const now = Date.now();
  const pending = getDb().prepare("SELECT MIN(at_ms) AS t FROM learner_messages WHERE email = ? AND contact_id = ? AND at_ms > ?").get(email, contactId, now) as { t: number | null };
  return { contact: publicContact(contact), messages: thread(email, contact, now), typing: pending.t !== null, muted: Number(state(email, contactId)?.muted ?? 0) === 1 };
}

function upsertState(email: string, contactId: string, change: { lastRead?: number; muted?: boolean }) {
  const cur = state(email, contactId);
  getDb()
    .prepare(
      `INSERT INTO learner_message_state (email, contact_id, last_read_ms, muted) VALUES (?, ?, ?, ?)
       ON CONFLICT(email, contact_id) DO UPDATE SET last_read_ms = excluded.last_read_ms, muted = excluded.muted`,
    )
    .run(email, contactId, change.lastRead ?? cur?.last_read_ms ?? null, change.muted === undefined ? Number(cur?.muted ?? 0) : change.muted ? 1 : 0);
}

export function markRead(email: string, contactId: string) {
  upsertState(email, contactId, { lastRead: Date.now() });
}

export function setMuted(email: string, contactId: string, muted: boolean) {
  upsertState(email, contactId, { muted });
}

const safe = (v: string) => v.replace(/[^A-Za-z0-9._-]+/g, "_").replace(/^\.+/, "").slice(0, 120) || "file";

export function sendMessage(email: string, firstName: string, contactId: string, body: string, file?: { name: string; bytes: Buffer }) {
  const contact = getContact(contactId)!;
  const db = getDb();
  const now = Date.now();
  const res = db
    .prepare("INSERT INTO learner_messages (email, contact_id, from_me, author, body, file_name, file_size, at_ms) VALUES (?, ?, 1, 'You', ?, ?, ?, ?)")
    .run(email, contactId, body, file?.name ?? null, file?.bytes.length ?? null, now);
  const id = Number(res.lastInsertRowid);
  if (file) {
    const rel = path.join(safe(email), "messages", `${id}-${safe(file.name)}`);
    const abs = path.join(UPLOAD_ROOT, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, file.bytes);
    db.prepare("UPDATE learner_messages SET file_path = ? WHERE id = ?").run(rel, id);
  }
  // Instructors are real people on the platform: the message goes to their inbox and they answer themselves.
  if (contact.kind === "instructor") {
    onLearnerMessage(email, contact, body, file ? { name: file.name, size: file.bytes.length } : undefined);
    markRead(email, contactId);
    return;
  }
  // The other side answers once per burst: skip if a reply is already on its way.
  const pending = db.prepare("SELECT 1 FROM learner_messages WHERE email = ? AND contact_id = ? AND from_me = 0 AND at_ms > ?").get(email, contactId, now);
  if (!pending) {
    const reply = contact.autoReply(firstName);
    db.prepare("INSERT INTO learner_messages (email, contact_id, from_me, author, body, at_ms) VALUES (?, ?, 0, ?, ?, ?)").run(email, contactId, reply.from, reply.body, now + REPLY_DELAY_MS);
  }
  markRead(email, contactId);
}

export function readAttachment(email: string, id: number): { name: string; bytes: Buffer } | null {
  const row = getDb().prepare("SELECT file_name, file_path FROM learner_messages WHERE id = ? AND email = ?").get(id, email) as { file_name: string | null; file_path: string | null } | undefined;
  if (!row?.file_name || !row.file_path) return null;
  const abs = path.join(UPLOAD_ROOT, row.file_path);
  if (!abs.startsWith(UPLOAD_ROOT) || !fs.existsSync(abs)) return null;
  return { name: row.file_name, bytes: fs.readFileSync(abs) };
}
