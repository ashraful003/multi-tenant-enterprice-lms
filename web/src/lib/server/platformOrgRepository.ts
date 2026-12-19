import "server-only";
import { getDb } from "./db";
import type {
  DirectoryOrganization,
  TenantActivityItem,
  TenantRequestItem,
} from "@/components/platform-admin/PlatformOrganizationsScreen";

export const SCOPE = "platform";
export const COL_ORGS = "organizations";
export const COL_ACTIVITIES = "activities";
export const COL_REQUESTS = "requests";
export const COL_DRAFTS = "drafts";
export const COL_BRANDING = "tenant_branding";

const defaultOrganizations: DirectoryOrganization[] = [
  {
    id: "1",
    code: "AC",
    name: "Acme Corp",
    admin: "Sarah Khan",
    adminEmail: "sarah.khan@acmecorp.com",
    domain: "acmecorp.proshikhon.com",
    industry: "Technology",
    plan: "Enterprise",
    activeLearners: 860,
    seatsUsed: 860,
    seatsTotal: 1000,
    seatPercent: 86,
    status: "Active",
    renewalDate: "Jun 14, 2025",
    renewalSortKey: "2025-06-14",
    addedSortOrder: 1,
  },
  {
    id: "2",
    code: "GT",
    name: "GlobalTech",
    admin: "Rahul Mehta",
    adminEmail: "rahul.mehta@globaltech.io",
    domain: "globaltech.proshikhon.com",
    industry: "Technology",
    plan: "Business",
    activeLearners: 650,
    seatsUsed: 650,
    seatsTotal: 1000,
    seatPercent: 65,
    status: "Active",
    renewalDate: "Jun 10, 2025",
    renewalSortKey: "2025-06-10",
    addedSortOrder: 2,
  },
  {
    id: "3",
    code: "IS",
    name: "InnovateSoft",
    admin: "Amina Rahman",
    adminEmail: "amina@innovatesoft.com",
    domain: "innovatesoft.proshikhon.com",
    industry: "Technology",
    plan: "Business",
    activeLearners: 420,
    seatsUsed: 420,
    seatsTotal: 500,
    seatPercent: 84,
    status: "Pending",
    renewalDate: "Jul 22, 2025",
    renewalSortKey: "2025-07-22",
    addedSortOrder: 3,
  },
  {
    id: "4",
    code: "BL",
    name: "BrightLearn",
    admin: "Daniel Kim",
    adminEmail: "daniel.kim@brightlearn.edu",
    domain: "brightlearn.proshikhon.com",
    industry: "Education",
    plan: "Growth",
    activeLearners: 310,
    seatsUsed: 310,
    seatsTotal: 500,
    seatPercent: 62,
    status: "Active",
    renewalDate: "May 28, 2025",
    renewalSortKey: "2025-05-28",
    addedSortOrder: 4,
  },
  {
    id: "5",
    code: "NS",
    name: "NextStep Ltd.",
    admin: "Fatima Noor",
    adminEmail: "fatima.noor@nextstep.co",
    domain: "nextstep.proshikhon.com",
    industry: "Education",
    plan: "Growth",
    activeLearners: 280,
    seatsUsed: 280,
    seatsTotal: 500,
    seatPercent: 56,
    status: "Trial",
    renewalDate: "Aug 15, 2025",
    renewalSortKey: "2025-08-15",
    addedSortOrder: 5,
  },
  {
    id: "6",
    code: "AM",
    name: "Apex Manufacturing",
    admin: "James Wilson",
    adminEmail: "j.wilson@apexmfg.com",
    domain: "apexmfg.proshikhon.com",
    industry: "Manufacturing",
    plan: "Enterprise",
    activeLearners: 520,
    seatsUsed: 520,
    seatsTotal: 1000,
    seatPercent: 52,
    status: "Suspended",
    renewalDate: "Jun 30, 2025",
    renewalSortKey: "2025-06-30",
    addedSortOrder: 6,
  },
  {
    id: "7",
    code: "CW",
    name: "CareWell Health",
    admin: "Dr. Maria Ali",
    adminEmail: "maria.ali@carewell.org",
    domain: "carewell.proshikhon.com",
    industry: "Healthcare",
    plan: "Business",
    activeLearners: 360,
    seatsUsed: 360,
    seatsTotal: 500,
    seatPercent: 72,
    status: "Active",
    renewalDate: "Jul 08, 2025",
    renewalSortKey: "2025-07-08",
    addedSortOrder: 7,
  },
  {
    id: "8",
    code: "NG",
    name: "NovaGen Solutions",
    admin: "Liam Carter",
    adminEmail: "liam.carter@novagen.com",
    domain: "novagen.proshikhon.com",
    industry: "Technology",
    plan: "Growth",
    activeLearners: 410,
    seatsUsed: 410,
    seatsTotal: 500,
    seatPercent: 82,
    status: "Active",
    renewalDate: "Jun 12, 2025",
    renewalSortKey: "2025-06-12",
    addedSortOrder: 8,
  },
  {
    id: "9",
    code: "ED",
    name: "EduBridge",
    admin: "Sana Malik",
    adminEmail: "sana.malik@edubridge.org",
    domain: "edubridge.proshikhon.com",
    industry: "Education",
    plan: "Business",
    activeLearners: 390,
    seatsUsed: 390,
    seatsTotal: 500,
    seatPercent: 78,
    status: "Active",
    renewalDate: "Jun 08, 2025",
    renewalSortKey: "2025-06-08",
    addedSortOrder: 9,
  },
  {
    id: "10",
    code: "HC",
    name: "HealthSync",
    admin: "Dr. Ahmed Rizvi",
    adminEmail: "ahmed.rizvi@healthsync.io",
    domain: "healthsync.proshikhon.com",
    industry: "Healthcare",
    plan: "Business",
    activeLearners: 290,
    seatsUsed: 290,
    seatsTotal: 500,
    seatPercent: 58,
    status: "Trial",
    renewalDate: "Jun 05, 2025",
    renewalSortKey: "2025-06-05",
    addedSortOrder: 10,
  },
  {
    id: "11",
    code: "SF",
    name: "SkillForge",
    admin: "Nina Patel",
    adminEmail: "nina.patel@skillforge.com",
    domain: "skillforge.proshikhon.com",
    industry: "Education",
    plan: "Growth",
    activeLearners: 240,
    seatsUsed: 240,
    seatsTotal: 300,
    seatPercent: 80,
    status: "Active",
    renewalDate: "May 28, 2025",
    renewalSortKey: "2025-05-28",
    addedSortOrder: 11,
  },
  {
    id: "12",
    code: "QE",
    name: "QuantumEdge AI",
    admin: "Marcus Vance",
    adminEmail: "m.vance@quantumedge.ai",
    domain: "quantumedge.proshikhon.com",
    industry: "Technology",
    plan: "Enterprise",
    activeLearners: 780,
    seatsUsed: 780,
    seatsTotal: 1000,
    seatPercent: 78,
    status: "Active",
    renewalDate: "Sep 15, 2025",
    renewalSortKey: "2025-09-15",
    addedSortOrder: 12,
  },
  {
    id: "13",
    code: "ZD",
    name: "Zenith Diagnostics",
    admin: "Elena Rostova",
    adminEmail: "elena@zenithdiag.com",
    domain: "zenithdiag.proshikhon.com",
    industry: "Healthcare",
    plan: "Business",
    activeLearners: 410,
    seatsUsed: 410,
    seatsTotal: 500,
    seatPercent: 82,
    status: "Active",
    renewalDate: "Oct 20, 2025",
    renewalSortKey: "2025-10-20",
    addedSortOrder: 13,
  },
  {
    id: "14",
    code: "SC",
    name: "SteelCraft Industries",
    admin: "Vikram Singhania",
    adminEmail: "vikram@steelcraft.co",
    domain: "steelcraft.proshikhon.com",
    industry: "Manufacturing",
    plan: "Enterprise",
    activeLearners: 890,
    seatsUsed: 890,
    seatsTotal: 1000,
    seatPercent: 89,
    status: "Active",
    renewalDate: "Nov 02, 2025",
    renewalSortKey: "2025-11-02",
    addedSortOrder: 14,
  },
  {
    id: "15",
    code: "HA",
    name: "Horizon Academy",
    admin: "Grace O'Connor",
    adminEmail: "grace@horizonacademy.edu",
    domain: "horizonacademy.proshikhon.com",
    industry: "Education",
    plan: "Growth",
    activeLearners: 220,
    seatsUsed: 220,
    seatsTotal: 300,
    seatPercent: 73,
    status: "Active",
    renewalDate: "Jul 18, 2025",
    renewalSortKey: "2025-07-18",
    addedSortOrder: 15,
  },
  {
    id: "16",
    code: "CN",
    name: "CyberShield Networks",
    admin: "David Becker",
    adminEmail: "david@cybershield.net",
    domain: "cybershield.proshikhon.com",
    industry: "Technology",
    plan: "Enterprise",
    activeLearners: 640,
    seatsUsed: 640,
    seatsTotal: 800,
    seatPercent: 80,
    status: "Active",
    renewalDate: "Aug 29, 2025",
    renewalSortKey: "2025-08-29",
    addedSortOrder: 16,
  },
  {
    id: "17",
    code: "MR",
    name: "MedLife Research",
    admin: "Sophia Tan",
    adminEmail: "stan@medliferesearch.org",
    domain: "medliferesearch.proshikhon.com",
    industry: "Healthcare",
    plan: "Business",
    activeLearners: 340,
    seatsUsed: 340,
    seatsTotal: 500,
    seatPercent: 68,
    status: "Active",
    renewalDate: "Sep 09, 2025",
    renewalSortKey: "2025-09-09",
    addedSortOrder: 17,
  },
  {
    id: "18",
    code: "PA",
    name: "Precision Auto Works",
    admin: "Carlos Santana",
    adminEmail: "carlos@precisionauto.com",
    domain: "precisionauto.proshikhon.com",
    industry: "Manufacturing",
    plan: "Growth",
    activeLearners: 190,
    seatsUsed: 190,
    seatsTotal: 300,
    seatPercent: 63,
    status: "Active",
    renewalDate: "Jun 25, 2025",
    renewalSortKey: "2025-06-25",
    addedSortOrder: 18,
  },
  {
    id: "19",
    code: "OL",
    name: "OmniLearn Global",
    admin: "Rachel Green",
    adminEmail: "rachel@omnilearn.io",
    domain: "omnilearn.proshikhon.com",
    industry: "Education",
    plan: "Enterprise",
    activeLearners: 910,
    seatsUsed: 910,
    seatsTotal: 1200,
    seatPercent: 76,
    status: "Active",
    renewalDate: "Dec 14, 2025",
    renewalSortKey: "2025-12-14",
    addedSortOrder: 19,
  },
  {
    id: "20",
    code: "DC",
    name: "DataCore Systems",
    admin: "Tariq Mansoor",
    adminEmail: "tariq@datacore.io",
    domain: "datacore.proshikhon.com",
    industry: "Technology",
    plan: "Business",
    activeLearners: 460,
    seatsUsed: 460,
    seatsTotal: 600,
    seatPercent: 77,
    status: "Active",
    renewalDate: "Oct 11, 2025",
    renewalSortKey: "2025-10-11",
    addedSortOrder: 20,
  },
  {
    id: "21",
    code: "PC",
    name: "PulseCare Clinics",
    admin: "Dr. Farzana Kabir",
    adminEmail: "farzana@pulsecare.org",
    domain: "pulsecare.proshikhon.com",
    industry: "Healthcare",
    plan: "Growth",
    activeLearners: 210,
    seatsUsed: 210,
    seatsTotal: 350,
    seatPercent: 60,
    status: "Pending",
    renewalDate: "Jul 31, 2025",
    renewalSortKey: "2025-07-31",
    addedSortOrder: 21,
  },
  {
    id: "22",
    code: "VI",
    name: "Vortex Industrial",
    admin: "Klaus Meyer",
    adminEmail: "klaus@vortexind.com",
    domain: "vortexind.proshikhon.com",
    industry: "Manufacturing",
    plan: "Enterprise",
    activeLearners: 480,
    seatsUsed: 480,
    seatsTotal: 750,
    seatPercent: 64,
    status: "Active",
    renewalDate: "Aug 04, 2025",
    renewalSortKey: "2025-08-04",
    addedSortOrder: 22,
  },
  {
    id: "23",
    code: "LE",
    name: "Lumina Edutech",
    admin: "Priya Sharma",
    adminEmail: "priya@luminaedu.com",
    domain: "luminaedu.proshikhon.com",
    industry: "Education",
    plan: "Growth",
    activeLearners: 150,
    seatsUsed: 150,
    seatsTotal: 250,
    seatPercent: 60,
    status: "Trial",
    renewalDate: "Jun 19, 2025",
    renewalSortKey: "2025-06-19",
    addedSortOrder: 23,
  },
  {
    id: "24",
    code: "CM",
    name: "CloudMatrix Labs",
    admin: "Kevin Zhang",
    adminEmail: "kevin@cloudmatrix.dev",
    domain: "cloudmatrix.proshikhon.com",
    industry: "Technology",
    plan: "Business",
    activeLearners: 380,
    seatsUsed: 380,
    seatsTotal: 500,
    seatPercent: 76,
    status: "Active",
    renewalDate: "Nov 30, 2025",
    renewalSortKey: "2025-11-30",
    addedSortOrder: 24,
  },
];

const defaultActivities: TenantActivityItem[] = [
  {
    id: "act-1",
    orgName: "Acme Corp",
    actionText: "updated seat allocation",
    meta: "2h ago",
    iconType: "user_green",
    actor: "Sarah Khan (Org Admin)",
    details: "Allocated 45 additional seats to the Cloud Engineering department (860 / 1,000 seats in use).",
  },
  {
    id: "act-2",
    orgName: "GlobalTech",
    actionText: "renewed their subscription",
    meta: "5h ago",
    iconType: "doc_blue",
    actor: "Rahul Mehta (Org Admin)",
    details: "Renewed Business annual subscription for 1,000 seats through June 10, 2025.",
  },
  {
    id: "act-3",
    orgName: "InnovateSoft",
    actionText: "submitted a new request",
    meta: "8h ago",
    iconType: "users_purple",
    actor: "Amina Rahman (Org Admin)",
    details: "Submitted custom domain and tenant branding configuration request (#REQ-2048).",
  },
  {
    id: "act-4",
    orgName: "BrightLearn",
    actionText: "updated organization settings",
    meta: "1d ago",
    iconType: "gear_orange",
    actor: "Daniel Kim (Org Admin)",
    details: "Enabled automated course completion certificates and weekly learner digest emails.",
  },
  {
    id: "act-5",
    orgName: "Apex Manufacturing",
    actionText: "account suspended",
    meta: "1d ago",
    iconType: "minus_red",
    actor: "System Billing Guard",
    details: "Tenant access suspended automatically due to overdue invoice #INV-9821. Pending access review.",
  },
];

const defaultRequests: TenantRequestItem[] = [
  {
    id: "req-1",
    orgCode: "GT",
    orgName: "GlobalTech",
    title: "Seat increase request",
    subtitle: "GlobalTech · +200 seats",
    meta: "2h ago",
    badgeLabel: "Pending",
    badgeTone: "warning",
    iconType: "users",
    description: "GlobalTech requested an additional 200 learner seats for their Q3 engineering onboarding cohort.",
    actionType: "seat_increase",
  },
  {
    id: "req-2",
    orgCode: "IS",
    orgName: "InnovateSoft",
    title: "Branding setup pending",
    subtitle: "InnovateSoft · Custom domain",
    meta: "5h ago",
    badgeLabel: "Medium",
    badgeTone: "warning",
    iconType: "palette",
    description: "InnovateSoft submitted DNS CNAME verification and custom brand palette for learn.innovatesoft.com.",
    actionType: "branding",
  },
  {
    id: "req-3",
    orgCode: "CW",
    orgName: "CareWell Health",
    title: "Plan upgrade request",
    subtitle: "CareWell Health · Business → Enterprise",
    meta: "1d ago",
    badgeLabel: "Low",
    badgeTone: "success",
    iconType: "chart",
    description: "CareWell Health requested an upgrade from Business to Enterprise tier with SSO and dedicated compliance reporting.",
    actionType: "plan_upgrade",
  },
  {
    id: "req-4",
    orgCode: "AM",
    orgName: "Apex Manufacturing",
    title: "Compliance access review",
    subtitle: "Apex Manufacturing · Suspended",
    meta: "1d ago",
    badgeLabel: "High",
    badgeTone: "danger",
    iconType: "doc",
    description: "Billing and security compliance review required to restore Apex Manufacturing tenant access.",
    actionType: "access_review",
  },
];


function ensureSeeded() {
  const db = getDb();
  const countRow = db
    .prepare(
      `SELECT count(*) as cnt FROM admin_records WHERE scope = ? AND collection = ? AND deleted = 0`,
    )
    .get(SCOPE, COL_ORGS) as { cnt: number } | undefined;

  if (!countRow || countRow.cnt === 0) {
    const insertOrg = db.prepare(
      `INSERT OR REPLACE INTO admin_records (scope, collection, id, data, deleted, updated_ms)
       VALUES (?, ?, ?, ?, 0, ?)`,
    );

    let ts = Date.now() - 1000 * 60 * 60 * 24 * 7;
    for (const org of defaultOrganizations) {
      insertOrg.run(SCOPE, COL_ORGS, org.id, JSON.stringify(org), ts);
      ts += 1000;
    }

    const insertActivity = db.prepare(
      `INSERT OR REPLACE INTO admin_records (scope, collection, id, data, deleted, updated_ms)
       VALUES (?, ?, ?, ?, 0, ?)`,
    );
    let actTs = Date.now() - 1000 * 60 * 60 * 24;
    for (const act of defaultActivities) {
      insertActivity.run(SCOPE, COL_ACTIVITIES, act.id, JSON.stringify(act), actTs);
      actTs += 1000;
    }

    const insertReq = db.prepare(
      `INSERT OR REPLACE INTO admin_records (scope, collection, id, data, deleted, updated_ms)
       VALUES (?, ?, ?, ?, 0, ?)`,
    );
    let reqTs = Date.now() - 1000 * 60 * 60 * 12;
    for (const req of defaultRequests) {
      insertReq.run(SCOPE, COL_REQUESTS, req.id, JSON.stringify(req), reqTs);
      reqTs += 1000;
    }
  }
}

export function listOrganizations(): DirectoryOrganization[] {
  ensureSeeded();
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT data FROM admin_records
       WHERE scope = ? AND collection = ? AND deleted = 0
       ORDER BY updated_ms DESC`,
    )
    .all(SCOPE, COL_ORGS) as { data: string }[];

  const list: DirectoryOrganization[] = [];
  for (const r of rows) {
    try {
      list.push(JSON.parse(r.data));
    } catch {
      // ignore parse error
    }
  }
  return list;
}

export function getOrganization(id: string): DirectoryOrganization | null {
  ensureSeeded();
  const db = getDb();
  const row = db
    .prepare(
      `SELECT data FROM admin_records
       WHERE scope = ? AND collection = ? AND id = ? AND deleted = 0`,
    )
    .get(SCOPE, COL_ORGS, id) as { data: string } | undefined;

  if (!row) return null;
  try {
    return JSON.parse(row.data) as DirectoryOrganization;
  } catch {
    return null;
  }
}

export function createOrganization(
  org: DirectoryOrganization,
  adminUser?: { name: string; email: string; role: string; password?: string },
): DirectoryOrganization {
  ensureSeeded();
  const db = getDb();
  const now = Date.now();

  db.prepare(
    `INSERT OR REPLACE INTO admin_records (scope, collection, id, data, deleted, updated_ms)
     VALUES (?, ?, ?, ?, 0, ?)`,
  ).run(SCOPE, COL_ORGS, org.id, JSON.stringify(org), now);

  // A new org admin record is added only for an unused email. An existing account is never modified here
  // (no name/tenant change), so creating an organization can't take over an account. The sign-in itself is
  // made in the API by the caller (createAdminSignIn).
  if (adminUser?.email) {
    const email = adminUser.email.trim().toLowerCase();
    try {
      db.prepare(
        `INSERT INTO users (email, role, full_name, phone, tenant, member_since)
         VALUES (?, 'org_admin', ?, '', ?, ?)
         ON CONFLICT(email) DO NOTHING`,
      ).run(
        email,
        adminUser.name.trim() || org.admin,
        org.name,
        new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      );
    } catch {
      // ignore
    }
  }

  // Create an activity record on the server
  const actId = `act-${now}`;
  const newActivity: TenantActivityItem = {
    id: actId,
    orgName: org.name,
    actionText: "organization created",
    meta: "Just now",
    iconType: "user_green",
    actor: "Platform Admin",
    details: `Provisioned tenant workspace for ${org.name} (${org.seatsTotal} seats, ${org.plan} plan).`,
  };

  db.prepare(
    `INSERT OR REPLACE INTO admin_records (scope, collection, id, data, deleted, updated_ms)
     VALUES (?, ?, ?, ?, 0, ?)`,
  ).run(SCOPE, COL_ACTIVITIES, actId, JSON.stringify(newActivity), now);

  return org;
}

export function updateOrganization(
  id: string,
  patch: Partial<DirectoryOrganization>,
): DirectoryOrganization | null {
  const current = getOrganization(id);
  if (!current) return null;

  const updated: DirectoryOrganization = { ...current, ...patch };
  const now = Date.now();
  const db = getDb();

  db.prepare(
    `UPDATE admin_records
     SET data = ?, updated_ms = ?
     WHERE scope = ? AND collection = ? AND id = ?`,
  ).run(JSON.stringify(updated), now, SCOPE, COL_ORGS, id);

  if (patch.status && patch.status !== current.status) {
    const actId = `act-${now}`;
    const newAct: TenantActivityItem = {
      id: actId,
      orgName: updated.name,
      actionText: patch.status === "Suspended" ? "account suspended" : "account status updated to " + patch.status,
      meta: "Just now",
      iconType: patch.status === "Suspended" ? "minus_red" : "gear_orange",
      actor: "Platform Admin",
      details: `Organization status changed to ${patch.status}.`,
    };
    db.prepare(
      `INSERT OR REPLACE INTO admin_records (scope, collection, id, data, deleted, updated_ms)
       VALUES (?, ?, ?, ?, 0, ?)`,
    ).run(SCOPE, COL_ACTIVITIES, actId, JSON.stringify(newAct), now);
  }

  return updated;
}

export function deleteOrganization(id: string): boolean {
  const db = getDb();
  const info = db
    .prepare(
      `UPDATE admin_records SET deleted = 1, updated_ms = ?
       WHERE scope = ? AND collection = ? AND id = ?`,
    )
    .run(Date.now(), SCOPE, COL_ORGS, id);

  return info.changes > 0;
}

/** Passwords are never kept in a draft. */
function withoutSecrets(draft: unknown): unknown {
  if (!draft || typeof draft !== "object" || Array.isArray(draft)) return draft;
  const rest = { ...(draft as Record<string, unknown>) };
  delete rest.adminPassword;
  delete rest.password;
  return rest;
}

/** Each Platform Admin has their own "new organization" draft. */
const draftId = (owner: string) => `new_org:${owner}`;

export function saveDraft(owner: string, draft: unknown): void {
  const db = getDb();
  db.prepare(
    `INSERT OR REPLACE INTO admin_records (scope, collection, id, data, deleted, updated_ms)
     VALUES (?, ?, ?, ?, 0, ?)`,
  ).run(SCOPE, COL_DRAFTS, draftId(owner), JSON.stringify(withoutSecrets(draft)), Date.now());
}

export function getDraft(owner: string): unknown | null {
  const db = getDb();
  // the old shared draft (which could hold a plaintext password) is discarded
  db.prepare("DELETE FROM admin_records WHERE scope = ? AND collection = ? AND id = 'new_org'").run(SCOPE, COL_DRAFTS);
  const row = db
    .prepare(
      `SELECT data FROM admin_records
       WHERE scope = ? AND collection = ? AND id = ? AND deleted = 0`,
    )
    .get(SCOPE, COL_DRAFTS, draftId(owner)) as { data: string } | undefined;

  if (!row) return null;
  try {
    return withoutSecrets(JSON.parse(row.data));
  } catch {
    return null;
  }
}

export function clearDraft(owner: string): void {
  const db = getDb();
  db.prepare(
    `UPDATE admin_records SET deleted = 1, updated_ms = ?
     WHERE scope = ? AND collection = ? AND id = ?`,
  ).run(Date.now(), SCOPE, COL_DRAFTS, draftId(owner));
}

export function listActivities(): TenantActivityItem[] {
  ensureSeeded();
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT data FROM admin_records
       WHERE scope = ? AND collection = ? AND deleted = 0
       ORDER BY updated_ms DESC
       LIMIT 30`,
    )
    .all(SCOPE, COL_ACTIVITIES) as { data: string }[];

  const list: TenantActivityItem[] = [];
  for (const r of rows) {
    try {
      list.push(JSON.parse(r.data));
    } catch {
      // ignore
    }
  }
  return list;
}

export function listRequests(): TenantRequestItem[] {
  ensureSeeded();
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT data FROM admin_records
       WHERE scope = ? AND collection = ? AND deleted = 0
       ORDER BY updated_ms DESC`,
    )
    .all(SCOPE, COL_REQUESTS) as { data: string }[];

  const list: TenantRequestItem[] = [];
  for (const r of rows) {
    try {
      list.push(JSON.parse(r.data));
    } catch {
      // ignore
    }
  }
  return list;
}

export function updateRequest(id: string, patch: Partial<TenantRequestItem>): TenantRequestItem | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT data FROM admin_records
       WHERE scope = ? AND collection = ? AND id = ? AND deleted = 0`,
    )
    .get(SCOPE, COL_REQUESTS, id) as { data: string } | undefined;

  if (!row) return null;
  try {
    const current = JSON.parse(row.data) as TenantRequestItem;
    const next = { ...current, ...patch };
    db.prepare(
      `UPDATE admin_records SET data = ?, updated_ms = ?
       WHERE scope = ? AND collection = ? AND id = ?`,
    ).run(JSON.stringify(next), Date.now(), SCOPE, COL_REQUESTS, id);
    return next;
  } catch {
    return null;
  }
}

export interface TenantBrandingConfig {
  orgId: string;
  orgName: string;
  orgCode: string;
  previewMode: "Web" | "Mobile" | "Certificate";
  logoUrl?: string;
  logoName?: string;
  faviconUrl?: string;
  faviconName?: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  fontFamily: string;
  buttonStyle: string;
  sidebarStyle: string;
  themeMode: "Light Mode" | "Dark Mode" | "System Default";
  subdomain: string;
  customDomain: string;
  domainConnected: boolean;
  emailLogoUrl?: string;
  emailFooterText: string;
  emailTemplateStyle: string;
  loginBgImage?: string;
  welcomeText: string;
  showTagline: boolean;
  tagline: string;
  certificateLogoUrl?: string;
  signatureImageUrl?: string;
  signatureName?: string;
  signatureTitle?: string;
  signatureStyle?: string;
  signatureInkColor?: string;
  certificateFooterText: string;
  isDraft?: boolean;
  publishedAt?: string;
  lastUpdated?: string;
  updatedBy?: string;
}

/** Early defaults pointed at logo files that were never shipped; treat them as "no logo". */
const MISSING_ASSETS = new Set(["/images/acme-logo.svg", "/images/acme-favicon.svg"]);
function withoutMissingAssets<T extends { logoUrl?: string; faviconUrl?: string }>(b: T): T {
  return {
    ...b,
    logoUrl: b.logoUrl && MISSING_ASSETS.has(b.logoUrl) ? "" : b.logoUrl,
    faviconUrl: b.faviconUrl && MISSING_ASSETS.has(b.faviconUrl) ? "" : b.faviconUrl,
  };
}

export function getDefaultBranding(org: DirectoryOrganization): TenantBrandingConfig {
  const isAcme = org.id === "1" || org.code === "AC" || org.name.toLowerCase().includes("acme");
  const subdomainBase = org.domain ? org.domain.split(".")[0] : org.name.toLowerCase().replace(/[^a-z0-9]/g, "");

  return {
    orgId: org.id,
    orgName: org.name,
    orgCode: org.code,
    previewMode: "Web",
    // no uploaded logo yet: screens show the organization mark and name
    logoUrl: "",
    logoName: isAcme ? "acme_brand_logo.svg" : `${org.code.toLowerCase()}_logo.svg`,
    faviconUrl: "",
    faviconName: isAcme ? "acme_favicon.ico" : `${org.code.toLowerCase()}_favicon.ico`,
    primaryColor: org.brandColor || "#2563EB",
    secondaryColor: "#7C3AED",
    accentColor: "#10B981",
    fontFamily: "Inter (Default)",
    buttonStyle: "Rounded (Default)",
    sidebarStyle: "Modern (Icons + Text)",
    themeMode: "Light Mode",
    subdomain: isAcme ? "acme" : (subdomainBase || "acme"),
    customDomain: isAcme ? "lms.acmecorp.com" : `lms.${subdomainBase}.com`,
    domainConnected: true,
    emailLogoUrl: "",
    emailFooterText: `© 2024 ${org.name}. All rights reserved.\nLearning today. A brighter tomorrow.`,
    emailTemplateStyle: "Modern (Default)",
    loginBgImage: "https://images.unsplash.com/photo-1562774053-701939374585?w=400&auto=format&fit=crop&q=80",
    welcomeText: `Welcome to ${org.name} Learning`,
    showTagline: true,
    tagline: isAcme ? "Learn. Grow. Succeed. Together." : "Empowering our teams through continuous learning.",
    certificateLogoUrl: "",
    signatureImageUrl: "",
    signatureName: isAcme ? "Ashraful Alam" : (org.admin || "Ashraful Alam"),
    signatureTitle: "Authorized Signature",
    signatureStyle: "alex-brush",
    signatureInkColor: "#0f2b5c",
    certificateFooterText: `Powered by ${org.name}`,
    isDraft: false,
    lastUpdated: "2 hours ago",
    updatedBy: org.admin || "Platform Admin",
  };
}

export function getTenantBranding(orgId: string): TenantBrandingConfig {
  ensureSeeded();
  const db = getDb();
  const row = db
    .prepare(
      `SELECT data FROM admin_records
       WHERE scope = ? AND collection = ? AND id = ? AND deleted = 0`,
    )
    .get(SCOPE, COL_BRANDING, orgId) as { data: string } | undefined;

  const org = getOrganization(orgId) || listOrganizations()[0];

  if (row) {
    try {
      const saved = JSON.parse(row.data) as TenantBrandingConfig;
      return withoutMissingAssets({ ...getDefaultBranding(org), ...saved, orgId: org.id, orgName: org.name, orgCode: org.code });
    } catch {
      // fallback
    }
  }

  const initial = getDefaultBranding(org);
  db.prepare(
    `INSERT OR REPLACE INTO admin_records (scope, collection, id, data, deleted, updated_ms)
     VALUES (?, ?, ?, ?, 0, ?)`,
  ).run(SCOPE, COL_BRANDING, org.id, JSON.stringify(initial), Date.now());
  return initial;
}

export function saveTenantBranding(
  orgId: string,
  patch: Partial<TenantBrandingConfig>,
  isPublish: boolean = false,
): TenantBrandingConfig {
  ensureSeeded();
  const db = getDb();
  const current = getTenantBranding(orgId);
  const org = getOrganization(orgId) || listOrganizations()[0];

  const updated: TenantBrandingConfig = {
    ...current,
    ...patch,
    orgId: org.id,
    orgName: org.name,
    orgCode: org.code,
    isDraft: !isPublish,
    publishedAt: isPublish ? new Date().toISOString() : current.publishedAt,
    lastUpdated: "Just now",
    updatedBy: "Platform Admin",
  };

  db.prepare(
    `INSERT OR REPLACE INTO admin_records (scope, collection, id, data, deleted, updated_ms)
     VALUES (?, ?, ?, ?, 0, ?)`,
  ).run(SCOPE, COL_BRANDING, org.id, JSON.stringify(updated), Date.now());

  if (isPublish && patch.primaryColor) {
    updateOrganization(org.id, {
      brandColor: patch.primaryColor,
      domain: patch.customDomain || org.domain,
    });

    const actId = `act-${Date.now()}`;
    const activity: TenantActivityItem = {
      id: actId,
      orgName: org.name,
      actionText: "published updated branding identity",
      meta: "Just now",
      iconType: "palette" as any,
      actor: "Platform Admin",
      details: `Published custom brand palette (${patch.primaryColor}) and domain configuration for ${org.name}.`,
    };
    db.prepare(
      `INSERT OR REPLACE INTO admin_records (scope, collection, id, data, deleted, updated_ms)
       VALUES (?, ?, ?, ?, 0, ?)`,
    ).run(SCOPE, COL_ACTIVITIES, actId, JSON.stringify(activity), Date.now());
  }

  return updated;
}

export function resetTenantBranding(orgId: string): TenantBrandingConfig {
  ensureSeeded();
  const org = getOrganization(orgId) || listOrganizations()[0];
  const defaults = getDefaultBranding(org);
  const db = getDb();
  db.prepare(
    `INSERT OR REPLACE INTO admin_records (scope, collection, id, data, deleted, updated_ms)
     VALUES (?, ?, ?, ?, 0, ?)`,
  ).run(SCOPE, COL_BRANDING, org.id, JSON.stringify(defaults), Date.now());
  return defaults;
}


/** Store uploaded brand assets (data URLs) without changing draft / publish state. */
export function saveTenantBrandingAssets(orgId: string, assets: Record<string, string | null>): TenantBrandingConfig {
  ensureSeeded();
  const db = getDb();
  const current = getTenantBranding(orgId);
  const updated = { ...current, ...assets } as TenantBrandingConfig;
  db.prepare(
    `INSERT OR REPLACE INTO admin_records (scope, collection, id, data, deleted, updated_ms)
     VALUES (?, ?, ?, ?, 0, ?)`,
  ).run(SCOPE, COL_BRANDING, current.orgId, JSON.stringify(updated), Date.now());
  return updated;
}

/** Every saved branding record, used for the Tenant Branding KPIs. */
export function listTenantBranding(): TenantBrandingConfig[] {
  ensureSeeded();
  const rows = getDb()
    .prepare(`SELECT data FROM admin_records WHERE scope = ? AND collection = ? AND deleted = 0`)
    .all(SCOPE, COL_BRANDING) as { data: string }[];
  const out: TenantBrandingConfig[] = [];
  for (const r of rows) {
    try {
      out.push(withoutMissingAssets(JSON.parse(r.data) as TenantBrandingConfig));
    } catch {
      // ignore
    }
  }
  return out;
}
