import {
  Controller,
  Get,
  Query,
  Param,
  ForbiddenException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { PlatformRole } from '../../common/constants/roles.enum';

@ApiTags('Platform & Org Administration')
@ApiBearerAuth()
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('dashboard')
  @Roles(PlatformRole.PLATFORM_ADMIN)
  @ApiOperation({ summary: 'Get global platform statistics and system health' })
  async getPlatformDashboard() {
    const stats = await this.adminService.getPlatformStats();
    return { _message: 'Platform statistics retrieved', ...stats };
  }

  @Get('audit-logs')
  @Roles(PlatformRole.PLATFORM_ADMIN, PlatformRole.ORG_ADMIN)
  @ApiOperation({ summary: 'View security and system audit logs' })
  async getAuditLogs(
    @CurrentUser() user: AuthenticatedUser,
    @Query('page') page = '1',
    @Query('limit') limit = '50',
  ) {
    const orgId = user.isSuperAdmin ? null : user.organizationId;
    return this.adminService.getAuditLogs(Number(page), Number(limit), orgId);
  }

  @Get('reports/organizations/:orgId')
  @Roles(PlatformRole.PLATFORM_ADMIN, PlatformRole.ORG_ADMIN, PlatformRole.HR_MANAGER)
  @ApiOperation({ summary: 'Get organizational learning and compliance report' })
  async getOrgReport(
    @Param('orgId') orgId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (!user.isSuperAdmin && user.organizationId !== orgId) {
      throw new ForbiddenException('Access denied to other organization reports');
    }
    const report = await this.adminService.getOrganizationReport(orgId);
    return { _message: 'Organization report retrieved', ...report };
  }
}
