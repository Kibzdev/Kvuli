import { IsInt, IsOptional, IsString, Length, Min } from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';

/** Nested tag entry accepted inline on create, and the body of
 *  POST /admin/categories/:id/tags. */
export class CategoryTagInput {
  @IsString()
  @Length(1, 100)
  label!: string;

  // Doc doesn't specify a format — free text (hex code or design-token name).
  @IsOptional()
  @IsString()
  @Length(1, 32)
  color?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

/** PATCH /admin/categories/:id/tags/:tagId — every field optional. */
export class UpdateCategoryTagDto extends PartialType(CategoryTagInput) {}
