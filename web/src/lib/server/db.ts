import "server-only";
import fs from "node:fs";
import path from "node:path";
import { demoUsers, type Role } from "@/lib/session";
import { roleProfiles } from "@/lib/data/sharedProfile";
import { PgDatabase, type SqlDatabase } from "./pgDatabase";

/**
 * Where the website keeps its data: PostgreSQL (the "web" schema of the project database), set by
 * WEB_DATABASE_URL. The old SQLite file (data/proshikhon.db) is only used when WEB_DB=sqlite is set on purpose;
 * a missing URL is an error, not a quiet fall back to a file nobody is looking at.
 */
type DatabaseSync = SqlDatabase;
type SqliteModule = { DatabaseSync: new (file: string) => DatabaseSync };

const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "proshikhon.db");

const SCHEMA_VERSION = 21;

const globalForDb = globalThis as unknown as { proshikhonDb?: DatabaseSync; proshikhonSchema?: number };

function openPostgres(): DatabaseSync {
  const url = process.env.WEB_DATABASE_URL;
  if (!url) {
    throw new Error(
      "WEB_DATABASE_URL is not set, so the website has nowhere to store its data. " +
        "Run `npm run db:local -- web` in backend/ (it writes the URL to web/.env.local), then restart the website.",
    );
  }
  const db = new PgDatabase(url, process.env.WEB_DB_SCHEMA || "web");
  try {
    // two website processes starting together must not both create the tables
    db.prepare("SELECT pg_advisory_lock(7283001)").get();
    try {
      migrate(db);
    } finally {
      db.prepare("SELECT pg_advisory_unlock(7283001)").get();
    }
  } catch (error) {
    db.close(); // PostgreSQL is down or refused us: do not leave a worker behind for every failed request
    throw error;
  }
  return db;
}

function open(): DatabaseSync {
  if (process.env.WEB_DB !== "sqlite") return openPostgres();
  const getBuiltin = (process as unknown as { getBuiltinModule?: (id: string) => unknown }).getBuiltinModule;
  if (!getBuiltin) throw new Error("The local database needs Node.js 22.3+ (node:sqlite).");
  const { DatabaseSync } = getBuiltin("node:sqlite") as SqliteModule;

  fs.mkdirSync(DB_DIR, { recursive: true });
  const db = new DatabaseSync(DB_FILE);
  migrate(db);
  return db;
}

function migrate(db: DatabaseSync) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      email          TEXT PRIMARY KEY,
      role           TEXT NOT NULL,
      full_name      TEXT NOT NULL,
      phone          TEXT NOT NULL DEFAULT '',
      date_of_birth  TEXT NOT NULL DEFAULT '',
      location       TEXT NOT NULL DEFAULT '',
      tenant         TEXT,
      department     TEXT,
      member_since   TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS account_settings (
      email             TEXT PRIMARY KEY REFERENCES users(email) ON DELETE CASCADE,
      language          TEXT NOT NULL DEFAULT 'en',
      time_zone         TEXT NOT NULL DEFAULT 'Asia/Dhaka',
      theme             TEXT NOT NULL DEFAULT 'light',
      show_profile      INTEGER NOT NULL DEFAULT 1,
      marketing_emails  INTEGER NOT NULL DEFAULT 0,
      two_factor        INTEGER NOT NULL DEFAULT 0,
      updated_at        TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS support_tickets (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      email       TEXT NOT NULL,
      subject     TEXT NOT NULL,
      category    TEXT NOT NULL,
      priority    TEXT NOT NULL,
      message     TEXT NOT NULL,
      status      TEXT NOT NULL DEFAULT 'open',
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS support_tickets_by_email ON support_tickets (email, created_at DESC);

    CREATE TABLE IF NOT EXISTS lesson_progress (
      email         TEXT NOT NULL,
      course_id     TEXT NOT NULL,
      lesson_id     TEXT NOT NULL,
      completed_at  TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (email, course_id, lesson_id)
    );

    -- watch time the server has verified, per video or audio lesson
    -- which API user each learner's records were last synced with (see learningRecords.ts)
    CREATE TABLE IF NOT EXISTS learning_sync (
      email       TEXT PRIMARY KEY,
      api_user_id TEXT NOT NULL
    );

    -- which API account this person's profile, bookmarks and settings have been handed over to (see sharedAccount.ts)
    CREATE TABLE IF NOT EXISTS shared_sync (
      email       TEXT PRIMARY KEY,
      api_user_id TEXT NOT NULL
    );

    -- certificates for finished courses, issued by the API or the phone app
    CREATE TABLE IF NOT EXISTS shared_certificates (
      email         TEXT NOT NULL,
      id            TEXT NOT NULL,
      course_id     TEXT NOT NULL DEFAULT '',
      title         TEXT NOT NULL,
      instructor    TEXT NOT NULL DEFAULT '',
      credential_id TEXT NOT NULL,
      issued_at     TEXT NOT NULL,
      PRIMARY KEY (email, id)
    );

    -- the API's copy of a person's notifications, which the phone app reads too
    CREATE TABLE IF NOT EXISTS shared_notifications (
      email       TEXT NOT NULL,
      id          TEXT NOT NULL,
      kind        TEXT NOT NULL,
      web_ref     TEXT NOT NULL DEFAULT '',
      title       TEXT NOT NULL,
      body        TEXT NOT NULL,
      href        TEXT NOT NULL DEFAULT '',
      category    TEXT NOT NULL DEFAULT '',
      read        INTEGER NOT NULL DEFAULT 0,
      deleted     INTEGER NOT NULL DEFAULT 0,
      at_ms       INTEGER NOT NULL,
      PRIMARY KEY (email, id)
    );

    CREATE TABLE IF NOT EXISTS assignment_submissions (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      email          TEXT NOT NULL,
      course_id      TEXT NOT NULL,
      assignment_id  TEXT NOT NULL,
      kind           TEXT NOT NULL,
      file_name      TEXT,
      file_size      INTEGER,
      file_path      TEXT,
      text_body      TEXT,
      submitted_at   TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS assignment_submissions_by_user ON assignment_submissions (email, course_id, assignment_id);

    CREATE TABLE IF NOT EXISTS quiz_attempts (
      email         TEXT NOT NULL,
      course_id     TEXT NOT NULL,
      quiz_id       TEXT NOT NULL,
      started_ms    INTEGER NOT NULL,
      answers       TEXT NOT NULL DEFAULT '[]',
      flagged       TEXT NOT NULL DEFAULT '[]',
      submitted_ms  INTEGER,
      score         INTEGER,
      total         INTEGER,
      percent       INTEGER,
      passed        INTEGER,
      timed_out     INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (email, course_id, quiz_id)
    );

    CREATE TABLE IF NOT EXISTS learner_seed (
      email      TEXT PRIMARY KEY,
      seeded_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS learner_enrollments (
      email        TEXT NOT NULL,
      course_id    TEXT NOT NULL,
      enrolled_at  TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (email, course_id)
    );

    CREATE TABLE IF NOT EXISTS learner_quiz_attempts (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      email         TEXT NOT NULL,
      course_id     TEXT NOT NULL,
      quiz_id       TEXT NOT NULL,
      answers       TEXT NOT NULL,
      flagged       TEXT NOT NULL DEFAULT '[]',
      correct       INTEGER NOT NULL,
      total         INTEGER NOT NULL,
      percent       INTEGER NOT NULL,
      passed        INTEGER NOT NULL,
      time_taken    INTEGER NOT NULL,
      submitted_at  TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS learner_quiz_attempts_by_user ON learner_quiz_attempts (email, course_id, quiz_id);

    CREATE TABLE IF NOT EXISTS learner_bookmarks (
      email       TEXT NOT NULL,
      item_key    TEXT NOT NULL,
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (email, item_key)
    );

    CREATE TABLE IF NOT EXISTS learner_notes (
      email       TEXT NOT NULL,
      item_key    TEXT NOT NULL,
      body        TEXT NOT NULL,
      updated_at  TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (email, item_key)
    );

    CREATE TABLE IF NOT EXISTS learner_posts (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      email       TEXT NOT NULL,
      author      TEXT NOT NULL,
      item_key    TEXT NOT NULL,
      kind        TEXT NOT NULL,
      body        TEXT NOT NULL,
      created_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS learner_posts_by_item ON learner_posts (item_key, kind, created_at);

    CREATE TABLE IF NOT EXISTS learner_notification_state (
      email            TEXT NOT NULL,
      notification_id  TEXT NOT NULL,
      read             INTEGER NOT NULL DEFAULT 0,
      deleted          INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (email, notification_id)
    );

    CREATE TABLE IF NOT EXISTS learner_notification_prefs (
      email     TEXT NOT NULL,
      pref_key  TEXT NOT NULL,
      enabled   INTEGER NOT NULL,
      PRIMARY KEY (email, pref_key)
    );

    CREATE TABLE IF NOT EXISTS learner_module_celebrations (
      email      TEXT NOT NULL,
      course_id  TEXT NOT NULL,
      module_id  TEXT NOT NULL,
      seen_at    TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (email, course_id, module_id)
    );

    CREATE TABLE IF NOT EXISTS learner_module_intros (
      email      TEXT NOT NULL,
      course_id  TEXT NOT NULL,
      module_id  TEXT NOT NULL,
      seen_at    TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (email, course_id, module_id)
    );

    CREATE TABLE IF NOT EXISTS learner_assignment_success_seen (
      email          TEXT NOT NULL,
      course_id      TEXT NOT NULL,
      assignment_id  TEXT NOT NULL,
      seen_at        TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (email, course_id, assignment_id)
    );

    CREATE TABLE IF NOT EXISTS learner_messages (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      email       TEXT NOT NULL,
      contact_id  TEXT NOT NULL,
      from_me     INTEGER NOT NULL,
      author      TEXT NOT NULL,
      body        TEXT NOT NULL DEFAULT '',
      file_name   TEXT,
      file_size   INTEGER,
      file_path   TEXT,
      at_ms       INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS learner_messages_by_thread ON learner_messages (email, contact_id, at_ms);

    CREATE TABLE IF NOT EXISTS learner_message_state (
      email         TEXT NOT NULL,
      contact_id    TEXT NOT NULL,
      last_read_ms  INTEGER,
      muted         INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (email, contact_id)
    );

    CREATE TABLE IF NOT EXISTS trainer_docs (
      email     TEXT NOT NULL,
      kind      TEXT NOT NULL,
      id        TEXT NOT NULL,
      position  INTEGER NOT NULL DEFAULT 0,
      data      TEXT NOT NULL,
      PRIMARY KEY (email, kind, id)
    );
    CREATE INDEX IF NOT EXISTS trainer_docs_by_kind ON trainer_docs (email, kind, position);

    CREATE TABLE IF NOT EXISTS trainer_seed (
      email      TEXT PRIMARY KEY,
      seeded_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS trainer_files (
      id          TEXT PRIMARY KEY,
      email       TEXT NOT NULL,
      name        TEXT NOT NULL,
      size        INTEGER NOT NULL,
      path        TEXT NOT NULL,
      created_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS learner_reviews (
      email       TEXT NOT NULL,
      course_id   TEXT NOT NULL,
      author      TEXT NOT NULL,
      rating      INTEGER NOT NULL,
      body        TEXT NOT NULL,
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (email, course_id)
    );

    -- Notifications created by other users' actions (a trainer grading, replying, issuing a certificate).
    CREATE TABLE IF NOT EXISTS learner_inbox (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      email       TEXT NOT NULL,
      title       TEXT NOT NULL,
      body        TEXT NOT NULL,
      topic       TEXT NOT NULL,
      icon        TEXT NOT NULL,
      href        TEXT NOT NULL,
      read        INTEGER NOT NULL DEFAULT 0,
      deleted     INTEGER NOT NULL DEFAULT 0,
      at_ms       INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS learner_inbox_by_user ON learner_inbox (email, at_ms);

    -- Which accounts have a sign-in. Passwords are in the API; salt and hash are only filled in rows older than that.
    CREATE TABLE IF NOT EXISTS auth_credentials (
      email       TEXT PRIMARY KEY,
      salt        TEXT NOT NULL,
      hash        TEXT NOT NULL,
      updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Records created on the org-admin / platform-admin screens (employees, organizations, vendors ...).
    CREATE TABLE IF NOT EXISTS admin_records (
      scope       TEXT NOT NULL,
      collection  TEXT NOT NULL,
      id          TEXT NOT NULL,
      data        TEXT NOT NULL,
      deleted     INTEGER NOT NULL DEFAULT 0,
      updated_ms  INTEGER NOT NULL,
      PRIMARY KEY (scope, collection, id)
    );

    -- Unified multi-tenant role-based notifications
    CREATE TABLE IF NOT EXISTS app_notifications (
      id               TEXT PRIMARY KEY,
      kind             TEXT NOT NULL,
      category         TEXT NOT NULL,
      title            TEXT NOT NULL,
      body             TEXT NOT NULL,
      detailed_message TEXT,
      action_url       TEXT,
      action_label     TEXT,
      target_role      TEXT NOT NULL DEFAULT 'all',
      target_tenant    TEXT NOT NULL DEFAULT 'all',
      target_email     TEXT NOT NULL DEFAULT '',
      course_id        TEXT,
      meta_json        TEXT,
      created_at_ms    INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS app_notifications_target ON app_notifications (target_role, target_tenant, target_email);

    CREATE TABLE IF NOT EXISTS user_notification_state (
      email            TEXT NOT NULL,
      notification_id  TEXT NOT NULL,
      read             INTEGER NOT NULL DEFAULT 0,
      archived         INTEGER NOT NULL DEFAULT 0,
      deleted          INTEGER NOT NULL DEFAULT 0,
      updated_at_ms    INTEGER NOT NULL,
      PRIMARY KEY (email, notification_id)
    );
  `);
  addColumnIfMissing(db, "assignment_submissions", "comment", "TEXT NOT NULL DEFAULT ''");
  addColumnIfMissing(db, "account_settings", "email_notifications", "INTEGER NOT NULL DEFAULT 1");
  const addedProfile = addColumnIfMissing(db, "users", "gender", "TEXT NOT NULL DEFAULT ''");
  addColumnIfMissing(db, "users", "bio", "TEXT NOT NULL DEFAULT ''");
  addColumnIfMissing(db, "users", "avatar", "TEXT");
  const addedSections = addColumnIfMissing(db, "users", "education", "TEXT NOT NULL DEFAULT '[]'");
  addColumnIfMissing(db, "users", "skills", "TEXT NOT NULL DEFAULT '[]'");
  addColumnIfMissing(db, "users", "interests", "TEXT NOT NULL DEFAULT '[]'");
  addColumnIfMissing(db, "users", "social_links", "TEXT NOT NULL DEFAULT '[]'");
  seed(db);
  migrateAuth(db);
  repairSharedAvatars(db);
  if (addedProfile) backfillProfiles(db);
  if (addedSections) backfillSections(db);
  migrateDedicatedTables(db);
}

/** Dedicated tables for each user type (Platform Admin, HR Admin, Trainer, Learner) and Courses */
function migrateDedicatedTables(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS platform_admins (
      email           TEXT PRIMARY KEY REFERENCES users(email) ON DELETE CASCADE,
      full_name       TEXT NOT NULL,
      phone           TEXT NOT NULL DEFAULT '',
      date_of_birth   TEXT NOT NULL DEFAULT '',
      location        TEXT NOT NULL DEFAULT '',
      gender          TEXT NOT NULL DEFAULT '',
      bio             TEXT NOT NULL DEFAULT '',
      avatar          TEXT,
      super_admin     INTEGER NOT NULL DEFAULT 1,
      security_level  TEXT NOT NULL DEFAULT 'Level 5 (Full Access)',
      education       TEXT NOT NULL DEFAULT '[]',
      skills          TEXT NOT NULL DEFAULT '[]',
      interests       TEXT NOT NULL DEFAULT '[]',
      social_links    TEXT NOT NULL DEFAULT '[]',
      created_at      TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS hr_admins (
      email           TEXT PRIMARY KEY REFERENCES users(email) ON DELETE CASCADE,
      full_name       TEXT NOT NULL,
      tenant          TEXT NOT NULL,
      department      TEXT NOT NULL DEFAULT 'Human Resources',
      phone           TEXT NOT NULL DEFAULT '',
      date_of_birth   TEXT NOT NULL DEFAULT '',
      location        TEXT NOT NULL DEFAULT '',
      gender          TEXT NOT NULL DEFAULT '',
      bio             TEXT NOT NULL DEFAULT '',
      avatar          TEXT,
      employee_id     TEXT,
      education       TEXT NOT NULL DEFAULT '[]',
      skills          TEXT NOT NULL DEFAULT '[]',
      interests       TEXT NOT NULL DEFAULT '[]',
      social_links    TEXT NOT NULL DEFAULT '[]',
      created_at      TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS hr_admins_tenant ON hr_admins (tenant);

    CREATE TABLE IF NOT EXISTS trainers (
      email           TEXT PRIMARY KEY REFERENCES users(email) ON DELETE CASCADE,
      full_name       TEXT NOT NULL,
      tenant          TEXT,
      department      TEXT NOT NULL DEFAULT 'Training & Development',
      title           TEXT NOT NULL DEFAULT 'Lead Instructor',
      phone           TEXT NOT NULL DEFAULT '',
      date_of_birth   TEXT NOT NULL DEFAULT '',
      location        TEXT NOT NULL DEFAULT '',
      gender          TEXT NOT NULL DEFAULT '',
      bio             TEXT NOT NULL DEFAULT '',
      avatar          TEXT,
      specialization  TEXT NOT NULL DEFAULT 'General',
      rating          REAL NOT NULL DEFAULT 4.8,
      courses_count   INTEGER NOT NULL DEFAULT 0,
      learners_count  TEXT NOT NULL DEFAULT '0',
      education       TEXT NOT NULL DEFAULT '[]',
      skills          TEXT NOT NULL DEFAULT '[]',
      interests       TEXT NOT NULL DEFAULT '[]',
      social_links    TEXT NOT NULL DEFAULT '[]',
      created_at      TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS trainers_tenant ON trainers (tenant);

    CREATE TABLE IF NOT EXISTS learners (
      email               TEXT PRIMARY KEY REFERENCES users(email) ON DELETE CASCADE,
      full_name           TEXT NOT NULL,
      tenant              TEXT,
      department          TEXT,
      phone               TEXT NOT NULL DEFAULT '',
      date_of_birth       TEXT NOT NULL DEFAULT '',
      location            TEXT NOT NULL DEFAULT '',
      gender              TEXT NOT NULL DEFAULT '',
      bio                 TEXT NOT NULL DEFAULT '',
      avatar              TEXT,
      enrolled_courses    INTEGER NOT NULL DEFAULT 0,
      completed_courses   INTEGER NOT NULL DEFAULT 0,
      learning_points     INTEGER NOT NULL DEFAULT 0,
      education           TEXT NOT NULL DEFAULT '[]',
      skills              TEXT NOT NULL DEFAULT '[]',
      interests           TEXT NOT NULL DEFAULT '[]',
      social_links        TEXT NOT NULL DEFAULT '[]',
      created_at          TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at          TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS learners_tenant ON learners (tenant);

    CREATE TABLE IF NOT EXISTS courses (
      id                  TEXT PRIMARY KEY,
      title               TEXT NOT NULL,
      subtitle            TEXT NOT NULL DEFAULT '',
      summary             TEXT NOT NULL DEFAULT '',
      category            TEXT NOT NULL DEFAULT 'General',
      level               TEXT NOT NULL DEFAULT 'Beginner',
      duration_label      TEXT NOT NULL DEFAULT '6 Hours',
      hours               REAL NOT NULL DEFAULT 6.0,
      enrolled_learners   INTEGER NOT NULL DEFAULT 0,
      rating              REAL NOT NULL DEFAULT 4.8,
      reviews_count       INTEGER NOT NULL DEFAULT 0,
      instructor_email    TEXT,
      instructor_name     TEXT NOT NULL DEFAULT '',
      tenant              TEXT NOT NULL DEFAULT 'Acme Corp',
      cover               TEXT NOT NULL DEFAULT 'webdev',
      about               TEXT NOT NULL DEFAULT '',
      learn               TEXT NOT NULL DEFAULT '[]',
      requirements        TEXT NOT NULL DEFAULT '[]',
      modules             TEXT NOT NULL DEFAULT '[]',
      resources           TEXT NOT NULL DEFAULT '[]',
      recommended         INTEGER NOT NULL DEFAULT 0,
      status              TEXT NOT NULL DEFAULT 'Published',
      created_at          TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at          TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS courses_tenant ON courses (tenant);
    CREATE INDEX IF NOT EXISTS courses_category ON courses (category);
    CREATE INDEX IF NOT EXISTS courses_instructor ON courses (instructor_email);
  `);

  addColumnIfMissing(db, "courses", "thumbnail_file_id", "TEXT");
  addColumnIfMissing(db, "courses", "promo_video", "TEXT");

  syncAllUsersToDedicated(db);
}

function syncAllUsersToDedicated(db: DatabaseSync) {
  try {
    const users = db.prepare("SELECT email FROM users").all() as { email: string }[];
    for (const u of users) {
      syncUserToDedicatedTable(db, u.email);
    }
  } catch {}
}

export function syncUserToDedicatedTable(db: DatabaseSync, email: string) {
  const u = db.prepare("SELECT * FROM users WHERE email = ?").get(email) as Record<string, unknown> | undefined;
  if (!u) return;
  const role = String(u.role);
  if (role === "platform_admin") {
    db.prepare(`
      INSERT INTO platform_admins 
      (email, full_name, phone, date_of_birth, location, gender, bio, avatar, education, skills, interests, social_links, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(email) DO UPDATE SET
        full_name = excluded.full_name,
        phone = excluded.phone,
        date_of_birth = excluded.date_of_birth,
        location = excluded.location,
        gender = excluded.gender,
        bio = excluded.bio,
        avatar = excluded.avatar,
        education = excluded.education,
        skills = excluded.skills,
        interests = excluded.interests,
        social_links = excluded.social_links,
        updated_at = datetime('now')
    `).run(
      u.email, u.full_name, u.phone || "", u.date_of_birth || "", u.location || "",
      u.gender || "", u.bio || "", u.avatar || null,
      u.education || "[]", u.skills || "[]", u.interests || "[]", u.social_links || "[]"
    );
  } else if (role === "org_admin") {
    db.prepare(`
      INSERT INTO hr_admins 
      (email, full_name, tenant, department, phone, date_of_birth, location, gender, bio, avatar, education, skills, interests, social_links, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(email) DO UPDATE SET
        full_name = excluded.full_name,
        tenant = excluded.tenant,
        department = excluded.department,
        phone = excluded.phone,
        date_of_birth = excluded.date_of_birth,
        location = excluded.location,
        gender = excluded.gender,
        bio = excluded.bio,
        avatar = excluded.avatar,
        education = excluded.education,
        skills = excluded.skills,
        interests = excluded.interests,
        social_links = excluded.social_links,
        updated_at = datetime('now')
    `).run(
      u.email, u.full_name, u.tenant || "Acme Corp", u.department || "Human Resources",
      u.phone || "", u.date_of_birth || "", u.location || "",
      u.gender || "", u.bio || "", u.avatar || null,
      u.education || "[]", u.skills || "[]", u.interests || "[]", u.social_links || "[]"
    );
  } else if (role === "trainer") {
    db.prepare(`
      INSERT INTO trainers 
      (email, full_name, tenant, department, phone, date_of_birth, location, gender, bio, avatar, education, skills, interests, social_links, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(email) DO UPDATE SET
        full_name = excluded.full_name,
        tenant = excluded.tenant,
        department = excluded.department,
        phone = excluded.phone,
        date_of_birth = excluded.date_of_birth,
        location = excluded.location,
        gender = excluded.gender,
        bio = excluded.bio,
        avatar = excluded.avatar,
        education = excluded.education,
        skills = excluded.skills,
        interests = excluded.interests,
        social_links = excluded.social_links,
        updated_at = datetime('now')
    `).run(
      u.email, u.full_name, u.tenant || "Acme Corp", u.department || "Data Science Academy",
      u.phone || "", u.date_of_birth || "", u.location || "",
      u.gender || "", u.bio || "", u.avatar || null,
      u.education || "[]", u.skills || "[]", u.interests || "[]", u.social_links || "[]"
    );
    try {
      db.prepare("UPDATE courses SET instructor_name = ? WHERE instructor_email = ?").run(u.full_name, u.email);
    } catch {}
  } else if (role === "learner") {
    db.prepare(`
      INSERT INTO learners 
      (email, full_name, tenant, department, phone, date_of_birth, location, gender, bio, avatar, education, skills, interests, social_links, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(email) DO UPDATE SET
        full_name = excluded.full_name,
        tenant = excluded.tenant,
        department = excluded.department,
        phone = excluded.phone,
        date_of_birth = excluded.date_of_birth,
        location = excluded.location,
        gender = excluded.gender,
        bio = excluded.bio,
        avatar = excluded.avatar,
        education = excluded.education,
        skills = excluded.skills,
        interests = excluded.interests,
        social_links = excluded.social_links,
        updated_at = datetime('now')
    `).run(
      u.email, u.full_name, u.tenant || "Acme Corp", u.department || "Engineering",
      u.phone || "", u.date_of_birth || "", u.location || "",
      u.gender || "", u.bio || "", u.avatar || null,
      u.education || "[]", u.skills || "[]", u.interests || "[]", u.social_links || "[]"
    );
  }
}

/** Server-side sessions, failed sign-in tracking and one-time password reset links. */
function migrateAuth(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS auth_sessions (
      sid         TEXT PRIMARY KEY,
      email       TEXT NOT NULL,
      role        TEXT NOT NULL,
      created_ms  INTEGER NOT NULL,
      expires_ms  INTEGER NOT NULL,
      revoked     INTEGER NOT NULL DEFAULT 0,
      ip          TEXT NOT NULL DEFAULT '',
      user_agent  TEXT NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS auth_sessions_email ON auth_sessions (email);
    CREATE TABLE IF NOT EXISTS auth_attempts (
      key           TEXT PRIMARY KEY,
      failures      INTEGER NOT NULL,
      first_ms      INTEGER NOT NULL,
      locked_until  INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS auth_reset_tokens (
      token_hash  TEXT PRIMARY KEY,
      email       TEXT NOT NULL,
      expires_ms  INTEGER NOT NULL,
      used        INTEGER NOT NULL DEFAULT 0
    );
  `);
  // a password set by an admin for someone else is temporary: it must be changed at first sign-in
  addColumnIfMissing(db, "auth_credentials", "temporary", "INTEGER NOT NULL DEFAULT 0");
  // housekeeping: drop long-expired rows
  const now = Date.now();
  db.prepare("DELETE FROM auth_sessions WHERE expires_ms < ?").run(now - 7 * 86_400_000);
  db.prepare("DELETE FROM auth_reset_tokens WHERE expires_ms < ?").run(now - 86_400_000);
}

/**
 * One-time repair: saving a profile photo used to copy it onto every account. A photo shared by
 * several accounts cannot be traced back to its owner, so those accounts go back to their default
 * and the owner uploads it again.
 */
function repairSharedAvatars(db: DatabaseSync) {
  db.exec("CREATE TABLE IF NOT EXISTS app_migrations (name TEXT PRIMARY KEY)");
  const done = db.prepare("SELECT 1 FROM app_migrations WHERE name = ?").get("unshare-avatars");
  if (done) return;
  db.exec(`
    UPDATE users SET avatar = NULL
    WHERE avatar IN (SELECT avatar FROM users WHERE avatar IS NOT NULL AND avatar != '' GROUP BY avatar HAVING COUNT(*) > 1)
  `);
  db.prepare("INSERT INTO app_migrations (name) VALUES (?)").run("unshare-avatars");
}

function addColumnIfMissing(db: DatabaseSync, table: string, column: string, definition: string): boolean {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (columns.some((c) => c.name === column)) return false;
  db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  return true;
}

function backfillProfiles(db: DatabaseSync) {
  const update = db.prepare("UPDATE users SET gender = ?, bio = ? WHERE email = ? AND gender = '' AND bio = ''");
  for (const user of Object.values(demoUsers)) update.run(roleProfiles[user.role].gender, roleProfiles[user.role].bio, user.email);
}

function toEducation(label: string, value: string) {
  const [institution, years = ""] = value.split(" · ");
  const range = years.match(/(\d{4})\s*[–-]\s*(\d{4}|Present)/);
  const single = years.match(/\d{4}/);
  return {
    degree: label,
    institution: institution.trim(),
    startYear: range ? range[1] : "",
    endYear: range ? (range[2] === "Present" ? "" : range[2]) : single ? single[0] : "",
  };
}

function backfillSections(db: DatabaseSync) {
  const update = db.prepare("UPDATE users SET education = ?, skills = ?, interests = ?, social_links = ? WHERE email = ?");
  for (const user of Object.values(demoUsers)) {
    const p = roleProfiles[user.role];
    update.run(
      JSON.stringify(p.education.map((e) => toEducation(e.label, e.value))),
      JSON.stringify(p.skills),
      JSON.stringify(p.interests),
      JSON.stringify(p.socialLinks.map((l) => ({ platform: l.label, url: l.value }))),
      user.email,
    );
  }
}

const privacyDefaults: Record<Role, { showProfile: boolean; marketing: boolean; twoFactor: boolean }> = {
  learner: { showProfile: true, marketing: false, twoFactor: false },
  trainer: { showProfile: true, marketing: false, twoFactor: false },
  org_admin: { showProfile: true, marketing: true, twoFactor: false },
  platform_admin: { showProfile: false, marketing: true, twoFactor: true },
};

function seed(db: DatabaseSync) {
  const insertUser = db.prepare(`
    INSERT OR IGNORE INTO users (email, role, full_name, phone, date_of_birth, location, tenant, department, member_since)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertSettings = db.prepare(`
    INSERT OR IGNORE INTO account_settings (email, show_profile, marketing_emails, two_factor) VALUES (?, ?, ?, ?)
  `);
  for (const user of Object.values(demoUsers)) {
    insertUser.run(
      user.email,
      user.role,
      user.name,
      user.phone,
      roleProfiles[user.role].dateOfBirth,
      user.location,
      user.tenant,
      user.department,
      user.memberSince,
    );
    const d = privacyDefaults[user.role];
    insertSettings.run(user.email, d.showProfile ? 1 : 0, d.marketing ? 1 : 0, d.twoFactor ? 1 : 0);
  }
}

export function getDb(): DatabaseSync {
  const current = globalForDb.proshikhonDb as { isAlive?: boolean } | undefined;
  if (current && current.isAlive === false) globalForDb.proshikhonDb = undefined; // PostgreSQL went away: reconnect
  if (!globalForDb.proshikhonDb) {
    globalForDb.proshikhonDb = open();
  } else if (globalForDb.proshikhonSchema !== SCHEMA_VERSION) {
    migrate(globalForDb.proshikhonDb);
  }
  globalForDb.proshikhonSchema = SCHEMA_VERSION;
  return globalForDb.proshikhonDb;
}
