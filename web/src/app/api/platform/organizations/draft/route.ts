import { NextResponse } from "next/server";
import { getDraft, saveDraft, clearDraft } from "@/lib/server/platformOrgRepository";
import { requireSession } from "@/lib/server/currentUser";

export const dynamic = "force-dynamic";

/** The signed-in Platform Admin's own "new organization" draft (passwords are never stored). */
export async function GET() {
  const gate = requireSession(["platform_admin"]);
  if (gate.error) return gate.error;
  try {
    return NextResponse.json({ ok: true, draft: getDraft(gate.session.email) });
  } catch (error) {
    console.error("Failed to get organization draft:", error);
    return NextResponse.json({ ok: false, error: "Failed to get draft" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const gate = requireSession(["platform_admin"]);
  if (gate.error) return gate.error;
  try {
    const body = await request.json();
    saveDraft(gate.session.email, body?.draft ?? body);
    return NextResponse.json({ ok: true, message: "Draft saved successfully" });
  } catch (error) {
    console.error("Failed to save organization draft:", error);
    return NextResponse.json({ ok: false, error: "Failed to save draft" }, { status: 500 });
  }
}

export async function DELETE() {
  const gate = requireSession(["platform_admin"]);
  if (gate.error) return gate.error;
  try {
    clearDraft(gate.session.email);
    return NextResponse.json({ ok: true, message: "Draft cleared successfully" });
  } catch (error) {
    console.error("Failed to clear organization draft:", error);
    return NextResponse.json({ ok: false, error: "Failed to clear draft" }, { status: 500 });
  }
}
