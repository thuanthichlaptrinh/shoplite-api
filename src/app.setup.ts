import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from './shared/config/env.js';
import { ApiExceptionFilter } from './shared/http/api-exception.filter.js';
import { REQUEST_ID_HEADER, requestIdMiddleware } from './shared/http/request-id.middleware.js';
import { createValidationPipe } from './shared/http/validation.js';

/** HTTP behaviour shared by main.ts and the feature tests, so tests see the real contract. */
export function setupApp(app: INestApplication): void {
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  app.use(requestIdMiddleware);
  app.enableCors({
    origin: config.get('CORS_ORIGINS', { infer: true }),
    credentials: true,
    exposedHeaders: [REQUEST_ID_HEADER],
  });
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new ApiExceptionFilter());
  app.enableShutdownHooks();
}
