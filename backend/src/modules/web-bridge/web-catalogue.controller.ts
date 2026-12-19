import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../../common/decorators/roles.decorator';
import { ServiceKeyGuard } from '../../common/guards/service-key.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CatalogueDto, catalogueSchema } from './web-catalogue.dto';
import { WebCatalogueService } from './web-catalogue.service';

/** The website's server publishing the courses it offers, for the phone app to list. */
@ApiTags('Web app bridge')
@ApiSecurity('service-key')
@Public()
@SkipThrottle()
@UseGuards(ServiceKeyGuard)
@Controller('internal/catalogue')
export class WebCatalogueController {
  constructor(private readonly catalogue: WebCatalogueService) {}

  @Post()
  @HttpCode(200)
  publish(@Body(new ZodValidationPipe(catalogueSchema)) dto: CatalogueDto) {
    return this.catalogue.publish(dto);
  }
}
