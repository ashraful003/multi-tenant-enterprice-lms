import { NextResponse } from "next/server";
import { getMediaFile } from "@/lib/data/mediaFiles";
import { buildDownload } from "@/lib/server/fileContent";

export const dynamic = "force-dynamic";

export function GET(_request: Request, { params }: { params: { fileId: string } }) {
  const file = getMediaFile(params.fileId);
  if (!file) return NextResponse.json({ error: "File not found." }, { status: 404 });

  const download = buildDownload(file);
  if (!download) return NextResponse.json({ error: "This file type can't be downloaded yet." }, { status: 415 });

  return new NextResponse(new Uint8Array(download.body), {
    headers: {
      "Content-Type": download.contentType,
      "Content-Length": String(download.body.length),
      "Content-Disposition": `attachment; filename="${file.name}"`,
      "Cache-Control": "no-store",
    },
  });
}
