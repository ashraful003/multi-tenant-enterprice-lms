import { UnprocessableEntityException } from '@nestjs/common';
import { Tx } from '../../database/tenant-db';

/**
 * §1.3 / §5.1 publish gate: every slide a learner would see must have narration, and every segment
 * must be playable. Call it before any path that makes content visible.
 */
export async function assertModulesPublishable(tx: Tx, moduleIds: string[]) {
  const segments = await tx.moduleSegment.findMany({
    where: { moduleId: { in: moduleIds } },
    include: { asset: true, slides: true, quiz: { include: { _count: { select: { questions: true } } } } },
    orderBy: [{ moduleId: 'asc' }, { sortOrder: 'asc' }],
  });

  const silent = segments
    .flatMap((s) => s.slides)
    .filter((slide) => !slide.audioS3Key || slide.audioDurationSec <= 0)
    .sort((a, b) => a.pageNumber - b.pageNumber);
  if (silent.length) {
    throw new UnprocessableEntityException({
      code: 'VOICEOVER_MISSING',
      message: `Add narration to page(s) ${silent.map((s) => s.pageNumber).join(', ')} before publishing`,
      details: { slideIds: silent.map((s) => s.id), pageNumbers: silent.map((s) => s.pageNumber) },
    });
  }

  const problems: string[] = [];
  for (const segment of segments) {
    if (segment.asset.processingStatus !== 'READY')
      problems.push(`"${segment.title}": its file is not ready`);
    if (segment.segmentType === 'DOC_SLIDE_GROUP') {
      const expected = segment.slideEndPage! - segment.slideStartPage! + 1;
      if (segment.slides.length !== expected) problems.push(`"${segment.title}": save the segments again`);
    }
    if (segment.effectiveDurationSec <= 0) problems.push(`"${segment.title}": it has no length`);
    if (segment.quiz && !segment.quiz._count.questions)
      problems.push(`"${segment.title}": its quiz has no questions`);
  }
  if (problems.length) {
    throw new UnprocessableEntityException({
      code: 'MODULE_NOT_PUBLISHABLE',
      message: problems.join('; '),
      details: { problems },
    });
  }
  return segments;
}

/** Keeps a document segment's length equal to its narration (or the trainer's longer minimum). */
export async function refreshSegmentDuration(tx: Tx, segmentId: string | null) {
  if (!segmentId) return;
  const segment = await tx.moduleSegment.findUnique({ where: { id: segmentId }, include: { slides: true } });
  if (!segment || segment.segmentType !== 'DOC_SLIDE_GROUP') return;
  const audio = segment.slides.reduce((sum, s) => sum + s.audioDurationSec, 0);
  await tx.moduleSegment.update({
    where: { id: segmentId },
    data: { effectiveDurationSec: Math.round(Math.max(audio, segment.minDwellOverrideSec ?? 0) * 100) / 100 },
  });
}
