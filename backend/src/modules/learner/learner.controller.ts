import { Controller, Get, HttpCode, Param, Post, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { tenantFor } from '../../common/tenant/tenant-of';
import { CertificateIssuer } from '../certificates/certificate-issuer.service';
import { EnrollmentsService } from '../enrollments/enrollments.service';
import { LearnerDashboardService } from './learner-dashboard.service';

@ApiTags('Learner')
@ApiBearerAuth()
@Controller('learner')
export class LearnerController {
  constructor(
    private readonly dashboards: LearnerDashboardService,
    private readonly enrollments: EnrollmentsService,
    private readonly certificates: CertificateIssuer,
  ) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Continue learning, role training, discovery and certificates' })
  dashboard(@CurrentUser() user: AuthenticatedUser) {
    return this.dashboards.dashboard(user.id, tenantFor(user));
  }

  @Get('catalog')
  @ApiOperation({ summary: 'Organization-wide courses outside the learner’s assigned training' })
  catalog(@CurrentUser() user: AuthenticatedUser, @Query('search') search?: string) {
    return this.dashboards.catalog(user.id, tenantFor(user), search);
  }

  @Get('certificates')
  certificateList(@CurrentUser() user: AuthenticatedUser) {
    return this.dashboards.certificates(user.id, tenantFor(user));
  }

  @Get('certificates/:certificateNumber/pdf')
  @ApiOperation({ summary: 'The learner’s own certificate as a branded PDF with a verification QR code' })
  async certificatePdf(
    @CurrentUser() user: AuthenticatedUser,
    @Param('certificateNumber') certificateNumber: string,
    @Res() res: Response,
  ) {
    const { buffer, filename } = await this.certificates.pdf(tenantFor(user), user.id, certificateNumber);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', buffer.length);
    res.setHeader('Cache-Control', 'private, no-store');
    res.end(buffer);
  }

  @Post('courses/:courseId/enroll')
  @HttpCode(200)
  @ApiOperation({ summary: 'Self-enrol in an organization-wide course as an elective' })
  enroll(@CurrentUser() user: AuthenticatedUser, @Param('courseId') courseId: string) {
    return this.enrollments.enrollSelf(user.id, { courseId }, user.organizationId);
  }
}
