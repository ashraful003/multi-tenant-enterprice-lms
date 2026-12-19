export const GENDER_OPTIONS = ["Male", "Female", "Other", "Prefer not to say"] as const;
export const BIO_MAX = 300;
export const NAME_MAX = 80;
export const AVATAR_MAX_CHARS = 700_000;

export const SOCIAL_PLATFORMS = ["LinkedIn", "GitHub", "Twitter / X", "Facebook", "Portfolio", "Website", "Other"] as const;

export const LIMITS = { education: 10, skills: 20, interests: 20, socialLinks: 10, text: 120, interest: 40 } as const;

export interface EducationEntry {
  degree: string;
  institution: string;
  startYear: string;
  endYear: string;
}

export interface SkillEntry {
  name: string;
  level: number;
}

export interface SocialLink {
  platform: string;
  url: string;
}

export interface UserProfile {
  email: string;
  role: string;
  fullName: string;
  phone: string;
  dateOfBirth: string;
  gender: string;
  location: string;
  bio: string;
  avatarUrl: string | null;
  memberSince: string;
  tenant: string | null;
  department: string | null;
  education: EducationEntry[];
  skills: SkillEntry[];
  interests: string[];
  socialLinks: SocialLink[];
}

export interface ProfileUpdate {
  fullName?: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: string;
  location?: string;
  bio?: string;
  avatar?: string | null;
  education?: EducationEntry[];
  skills?: SkillEntry[];
  interests?: string[];
  socialLinks?: SocialLink[];
}

type ParseResult = { ok: true; update: ProfileUpdate } | { ok: false; error: string };

const today = () => new Date().toISOString().slice(0, 10);

export function parseProfileUpdate(body: unknown): ParseResult {
  if (!body || typeof body !== "object") return { ok: false, error: "Send the profile fields as JSON." };
  const input = body as Record<string, unknown>;
  const update: ProfileUpdate = {};

  const text = (key: keyof ProfileUpdate, max: number) => {
    const value = input[key];
    if (value === undefined) return true;
    if (typeof value !== "string" || value.trim().length > max) return false;
    (update as Record<string, string>)[key] = value.trim();
    return true;
  };

  if (input.fullName !== undefined) {
    if (typeof input.fullName !== "string" || input.fullName.trim().length < 2 || input.fullName.trim().length > NAME_MAX) {
      return { ok: false, error: `Full name must be 2–${NAME_MAX} characters.` };
    }
    update.fullName = input.fullName.trim().replace(/\s+/g, " ");
  }
  if (!text("phone", 30)) return { ok: false, error: "Phone number is too long." };
  if (update.phone && !/^[+\d\sXx().-]+$/.test(update.phone)) {
    return { ok: false, error: "Phone number can only contain digits, spaces, +, -, ( and )." };
  }
  if (!text("location", 100)) return { ok: false, error: "Location must be 100 characters or fewer." };
  if (!text("bio", BIO_MAX)) return { ok: false, error: `Bio must be ${BIO_MAX} characters or fewer.` };

  if (input.dateOfBirth !== undefined) {
    const dob = input.dateOfBirth;
    if (typeof dob !== "string" || (dob !== "" && (!/^\d{4}-\d{2}-\d{2}$/.test(dob) || Number.isNaN(Date.parse(dob)) || dob > today()))) {
      return { ok: false, error: "Choose a valid date of birth that isn't in the future." };
    }
    update.dateOfBirth = dob;
  }
  if (input.gender !== undefined) {
    if (typeof input.gender !== "string" || !(GENDER_OPTIONS as readonly string[]).includes(input.gender)) {
      return { ok: false, error: "Choose a gender from the list." };
    }
    update.gender = input.gender;
  }
  if (input.avatar !== undefined) {
    const avatar = input.avatar;
    if (avatar !== null && (typeof avatar !== "string" || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(avatar) || avatar.length > AVATAR_MAX_CHARS)) {
      return { ok: false, error: "The photo must be a PNG, JPEG or WebP image." };
    }
    update.avatar = avatar;
  }

  if (input.education !== undefined) {
    const result = parseEducation(input.education);
    if (typeof result === "string") return { ok: false, error: result };
    update.education = result;
  }
  if (input.skills !== undefined) {
    const result = parseSkills(input.skills);
    if (typeof result === "string") return { ok: false, error: result };
    update.skills = result;
  }
  if (input.interests !== undefined) {
    const result = parseInterests(input.interests);
    if (typeof result === "string") return { ok: false, error: result };
    update.interests = result;
  }
  if (input.socialLinks !== undefined) {
    const result = parseSocialLinks(input.socialLinks);
    if (typeof result === "string") return { ok: false, error: result };
    update.socialLinks = result;
  }
  return { ok: true, update };
}

const str = (value: unknown) => (typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "");
const YEAR = /^(19|20)\d{2}$/;

function parseEducation(value: unknown): EducationEntry[] | string {
  if (!Array.isArray(value)) return "Education must be a list.";
  if (value.length > LIMITS.education) return `Add at most ${LIMITS.education} education entries.`;
  const list: EducationEntry[] = [];
  for (const [i, raw] of value.entries()) {
    const item = (raw ?? {}) as Record<string, unknown>;
    const entry = { degree: str(item.degree), institution: str(item.institution), startYear: str(item.startYear), endYear: str(item.endYear) };
    const n = `Education #${i + 1}`;
    if (!entry.degree || !entry.institution) return `${n}: enter the degree and the institution.`;
    if (entry.degree.length > LIMITS.text || entry.institution.length > LIMITS.text) return `${n}: keep names under ${LIMITS.text} characters.`;
    if ((entry.startYear && !YEAR.test(entry.startYear)) || (entry.endYear && !YEAR.test(entry.endYear))) return `${n}: years must look like 2021.`;
    if (entry.startYear && entry.endYear && entry.endYear < entry.startYear) return `${n}: the end year can't be before the start year.`;
    if (!entry.startYear && !entry.endYear) return `${n}: enter a start year or a completion year.`;
    list.push(entry);
  }
  return list;
}

function parseSkills(value: unknown): SkillEntry[] | string {
  if (!Array.isArray(value)) return "Skills must be a list.";
  if (value.length > LIMITS.skills) return `Add at most ${LIMITS.skills} skills.`;
  const seen = new Set<string>();
  const list: SkillEntry[] = [];
  for (const [i, raw] of value.entries()) {
    const item = (raw ?? {}) as Record<string, unknown>;
    const name = str(item.name);
    const level = Number(item.level);
    if (!name) return `Skill #${i + 1}: enter a name.`;
    if (name.length > LIMITS.interest) return `Skill #${i + 1}: keep the name under ${LIMITS.interest} characters.`;
    if (!Number.isFinite(level) || level < 0 || level > 100) return `Skill #${i + 1}: level must be between 0 and 100.`;
    if (seen.has(name.toLowerCase())) return `"${name}" is listed twice in Skills.`;
    seen.add(name.toLowerCase());
    list.push({ name, level: Math.round(level) });
  }
  return list;
}

function parseInterests(value: unknown): string[] | string {
  if (!Array.isArray(value)) return "Interests must be a list.";
  if (value.length > LIMITS.interests) return `Add at most ${LIMITS.interests} interests.`;
  const seen = new Set<string>();
  const list: string[] = [];
  for (const raw of value) {
    const name = str(raw);
    if (!name || name.length > LIMITS.interest) return `Each interest must be 1–${LIMITS.interest} characters.`;
    if (seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    list.push(name);
  }
  return list;
}

const URL_PATTERN = /^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?(\/\S*)?$/i;

function parseSocialLinks(value: unknown): SocialLink[] | string {
  if (!Array.isArray(value)) return "Social links must be a list.";
  if (value.length > LIMITS.socialLinks) return `Add at most ${LIMITS.socialLinks} links.`;
  const list: SocialLink[] = [];
  for (const [i, raw] of value.entries()) {
    const item = (raw ?? {}) as Record<string, unknown>;
    const platform = str(item.platform);
    const url = str(item.url).replace(/\s/g, "");
    if (!(SOCIAL_PLATFORMS as readonly string[]).includes(platform)) return `Link #${i + 1}: choose a platform.`;
    if (!URL_PATTERN.test(url) || url.length > 200) return `Link #${i + 1}: enter a web address like linkedin.com/in/your-name.`;
    list.push({ platform, url });
  }
  return list;
}

export function formatPeriod(entry: EducationEntry) {
  if (entry.startYear) return `${entry.startYear} – ${entry.endYear || "Present"}`;
  return entry.endYear;
}

export function socialHref(url: string) {
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}
