import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../../common/decorators/roles.decorator';
import { ServiceKeyGuard } from '../../common/guards/service-key.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { SharedChangeDto, sharedChangeSchema, SharedSyncDto, sharedSyncSchema } from './web-sync.dto';
import { WebSyncService } from './web-sync.service';

/** The website's server reading and writing the data its people share with the phone app. */
@ApiTags('Web app bridge')
@ApiSecurity('service-key')
@Public()
@SkipThrottle()
@UseGuards(ServiceKeyGuard)
@Controller('internal/sync')
export class WebSyncController {
  constructor(private readonly shared: WebSyncService) {}

  @Post()
  @HttpCode(200)
  sync(@Body(new ZodValidationPipe(sharedSyncSchema)) dto: SharedSyncDto) {
    return this.shared.sync(dto);
  }

  @Post('change')
  @HttpCode(200)
  change(@Body(new ZodValidationPipe(sharedChangeSchema)) dto: SharedChangeDto) {
    return this.shared.change(dto);
  }
}
