import { Injectable, Logger } from '@nestjs/common';
import {
  CompleteMultipartUploadCommand,
  CreateMultipartUploadCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
  UploadPartCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { createReadStream, createWriteStream } from 'fs';
import { copyFile, mkdir, readFile, readdir, rm, stat } from 'fs/promises';
import { dirname, extname, join, posix, resolve, sep } from 'path';
import { Readable } from 'stream';
import { pipeline } from 'stream/promises';
import { signGrant } from './media-signing';

export const PART_SIZE = 16 * 1024 * 1024;
const UPLOAD_TTL = 6 * 3600;
const READ_TTL = 6 * 3600;

const TYPES: Record<string, string> = {
  '.m3u8': 'application/vnd.apple.mpegurl',
  '.ts': 'video/mp2t',
  '.m4a': 'audio/mp4',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.json': 'application/json',
  '.vtt': 'text/vtt; charset=utf-8',
  '.pdf': 'application/pdf',
};
export const contentType = (key: string) => TYPES[extname(key).toLowerCase()] || 'application/octet-stream';

export interface MultipartTicket {
  uploadId: string;
  partSize: number;
  parts: { partNumber: number; url: string }[];
}

/**
 * Object storage under /t/{tenant}/… keys. STORAGE_PROVIDER=s3 uses S3 or MinIO; anything else
 * keeps files on local disk (development) and serves them through signed API links.
 */
@Injectable()
export class MediaStorage {
  private readonly logger = new Logger(MediaStorage.name);
  readonly useS3 = (process.env.MEDIA_STORAGE || 'local') === 's3';
  private readonly root = resolve(process.env.MEDIA_DIR || join(process.cwd(), 'storage', 'media'));
  private readonly bucket = process.env.STORAGE_BUCKET || 'proshikhon-assets';
  private s3Client?: S3Client;

  private get s3() {
    this.s3Client ??= new S3Client({
      endpoint: process.env.STORAGE_ENDPOINT || undefined,
      region: process.env.STORAGE_REGION || 'us-east-1',
      credentials: {
        accessKeyId: process.env.STORAGE_ACCESS_KEY || '',
        secretAccessKey: process.env.STORAGE_SECRET_KEY || '',
      },
      forcePathStyle: true,
    });
    return this.s3Client;
  }

  private apiBase() {
    const origin = (process.env.APP_URL || `http://localhost:${process.env.PORT || 4000}`).replace(/\/$/, '');
    return `${origin}/${process.env.API_PREFIX || 'api/v1'}`;
  }

  /** The file behind a key, refusing anything that would step outside the media folder. */
  localPath(key: string) {
    const path = resolve(this.root, key);
    if (!path.startsWith(this.root + sep)) throw new Error('Invalid media key');
    return path;
  }

  private partDir(uploadId: string) {
    if (!/^[A-Za-z0-9-]{8,200}$/.test(uploadId)) throw new Error('Invalid upload id');
    return join(this.root, '.uploads', uploadId);
  }

  async startUpload(key: string, mimeType: string, size: number, assetId: string): Promise<MultipartTicket> {
    const count = Math.max(1, Math.ceil(size / PART_SIZE));
    const numbers = Array.from({ length: count }, (_, i) => i + 1);
    if (!this.useS3) {
      const token = signGrant(assetId, UPLOAD_TTL, true);
      return {
        uploadId: assetId,
        partSize: PART_SIZE,
        parts: numbers.map((n) => ({ partNumber: n, url: `${this.apiBase()}/media-upload/${token}/${n}` })),
      };
    }
    const { UploadId } = await this.s3.send(
      new CreateMultipartUploadCommand({ Bucket: this.bucket, Key: key, ContentType: mimeType }),
    );
    const parts = await Promise.all(
      numbers.map(async (n) => ({
        partNumber: n,
        url: await getSignedUrl(
          this.s3,
          new UploadPartCommand({ Bucket: this.bucket, Key: key, UploadId, PartNumber: n }),
          { expiresIn: UPLOAD_TTL },
        ),
      })),
    );
    return { uploadId: UploadId!, partSize: PART_SIZE, parts };
  }

  /** Local driver only: stores one part of an upload, refusing more than a part's worth of bytes. */
  async writePart(uploadId: string, partNumber: number, body: Readable) {
    const dir = this.partDir(uploadId);
    await mkdir(dir, { recursive: true });
    let bytes = 0;
    const limit = async function* (source: AsyncIterable<Buffer>) {
      for await (const chunk of source) {
        bytes += chunk.length;
        if (bytes > PART_SIZE) throw new Error('Upload part is too large');
        yield chunk;
      }
    };
    await pipeline(body, limit, createWriteStream(join(dir, `part-${partNumber}`)));
    return bytes;
  }

  async finishUpload(key: string, uploadId: string, parts: { partNumber: number; etag?: string }[]) {
    if (this.useS3) {
      await this.s3.send(
        new CompleteMultipartUploadCommand({
          Bucket: this.bucket,
          Key: key,
          UploadId: uploadId,
          MultipartUpload: {
            Parts: [...parts]
              .sort((a, b) => a.partNumber - b.partNumber)
              .map((p) => ({ PartNumber: p.partNumber, ETag: p.etag })),
          },
        }),
      );
      return;
    }
    const dir = this.partDir(uploadId);
    const names = (await readdir(dir).catch(() => [])).filter((n) => /^part-\d+$/.test(n));
    if (!names.length) throw new Error('No uploaded data found');
    names.sort((a, b) => Number(a.slice(5)) - Number(b.slice(5)));
    const target = this.localPath(key);
    await mkdir(dirname(target), { recursive: true });
    const out = createWriteStream(target);
    for (const name of names) await pipeline(createReadStream(join(dir, name)), out, { end: false });
    await new Promise<void>((done, fail) =>
      out.end((error?: Error | null) => (error ? fail(error) : done())),
    );
    await rm(dir, { recursive: true, force: true });
  }

  async size(key: string): Promise<number> {
    if (!this.useS3) return (await stat(this.localPath(key))).size;
    const listed = await this.s3.send(
      new ListObjectsV2Command({ Bucket: this.bucket, Prefix: key, MaxKeys: 1 }),
    );
    return listed.Contents?.[0]?.Size ?? 0;
  }

  /** The first bytes of an object, to check what kind of file it really is. */
  async head(key: string, bytes = 8192): Promise<Buffer> {
    const chunks: Buffer[] = [];
    let stream: Readable;
    if (this.useS3) {
      const out = await this.s3.send(
        new GetObjectCommand({ Bucket: this.bucket, Key: key, Range: `bytes=0-${bytes - 1}` }),
      );
      stream = out.Body as Readable;
    } else {
      stream = createReadStream(this.localPath(key), { start: 0, end: bytes - 1 });
    }
    for await (const chunk of stream) chunks.push(chunk as Buffer);
    return Buffer.concat(chunks);
  }

  /** A whole (small) object in memory, or null when it does not exist. */
  async readBuffer(key: string): Promise<Buffer | null> {
    try {
      if (!this.useS3) return await readFile(this.localPath(key));
      const chunks: Buffer[] = [];
      for await (const chunk of await this.s3Body(key)) chunks.push(chunk as Buffer);
      return Buffer.concat(chunks);
    } catch {
      return null;
    }
  }

  async download(key: string, toFile: string) {
    await mkdir(dirname(toFile), { recursive: true });
    if (!this.useS3) return copyFile(this.localPath(key), toFile);
    const out = await this.s3.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
    await pipeline(out.Body as Readable, createWriteStream(toFile));
  }

  async put(key: string, fromFile: string) {
    if (!this.useS3) {
      const target = this.localPath(key);
      await mkdir(dirname(target), { recursive: true });
      return copyFile(fromFile, target);
    }
    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: createReadStream(fromFile),
        ContentLength: (await stat(fromFile)).size,
        ContentType: contentType(key),
      }),
    );
  }

  /** Uploads every file under a folder, keeping relative paths. */
  async putTree(prefix: string, fromDir: string) {
    for (const entry of await readdir(fromDir, { withFileTypes: true })) {
      const path = join(fromDir, entry.name);
      if (entry.isDirectory()) await this.putTree(posix.join(prefix, entry.name), path);
      else await this.put(posix.join(prefix, entry.name), path);
    }
  }

  async removePrefix(prefix: string) {
    if (!/^t\/[^/]+\/.+/.test(prefix)) throw new Error('Refusing to delete outside a tenant folder');
    if (!this.useS3) return rm(this.localPath(prefix), { recursive: true, force: true });
    const listed = await this.s3.send(new ListObjectsV2Command({ Bucket: this.bucket, Prefix: prefix }));
    if (!listed.Contents?.length) return;
    await this.s3.send(
      new DeleteObjectsCommand({
        Bucket: this.bucket,
        Delete: { Objects: listed.Contents.map((o) => ({ Key: o.Key! })) },
      }),
    );
  }

  /**
   * A short-lived link to read `key`. `scope` widens it to a folder, so that relative references
   * (HLS playlists, sprite sheets) resolve under the same link.
   */
  url(key: string, scope = key, ttlSec = READ_TTL) {
    return `${this.apiBase()}/media/${signGrant(scope, ttlSec)}/${key}`;
  }

  s3ReadUrl(key: string) {
    return getSignedUrl(this.s3, new GetObjectCommand({ Bucket: this.bucket, Key: key }), { expiresIn: 900 });
  }

  async s3Body(key: string) {
    const out = await this.s3.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
    return out.Body as Readable;
  }
}
