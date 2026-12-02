import { PartialType } from '@nestjs/mapped-types';
import { CreateClientDto } from './create-client.dto';

// PATCH /admin/clients/:id — every field optional.
export class UpdateClientDto extends PartialType(CreateClientDto) {}
