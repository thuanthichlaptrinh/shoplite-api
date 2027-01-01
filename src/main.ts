import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { setupApp } from './app.setup.js';
import type { Env } from './shared/config/env.js';

const app = await NestFactory.create(AppModule);
setupApp(app);

const openApi = new DocumentBuilder()
  .setTitle('ShopLite API')
  .setVersion('1')
  .addBearerAuth()
  .addSecurityRequirements('bearer')
  .build();
SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, openApi));

const config = app.get<ConfigService<Env, true>>(ConfigService);
await app.listen(config.get('PORT', { infer: true }), config.get('HOST', { infer: true }));
Logger.log(`API ${await app.getUrl()}/api/v1, Swagger ${await app.getUrl()}/docs`, 'Bootstrap');
