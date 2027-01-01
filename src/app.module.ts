import { Module, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { CatalogModule } from './modules/catalog/catalog.module.js';
import { IdentityModule } from './modules/identity/identity.module.js';
import { envSchema } from './shared/config/env.js';
import { DatabaseModule } from './shared/database/database.module.js';
import { ApiExceptionFilter } from './shared/http/api-exception.filter.js';
import { EnvelopeInterceptor } from './shared/http/envelope.interceptor.js';
import { VALIDATION_OPTIONS } from './shared/http/validation.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validationSchema: envSchema }),
    DatabaseModule,
    IdentityModule,
    CatalogModule,
  ],
  providers: [
    { provide: APP_PIPE, useFactory: () => new ValidationPipe(VALIDATION_OPTIONS) },
    { provide: APP_INTERCEPTOR, useClass: EnvelopeInterceptor },
    { provide: APP_FILTER, useClass: ApiExceptionFilter },
  ],
})
export class AppModule {}
