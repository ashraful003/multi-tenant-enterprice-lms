import { Module } from '@nestjs/common';
import { FilesService } from './files.service';
import { FilesController } from './files.controller';
import { S3StorageService } from '../../integrations/storage/s3.service';

@Module({
  controllers: [FilesController],
  providers: [FilesService, S3StorageService],
  exports: [FilesService, S3StorageService],
})
export class FilesModule {}
