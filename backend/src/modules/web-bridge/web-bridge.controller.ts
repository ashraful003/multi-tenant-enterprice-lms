import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { z } from 'zod';
import { Public } from '../../common/decorators/roles.decorator';
import { ServiceKeyGuard } from '../../common/guards/service-key.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { WebBridgeService, WebIdentity } from './web-bridge.service';

const identitySchema = z.object({
  email: z.string().email().max(191),
  fullName: z.string().min(1).max(191),
  role: z.enum(['learner', 'trainer', 'org_admin', 'platform_admin']),
  tenant: z.string().max(191).optional(),
});

@ApiTags('Web app bridge')
@ApiSecurity('service-key')
@Public()
@SkipThrottle()
@UseGuards(ServiceKeyGuard)
@Controller('internal/auth')
export class WebBridgeController {
  constructor(private readonly bridge: WebBridgeService) {}

  @Post('token')
  @HttpCode(200)
  token(@Body(new ZodValidationPipe(identitySchema)) identity: WebIdentity) {
    return this.bridge.token(identity);
  }
}
