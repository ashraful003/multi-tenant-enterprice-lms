import "server-only";
import { getDb } from "./db";
import { inboxRef, outgoingNotice, sharedApi, type SharedNotice, type SharedState } from "./sharedApi";
import { getAccountSettings, updateAccountSettings } from "./accountRepository";
import { getProfile, updateProfile } from "./profileRepository";
import { updateUserNotificationState } from "./notificationsRepository";
import { enroll, ensureSeed, getEnrichedCourse, getSnapshot, isEnrolled, setLessonDone, toggleBookmark } from "./learnerRepository";
import { shareCatalogue } from "./catalogueShare";
import { allLessons, getCourse } from "@/lib/learner/catalog";
import type { Language, SettingsUpdate, Theme } from "@/lib/accountSettings";
import { AVATAR_MAX_CHARS, type ProfileUpdate } from "@/lib/profile";

/**
 * Profile, course progress, bookmarks, settings and notifications are one set of data for the website and the
 * phone app, kept by the API in PostgreSQL. This app's tables are its copy: `syncShared` brings them up to
 * date before they are shown, and every change made here is sent to the API with the `share…` functions.
 */

const FRESH_MS = 1_000;
const running = new Map<string, Promise<void>>();
const lastRun = new Map<string, number>();

/** A page and the calls it makes arrive together: one round trip per person serves them all. */
export function syncShared(email: string): Promise<void> {
  const key = email.toLowerCase();
  const active = running.get(key);
  if (active) return active;
  if (Date.now() - (lastRun.get(key) ?? 0) < FRESH_MS) return Promise.resolve();
  const run = pull(key)
    .catch((e) => console.error("[shared] sync", e))
    .finally(() => {
      running.delete(key);
      lastRun.set(key, Date.now());
    });
  running.set(key, run);
  return run;
}

/* ------------------------------------------------------------------ what this app has */

const photoOf = (avatar: string | null | undefined) => /^data:image\/(?:png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(avatar ?? "")?.[1];

function dataUrl(base64: string) {
  const type = base64.startsWith("iVBOR") ? "png" : base64.startsWith("UklGR") ? "webp" : "jpeg";
  return `data:image/${type};base64,${base64}`;
}

/** Lessons completed and courses enrolled in here, with lessons named by number as the API knows them. */
function localCourses(email: string) {
  const db = getDb();
  const done = db.prepare("SELECT course_id, lesson_id FROM lesson_progress WHERE email = ?").all(email) as { course_id: string; lesson_id: string }[];
  const enrolled = new Set((db.prepare("SELECT course_id FROM learner_enrollments WHERE email = ?").all(email) as { course_id: string }[]).map((r) => r.course_id));
  return [...new Set([...enrolled, ...done.map((r) => r.course_id)])].map((courseId) => ({
    ref: courseId,
    lessons: lessonNumbers(
      courseId,
      done.filter((r) => r.course_id === courseId).map((r) => r.lesson_id),
    ),
    enrolled: enrolled.has(courseId),
  }));
}

/** A built-in course or one published in the studio. */
const courseById = (id: string) => getCourse(id) ?? getEnrichedCourse(id);

function lessonNumbers(courseId: string, lessonIds: string[]) {
  const course = courseById(courseId);
  if (!course) return [];
  const numbers = new Map(allLessons(course).map(({ lesson }) => [lesson.id, lesson.number]));
  return lessonIds.map((id) => numbers.get(id)).filter((n): n is string => !!n);
}

/** Handed over once: what was set on the website before it shared anything with the phone. */
function firstHandover(email: string) {
  const profile = getProfile(email);
  const settings = getAccountSettings(email)?.settings;
  const bookmarks = (getDb().prepare("SELECT item_key FROM learner_bookmarks WHERE email = ?").all(email) as { item_key: string }[])
    .filter((r) => r.item_key.startsWith("course:"))
    .map((r) => r.item_key.slice("course:".length));
  const filled = <T extends Record<string, unknown>>(values: T) => Object.fromEntries(Object.entries(values).filter(([, v]) => v !== "" && v !== null && v !== undefined));
  return {
    profile: profile ? filled({ fullName: profile.fullName, phone: profile.phone, location: profile.location, bio: profile.bio, dateOfBirth: profile.dateOfBirth, gender: profile.gender }) : undefined,
    // only what differs from the website's defaults: an untouched setting must not decide the phone's
    settings: settings
      ? filled({
          theme: settings.theme === "light" ? undefined : settings.theme,
          language: settings.language === "en" ? undefined : settings.language,
          emailNotifications: settings.emailNotifications ? undefined : false,
        })
      : undefined,
    bookmarks,
    photo: photoOf(profile?.avatarUrl),
  };
}

/** Notices this app raised that the API doesn't have yet. */
function unsharedNotices(email: string) {
  const db = getDb();
  const shared = new Set((db.prepare("SELECT web_ref FROM shared_notifications WHERE email = ?").all(email) as { web_ref: string }[]).map((r) => r.web_ref));
  const rows = db.prepare("SELECT id, title, body, topic, href, at_ms, read FROM learner_inbox WHERE email = ? AND deleted = 0 ORDER BY at_ms DESC LIMIT 50").all(email) as {
    id: number;
    title: string;
    body: string;
    topic: string;
    href: string;
    at_ms: number;
    read: number;
  }[];
  return rows.filter((r) => !shared.has(inboxRef(Number(r.id), Number(r.at_ms)))).map(outgoingNotice);
}

/* ------------------------------------------------------------------ pull */

async function pull(email: string) {
  const db = getDb();
  const user = db.prepare("SELECT role FROM users WHERE email = ?").get(email) as { role: string } | undefined;
  if (!user) return;
  const learner = user.role === "learner";
  if (learner) ensureSeed(email); // the demo learner's starting progress, before it is read
  await shareCatalogue(); // the API has to know these courses before it can match progress to them

  const known = db.prepare("SELECT api_user_id FROM shared_sync WHERE email = ?").get(email) as { api_user_id: string } | undefined;
  const state = await sharedApi.sync({
    email,
    knownUserId: known?.api_user_id,
    courses: learner ? localCourses(email) : [],
    first: known ? undefined : firstHandover(email),
    notices: unsharedNotices(email),
  });
  if (!state) return;
  if (known && known.api_user_id !== state.userId) {
    // the API's database is not the one handed over to: hand everything over again next time
    db.prepare("DELETE FROM shared_sync WHERE email = ?").run(email);
    return;
  }

  applyProfile(email, state);
  applyCertificates(email, state);
  applySettings(email, state);
  if (learner) await applyLearning(email, state);
  applyNotifications(email, state.notifications);
  db.prepare("INSERT OR REPLACE INTO shared_sync (email, api_user_id) VALUES (?, ?)").run(email, state.userId);
}

function applyProfile(email: string, { profile, photo }: SharedState) {
  const mine = getProfile(email);
  if (!mine) return;
  const update: ProfileUpdate = {};
  if (profile.fullName && profile.fullName !== mine.fullName) update.fullName = profile.fullName;
  for (const key of ["phone", "location", "bio", "dateOfBirth", "gender"] as const) {
    if (profile[key] !== mine[key]) update[key] = profile[key];
  }
  if (photo) {
    const avatar = photo.base64 ? dataUrl(photo.base64) : null;
    if (avatar ? avatar !== mine.avatarUrl && avatar.length <= AVATAR_MAX_CHARS : !!photoOf(mine.avatarUrl)) update.avatar = avatar;
  }
  if (Object.keys(update).length) updateProfile(email, update);
}

function applySettings(email: string, { settings }: SharedState) {
  if (!settings) return;
  const mine = getAccountSettings(email)?.settings;
  if (!mine) return;
  const update: SettingsUpdate = {};
  if (settings.theme && settings.theme !== mine.theme) update.theme = settings.theme as Theme;
  if (settings.language && settings.language !== mine.language) update.language = settings.language as Language;
  if (settings.emailNotifications !== null && settings.emailNotifications !== mine.emailNotifications) update.emailNotifications = settings.emailNotifications;
  if (Object.keys(update).length) updateAccountSettings(email, update);
}

function applyCertificates(email: string, { certificates }: SharedState) {
  const db = getDb();
  db.prepare("DELETE FROM shared_certificates WHERE email = ?").run(email);
  const insert = db.prepare("INSERT OR IGNORE INTO shared_certificates (email, id, course_id, title, instructor, credential_id, issued_at) VALUES (?, ?, ?, ?, ?, ?, ?)");
  for (const c of certificates ?? []) insert.run(email, c.id, c.ref, c.title, c.instructor, c.credentialId, c.issuedAt);
}

/** Lessons finished and courses bookmarked in the phone app. */
async function applyLearning(email: string, state: SharedState) {
  const records: { courseRef: string; moduleRef: string; lessonRef: string }[] = [];
  for (const { ref, lessons } of state.courses) {
    const course = courseById(ref);
    if (!course) continue;
    const snap = getSnapshot(email);
    if (!isEnrolled(snap, course.id)) enroll(email, course.id);
    const have = new Set(snap.completed[course.id] ?? []);
    for (const { mod, lesson } of allLessons(course)) {
      if (!lessons.includes(lesson.number) || have.has(lesson.id)) continue;
      setLessonDone(email, course.id, lesson.id, true);
      records.push({ courseRef: course.id, moduleRef: mod.id, lessonRef: lesson.id });
    }
  }
  // the learning records are what completion is judged by, so they have to hear of these too
  if (records.length) await sharedApi.change(email, { records: records.slice(0, 500) });

  for (const { ref, on } of state.bookmarks) toggleBookmark(email, `course:${ref}`, on);
}

function applyNotifications(email: string, notices: SharedNotice[]) {
  const db = getDb();
  db.prepare("DELETE FROM shared_notifications WHERE email = ?").run(email);
  const insert = db.prepare(
    "INSERT OR IGNORE INTO shared_notifications (email, id, kind, web_ref, title, body, href, category, read, deleted, at_ms) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );
  const inbox = db.prepare("UPDATE learner_inbox SET read = ?, deleted = ? WHERE id = ? AND email = ? AND at_ms = ?");
  // the header bell lists announcements from their own table: the same words are the same announcement
  const announced = db.prepare("SELECT id FROM app_notifications WHERE title = ? AND body = ?");
  for (const n of notices) {
    insert.run(email, n.id, n.kind, n.webRef, n.title, n.body, n.href, n.category, n.read ? 1 : 0, n.deleted ? 1 : 0, Date.parse(n.createdAt) || Date.now());
    const own = /^inbox-(\d+)-(\d+)$/.exec(n.webRef);
    if (!own) continue;
    inbox.run(n.read ? 1 : 0, n.deleted ? 1 : 0, Number(own[1]), email, Number(own[2]));
    if (!n.read && !n.deleted) continue;
    for (const { id } of announced.all(n.title, n.body) as { id: string }[]) {
      updateUserNotificationState(email, id, { read: n.read || undefined, deleted: n.deleted || undefined });
    }
  }
}

/* ------------------------------------------------------------------ push */

export async function shareProfile(email: string, update: ProfileUpdate) {
  const profile: Record<string, string> = {};
  for (const key of ["fullName", "phone", "location", "bio", "dateOfBirth", "gender"] as const) {
    const value = update[key];
    if (typeof value === "string" && (key !== "fullName" || value)) profile[key] = value;
  }
  const change: { profile?: typeof profile; photo?: string | null } = {};
  if (Object.keys(profile).length) change.profile = profile;
  if (update.avatar !== undefined) {
    const photo = photoOf(update.avatar);
    if (!update.avatar) change.photo = null;
    else if (photo && photo.length <= 600_000) change.photo = photo;
  }
  if (Object.keys(change).length) await sharedApi.change(email, change);
}

export async function shareSettings(email: string, update: SettingsUpdate) {
  const { theme, language, emailNotifications } = update;
  const settings = JSON.parse(JSON.stringify({ theme, language, emailNotifications })) as object;
  if (Object.keys(settings).length) await sharedApi.change(email, { settings });
}

/** A lesson marked or unmarked here (watched, read, or its quiz passed). */
export async function shareLesson(email: string, courseId: string, lessonId: string, completed: boolean) {
  const lessons = lessonNumbers(courseId, [lessonId]);
  if (lessons.length) await sharedApi.change(email, { [completed ? "completed" : "uncompleted"]: { ref: courseId, lessons } });
}

export async function shareEnrollment(email: string, courseId: string) {
  await sharedApi.change(email, { enrolled: { ref: courseId } });
}

/** Only course bookmarks: the phone app has no bookmarks for single lessons or playlists. */
export async function shareBookmark(email: string, key: string, on: boolean) {
  if (key.startsWith("course:")) await sharedApi.change(email, { bookmark: { ref: key.slice("course:".length), on } });
}

/**
 * A notification marked read or removed here. `id` is as the lists show it: "shared-…" for one from the API,
 * "inbox-…" or an announcement's own id for one raised here.
 */
export async function shareNotificationState(email: string, id: string, state: { read?: boolean; deleted?: boolean }) {
  const db = getDb();
  type Row = { id: string; kind: string };
  let rows: Row[] = [];
  if (id.startsWith("shared-")) {
    rows = db.prepare("SELECT id, kind FROM shared_notifications WHERE email = ? AND id = ?").all(email, id.slice("shared-".length)) as Row[];
  } else if (id.startsWith("inbox-")) {
    const own = db.prepare("SELECT at_ms FROM learner_inbox WHERE id = ? AND email = ?").get(Number(id.slice("inbox-".length)), email) as { at_ms: number } | undefined;
    if (own) {
      const webRef = inboxRef(Number(id.slice("inbox-".length)), Number(own.at_ms));
      rows = db.prepare("SELECT id, kind FROM shared_notifications WHERE email = ? AND web_ref = ?").all(email, webRef) as Row[];
    }
  } else {
    rows = db
      .prepare(
        "SELECT s.id, s.kind FROM shared_notifications s JOIN app_notifications a ON a.title = s.title AND a.body = s.body WHERE s.email = ? AND a.id = ? AND s.web_ref <> ''",
      )
      .all(email, id) as Row[];
  }
  const mirror = db.prepare("UPDATE shared_notifications SET read = ?, deleted = ? WHERE email = ? AND id = ?");
  for (const row of rows) {
    const now = db.prepare("SELECT read, deleted FROM shared_notifications WHERE email = ? AND id = ?").get(email, row.id) as { read: number; deleted: number };
    mirror.run(state.read === undefined ? now.read : state.read ? 1 : 0, state.deleted === undefined ? now.deleted : state.deleted ? 1 : 0, email, row.id);
    await sharedApi.change(email, { notification: { id: row.id, kind: row.kind, ...state } });
  }
}
