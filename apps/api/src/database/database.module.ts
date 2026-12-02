import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createDb, type Database } from '@kvuli/database';

export const DRIZZLE = Symbol('DRIZZLE');
export type { Database };

@Global()
@Module({
  providers: [
    {
      provide: DRIZZLE,
      inject: [ConfigService],
      useFactory: (config: ConfigService): Database => {
        const databaseUrl = config.getOrThrow<string>('DATABASE_URL');
        return createDb(databaseUrl);
      },
    },
  ],
  exports: [DRIZZLE],
})
export class DatabaseModule {}
