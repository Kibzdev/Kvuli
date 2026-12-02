import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateProjectCategoryDto } from './create-category.dto';

// PATCH /admin/categories/:id — top-level fields only. Tags and components
// are managed through their own sub-resource endpoints once the category
// exists — same split as UpdateCaseStudyDto/UpdateServiceDto.
export class UpdateProjectCategoryDto extends PartialType(
  OmitType(CreateProjectCategoryDto, ['tags', 'components'] as const),
) {}
