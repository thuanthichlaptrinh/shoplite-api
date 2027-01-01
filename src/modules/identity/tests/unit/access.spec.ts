import { Access } from '../../domain/access.js';
import { PERMISSIONS, type Permission } from '../../domain/permission.js';
import type { User } from '../../domain/user.js';

const role = (code: string, permissions: Permission[] = []) => ({
  id: 1,
  code,
  name: code,
  permissions,
});
const user = (id: number, ...roles: ReturnType<typeof role>[]) =>
  ({ id, roles }) as unknown as User;

describe('Access', () => {
  const support = new Access(
    user(1, role('SUPPORT', ['shop.view']), role('DESK', ['user.view', 'user.manage'])),
  );
  const superAdmin = new Access(user(2, role('SUPER_ADMIN')));

  it('joins the permissions of all roles', () => {
    expect(support.permissions.sort()).toEqual(['shop.view', 'user.manage', 'user.view']);
    expect(superAdmin.permissions).toHaveLength(PERMISSIONS.length);
  });

  it('may manage people who can do as much or less, never more', () => {
    expect(() => support.assertMayManage(user(3, role('A', ['shop.view'])))).not.toThrow();
    expect(() => support.assertMayManage(user(3, role('A', ['payment.manage'])))).toThrow();
    expect(() => support.assertMayManage(user(3, role('SUPER_ADMIN')))).toThrow();
    expect(() => superAdmin.assertMayManage(user(3, role('SUPER_ADMIN')))).not.toThrow();
  });

  it('does not take somebody with every permission for a super admin', () => {
    const almost = new Access(user(4, role('ALL', [...PERMISSIONS])));

    expect(() => almost.assertMayManage(user(3, role('SUPER_ADMIN')))).toThrow();
    expect(() => almost.assertMayAssign([role('SUPER_ADMIN')])).toThrow();
  });

  it('gives only what it has, and never BUYER or SELLER', () => {
    expect(() => support.assertMayGrant(['shop.view'])).not.toThrow();
    expect(() => support.assertMayGrant(['shop.view', 'audit.view'])).toThrow();
    expect(() => superAdmin.assertMayAssign([role('SELLER')])).toThrow();
  });
});
