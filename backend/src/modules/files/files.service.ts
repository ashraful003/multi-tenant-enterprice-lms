import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { S3StorageService } from '../../integrations/storage/s3.service';
import { RequestUploadUrlDto } from './files.dto';
import { randomBytes } from 'crypto';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class FilesService {
  constructor(
    private prisma: PrismaService,
    private s3: S3StorageService,
    private config: ConfigService,
  ) {}

  async createUploadTicket(dto: RequestUploadUrlDto, userId: string, orgId?: string | null) {
    const bucket = this.config.get<string>('storage.bucket') || 'proshikhon-assets';
    const ext = dto.fileName.split('.').pop() || 'bin';
    const randomName = `${Date.now()}-${randomBytes(8).toString('hex')}.${ext}`;
    const storageKey = `${dto.folder}/${randomName}`;

    // Generate presigned upload URL
    const uploadUrl = await this.s3.getPresignedUploadUrl(storageKey, dto.mimeType);

    // Save the metadata
    const fileAsset = await this.prisma.fileAsset.create({
      data: {
        originalName: dto.fileName,
        mimeType: dto.mimeType,
        sizeBytes: dto.sizeBytes,
        storageKey,
        bucket,
        isPrivate: dto.isPrivate,
        uploadedById: userId,
        organizationId: orgId,
        folder: dto.folder,
        publicUrl: !dto.isPrivate ? this.s3.getPublicUrl(storageKey) : null,
      },
    });

    return {
      fileId: fileAsset.id,
      uploadUrl,
      storageKey,
      publicUrl: fileAsset.publicUrl,
      expiresIn: 900,
    };
  }

  async getFileMetadata(id: string) {
    const file = await this.prisma.fileAsset.findUnique({ where: { id } });
    if (!file) throw new NotFoundException('File not found');
    return file;
  }

  async getDownloadUrl(id: string, userId?: string, isSuperAdmin = false) {
    const file = await this.getFileMetadata(id);

    if (file.isPrivate) {
      if (!isSuperAdmin && file.uploadedById !== userId) {
        throw new ForbiddenException('You do not have permission to download this private file');
      }
      const downloadUrl = await this.s3.getPresignedDownloadUrl(file.storageKey);
      return { downloadUrl };
    }

    return { downloadUrl: file.publicUrl || this.s3.getPublicUrl(file.storageKey) };
  }
}
