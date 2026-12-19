import { Module } from '@nestjs/common';
import { ServiceKeyGuard } from '../../common/guards/service-key.guard';
import { LearningRecordsController } from './learning-records.controller';
import { LearningRecordsService } from './learning-records.service';

@Module({
  controllers: [LearningRecordsController],
  providers: [LearningRecordsService, ServiceKeyGuard],
})
export class LearningRecordsModule {}
