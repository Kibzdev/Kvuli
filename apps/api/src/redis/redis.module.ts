import { Global, Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from '@upstash/redis';

export const UPSTASH_REDIS = Symbol('UPSTASH_REDIS');

const logger = new Logger('RedisModule');

@Global()
@Module({
  providers: [
    {
      provide: UPSTASH_REDIS,
      inject: [ConfigService],
      // Upstash is treated as optional infra: without REST credentials
      // configured we return null rather than crashing the app, so the
      // API still boots for local dev before Upstash is provisioned.
      // Callers must null-check before use.
      useFactory: (config: ConfigService): Redis | null => {
        const url = config.get<string>('UPSTASH_REDIS_REST_URL');
        const token = config.get<string>('UPSTASH_REDIS_REST_TOKEN');

        if (!url || !token) {
          logger.warn(
            'UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN not set — Redis features disabled.',
          );
          return null;
        }

        return new Redis({ url, token });
      },
    },
  ],
  exports: [UPSTASH_REDIS],
})
export class RedisModule {}
