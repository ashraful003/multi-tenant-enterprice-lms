import { Module } from '@nestjs/common';
import { ModulesLessonsService } from './modules-lessons.service';
import { ModulesLessonsController } from './modules-lessons.controller';

@Module({
  controllers: [ModulesLessonsController],
  providers: [ModulesLessonsService],
  exports: [ModulesLessonsService],
})
export class ModulesLessonsModule {}
