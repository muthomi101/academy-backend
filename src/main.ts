import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import type { Application } from 'express';
import { AppModule } from './app.module';
import { setupApiDocs } from './config/openapi.config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix(process.env.API_PREFIX || 'api');

  // Mount the Scalar reference before helmet: its page loads the Scalar
  // client from a CDN, which the API's strict CSP would otherwise block.
  // The API routes themselves still get helmet's defaults.
  setupApiDocs(app);

  app.use(helmet());

  // Only trust proxy headers (X-Forwarded-For) when explicitly behind a
  // trusted reverse proxy; otherwise clients could spoof their IP and
  // bypass the per-IP throttles.
  const trustProxy = process.env.TRUST_PROXY?.trim();
  if (trustProxy) {
    const instance = app
      .getHttpAdapter()
      .getInstance() as unknown as Application;
    instance.set('trust proxy', trustProxy === 'true' ? true : trustProxy);
  }

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      forbidUnknownValues: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  const allowedOrigins = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: allowedOrigins.length ? allowedOrigins : ['http://localhost:5173'],
    credentials: true,
  });

  app.enableShutdownHooks();

  const port = Number(process.env.PORT || 3000);
  await app.listen(port, '0.0.0.0');
  Logger.log(`Server listening on port ${port}`);
}

void bootstrap();
