import "server-only";
import { getDb, syncUserToDedicatedTable } from "./db";
import { demoUsers } from "@/lib/session";
import type { EducationEntry, ProfileUpdate, SkillEntry, SocialLink, UserProfile } from "@/lib/profile";
import { syncProfileToPlatformStore } from "./platformStore";

interface ProfileRow {
  email: string;
  role: string;
  full_name: string;
  phone: string;
  date_of_birth: string;
  gender: string;
  location: string;
  bio: string;
  avatar: string | null;
  member_since: string;
  tenant: string | null;
  department: string | null;
  education: string;
  skills: string;
  interests: string;
  social_links: string;
}

/** An account that never set a photo gets its own demo default — never another account's photo. */
function defaultAvatar(email: string) {
  return Object.values(demoUsers).find((u) => u.email === email)?.avatarUrl ?? null;
}

function list<T>(json: string): T[] {
  try {
    const value = JSON.parse(json);
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export function getProfile(email: string): UserProfile | null {
  const row = getDb()
    .prepare(
      `SELECT email, role, full_name, phone, date_of_birth, gender, location, bio, avatar, member_since, tenant, department,
              education, skills, interests, social_links
       FROM users WHERE email = ?`,
    )
    .get(email) as ProfileRow | undefined;
  if (!row) return null;
  return {
    email: row.email,
    role: row.role,
    fullName: row.full_name,
    phone: row.phone,
    dateOfBirth: row.date_of_birth,
    gender: row.gender,
    location: row.location,
    bio: row.bio,
    avatarUrl: row.avatar === null ? defaultAvatar(row.email) : row.avatar || null,
    memberSince: row.member_since,
    tenant: row.tenant,
    department: row.department,
    education: list<EducationEntry>(row.education),
    skills: list<SkillEntry>(row.skills),
    interests: list<string>(row.interests),
    socialLinks: list<SocialLink>(row.social_links),
  };
}

const columns: Record<keyof ProfileUpdate, string> = {
  fullName: "full_name",
  phone: "phone",
  dateOfBirth: "date_of_birth",
  gender: "gender",
  location: "location",
  bio: "bio",
  avatar: "avatar",
  education: "education",
  skills: "skills",
  interests: "interests",
  socialLinks: "social_links",
};

export function updateProfile(email: string, update: ProfileUpdate): UserProfile | null {
  const prevProfile = getProfile(email);
  const entries = Object.entries(update) as [keyof ProfileUpdate, ProfileUpdate[keyof ProfileUpdate]][];
  if (entries.length > 0) {
    getDb()
      .prepare(`UPDATE users SET ${entries.map(([key]) => `${columns[key]} = ?`).join(", ")} WHERE email = ?`)
      .run(...entries.map(([key, value]) => (Array.isArray(value) ? JSON.stringify(value) : key === "avatar" ? value ?? "" : value)), email);
  }
  const updated = getProfile(email);
  if (updated) {
    syncUserToDedicatedTable(getDb(), email);
    syncProfileToPlatformStore(updated, prevProfile?.fullName);
  }
  return updated;
}
