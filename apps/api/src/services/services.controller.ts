import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ServicesService } from './services.service';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';
import { AttachServiceTechnologyDto } from './dto/service-technology.dto';

// Admin CRUD — see " SERVICES INFORMATION ARCHITECTURE.MD" §2 (/services,
// /services/[id]). Mounted under the global 'api' prefix (see main.ts), so
// this resolves at /api/admin/services.
@Controller('admin/services')
export class ServicesController {
  constructor(private readonly services: ServicesService) {}

  @Get()
  findAll() {
    return this.services.findAll();
  }

  @Post()
  create(@Body() dto: CreateServiceDto) {
    return this.services.create(dto);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.services.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateServiceDto,
  ) {
    return this.services.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.services.remove(id);
  }
}

// POST/DELETE /api/admin/service-technologies — a separate top-level
// resource, same shape as /api/admin/case-study-technologies.
@Controller('admin/service-technologies')
export class ServiceTechnologiesController {
  constructor(private readonly services: ServicesService) {}

  @Post()
  attach(@Body() dto: AttachServiceTechnologyDto) {
    return this.services.attachTechnology(dto.serviceId, dto.techStackItemId);
  }

  @Delete(':serviceId/:techStackItemId')
  detach(
    @Param('serviceId', ParseUUIDPipe) serviceId: string,
    @Param('techStackItemId', ParseUUIDPipe) techStackItemId: string,
  ) {
    return this.services.detachTechnology(serviceId, techStackItemId);
  }
}

// Public reads — see doc §3 (/services, /services/[slug]). No 'admin/'
// prefix: resolves at /api/services, /api/services/:slug. Published only.
@Controller('services')
export class PublicServicesController {
  constructor(private readonly services: ServicesService) {}

  @Get()
  findAll() {
    return this.services.findPublished();
  }

  @Get(':slug')
  findBySlug(@Param('slug') slug: string) {
    return this.services.findPublishedBySlug(slug);
  }
}
