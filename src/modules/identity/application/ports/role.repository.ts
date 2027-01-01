import type { Permission } from '../../domain/permission.js';
import type { Role } from '../../domain/role.js';

/** Port. Deleted roles are never returned. */
export abstract class RoleRepository {
  /** System roles first, then by name. */
  abstract findAll(): Promise<Role[]>;

  abstract findById(id: number): Promise<Role | null>;

  abstract findByCode(code: string): Promise<Role>;

  /**
   * The roles that exist among `ids`. Until the transaction ends nobody can change or delete them,
   * while others may still assign them.
   */
  abstract lockForAssign(ids: number[]): Promise<Role[]>;

  /** Waits for everybody who is assigning the role. `userCount` is read after that. */
  abstract lockForChange(id: number): Promise<Role | null>;

  /** @throws DuplicateException when the code or the name is taken. */
  abstract create(input: {
    code: string;
    name: string;
    description: string;
    permissions: Permission[];
    actorId: number;
  }): Promise<Role>;

  /**
   * @throws DuplicateException when the name is taken.
   * @throws OptimisticLockException when `lockVersion` is stale.
   */
  abstract update(input: {
    id: number;
    lockVersion: number;
    name: string;
    description: string;
    permissions: Permission[];
    actorId: number;
  }): Promise<Role>;

  /** @throws OptimisticLockException when `lockVersion` is stale. */
  abstract delete(input: { id: number; lockVersion: number; actorId: number }): Promise<void>;
}
