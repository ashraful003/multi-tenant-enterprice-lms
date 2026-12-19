import { NextResponse } from "next/server";
import { notificationPrefs, type NotificationPrefKey } from "@/lib/learner/content";
import { bad, readJson, requireLearner } from "@/lib/server/learnerApi";
import { notificationPreferences, notificationStates, setNotificationPreference, updateNotification } from "@/lib/server/learnerRepository";
import { shareNotificationState, syncShared } from "@/lib/server/sharedAccount";

export const dynamic = "force-dynamic";

function payload(email: string) {
  const items = notificationStates(email);
  return { items, unread: items.filter((n) => !n.read).length, prefs: notificationPreferences(email) };
}

export async function GET() {
  const { learner, error } = requireLearner();
  if (error) return error;
  await syncShared(learner.email);
  return NextResponse.json(payload(learner.email));
}

/**
 * PATCH — { id, read?, deleted? } for one notification, { allRead: true } to mark everything read,
 * or { pref, enabled } to change a notification setting.
 */
export async function PATCH(request: Request) {
  const { learner, error } = requireLearner();
  if (error) return error;
  const body = await readJson(request);
  if (!body) return bad("Send JSON.");

  if (body.allRead === true) {
    for (const n of notificationStates(learner.email).filter((item) => !item.read)) {
      updateNotification(learner.email, n.id, { read: true });
      await shareNotificationState(learner.email, n.id, { read: true });
    }
  } else if (typeof body.pref === "string") {
    if (!notificationPrefs.some((p) => p.key === body.pref) || typeof body.enabled !== "boolean") return bad("Unknown setting.");
    setNotificationPreference(learner.email, body.pref as NotificationPrefKey, body.enabled);
  } else {
    const id = String(body.id ?? "");
    if (!notificationStates(learner.email).some((n) => n.id === id)) return bad("Unknown notification.", 404);
    const change: { read?: boolean; deleted?: boolean } = {};
    if (typeof body.read === "boolean") change.read = body.read;
    if (typeof body.deleted === "boolean") change.deleted = body.deleted;
    if (!Object.keys(change).length) return bad("Nothing to change.");
    updateNotification(learner.email, id, change);
    await shareNotificationState(learner.email, id, change);
  }
  return NextResponse.json(payload(learner.email));
}
