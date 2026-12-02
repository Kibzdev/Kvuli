import { IsUUID } from 'class-validator';

// POST /admin/case-study-technologies — see INFORMATION ARCHITECTURE.md §2 (/work/[id]).
export class AttachCaseStudyTechnologyDto {
  @IsUUID()
  caseStudyId!: string;

  @IsUUID()
  techStackItemId!: string;
}
