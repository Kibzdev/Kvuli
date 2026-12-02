import {
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Min,
} from 'class-validator';

export const SERVICE_STATUSES = ['draft', 'published'] as const;
export type ServiceStatus = (typeof SERVICE_STATUSES)[number];

// POST /admin/services — see " SERVICES INFORMATION ARCHITECTURE.MD" §2
// (/services/[id]). Accepts `techStackItemIds` inline so a service can be
// created with its technologies in one request, mirroring how
// CreateCaseStudyDto accepts its nested lists (see ../../case-studies).
export class CreateServiceDto {
  @IsString()
  @Length(1, 150)
  name!: string;

  @IsString()
  @Length(1, 120)
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/, {
    message: 'slug must be lowercase, alphanumeric, and hyphen-separated',
  })
  slug!: string;

  @IsOptional()
  @IsString()
  description?: string;

  // Emoji or an ImageKit URL — see doc §2. Free text on purpose: an emoji
  // isn't a URL, so this can't be @IsUrl().
  @IsOptional()
  @IsString()
  @Length(1, 500)
  icon?: string;

  @IsOptional()
  @IsString()
  @Length(1, 255)
  seoTitle?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @IsOptional()
  @IsIn(SERVICE_STATUSES)
  status?: ServiceStatus;

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  techStackItemIds?: string[];
}
