import { IsUUID } from 'class-validator';

// POST /admin/case-study-services — see
// " SERVICES INFORMATION ARCHITECTURE.MD" §0/§1: attaching a Services
// Directory entry to a case study happens from this module (the Work
// module), never from the services module itself.
export class AttachCaseStudyServiceDto {
  @IsUUID()
  caseStudyId!: string;

  @IsUUID()
  serviceId!: string;
}
