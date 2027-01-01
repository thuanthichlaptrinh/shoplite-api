import type { UserDetail } from '../../application/queries/get-user.query.js';
import type { User, UserStatus } from '../../domain/user.js';

export class UserRoleResource {
  id: number;
  code: string;
  name: string;
}

export class UserResource {
  id: number;
  email: string;
  full_name: string;
  status: UserStatus;
  roles: UserRoleResource[];
  must_change_password: boolean;
  /** ISO 8601, UTC. */
  last_login_at: string | null;
  lock_version: number;
  /** ISO 8601, UTC. */
  created_at: string;

  static from(this: void, user: User): UserResource {
    return {
      id: user.id,
      email: user.email,
      full_name: user.fullName,
      status: user.status,
      roles: user.roles.map(({ id, code, name }) => ({ id, code, name })),
      must_change_password: user.mustChangePassword,
      last_login_at: user.lastLoginAt?.toISOString() ?? null,
      lock_version: user.lockVersion,
      created_at: user.createdAt.toISOString(),
    };
  }
}

export class UserChangeResource {
  /** @example 'user.locked' */
  action: string;
  actor_name: string;
  reason: string | null;
  /** ISO 8601, UTC. */
  created_at: string;
}

export class UserDetailResource extends UserResource {
  active_sessions: number;
  /** Newest first, at most 10. */
  recent_changes: UserChangeResource[];

  static fromDetail(
    this: void,
    { user, activeSessions, recentChanges }: UserDetail,
  ): UserDetailResource {
    return Object.assign(UserResource.from(user), {
      active_sessions: activeSessions,
      recent_changes: recentChanges.map(({ action, actorName, reason, createdAt }) => ({
        action,
        actor_name: actorName,
        reason,
        created_at: createdAt.toISOString(),
      })),
    });
  }
}

export class NewUserResource extends UserResource {
  /** Shown this once. Only a hash is stored. */
  temporary_password: string;
}

export class TemporaryPasswordResource {
  /** Shown this once. Only a hash is stored. */
  temporary_password: string;
}
