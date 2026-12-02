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
import { CaseStudiesService } from './case-studies.service';
import { CreateCaseStudyDto } from './dto/create-case-study.dto';
import { UpdateCaseStudyDto } from './dto/update-case-study.dto';
import { CaseStudyImageInput } from './dto/case-study-image.dto';
import {
  CaseStudyFeatureInput,
  UpdateCaseStudyFeatureDto,
} from './dto/case-study-feature.dto';
import { AttachCaseStudyTagDto } from './dto/case-study-tag.dto';
import { AttachCaseStudyTechnologyDto } from './dto/case-study-technology.dto';
import { AttachCaseStudyServiceDto } from './dto/case-study-service.dto';
import { CreateFeatureDto } from '../features/dto/create-feature.dto';

// See INFORMATION ARCHITECTURE.md §2 (/work, /work/[id]). Mounted under the
// global 'api' prefix (see main.ts), so these resolve at
// /api/admin/case-studies, /api/admin/case-study-tags, etc. — matching the
// doc's route table.
@Controller('admin/case-studies')
export class CaseStudiesController {
  constructor(private readonly caseStudies: CaseStudiesService) {}

  @Get()
  findAll() {
    return this.caseStudies.findAll();
  }

  @Post()
  create(@Body() dto: CreateCaseStudyDto) {
    return this.caseStudies.create(dto);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.caseStudies.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCaseStudyDto,
  ) {
    return this.caseStudies.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.caseStudies.remove(id);
  }

  @Post(':id/images')
  addImage(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CaseStudyImageInput,
  ) {
    return this.caseStudies.addImage(id, dto);
  }

  @Delete(':id/images/:imageId')
  removeImage(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('imageId', ParseUUIDPipe) imageId: string,
  ) {
    return this.caseStudies.removeImage(id, imageId);
  }

  @Post(':id/features')
  addFeature(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CaseStudyFeatureInput,
  ) {
    return this.caseStudies.addFeature(id, dto);
  }

  @Patch(':id/features/:featureId')
  updateFeature(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('featureId', ParseUUIDPipe) featureId: string,
    @Body() dto: UpdateCaseStudyFeatureDto,
  ) {
    return this.caseStudies.updateFeature(id, featureId, dto);
  }

  @Delete(':id/features/:featureId')
  removeFeature(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('featureId', ParseUUIDPipe) featureId: string,
  ) {
    return this.caseStudies.removeFeature(id, featureId);
  }

  // See "FEATURES INFORMATION ARCHITECTURE.md" §3/§6 — promotes a
  // custom-name-only row to a new library feature (reusing the same
  // creation path /matrix's <AddFeatureModal> POST /admin/features uses),
  // then updates this row so featureId is set and customName is cleared.
  @Patch(':id/features/:featureId/promote')
  promoteFeature(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('featureId', ParseUUIDPipe) featureId: string,
    @Body() dto: CreateFeatureDto,
  ) {
    return this.caseStudies.promoteFeature(id, featureId, dto);
  }
}

// Public reads — see "CASE STUDIES INFORMATION ARCHITECTURE.md" §4. No
// 'admin/' prefix: resolves at /api/case-studies, /api/case-studies/:slug.
// Published only, unauthenticated.
@Controller('case-studies')
export class PublicCaseStudiesController {
  constructor(private readonly caseStudies: CaseStudiesService) {}

  @Get()
  findAll() {
    return this.caseStudies.findPublished();
  }

  @Get(':slug')
  findBySlug(@Param('slug') slug: string) {
    return this.caseStudies.findPublishedBySlug(slug);
  }
}

// POST/DELETE /api/admin/case-study-tags — a separate top-level resource
// per INFORMATION ARCHITECTURE.md §2, not nested under /case-studies/:id.
@Controller('admin/case-study-tags')
export class CaseStudyTagsController {
  constructor(private readonly caseStudies: CaseStudiesService) {}

  @Post()
  attach(@Body() dto: AttachCaseStudyTagDto) {
    return this.caseStudies.attachTag(dto.caseStudyId, dto.serviceTagId);
  }

  @Delete(':caseStudyId/:serviceTagId')
  detach(
    @Param('caseStudyId', ParseUUIDPipe) caseStudyId: string,
    @Param('serviceTagId', ParseUUIDPipe) serviceTagId: string,
  ) {
    return this.caseStudies.detachTag(caseStudyId, serviceTagId);
  }
}

// POST/DELETE /api/admin/case-study-technologies — same shape as
// case-study-tags above, joined against tech_stack_items instead.
@Controller('admin/case-study-technologies')
export class CaseStudyTechnologiesController {
  constructor(private readonly caseStudies: CaseStudiesService) {}

  @Post()
  attach(@Body() dto: AttachCaseStudyTechnologyDto) {
    return this.caseStudies.attachTechnology(
      dto.caseStudyId,
      dto.techStackItemId,
    );
  }

  @Delete(':caseStudyId/:techStackItemId')
  detach(
    @Param('caseStudyId', ParseUUIDPipe) caseStudyId: string,
    @Param('techStackItemId', ParseUUIDPipe) techStackItemId: string,
  ) {
    return this.caseStudies.detachTechnology(caseStudyId, techStackItemId);
  }
}

// POST/DELETE /api/admin/case-study-services — same shape as
// case-study-tags/technologies above, joined against the Services
// Directory (`services`) instead. See " SERVICES INFORMATION
// ARCHITECTURE.MD" §0/§1: attaching happens from here, not from the
// services module.
@Controller('admin/case-study-services')
export class CaseStudyServicesController {
  constructor(private readonly caseStudies: CaseStudiesService) {}

  @Post()
  attach(@Body() dto: AttachCaseStudyServiceDto) {
    return this.caseStudies.attachService(dto.caseStudyId, dto.serviceId);
  }

  @Delete(':caseStudyId/:serviceId')
  detach(
    @Param('caseStudyId', ParseUUIDPipe) caseStudyId: string,
    @Param('serviceId', ParseUUIDPipe) serviceId: string,
  ) {
    return this.caseStudies.detachService(caseStudyId, serviceId);
  }
}
