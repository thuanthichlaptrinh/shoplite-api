import type { INestApplication } from '@nestjs/common';
import type request from 'supertest';
import type { App } from 'supertest/types.js';
import { createTestApp } from '../../../../../test/create-test-app.js';
import { clearUsers, clientFor, createUser } from '../../../../../test/users.js';
import { PrismaService } from '../../../../shared/database/prisma.service.js';

const ADMIN = '/api/v1/admin/products';
const CATEGORIES = '/api/v1/admin/categories';
const BUYER = '/api/v1/buyer';

describe('products API', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let api: () => ReturnType<typeof request.agent>;
  let staffId: number;
  let root: number;
  let child: number;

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
    staffId = staff.id;
    api = await clientFor(app, staff.email);
  });

  beforeEach(async () => {
    await prisma.$executeRaw`TRUNCATE mst_category, mst_product RESTART IDENTITY CASCADE`;
    root = (await prisma.category.create({ data: { name: 'Điện tử', slug: 'dien-tu' } })).id;
    child = (
      await prisma.category.create({
        data: { name: 'Điện thoại', slug: 'dien-thoai', parentId: root },
      })
    ).id;
  });

  afterAll(async () => {
    await app?.close();
  });

  const body = (slug: string, changes: object = {}) => ({
    category_id: child,
    name: `Sản phẩm ${slug}`,
    slug,
    description: null,
    price: 1000,
    stock: 5,
    ...changes,
  });

  async function create(slug: string, changes: object = {}) {
    const response = await api().post(ADMIN).send(body(slug, changes));
    expect(response.status).toBe(201);
    return response.body.data as { id: number; lock_version: number };
  }

  it('creates, reads, updates and deletes a product', async () => {
    const { id } = await create('a', { description: 'Mô tả' });

    const shown = await api().get(`${ADMIN}/${id}`).expect(200);
    expect(shown.body.data).toMatchObject({
      category_name: 'Điện thoại',
      description: 'Mô tả',
      price: 1000,
      lock_version: 0,
    });

    expect(await prisma.product.findUnique({ where: { id } })).toMatchObject({
      createdBy: staffId,
      updatedBy: staffId,
    });

    const updated = await api()
      .put(`${ADMIN}/${id}`)
      .send(body('a', { price: 2000, lock_version: 0 }));
    expect(updated.body.data).toMatchObject({ price: 2000, description: null, lock_version: 1 });

    await api().delete(`${ADMIN}/${id}?lock_version=1`).expect(204, '');
    await api().get(`${ADMIN}/${id}`).expect(404);
    await create('a');
  });

  // PRD-03
  it.each([
    [0, 'min'],
    [-1, 'min'],
    [10.5, 'integer'],
    [3_000_000_000, 'max'],
    ['1000', 'integer'],
  ])('refuses the price %s', async (price, rule) => {
    const response = await api().post(ADMIN).send(body('a', { price }));

    expect(response.status).toBe(422);
    expect(response.body.error.details).toMatchObject([{ field: 'price', rule }]);
  });

  it('reports a missing category and a taken slug on their fields', async () => {
    await create('a');

    const category = await api()
      .post(ADMIN)
      .send(body('b', { category_id: 999 }));
    const slug = await api().post(ADMIN).send(body('a'));

    expect([category.status, slug.status]).toEqual([422, 422]);
    expect(category.body.error.details[0]).toMatchObject({
      field: 'category_id',
      message_key: 'business.category_not_found',
    });
    expect(slug.body.error.details[0]).toMatchObject({ field: 'slug', rule: 'unique' });
  });

  it('rejects a stale lock_version', async () => {
    const { id } = await create('a');
    await api()
      .put(`${ADMIN}/${id}`)
      .send(body('a', { lock_version: 0 }))
      .expect(200);

    const stale = await api()
      .put(`${ADMIN}/${id}`)
      .send(body('a', { lock_version: 0 }));

    expect(stale.status).toBe(409);
    expect(stale.body.error.code).toBe('DB_OPTIMISTIC_LOCK_FAILED');
  });

  it('answers 404 for an unknown id, before it looks at the category', async () => {
    const update = await api()
      .put(`${ADMIN}/999`)
      .send(body('a', { category_id: 999, lock_version: 0 }));
    const remove = await api().delete(`${ADMIN}/999?lock_version=0`);

    expect([update.status, remove.status]).toEqual([404, 404]);
  });

  it('filters by a category with everything below it, and by keyword', async () => {
    await create('trong-con', { name: 'Tai nghe' });
    await create('trong-goc', { name: 'Loa', category_id: root });

    const count = async (query: string) =>
      (await api().get(`${ADMIN}?${query}`).expect(200)).body.meta.total as number;

    expect(await count(`category_id=${root}`)).toBe(2);
    expect(await count(`category_id=${child}`)).toBe(1);
    expect(await count('category_id=999')).toBe(0);
    expect(await count(`keyword=${encodeURIComponent('TAI')}`)).toBe(1);
  });

  it('does not repeat rows between pages when the sort value is equal', async () => {
    for (const slug of ['a', 'b', 'c', 'd', 'e']) {
      await create(slug);
    }

    const pages = await Promise.all(
      [1, 2, 3].map((page) => api().get(`${BUYER}/products?sort=price&per_page=2&page=${page}`)),
    );

    const ids = pages.flatMap((page) => page.body.data.map((item: { id: number }) => item.id));
    expect(new Set(ids).size).toBe(5);
    expect(pages[0]!.body.meta).toEqual({ total: 5, page: 1, per_page: 2, total_pages: 3 });
  });

  it('shows buyers only what they may see', async () => {
    await create('a');

    const products = await api().get(`${BUYER}/products`).expect(200);
    const categories = await api().get(`${BUYER}/categories`).expect(200);

    expect(Object.keys(products.body.data[0]).sort()).toEqual(
      ['category_id', 'id', 'image_url', 'name', 'price', 'slug'].sort(),
    );
    expect(categories.body).toEqual({
      data: [
        {
          id: root,
          name: 'Điện tử',
          slug: 'dien-tu',
          image_url: null,
          children: [
            { id: child, name: 'Điện thoại', slug: 'dien-thoai', image_url: null, children: [] },
          ],
        },
      ],
    });
  });

  it('refuses buyer filters that are not ready yet', async () => {
    await api().get(`${BUYER}/products?min_rating=4`).expect(422);
    await api().get(`${BUYER}/products?sort=popular`).expect(422);
  });

  // PRD-05
  it('refuses to delete a category that still has products', async () => {
    const { id } = await create('a');

    const refused = await api().delete(`${CATEGORIES}/${child}?lock_version=0`);
    expect(refused.status).toBe(422);
    expect(refused.body.error.details[0].rule).toBe('category_has_products');

    await api().delete(`${ADMIN}/${id}?lock_version=0`).expect(204);
    await api().delete(`${CATEGORIES}/${child}?lock_version=0`).expect(204);
  });

  it('never leaves a product in a category that is deleted at the same moment', async () => {
    for (let round = 0; round < 15; round += 1) {
      const { id } = await prisma.category.create({
        data: { name: `c${round}`, slug: `c${round}` },
      });

      const [added, removed] = await Promise.all([
        api()
          .post(ADMIN)
          .send(body(`p${round}`, { category_id: id })),
        api().delete(`${CATEGORIES}/${id}?lock_version=0`),
      ]);

      expect([added.status, removed.status]).toSatisfy(
        ([post, del]: number[]) => (post === 201 && del === 422) || (post === 422 && del === 204),
      );
    }
  });

  it('answers 400 for an id that cannot exist', async () => {
    await api().get(`${ADMIN}/abc`).expect(400);
    await api().get(`${ADMIN}/99999999999`).expect(400);
  });

  it('keeps the trace id when the JSON is broken', async () => {
    const response = await api()
      .post(ADMIN)
      .set('Content-Type', 'application/json')
      .set('X-Request-Id', 'test-2')
      .send('{');

    expect(response.status).toBe(400);
    expect(response.body.error).toMatchObject({ code: 'BAD_REQUEST', trace_id: 'test-2' });
  });
});
