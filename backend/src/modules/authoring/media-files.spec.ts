import { classifyUpload, contentMatches, MAX_DOCUMENT_BYTES } from './media-files';

describe('upload validation', () => {
  it('accepts the listed formats within their limits', () => {
    expect(classifyUpload('Safety.MP4', 1000)).toEqual({ kind: 'VIDEO', extension: '.mp4' });
    expect(classifyUpload('sop.doc', 1000)).toEqual({ kind: 'DOCX', extension: '.doc' });
    expect(classifyUpload('sop.pdf', MAX_DOCUMENT_BYTES + 1).error).toBeDefined();
    expect(classifyUpload('run.exe', 10).error).toBeDefined();
  });

  it('rejects a file whose bytes do not match its name', () => {
    expect(contentMatches('.pdf', Buffer.from('%PDF-1.7'))).toBe(true);
    expect(contentMatches('.pdf', Buffer.from('MZ not a pdf'))).toBe(false);
    expect(contentMatches('.mp4', Buffer.from('\0\0\0\x20ftypisom'))).toBe(true);
    expect(contentMatches('.webm', Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))).toBe(true);
  });
});
