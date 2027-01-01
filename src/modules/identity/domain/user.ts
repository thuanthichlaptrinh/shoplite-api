import { isEarned, SUPER_ADMIN, type RoleGrant } from './role.js';

export const USER_STATUSES = ['ACTIVE', 'LOCKED'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export interface User {
  readonly id: number;
  readonly email: string;
  readonly fullName: string;
  readonly status: UserStatus;
  /** Signed in with a temporary password (USER-02). */
  readonly mustChangePassword: boolean;
  readonly roles: readonly RoleGrant[];
  readonly lastLoginAt: Date | null;
  readonly lockVersion: number;
  readonly createdAt: Date;
}

/** Only for checking a password. It never leaves the module. */
export interface Credentials {
  readonly user: User;
  readonly passwordHash: string;
}

export const isSuperAdmin = (user: User): boolean =>
  user.roles.some((role) => role.code === SUPER_ADMIN);

/** Holds at least one role that was given by hand. */
export const isStaff = (user: User): boolean => user.roles.some((role) => !isEarned(role));
