export interface PasswordRule {
  id: string;
  label: string;
  test: (value: string) => boolean;
}

export const passwordRules: PasswordRule[] = [
  { id: "length", label: "Be at least 8 characters long", test: (v) => v.length >= 8 },
  { id: "upper", label: "Include at least one uppercase letter (A–Z)", test: (v) => /[A-Z]/.test(v) },
  { id: "lower", label: "Include at least one lowercase letter (a–z)", test: (v) => /[a-z]/.test(v) },
  { id: "number", label: "Include at least one number (0–9)", test: (v) => /[0-9]/.test(v) },
  {
    id: "special",
    label: "Include at least one special character (e.g. ! @ # $ % ^ & *)",
    test: (v) => /[^A-Za-z0-9]/.test(v),
  },
];

export function isStrongPassword(value: string) {
  return passwordRules.every((rule) => rule.test(value));
}
