import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UsePipes,
  UseGuards,
  ForbiddenException,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { OrganizationsService } from './organizations.service';
import { USER_JOB_ROLES_UPDATED } from '../role-assignment/auto-enrollment.service';
import {
  CreateOrganizationDto,
  createOrganizationSchema,
  UpdateOrganizationDto,
  updateOrganizationSchema,
  CreateDepartmentDto,
  createDepartmentSchema,
  InviteMemberDto,
  inviteMemberSchema,
  UpdateMemberDto,
  updateMemberSchema,
} from './organizations.dto';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { Roles, Public } from '../../common/decorators/roles.decorator';
import { PlatformRole } from '../../common/constants/roles.enum';
import { TenantGuard } from '../../common/guards/tenant.guard';

@ApiTags('Organizations & Tenants')
@ApiBearerAuth()
@UseGuards(TenantGuard)
@Controller('organizations')
export class OrganizationsController {
  constructor(
    private readonly orgService: OrganizationsService,
    private readonly events: EventEmitter2,
  ) {}

  @Public()
  @Get('directory')
  @ApiOperation({ summary: 'List all organizations directory for platform display' })
  async getDirectory() {
    return this.orgService.getDirectory();
  }

  @Post()
  @Roles(PlatformRole.PLATFORM_ADMIN)
  @ApiOperation({ summary: 'Create a new tenant organization (Platform Admin only)' })
  @UsePipes(new ZodValidationPipe(createOrganizationSchema))
  async createOrganization(@Body() dto: CreateOrganizationDto) {
    const org = await this.orgService.createOrganization(dto);
    return {
      _message: 'Organization created successfully',
      ...org,
    };
  }

  @Get()
  @Roles(PlatformRole.PLATFORM_ADMIN)
  @ApiOperation({ summary: 'List all organizations (Platform Admin only)' })
  async listOrganizations(
    @Query('page') page = '1',
    @Query('limit') limit = '20',
    @Query('search') search?: string,
  ) {
    return this.orgService.listOrganizations(Number(page), Number(limit), search);
  }

  @Get(':id')
  @Roles(PlatformRole.PLATFORM_ADMIN, PlatformRole.ORG_ADMIN, PlatformRole.HR_MANAGER)
  @ApiOperation({ summary: 'Get organization details and statistics' })
  async getOrganization(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (!user.isSuperAdmin && user.organizationId !== id) {
      throw new ForbiddenException('Access denied to other organizations');
    }
    const org = await this.orgService.getOrganizationById(id);
    return {
      _message: 'Organization retrieved successfully',
      ...org,
    };
  }

  @Patch(':id')
  @Roles(PlatformRole.PLATFORM_ADMIN, PlatformRole.ORG_ADMIN)
  @ApiOperation({ summary: 'Update organization branding, details, or settings' })
  @UsePipes(new ZodValidationPipe(updateOrganizationSchema))
  async updateOrganization(
    @Param('id') id: string,
    @Body() dto: UpdateOrganizationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (!user.isSuperAdmin && user.organizationId !== id) {
      throw new ForbiddenException('Access denied to modify other organizations');
    }
    const updated = await this.orgService.updateOrganization(id, dto);
    return {
      _message: 'Organization updated successfully',
      ...updated,
    };
  }

  @Post(':id/join-code')
  @HttpCode(HttpStatus.OK)
  @Roles(PlatformRole.PLATFORM_ADMIN, PlatformRole.ORG_ADMIN)
  @ApiOperation({ summary: 'Replace the code learners use to join this organization' })
  async rotateJoinCode(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    if (!user.isSuperAdmin && user.organizationId !== id) {
      throw new ForbiddenException('Access denied to change other organizations');
    }
    return { _message: 'Join code replaced', ...(await this.orgService.rotateJoinCode(id)) };
  }

  // Departments
  @Get(':id/departments')
  @Roles(PlatformRole.PLATFORM_ADMIN, PlatformRole.ORG_ADMIN, PlatformRole.HR_MANAGER, PlatformRole.TRAINER)
  @ApiOperation({ summary: 'List organization departments' })
  async listDepartments(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (!user.isSuperAdmin && user.organizationId !== id) {
      throw new ForbiddenException('Access denied');
    }
    const depts = await this.orgService.listDepartments(id);
    return { _message: 'Departments retrieved', items: depts };
  }

  @Post(':id/departments')
  @Roles(PlatformRole.PLATFORM_ADMIN, PlatformRole.ORG_ADMIN)
  @ApiOperation({ summary: 'Create a new department in organization' })
  @UsePipes(new ZodValidationPipe(createDepartmentSchema))
  async createDepartment(
    @Param('id') id: string,
    @Body() dto: CreateDepartmentDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (!user.isSuperAdmin && user.organizationId !== id) {
      throw new ForbiddenException('Access denied');
    }
    const dept = await this.orgService.createDepartment(id, dto);
    return { _message: 'Department created successfully', ...dept };
  }

  // Members / Employees
  @Get(':id/members')
  @Roles(PlatformRole.PLATFORM_ADMIN, PlatformRole.ORG_ADMIN, PlatformRole.HR_MANAGER)
  @ApiOperation({ summary: 'List organization members and employees' })
  async listMembers(
    @Param('id') id: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
    @Query('role') role?: string,
    @Query('search') search?: string,
    @CurrentUser() user?: AuthenticatedUser,
  ) {
    if (!user?.isSuperAdmin && user?.organizationId !== id) {
      throw new ForbiddenException('Access denied');
    }
    return this.orgService.listMembers(id, Number(page), Number(limit), role, search);
  }

  @Post(':id/members/invite')
  @Roles(PlatformRole.PLATFORM_ADMIN, PlatformRole.ORG_ADMIN, PlatformRole.HR_MANAGER)
  @ApiOperation({ summary: 'Invite new employee or trainer to organization' })
  @UsePipes(new ZodValidationPipe(inviteMemberSchema))
  async inviteMember(
    @Param('id') id: string,
    @Body() dto: InviteMemberDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (!user.isSuperAdmin && user.organizationId !== id) {
      throw new ForbiddenException('Access denied');
    }
    const member = await this.orgService.inviteMember(id, dto);
    this.events.emit(USER_JOB_ROLES_UPDATED, { tenantId: id, userId: (member as { userId: string }).userId });
    return { _message: 'Member invited successfully', ...member };
  }

  @Patch(':id/members/:membershipId')
  @Roles(PlatformRole.PLATFORM_ADMIN, PlatformRole.ORG_ADMIN, PlatformRole.HR_MANAGER)
  @ApiOperation({ summary: 'Update member role, department, or membership status' })
  @UsePipes(new ZodValidationPipe(updateMemberSchema))
  async updateMember(
    @Param('id') id: string,
    @Param('membershipId') membershipId: string,
    @Body() dto: UpdateMemberDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (!user.isSuperAdmin && user.organizationId !== id) {
      throw new ForbiddenException('Access denied');
    }
    const updated = await this.orgService.updateMember(id, membershipId, dto);
    return { _message: 'Member updated successfully', ...updated };
  }
}
