import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Length,
  Max,
  Min,
} from 'class-validator';

export const TESTIMONIAL_STATUSES = ['draft', 'published'] as const;
export type TestimonialStatus = (typeof TESTIMONIAL_STATUSES)[number];

// POST /admin/clients/:clientId/testimonials — see
// "TESTIMONIAL INFORMATION ARCHITECTURE.md" §2. `clientId` itself comes
// from the route param, not the body (doc §0/§4 — creation always starts
// from "which client is this about", scoped under that client's tab), so
// it isn't a field here; TestimonialsService attaches it.
export class CreateTestimonialDto {
  // Doc §4: restricted (in the admin UI's <CaseStudyLinkPicker>) to the
  // same client's own case studies — case_studies.client_id doesn't exist
  // yet (see "CLIENT INFORMATION ARCHITECTURE.md" §0/clients.service.ts),
  // so that cross-check can't be enforced server-side today; this only
  // validates the case study exists at all.
  @IsOptional()
  @IsUUID()
  caseStudyId?: string;

  // Doc §1: who's actually quoted — independent of the client's own
  // contact_* fields, even though the admin form pre-fills from them.
  @IsString()
  @Length(1, 255)
  authorName!: string;

  @IsOptional()
  @IsString()
  @Length(1, 255)
  authorTitle?: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  authorPhotoUrl?: string;

  // Doc §2: a testimonial needs at least one of quoteContent/videoUrl —
  // enforced in TestimonialsService (not per-field here, it's a cross-field
  // rule), and deliberately not a DB constraint either (doc §2).
  @IsOptional()
  @IsString()
  quoteContent?: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  videoUrl?: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  videoThumbnailUrl?: string;

  // Doc §5: required before publish only when the linked client is
  // non-public — validated in TestimonialsService against the client's
  // is_public at publish time, not here (this DTO has no client context).
  @IsOptional()
  @IsString()
  anonymizedByline?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  rating?: number;

  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @IsOptional()
  @IsIn(TESTIMONIAL_STATUSES)
  status?: TestimonialStatus;
}
