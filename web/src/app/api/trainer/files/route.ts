import { NextResponse } from "next/server";
import { bad } from "@/lib/server/learnerApi";
import { requireTrainer } from "@/lib/server/studioApi";
import { saveFile } from "@/lib/server/studioRepository";

export const dynamic = "force-dynamic";

const MAX = 10 * 1024 * 1024 * 1024; // 10 GB max

export async function POST(request: Request) {
  const { trainer, error } = requireTrainer();
  if (error) return error;
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return bad("Choose a file to upload.");
  if (!file.size) return bad("That file is empty.");
  if (file.size > MAX) return bad("Files must be 10 GB or smaller.");
  const saved = saveFile(trainer.email, file.name, Buffer.from(await file.arrayBuffer()));
  return NextResponse.json(saved);
}
