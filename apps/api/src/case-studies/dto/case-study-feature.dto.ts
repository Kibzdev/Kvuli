import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Min,
} from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';

/** Nested feature-row entry accepted inline on create, and the body of
 *  POST /admin/case-studies/:id/features. See
 *  "FEATURES INFORMATION ARCHITECTURE.md" §1/§3 — either `featureId`
 *  (library-linked, search-first per doc §4) or `customName` (project-only
 *  fallback) should be set; enforced in CaseStudiesService, not here,
 *  since class-validator doesn't have a clean "exactly one of" decorator
 *  and the two fields have very different shapes. */
export class CaseStudyFeatureInput {
  @IsOptional()
  @IsUUID()
  featureId?: string;

  @IsOptional()
  @IsString()
  @Length(1, 160)
  customName?: string;

  @IsOptional()
  @IsString()
  descriptionOverride?: string;

  // Doc §1/§3: soft cap of 3-4 selected per case study, enforced in the UI,
  // not here — this DTO just accepts the flag.
  @IsOptional()
  @IsBoolean()
  isHeadline?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

/** PATCH /admin/case-studies/:id/features/:featureId — every field optional. */
export class UpdateCaseStudyFeatureDto extends PartialType(
  CaseStudyFeatureInput,
) {}
