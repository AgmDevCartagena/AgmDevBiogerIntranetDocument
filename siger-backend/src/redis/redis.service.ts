import { Injectable, Logger } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService {
  private readonly client: Redis;
  private readonly logger = new Logger(RedisService.name);

  constructor() {
    this.client = new Redis({
      host: process.env.REDIS_HOST ?? 'localhost',
      port: Number(process.env.REDIS_PORT ?? 6379),
      password: process.env.REDIS_PASSWORD || undefined,
      db: Number(process.env.REDIS_DB ?? 0),
      lazyConnect: false,
      maxRetriesPerRequest: 3,
    });

    this.client.on('error', (error) => {
      this.logger.error(`Redis error: ${error.message}`);
    });
  }

  async setRefreshToken(userId: string, token: string, ttlSeconds: number) {
    const pipeline = this.client.pipeline();
    pipeline.set(this.refreshKey(userId), token, 'EX', ttlSeconds);
    pipeline.set(this.refreshLookupKey(token), userId, 'EX', ttlSeconds);
    await pipeline.exec();
  }

  async getRefreshToken(userId: string): Promise<string | null> {
    return this.client.get(this.refreshKey(userId));
  }

  async getUserIdByRefreshToken(token: string): Promise<string | null> {
    return this.client.get(this.refreshLookupKey(token));
  }

  async rotateRefreshToken(
    userId: string,
    oldToken: string,
    newToken: string,
    ttlSeconds: number,
  ) {
    const pipeline = this.client.pipeline();
    pipeline.set(this.refreshKey(userId), newToken, 'EX', ttlSeconds);
    pipeline.del(this.refreshLookupKey(oldToken));
    pipeline.set(this.refreshLookupKey(newToken), userId, 'EX', ttlSeconds);
    await pipeline.exec();
  }

  async deleteRefreshToken(userId: string, token?: string) {
    const activeToken = token ?? (await this.getRefreshToken(userId));
    const pipeline = this.client.pipeline();
    pipeline.del(this.refreshKey(userId));
    if (activeToken) {
      pipeline.del(this.refreshLookupKey(activeToken));
    }
    await pipeline.exec();
  }

  async blacklistAccessToken(jti: string, ttlSeconds: number) {
    if (!jti || ttlSeconds <= 0) return;
    await this.client.set(this.blacklistKey(jti), '1', 'EX', ttlSeconds);
  }

  async isAccessTokenBlacklisted(jti: string): Promise<boolean> {
    if (!jti) return false;
    const result = await this.client.get(this.blacklistKey(jti));
    return result === '1';
  }

  private refreshKey(userId: string) {
    return `refresh_token:${userId}`;
  }

  private refreshLookupKey(token: string) {
    return `refresh_lookup:${token}`;
  }

  private blacklistKey(jti: string) {
    return `blacklist:${jti}`;
  }
}
