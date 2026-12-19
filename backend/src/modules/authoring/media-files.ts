import { extname } from 'path';

export type AssetKind = 'VIDEO' | 'PDF' | 'DOCX' | 'PPTX';

export const MAX_VIDEO_BYTES = 2 * 1024 ** 3;
export const MAX_DOCUMENT_BYTES = 100 * 1024 ** 2;

const KINDS: Record<string, AssetKind> = {
  '.mp4': 'VIDEO',
  '.mov': 'VIDEO',
  '.mkv': 'VIDEO',
  '.webm': 'VIDEO',
  '.pdf': 'PDF',
  '.doc': 'DOCX',
  '.docx': 'DOCX',
  '.pptx': 'PPTX',
};

/** §5.1 format selection: what the file claims to be, and whether it is small enough. */
export function classifyUpload(filename: string, sizeBytes: number) {
  const extension = extname(filename).toLowerCase();
  const kind = KINDS[extension];
  if (!kind) return { error: 'Choose a video (MP4, MOV, MKV, WEBM) or a document (PDF, DOC, DOCX, PPTX).' };
  if (sizeBytes <= 0) return { error: 'The file is empty.' };
  if (sizeBytes > (kind === 'VIDEO' ? MAX_VIDEO_BYTES : MAX_DOCUMENT_BYTES)) {
    return { error: kind === 'VIDEO' ? 'Videos can be up to 2 GB.' : 'Documents can be up to 100 MB.' };
  }
  return { kind, extension };
}

const starts = (head: Buffer, ...bytes: number[]) => bytes.every((b, i) => head[i] === b);

/** Magic bytes: the file's content must match the extension it was uploaded with. */
export function contentMatches(extension: string, head: Buffer): boolean {
  switch (extension) {
    case '.mp4':
    case '.mov':
      return ['ftyp', 'moov', 'mdat', 'wide', 'free'].includes(head.subarray(4, 8).toString('latin1'));
    case '.mkv':
    case '.webm':
      return starts(head, 0x1a, 0x45, 0xdf, 0xa3);
    case '.pdf':
      return head.subarray(0, 5).toString('latin1') === '%PDF-';
    case '.doc':
      return starts(head, 0xd0, 0xcf, 0x11, 0xe0);
    case '.docx':
    case '.pptx':
      return starts(head, 0x50, 0x4b, 0x03, 0x04);
    default:
      return false;
  }
}
