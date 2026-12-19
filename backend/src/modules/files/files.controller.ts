import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  UsePipes,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { FilesService } from './files.service';
import { RequestUploadUrlDto, requestUploadUrlSchema } from './files.dto';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/roles.decorator';

@ApiTags('File Storage (S3)')
@Controller('files')
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Post('upload-ticket')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Request presigned S3 upload URL for direct client upload' })
  @UsePipes(new ZodValidationPipe(requestUploadUrlSchema))
  async getUploadTicket(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: RequestUploadUrlDto,
  ) {
    const result = await this.filesService.createUploadTicket(
      dto,
      user.id,
      user.organizationId,
    );
    return { _message: 'Upload ticket generated', ...result };
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get file metadata and public URL' })
  async getFileMetadata(@Param('id') id: string) {
    const meta = await this.filesService.getFileMetadata(id);
    return { _message: 'File metadata retrieved', ...meta };
  }

  @Get(':id/download')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get signed download URL for private files' })
  async getDownloadUrl(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const result = await this.filesService.getDownloadUrl(
      id,
      user.id,
      user.isSuperAdmin,
    );
    return { _message: 'Download URL generated', ...result };
  }
}
