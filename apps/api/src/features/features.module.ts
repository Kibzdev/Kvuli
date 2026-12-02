import { Module } from '@nestjs/common';
import {
  FeaturesController,
  MatrixController,
  PublicFeaturesController,
} from './features.controller';
import { FeaturesService } from './features.service';

@Module({
  controllers: [FeaturesController, MatrixController, PublicFeaturesController],
  providers: [FeaturesService],
  // Exported so CaseStudiesModule can inject FeaturesService for the
  // "promote a custom row to a new library feature" action — see
  // "FEATURES INFORMATION ARCHITECTURE.md" §3 and features.service.ts.
  exports: [FeaturesService],
})
export class FeaturesModule {}
