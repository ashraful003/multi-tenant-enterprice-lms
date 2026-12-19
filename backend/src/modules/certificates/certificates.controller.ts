import { Controller, Get, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/roles.decorator';
import { CertificatesService } from './certificates.service';

@ApiTags('Certificates')
@Controller('certificates')
export class CertificatesController {
  constructor(private readonly certificatesService: CertificatesService) {}

  @Post('courses/:courseId/claim')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get the certificate for a completed course (normally issued on completion)' })
  async claim(@CurrentUser() user: AuthenticatedUser, @Param('courseId') courseId: string) {
    const cert = await this.certificatesService.claimCertificate(user.id, courseId);
    return { _message: 'Certificate issued successfully', ...cert };
  }

  @Get('my')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get list of earned certificates for current learner' })
  async getMyCertificates(@CurrentUser() user: AuthenticatedUser) {
    const certificates = await this.certificatesService.getMyCertificates(user.id);
    return { _message: 'Certificates retrieved', items: certificates };
  }

  /** Kept for older clients; the public route is GET /public/certificates/:certificateNumber. */
  @Public()
  @Get('verify/:code')
  @ApiOperation({ summary: 'Publicly verify the authenticity of a certificate by number' })
  async verify(@Param('code') code: string) {
    return { _message: 'Certificate verified', ...(await this.certificatesService.verifyCertificate(code)) };
  }
}

@ApiTags('Certificates')
@Controller('public/certificates')
export class PublicCertificatesController {
  constructor(private readonly certificatesService: CertificatesService) {}

  @Public()
  @Get(':certificateNumber')
  @ApiOperation({ summary: 'Name, organization, course, dates and whether the hash is valid' })
  async verify(@Param('certificateNumber') certificateNumber: string) {
    return {
      _message: 'Certificate verified',
      ...(await this.certificatesService.verifyCertificate(certificateNumber)),
    };
  }
}
