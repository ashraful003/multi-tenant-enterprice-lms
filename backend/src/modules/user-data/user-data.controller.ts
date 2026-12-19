import { Body, Controller, Get, HttpCode, HttpStatus, Post, Put, Query, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import {
  JoinOrganizationDto,
  ListRecordsDto,
  PutRecordsDto,
  joinOrganizationSchema,
  listRecordsSchema,
  putRecordsSchema,
} from './user-data.dto';
import { UserDataService } from './user-data.service';

@ApiTags('Phone app data')
@ApiBearerAuth()
@Controller('me')
export class UserDataController {
  constructor(private readonly service: UserDataService) {}

  @Get('records')
  @ApiOperation({
    summary: 'My saved phone-app data changed since a moment (everything when omitted)',
  })
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(listRecordsSchema)) query: ListRecordsDto,
  ) {
    return {
      _message: 'Records retrieved',
      ...(await this.service.list(user.id, query)),
    };
  }

  @Put('records')
  @ApiOperation({
    summary: 'Save a batch of my phone-app data (bookmarks, progress, downloads, settings...)',
  })
  @UsePipes(new ZodValidationPipe(putRecordsSchema))
  async put(@CurrentUser() user: AuthenticatedUser, @Body() dto: PutRecordsDto) {
    return {
      _message: 'Records saved',
      ...(await this.service.put(user.id, dto)),
    };
  }

  @Get('organization')
  @ApiOperation({ summary: 'The organization I belong to' })
  async myOrganization(@CurrentUser() user: AuthenticatedUser) {
    return {
      _message: 'Organization retrieved',
      organization: await this.service.myOrganization(user.id),
    };
  }

  @Post('organization')
  @HttpCode(HttpStatus.OK)
  // a code is a shared secret: slow down guessing
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Join an organization with its code' })
  @UsePipes(new ZodValidationPipe(joinOrganizationSchema))
  async join(@CurrentUser() user: AuthenticatedUser, @Body() dto: JoinOrganizationDto) {
    return {
      _message: 'Joined organization',
      organization: await this.service.joinOrganization(user.id, dto.code),
    };
  }
}
