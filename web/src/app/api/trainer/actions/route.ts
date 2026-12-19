import { NextResponse } from "next/server";
import { bad, readJson } from "@/lib/server/learnerApi";
import { requireTrainer } from "@/lib/server/studioApi";
import { ActionError, runAction } from "@/lib/server/studioActions";
import { shareCatalogue } from "@/lib/server/catalogueShare";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const { trainer, error } = requireTrainer();
  if (error) return error;
  const body = await readJson(request);
  if (!body || typeof body.action !== "string") return bad("Send an action.");
  try {
    const result = runAction(trainer.email, trainer.name, body.action, (body.payload ?? {}) as Record<string, unknown>);
    void shareCatalogue(true); // the phone app lists the courses published here
    return NextResponse.json(result ?? { ok: true });
  } catch (e) {
    if (e instanceof ActionError) return bad(e.message, e.status);
    console.error("trainer action failed", body.action, e);
    return bad("Something went wrong. Please try again.", 500);
  }
}
