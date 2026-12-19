import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { AutoEnrollmentService } from './auto-enrollment.service';
import { JobRolesService } from './job-roles.service';
import { RoleAssignmentController } from './role-assignment.controller';

@Module({
  imports: [NotificationsModule],
  controllers: [RoleAssignmentController],
  providers: [AutoEnrollmentService, JobRolesService],
  exports: [AutoEnrollmentService],
})
export class RoleAssignmentModule {}
