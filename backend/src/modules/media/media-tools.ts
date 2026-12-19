import { execFile } from 'child_process';
import { existsSync, readdirSync } from 'fs';
import { delimiter, join } from 'path';

export type MediaTool = 'ffmpeg' | 'ffprobe' | 'pdftoppm' | 'soffice' | 'python';

const HINTS: Record<MediaTool, string> = {
  ffmpeg: 'Install FFmpeg or set FFMPEG_PATH.',
  ffprobe: 'Install FFmpeg or set FFPROBE_PATH.',
  pdftoppm: 'Install Poppler or set PDFTOPPM_PATH.',
  soffice: 'Install LibreOffice (needed for DOC, DOCX and PPTX) or set SOFFICE_PATH.',
  python: 'Install Python with PyMuPDF or set PYTHON_PATH.',
};

const exe = process.platform === 'win32' ? '.exe' : '';

/** Folders under `root` whose names match, one level deep. */
function matching(root: string, pattern: RegExp): string[] {
  if (!root || !existsSync(root)) return [];
  return readdirSync(root)
    .filter((name) => pattern.test(name))
    .map((name) => join(root, name));
}

/** Where the usual Windows installers put things, for a server started before PATH was updated. */
function windowsCandidates(tool: MediaTool): string[] {
  const local = process.env.LOCALAPPDATA || '';
  const packages = join(local, 'Microsoft', 'WinGet', 'Packages');
  if (tool === 'soffice') return ['C:\\Program Files\\LibreOffice\\program\\soffice.exe'];
  if (tool === 'python') {
    return matching(join(local, 'Programs', 'Python'), /^Python3\d+$/)
      .reverse()
      .map((dir) => join(dir, 'python.exe'));
  }
  if (tool === 'pdftoppm') {
    return matching(packages, /Poppler/i)
      .flatMap((dir) => matching(dir, /^poppler-/i))
      .map((dir) => join(dir, 'Library', 'bin', 'pdftoppm.exe'));
  }
  return matching(packages, /FFmpeg/i)
    .flatMap((dir) => matching(dir, /^ffmpeg-/i))
    .map((dir) => join(dir, 'bin', `${tool}.exe`));
}

const found = new Map<MediaTool, string>();

export function findTool(tool: MediaTool): string | null {
  const cached = found.get(tool);
  if (cached) return cached;
  const onPath = (process.env.PATH || '')
    .split(delimiter)
    // the Microsoft Store "python" stub is not an interpreter
    .filter((dir) => dir && !/WindowsApps/i.test(dir))
    .map((dir) => join(dir, `${tool}${exe}`));
  const candidates = [
    process.env[`${tool.toUpperCase()}_PATH`] || '',
    ...onPath,
    ...(process.platform === 'win32' ? windowsCandidates(tool) : ['/usr/bin/python3']),
  ];
  const hit = candidates.find((path) => path && existsSync(path)) || null;
  if (hit) found.set(tool, hit);
  return hit;
}

export class ToolMissingError extends Error {
  constructor(public tool: MediaTool) {
    super(`${tool} is not installed on the server. ${HINTS[tool]}`);
  }
}

export function runTool(
  tool: MediaTool,
  args: string[],
  options: { cwd?: string; timeoutMs?: number; binary?: boolean } = {},
): Promise<{ stdout: Buffer; stderr: string }> {
  const path = findTool(tool);
  if (!path) return Promise.reject(new ToolMissingError(tool));
  return new Promise((resolve, reject) => {
    execFile(
      path,
      args,
      {
        cwd: options.cwd,
        timeout: options.timeoutMs ?? 30 * 60_000,
        maxBuffer: 512 * 1024 * 1024,
        encoding: 'buffer',
        windowsHide: true,
      },
      (error, stdout, stderr) => {
        const text = stderr.toString('utf8');
        if (error)
          reject(
            new Error(`${tool} failed: ${text.trim().split('\n').slice(-4).join(' ') || error.message}`),
          );
        else resolve({ stdout, stderr: text });
      },
    );
  });
}

export async function probe(file: string) {
  const { stdout } = await runTool('ffprobe', [
    '-v',
    'error',
    '-print_format',
    'json',
    '-show_format',
    '-show_streams',
    file,
  ]);
  const info = JSON.parse(stdout.toString('utf8')) as {
    format?: { duration?: string };
    streams?: { codec_type: string; width?: number; height?: number }[];
  };
  const video = info.streams?.find((s) => s.codec_type === 'video' && s.height);
  return {
    durationSec: Number(info.format?.duration) || 0,
    width: video?.width ?? 0,
    height: video?.height ?? 0,
    hasAudio: !!info.streams?.some((s) => s.codec_type === 'audio'),
  };
}
