import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { mkdir, mkdtemp, rm } from 'fs/promises';
import { tmpdir } from 'os';
import { extname, join } from 'path';
import { TenantDb } from '../../database/tenant-db';
import { processDocument, scriptFrom } from './document-processing';
import { AssetJob, MediaJobs } from './media-jobs';
import { MediaStorage } from './media-storage';
import { processVideo } from './video-processing';

export const assetPrefix = (tenantId: string, assetId: string) => `t/${tenantId}/assets/${assetId}`;

/** Turns an uploaded file into something playable: HLS for video, page images for documents. */
@Injectable()
export class AssetProcessor implements OnApplicationBootstrap {
  private readonly logger = new Logger(AssetProcessor.name);

  constructor(
    private db: TenantDb,
    private storage: MediaStorage,
    private jobs: MediaJobs,
  ) {}

  onApplicationBootstrap() {
    this.jobs.process((job) => this.run(job));
    void this.resume().catch((error: Error) =>
      this.logger.warn(`Could not resume media jobs: ${error.message}`),
    );
  }

  /** Jobs held in memory are lost on restart; queue anything left unfinished again. */
  private async resume() {
    for (const tenantId of await this.db.tenantIds()) {
      const stuck = await this.db.run(tenantId, (tx) =>
        tx.mediaAsset.findMany({
          where: { processingStatus: { in: ['QUEUED', 'PROCESSING'] } },
          select: { id: true },
        }),
      );
      for (const asset of stuck) await this.jobs.add({ tenantId, assetId: asset.id });
    }
  }

  async run({ tenantId, assetId }: AssetJob) {
    const asset = await this.db.run(tenantId, (tx) => tx.mediaAsset.findUnique({ where: { id: assetId } }));
    if (!asset || asset.processingStatus === 'READY') return;
    const mark = (data: Record<string, unknown>) =>
      this.db.run(tenantId, (tx) => tx.mediaAsset.update({ where: { id: assetId }, data }));

    await mark({ processingStatus: 'PROCESSING', processingError: null });
    const work = await mkdtemp(join(tmpdir(), 'proshikhon-media-'));
    const prefix = assetPrefix(tenantId, assetId);
    try {
      const source = join(work, `source${extname(asset.rawS3Key)}`);
      await this.storage.download(asset.rawS3Key, source);
      const out = join(work, 'out');

      if (asset.assetType === 'VIDEO') {
        const video = await processVideo(source, out);
        await this.storage.putTree(prefix, out);
        await mark({
          processingStatus: 'READY',
          totalDurationSec: video.durationSec,
          hlsManifestUrl: `${prefix}/hls/master.m3u8`,
          audioKey: video.hasAudio ? `${prefix}/audio.m4a` : null,
          waveformPeaksKey: `${prefix}/peaks.json`,
          thumbnailVttKey: `${prefix}/thumbnails.vtt`,
        });
      } else {
        await mkdir(out, { recursive: true });
        const pages = await processDocument(source, out);
        await this.storage.putTree(`${prefix}/slides`, join(out, 'slides'));
        await this.db.run(tenantId, async (tx) => {
          await tx.documentSlide.deleteMany({ where: { mediaAssetId: assetId } });
          await tx.documentSlide.createMany({
            data: pages.map((page) => ({
              tenantId,
              mediaAssetId: assetId,
              pageNumber: page.pageNumber,
              imageS3Key: `${prefix}/slides/page_${page.pageNumber}.webp`,
              extractedText: page.text,
              narrationScript: scriptFrom(page.text),
            })),
          });
        });
        await mark({ processingStatus: 'READY', pageCount: pages.length });
      }
    } catch (error) {
      this.logger.error(`Processing ${assetId} failed: ${(error as Error).message}`);
      await mark({ processingStatus: 'FAILED', processingError: (error as Error).message.slice(0, 500) });
    } finally {
      await rm(work, { recursive: true, force: true });
    }
  }
}
