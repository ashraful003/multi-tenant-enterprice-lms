import {
  BadRequestException,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Put,
  Req,
  Res,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { createReadStream } from 'fs';
import { stat } from 'fs/promises';
import { Public } from '../../common/decorators/roles.decorator';
import { readGrant } from './media-signing';
import { contentType, MediaStorage } from './media-storage';

/**
 * Serves and receives media through signed links only. There is no session here: the signature in
 * the path is the permission, and it names exactly what may be read or written.
 */
@ApiExcludeController()
@Public()
@SkipThrottle()
@Controller()
export class MediaController {
  constructor(private readonly storage: MediaStorage) {}

  @Put('media-upload/:token/:part')
  async upload(
    @Param('token') token: string,
    @Param('part') part: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const grant = readGrant(token);
    const partNumber = Number(part);
    if (!grant?.w) throw new ForbiddenException('This upload link is not valid any more');
    if (!Number.isInteger(partNumber) || partNumber < 1 || partNumber > 10000) {
      throw new BadRequestException('Bad part number');
    }
    try {
      const bytes = await this.storage.writePart(grant.p, partNumber, req);
      res.setHeader('ETag', `"${partNumber}-${bytes}"`);
      res.status(200).end();
    } catch (error) {
      throw new BadRequestException((error as Error).message);
    }
  }

  @Get('media/:token/*')
  async read(
    @Param('token') token: string,
    @Param('0') key: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const grant = readGrant(token);
    const inside = !!grant && !grant.w && (grant.p.endsWith('/') ? key.startsWith(grant.p) : key === grant.p);
    if (!inside || key.split('/').includes('..'))
      throw new ForbiddenException('This link is not valid any more');

    res.setHeader('Content-Type', contentType(key));
    res.setHeader('Cache-Control', 'private, max-age=3600');

    if (this.storage.useS3) {
      // playlists are passed through so their relative entries come back here; the rest redirects
      if (key.endsWith('.m3u8') || key.endsWith('.vtt')) return (await this.storage.s3Body(key)).pipe(res);
      return res.redirect(302, await this.storage.s3ReadUrl(key));
    }

    const file = this.storage.localPath(key);
    const info = await stat(file).catch(() => null);
    if (!info?.isFile()) return res.status(404).end();

    res.setHeader('Accept-Ranges', 'bytes');
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (!range || (!range[1] && !range[2])) {
      res.setHeader('Content-Length', info.size);
      return createReadStream(file).pipe(res);
    }
    const start = range[1] ? Number(range[1]) : Math.max(0, info.size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), info.size - 1) : info.size - 1;
    if (start > end || start >= info.size) {
      res.setHeader('Content-Range', `bytes */${info.size}`);
      return res.status(416).end();
    }
    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${end}/${info.size}`);
    res.setHeader('Content-Length', end - start + 1);
    return createReadStream(file, { start, end }).pipe(res);
  }
}
