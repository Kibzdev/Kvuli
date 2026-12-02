import { Type } from 'class-transformer';
import {
  IsArray,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Length,
  Matches,
  Min,
  ValidateNested,
} from 'class-validator';
import { CaseStudyImageInput } from './case-study-image.dto';
import { CaseStudyFeatureInput } from './case-study-feature.dto';

export const CASE_STUDY_STATUSES = ['draft', 'published'] as const;
export type CaseStudyStatus = (typeof CASE_STUDY_STATUSES)[number];

// POST /admin/case-studies — see INFORMATION ARCHITECTURE.md §2 (/work/[id]).
// Accepts the nested image/feature/tag/technology lists inline so the New
// Case Study form (a single Save Draft/Publish action) can create
// everything in one request. Each list is inserted sequentially in the
// service, not inside a DB transaction — the neon-http driver Kvuli uses
// doesn't support interactive transactions (see CaseStudiesService).
export class CreateCaseStudyDto {
  @IsString()
  @Length(1, 255)
  projectName!: string;

  @IsOptional()
  @IsString()
  @Length(1, 255)
  clientName?: string;

  @IsString()
  @Length(1, 255)
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/, {
    message: 'slug must be lowercase, alphanumeric, and hyphen-separated',
  })
  slug!: string;

  @IsOptional()
  @IsString()
  @Length(0, 320)
  summary?: string;

  // The narrative — 3 separate TipTap/ProseMirror JSON documents, not one
  // free-text field. See "CASE STUDIES INFORMATION ARCHITECTURE.md" §3:
  // stored as-is (`editor.getJSON()`), never sanitized or parsed as HTML —
  // there's no markup in this data at any point, so nothing to inject.
  // Loosely typed here on purpose: the shape is TipTap's document schema,
  // not this API's to validate node-by-node.
  @IsOptional()
  @IsObject()
  problemContent?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  buildContent?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  outcomeContent?: Record<string, unknown>;

  @IsOptional()
  @IsUrl({ require_tld: false })
  coverImageUrl?: string;

  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @IsOptional()
  @IsIn(CASE_STUDY_STATUSES)
  status?: CaseStudyStatus;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CaseStudyImageInput)
  images?: CaseStudyImageInput[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CaseStudyFeatureInput)
  features?: CaseStudyFeatureInput[];

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  serviceTagIds?: string[];

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  techStackItemIds?: string[];

  // Services Directory entries this case study proves — distinct from
  // serviceTagIds above (the older flat service_tags list). See
  // " SERVICES INFORMATION ARCHITECTURE.MD" §0/§1.
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  serviceIds?: string[];
}
