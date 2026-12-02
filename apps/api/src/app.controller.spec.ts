import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DRIZZLE } from './database/database.module';
import { UPSTASH_REDIS } from './redis/redis.module';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        { provide: DRIZZLE, useValue: {} },
        { provide: UPSTASH_REDIS, useValue: null },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return the running message', () => {
      expect(appController.getHello()).toBe('Kvuli API is running.');
    });
  });
});
