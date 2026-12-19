import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { mkdtemp, rm, writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import { TenantDb } from '../../database/tenant-db';
import { assetPrefix } from '../media/asset-processor';
import { encodeNarration } from '../media/audio-processing';
import { captionsVtt } from '../media/captions';
import { MediaStorage } from '../media/media-storage';
import { probe } from '../media/media-tools';
import { TtsService } from '../media/tts/tts.providers';
import { assertSlideEditable } from './authoring-access';
import { TtsDto } from './authoring.dto';
import { refreshSegmentDuration } from './publish-gate';

type Mode = 'RECORDED' | 'UPLOADED' | 'AI_TTS';

interface Slide {
  id: string;
  mediaAssetId: string;
  segmentId: string | null;
  narrationScript: string | null;
}

/** §5.1: the three narration modes. Audio always ends up as loudness-normalised MP3 with a length. */
@Injectable()
export class VoiceoverService {
  constructor(
    private db: TenantDb,
    private storage: MediaStorage,
    private tts: TtsService,
  ) {}

  private slide(tenantId: string, slideId: string) {
    return this.db.run(tenantId, async (tx) => {
      const slide = await tx.documentSlide.findFirst({ where: { id: slideId, tenantId } });
      if (!slide) throw new NotFoundException('Slide not found');
      await assertSlideEditable(tx, slide.segmentId);
      return slide;
    });
  }

  private async withWorkDir<T>(work: (dir: string) => Promise<T>) {
    const dir = await mkdtemp(join(tmpdir(), 'proshikhon-audio-'));
    try {
      return await work(dir);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }

  /** Encodes `source` and attaches it to the slide. */
  private async attach(
    tenantId: string,
    slide: Slide,
    source: string,
    dir: string,
    mode: Mode,
    extra: { trim?: { start?: number; end?: number }; voiceId?: string } = {},
  ) {
    const target = join(dir, `${slide.id}.mp3`);
    let durationSec: number;
    try {
      durationSec = await encodeNarration(source, target, extra.trim);
    } catch (error) {
      throw new UnprocessableEntityException({
        code: 'BAD_AUDIO',
        message: `That audio could not be used: ${(error as Error).message}`,
      });
    }
    const base = `${assetPrefix(tenantId, slide.mediaAssetId)}/audio/${slide.id}-${Date.now()}`;
    await this.storage.put(`${base}.mp3`, target);
    let captionKey: string | null = null;
    if (slide.narrationScript?.trim()) {
      captionKey = `${base}.vtt`;
      const vtt = join(dir, `${slide.id}.vtt`);
      await writeFile(vtt, captionsVtt(slide.narrationScript, durationSec), 'utf8');
      await this.storage.put(captionKey, vtt);
    }
    await this.db.run(tenantId, async (tx) => {
      await tx.documentSlide.update({
        where: { id: slide.id },
        data: {
          audioS3Key: `${base}.mp3`,
          audioDurationSec: durationSec,
          captionVttKey: captionKey,
          voiceoverMode: mode,
          ttsVoiceId: extra.voiceId ?? null,
        },
      });
      await refreshSegmentDuration(tx, slide.segmentId);
    });
    return { slideId: slide.id, durationSec, voiceoverMode: mode.toLowerCase() };
  }

  /** Modes 1 and 2: a microphone recording (optionally trimmed) or an audio file for one slide. */
  async upload(
    tenantId: string,
    slideId: string,
    file: string,
    mode: 'RECORDED' | 'UPLOADED',
    trim: { start?: number; end?: number },
  ) {
    const slide = await this.slide(tenantId, slideId);
    return this.withWorkDir((dir) => this.attach(tenantId, slide, file, dir, mode, { trim }));
  }

  async updateScript(tenantId: string, slideId: string, narrationScript: string) {
    const slide = await this.slide(tenantId, slideId);
    await this.db.run(tenantId, (tx) =>
      tx.documentSlide.update({ where: { id: slide.id }, data: { narrationScript } }),
    );
    return { slideId, narrationScript };
  }

  async removeAudio(tenantId: string, slideId: string) {
    const slide = await this.slide(tenantId, slideId);
    await this.db.run(tenantId, async (tx) => {
      await tx.documentSlide.update({
        where: { id: slide.id },
        data: {
          audioS3Key: null,
          audioDurationSec: 0,
          captionVttKey: null,
          voiceoverMode: null,
          ttsVoiceId: null,
        },
      });
      await refreshSegmentDuration(tx, slide.segmentId);
    });
    return { slideId };
  }

  private speak(tenantId: string, slide: Slide, dto: TtsDto) {
    const text = slide.narrationScript?.trim();
    if (!text) {
      throw new BadRequestException({
        code: 'EMPTY_SCRIPT',
        message: 'Write a narration script for this slide first',
      });
    }
    const { provider, voice } = this.tts.pick(dto.language, dto.voiceId);
    return this.withWorkDir(async (dir) => {
      let speech: string;
      try {
        speech = await provider.synthesize({ text, voice, rate: dto.rate }, dir);
      } catch (error) {
        throw new UnprocessableEntityException({ code: 'TTS_FAILED', message: (error as Error).message });
      }
      return this.attach(tenantId, slide, speech, dir, 'AI_TTS', { voiceId: voice.id });
    });
  }

  /** Mode 3: synthesise one slide, saving an edited script first. */
  async synthesize(tenantId: string, slideId: string, dto: TtsDto) {
    const slide = await this.slide(tenantId, slideId);
    if (dto.narrationScript !== undefined) {
      await this.updateScript(tenantId, slideId, dto.narrationScript);
      slide.narrationScript = dto.narrationScript;
    }
    return this.speak(tenantId, slide, dto);
  }

  /** "Generate All Missing Slides". */
  async synthesizeMissing(tenantId: string, assetId: string, dto: TtsDto) {
    const [asset, slides] = await this.db.run(tenantId, (tx) =>
      Promise.all([
        tx.mediaAsset.findFirst({ where: { id: assetId, tenantId }, select: { id: true } }),
        tx.documentSlide.findMany({
          where: { mediaAssetId: assetId, tenantId, audioS3Key: null },
          orderBy: { pageNumber: 'asc' },
        }),
      ]),
    );
    if (!asset) throw new NotFoundException('Document not found');
    this.tts.pick(dto.language, dto.voiceId);
    let generated = 0;
    const skipped: number[] = [];
    for (const found of slides) {
      if (!found.narrationScript?.trim()) {
        skipped.push(found.pageNumber);
        continue;
      }
      await this.speak(tenantId, await this.slide(tenantId, found.id), dto);
      generated++;
    }
    return { generated, skippedPagesWithoutScript: skipped };
  }

  /**
   * "Sync Timings": one continuous recording plus the moment each slide began. Slice i runs from
   * cue i to cue i+1 (the last one to the end) and becomes that page's narration.
   */
  async syncTimings(tenantId: string, assetId: string, file: string, cues: number[], startPage: number) {
    const slides = await this.db.run(tenantId, (tx) =>
      tx.documentSlide.findMany({
        where: { mediaAssetId: assetId, tenantId },
        orderBy: { pageNumber: 'asc' },
      }),
    );
    if (!slides.length) throw new NotFoundException('Document not found');
    const { durationSec } = await probe(file);
    const increasing = cues.every(
      (cue, i) => cue >= 0 && cue < durationSec && (i === 0 || cue > cues[i - 1] + 0.3),
    );
    const targets = slides.filter((s) => s.pageNumber >= startPage).slice(0, cues.length);
    if (!cues.length || !increasing || targets.length !== cues.length) {
      throw new BadRequestException({
        code: 'BAD_CUES',
        message: 'Each slide needs one start time, in order, inside the recording',
      });
    }
    // check every slide first, so a locked one does not leave the set half-replaced
    for (const target of targets) await this.slide(tenantId, target.id);
    return this.withWorkDir(async (dir) => {
      const results = [];
      for (const [i, target] of targets.entries()) {
        const done = await this.attach(tenantId, target, file, dir, 'UPLOADED', {
          trim: { start: cues[i], end: cues[i + 1] ?? durationSec },
        });
        results.push({ ...done, pageNumber: target.pageNumber });
      }
      return results;
    });
  }
}
