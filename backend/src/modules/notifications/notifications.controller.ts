import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UsePipes,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import {
  CreateNotificationDto,
  createNotificationSchema,
  UpdateNotificationPrefDto,
  updateNotificationPrefSchema,
} from './notifications.dto';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { PlatformRole } from '../../common/constants/roles.enum';

@ApiTags('Notifications')
@ApiBearerAuth()
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'Get current user notifications (with unread count)' })
  async getNotifications(
    @CurrentUser() user: AuthenticatedUser,
    @Query('unreadOnly') unreadOnly?: string,
  ) {
    const result = await this.notificationsService.getUserNotifications(
      user.id,
      user.role,
      user.organizationId,
      unreadOnly === 'true',
    );
    return { _message: 'Notifications retrieved', ...result };
  }

  @Post(':id/read')
  @ApiOperation({ summary: 'Mark a notification as read' })
  async markAsRead(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.notificationsService.markAsRead(id, user.id);
    return { _message: 'Notification marked as read' };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Remove a notification from my list' })
  async remove(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.notificationsService.markDeleted(id, user.id);
    return { _message: 'Notification removed' };
  }

  @Post('read-all')
  @ApiOperation({ summary: 'Mark all unread notifications as read' })
  async markAllAsRead(@CurrentUser() user: AuthenticatedUser) {
    const result = await this.notificationsService.markAllAsRead(
      user.id,
      user.role,
      user.organizationId,
    );
    return { _message: result.message };
  }

  @Post()
  @Roles(PlatformRole.PLATFORM_ADMIN, PlatformRole.ORG_ADMIN)
  @ApiOperation({ summary: 'Create and broadcast system or organizational notification' })
  @UsePipes(new ZodValidationPipe(createNotificationSchema))
  async createNotification(
    @Body() dto: CreateNotificationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    // If Org Admin, lock targetTenantId to own organization
    if (!user.isSuperAdmin && user.organizationId) {
      dto.targetTenantId = user.organizationId;
    }

    const created = await this.notificationsService.createNotification(dto);
    return { _message: 'Notification created successfully', ...created };
  }

  @Get('preferences')
  @ApiOperation({ summary: 'Get notification channels preferences' })
  async getPreferences(@CurrentUser() user: AuthenticatedUser) {
    const prefs = await this.notificationsService.getPreferences(user.id);
    return { _message: 'Preferences retrieved', items: prefs };
  }

  @Patch('preferences')
  @ApiOperation({ summary: 'Update notification preference' })
  @UsePipes(new ZodValidationPipe(updateNotificationPrefSchema))
  async updatePreference(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateNotificationPrefDto,
  ) {
    const updated = await this.notificationsService.updatePreference(user.id, dto);
    return { _message: 'Preference updated successfully', ...updated };
  }
}
