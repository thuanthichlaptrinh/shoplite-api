import type { Page } from '../../../../shared/kernel/page.js';
import type { Credentials, User, UserStatus } from '../../domain/user.js';
import type { ListUsersInput, UserProfileInput } from '../dto/identity.dto.js';

/**
 * Port. Deleted users are never returned. Methods named lock… must be called inside
 * TransactionManager.run(). Take locks in this order: super admins, user, roles.
 */
export abstract class UserRepository {
  abstract list(input: ListUsersInput): Promise<Page<User>>;

  abstract findById(id: number): Promise<User | null>;

  abstract findByEmail(email: string): Promise<Credentials | null>;

  /** Keeps every other sign-in, refresh and change of this user waiting. */
  abstract lock(id: number): Promise<Credentials | null>;

  /**
   * Ids of the active super admins, and keeps everybody else who wants to change one waiting.
   * Without it, the last two could lock each other at the same moment (USER-05).
   */
  abstract lockSuperAdmins(): Promise<number[]>;

  /** @throws DuplicateException when the email is taken. */
  abstract create(
    input: UserProfileInput & {
      passwordHash: string;
      mustChangePassword: boolean;
      roleIds: number[];
      actorId: number | null;
    },
  ): Promise<User>;

  /**
   * @throws DuplicateException when the email is taken.
   * @throws OptimisticLockException when `lockVersion` is stale.
   */
  abstract updateProfile(
    input: UserProfileInput & { id: number; lockVersion: number; actorId: number },
  ): Promise<User>;

  /** @throws OptimisticLockException when `lockVersion` is stale. */
  abstract changeRoles(input: {
    id: number;
    lockVersion: number;
    add: number[];
    remove: number[];
    actorId: number;
  }): Promise<User>;

  abstract setStatus(id: number, status: UserStatus, actorId: number): Promise<User>;

  abstract setPassword(input: {
    id: number;
    passwordHash: string;
    mustChangePassword: boolean;
    actorId: number;
  }): Promise<User>;

  abstract recordLogin(id: number): Promise<void>;

  /** @throws OptimisticLockException when `lockVersion` is stale. */
  abstract delete(input: { id: number; lockVersion: number; actorId: number }): Promise<void>;
}
