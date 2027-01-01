import { BusinessRuleException } from '../../../shared/kernel/domain-exception.js';
import { PERMISSIONS, type Permission } from './permission.js';

export const SUPER_ADMIN = 'SUPER_ADMIN';
export const BUYER = 'BUYER';
export const SELLER = 'SELLER';

/** Given by what people do, never by hand (USER-07). */
const EARNED_ROLES: readonly string[] = [BUYER, SELLER];

export const ROLE_CODE_PATTERN = /^[A-Z][A-Z0-9_]{1,49}$/;

/** What a user holds. */
export interface RoleGrant {
  readonly id: number;
  readonly code: string;
  readonly name: string;
  readonly permissions: readonly Permission[];
}

export interface Role extends RoleGrant {
  readonly description: string;
  readonly isSystem: boolean;
  /** Users that are not deleted. */
  readonly userCount: number;
  readonly lockVersion: number;
  readonly updatedAt: Date;
}

/** ROLE-02: SUPER_ADMIN always has everything, also what is added to the list later. */
export function permissionsOf(
  role: Pick<RoleGrant, 'code' | 'permissions'>,
): readonly Permission[] {
  return role.code === SUPER_ADMIN ? PERMISSIONS : role.permissions;
}

export const isEarned = (role: Pick<RoleGrant, 'code'>): boolean =>
  EARNED_ROLES.includes(role.code);

export function assertNotSystem(role: Role): void {
  if (role.isSystem) {
    throw new BusinessRuleException('id', 'system_role', 'System roles cannot be changed.');
  }
}
