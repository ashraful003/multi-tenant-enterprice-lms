import "server-only";
import { getDb } from "./db";
import { putItem, removeItem } from "./studioRepository";
import { deleteStudioCourseFromDb, syncStudioCourseToDb } from "./studioActions";
import { getEnrichedCourse } from "./learnerRepository";
import { studioCourseFor, trainerForCourse } from "./bridge";
import { COL_ACTIVITIES, COL_BRANDING, COL_ORGS, SCOPE, getTenantBranding, listOrganizations, updateOrganization, type TenantBrandingConfig } from "./platformOrgRepository";
import type { IssuedCertificate, LiveSession, StudioCourse, StudioLearner } from "@/lib/studio/types";

/**
 * Data that more than one role sees, kept in step across their screens.
 *
 * The Organization Admin screens read their own per-organization collections (`org.*@<tenant>`).
 * Some of their records are owned by another role and are mirrored in here whenever the
 * collection is read (so the newest version always shows, including deletions):
 *
 *   Trainer Studio courses / live sessions / certificates → org.courses / org.sessionDirectory / org.certificates
 *   Learner enrollments                                  → org.enrollments
 *   Platform Admin organization details / contact        ↔ org.profile / org.settings / org.orgContacts
 *   Platform Admin branding                              ↔ org.brandSettings / org.brandAssets
 *
 * Changes the Organization Admin makes to those records are written back to their owner
 * (`pushLinked`), and Platform Admin user status ↔ Organization Admin employee status is kept in step.
 * Mirrored records carry `_link` so they can be told apart from the organization's own records.
 */

type Json = Record<string, unknown>;
interface Link {
  src: "studio.course" | "studio.session" | "studio.certificate" | "learner.enrollment";
  owner: string;
  ref: string;
}
type Linked = Json & { _link?: Link };

/* ------------------------------------------------------------------ platform_store access */

const keyOf = (collection: string, tenant?: string) => (tenant ? `${collection}@${tenant}` : collection);

function rowsOf(key: string) {
  return getDb().prepare("SELECT id, sort, data, updated_ms FROM platform_store WHERE collection = ?").all(key) as { id: string; sort: number; data: string; updated_ms: number }[];
}
function rowOf(key: string, id: string) {
  return getDb().prepare("SELECT id, sort, data, updated_ms FROM platform_store WHERE collection = ? AND id = ?").get(key, id) as { id: string; sort: number; data: string; updated_ms: number } | undefined;
}
function writeRow(key: string, id: string, sort: number, data: unknown) {
  getDb()
    .prepare(
      `INSERT INTO platform_store (collection, id, sort, data, updated_ms) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (collection, id) DO UPDATE SET sort = excluded.sort, data = excluded.data, updated_ms = excluded.updated_ms`,
    )
    .run(key, id, sort, JSON.stringify(data), Date.now());
}
const deleteRow = (key: string, id: string) => getDb().prepare("DELETE FROM platform_store WHERE collection = ? AND id = ?").run(key, id);
/** Has the collection been created yet? (a row written before its seed would be wiped by the seed) */
const isSeeded = (key: string) => {
  try {
    return !!getDb().prepare("SELECT 1 FROM platform_store_meta WHERE collection = ?").get(key);
  } catch {
    return false;
  }
};
const parse = <T,>(s: string): T | null => {
  try {
    return JSON.parse(s) as T;
  } catch {
    return null;
  }
};

function safely(label: string, fn: () => void) {
  // sharing must never break the screen that is loading or saving
  try {
    fn();
  } catch (e) {
    console.error(`[shared] ${label}`, e);
  }
}

/* ------------------------------------------------------------------ owners */

interface Member {
  email: string;
  name: string;
  department: string;
}
function members(tenant: string, role: string): Member[] {
  const rows = getDb()
    .prepare("SELECT email, full_name, department FROM users WHERE role = ? AND lower(tenant) = lower(?)")
    .all(role, tenant) as { email: string; full_name: string; department: string | null }[];
  return rows.map((r) => ({ email: r.email, name: r.full_name, department: r.department || "General" }));
}
function trainerDocs<T>(email: string, kind: string): T[] {
  const rows = getDb().prepare("SELECT data FROM trainer_docs WHERE email = ? AND kind = ? ORDER BY position, id").all(email, kind) as { data: string }[];
  return rows.map((r) => parse<T>(r.data)).filter((x): x is T => !!x);
}
function trainerDoc<T>(email: string, kind: string, id: string): T | null {
  const row = getDb().prepare("SELECT data FROM trainer_docs WHERE email = ? AND kind = ? AND id = ?").get(email, kind, id) as { data: string } | undefined;
  return row ? parse<T>(row.data) : null;
}

/* ------------------------------------------------------------------ mirroring */

const enrollmentId = (email: string, courseId: string) => `lk-${email.toLowerCase().replace(/[^a-z0-9]+/g, "-")}~${courseId}`;

/** The id a mirrored record has. A copy the Organization Admin made of it has another id and is the organization's own. */
function linkedId(link: Link) {
  if (link.src === "studio.course") return link.ref;
  if (link.src === "learner.enrollment") return enrollmentId(link.owner, link.ref);
  return `st-${link.ref}`;
}
const isLinked = (id: string, data: Linked | null): data is Linked & { _link: Link } => !!data?._link && linkedId(data._link) === id;

interface Source {
  id: string;
  link: Link;
  build: (prev: Json | null) => Json;
}

/**
 * Make the linked records of `key` match `sources` exactly: add new ones (at the top), update changed
 * ones in place, remove ones whose owner deleted them. Returns what changed, for activity feeds.
 */
function mirror(key: string, src: Link["src"], sources: Source[]) {
  const existing = new Map<string, { sort: number; data: Linked }>();
  let top = 0;
  for (const r of rowsOf(key)) {
    top = Math.min(top, r.sort);
    const data = parse<Linked>(r.data);
    if (data?._link?.src !== src) continue;
    if (isLinked(r.id, data)) existing.set(r.id, { sort: r.sort, data });
    else {
      // a copy the Organization Admin made of a shared record belongs to the organization
      const { _link, ...own } = data;
      writeRow(key, r.id, r.sort, own);
    }
  }
  const firstImport = existing.size === 0;
  const added: Json[] = [];
  const changed: { before: Json; after: Json }[] = [];
  const keep = new Set<string>();
  const db = getDb();
  db.exec("BEGIN");
  try {
    for (const s of sources) {
      keep.add(s.id);
      const prev = existing.get(s.id);
      const next = { ...s.build(prev?.data ?? null), id: s.id, _link: s.link };
      if (prev && JSON.stringify(prev.data) === JSON.stringify(next)) continue;
      top -= 1000;
      writeRow(key, s.id, prev ? prev.sort : top, next);
      if (prev) changed.push({ before: prev.data, after: next });
      else added.push(next);
    }
    for (const id of Array.from(existing.keys())) if (!keep.has(id)) deleteRow(key, id);
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
  return { added: firstImport ? [] : added, changed };
}

/** A line in an Organization Admin "recent updates" list. */
function addUpdate(collection: string, tenant: string, entry: Json) {
  const key = keyOf(collection, tenant);
  if (!isSeeded(key)) return;
  const top = (getDb().prepare("SELECT MIN(sort) AS s FROM platform_store WHERE collection = ?").get(key) as { s: number | null }).s ?? 0;
  writeRow(key, String(entry.id), top - 1000, entry);
}
const updateId = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/* ---------- courses: Trainer Studio → org.courses */

const COURSE_STATUS: Record<StudioCourse["status"], string> = { Published: "Active", Draft: "Draft", Review: "Review Needed", Archived: "Archived" };
const STUDIO_STATUS: Record<string, StudioCourse["status"]> = { Active: "Published", Draft: "Draft", "Review Needed": "Review", Archived: "Archived" };
const COURSE_FORMAT: Record<StudioCourse["format"], string> = { "Self-Paced": "Video", Blended: "Blended", "Instructor-Led": "Live" };
/** a trainer's private draft is not shared with anyone yet */
const isShared = (c: StudioCourse) => !(c.status === "Draft" && (c.visibility ?? "").startsWith("Private"));
const courseMinutes = (c: StudioCourse) => c.estimatedMin || c.modules.reduce((sum, m) => sum + m.lessons.reduce((s, l) => s + (l.durationMin || 0), 0), 0);

function courseSources(tenant: string): Source[] {
  const out: Source[] = [];
  for (const t of members(tenant, "trainer")) {
    const learners = trainerDocs<StudioLearner>(t.email, "learners");
    for (const c of trainerDocs<StudioCourse>(t.email, "courses")) {
      if (!isShared(c)) continue;
      out.push({
        id: c.id,
        link: { src: "studio.course", owner: t.email, ref: c.id },
        build: (prev) => {
          const status = COURSE_STATUS[c.status] ?? "Draft";
          const completion = Math.round(c.completionRate || 0);
          const active = learners.filter((l) => l.courseId === c.id && l.status !== "Completed").length;
          const history = Array.isArray(prev?.history) ? [...(prev!.history as (number | null)[])] : [null, null, null, null, null, null];
          history[history.length - 1] = status === "Active" ? completion : history[history.length - 1] ?? null;
          return {
            ...(prev ?? {}),
            name: c.title,
            description: c.subtitle || c.description || "",
            category: c.category || "General",
            format: COURSE_FORMAT[c.format] ?? "Video",
            enrolled: c.enrolled || 0,
            activeLearners: active,
            completion,
            status,
            lastUpdated: (c.updatedAt || c.createdAt || new Date().toISOString()).slice(0, 10),
            overdueLearners: typeof prev?.overdueLearners === "number" ? prev.overdueLearners : 0,
            durationHours: Math.max(1, Math.round(courseMinutes(c) / 60)),
            instructor: t.name,
            history,
            prevStatus: prev ? prev.prevStatus ?? null : status,
            prevActiveLearners: typeof prev?.prevActiveLearners === "number" ? prev.prevActiveLearners : active,
            prevOverdue: prev?.prevOverdue === true,
            createdAt: typeof prev?.createdAt === "number" ? prev.createdAt : Date.parse(c.createdAt) || Date.now(),
          };
        },
      });
    }
  }
  return out;
}

function refreshCourses(tenant: string) {
  // an earlier version copied trainer courses here under their own id, without a link — the mirror replaces them
  const key = keyOf("org.courses", tenant);
  for (const r of rowsOf(key)) if (!r.id.startsWith("crs-") && !parse<Linked>(r.data)?._link) deleteRow(key, r.id);
  const { added, changed } = mirror(keyOf("org.courses", tenant), "studio.course", courseSources(tenant));
  for (const c of added) {
    addUpdate("org.courseUpdates", tenant, { id: updateId("cu"), courseName: c.name, title: c.status === "Active" ? "New course published" : "New course added", detail: `${c.name} · ${c.instructor}`, icon: c.status === "Active" ? "published" : "people", at: Date.now() });
  }
  for (const { before, after } of changed) {
    if (before.status === after.status) continue;
    const icon = after.status === "Active" ? "published" : after.status === "Archived" ? "archive" : after.status === "Review Needed" ? "review" : "people";
    const title = after.status === "Active" ? "Course published" : after.status === "Archived" ? "Course archived" : after.status === "Review Needed" ? "Course marked for review" : "Course moved to draft";
    addUpdate("org.courseUpdates", tenant, { id: updateId("cu"), courseName: after.name, title, detail: `${after.name} · ${after.instructor}`, icon, at: Date.now() });
  }
}

/* ---------- live sessions: Trainer Studio → org.sessionDirectory */

function refreshSessions(tenant: string) {
  const sources: Source[] = [];
  for (const t of members(tenant, "trainer")) {
    const titles = new Map(trainerDocs<StudioCourse>(t.email, "courses").map((c) => [c.id, c.title]));
    for (const s of trainerDocs<LiveSession>(t.email, "sessions")) {
      if (s.status === "Cancelled") continue;
      sources.push({
        id: `st-${s.id}`,
        link: { src: "studio.session", owner: t.email, ref: s.id },
        build: (prev) => ({
          ...(prev ?? {}),
          title: s.title,
          course: titles.get(s.courseId) ?? "General",
          type: s.kind === "Webinar" ? "Webinar" : "Workshop",
          trainer: t.name,
          date: (s.date || "").slice(0, 10),
          start: s.start,
          end: s.end,
          format: "Virtual",
          location: s.platform || "Proshikhon Live",
          enrolled: s.registered || 0,
          attended: s.status === "Completed" ? s.attended || 0 : null,
          status: s.status === "Completed" ? "Completed" : "Upcoming",
          createdAt: typeof prev?.createdAt === "number" ? prev.createdAt : Date.now(),
          wasUpcoming: prev?.wasUpcoming === true,
          wasPending: prev?.wasPending === true,
        }),
      });
    }
  }
  const { added } = mirror(keyOf("org.sessionDirectory", tenant), "studio.session", sources);
  for (const s of added) addUpdate("org.sessionUpdates", tenant, { id: updateId("su"), trainer: s.trainer, text: "scheduled a new live session", session: s.title, kind: "created", at: Date.now() });
}

/* ---------- certificates: Trainer Studio → org.certificates (for the organization's own learners) */

function refreshCertificates(tenant: string) {
  const people = new Map(members(tenant, "learner").map((m) => [m.email.toLowerCase(), m]));
  const templates = rowsOf(keyOf("org.certificateTemplates", tenant)).map((r) => parse<Json>(r.data)).filter(Boolean) as Json[];
  const templateId = String(templates.find((t) => t.type === "Course Completion")?.id ?? templates[0]?.id ?? "tpl-1");
  const sources: Source[] = [];
  for (const t of members(tenant, "trainer")) {
    for (const c of trainerDocs<IssuedCertificate>(t.email, "certificates")) {
      const person = people.get((c.email || "").toLowerCase());
      if (!person) continue;
      const issued = (c.issueDate || new Date().toISOString()).slice(0, 10);
      const expiry = new Date(issued);
      expiry.setFullYear(expiry.getFullYear() + 2);
      sources.push({
        id: `st-${c.id}`,
        link: { src: "studio.certificate", owner: t.email, ref: c.id },
        build: (prev) => ({
          ...(prev ?? {}),
          certId: c.id,
          employee: c.learnerName || person.name,
          employeeId: person.email,
          department: person.department,
          course: c.courseTitle,
          templateId: typeof prev?.templateId === "string" ? prev.templateId : templateId,
          type: "Course Completion",
          issueDate: issued,
          expiryDate: expiry.toISOString().slice(0, 10),
          verification: "Verified",
          status: c.status === "Revoked" ? "Revoked" : "Active",
          wasVerified: prev?.wasVerified === true,
          wasExpiringSoon: prev?.wasExpiringSoon === true,
          wasPending: prev?.wasPending === true,
          wasRevokedOrExpired: prev?.wasRevokedOrExpired === true,
        }),
      });
    }
  }
  const { added } = mirror(keyOf("org.certificates", tenant), "studio.certificate", sources);
  for (const c of added) addUpdate("org.certificateUpdates", tenant, { id: updateId("cu"), employee: c.employee, text: `Certificate issued for ${c.course}`, kind: "issued", at: Date.now() });
}

/* ---------- enrollments: Learner Web → org.enrollments */

function refreshEnrollments(tenant: string) {
  const db = getDb();
  const courses = new Map<string, { title: string; lessons: number } | null>();
  const courseInfo = (id: string) => {
    if (!courses.has(id)) {
      const c = getEnrichedCourse(id);
      courses.set(id, c ? { title: c.title, lessons: c.modules.reduce((n, m) => n + m.lessons.length, 0) } : null);
    }
    return courses.get(id) ?? null;
  };
  const sources: Source[] = [];
  for (const m of members(tenant, "learner")) {
    const rows = db.prepare("SELECT course_id, enrolled_at FROM learner_enrollments WHERE email = ?").all(m.email) as { course_id: string; enrolled_at: string }[];
    for (const r of rows) {
      const course = courseInfo(r.course_id);
      if (!course) continue;
      const done = db.prepare("SELECT COUNT(*) AS n, MAX(completed_at) AS last FROM lesson_progress WHERE email = ? AND course_id = ?").get(m.email, r.course_id) as { n: number; last: string | null };
      const progress = course.lessons ? Math.min(100, Math.round((Number(done.n) / course.lessons) * 100)) : 0;
      const enrolledOn = (r.enrolled_at || new Date().toISOString()).slice(0, 10);
      const due = new Date(enrolledOn);
      due.setDate(due.getDate() + 30);
      sources.push({
        id: enrollmentId(m.email, r.course_id),
        link: { src: "learner.enrollment", owner: m.email, ref: r.course_id },
        build: (prev) => ({
          ...(prev ?? {}),
          learner: m.name,
          learnerId: m.email,
          department: m.department,
          course: course.title,
          source: typeof prev?.source === "string" ? prev.source : "Self Enrollment",
          enrolledOn,
          dueDate: typeof prev?.dueDate === "string" ? prev.dueDate : due.toISOString().slice(0, 10),
          status: progress >= 100 ? "Completed" : progress > 0 ? "In Progress" : "Active",
          progress,
          completedOn: progress >= 100 ? (done.last || new Date().toISOString()).slice(0, 10) : null,
          droppedOn: null,
          requested: prev?.requested === true,
        }),
      });
    }
  }
  const { added } = mirror(keyOf("org.enrollments", tenant), "learner.enrollment", sources);
  for (const e of added) addUpdate("org.enrollmentUpdates", tenant, { id: updateId("eu"), learner: e.learner, text: `${e.learner} enrolled in ${e.course}`, detail: "Self Enrollment", kind: "enrolled", department: e.department, course: e.course, at: Date.now() });
}

/* ---------- organization details & branding: Platform Admin ↔ Organization Admin */

/** Platform Admin company size → Organization Admin company size (the two screens use different ranges) */
const SIZE_TO_ORG: Record<string, string> = {
  "1 - 50 employees": "1 - 50 employees",
  "51 - 200 employees": "51 - 200 employees",
  "201 - 1,000 employees": "501 - 1,000 employees",
  "1,000 - 5,000 employees": "1,001 - 5,000 employees",
  "5,000+ employees": "5,000+ employees",
};
const SIZE_TO_PLATFORM: Record<string, string> = {
  "1 - 50 employees": "1 - 50 employees",
  "51 - 200 employees": "51 - 200 employees",
  "201 - 500 employees": "201 - 1,000 employees",
  "501 - 1,000 employees": "201 - 1,000 employees",
  "1,001 - 5,000 employees": "1,000 - 5,000 employees",
  "5,000+ employees": "5,000+ employees",
};
const INDUSTRY_TO_ORG: Record<string, string> = { Finance: "Financial Services" };
const INDUSTRY_TO_PLATFORM: Record<string, string> = { "Financial Services": "Finance" };
const BUTTON_TO_ORG: Record<string, string> = { "Rounded (Default)": "Rounded", Square: "Square", Pill: "Pill" };
const BUTTON_TO_PLATFORM: Record<string, string> = { Rounded: "Rounded (Default)", Square: "Square", Pill: "Pill" };
const ORG_FONTS = ["Inter (Default)", "Poppins", "Roboto", "Open Sans", "Lato", "Montserrat"];
const PLATFORM_FONTS = ["Inter (Default)", "Roboto", "Poppins", "Open Sans", "Plus Jakarta Sans"];
const isImage = (v: unknown): v is string => typeof v === "string" && /^data:image\//.test(v);
const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
/** "San Francisco, CA, United States" → "United States" */
const countryOf = (headquarters: unknown) => text(headquarters).split(",").pop()?.trim() ?? "";
/** The Platform Admin only knows the country: a city of the old country would be wrong, so it is dropped. */
const withCountry = (headquarters: unknown, country: string) => (countryOf(headquarters) === country ? text(headquarters) : country);

type PlatformOrgRecord = ReturnType<typeof listOrganizations>[number] & { tenantKey?: string };

/**
 * The Platform Admin's record of the organization. It is found by the organization key its accounts
 * carry (`users.tenant`), which is remembered on the record, so renaming the organization on either
 * side keeps the two linked.
 */
function platformOrg(tenant: string): PlatformOrgRecord | null {
  const want = tenant.trim().toLowerCase();
  const all = listOrganizations() as PlatformOrgRecord[];
  const linked = all.find((o) => o.tenantKey?.trim().toLowerCase() === want);
  if (linked) return linked;
  const byName = all.find((o) => !o.tenantKey && o.name.trim().toLowerCase() === want);
  if (!byName) return null;
  const org = { ...byName, tenantKey: tenant };
  getDb().prepare("UPDATE admin_records SET data = ? WHERE scope = ? AND collection = ? AND id = ?").run(JSON.stringify(org), SCOPE, COL_ORGS, org.id);
  return org;
}

/**
 * Each Organization Admin record that mirrors Platform Admin fields keeps `_platform`: the Platform Admin
 * values (in the Organization Admin's wording) as last synced. A field is brought over only when the
 * Platform Admin changed it since — never just because the platform record was saved for another reason.
 */
const SNAP = "_platform";
type Snap = Record<string, string>;

function pullInto(key: string, id: string, platform: Snap, apply: (row: Json, field: string, value: string) => void) {
  const row = rowOf(key, id);
  const data = row && parse<Json>(row.data);
  if (!row || !data) return;
  const seen = data[SNAP] as Snap | undefined;
  const next: Json = { ...data, [SNAP]: platform };
  // first sync: only remember where both sides stand
  if (seen) for (const [f, v] of Object.entries(platform)) if (v && v !== seen[f]) apply(next, f, v);
  if (JSON.stringify(next) !== JSON.stringify(data)) writeRow(key, id, row.sort, next);
}
/** After pushing to the Platform Admin: what it holds now counts as seen. */
function remember(key: string, id: string | undefined, platform: Snap) {
  const row = id ? rowOf(key, id) : undefined;
  const data = row && parse<Json>(row.data);
  if (!row || !data) return;
  const next = { ...data, [SNAP]: platform };
  if (JSON.stringify(next) !== JSON.stringify(data)) writeRow(key, row.id, row.sort, next);
}
/** Write fields into an Organization Admin record directly (keeps the organization's own screens in step). */
function patchRow(key: string, id: string | undefined, patch: Json) {
  const row = id ? rowOf(key, id) : undefined;
  const data = row && parse<Json>(row.data);
  if (!row || !data) return;
  const next = { ...data, ...Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== "" && v !== undefined)) };
  if (JSON.stringify(next) !== JSON.stringify(data)) writeRow(key, row.id, row.sort, next);
}

/** First record of a single-record collection such as org.settings. */
const firstId = (key: string) => (getDb().prepare("SELECT id FROM platform_store WHERE collection = ? ORDER BY sort ASC, id ASC LIMIT 1").get(key) as { id: string } | undefined)?.id;
/** The organization's primary contact is the Platform Admin's "Primary Admin / Contact". */
const primaryContactId = (tenant: string) => (rowOf(keyOf("org.orgContacts", tenant), "ct-1") ? "ct-1" : firstId(keyOf("org.orgContacts", tenant)));

const profileView = (o: PlatformOrgRecord): Snap => ({
  name: o.name,
  industry: INDUSTRY_TO_ORG[o.industry] ?? o.industry ?? "",
  companySize: SIZE_TO_ORG[o.companySize ?? ""] ?? "",
  phone: o.phone ?? "",
  country: o.country ?? "",
});
const settingsView = (o: PlatformOrgRecord): Snap => ({ orgName: o.name });
const contactView = (o: PlatformOrgRecord): Snap => ({ name: o.admin ?? "", email: o.adminEmail ?? "", phone: o.adminPhone ?? "", role: o.adminTitle ?? "" });

function pullProfile(tenant: string) {
  const org = platformOrg(tenant);
  if (!org) return;
  pullInto(keyOf("org.profile", tenant), "profile", profileView(org), (row, f, v) => {
    if (f === "country") row.headquarters = withCountry(row.headquarters, v);
    else row[f] = v;
  });
}
function pullSettings(tenant: string) {
  const org = platformOrg(tenant);
  const id = firstId(keyOf("org.settings", tenant));
  if (org && id) pullInto(keyOf("org.settings", tenant), id, settingsView(org), (row, f, v) => (row[f] = v));
}
function pullContacts(tenant: string) {
  const org = platformOrg(tenant);
  const id = primaryContactId(tenant);
  if (org && id) pullInto(keyOf("org.orgContacts", tenant), id, contactView(org), (row, f, v) => (row[f] = v));
}

/** Published Platform Admin branding → Organization Admin brand settings and logo. */
function pullBranding(tenant: string, collection: "org.brandSettings" | "org.brandAssets") {
  const org = platformOrg(tenant);
  if (!org) return;
  const b = getTenantBranding(org.id);
  if (b.isDraft) return; // a draft is still private to the Platform Admin
  if (collection === "org.brandSettings") {
    const view: Snap = {
      primaryColor: b.primaryColor,
      secondaryColor: b.secondaryColor,
      accentColor: b.accentColor,
      tagline: b.tagline ?? "",
      fontFamily: ORG_FONTS.includes(b.fontFamily) ? b.fontFamily : "",
      buttonStyle: BUTTON_TO_ORG[b.buttonStyle] ?? "",
    };
    pullInto(keyOf("org.brandSettings", tenant), "brand", view, (row, f, v) => {
      row[f] = v;
      row.savedAt = Date.now();
    });
  } else {
    for (const [id, value] of [["ba-1", b.logoUrl], ["ba-2", b.faviconUrl]] as const) {
      pullInto(keyOf("org.brandAssets", tenant), id, { dataUrl: isImage(value) ? value : "" }, (row, _f, v) => {
        row.dataUrl = v;
        row.updatedAt = Date.now();
      });
    }
  }
}

/** A line in the Platform Admin's "Recent Tenant Activity". */
function logTenantActivity(orgName: string, actionText: string, details: string) {
  const now = Date.now();
  const id = `act-${now}-${Math.random().toString(36).slice(2, 6)}`;
  getDb()
    .prepare(`INSERT OR REPLACE INTO admin_records (scope, collection, id, data, deleted, updated_ms) VALUES (?, ?, ?, ?, 0, ?)`)
    .run(SCOPE, COL_ACTIVITIES, id, JSON.stringify({ id, orgName, actionText, meta: "Just now", iconType: "gear_orange", actor: "Organization Admin", details }), now);
}

/** The Organization Admin edited its organization: show it on the Platform Admin screens too. */
function pushOrganization(collection: string, tenant: string, upserts: { id: string; data: unknown }[]) {
  const org = platformOrg(tenant);
  if (!org) return;
  if (collection === "org.brandSettings" || collection === "org.brandAssets") return pushBranding(collection, tenant, org, upserts);

  const patch: Record<string, string> = {};
  const changed: string[] = [];
  const set = (field: keyof PlatformOrgRecord, value: string, label: string) => {
    if (value && value !== org[field]) {
      patch[field] = value;
      changed.push(label);
    }
  };
  const settingsKey = keyOf("org.settings", tenant);
  if (collection === "org.profile") {
    const p = upserts.find((u) => u.id === "profile")?.data as Json | undefined;
    if (!p) return;
    set("name", text(p.name), "name");
    set("industry", INDUSTRY_TO_PLATFORM[text(p.industry)] ?? text(p.industry), "industry");
    set("companySize", SIZE_TO_PLATFORM[text(p.companySize)] ?? "", "company size");
    set("phone", text(p.phone), "phone number");
    set("country", countryOf(p.headquarters), "country");
    // the Settings screen shows the same name and support email
    patchRow(settingsKey, firstId(settingsKey), { orgName: text(p.name), supportEmail: text(p.supportEmail) });
  } else if (collection === "org.settings") {
    const s = upserts[0]?.data as Json | undefined;
    if (!s) return;
    set("name", text(s.orgName), "name");
    patchRow(keyOf("org.profile", tenant), "profile", { name: text(s.orgName), supportEmail: text(s.supportEmail) });
  } else if (collection === "org.orgContacts") {
    const c = upserts.find((u) => u.id === primaryContactId(tenant))?.data as Json | undefined;
    if (!c) return;
    set("admin", text(c.name), "primary contact");
    set("adminEmail", text(c.email), "contact email");
    set("adminPhone", text(c.phone), "contact phone");
    set("adminTitle", text(c.role), "contact title");
  } else return;

  const updated = (Object.keys(patch).length ? (updateOrganization(org.id, patch) as PlatformOrgRecord | null) : null) ?? org;
  // what the Platform Admin holds now is in step with this organization
  remember(keyOf("org.profile", tenant), "profile", profileView(updated));
  remember(settingsKey, firstId(settingsKey), settingsView(updated));
  remember(keyOf("org.orgContacts", tenant), primaryContactId(tenant), contactView(updated));
  if (changed.length) logTenantActivity(updated.name, "updated organization information", `Organization Admin updated the ${changed.join(", ")}.`);
}

function pushBranding(collection: string, tenant: string, org: PlatformOrgRecord, upserts: { id: string; data: unknown }[]) {
  const current = getTenantBranding(org.id);
  const patch: Partial<TenantBrandingConfig> = {};
  if (collection === "org.brandSettings") {
    const s = upserts.find((u) => u.id === "brand")?.data as Json | undefined;
    if (!s) return;
    for (const k of ["primaryColor", "secondaryColor", "accentColor", "tagline"] as const) if (typeof s[k] === "string" && s[k] && s[k] !== current[k]) patch[k] = s[k] as string;
    if (typeof s.fontFamily === "string" && PLATFORM_FONTS.includes(s.fontFamily) && s.fontFamily !== current.fontFamily) patch.fontFamily = s.fontFamily;
    const button = BUTTON_TO_PLATFORM[String(s.buttonStyle)];
    if (button && button !== current.buttonStyle) patch.buttonStyle = button;
  } else {
    for (const u of upserts) {
      const a = u.data as Json;
      const field = u.id === "ba-1" ? "logoUrl" : u.id === "ba-2" ? "faviconUrl" : null;
      if (!field) continue;
      const value = typeof a.dataUrl === "string" ? a.dataUrl : "";
      if (value && !isImage(value)) continue;
      if ((current[field] ?? "") !== value) patch[field] = value;
    }
  }
  if (Object.keys(patch).length) {
    const updated: TenantBrandingConfig = { ...current, ...patch, isDraft: false, publishedAt: new Date().toISOString(), lastUpdated: "Just now", updatedBy: tenant };
    getDb()
      .prepare(`INSERT OR REPLACE INTO admin_records (scope, collection, id, data, deleted, updated_ms) VALUES (?, ?, ?, ?, 0, ?)`)
      .run(SCOPE, COL_BRANDING, org.id, JSON.stringify(updated), Date.now());
    if (patch.primaryColor) updateOrganization(org.id, { brandColor: patch.primaryColor });
    logTenantActivity(org.name, "updated branding", `Organization Admin changed the ${Object.keys(patch).join(", ")}.`);
  }
  // the values just pushed count as seen, so they don't come back as a "Platform Admin change"
  const b = getTenantBranding(org.id);
  if (collection === "org.brandSettings") {
    remember(keyOf("org.brandSettings", tenant), "brand", {
      primaryColor: b.primaryColor,
      secondaryColor: b.secondaryColor,
      accentColor: b.accentColor,
      tagline: b.tagline ?? "",
      fontFamily: ORG_FONTS.includes(b.fontFamily) ? b.fontFamily : "",
      buttonStyle: BUTTON_TO_ORG[b.buttonStyle] ?? "",
    });
  } else {
    remember(keyOf("org.brandAssets", tenant), "ba-1", { dataUrl: isImage(b.logoUrl) ? b.logoUrl : "" });
    remember(keyOf("org.brandAssets", tenant), "ba-2", { dataUrl: isImage(b.faviconUrl) ? b.faviconUrl : "" });
  }
}

/* ---------- user status: Platform Admin users.list ↔ Organization Admin org.employees */

const TO_EMPLOYEE: Record<string, string> = { Active: "Active", Inactive: "Inactive", Suspended: "Deactivated" };
const TO_USER: Record<string, string> = { Active: "Active", Inactive: "Inactive", Deactivated: "Suspended" };

function setStatusByEmail(key: string, email: string, status: string) {
  for (const r of rowsOf(key)) {
    const d = parse<Json>(r.data);
    if (!d || String(d.email ?? "").toLowerCase() !== email || d.status === status) continue;
    writeRow(key, r.id, r.sort, { ...d, status });
  }
}

function pushUserStatus(upserts: { data: unknown }[]) {
  for (const u of upserts) {
    const d = u.data as Json;
    const status = TO_EMPLOYEE[String(d.status)];
    if (!status || typeof d.email !== "string" || typeof d.organization !== "string") continue;
    setStatusByEmail(keyOf("org.employees", d.organization), d.email.toLowerCase(), status);
  }
}

function pushEmployeeStatus(upserts: { data: unknown }[]) {
  for (const u of upserts) {
    const d = u.data as Json;
    const status = TO_USER[String(d.status)];
    if (!status || typeof d.email !== "string") continue;
    setStatusByEmail("users.list", d.email.toLowerCase(), status);
  }
}

/* ---------- Organization Admin edits of mirrored records → their owner */

function pushCourse(link: Link, data: Json | null) {
  const c = trainerDoc<StudioCourse>(link.owner, "courses", link.ref);
  if (!c) return;
  if (!data) {
    // a course learners are already taking is archived instead, exactly as in the Trainer Studio
    if (c.enrolled > 0) {
      if (c.status === "Archived") return;
      c.status = "Archived";
    } else {
      removeItem(link.owner, "courses", c.id);
      deleteStudioCourseFromDb(c.id);
      return;
    }
  } else {
    let touched = false;
    if (typeof data.name === "string" && data.name.trim() && data.name !== c.title) (c.title = data.name.trim()), (touched = true);
    if (typeof data.description === "string" && data.description !== (c.subtitle || c.description || "")) (c.subtitle = data.description), (touched = true);
    if (typeof data.category === "string" && data.category && data.category !== c.category) (c.category = data.category), (touched = true);
    const status = STUDIO_STATUS[String(data.status)];
    const publishable = c.modules.some((m) => m.lessons.length) && !!(c.description || c.subtitle);
    if (status && status !== c.status && (status !== "Published" || publishable)) {
      c.status = status;
      if (status === "Published" && c.visibility === "Private (Only you can see)") c.visibility = "Public";
      touched = true;
    }
    if (!touched) return;
  }
  c.updatedAt = new Date().toISOString();
  putItem(link.owner, "courses", c);
  syncStudioCourseToDb(link.owner, c);
}

function pushSession(link: Link, data: Json | null) {
  const s = trainerDoc<LiveSession>(link.owner, "sessions", link.ref);
  if (!s) return;
  if (!data) s.status = "Cancelled";
  else {
    if (typeof data.title === "string" && data.title.trim()) s.title = data.title.trim();
    if (typeof data.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(data.date) && data.date !== s.date.slice(0, 10)) s.date = new Date(`${data.date}T12:00:00Z`).toISOString();
    if (typeof data.start === "string" && data.start) s.start = data.start;
    if (typeof data.end === "string" && data.end) s.end = data.end;
    if (data.status === "Completed" && s.status !== "Completed") {
      s.status = "Completed";
      if (typeof data.attended === "number") s.attended = data.attended;
    } else if ((data.status === "Upcoming" || data.status === "Scheduled") && s.status === "Completed") s.status = "Upcoming";
  }
  putItem(link.owner, "sessions", s);
}

function pushCertificate(link: Link, data: Json | null) {
  const c = trainerDoc<IssuedCertificate>(link.owner, "certificates", link.ref);
  if (!c) return;
  if (!data) {
    removeItem(link.owner, "certificates", c.id);
    return;
  }
  const status = data.status === "Revoked" ? "Revoked" : "Issued";
  if (status !== c.status) putItem(link.owner, "certificates", { ...c, status });
}

function pushEnrollment(link: Link, data: Json | null) {
  if (data && data.status !== "Dropped") return;
  // dropping an enrollment takes the course out of the learner's My Courses …
  const gone = getDb().prepare("DELETE FROM learner_enrollments WHERE email = ? AND course_id = ?").run(link.owner, link.ref);
  if (!Number(gone.changes)) return;
  // … and the learner off the instructor's roster for it
  const trainer = trainerForCourse(link.ref);
  const courseId = studioCourseFor(link.ref);
  const learnerId = `lk-${link.owner.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${courseId}`;
  if (!trainerDoc(trainer, "learners", learnerId)) return;
  removeItem(trainer, "learners", learnerId);
  const c = trainerDoc<StudioCourse>(trainer, "courses", courseId);
  if (c && c.enrolled > 0) putItem(trainer, "courses", { ...c, enrolled: c.enrolled - 1 });
}

const PUSH: Record<Link["src"], (link: Link, data: Json | null) => void> = {
  "studio.course": pushCourse,
  "studio.session": pushSession,
  "studio.certificate": pushCertificate,
  "learner.enrollment": pushEnrollment,
};

/* ------------------------------------------------------------------ entry points */

const REFRESH: Record<string, (tenant: string) => void> = {
  "org.courses": refreshCourses,
  "org.sessionDirectory": refreshSessions,
  "org.certificates": refreshCertificates,
  "org.enrollments": refreshEnrollments,
  "org.profile": pullProfile,
  "org.settings": pullSettings,
  "org.orgContacts": pullContacts,
  "org.brandSettings": (t) => pullBranding(t, "org.brandSettings"),
  "org.brandAssets": (t) => pullBranding(t, "org.brandAssets"),
};

/** Before a collection is read: bring in the newest version of the records other roles own. */
export function refreshLinked(collection: string, tenant?: string) {
  const fn = tenant ? REFRESH[collection] : undefined;
  if (fn) safely(`refresh ${collection}`, () => fn(tenant!));
}

/**
 * After a collection was saved: hand the changes to the other roles that see the same data.
 * `deletedLinks` are the `_link`s of the deleted records, read before they were removed.
 */
export function pushLinked(collection: string, tenant: string | undefined, upserts: { id: string; data: unknown }[], deletedLinks: Link[]) {
  safely(`push ${collection}`, () => {
    if (!tenant) {
      if (collection === "users.list") pushUserStatus(upserts);
      return;
    }
    if (collection === "org.employees") return pushEmployeeStatus(upserts);
    if (["org.profile", "org.settings", "org.orgContacts", "org.brandSettings", "org.brandAssets"].includes(collection)) return pushOrganization(collection, tenant, upserts);
    for (const u of upserts) {
      const data = u.data as Linked | null;
      if (isLinked(String(u.id), data) && PUSH[data._link.src]) PUSH[data._link.src](data._link, data);
    }
    for (const link of deletedLinks) if (PUSH[link.src]) PUSH[link.src](link, null);
  });
}

/** The `_link`s of records about to be deleted (their data is gone once the delete runs). */
export function linksOf(collection: string, tenant: string | undefined, ids: string[]): Link[] {
  if (!tenant || !ids.length) return [];
  const key = keyOf(collection, tenant);
  const out: Link[] = [];
  for (const id of ids) {
    const row = rowOf(key, String(id));
    const data = row ? parse<Linked>(row.data) : null;
    if (isLinked(String(id), data)) out.push(data._link);
  }
  return out;
}
