import {
  Controller,
  Get,
  Post,
  Query,
  Headers,
  Req,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Request } from 'express';
import { WebhooksService } from './webhooks.service';
import { Public } from '../../common/decorators/roles.decorator';

@ApiTags('Webhooks')
@Controller('webhooks')
export class WebhooksController {
  constructor(private readonly webhooksService: WebhooksService) {}

  @Public()
  @Get('meta')
  @ApiOperation({ summary: 'Meta Webhook Verification Challenge (hub.mode, hub.challenge)' })
  verifyWebhook(
    @Query('hub.mode') mode: string,
    @Query('hub.verify_token') token: string,
    @Query('hub.challenge') challenge: string,
  ) {
    return this.webhooksService.verifySubscription(mode, token, challenge);
  }

  @Public()
  @Post('meta')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Receive incoming Meta webhook events (Messenger, Page updates)' })
  async receiveMetaEvent(
    @Headers('x-hub-signature-256') signature: string,
    @Req() req: Request,
  ) {
    // Note: req.rawBody or raw buffer is preserved via express json verify
    const rawBody = (req as any).rawBody || JSON.stringify(req.body);
    return this.webhooksService.handleIncomingMetaEvent(signature, req.body, rawBody);
  }
}
