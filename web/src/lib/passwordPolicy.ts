import { passwordRules } from "./password";

/**
 * Server-side password policy: the same rules the forms show (lib/password.ts),
 * plus checks the forms can't do on their own.
 */
export const PASSWORD_MAX_LENGTH = 128;

/** Shared/temporary or very common passwords that may never be chosen. */
const BANNED = ["demo@1234", "password", "12345678", "123456789", "qwerty123", "proshikhon", "admin@123", "welcome@123"];

/** null when the password is acceptable, otherwise the reason it is not. */
export function passwordProblem(password: string, email?: string): string | null {
  if (typeof password !== "string" || !password) return "Please enter a password.";
  if (password.length > PASSWORD_MAX_LENGTH) return `Use at most ${PASSWORD_MAX_LENGTH} characters.`;
  const failed = passwordRules.find((rule) => !rule.test(password));
  if (failed) return `Your password must ${failed.label.charAt(0).toLowerCase()}${failed.label.slice(1)}.`;
  const lower = password.toLowerCase();
  if (BANNED.some((b) => lower.includes(b))) return "That password is too common. Choose something unique.";
  const local = email?.split("@")[0]?.toLowerCase();
  if (local && local.length >= 3 && lower.includes(local)) return "Don't use your email address in your password.";
  return null;
}
