import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseModule } from './database/database.module';
import { RedisModule } from './redis/redis.module';
import { CaseStudiesModule } from './case-studies/case-studies.module';
import { ServiceTagsModule } from './service-tags/service-tags.module';
import { TechStackItemsModule } from './tech-stack-items/tech-stack-items.module';
import { ServicesModule } from './services/services.module';
import { VerticalsModule } from './verticals/verticals.module';
import { CategoriesModule } from './categories/categories.module';
import { FeaturesModule } from './features/features.module';
import { ClientsModule } from './clients/clients.module';
import { TestimonialsModule } from './testimonials/testimonials.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),
    DatabaseModule,
    RedisModule,
    CaseStudiesModule,
    ServiceTagsModule,
    TechStackItemsModule,
    ServicesModule,
    VerticalsModule,
    CategoriesModule,
    FeaturesModule,
    ClientsModule,
    TestimonialsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
