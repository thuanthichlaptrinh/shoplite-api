import type { Role } from '../../domain/role.js';

export class RoleResource {
  id: number;
  code: string;
  name: string;
  description: string;
  /** System roles cannot be changed or deleted. */
  is_system: boolean;
  permissions: string[];
  user_count: number;
  lock_version: number;
  /** ISO 8601, UTC. */
  updated_at: string;

  static from(this: void, role: Role): RoleResource {
    return {
      id: role.id,
      code: role.code,
      name: role.name,
      description: role.description,
      is_system: role.isSystem,
      permissions: [...role.permissions],
      user_count: role.userCount,
      lock_version: role.lockVersion,
      updated_at: role.updatedAt.toISOString(),
    };
  }
}

export class PermissionResource {
  /** @example 'shop.moderate' */
  code: string;
  /** Makes little sense without these. */
  requires: string[];
}

export class PermissionGroupResource {
  /** @example 'shop' */
  group: string;
  permissions: PermissionResource[];
}
