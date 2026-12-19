export const MAX_FILE_MB = 50;
export const MAX_FILE_BYTES = MAX_FILE_MB * 1024 * 1024;
export const TEXT_MIN = 20;
export const TEXT_MAX = 5000;
export const ATTEMPTS_ALLOWED = 1;

export interface AssignmentSubmission {
  id: number;
  kind: "file" | "text";
  fileName: string | null;
  fileSize: number | null;
  text: string | null;
  submittedAt: string;
}

export interface SubmissionResponse {
  submission: AssignmentSubmission | null;
  attemptsUsed: number;
  attemptsAllowed: number;
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
