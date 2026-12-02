import { IsUUID } from 'class-validator';

// POST /admin/service-technologies — see
// " SERVICES INFORMATION ARCHITECTURE.MD" §2 (/services/[id]).
export class AttachServiceTechnologyDto {
  @IsUUID()
  serviceId!: string;

  @IsUUID()
  techStackItemId!: string;
}
