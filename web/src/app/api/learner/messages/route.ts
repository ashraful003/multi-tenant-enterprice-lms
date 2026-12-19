import { NextResponse } from "next/server";
import { ATTACHMENT_MAX_MB, MESSAGE_MAX } from "@/lib/learner/messages";
import { firstName } from "@/lib/learner/progress";
import { bad, readJson, requireLearner } from "@/lib/server/learnerApi";
import { getContact, getThread, listConversations, markRead, readAttachment, sendMessage, setMuted, totalUnread } from "@/lib/server/messageRepository";

export const dynamic = "force-dynamic";

/**
 * GET                → { conversations, unread }
 * GET ?contact=id    → { contact, messages, typing, muted } (opening a thread marks it read)
 * GET ?file=id       → download one of your own attachments
 */
export function GET(request: Request) {
  const { learner, error } = requireLearner();
  if (error) return error;
  const url = new URL(request.url);

  const fileId = url.searchParams.get("file");
  if (fileId) {
    const file = readAttachment(learner.email, Number(fileId));
    if (!file) return bad("File not found.", 404);
    return new NextResponse(new Uint8Array(file.bytes), {
      headers: {
        "Content-Type": "application/octet-stream",
        "X-Content-Type-Options": "nosniff",
        "Content-Disposition": `attachment; filename="${file.name.replace(/["\\r\n]/g, "")}"`,
      },
    });
  }

  const contactId = url.searchParams.get("contact");
  if (contactId) {
    if (!getContact(contactId)) return bad("Conversation not found.", 404);
    markRead(learner.email, contactId);
    return NextResponse.json(getThread(learner.email, contactId));
  }
  return NextResponse.json({ conversations: listConversations(learner.email), unread: totalUnread(learner.email) });
}

/** POST multipart: contact, body (text), file (optional, any type ≤ 10 MB). */
export async function POST(request: Request) {
  const { learner, error } = requireLearner();
  if (error) return error;
  const form = await request.formData().catch(() => null);
  if (!form) return bad("Send the message as form data.");
  const contactId = String(form.get("contact") ?? "");
  if (!getContact(contactId)) return bad("Conversation not found.", 404);
  const body = String(form.get("body") ?? "").trim();
  const file = form.get("file");
  const hasFile = file instanceof File && file.size > 0;
  if (!body && !hasFile) return bad("Write a message or attach a file.");
  if (body.length > MESSAGE_MAX) return bad(`Messages can be up to ${MESSAGE_MAX} characters.`);
  if (hasFile && file.size > ATTACHMENT_MAX_MB * 1024 * 1024) return bad(`Attachments can be up to ${ATTACHMENT_MAX_MB} MB.`, 413);
  sendMessage(learner.email, firstName(learner.name), contactId, body, hasFile ? { name: file.name, bytes: Buffer.from(await file.arrayBuffer()) } : undefined);
  return NextResponse.json(getThread(learner.email, contactId), { status: 201 });
}

/** PATCH { contact, muted } */
export async function PATCH(request: Request) {
  const { learner, error } = requireLearner();
  if (error) return error;
  const body = await readJson(request);
  const contactId = String(body?.contact ?? "");
  if (!getContact(contactId) || typeof body?.muted !== "boolean") return bad("Send { contact, muted }.");
  setMuted(learner.email, contactId, body.muted);
  return NextResponse.json(getThread(learner.email, contactId));
}
