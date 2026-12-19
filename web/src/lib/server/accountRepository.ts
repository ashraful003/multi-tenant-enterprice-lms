import "server-only";
import { getDb, syncUserToDedicatedTable } from "./db";
import type { AccountInfo, AccountSettings, AccountSettingsResponse, SettingsUpdate } from "@/lib/accountSettings";
import type { SessionUser } from "@/lib/session";

interface UserRow {
  email: string;
  role: string;
  full_name: string;
  phone: string;
  date_of_birth: string;
  location: string;
  tenant: string | null;
}

interface SettingsRow {
  language: AccountSettings["language"];
  time_zone: AccountSettings["timeZone"];
  theme: AccountSettings["theme"];
  show_profile: number;
  marketing_emails: number;
  two_factor: number;
  email_notifications: number;
  updated_at: string;
}

function toAccount(row: UserRow): AccountInfo {
  return {
    email: row.email,
    role: row.role,
    fullName: row.full_name,
    phone: row.phone,
    dateOfBirth: row.date_of_birth,
    location: row.location,
    tenant: row.tenant,
  };
}

function toSettings(row: SettingsRow): AccountSettings {
  return {
    language: row.language,
    timeZone: row.time_zone,
    theme: row.theme,
    showProfile: row.show_profile === 1,
    marketingEmails: row.marketing_emails === 1,
    twoFactor: row.two_factor === 1,
    emailNotifications: row.email_notifications === 1,
    updatedAt: row.updated_at,
  };
}

export function getAccountSettings(email: string): AccountSettingsResponse | null {
  const db = getDb();
  const user = db.prepare("SELECT email, role, full_name, phone, date_of_birth, location, tenant FROM users WHERE email = ?").get(email) as
    | UserRow
    | undefined;
  if (!user) return null;
  db.prepare("INSERT OR IGNORE INTO account_settings (email) VALUES (?)").run(email);
  const settings = db
    .prepare("SELECT language, time_zone, theme, show_profile, marketing_emails, two_factor, email_notifications, updated_at FROM account_settings WHERE email = ?")
    .get(email) as SettingsRow;
  return { account: toAccount(user), settings: toSettings(settings) };
}

const columns: Record<keyof SettingsUpdate, string> = {
  language: "language",
  timeZone: "time_zone",
  theme: "theme",
  showProfile: "show_profile",
  marketingEmails: "marketing_emails",
  twoFactor: "two_factor",
  emailNotifications: "email_notifications",
};

export function updateAccountSettings(email: string, update: SettingsUpdate): AccountSettingsResponse | null {
  const entries = Object.entries(update) as [keyof SettingsUpdate, SettingsUpdate[keyof SettingsUpdate]][];
  if (entries.length > 0) {
    const assignments = entries.map(([key]) => `${columns[key]} = ?`).join(", ");
    const values = entries.map(([, value]) => (typeof value === "boolean" ? (value ? 1 : 0) : value));
    getDb()
      .prepare(`UPDATE account_settings SET ${assignments}, updated_at = datetime('now') WHERE email = ?`)
      .run(...values, email);
  }
  return getAccountSettings(email);
}

export function ensureAccount(user: SessionUser, dateOfBirth = ""): void {
  const db = getDb();
  db.prepare(
    `INSERT OR IGNORE INTO users (email, role, full_name, phone, date_of_birth, location, tenant, department, member_since)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(user.email, user.role, user.name, user.phone, dateOfBirth, user.location, user.tenant, user.department, user.memberSince);
  syncUserToDedicatedTable(db, user.email);
}
