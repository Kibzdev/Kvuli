import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateCaseStudyDto } from './create-case-study.dto';

// PATCH /admin/case-studies/:id — top-level fields only. Nested
// images/features/tags/technologies are managed through their own
// sub-resource endpoints once the case study exists (see
// INFORMATION ARCHITECTURE.md §2, /work/[id]).
export class UpdateCaseStudyDto extends PartialType(
  OmitType(CreateCaseStudyDto, [
    'images',
    'features',
    'serviceTagIds',
    'techStackItemIds',
    'serviceIds',
  ] as const),
) {}
