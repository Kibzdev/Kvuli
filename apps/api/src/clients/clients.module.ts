import { Module } from '@nestjs/common';
import {
  ClientsController,
  PublicClientsController,
} from './clients.controller';
import { ClientsService } from './clients.service';
import { TestimonialsModule } from '../testimonials/testimonials.module';

@Module({
  // TestimonialsModule (exports TestimonialsService) is imported for the
  // is_public-toggle side effect — see clients.service.ts and
  // "TESTIMONIAL INFORMATION ARCHITECTURE.md" §5/§9.
  imports: [TestimonialsModule],
  controllers: [ClientsController, PublicClientsController],
  providers: [ClientsService],
})
export class ClientsModule {}
