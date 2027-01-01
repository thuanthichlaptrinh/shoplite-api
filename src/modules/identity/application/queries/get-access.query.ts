import { Injectable } from '@nestjs/common';
import {
  AccessDeniedException,
  AuthenticationException,
} from '../../../../shared/kernel/domain-exception.js';
import { Access } from '../../domain/access.js';
import type { User } from '../../domain/user.js';
import { UserRepository } from '../ports/user.repository.js';

/** Who is asking, read from the database: a token may be up to 15 minutes behind (AUTH-10). */
@Injectable()
export class GetAccessQuery {
  constructor(private readonly users: UserRepository) {}

  async execute(userId: number): Promise<{ user: User; access: Access }> {
    const user = await this.users.findById(userId);
    if (user?.status !== 'ACTIVE') {
      throw new AuthenticationException('UNAUTHENTICATED', 'Sign in again.');
    }
    return { user, access: new Access(user) };
  }

  /** The same, for work that a temporary password is not enough for (USER-02). */
  async forStaff(userId: number): Promise<Access> {
    const { user, access } = await this.execute(userId);
    if (user.mustChangePassword) {
      throw passwordChangeRequired();
    }
    return access;
  }
}

export const passwordChangeRequired = () =>
  new AccessDeniedException('Change the temporary password first.', 'PASSWORD_CHANGE_REQUIRED');
