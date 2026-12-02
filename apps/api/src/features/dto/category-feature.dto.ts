import { IsIn, IsOptional, IsUUID } from 'class-validator';

export const CATEGORY_FEATURE_VALUES = ['core', 'optional', 'na'] as const;
export type CategoryFeatureValue = (typeof CATEGORY_FEATURE_VALUES)[number];

// POST /admin/matrix — manually attach one category_features cell. Not the
// normal path (feature creation auto-provisions all 4 cells, doc §2) but
// exposed for full CRUD, e.g. re-creating a cell after a 5th category is
// ever added (doc's `kvuli-categories-ia.md` §1 flags that as a deliberate,
// non-routine change).
export class CreateCategoryFeatureDto {
  @IsUUID()
  categoryId!: string;

  @IsUUID()
  featureId!: string;

  @IsOptional()
  @IsIn(CATEGORY_FEATURE_VALUES)
  value?: CategoryFeatureValue;
}

// PATCH /admin/matrix/:id — see doc §2/§6: <MatrixCellSelect> is enum-only.
export class UpdateCategoryFeatureDto {
  @IsIn(CATEGORY_FEATURE_VALUES)
  value!: CategoryFeatureValue;
}
