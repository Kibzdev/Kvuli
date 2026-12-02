import { Module } from '@nestjs/common';
import {
  CaseStudiesController,
  CaseStudyServicesController,
  CaseStudyTagsController,
  CaseStudyTechnologiesController,
  PublicCaseStudiesController,
} from './case-studies.controller';
import { CaseStudiesService } from './case-studies.service';
import { FeaturesModule } from '../features/features.module';
import { TestimonialsModule } from '../testimonials/testimonials.module';

@Module({
  // FeaturesModule (exports FeaturesService) is imported for the
  // promote-to-library action — see case-studies.service.ts.
  // TestimonialsModule (exports TestimonialsService) is imported so the
  // public /work/[slug] detail response can include this case study's
  // testimonials — see "TESTIMONIAL INFORMATION ARCHITECTURE.md" §6.
  imports: [FeaturesModule, TestimonialsModule],
  controllers: [
    CaseStudiesController,
    CaseStudyTagsController,
    CaseStudyTechnologiesController,
    CaseStudyServicesController,
    PublicCaseStudiesController,
  ],
  providers: [CaseStudiesService],
})
export class CaseStudiesModule {}
