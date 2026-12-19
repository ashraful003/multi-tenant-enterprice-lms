import "server-only";
import { getDb } from "./db";
import { PLATFORM_SEEDS, type PlatformCollection } from "./platformSeeds";
import { demoUsers } from "@/lib/session";
import type { UserProfile } from "@/lib/profile";
import { linksOf, pushLinked, refreshLinked } from "./sharedData";

// Generic record store for the Platform Admin screens. Every collection lives in
// `platform_store` (one row per record, ordered by `sort`) and is seeded from
// `PLATFORM_SEEDS` the first time it is read. Organization Admin collections (`org.*`) are
// stored once per organization: pass the organization as `scope` so tenants never share records.

export interface StoredRecord {
  id: string;
  sort: number;
  data: unknown;
}

let tablesReady = false;

function ensureTables() {
  if (tablesReady) return;
  getDb().exec(`
    CREATE TABLE IF NOT EXISTS platform_store (
      collection  TEXT NOT NULL,
      id          TEXT NOT NULL,
      sort        REAL NOT NULL,
      data        TEXT NOT NULL,
      updated_ms  INTEGER NOT NULL,
      PRIMARY KEY (collection, id)
    );
    CREATE INDEX IF NOT EXISTS platform_store_order ON platform_store (collection, sort);
    CREATE TABLE IF NOT EXISTS platform_store_meta (
      collection  TEXT PRIMARY KEY,
      seeded_ms   INTEGER NOT NULL
    );
  `);
  tablesReady = true;
}

export function isPlatformCollection(name: string): name is PlatformCollection {
  return Object.prototype.hasOwnProperty.call(PLATFORM_SEEDS, name);
}

function recordId(item: unknown, index: number): string {
  const id = (item as { id?: unknown } | null)?.id;
  return id === undefined || id === null ? `idx-${index}` : String(id);
}

/** Row key in the table: the collection name, plus "@organization" for a per-organization collection. */
const storageKey = (collection: PlatformCollection, scope?: string) => (scope ? `${collection}@${scope}` : collection);

/** Before org collections were per organization they held the demo organization's data. */
const LEGACY_SCOPE_OWNER = demoUsers.org_admin.tenant;

function seed(collection: PlatformCollection, scope?: string) {
  const key = storageKey(collection, scope);
  const db = getDb();
  const items = PLATFORM_SEEDS[collection]();
  const now = Date.now();
  const insert = db.prepare(
    `INSERT OR REPLACE INTO platform_store (collection, id, sort, data, updated_ms) VALUES (?, ?, ?, ?, ?)`,
  );
  db.exec("BEGIN");
  try {
    db.prepare(`DELETE FROM platform_store WHERE collection = ?`).run(key);
    items.forEach((item, i) => insert.run(key, recordId(item, i), i * 1000, JSON.stringify(item), now));
    db.prepare(`INSERT OR REPLACE INTO platform_store_meta (collection, seeded_ms) VALUES (?, ?)`).run(key, now);
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

function ensureSeeded(collection: PlatformCollection, scope?: string) {
  ensureTables();
  const db = getDb();
  const key = storageKey(collection, scope);
  if (db.prepare(`SELECT seeded_ms FROM platform_store_meta WHERE collection = ?`).get(key)) return;
  // one-time move of the old shared records to the organization they were made for
  if (scope && scope === LEGACY_SCOPE_OWNER && db.prepare(`SELECT seeded_ms FROM platform_store_meta WHERE collection = ?`).get(collection)) {
    db.exec("BEGIN");
    try {
      db.prepare(`UPDATE platform_store SET collection = ? WHERE collection = ?`).run(key, collection);
      db.prepare(`UPDATE platform_store_meta SET collection = ? WHERE collection = ?`).run(key, collection);
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
    return;
  }
  seed(collection, scope);
}

export function listRecords(collection: PlatformCollection, scope?: string): StoredRecord[] {
  ensureSeeded(collection, scope);
  if (collection === "users.list" || collection === "org.employees" || collection === "org.trainers") {
    syncAllUsersToPlatformStores();
  }
  // records owned by another role (trainer courses, platform branding, …) are brought up to date first
  refreshLinked(collection, scope);
  const rows = getDb()
    .prepare(`SELECT id, sort, data FROM platform_store WHERE collection = ? ORDER BY sort ASC, id ASC`)
    .all(storageKey(collection, scope)) as { id: string; sort: number; data: string }[];
  const out: StoredRecord[] = [];
  for (const r of rows) {
    try {
      out.push({ id: r.id, sort: r.sort, data: JSON.parse(r.data) });
    } catch {
      // skip corrupt rows
    }
  }
  return out;
}

export function applyChanges(
  collection: PlatformCollection,
  upserts: StoredRecord[],
  deletes: string[],
  scope?: string,
): { upserted: number; deleted: number } {
  ensureSeeded(collection, scope);
  const key = storageKey(collection, scope);
  const db = getDb();
  const now = Date.now();
  const put = db.prepare(
    `INSERT INTO platform_store (collection, id, sort, data, updated_ms) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (collection, id) DO UPDATE SET sort = excluded.sort, data = excluded.data, updated_ms = excluded.updated_ms`,
  );
  const del = db.prepare(`DELETE FROM platform_store WHERE collection = ? AND id = ?`);
  const deletedLinks = linksOf(collection, scope, deletes);
  db.exec("BEGIN");
  try {
    for (const u of upserts) put.run(key, String(u.id), Number(u.sort) || 0, JSON.stringify(u.data), now);
    for (const id of deletes) del.run(key, String(id));
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
  // share the change with the other roles that see the same data
  pushLinked(collection, scope, upserts, deletedLinks);
  return { upserted: upserts.length, deleted: deletes.length };
}

/** Throw away local changes and restore the seed data. */
export function resetCollection(collection: PlatformCollection, scope?: string) {
  ensureTables();
  seed(collection, scope);
}

/** Syncs a single user profile update to all related collections and stores across roles. */
export function syncProfileToPlatformStore(profile: UserProfile, previousName?: string) {
  ensureTables();
  const db = getDb();
  const now = Date.now();
  const email = profile.email.toLowerCase();
  const prevName = previousName || profile.fullName;
  const newName = profile.fullName;
  const newAvatar = profile.avatarUrl;
  const newTenant = profile.tenant || "Acme Corp";
  const newDept = profile.department || "General";
  const initials =
    newName
      .split(" ")
      .map((s) => s[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "U";

  // 1. Sync users.list (Platform Admin User Overview Screen)
  ensureSeeded("users.list");
  const userListRows = db
    .prepare("SELECT id, sort, data FROM platform_store WHERE collection = 'users.list'")
    .all() as { id: string; sort: number; data: string }[];

  let foundInUserList = false;
  for (const r of userListRows) {
    try {
      const u = JSON.parse(r.data) as Record<string, unknown>;
      if (typeof u.email === "string" && u.email.toLowerCase() === email) {
        foundInUserList = true;
        u.name = newName;
        u.initials = initials;
        if (newAvatar !== undefined) u.avatarUrl = newAvatar;
        if (profile.tenant) u.organization = profile.tenant;
        db.prepare(
          "UPDATE platform_store SET data = ?, updated_ms = ? WHERE collection = 'users.list' AND id = ?",
        ).run(JSON.stringify(u), now, r.id);
      }
    } catch {}
  }

  if (!foundInUserList) {
    const roleLabel =
      profile.role === "platform_admin"
        ? "Org Admin"
        : profile.role === "org_admin"
        ? "Org Admin"
        : profile.role === "trainer"
        ? "Instructor"
        : "Learner";

    const newUserItem = {
      id: `usr-${email.replace(/[^a-z0-9]/g, "-")}`,
      initials,
      avatarBg: "bg-blue-100 text-blue-700",
      avatarUrl: newAvatar,
      name: newName,
      email: profile.email,
      role: roleLabel,
      organization: newTenant,
      status: "Active",
      lastActive: "Just now",
      coursesActivity:
        profile.role === "trainer"
          ? "5 courses"
          : profile.role === "learner"
          ? "4 courses"
          : "12 courses",
      joinedDate: profile.memberSince || "Jan 15, 2024",
    };
    db.prepare(
      "INSERT OR REPLACE INTO platform_store (collection, id, sort, data, updated_ms) VALUES (?, ?, ?, ?, ?)",
    ).run("users.list", newUserItem.id, 0, JSON.stringify(newUserItem), now);
  }

  // 2. Sync org.employees for HR Admin (Learner / Employee / Org Admin)
  const employeeKeys = [
    `org.employees@${newTenant}`,
    "org.employees@Acme Corp",
    "org.employees",
  ];
  for (const colKey of Array.from(new Set(employeeKeys))) {
    const empRows = db
      .prepare("SELECT id, sort, data FROM platform_store WHERE collection = ?")
      .all(colKey) as { id: string; sort: number; data: string }[];

    if (empRows.length > 0) {
      let foundEmp = false;
      for (const r of empRows) {
        try {
          const emp = JSON.parse(r.data) as Record<string, unknown>;
          if (typeof emp.email === "string" && emp.email.toLowerCase() === email) {
            foundEmp = true;
            emp.name = newName;
            if (profile.department) emp.department = profile.department;
            emp.avatarUrl = newAvatar;
            db.prepare(
              "UPDATE platform_store SET data = ?, updated_ms = ? WHERE collection = ? AND id = ?",
            ).run(JSON.stringify(emp), now, colKey, r.id);
          }
        } catch {}
      }
      if (!foundEmp && (profile.role === "learner" || profile.role === "org_admin")) {
        const newEmp = {
          id: `emp-${email.replace(/[^a-z0-9]/g, "-")}`,
          employeeId: `EMP-${Math.floor(1000 + Math.random() * 9000)}`,
          name: newName,
          email: profile.email,
          department: newDept,
          role: profile.role === "org_admin" ? "HR Admin" : "Employee",
          learningPlans: 3,
          status: "Active",
          lastActiveAt: now,
          lastActivity: "Updated profile",
          joinedAt: now - 30 * 86400000,
          onboarding: "Completed",
          avatarUrl: newAvatar,
        };
        db.prepare(
          "INSERT OR REPLACE INTO platform_store (collection, id, sort, data, updated_ms) VALUES (?, ?, ?, ?, ?)",
        ).run(colKey, newEmp.id, 0, JSON.stringify(newEmp), now);
      }
    }
  }

  // 3. Sync org.trainers for HR Admin (Trainer)
  const trainerKeys = [
    `org.trainers@${newTenant}`,
    "org.trainers@Acme Corp",
    "org.trainers",
  ];
  for (const colKey of Array.from(new Set(trainerKeys))) {
    const trRows = db
      .prepare("SELECT id, sort, data FROM platform_store WHERE collection = ?")
      .all(colKey) as { id: string; sort: number; data: string }[];

    if (trRows.length > 0) {
      let foundTr = false;
      for (const r of trRows) {
        try {
          const tr = JSON.parse(r.data) as Record<string, unknown>;
          if (typeof tr.email === "string" && tr.email.toLowerCase() === email) {
            foundTr = true;
            tr.name = newName;
            tr.avatarUrl = newAvatar;
            if (profile.bio) tr.bio = profile.bio;
            if (profile.department) tr.department = profile.department;
            if (profile.skills && profile.skills.length) {
              tr.expertise = profile.skills.map((s) => s.name);
            }
            db.prepare(
              "UPDATE platform_store SET data = ?, updated_ms = ? WHERE collection = ? AND id = ?",
            ).run(JSON.stringify(tr), now, colKey, r.id);
          }
        } catch {}
      }
      if (!foundTr && profile.role === "trainer") {
        const newTr = {
          id: `tr-${email.replace(/[^a-z0-9]/g, "-")}`,
          name: newName,
          title: "Senior Trainer & Instructor",
          type: "Internal",
          expertise: profile.skills?.map((s) => s.name) || ["Data Science", "Machine Learning"],
          assignedCourses: 5,
          rating: 4.8,
          score: 95,
          status: "Active",
          avatarUrl: newAvatar,
          email: profile.email,
          bio: profile.bio || "Senior Trainer and Expert",
          department: newDept,
          courses: ["Introduction to Machine Learning", "Python Fundamentals"],
          hoursTaught: 120,
          prevRating: 4.8,
          prevStatus: "Active",
          createdAt: now - 60 * 86400000,
        };
        db.prepare(
          "INSERT OR REPLACE INTO platform_store (collection, id, sort, data, updated_ms) VALUES (?, ?, ?, ?, ?)",
        ).run(colKey, newTr.id, 0, JSON.stringify(newTr), now);
      }
    }
  }

  // 4. Sync org.courses instructor names when a trainer updates name
  if (profile.role === "trainer") {
    const courseKeys = [
      `org.courses@${newTenant}`,
      "org.courses@Acme Corp",
      "org.courses",
    ];
    for (const colKey of Array.from(new Set(courseKeys))) {
      const cRows = db
        .prepare("SELECT id, sort, data FROM platform_store WHERE collection = ?")
        .all(colKey) as { id: string; sort: number; data: string }[];
      for (const r of cRows) {
        try {
          const c = JSON.parse(r.data) as Record<string, unknown>;
          if (
            typeof c.instructor === "string" &&
            (c.instructor === prevName ||
              c.instructor === "Dr. Ahmad Rahman" ||
              c.instructor === newName)
          ) {
            c.instructor = newName;
            db.prepare(
              "UPDATE platform_store SET data = ?, updated_ms = ? WHERE collection = ? AND id = ?",
            ).run(JSON.stringify(c), now, colKey, r.id);
          }
        } catch {}
      }
    }
  }

  // 5. Sync organizations.members (Platform Admin Org detail view)
  const memberRows = db
    .prepare("SELECT id, sort, data FROM platform_store WHERE collection = 'organizations.members'")
    .all() as { id: string; sort: number; data: string }[];
  for (const r of memberRows) {
    try {
      const m = JSON.parse(r.data) as Record<string, unknown>;
      if (typeof m.email === "string" && m.email.toLowerCase() === email) {
        m.name = newName;
        m.avatarUrl = newAvatar;
        db.prepare(
          "UPDATE platform_store SET data = ?, updated_ms = ? WHERE collection = 'organizations.members' AND id = ?",
        ).run(JSON.stringify(m), now, r.id);
      }
    } catch {}
  }

  // 6. Sync trainer_docs in SQLite (Trainer Studio)
  if (profile.role === "learner") {
    const learnerRows = db
      .prepare("SELECT email, kind, id, position, data FROM trainer_docs WHERE kind = 'learners'")
      .all() as { email: string; kind: string; id: string; position: number; data: string }[];
    let foundInTrainerDocs = false;
    for (const r of learnerRows) {
      try {
        const item = JSON.parse(r.data) as Record<string, unknown>;
        if (typeof item.email === "string" && item.email.toLowerCase() === email) {
          foundInTrainerDocs = true;
          item.name = newName;
          db.prepare(
            "UPDATE trainer_docs SET data = ? WHERE email = ? AND kind = 'learners' AND id = ?",
          ).run(JSON.stringify(item), r.email, r.id);
        }
      } catch {}
    }
    if (!foundInTrainerDocs) {
      const trainerEmail = "ahmad.rahman@example.com";
      const newLearnerItem = {
        id: `lr-${email.replace(/[^a-z0-9]/g, "-")}`,
        name: newName,
        email: profile.email,
        courseId: "web-dev-bootcamp",
        progress: 65,
        lastActive: new Date().toISOString(),
        status: "Active",
      };
      db.prepare(
        "INSERT OR REPLACE INTO trainer_docs (email, kind, id, position, data) VALUES (?, 'learners', ?, 0, ?)",
      ).run(trainerEmail, newLearnerItem.id, JSON.stringify(newLearnerItem));
    }
  }
}

let syncAllInProgress = false;

/** Bootstraps and ensures all registered SQLite users exist across platform store collections. */
export function syncAllUsersToPlatformStores() {
  if (syncAllInProgress) return;
  syncAllInProgress = true;
  try {
    ensureTables();
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT email, role, full_name, phone, date_of_birth, gender, location, bio, avatar, member_since, tenant, department, education, skills, interests, social_links
         FROM users`,
      )
      .all() as Record<string, unknown>[];

    for (const row of rows) {
      try {
        const userProfile: UserProfile = {
          email: String(row.email),
          role: String(row.role),
          fullName: String(row.full_name),
          phone: String(row.phone || ""),
          dateOfBirth: String(row.date_of_birth || ""),
          gender: String(row.gender || ""),
          location: String(row.location || ""),
          bio: String(row.bio || ""),
          avatarUrl: row.avatar ? String(row.avatar) : null,
          memberSince: String(row.member_since || ""),
          tenant: row.tenant ? String(row.tenant) : null,
          department: row.department ? String(row.department) : null,
          education: JSON.parse(String(row.education || "[]")),
          skills: JSON.parse(String(row.skills || "[]")),
          interests: JSON.parse(String(row.interests || "[]")),
          socialLinks: JSON.parse(String(row.social_links || "[]")),
        };
        syncProfileToPlatformStore(userProfile);
      } catch {}
    }
  } finally {
    syncAllInProgress = false;
  }
}
