export const ticketCategories = [
  { value: "account", label: "Account & Login" },
  { value: "courses", label: "Courses & Learning" },
  { value: "assessments", label: "Assessments & Certificates" },
  { value: "technical", label: "Technical Issue" },
  { value: "billing", label: "Billing & Seats" },
  { value: "other", label: "Something else" },
] as const;

export const ticketPriorities = [
  { value: "low", label: "Low" },
  { value: "normal", label: "Normal" },
  { value: "high", label: "High" },
] as const;

export type TicketCategory = (typeof ticketCategories)[number]["value"];
export type TicketPriority = (typeof ticketPriorities)[number]["value"];
export type TicketStatus = "open" | "in_progress" | "resolved";

export interface SupportTicket {
  id: number;
  reference: string;
  subject: string;
  category: TicketCategory;
  priority: TicketPriority;
  message: string;
  status: TicketStatus;
  createdAt: string;
}

export interface NewTicket {
  subject: string;
  category: TicketCategory;
  priority: TicketPriority;
  message: string;
}

export const SUBJECT_MAX = 120;
export const MESSAGE_MIN = 20;
export const MESSAGE_MAX = 2000;

export function ticketReference(id: number) {
  return `PSK-${String(id).padStart(6, "0")}`;
}

const isOneOf = <T extends string>(options: readonly { value: T }[], value: unknown): value is T =>
  typeof value === "string" && options.some((o) => o.value === value);

export function parseNewTicket(body: unknown): { ok: true; ticket: NewTicket } | { ok: false; errors: Partial<Record<keyof NewTicket, string>> } {
  const input = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const errors: Partial<Record<keyof NewTicket, string>> = {};

  const subject = typeof input.subject === "string" ? input.subject.trim() : "";
  if (subject.length < 4) errors.subject = "Please add a short subject (at least 4 characters).";
  else if (subject.length > SUBJECT_MAX) errors.subject = `Keep the subject under ${SUBJECT_MAX} characters.`;

  if (!isOneOf(ticketCategories, input.category)) errors.category = "Choose a category.";
  if (!isOneOf(ticketPriorities, input.priority)) errors.priority = "Choose a priority.";

  const message = typeof input.message === "string" ? input.message.trim() : "";
  if (message.length < MESSAGE_MIN) errors.message = `Describe the issue in at least ${MESSAGE_MIN} characters.`;
  else if (message.length > MESSAGE_MAX) errors.message = `Keep the description under ${MESSAGE_MAX} characters.`;

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    ticket: { subject, category: input.category as TicketCategory, priority: input.priority as TicketPriority, message },
  };
}
