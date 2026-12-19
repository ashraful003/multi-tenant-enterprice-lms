import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { extname } from 'path';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { TenantDb } from '../../database/tenant-db';
import { assetPrefix } from '../media/asset-processor';
import { MediaJobs } from '../media/media-jobs';
import { MediaStorage } from '../media/media-storage';
import { UploadCompleteDto, UploadInitDto } from './authoring.dto';
import { classifyUpload, contentMatches } from './media-files';

/** A link that also covers the key's folder, so playlists and sprite sheets resolve beside it. */
const folderOf = (key: string) => key.slice(0, key.lastIndexOf('/') + 1);

@Injectable()
export class MediaUploadService {
  constructor(
    private db: TenantDb,
    private storage: MediaStorage,
    private jobs: MediaJobs,
  ) {}

  /** §5.1 step 2: registers the asset and returns signed multipart upload links. */
  async init(user: AuthenticatedUser, tenantId: string, dto: UploadInitDto) {
    const kind = classifyUpload(dto.filename, dto.sizeBytes);
    if ('error' in kind) throw new BadRequestException({ code: 'UNSUPPORTED_FILE', message: kind.error });
    const assetId = randomUUID();
    const rawS3Key = `t/${tenantId}/raw/${assetId}${kind.extension}`;
    await this.db.run(tenantId, (tx) =>
      tx.mediaAsset.create({
        data: {
          id: assetId,
          tenantId,
          uploadedBy: user.id,
          assetType: kind.kind!,
          originalFilename: dto.filename,
          mimeType: dto.mimeType,
          fileSizeBytes: BigInt(dto.sizeBytes),
          rawS3Key,
        },
      }),
    );
    const ticket = await this.storage.startUpload(rawS3Key, dto.mimeType, dto.sizeBytes, assetId);
    return { assetId, ...ticket };
  }

  private async find(tenantId: string, assetId: string) {
    const asset = await this.db.run(tenantId, (tx) =>
      tx.mediaAsset.findFirst({ where: { id: assetId, tenantId } }),
    );
    if (!asset) throw new NotFoundException('File not found');
    return asset;
  }

  private mark(tenantId: string, assetId: string, data: Record<string, unknown>) {
    return this.db.run(tenantId, (tx) => tx.mediaAsset.update({ where: { id: assetId }, data }));
  }

  private async fail(tenantId: string, assetId: string, code: string, message: string): Promise<never> {
    await this.mark(tenantId, assetId, { processingStatus: 'FAILED', processingError: message });
    throw new BadRequestException({ code, message });
  }

  /** §5.1 step 3: assembles the upload, checks magic bytes and queues processing. */
  async complete(tenantId: string, assetId: string, dto: UploadCompleteDto) {
    const asset = await this.find(tenantId, assetId);
    if (asset.processingStatus !== 'UPLOADING' && asset.processingStatus !== 'FAILED') {
      return { assetId, status: asset.processingStatus };
    }
    if (asset.processingStatus === 'UPLOADING') {
      try {
        await this.storage.finishUpload(
          asset.rawS3Key,
          this.storage.useS3 ? dto.uploadId : assetId,
          dto.parts as { partNumber: number; etag?: string }[],
        );
      } catch (error) {
        throw new BadRequestException({ code: 'UPLOAD_INCOMPLETE', message: (error as Error).message });
      }
    }
    const size = await this.storage.size(asset.rawS3Key).catch(() => 0);
    if (BigInt(size) !== asset.fileSizeBytes) {
      await this.fail(
        tenantId,
        assetId,
        'UPLOAD_INCOMPLETE',
        'The upload was incomplete. Upload the file again.',
      );
    }
    if (!contentMatches(extname(asset.rawS3Key), await this.storage.head(asset.rawS3Key, 16))) {
      await this.fail(
        tenantId,
        assetId,
        'INVALID_FILE_CONTENT',
        'That file is not a valid video or document.',
      );
    }
    await this.mark(tenantId, assetId, { processingStatus: 'QUEUED', processingError: null });
    await this.jobs.add({ tenantId, assetId });
    return { assetId, status: 'QUEUED' };
  }

  private describe(asset: Awaited<ReturnType<MediaUploadService['find']>>) {
    return {
      id: asset.id,
      filename: asset.originalFilename,
      type: asset.assetType,
      sizeBytes: Number(asset.fileSizeBytes),
      status: asset.processingStatus,
      error: asset.processingError,
      durationSec: asset.totalDurationSec,
      pageCount: asset.pageCount,
      createdAt: asset.createdAt,
    };
  }

  async list(tenantId: string) {
    const assets = await this.db.run(tenantId, (tx) =>
      tx.mediaAsset.findMany({ where: { tenantId }, orderBy: { createdAt: 'desc' }, take: 200 }),
    );
    return assets.map((a) => this.describe(a));
  }

  /** The asset with short-lived links to its renditions or slides, for the studio. */
  async detail(tenantId: string, assetId: string) {
    const asset = await this.find(tenantId, assetId);
    const slides = await this.db.run(tenantId, (tx) =>
      tx.documentSlide.findMany({ where: { mediaAssetId: assetId }, orderBy: { pageNumber: 'asc' } }),
    );
    const link = (key: string | null) => (key ? this.storage.url(key, folderOf(key)) : null);
    // one link for the whole video folder, so the HLS renditions and sprite resolve under it
    const videoRoot = asset.hlsManifestUrl?.replace(/hls\/master\.m3u8$/, '');
    const video = (key: string | null) => (key && videoRoot ? this.storage.url(key, videoRoot) : null);
    return {
      ...this.describe(asset),
      hlsUrl: video(asset.hlsManifestUrl),
      peaksUrl: video(asset.waveformPeaksKey),
      thumbnailsUrl: video(asset.thumbnailVttKey),
      slides: slides.map((s) => ({
        id: s.id,
        pageNumber: s.pageNumber,
        segmentId: s.segmentId,
        imageUrl: link(s.imageS3Key),
        narrationScript: s.narrationScript,
        voiceoverMode: s.voiceoverMode?.toLowerCase() ?? null,
        audioUrl: link(s.audioS3Key),
        audioDurationSec: s.audioDurationSec,
        captionsUrl: link(s.captionVttKey),
      })),
    };
  }

  async remove(tenantId: string, assetId: string) {
    await this.find(tenantId, assetId);
    const asset = await this.db.run(tenantId, async (tx) => {
      const used = await tx.moduleSegment.count({ where: { mediaAssetId: assetId } });
      if (used) throw new ConflictException('This file is used by a module. Remove its segments first.');
      return tx.mediaAsset.delete({ where: { id: assetId } });
    });
    // copies made for new course versions share files, so only delete what nothing else points at
    const shared = await this.db.run(tenantId, (tx) =>
      tx.mediaAsset.count({ where: { rawS3Key: asset.rawS3Key } }),
    );
    if (!shared) {
      const original = asset.rawS3Key.match(/raw\/([^/.]+)\./)?.[1] ?? assetId;
      await this.storage.removePrefix(assetPrefix(tenantId, original));
      await this.storage.removePrefix(asset.rawS3Key);
    }
    return { id: assetId };
  }
}
