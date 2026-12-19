import { Body, Controller, HttpCode, Ip, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { tenantFor } from '../../common/tenant/tenant-of';
import { OfflineSyncDto, RegisterDeviceDto, offlineSyncSchema, registerDeviceSchema } from './offline.dto';
import { OfflineSyncService } from './offline-sync.service';

@ApiTags('Offline telemetry')
@ApiBearerAuth()
@Controller('learner/offline-telemetry')
export class OfflineController {
  constructor(private readonly offline: OfflineSyncService) {}

  @Post('devices')
  @HttpCode(200)
  @ApiOperation({ summary: 'Register a phone and receive the key it signs offline watch batches with' })
  register(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(registerDeviceSchema)) dto: RegisterDeviceDto,
  ) {
    return this.offline.registerDevice(tenantFor(user), user.id, dto.deviceId);
  }

  @Post('sync')
  @HttpCode(200)
  @ApiOperation({ summary: 'Reconcile a signed offline watch batch, judged with monotonic timestamps' })
  sync(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(offlineSyncSchema)) dto: OfflineSyncDto,
    @Ip() ip: string,
  ) {
    return this.offline.sync(tenantFor(user), user.id, dto, ip);
  }
}
