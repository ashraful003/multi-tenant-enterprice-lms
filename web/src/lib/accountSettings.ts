export const languageOptions = [
  { value: "en", label: "English (Default)" },
  { value: "bn", label: "বাংলা (Bangla)" },
] as const;

export const timeZoneOptions = [
  { value: "Asia/Dhaka", label: "(GMT+6) Dhaka" },
  { value: "Asia/Kolkata", label: "(GMT+5:30) Kolkata" },
  { value: "Europe/London", label: "(GMT+0) London" },
  { value: "America/New_York", label: "(GMT-5) New York" },
] as const;

export const themeOptions = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
] as const;

export type Language = (typeof languageOptions)[number]["value"];
export type TimeZone = (typeof timeZoneOptions)[number]["value"];
export type Theme = (typeof themeOptions)[number]["value"];

export interface AccountInfo {
  email: string;
  role: string;
  fullName: string;
  phone: string;
  dateOfBirth: string;
  location: string;
  tenant: string | null;
}

export interface AccountSettings {
  language: Language;
  timeZone: TimeZone;
  theme: Theme;
  showProfile: boolean;
  marketingEmails: boolean;
  twoFactor: boolean;
  emailNotifications: boolean;
  updatedAt: string;
}

export interface AccountSettingsResponse {
  account: AccountInfo;
  settings: AccountSettings;
}

export type SettingsUpdate = Partial<Omit<AccountSettings, "updatedAt">>;

const isOneOf = <T extends string>(options: readonly { value: T }[], value: unknown): value is T =>
  typeof value === "string" && options.some((o) => o.value === value);

export function parseSettingsUpdate(body: unknown): { ok: true; update: SettingsUpdate } | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "Expected a JSON object." };
  const input = body as Record<string, unknown>;
  const update: SettingsUpdate = {};

  if ("language" in input) {
    if (!isOneOf(languageOptions, input.language)) return { ok: false, error: "Unknown language." };
    update.language = input.language;
  }
  if ("timeZone" in input) {
    if (!isOneOf(timeZoneOptions, input.timeZone)) return { ok: false, error: "Unknown time zone." };
    update.timeZone = input.timeZone;
  }
  if ("theme" in input) {
    if (!isOneOf(themeOptions, input.theme)) return { ok: false, error: "Unknown theme." };
    update.theme = input.theme;
  }
  for (const key of ["showProfile", "marketingEmails", "twoFactor", "emailNotifications"] as const) {
    if (key in input) {
      if (typeof input[key] !== "boolean") return { ok: false, error: `${key} must be true or false.` };
      update[key] = input[key] as boolean;
    }
  }
  return { ok: true, update };
}
