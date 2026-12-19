import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../../common/decorators/roles.decorator';
import { ServiceKeyGuard } from '../../common/guards/service-key.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  CreateAccountDto,
  createAccountSchema,
  emailSchema,
  ProvisionDto,
  provisionSchema,
  SetPasswordDto,
  setPasswordSchema,
  VerifyPasswordDto,
  verifyPasswordSchema,
} from './web-accounts.dto';
import { WebAccountsService } from './web-accounts.service';

/** Not rate limited here: every website visitor arrives from one address, and the website limits sign-ins. */
@ApiTags('Web app bridge')
@ApiSecurity('service-key')
@Public()
@SkipThrottle()
@UseGuards(ServiceKeyGuard)
@Controller('internal/accounts')
export class WebAccountsController {
  constructor(private readonly accounts: WebAccountsService) {}

  @Post('verify')
  @HttpCode(200)
  verify(@Body(new ZodValidationPipe(verifyPasswordSchema)) dto: VerifyPasswordDto) {
    return this.accounts.verify(dto);
  }

  @Post('exists')
  @HttpCode(200)
  exists(@Body(new ZodValidationPipe(emailSchema)) dto: { email: string }) {
    return this.accounts.exists(dto.email);
  }

  @Post()
  create(@Body(new ZodValidationPipe(createAccountSchema)) dto: CreateAccountDto) {
    return this.accounts.create(dto);
  }

  @Post('password')
  @HttpCode(200)
  setPassword(@Body(new ZodValidationPipe(setPasswordSchema)) dto: SetPasswordDto) {
    return this.accounts.setPassword(dto);
  }

  @Post('provision')
  @HttpCode(200)
  provision(@Body(new ZodValidationPipe(provisionSchema)) dto: ProvisionDto) {
    return this.accounts.provision(dto);
  }
}
