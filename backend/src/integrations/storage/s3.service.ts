import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

@Injectable()
export class S3StorageService {
  private readonly logger = new Logger(S3StorageService.name);
  private readonly s3Client: S3Client;
  private readonly bucket: string;
  private readonly publicUrl: string;

  constructor(private config: ConfigService) {
    this.bucket = this.config.get<string>('storage.bucket') || 'proshikhon-assets';
    this.publicUrl = this.config.get<string>('storage.publicUrl') || '';

    this.s3Client = new S3Client({
      endpoint: this.config.get<string>('storage.endpoint'),
      region: this.config.get<string>('storage.region') || 'us-east-1',
      credentials: {
        accessKeyId: this.config.get<string>('storage.accessKey') || '',
        secretAccessKey: this.config.get<string>('storage.secretKey') || '',
      },
      forcePathStyle: true, // Required for MinIO and custom S3 endpoints
      tls: this.config.get<boolean>('storage.useSsl') || false,
    });
  }

  /**
   * Generate short-lived presigned URL for direct client uploads
   */
  async getPresignedUploadUrl(
    storageKey: string,
    mimeType: string,
    expiresInSeconds = 900,
  ): Promise<string> {
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: storageKey,
      ContentType: mimeType,
    });

    return getSignedUrl(this.s3Client, command, { expiresIn: expiresInSeconds });
  }

  /**
   * Generate secure signed URL for reading/downloading private files
   */
  async getPresignedDownloadUrl(storageKey: string, expiresInSeconds = 3600): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: storageKey,
    });

    return getSignedUrl(this.s3Client, command, { expiresIn: expiresInSeconds });
  }

  /**
   * Delete object from bucket
   */
  async deleteObject(storageKey: string): Promise<void> {
    const command = new DeleteObjectCommand({
      Bucket: this.bucket,
      Key: storageKey,
    });

    await this.s3Client.send(command);
  }

  getPublicUrl(storageKey: string): string {
    if (this.publicUrl) {
      return `${this.publicUrl}/${storageKey}`;
    }
    return `/${this.bucket}/${storageKey}`;
  }
}
