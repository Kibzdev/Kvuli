import { IsUUID } from 'class-validator';

// POST /admin/case-study-tags — see INFORMATION ARCHITECTURE.md §2 (/work/[id]).
export class AttachCaseStudyTagDto {
  @IsUUID()
  caseStudyId!: string;

  @IsUUID()
  serviceTagId!: string;
}
