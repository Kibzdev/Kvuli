import { Module } from '@nestjs/common';
import { ServiceTagsController } from './service-tags.controller';
import { ServiceTagsService } from './service-tags.service';

@Module({
  controllers: [ServiceTagsController],
  providers: [ServiceTagsService],
})
export class ServiceTagsModule {}
