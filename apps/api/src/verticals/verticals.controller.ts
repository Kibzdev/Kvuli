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
import { VerticalsService } from './verticals.service';
import { CreateVerticalDto } from './dto/create-vertical.dto';
import { UpdateVerticalDto } from './dto/update-vertical.dto';

// /api/admin/verticals — see "VERTICALS AND STACKS.md" §2 (Verticals tab).
@Controller('admin/verticals')
export class VerticalsController {
  constructor(private readonly verticals: VerticalsService) {}

  @Get()
  findAll() {
    return this.verticals.findAll();
  }

  @Post()
  create(@Body() dto: CreateVerticalDto) {
    return this.verticals.create(dto);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.verticals.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateVerticalDto,
  ) {
    return this.verticals.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.verticals.remove(id);
  }
}
