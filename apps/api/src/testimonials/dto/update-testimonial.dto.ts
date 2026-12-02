import { PartialType } from '@nestjs/mapped-types';
import { CreateTestimonialDto } from './create-testimonial.dto';

// PATCH /admin/testimonials/:id — every field optional. clientId still
// isn't here: a testimonial doesn't get reassigned to a different client
// after creation (doc §0 — the relationship is what it's about), only its
// case_study_id link, author fields, content, and status change.
export class UpdateTestimonialDto extends PartialType(CreateTestimonialDto) {}
