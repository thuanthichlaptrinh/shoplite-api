import type { INestApplication } from '@nestjs/common';
import type request from 'supertest';
import type { App } from 'supertest/types.js';
import { createTestApp } from '../../../../../test/create-test-app.js';
import { clearUsers, clientFor, createUser } from '../../../../../test/users.js';
import { PrismaService } from '../../../../shared/database/prisma.service.js';

const URL = '/api/v1/admin/categories';

describe('admin categories API', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let api: () => ReturnType<typeof request.agent>;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService, { strict: false });
    await clearUsers(app);
    const staff = await createUser(app, [
      'category.manage',
      'category.view',
      'product.manage',
      'product.view',
    ]);
    api = await clientFor(app, staff.email);
  });

  beforeEach(async () => {
    await prisma.$executeRaw`TRUNCATE mst_category RESTART IDENTITY CASCADE`;
  });

  afterAll(async () => {
    await app?.close();
  });

  async function create(slug: string, parentId: number | null = null) {
    const response = await api().post(URL).send({ name: slug, slug, parent_id: parentId });
    expect(response.status).toBe(201);
    return response.body.data as { id: number; lock_version: number };
  }

  it('reports invalid fields in the error envelope', async () => {
    const response = await api()
      .post(URL)
      .set('X-Request-Id', 'test-1')
      .send({ name: ' ', slug: 'Sai Slug', parent_id: null, extra: 1 });

    expect(response.status).toBe(422);
    expect(response.body.error).toMatchObject({ code: 'VALIDATION_FAILED', trace_id: 'test-1' });
    expect(
      response.body.error.details.map((d: { field: string; rule: string }) => [d.field, d.rule]),
    ).toEqual(
      expect.arrayContaining([
        ['name', 'required'],
        ['slug', 'format'],
        ['extra', 'unknown_field'],
      ]),
    );
  });

  it('keeps slug unique among live categories, and frees it after a delete', async () => {
    const first = await create('dien-thoai');

    const duplicate = await api()
      .post(URL)
      .send({ name: 'x', slug: 'dien-thoai', parent_id: null });
    expect(duplicate.status).toBe(422);
    expect(duplicate.body.error.details[0]).toMatchObject({ field: 'slug', rule: 'unique' });

    await api().delete(`${URL}/${first.id}?lock_version=0`).expect(204);
    await create('dien-thoai');
  });

  it('rejects a stale lock_version without changing the row', async () => {
    const { id } = await create('a');
    const body = { slug: 'a', parent_id: null, lock_version: 0 };

    await api()
      .put(`${URL}/${id}`)
      .send({ ...body, name: 'first' })
      .expect(200);
    const stale = await api()
      .put(`${URL}/${id}`)
      .send({ ...body, name: 'second' });

    expect(stale.status).toBe(409);
    expect(stale.body.error.code).toBe('DB_OPTIMISTIC_LOCK_FAILED');
    const current = await api().get(`${URL}/${id}`);
    expect(current.body.data).toMatchObject({ name: 'first', lock_version: 1 });
  });

  it('lets only one of two opposite moves through', async () => {
    const a = await create('a');
    const b = await create('b');
    const move = (id: number, slug: string, parentId: number) =>
      api().put(`${URL}/${id}`).send({ name: slug, slug, parent_id: parentId, lock_version: 0 });

    const responses = await Promise.all([move(a.id, 'a', b.id), move(b.id, 'b', a.id)]);

    expect(responses.map((r) => r.status).sort((x, y) => x - y)).toEqual([200, 422]);
  });

  it('refuses to delete a category that still has children', async () => {
    const parent = await create('parent');
    await create('child', parent.id);

    const response = await api().delete(`${URL}/${parent.id}?lock_version=0`);

    expect(response.status).toBe(422);
    expect(response.body.error.details[0].rule).toBe('category_has_children');
  });
});
