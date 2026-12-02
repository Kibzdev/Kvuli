import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Min,
} from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';

export const CATEGORY_COMPONENT_GROUPS = [
  'core',
  'deliverable',
  'stack',
] as const;
export type CategoryComponentGroup = (typeof CATEGORY_COMPONENT_GROUPS)[number];

/** Nested component entry accepted inline on create, and the body of
 *  POST /admin/categories/:id/components — one of the 3
 *  <ComponentGroupEditor> tabs (core / deliverable / stack). */
export class CategoryComponentInput {
  @IsIn(CATEGORY_COMPONENT_GROUPS)
  group!: CategoryComponentGroup;

  @IsString()
  @Length(1, 150)
  label!: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

/** PATCH /admin/categories/:id/components/:componentId — every field optional. */
export class UpdateCategoryComponentDto extends PartialType(
  CategoryComponentInput,
) {}
