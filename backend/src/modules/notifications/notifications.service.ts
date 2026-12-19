import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateNotificationDto, UpdateNotificationPrefDto } from './notifications.dto';

/**
 * The notifications a person may see: their own, and broadcasts to their role and organization. A broadcast
 * has no target user — without that condition everyone in an organization read each other's notices.
 */
export function visibleTo(userId: string, role: string, orgId?: string | null) {
  return {
    OR: [
      { targetUserId: userId },
      {
        targetUserId: null,
        targetRole: { in: ['all', role] },
        targetTenantId: { in: orgId ? ['all', orgId] : ['all'] },
      },
    ],
  };
}

@Injectable()
export class NotificationsService {
  constructor(private prisma: PrismaService) {}

  async getUserNotifications(userId: string, role: string, orgId?: string | null, unreadOnly = false) {
    const notifications = await this.prisma.notification.findMany({
      where: visibleTo(userId, role, orgId),
      include: {
        userStates: {
          where: { userId },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    const items = notifications
      .map((n) => {
        const state = n.userStates[0];
        const isRead = state?.isRead ?? false;
        const isDeleted = state?.isDeleted ?? false;
        return {
          id: n.id,
          title: n.title,
          body: n.body,
          detailedMessage: n.detailedMessage,
          category: n.category,
          topic: n.topic,
          icon: n.icon,
          actionUrl: n.actionUrl,
          actionLabel: n.actionLabel,
          createdAt: n.createdAt,
          isRead,
          isDeleted,
        };
      })
      .filter((n) => !n.isDeleted && (!unreadOnly || !n.isRead));

    const unreadCount = items.filter((n) => !n.isRead).length;

    return {
      items,
      unreadCount,
    };
  }

  async markAsRead(notificationId: string, userId: string) {
    return this.prisma.userNotificationState.upsert({
      where: { userId_notificationId: { userId, notificationId } },
      update: { isRead: true, readAt: new Date() },
      create: {
        userId,
        notificationId,
        isRead: true,
        readAt: new Date(),
      },
    });
  }

  /** Hides a notification for this person only (the notification itself stays for everyone else). */
  async markDeleted(notificationId: string, userId: string) {
    const exists = await this.prisma.notification.findUnique({
      where: { id: notificationId },
      select: { id: true },
    });
    if (!exists) throw new NotFoundException('Notification not found');
    return this.prisma.userNotificationState.upsert({
      where: { userId_notificationId: { userId, notificationId } },
      update: { isDeleted: true },
      create: { userId, notificationId, isDeleted: true },
    });
  }

  async markAllAsRead(userId: string, role: string, orgId?: string | null) {
    const list = await this.getUserNotifications(userId, role, orgId, true);
    for (const item of list.items) {
      await this.markAsRead(item.id, userId);
    }
    return { message: 'All notifications marked as read' };
  }

  async createNotification(dto: CreateNotificationDto) {
    return this.prisma.notification.create({
      data: {
        title: dto.title,
        body: dto.body,
        detailedMessage: dto.detailedMessage,
        category: dto.category,
        topic: dto.topic,
        icon: dto.icon,
        actionUrl: dto.actionUrl,
        actionLabel: dto.actionLabel,
        targetRole: dto.targetRole,
        targetTenantId: dto.targetTenantId,
        targetUserId: dto.targetUserId,
        isBroadcast: !dto.targetUserId,
      },
    });
  }

  async updatePreference(userId: string, dto: UpdateNotificationPrefDto) {
    return this.prisma.notificationPreference.upsert({
      where: { userId_preferenceKey: { userId, preferenceKey: dto.preferenceKey } },
      update: { isEnabled: dto.isEnabled },
      create: {
        userId,
        preferenceKey: dto.preferenceKey,
        isEnabled: dto.isEnabled,
      },
    });
  }

  async getPreferences(userId: string) {
    return this.prisma.notificationPreference.findMany({
      where: { userId },
    });
  }
}
