import { Module } from '@nestjs/common';
import {
  ClientTestimonialsController,
  TestimonialsController,
  PublicTestimonialsController,
} from './testimonials.controller';
import { TestimonialsService } from './testimonials.service';

// Exports TestimonialsService: ClientsModule imports this for the
// is_public-toggle side effect (doc §5/§9), CaseStudiesModule imports this
// to include a case study's testimonials in its public detail response
// (doc §6). Neither of those modules is imported back here — Testimonials
// only ever reads the `clients`/`case_studies` schema tables directly
// (see testimonials.service.ts), not their services, so there's no
// circular module dependency in either direction.
@Module({
  controllers: [
    ClientTestimonialsController,
    TestimonialsController,
    PublicTestimonialsController,
  ],
  providers: [TestimonialsService],
  exports: [TestimonialsService],
})
export class TestimonialsModule {}
