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
import { TechStackItemsService } from './tech-stack-items.service';
import { CreateTechStackItemDto } from './dto/create-tech-stack-item.dto';
import { UpdateTechStackItemDto } from './dto/update-tech-stack-item.dto';

// /api/admin/tech-stack-items — see "VERTICALS AND STACKS.md" §2 (Tech Stack tab).
@Controller('admin/tech-stack-items')
export class TechStackItemsController {
  constructor(private readonly techStackItems: TechStackItemsService) {}

  @Get()
  findAll() {
    return this.techStackItems.findAll();
  }

  @Post()
  create(@Body() dto: CreateTechStackItemDto) {
    return this.techStackItems.create(dto);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.techStackItems.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTechStackItemDto,
  ) {
    return this.techStackItems.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.techStackItems.remove(id);
  }
}
