import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { PlatformRole } from '../../common/constants/roles.enum';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { tenantFor } from '../../common/tenant/tenant-of';
import { JobRolesService } from './job-roles.service';
import {
  jobRoleSchema,
  JobRoleDto,
  provisionSchema,
  ProvisionDto,
  roleAssignmentSchema,
  RoleAssignmentDto,
  userJobRolesSchema,
  UserJobRolesDto,
} from './role-assignment.dto';

@ApiTags('Job roles & auto-enrolment')
@ApiBearerAuth()
@Roles(PlatformRole.ORG_ADMIN, PlatformRole.HR_MANAGER, PlatformRole.PLATFORM_ADMIN)
@Controller()
export class RoleAssignmentController {
  constructor(private readonly jobRoles: JobRolesService) {}

  @Get('job-roles')
  list(@CurrentUser() user: AuthenticatedUser, @Query('organizationId') org?: string) {
    return this.jobRoles.list(tenantFor(user, org));
  }

  @Get('job-roles/options')
  options(@CurrentUser() user: AuthenticatedUser, @Query('organizationId') org?: string) {
    return this.jobRoles.options(tenantFor(user, org));
  }

  @Get('job-roles/members')
  members(@CurrentUser() user: AuthenticatedUser, @Query('organizationId') org?: string) {
    return this.jobRoles.members(tenantFor(user, org));
  }

  @Post('job-roles')
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(jobRoleSchema)) dto: JobRoleDto,
    @Query('organizationId') org?: string,
  ) {
    return this.jobRoles.save(tenantFor(user, org), dto);
  }

  @Patch('job-roles/:id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(jobRoleSchema)) dto: JobRoleDto,
    @Query('organizationId') org?: string,
  ) {
    return this.jobRoles.save(tenantFor(user, org), dto, id);
  }

  @Delete('job-roles/:id')
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Query('organizationId') org?: string,
  ) {
    return this.jobRoles.remove(tenantFor(user, org), id);
  }

  @Put('job-roles/users/:userId')
  setUserRoles(
    @CurrentUser() user: AuthenticatedUser,
    @Param('userId') userId: string,
    @Body(new ZodValidationPipe(userJobRolesSchema)) dto: UserJobRolesDto,
    @Query('organizationId') org?: string,
  ) {
    return this.jobRoles.setUserRoles(tenantFor(user, org), userId, dto);
  }

  @Get('role-assignments')
  assignments(@CurrentUser() user: AuthenticatedUser, @Query('organizationId') org?: string) {
    return this.jobRoles.assignments(tenantFor(user, org));
  }

  @Post('role-assignments')
  @ApiOperation({ summary: 'Assign a course to a job role or department, and enrol those who match' })
  assign(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(roleAssignmentSchema)) dto: RoleAssignmentDto,
    @Query('organizationId') org?: string,
  ) {
    return this.jobRoles.createAssignment(tenantFor(user, org), dto);
  }

  @Delete('role-assignments/:id')
  unassign(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Query('organizationId') org?: string,
  ) {
    return this.jobRoles.removeAssignment(tenantFor(user, org), id);
  }

  @Post('provisioning/employees')
  @ApiOperation({ summary: 'CSV import / HR sync of employees, enrolled immediately' })
  provision(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(provisionSchema)) dto: ProvisionDto,
    @Query('organizationId') org?: string,
  ) {
    return this.jobRoles.provision(tenantFor(user, org), dto);
  }
}
