import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { ConnectPageDto, SendMessengerMessageDto } from './meta.dto';

@Injectable()
export class MetaService {
  private readonly logger = new Logger(MetaService.name);

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {}

  async connectPage(dto: ConnectPageDto) {
    const apiVersion = this.config.get<string>('meta.apiVersion') || 'v21.0';

    // Verify token validity by calling Meta Graph API
    try {
      const response = await axios.get(`https://graph.facebook.com/${apiVersion}/${dto.pageId}`, {
        params: {
          access_token: dto.accessToken,
          fields: 'id,name,verification_status',
        },
      });

      this.logger.log(`Verified Meta Page connection: ${response.data.name} (${response.data.id})`);
    } catch (error) {
      this.logger.warn(`Failed to verify Meta page access token: ${error.message}`);
      throw new BadRequestException('Invalid Meta Page ID or Access Token');
    }

    const integration = await this.prisma.metaIntegration.upsert({
      where: { pageId: dto.pageId },
      update: {
        pageName: dto.pageName,
        accessToken: dto.accessToken,
        organizationId: dto.organizationId || null,
        isActive: true,
      },
      create: {
        pageId: dto.pageId,
        pageName: dto.pageName,
        accessToken: dto.accessToken,
        organizationId: dto.organizationId || null,
        isActive: true,
      },
    });

    return integration;
  }

  async getIntegrationStatus(orgId?: string | null) {
    const integration = await this.prisma.metaIntegration.findFirst({
      where: orgId ? { organizationId: orgId } : undefined,
    });

    if (!integration) {
      return { connected: false };
    }

    return {
      connected: integration.isActive,
      pageId: integration.pageId,
      pageName: integration.pageName,
      webhookSubscribed: integration.webhookSubscribed,
      connectedAt: integration.createdAt,
    };
  }

  async sendMessengerMessage(pageId: string, dto: SendMessengerMessageDto) {
    const integration = await this.prisma.metaIntegration.findUnique({
      where: { pageId },
    });

    if (!integration || !integration.isActive) {
      throw new BadRequestException('Meta integration not configured or inactive');
    }

    const apiVersion = this.config.get<string>('meta.apiVersion') || 'v21.0';

    try {
      const response = await axios.post(
        `https://graph.facebook.com/${apiVersion}/me/messages`,
        {
          recipient: { id: dto.recipientPsid },
          message: { text: dto.messageText },
        },
        {
          headers: {
            Authorization: `Bearer ${integration.accessToken}`,
            'Content-Type': 'application/json',
          },
        },
      );

      return { success: true, messageId: response.data.message_id };
    } catch (error) {
      this.logger.error('Failed to send Messenger message:', error.response?.data || error.message);
      throw new BadRequestException('Failed to deliver message via Messenger Platform API');
    }
  }
}
