import "server-only";
import { getDb } from "./db";
import { ticketReference, type NewTicket, type SupportTicket } from "@/lib/supportTickets";

interface TicketRow {
  id: number;
  subject: string;
  category: SupportTicket["category"];
  priority: SupportTicket["priority"];
  message: string;
  status: SupportTicket["status"];
  created_at: string;
}

function toTicket(row: TicketRow): SupportTicket {
  return {
    id: row.id,
    reference: ticketReference(row.id),
    subject: row.subject,
    category: row.category,
    priority: row.priority,
    message: row.message,
    status: row.status,
    createdAt: row.created_at,
  };
}

export function listTickets(email: string): SupportTicket[] {
  const rows = getDb()
    .prepare("SELECT id, subject, category, priority, message, status, created_at FROM support_tickets WHERE email = ? ORDER BY id DESC")
    .all(email) as TicketRow[];
  return rows.map(toTicket);
}

export function createTicket(email: string, ticket: NewTicket): SupportTicket {
  const db = getDb();
  const result = db
    .prepare("INSERT INTO support_tickets (email, subject, category, priority, message) VALUES (?, ?, ?, ?, ?)")
    .run(email, ticket.subject, ticket.category, ticket.priority, ticket.message);
  const row = db
    .prepare("SELECT id, subject, category, priority, message, status, created_at FROM support_tickets WHERE id = ?")
    .get(Number(result.lastInsertRowid)) as TicketRow;
  return toTicket(row);
}
