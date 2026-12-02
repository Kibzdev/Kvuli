import { PartialType } from '@nestjs/mapped-types';
import { CreateTechStackItemDto } from './create-tech-stack-item.dto';

// PATCH /admin/tech-stack-items/:id — every field optional, but `slug`
// keeps its @Length(1, 120) from CreateTechStackItemDto: if it's sent at
// all, it can't be blanked to empty. See "VERTICALS AND STACKS.md" §4 —
// slug is a hard requirement, not a soft warning, since /work?tech=:slug
// and the Work/Services <TechStackPicker>s key off it.
export class UpdateTechStackItemDto extends PartialType(
  CreateTechStackItemDto,
) {}
