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
import { FeaturesService } from './features.service';
import { CreateFeatureDto } from './dto/create-feature.dto';
import { UpdateFeatureDto } from './dto/update-feature.dto';
import {
  CreateCategoryFeatureDto,
  UpdateCategoryFeatureDto,
} from './dto/category-feature.dto';

// Admin CRUD — see "FEATURES INFORMATION ARCHITECTURE.md" §2 (/matrix).
// Mounted under the global 'api' prefix (see main.ts), so this resolves at
// /api/admin/features. GET returns the library joined with each feature's
// matrix cells (doc §2: "library + matrix values joined") — /matrix is
// "visually still one row, four cells" even though 3 tables back it now.
@Controller('admin/features')
export class FeaturesController {
  constructor(private readonly features: FeaturesService) {}

  @Get()
  findAll() {
    return this.features.findAllForMatrix();
  }

  @Post()
  create(@Body() dto: CreateFeatureDto) {
    return this.features.create(dto);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.features.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateFeatureDto,
  ) {
    return this.features.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.features.remove(id);
  }
}

// /api/admin/matrix — one category_features cell at a time. Doc §6 only
// lists PATCH as required (<MatrixCellSelect> editing an existing cell,
// since creation auto-provisions all 4 on POST /admin/features), POST/DELETE
// added for full CRUD over the join table itself (e.g. re-provisioning a
// cell after a 5th category is ever added).
@Controller('admin/matrix')
export class MatrixController {
  constructor(private readonly features: FeaturesService) {}

  @Post()
  create(@Body() dto: CreateCategoryFeatureDto) {
    return this.features.createCell(dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCategoryFeatureDto,
  ) {
    return this.features.updateCell(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.features.removeCell(id);
  }
}

// Public reads — see doc §5/§6. No 'admin/' prefix: resolves at
// /api/features (full library, powers /work filter UI) and
// /api/feature-matrix (the /services comparison grid). Both cacheable
// (doc §5's caching note) — unlike /api/case-studies?features=a,b,c, which
// this module deliberately does not build (see case-studies.service.ts).
@Controller()
export class PublicFeaturesController {
  constructor(private readonly features: FeaturesService) {}

  @Get('features')
  findAll() {
    return this.features.findAll();
  }

  @Get('feature-matrix')
  findMatrix() {
    return this.features.findAllForMatrix();
  }
}
