import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateServiceDto } from './create-service.dto';

// PATCH /admin/services/:id — top-level fields only. Technologies are
// managed through their own sub-resource endpoint (service-technologies)
// once the service exists — same split as UpdateCaseStudyDto.
export class UpdateServiceDto extends PartialType(
  OmitType(CreateServiceDto, ['techStackItemIds'] as const),
) {}
