import { Injectable } from '@nestjs/common';
import {
  BusinessRuleException,
  ResourceNotFoundException,
} from '../../../shared/kernel/domain-exception.js';
import type { User } from '../domain/user.js';
import { UserRepository } from './ports/user.repository.js';

/** USER-05, shared by the three ways of losing a super admin: lock, delete, change roles. */
@Injectable()
export class SuperAdminKeeper {
  constructor(private readonly users: UserRepository) {}

  /** Locks the super admins, then the user. Always in this order, so two calls cannot deadlock. */
  async lockTarget(id: number): Promise<{ target: User; assertNotLast: () => void }> {
    const superAdminIds = await this.users.lockSuperAdmins();
    const target = (await this.users.lock(id))?.user;
    if (!target) {
      throw new ResourceNotFoundException('User');
    }
    return {
      target,
      assertNotLast: () => {
        if (superAdminIds.length === 1 && superAdminIds[0] === id) {
          throw new BusinessRuleException(
            'id',
            'last_super_admin',
            'At least one super admin must remain.',
          );
        }
      },
    };
  }
}
