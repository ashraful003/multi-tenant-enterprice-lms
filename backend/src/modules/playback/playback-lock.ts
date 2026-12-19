import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type Redis from 'ioredis';
import { connectRedis } from '../../common/utils/redis.util';

const TTL_SEC = 30;
export const lockKey = (tenantId: string, userId: string) => `playback:lock:${tenantId}:${userId}`;

/**
 * §4.2 (1) single active playback lock in Redis. The playback_sessions row is the durable record
 * of the same thing, so without Redis the database alone still refuses a second player.
 */
@Injectable()
export class PlaybackLock implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PlaybackLock.name);
  private redis: Redis | null = null;

  constructor(private config: ConfigService) {}

  async onModuleInit() {
    this.redis = await connectRedis({
      host: this.config.get<string>('redis.host') || 'localhost',
      port: this.config.get<number>('redis.port') || 6379,
      password: this.config.get<string>('redis.password') || undefined,
    });
    if (!this.redis) this.logger.warn('Redis is not reachable: the playback lock is kept in the database');
  }

  onModuleDestroy() {
    this.redis?.disconnect();
  }

  /** A newly opened player takes over from whatever held the lock. */
  async claim(tenantId: string, userId: string, sessionId: string) {
    await this.redis?.set(lockKey(tenantId, userId), sessionId, 'EX', TTL_SEC).catch(() => undefined);
  }

  /** False when another player holds the lock; otherwise keeps it for this one. */
  async renew(tenantId: string, userId: string, sessionId: string): Promise<boolean> {
    if (!this.redis) return true;
    try {
      const active = await this.redis.get(lockKey(tenantId, userId));
      if (active && active !== sessionId) return false;
      await this.redis.set(lockKey(tenantId, userId), sessionId, 'EX', TTL_SEC);
    } catch (error) {
      this.logger.warn(`Playback lock unavailable: ${(error as Error).message}`);
    }
    return true;
  }
}
