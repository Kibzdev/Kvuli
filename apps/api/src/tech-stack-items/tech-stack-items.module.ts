import { Module } from '@nestjs/common';
import { TechStackItemsController } from './tech-stack-items.controller';
import { TechStackItemsService } from './tech-stack-items.service';

@Module({
  controllers: [TechStackItemsController],
  providers: [TechStackItemsService],
})
export class TechStackItemsModule {}
