"use client";

import { lms } from "@/lib/lmsClient";

interface Ticket {
  assetId: string;
  uploadId: string;
  partSize: number;
  parts: { partNumber: number; url: string }[];
}

function putPart(url: string, body: Blob, onProgress: (loaded: number) => void) {
  return new Promise<string | null>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("PUT", url);
    request.upload.onprogress = (e) => onProgress(e.loaded);
    request.onload = () => (request.status < 300 ? resolve(request.getResponseHeader("etag")) : reject(new Error(`Upload failed (${request.status})`)));
    request.onerror = () => reject(new Error("Upload failed: check your connection"));
    request.setRequestHeader("Content-Type", "application/octet-stream");
    request.send(body);
  });
}

/** Signed multipart upload straight to storage; each part is retried twice. */
export async function uploadAsset(file: File, onProgress: (percent: number) => void) {
  const ticket = await lms<Ticket>("trainer/media/upload-init", {
    body: { filename: file.name, mimeType: file.type || "application/octet-stream", sizeBytes: file.size },
  });
  const parts: { partNumber: number; etag?: string }[] = [];
  let done = 0;
  for (const part of ticket.parts) {
    const from = (part.partNumber - 1) * ticket.partSize;
    const chunk = file.slice(from, from + ticket.partSize);
    for (let attempt = 1; ; attempt++) {
      try {
        const etag = await putPart(part.url, chunk, (loaded) => onProgress(Math.round(((done + loaded) / file.size) * 100)));
        parts.push({ partNumber: part.partNumber, etag: etag ?? undefined });
        break;
      } catch (error) {
        if (attempt >= 3) throw error;
      }
    }
    done += chunk.size;
  }
  await lms(`trainer/media/${ticket.assetId}/complete`, { body: { uploadId: ticket.uploadId, parts } });
  return ticket.assetId;
}
