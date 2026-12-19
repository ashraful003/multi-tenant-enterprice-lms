import {
  Controller,
  Get,
  Patch,
  Body,
  Query,
  UsePipes,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import {
  UpdateProfileDto,
  updateProfileSchema,
  UpdateAccountSettingsDto,
  updateAccountSettingsSchema,
  QueryUsersDto,
  queryUsersSchema,
} from './users.dto';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { Roles, Public } from '../../common/decorators/roles.decorator';
import { PlatformRole } from '../../common/constants/roles.enum';

@ApiTags('Users & Profile')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Public()
  @Get('learners')
  @ApiOperation({ summary: 'List platform learners' })
  async listLearners() {
    return this.usersService.getLearnersDirectory();
  }

  @Get('profile')
  @ApiOperation({ summary: 'Get current user profile' })
  async getProfile(@CurrentUser() user: AuthenticatedUser) {
    const profile = await this.usersService.getProfile(user.id);
    return {
      _message: 'Profile retrieved successfully',
      ...profile,
    };
  }

  @Patch('profile')
  @ApiOperation({ summary: 'Update personal profile details' })
  @UsePipes(new ZodValidationPipe(updateProfileSchema))
  async updateProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateProfileDto,
  ) {
    const updated = await this.usersService.updateProfile(user.id, dto);
    return {
      _message: 'Profile updated successfully',
      ...updated,
    };
  }

  @Patch('settings')
  @ApiOperation({ summary: 'Update user account preferences (theme, language, timezone)' })
  @UsePipes(new ZodValidationPipe(updateAccountSettingsSchema))
  async updateSettings(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateAccountSettingsDto,
  ) {
    const settings = await this.usersService.updateAccountSettings(user.id, dto);
    return {
      _message: 'Account settings updated successfully',
      settings,
    };
  }

  @Get()
  @Roles(PlatformRole.PLATFORM_ADMIN, PlatformRole.ORG_ADMIN, PlatformRole.HR_MANAGER)
  @ApiOperation({ summary: 'List and search platform/organization users' })
  @UsePipes(new ZodValidationPipe(queryUsersSchema))
  async listUsers(
    @Query() query: QueryUsersDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.usersService.queryUsers(query, user.organizationId, user.isSuperAdmin);
  }
}
