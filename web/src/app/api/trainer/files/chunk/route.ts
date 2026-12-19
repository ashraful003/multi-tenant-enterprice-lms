import { NextResponse } from "next/server";
import { bad } from "@/lib/server/learnerApi";
import { requireTrainer } from "@/lib/server/studioApi";
import {
  initChunkUpload,
  writeChunk,
  finalizeChunkUpload,
} from "@/lib/server/studioRepository";

export const dynamic = "force-dynamic";

// Support up to 10 GB video uploads
const MAX_FILE_SIZE = 10 * 1024 * 1024 * 1024;

export async function POST(request: Request) {
  const { trainer, error } = requireTrainer();
  if (error) return error;

  try {
    const form = await request.formData();
    const action = form.get("action")?.toString();
    const uploadId = form.get("uploadId")?.toString();

    if (!uploadId) {
      return bad("Missing uploadId.", 400);
    }

    if (action === "init") {
      const fileName = form.get("fileName")?.toString() || "video.mp4";
      const totalSize = Number(form.get("totalSize") || 0);

      if (totalSize > MAX_FILE_SIZE) {
        return bad("File exceeds maximum allowed size of 10 GB.", 400);
      }

      initChunkUpload(trainer.email, uploadId, fileName, totalSize);
      return NextResponse.json({ ok: true, uploadId });
    }

    if (action === "finalize") {
      const fileName = form.get("fileName")?.toString() || "video.mp4";
      const totalSize = Number(form.get("totalSize") || 0);

      const saved = finalizeChunkUpload(trainer.email, uploadId, fileName, totalSize);
      return NextResponse.json({ ok: true, file: saved });
    }

    // Process chunk
    const chunkIndex = Number(form.get("chunkIndex"));
    const chunkSize = Number(form.get("chunkSize") || 12 * 1024 * 1024);
    const chunkFile = form.get("chunk");

    if (!(chunkFile instanceof File)) {
      return bad("Invalid chunk payload.", 400);
    }

    const chunkBuffer = Buffer.from(await chunkFile.arrayBuffer());
    writeChunk(uploadId, chunkIndex, chunkSize, chunkBuffer);

    return NextResponse.json({
      ok: true,
      chunkIndex,
      bytesWritten: chunkBuffer.length,
    });
  } catch (err) {
    console.error("Chunk upload error:", err);
    return bad(err instanceof Error ? err.message : "Failed to process chunk.", 500);
  }
}
