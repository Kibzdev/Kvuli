import {
  IsInt,
  IsOptional,
  IsString,
  Length,
  Matches,
  Min,
} from 'class-validator';

// POST /admin/features — see "FEATURES INFORMATION ARCHITECTURE.md" §2
// (<AddFeatureModal>). Creates one `features` row; the service also
// provisions one `category_features` cell per existing project_category,
// defaulted to 'na', immediately editable in the matrix grid (doc §2).
export class CreateFeatureDto {
  @IsString()
  @Length(1, 160)
  name!: string;

  @IsString()
  @Length(1, 120)
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/, {
    message: 'slug must be lowercase, alphanumeric, and hyphen-separated',
  })
  slug!: string;

  // Free text, grouped client-side — doc §2: "groups aren't a separate
  // table, just a free-text field", so an existing group name or a new one
  // both just pass through here.
  @IsOptional()
  @IsString()
  @Length(1, 100)
  group?: string;

  @IsOptional()
  @IsString()
  description?: string;

  // Doc §1: nullable here, but treated as required before this feature is
  // attached to any *published* case study — enforced in
  // CaseStudiesService (see assertFeatureReadyForPublish).
  @IsOptional()
  @IsString()
  @Length(1, 255)
  seoTitle?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}
