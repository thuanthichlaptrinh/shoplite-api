import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { PasswordHasher } from '../src/modules/identity/application/ports/password-hasher.js';
import type { Permission } from '../src/modules/identity/domain/permission.js';
import { PrismaService } from '../src/shared/database/prisma.service.js';

export const PASSWORD = 'correct-horse';
let passwordHash: string | undefined;
let sequence = 0;

/** Leaves only the three system roles, which come with the migration. */
export async function clearUsers(app: INestApplication<App>): Promise<void> {
  const prisma = app.get(PrismaService, { strict: false });
  await prisma.$executeRaw`TRUNCATE mst_user RESTART IDENTITY CASCADE`;
  await prisma.$executeRaw`DELETE FROM mst_role_permission`;
  await prisma.$executeRaw`DELETE FROM mst_role WHERE NOT is_system`;
}

/** `access` is the code of a system role, or the permissions of a role made for this user. */
export async function createUser(
  app: INestApplication<App>,
  access: 'SUPER_ADMIN' | 'BUYER' | Permission[],
) {
  const prisma = app.get(PrismaService, { strict: false });
  passwordHash ??= await app.get(PasswordHasher, { strict: false }).hash(PASSWORD);
  sequence += 1;

  const role = Array.isArray(access)
    ? await prisma.role.create({
        data: {
          code: `ROLE_${sequence}`,
          name: `Role ${sequence}`,
          permissions: { create: access.map((permission) => ({ permission })) },
        },
      })
    : await prisma.role.findFirstOrThrow({ where: { code: access } });
  const user = await prisma.user.create({
    data: {
      email: `user${sequence}@example.com`,
      fullName: `User ${sequence}`,
      passwordHash,
      roles: { create: { roleId: role.id } },
    },
  });
  return { id: user.id, email: user.email, roleId: role.id };
}

export async function signIn(app: INestApplication<App>, email: string, password = PASSWORD) {
  const response = await request(app.getHttpServer())
    .post('/api/v1/auth/login')
    .send({ email, password });
  expect(response.status).toBe(200);
  return {
    token: response.body.data.access_token as string,
    cookie: cookieOf(response),
  };
}

/** `refresh_token=…`, ready to be sent back. */
export const cookieOf = (response: request.Response): string =>
  String(response.headers['set-cookie']?.[0]).split(';')[0]!;

/** A client that sends the access token with every request. */
export async function clientFor(app: INestApplication<App>, email: string) {
  const { token } = await signIn(app, email);
  return () => request.agent(app.getHttpServer()).set('Authorization', `Bearer ${token}`);
}
