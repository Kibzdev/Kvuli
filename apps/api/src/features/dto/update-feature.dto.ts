import { PartialType } from '@nestjs/mapped-types';
import { CreateFeatureDto } from './create-feature.dto';

// PATCH /admin/features/:id — every field optional.
export class UpdateFeatureDto extends PartialType(CreateFeatureDto) {}
