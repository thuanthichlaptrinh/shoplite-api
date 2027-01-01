import type { PageRequest } from '../../../../shared/kernel/page.js';
import type { Permission } from '../../domain/permission.js';
import type { User, UserStatus } from '../../domain/user.js';

/** What a successful sign-in hands out. */
export interface SignedIn {
  user: User;
  accessToken: string;
  /** Seconds. */
  expiresIn: number;
  refreshToken: string;
}

export const USER_SORTS = [
  '-created_at',
  'created_at',
  'full_name',
  '-full_name',
  'last_login_at',
  '-last_login_at',
] as const;
export type UserSort = (typeof USER_SORTS)[number];

export interface ListUsersInput extends PageRequest {
  /** Part of the name or the email. */
  keyword?: string;
  roleId?: number;
  status?: UserStatus;
  sort: UserSort;
}

export interface UserProfileInput {
  email: string;
  fullName: string;
}

export interface RoleInput {
  name: string;
  description: string;
  permissions: Permission[];
}
