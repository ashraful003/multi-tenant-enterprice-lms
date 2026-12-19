import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UsePipes,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { MetaService } from './meta.service';
import {
  ConnectPageDto,
  connectPageSchema,
  SendMessengerMessageDto,
  sendMessengerMessageSchema,
} from './meta.dto';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { PlatformRole } from '../../common/constants/roles.enum';

@ApiTags('Meta / Facebook Integration')
@ApiBearerAuth()
@Roles(PlatformRole.PLATFORM_ADMIN, PlatformRole.ORG_ADMIN)
@Controller('meta')
export class MetaController {
  constructor(private readonly metaService: MetaService) {}

  @Post('connect-page')
  @ApiOperation({ summary: 'Connect an official Facebook Page for automated messages' })
  @UsePipes(new ZodValidationPipe(connectPageSchema))
  async connectPage(
    @Body() dto: ConnectPageDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (!user.isSuperAdmin && user.organizationId) {
      dto.organizationId = user.organizationId;
    }
    const integration = await this.metaService.connectPage(dto);
    return { _message: 'Facebook Page connected successfully', ...integration };
  }

  @Get('status')
  @ApiOperation({ summary: 'Get status of current Meta Facebook Page connection' })
  async getStatus(@CurrentUser() user: AuthenticatedUser) {
    const status = await this.metaService.getIntegrationStatus(user.organizationId);
    return { _message: 'Meta connection status retrieved', ...status };
  }

  @Post('pages/:pageId/send-message')
  @ApiOperation({ summary: 'Send an outbound Messenger message to a user via PSID' })
  @UsePipes(new ZodValidationPipe(sendMessengerMessageSchema))
  async sendMessengerMessage(
    @Param('pageId') pageId: string,
    @Body() dto: SendMessengerMessageDto,
  ) {
    const result = await this.metaService.sendMessengerMessage(pageId, dto);
    return { _message: 'Messenger message dispatched', ...result };
  }
}
