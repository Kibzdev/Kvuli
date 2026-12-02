import { IsIn, IsInt, IsOptional, IsString, IsUrl, Min } from 'class-validator';

export const CASE_STUDY_MEDIA_TYPES = ['image', 'video'] as const;
export type CaseStudyMediaType = (typeof CASE_STUDY_MEDIA_TYPES)[number];

/** Nested gallery entry accepted inline on create, and the body of
 *  POST /admin/case-studies/:id/images. Despite the route name, this can be
 *  a short video clip too — `mediaType` says which; it's an ImageKit CDN
 *  URL either way, so the field shape doesn't otherwise change. */
export class CaseStudyImageInput {
  @IsUrl({ require_tld: false })
  url!: string;

  @IsOptional()
  @IsIn(CASE_STUDY_MEDIA_TYPES)
  mediaType?: CaseStudyMediaType;

  @IsOptional()
  @IsString()
  altText?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}
