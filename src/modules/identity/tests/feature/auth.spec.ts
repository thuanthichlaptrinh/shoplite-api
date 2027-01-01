import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { createTestApp } from '../../../../../test/create-test-app.js';
import { clearUsers, cookieOf, createUser, PASSWORD, signIn } from '../../../../../test/users.js';
import { PrismaService } from '../../../../shared/database/prisma.service.js';

const AUTH = '/api/v1/auth';

describe('auth API', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const api = () => request(app.getHttpServer());
  const refresh = (cookie: string) => api().post(`${AUTH}/refresh`).set('Cookie', cookie);

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService, { strict: false });
  });
  beforeEach(() => clearUsers(app));
  afterAll(async () => {
    await app?.close();
  });

  // TC-AUTH-001, TC-AUTH-005
  it('registers a buyer, and never shows or stores a password or a token in the clear', async () => {
    const body = { email: ' A@Example.com ', password: PASSWORD, full_name: 'An' };
    const response = await api().post(`${AUTH}/register`).send(body).expect(201);

    expect(response.body.data.user).toMatchObject({ email: 'a@example.com', roles: ['BUYER'] });
    const [setCookie] = response.headers['set-cookie'] as unknown as string[];
    expect(setCookie).toMatch(/HttpOnly/);
    expect(setCookie).toMatch(/SameSite=Lax/);
    expect(setCookie).toMatch(/Path=\/api\/v1\/auth/);

    const token = cookieOf(response).split('=')[1]!;
    const stored = JSON.stringify([
      await prisma.user.findMany(),
      await prisma.refreshToken.findMany(),
    ]);
    expect(stored).not.toContain(PASSWORD);
    expect(stored).not.toContain(token);
    expect(JSON.stringify(response.body)).not.toContain(token);

    const again = await api()
      .post(`${AUTH}/register`)
      .send({ ...body, email: 'a@EXAMPLE.com' });
    expect(again.status).toBe(422);
    expect(again.body.error.details[0]).toMatchObject({ field: 'email', rule: 'unique' });
  });

  it('does not let anybody choose their own roles', async () => {
    const response = await api()
      .post(`${AUTH}/register`)
      .send({ email: 'a@example.com', password: PASSWORD, full_name: 'An', roles: ['ADMIN'] });

    expect(response.status).toBe(422);
    expect(response.body.error.details[0]).toMatchObject({ field: 'roles', rule: 'unknown_field' });
  });

  // TC-AUTH-002
  it('answers the same for a wrong password and for an unknown email', async () => {
    const { email } = await createUser(app, 'BUYER');

    const wrong = await api().post(`${AUTH}/login`).send({ email, password: 'wrong-password' });
    const unknown = await api()
      .post(`${AUTH}/login`)
      .send({ email: 'nobody@example.com', password: 'wrong-password' });

    const visible = ({ status, body }: request.Response) => ({
      status,
      error: { ...body.error, trace_id: '' },
    });
    expect(visible(wrong)).toEqual(visible(unknown));
    expect(wrong.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('tells a locked user so, but only after the right password', async () => {
    const { id, email } = await createUser(app, 'BUYER');
    const { cookie } = await signIn(app, email);
    await prisma.user.update({ where: { id }, data: { status: 'LOCKED' } });

    const right = await api().post(`${AUTH}/login`).send({ email, password: PASSWORD });
    const wrong = await api().post(`${AUTH}/login`).send({ email, password: 'wrong-password' });

    expect([right.status, right.body.error.code]).toEqual([403, 'ACCOUNT_LOCKED']);
    expect(wrong.body.error.code).toBe('INVALID_CREDENTIALS');
    await refresh(cookie).expect(401);
  });

  // TC-AUTH-003
  it('changes the refresh token every time, and ends the session when an old one comes back', async () => {
    const { email } = await createUser(app, 'BUYER');
    const first = (await signIn(app, email)).cookie;
    const otherDevice = (await signIn(app, email)).cookie;

    const second = cookieOf(await refresh(first).expect(200));
    expect(second).not.toBe(first);

    const reused = await refresh(first);
    expect([reused.status, reused.body.error.code]).toEqual([401, 'REFRESH_TOKEN_INVALID']);
    await refresh(second).expect(401);
    await refresh(otherDevice).expect(200);
  });

  it('never exchanges one token twice, even at the same moment', async () => {
    const { email } = await createUser(app, 'BUYER');
    const { cookie } = await signIn(app, email);

    const answers = await Promise.all([refresh(cookie), refresh(cookie), refresh(cookie)]);

    expect(answers.map((answer) => answer.status).sort((a, b) => a - b)).toEqual([200, 401, 401]);
  });

  it('refuses an expired refresh token, and a missing one', async () => {
    const { email } = await createUser(app, 'BUYER');
    const { cookie } = await signIn(app, email);
    await prisma.refreshToken.updateMany({ data: { expiresAt: new Date(0) } });

    await refresh(cookie).expect(401);
    await api().post(`${AUTH}/refresh`).expect(401);
  });

  it('signs out, twice if need be', async () => {
    const { email } = await createUser(app, 'BUYER');
    const { cookie } = await signIn(app, email);

    const response = await api().post(`${AUTH}/logout`).set('Cookie', cookie).expect(204);
    expect(response.headers['set-cookie']?.[0]).toMatch(/refresh_token=;/);
    await api().post(`${AUTH}/logout`).set('Cookie', cookie).expect(204);
    await refresh(cookie).expect(401);
  });

  it('ignores the cookie when the request comes from another site', async () => {
    const { email } = await createUser(app, 'BUYER');
    const { cookie } = await signIn(app, email);

    await refresh(cookie).set('Origin', 'https://evil.example').expect(403);
    await refresh(cookie).set('Origin', 'http://localhost:5276').expect(200);
  });

  it('accepts only its own, unexpired access tokens', async () => {
    const { id, email } = await createUser(app, 'BUYER');
    const me = (token: string) => api().get(`${AUTH}/me`).set('Authorization', `Bearer ${token}`);
    const payload = { sub: id, roles: ['BUYER'], sid: 'x' };
    const jwt = app.get(JwtService, { strict: false });

    await me((await signIn(app, email)).token).expect(200);
    await me(await jwt.signAsync(payload, { expiresIn: -1 })).expect(401);
    await me(await jwt.signAsync(payload, { secret: 'somebody-elses' })).expect(401);
    const none = await api().get(`${AUTH}/me`);
    expect([none.status, none.body.error.code]).toEqual([401, 'UNAUTHENTICATED']);
  });

  it('changes the password, and signs every other device out', async () => {
    const { email } = await createUser(app, 'BUYER');
    const other = await signIn(app, email);
    const mine = await signIn(app, email);
    const change = (current: string, next: string) =>
      api()
        .post(`${AUTH}/password/change`)
        .set('Authorization', `Bearer ${mine.token}`)
        .send({ current_password: current, new_password: next });

    expect((await change('wrong', 'another-one')).body.error.details[0]).toMatchObject({
      field: 'current_password',
      message_key: 'validation.password_wrong',
    });
    expect((await change(PASSWORD, PASSWORD)).body.error.details[0].rule).toBe('password_same');

    const changed = await change(PASSWORD, 'another-one').expect(200);
    await refresh(other.cookie).expect(401);
    await refresh(cookieOf(changed)).expect(200);
    await signIn(app, email, 'another-one');
  });
});
