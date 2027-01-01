import { VersioningType, type INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import cookieParser from 'cookie-parser';
import type { Env } from './shared/config/env.js';
import { REQUEST_ID_HEADER, requestIdMiddleware } from './shared/http/request-id.middleware.js';

/** What only the app object can set up. Shared by main.ts and the feature tests. */
export function setupApp(app: INestApplication): void {
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  // Here rather than in a module, so it also runs before the body parser rejects broken JSON.
  app.use(requestIdMiddleware);
  app.use(cookieParser());
  app.enableCors({
    origin: config.get('CORS_ORIGINS', { infer: true }),
    credentials: true,
    exposedHeaders: [REQUEST_ID_HEADER],
  });
  // Together: /api/v1/...
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
  app.enableShutdownHooks();
}
