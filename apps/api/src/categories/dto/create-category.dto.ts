import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Matches,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { CategoryTagInput } from './category-tag.dto';
import { CategoryComponentInput } from './category-component.dto';

export const CATEGORY_STATUSES = ['draft', 'published'] as const;
export type CategoryStatus = (typeof CATEGORY_STATUSES)[number];

// POST /admin/categories — see "CATEGORIES INFORMATION ARCHITECTURE.md" §2
// (/categories/[id]). In practice there are always exactly 4 rows (doc §1)
// and this endpoint is rarely exercised, but accepts nested `tags` and
// `components` inline on create, mirroring CreateCaseStudyDto/
// CreateServiceDto's nested-list pattern.
export class CreateProjectCategoryDto {
  @IsString()
  @Length(1, 150)
  name!: string;

  @IsString()
  @Length(1, 120)
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/, {
    message: 'slug must be lowercase, alphanumeric, and hyphen-separated',
  })
  slug!: string;

  // Emoji or an ImageKit URL — free text on purpose, same as services.icon.
  @IsOptional()
  @IsString()
  @Length(1, 500)
  icon?: string;

  @IsOptional()
  @IsString()
  coverImageUrl?: string;

  @IsOptional()
  @IsString()
  briefSource?: string;

  @IsOptional()
  @IsString()
  description?: string;

  // Doc §1 names these fields but never enumerates their value sets (see
  // project_categories.ts) — validated as free text until that taxonomy is
  // confirmed.
  @IsOptional()
  @IsString()
  @Length(1, 100)
  complexity?: string;

  @IsOptional()
  @IsString()
  @Length(1, 100)
  deliverableTier?: string;

  @IsOptional()
  @IsString()
  @Length(1, 100)
  billingModel?: string;

  @IsOptional()
  @IsBoolean()
  isCrossCutting?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @IsOptional()
  @IsIn(CATEGORY_STATUSES)
  status?: CategoryStatus;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CategoryTagInput)
  tags?: CategoryTagInput[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CategoryComponentInput)
  components?: CategoryComponentInput[];
}
