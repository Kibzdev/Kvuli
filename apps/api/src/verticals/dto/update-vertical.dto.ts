import { PartialType } from '@nestjs/mapped-types';
import { CreateVerticalDto } from './create-vertical.dto';

// PATCH /admin/verticals/:id — every field optional.
export class UpdateVerticalDto extends PartialType(CreateVerticalDto) {}
