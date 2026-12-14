import { Logger } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { apiReference } from '@scalar/nestjs-api-reference';
import type { Application, Request, Response } from 'express';

const logger = new Logger('ApiDocs');

export function resolveApiPrefix(env: NodeJS.ProcessEnv = process.env): string {
  const prefix = env.API_PREFIX?.trim().replace(/^\/+|\/+$/g, '');
  return prefix || 'api';
}

/**
 * Docs are on by default outside production. Set API_DOCS_ENABLED=true to
 * serve them in production too (e.g. for a public demo), or false to hide
 * them anywhere.
 */
export function isApiDocsEnabled(
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  const explicit = env.API_DOCS_ENABLED?.trim().toLowerCase();
  if (explicit) {
    return explicit === 'true' || explicit === '1' || explicit === 'yes';
  }
  return env.NODE_ENV?.trim().toLowerCase() !== 'production';
}

export function createOpenApiDocument(app: INestApplication) {
  const prefix = resolveApiPrefix();
  const config = new DocumentBuilder()
    .setTitle('Alcodist Academy API')
    .setDescription(
      [
        'Interactive reference for the trainee learning and activity tracking API.',
        'Every operation can be tried from this page — view or copy the generated cURL snippet, then send the request. Snippets target the **Local development** server (`http://localhost:3000`) by default; switch the server in Scalar to aim them at your own deployment.',
        '',
        '**Typical flow**',
        `1. \`POST /${prefix}/users/register\` creates an *inactive* trainee account.`,
        '2. A trainer activates the trainee (`POST /trainer/activate/:traineeId`).',
        `3. \`POST /${prefix}/auth/login\` returns a Bearer access token.`,
        '4. Click **Authorize** in Scalar, paste the token, and protected endpoints send it automatically (including in the cURL snippet).',
        '',
        '**Roles** — trainee endpoints require the `trainee` role; trainer endpoints require `trainer`.',
        '',
        '**Rate limits** — login is limited to 5 requests/minute and registration/password reset to 10/minute per IP (HTTP 429 beyond that).',
        '',
        '**Journals** — `date` is optional (defaults to now) and future dates are rejected; calendar days are compared in the Africa/Nairobi timezone.',
      ].join('\n'),
    )
    .setVersion('1.0.0')
    .addServer('http://localhost:3000', 'Local development')
    .addTag('Auth', 'Public login and password reset')
    .addTag('Users', 'Public registration')
    .addTag('Trainee', 'Endpoints requiring the trainee role')
    .addTag('Trainer', 'Endpoints requiring the trainer role')
    .addTag('Health', 'Liveness and readiness probes')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description:
          'Access token returned by POST /auth/login. Paste it into Scalar via Authorize.',
      },
      'bearerAuth',
    )
    .build();

  return SwaggerModule.createDocument(app, config);
}

/**
 * Serves the OpenAPI JSON at /<prefix>/openapi.json and the Scalar
 * reference UI at /<prefix>/reference. Returns false when docs are
 * disabled. Call before app.init()/listen(), after setGlobalPrefix().
 */
export function setupApiDocs(app: INestApplication): boolean {
  if (!isApiDocsEnabled()) {
    return false;
  }

  const prefix = resolveApiPrefix();
  const document = createOpenApiDocument(app);

  const httpApp = app.getHttpAdapter().getInstance() as Application;
  httpApp.get(`/${prefix}/openapi.json`, (_req: Request, res: Response) => {
    res.json(document);
  });

  app.use(
    `/${prefix}/reference`,
    apiReference({
      url: `/${prefix}/openapi.json`,
      pageTitle: 'Alcodist Academy API Reference',
      theme: 'default',
      layout: 'modern',
    }),
  );

  logger.log(
    `Scalar API reference: /${prefix}/reference (OpenAPI JSON: /${prefix}/openapi.json)`,
  );
  return true;
}
