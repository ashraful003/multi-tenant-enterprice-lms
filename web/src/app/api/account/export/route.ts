import { NextResponse } from "next/server";
import { getAccountSettings } from "@/lib/server/accountRepository";
import { currentUserEmail } from "@/lib/server/currentUser";

export const dynamic = "force-dynamic";

export function GET() {
  const data = getAccountSettings(currentUserEmail());
  if (!data) return NextResponse.json({ error: "Account not found." }, { status: 404 });

  const body = JSON.stringify({ exportedAt: new Date().toISOString(), ...data }, null, 2);
  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="proshikhon-my-data.json"',
    },
  });
}
