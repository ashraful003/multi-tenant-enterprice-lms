import { mkdir, readdir, rm } from 'fs/promises';
import { basename, extname, join, resolve } from 'path';
import { pathToFileURL } from 'url';
import { runTool } from './media-tools';

export const MAX_PAGES = 300;

/** Plain narration text from page text: joins wrapped lines, keeps paragraph breaks. */
export function scriptFrom(text: string): string {
  return text
    .split(/\n\s*\n/)
    .map((block) =>
      block
        .replace(/-\n(?=[a-z])/g, '')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter(Boolean)
    .join('\n\n')
    .slice(0, 5000);
}

/** §5.1 Document worker: Office → PDF → one WebP per page, with the page text for narration. */
export async function processDocument(source: string, outDir: string) {
  let pdf = source;
  if (extname(source).toLowerCase() !== '.pdf') {
    // a private profile folder lets conversions run while LibreOffice is open on the desktop
    const profile = pathToFileURL(join(outDir, 'office-profile')).href;
    await runTool(
      'soffice',
      [`-env:UserInstallation=${profile}`, '--headless', '--convert-to', 'pdf', '--outdir', outDir, source],
      { timeoutMs: 10 * 60_000 },
    );
    pdf = join(outDir, `${basename(source, extname(source))}.pdf`);
    await rm(join(outDir, 'office-profile'), { recursive: true, force: true });
  }

  const extractor = resolve(process.cwd(), 'scripts', 'extract_text.py');
  const { stdout } = await runTool('python', ['-I', extractor, pdf], { timeoutMs: 5 * 60_000 });
  const texts = JSON.parse(stdout.toString('utf8')) as string[];
  if (!texts.length) throw new Error('The document has no pages');
  if (texts.length > MAX_PAGES)
    throw new Error(`The document has ${texts.length} pages; the limit is ${MAX_PAGES}`);

  const raster = join(outDir, 'raster');
  const slides = join(outDir, 'slides');
  await mkdir(raster, { recursive: true });
  await mkdir(slides, { recursive: true });
  await runTool('pdftoppm', ['-r', '150', '-png', pdf, join(raster, 'page')]);
  const images = (await readdir(raster))
    .filter((name) => name.endsWith('.png'))
    .sort((a, b) => Number(a.match(/(\d+)\.png$/)![1]) - Number(b.match(/(\d+)\.png$/)![1]));
  for (const [index, image] of images.entries()) {
    await runTool('ffmpeg', [
      '-y',
      '-i',
      join(raster, image),
      '-c:v',
      'libwebp',
      '-quality',
      '85',
      join(slides, `page_${index + 1}.webp`),
    ]);
  }
  await rm(raster, { recursive: true, force: true });

  return images.map((_, index) => ({ pageNumber: index + 1, text: texts[index] || '' }));
}
