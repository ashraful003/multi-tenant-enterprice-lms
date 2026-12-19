import { NextResponse } from "next/server";
import { parseNewTicket } from "@/lib/supportTickets";
import { currentUserEmail } from "@/lib/server/currentUser";
import { createTicket, listTickets } from "@/lib/server/supportRepository";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({ tickets: listTickets(currentUserEmail()) });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = parseNewTicket(body);
  if (!parsed.ok) return NextResponse.json({ errors: parsed.errors }, { status: 400 });
  const ticket = createTicket(currentUserEmail(), parsed.ticket);
  return NextResponse.json({ ticket }, { status: 201 });
}
