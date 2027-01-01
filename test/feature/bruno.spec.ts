import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { App } from 'supertest/types.js';
import { createTestApp } from '../create-test-app.js';

const COLLECTION = join(import.meta.dirname, '../../docs/bruno-api/shoplite-api');

/** "GET /api/v1/admin/users/{}": names of path parameters do not matter. */
const normalize = (method: string, path: string) =>
  `${method.toUpperCase()} ${path.replaceAll(/\{\{?\w+\}?\}/g, '{}')}`;

function readBrunoRoutes(): Set<string> {
  const files = readdirSync(COLLECTION, { recursive: true, encoding: 'utf8' });
  const routes = files
    .filter((file) => file.endsWith('.yml'))
    .map((file) => readFileSync(join(COLLECTION, file), 'utf8'))
    .flatMap((text) => {
      const method = text.match(/^ {2}method: (\w+)$/m)?.[1];
      const path = text.match(/^ {2}url: ['"]\{\{baseUrl\}\}([^'"?]+)/m)?.[1];
      return method && path ? [normalize(method, path)] : [];
    });
  return new Set(routes);
}

describe('Bruno collection', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(async () => {
    await app?.close();
  });

  it('has a request for every route, and none for a route that is gone', () => {
    const { paths } = SwaggerModule.createDocument(app, new DocumentBuilder().build());
    const routes = Object.entries(paths).flatMap(([path, methods]) =>
      Object.keys(methods).map((method) => normalize(method, path)),
    );

    expect([...readBrunoRoutes()].sort()).toEqual(routes.sort());
  });
});
