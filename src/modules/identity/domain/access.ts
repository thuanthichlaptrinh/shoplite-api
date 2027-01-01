import {
  AccessDeniedException,
  BusinessRuleException,
} from '../../../shared/kernel/domain-exception.js';
import type { Permission } from './permission.js';
import { isEarned, permissionsOf, SUPER_ADMIN, type RoleGrant } from './role.js';
import { isSuperAdmin, type User } from './user.js';

/** What one signed-in person may do: all permissions of all their roles. */
export class Access {
  readonly userId: number;
  readonly isSuperAdmin: boolean;
  private readonly granted: ReadonlySet<Permission>;

  constructor(user: User) {
    this.userId = user.id;
    this.isSuperAdmin = isSuperAdmin(user);
    this.granted = new Set(user.roles.flatMap((role) => permissionsOf(role)));
  }

  get permissions(): Permission[] {
    return [...this.granted];
  }

  has(permission: Permission): boolean {
    return this.granted.has(permission);
  }

  /** USER-04 */
  assertNotSelf(target: User): void {
    if (target.id === this.userId) {
      throw new BusinessRuleException(
        'id',
        'cannot_change_self',
        'You cannot do this to your own account.',
      );
    }
  }

  /**
   * USER-08. Without it, staff who may reset passwords could take over an account that is allowed
   * to do more than theirs.
   */
  assertMayManage(target: User): void {
    const reaches = target.roles.every((role) => this.covers(role));
    if (!reaches) {
      throw new AccessDeniedException('This person may do more than you.');
    }
  }

  /** ROLE-05 */
  assertMayGrant(permissions: Iterable<Permission>): void {
    if ([...permissions].some((permission) => !this.has(permission))) {
      throw escalation('permissions');
    }
  }

  /** ROLE-05 and USER-07, for roles that are given as well as for roles that are taken away. */
  assertMayAssign(roles: readonly RoleGrant[]): void {
    if (roles.some(isEarned)) {
      throw new BusinessRuleException(
        'roleIds',
        'role_not_assignable',
        'This role cannot be given by hand.',
      );
    }
    if (!roles.every((role) => this.covers(role))) {
      throw escalation('roleIds');
    }
  }

  mayAssign(role: RoleGrant): boolean {
    return !isEarned(role) && this.covers(role);
  }

  /** SUPER_ADMIN is more than the sum of today's permissions, so only its own kind covers it. */
  private covers(role: RoleGrant): boolean {
    return role.code === SUPER_ADMIN
      ? this.isSuperAdmin
      : permissionsOf(role).every((permission) => this.has(permission));
  }
}

const escalation = (field: string) =>
  new BusinessRuleException(
    field,
    'permission_escalation',
    'You cannot give a permission that you do not have.',
  );
