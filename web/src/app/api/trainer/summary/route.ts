import { NextResponse } from "next/server";
import { requireTrainer } from "@/lib/server/studioApi";
import { loadKind } from "@/lib/server/studioRepository";

export const dynamic = "force-dynamic";

/** Badge counts for the trainer shell (bell + Messages). */
export function GET() {
  const { trainer, error } = requireTrainer();
  if (error) return error;
  const notifications = loadKind(trainer.email, "notifications").filter((n) => !n.read).length;
  const messages = loadKind(trainer.email, "conversations").reduce((s, c) => s + (c.archived ? 0 : c.unread), 0);
  return NextResponse.json({ notifications, messages });
}
