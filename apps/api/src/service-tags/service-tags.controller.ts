import { Body, Controller, Get, Post } from '@nestjs/common';
import { ServiceTagsService } from './service-tags.service';
import { CreateServiceTagDto } from './dto/create-service-tag.dto';

// /api/admin/service-tags — see INFORMATION ARCHITECTURE.md §2 (/work).
@Controller('admin/service-tags')
export class ServiceTagsController {
  constructor(private readonly serviceTags: ServiceTagsService) {}

  @Get()
  findAll() {
    return this.serviceTags.findAll();
  }

  @Post()
  create(@Body() dto: CreateServiceTagDto) {
    return this.serviceTags.create(dto);
  }
}
