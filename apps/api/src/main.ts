import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  // CORS_ORIGIN, when set, pins a single exact origin (use this in
  // production). Left unset, fall back to any http://localhost:<port> — in
  // dev, `next dev` silently picks a different port whenever the default
  // is taken (3000 -> 3001 -> ...), and pinning one port here caused a
  // same-machine dev request to be rejected as if the API weren't running.
  const configuredOrigin = config.get<string>('CORS_ORIGIN');
  app.enableCors({
    origin: configuredOrigin || /^http:\/\/localhost:\d+$/,
    credentials: true,
  });

  // Routes below resolve at /api/... (e.g. /api/admin/case-studies), matching
  // the paths in INFORMATION ARCHITECTURE.md. '/' and '/health' stay
  // unprefixed for load-balancer/infra health checks.
  app.setGlobalPrefix('api', { exclude: ['/', 'health'] });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // strip unknown properties
      forbidNonWhitelisted: true,
      transform: true, // apply @Type()/class-transformer conversions
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  const port = config.get<number>('PORT', 4000);
  await app.listen(port);
}
bootstrap();
