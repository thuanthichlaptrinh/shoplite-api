import type { INestApplication } from '@nestjs/common';
import { DiscoveryService, MetadataScanner, Reflector } from '@nestjs/core';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { createTestApp } from '../../../../../test/create-test-app.js';
import { clearUsers, clientFor, createUser, signIn } from '../../../../../test/users.js';
import { PrismaService } from '../../../../shared/database/prisma.service.js';
import { Public, RequirePermission } from '../../public-api/index.js';

const USERS = '/api/v1/admin/users';
const ROLES = '/api/v1/admin/roles';

describe('staff, roles and permissions API', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService, { strict: false });
  });
  beforeEach(() => clearUsers(app));
  afterAll(async () => {
    await app?.close();
  });

  const ruleOf = (response: request.Response) =>
    response.body.error?.details[0]?.rule as string | undefined;
  const roleBody = (code: string, permissions: string[]) => ({
    code,
    name: code,
    description: '',
    permissions,
  });

  // TC-ROLE-005
  it('asks for a permission on every /admin route', () => {
    const reflector = app.get(Reflector);
    const scanner = app.get(MetadataScanner, { strict: false });
    const routes = app
      .get(DiscoveryService, { strict: false })
      .getControllers()
      .flatMap(({ instance, metatype }) => {
        const base = String(Reflect.getMetadata('path', metatype as object));
        const prototype = Object.getPrototypeOf(instance) as Record<string, () => unknown>;
        return scanner
          .getAllMethodNames(prototype)
          .map((name) => ({ name, handler: prototype[name]! }))
          .filter(({ handler }) => Reflect.hasMetadata('path', handler))
          .map(({ name, handler }) => ({ base, name, handler, metatype: metatype as () => void }));
      });
    const admin = routes.filter(({ base }) => base.startsWith('admin'));

    expect(admin.length).toBeGreaterThan(20);
    for (const { base, name, handler, metatype } of admin) {
      const targets = [handler, metatype];
      expect(
        reflector.getAllAndOverride(RequirePermission, targets),
        `${base} ${name}`,
      ).toBeTruthy();
      expect(reflector.getAllAndOverride(Public, targets), `${base} ${name}`).toBeFalsy();
    }
  });

  // TC-AUTH-004
  it('answers 401 without a token and 403 without the permission', async () => {
    const buyer = await clientFor(app, (await createUser(app, 'BUYER')).email);
    const viewer = await clientFor(app, (await createUser(app, ['user.view'])).email);

    await request(app.getHttpServer()).get(USERS).expect(401);
    await buyer().get(USERS).expect(403);
    await viewer().get(USERS).expect(200);
    await viewer().get(ROLES).expect(403);
  });

  // TC-USER-001, TC-USER-002
  it('creates staff with a temporary password that is good for nothing but changing it', async () => {
    const boss = await clientFor(app, (await createUser(app, 'SUPER_ADMIN')).email);
    const role = await boss()
      .post(ROLES)
      .send(roleBody('SUPPORT', ['user.view']))
      .expect(201);

    const created = await boss()
      .post(USERS)
      .send({ email: 'New@example.com', full_name: 'Mới', role_ids: [role.body.data.id] })
      .expect(201);
    const { id, email, temporary_password: temporary } = created.body.data;
    expect(created.headers['cache-control']).toBe('no-store');
    expect(created.body.data.roles.map((held: { code: string }) => held.code)).toEqual([
      'BUYER',
      'SUPPORT',
    ]);
    expect((await boss().get(`${USERS}/${id}`)).body.data).not.toHaveProperty('temporary_password');

    const { token } = await signIn(app, email, temporary);
    const asNew = (bearer: string) =>
      request.agent(app.getHttpServer()).set('Authorization', `Bearer ${bearer}`);
    const refused = await asNew(token).get(USERS);
    expect([refused.status, refused.body.error.code]).toEqual([403, 'PASSWORD_CHANGE_REQUIRED']);
    expect((await asNew(token).get('/api/v1/auth/me').expect(200)).body.data).toMatchObject({
      must_change_password: true,
      permissions: ['user.view'],
    });

    const changed = await asNew(token)
      .post('/api/v1/auth/password/change')
      .send({ current_password: temporary, new_password: 'my-own-password' })
      .expect(200);
    await asNew(changed.body.data.access_token).get(USERS).expect(200);
  });

  // TC-USER-006
  it('takes a permission away at once, without a new sign-in', async () => {
    const boss = await clientFor(app, (await createUser(app, 'SUPER_ADMIN')).email);
    const staff = await createUser(app, ['user.view']);
    const asStaff = await clientFor(app, staff.email);
    await asStaff().get(USERS).expect(200);

    await boss()
      .put(`${USERS}/${staff.id}/roles`)
      .send({ role_ids: [], lock_version: 0 })
      .expect(200);

    await asStaff().get(USERS).expect(403);
  });

  // TC-USER-003
  it('locks somebody out everywhere, with a reason that stays', async () => {
    const boss = await clientFor(app, (await createUser(app, 'SUPER_ADMIN')).email);
    const staff = await createUser(app, ['user.view']);
    const { cookie } = await signIn(app, staff.email);
    const asStaff = await clientFor(app, staff.email);

    await boss().post(`${USERS}/${staff.id}/lock`).send({ reason: 'Nghi lộ mật khẩu' }).expect(200);

    await asStaff().get(USERS).expect(401);
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookie)
      .expect(401);
    const detail = await boss().get(`${USERS}/${staff.id}`);
    expect(detail.body.data).toMatchObject({
      status: 'LOCKED',
      active_sessions: 0,
      recent_changes: [{ action: 'user.locked', reason: 'Nghi lộ mật khẩu' }],
    });

    // Once more changes nothing and leaves no second entry.
    await boss().post(`${USERS}/${staff.id}/lock`).send({ reason: 'x' }).expect(200);
    expect(await prisma.auditLog.count()).toBe(1);
    await boss().post(`${USERS}/${staff.id}/unlock`).expect(200);
    await signIn(app, staff.email);
  });

  // TC-USER-004
  it('does not let anybody change their own account', async () => {
    await createUser(app, 'SUPER_ADMIN');
    const self = await createUser(app, 'SUPER_ADMIN');
    const api = await clientFor(app, self.email);

    const answers = [
      await api().post(`${USERS}/${self.id}/lock`).send({ reason: 'x' }),
      await api().delete(`${USERS}/${self.id}?lock_version=0`),
      await api().put(`${USERS}/${self.id}/roles`).send({ role_ids: [], lock_version: 0 }),
      await api().post(`${USERS}/${self.id}/reset-password`),
    ];

    expect(answers.map(ruleOf)).toEqual(Array(4).fill('cannot_change_self'));
  });

  // TC-USER-005
  it('always keeps one active super admin, even when two lock each other at once', async () => {
    for (let round = 0; round < 8; round += 1) {
      await clearUsers(app);
      const [a, b] = [await createUser(app, 'SUPER_ADMIN'), await createUser(app, 'SUPER_ADMIN')];
      const [asA, asB] = [await clientFor(app, a.email), await clientFor(app, b.email)];

      const answers = await Promise.all([
        asA().post(`${USERS}/${b.id}/lock`).send({ reason: 'x' }),
        asB().post(`${USERS}/${a.id}/lock`).send({ reason: 'x' }),
      ]);

      expect(answers.filter((answer) => answer.status === 200)).toHaveLength(1);
      expect(await prisma.user.count({ where: { status: 'ACTIVE' } })).toBe(1);
    }
  });

  it('protects people who may do more than the one who asks', async () => {
    const desk = await createUser(app, ['user.view', 'user.manage', 'user.assign_role']);
    const finance = await createUser(app, ['payment.manage']);
    const boss = await createUser(app, 'SUPER_ADMIN');
    const buyer = await createUser(app, 'BUYER');
    const api = await clientFor(app, desk.email);

    for (const target of [finance, boss]) {
      await api().post(`${USERS}/${target.id}/reset-password`).expect(403);
      await api().post(`${USERS}/${target.id}/lock`).send({ reason: 'x' }).expect(403);
      await api()
        .put(`${USERS}/${target.id}`)
        .send({ email: 'mine@example.com', full_name: 'x', lock_version: 0 })
        .expect(403);
    }

    const grant = await api()
      .put(`${USERS}/${buyer.id}/roles`)
      .send({ role_ids: [finance.roleId], lock_version: 0 });
    expect(ruleOf(grant)).toBe('permission_escalation');
    expect(ruleOf(await api().post(`${USERS}/${buyer.id}/reset-password`))).toBe('not_staff');
    const earned = await api()
      .put(`${USERS}/${buyer.id}/roles`)
      .send({ role_ids: [buyer.roleId], lock_version: 0 });
    expect(ruleOf(earned)).toBe('role_not_assignable');

    const assignable = await api().get(`${ROLES}/assignable`).expect(200);
    expect(assignable.body.data.map((role: { id: number }) => role.id)).toEqual([desk.roleId]);
  });

  it('finds, edits and deletes users', async () => {
    const boss = await clientFor(app, (await createUser(app, 'SUPER_ADMIN')).email);
    const staff = await createUser(app, ['user.view']);
    const { cookie } = await signIn(app, staff.email);

    const found = await boss().get(`${USERS}?keyword=${staff.email.toUpperCase()}`).expect(200);
    expect(found.body.meta.total).toBe(1);
    const byRole = await boss().get(`${USERS}?role_id=${staff.roleId}&status=ACTIVE`);
    expect(byRole.body.data.map((user: { id: number }) => user.id)).toEqual([staff.id]);

    await boss()
      .put(`${USERS}/${staff.id}`)
      .send({ email: 'moved@example.com', full_name: 'Tên mới', lock_version: 0 })
      .expect(200);
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookie)
      .expect(401);
    await boss()
      .put(`${USERS}/${staff.id}`)
      .send({ email: 'again@example.com', full_name: 'x', lock_version: 0 })
      .expect(409);

    await boss().delete(`${USERS}/${staff.id}?lock_version=1`).expect(204);
    await boss().get(`${USERS}/${staff.id}`).expect(404);
  });

  // TC-ROLE-002, TC-ROLE-003, TC-ROLE-004
  it('guards roles against escalation, stale forms and deletion while in use', async () => {
    const boss = await clientFor(app, (await createUser(app, 'SUPER_ADMIN')).email);
    const clerk = await createUser(app, ['role.view', 'role.manage', 'shop.view']);
    const api = await clientFor(app, clerk.email);
    const strong = await createUser(app, ['payment.manage']);

    expect(
      ruleOf(
        await api()
          .post(ROLES)
          .send(roleBody('X', ['payment.manage'])),
      ),
    ).toBe('format');
    const stronger = await api()
      .post(ROLES)
      .send(roleBody('XY', ['shop.view', 'payment.manage']));
    expect(ruleOf(stronger)).toBe('permission_escalation');

    const { id } = (
      await api()
        .post(ROLES)
        .send(roleBody('XY', ['shop.view']))
        .expect(201)
    ).body.data;
    const sameCode = await api()
      .post(ROLES)
      .send({ ...roleBody('XY', ['shop.view']), name: 'Other' });
    const sameName = await api()
      .post(ROLES)
      .send({ ...roleBody('XZ', ['shop.view']), name: 'XY' });
    expect(sameCode.body.error.details[0]).toMatchObject({ field: 'code', rule: 'unique' });
    expect(sameName.body.error.details[0]).toMatchObject({ field: 'name', rule: 'unique' });

    const edit = (roleId: number, permissions: string[], version = 0) =>
      api()
        .put(`${ROLES}/${roleId}`)
        .send({ name: `n${roleId}`, description: '', permissions, lock_version: version });
    await edit(id, ['role.view']).expect(200);
    await edit(id, ['shop.view']).expect(409);
    expect(ruleOf(await edit(clerk.roleId, ['shop.view']))).toBe('cannot_change_own_role');
    // Taking away what one does not have is refused as well.
    expect(ruleOf(await edit(strong.roleId, ['shop.view']))).toBe('permission_escalation');

    const inUse = await boss().delete(`${ROLES}/${strong.roleId}?lock_version=0`);
    expect(inUse.body.error.details[0]).toMatchObject({
      rule: 'role_in_use',
      params: { count: 1 },
    });
    const system = await prisma.role.findFirstOrThrow({ where: { code: 'SELLER' } });
    expect(ruleOf(await boss().delete(`${ROLES}/${system.id}?lock_version=0`))).toBe('system_role');
    await api().delete(`${ROLES}/${id}?lock_version=1`).expect(204);
  });

  it('never leaves somebody with a role that is deleted at the same moment', async () => {
    const boss = await clientFor(app, (await createUser(app, 'SUPER_ADMIN')).email);
    for (let round = 0; round < 10; round += 1) {
      const user = await createUser(app, 'BUYER');
      const role = await prisma.role.create({ data: { code: `R_${round}`, name: `R ${round}` } });

      const [assigned, deleted] = await Promise.all([
        boss()
          .put(`${USERS}/${user.id}/roles`)
          .send({ role_ids: [role.id], lock_version: 0 }),
        boss().delete(`${ROLES}/${role.id}?lock_version=0`),
      ]);

      expect([
        [200, 422],
        [422, 204],
      ]).toContainEqual([assigned.status, deleted.status]);
    }
  });
});
