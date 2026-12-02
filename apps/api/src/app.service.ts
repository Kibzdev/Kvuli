import { Inject, Injectable, Logger } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import type { Redis } from '@upstash/redis';
import { DRIZZLE, type Database } from './database/database.module';
import { UPSTASH_REDIS } from './redis/redis.module';

type ServiceStatus = 'ok' | 'error' | 'not_configured';

@Injectable()
export class AppService {
  private readonly logger = new Logger(AppService.name);

  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    @Inject(UPSTASH_REDIS) private readonly redis: Redis | null,
  ) {}

  getHello(): string {
    return 'Kvuli API is running.';
  }

  async getHealth() {
    const [database, redis] = await Promise.all([
      this.checkDatabase(),
      this.checkRedis(),
    ]);

    return {
      status: 'ok' as const,
      timestamp: new Date().toISOString(),
      database,
      redis,
    };
  }

  private async checkDatabase(): Promise<ServiceStatus> {
    try {
      await this.db.execute(sql`select 1`);
      return 'ok';
    } catch (error) {
      this.logger.error('Database health check failed', error as Error);
      return 'error';
    }
  }

  private async checkRedis(): Promise<ServiceStatus> {
    if (!this.redis) {
      return 'not_configured';
    }
    try {
      await this.redis.ping();
      return 'ok';
    } catch (error) {
      this.logger.error('Redis health check failed', error as Error);
      return 'error';
    }
  }
}
