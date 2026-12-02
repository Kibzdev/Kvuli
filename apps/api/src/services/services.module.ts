import { Module } from '@nestjs/common';
import {
  ServicesController,
  ServiceTechnologiesController,
  PublicServicesController,
} from './services.controller';
import { ServicesService } from './services.service';

@Module({
  controllers: [
    ServicesController,
    ServiceTechnologiesController,
    PublicServicesController,
  ],
  providers: [ServicesService],
})
export class ServicesModule {}
