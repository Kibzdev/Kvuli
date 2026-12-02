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
import { CategoriesService } from './categories.service';
import { CreateProjectCategoryDto } from './dto/create-category.dto';
import { UpdateProjectCategoryDto } from './dto/update-category.dto';
import { CategoryTagInput, UpdateCategoryTagDto } from './dto/category-tag.dto';
import {
  CategoryComponentInput,
  UpdateCategoryComponentDto,
} from './dto/category-component.dto';

// Admin CRUD — see "CATEGORIES INFORMATION ARCHITECTURE.md" §2 (/categories,
// /categories/[id]). Mounted under the global 'api' prefix (see main.ts), so
// this resolves at /api/admin/categories. There are always exactly 4 rows
// in normal operation (doc §1) — create/delete still exist here since the
// doc says the UI should support them, just not treat a 5th as routine.
@Controller('admin/categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  findAll() {
    return this.categories.findAll();
  }

  @Post()
  create(@Body() dto: CreateProjectCategoryDto) {
    return this.categories.create(dto);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.categories.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProjectCategoryDto,
  ) {
    return this.categories.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.categories.remove(id);
  }

  // ── Tags (<TagEditor>, doc §2) ─────────────────────────────────────────

  @Post(':id/tags')
  addTag(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CategoryTagInput,
  ) {
    return this.categories.addTag(id, dto);
  }

  @Patch(':id/tags/:tagId')
  updateTag(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('tagId', ParseUUIDPipe) tagId: string,
    @Body() dto: UpdateCategoryTagDto,
  ) {
    return this.categories.updateTag(id, tagId, dto);
  }

  @Delete(':id/tags/:tagId')
  removeTag(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('tagId', ParseUUIDPipe) tagId: string,
  ) {
    return this.categories.removeTag(id, tagId);
  }

  // ── Components (<ComponentGroupEditor>, doc §2) ───────────────────────

  @Post(':id/components')
  addComponent(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CategoryComponentInput,
  ) {
    return this.categories.addComponent(id, dto);
  }

  @Patch(':id/components/:componentId')
  updateComponent(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('componentId', ParseUUIDPipe) componentId: string,
    @Body() dto: UpdateCategoryComponentDto,
  ) {
    return this.categories.updateComponent(id, componentId, dto);
  }

  @Delete(':id/components/:componentId')
  removeComponent(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('componentId', ParseUUIDPipe) componentId: string,
  ) {
    return this.categories.removeComponent(id, componentId);
  }
}

// Public reads — see doc §4 (the /services "what we build" section, and
// any future /work/[slug] category badge). No 'admin/' prefix: resolves at
// /api/categories, /api/categories/:slug. Published only, unauthenticated —
// doc §6: "the API still returns category data to the public site
// regardless of admin session".
@Controller('categories')
export class PublicCategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  findAll() {
    return this.categories.findPublished();
  }

  @Get(':slug')
  findBySlug(@Param('slug') slug: string) {
    return this.categories.findPublishedBySlug(slug);
  }
}
