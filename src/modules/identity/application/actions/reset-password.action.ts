import { Injectable } from '@nestjs/common';
import {
  BusinessRuleException,
  ResourceNotFoundException,
} from '../../../../shared/kernel/domain-exception.js';
import { TransactionManager } from '../../../../shared/kernel/transaction-manager.js';
import type { Access } from '../../domain/access.js';
import { isStaff } from '../../domain/user.js';
import { AuditLog } from '../ports/audit-log.js';
import { PasswordHasher } from '../ports/password-hasher.js';
import { SessionRepository } from '../ports/session.repository.js';
import { Tokens } from '../ports/tokens.js';
import { UserRepository } from '../ports/user.repository.js';

/** For staff only: otherwise staff could take over the account of a customer. */
@Injectable()
export class ResetPasswordAction {
  constructor(
    private readonly transaction: TransactionManager,
    private readonly users: UserRepository,
    private readonly sessions: SessionRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: Tokens,
    private readonly audit: AuditLog,
  ) {}

  /** The password is returned this once and can never be read again. */
  async execute(actor: Access, id: number): Promise<string> {
    const temporaryPassword = this.tokens.newTemporaryPassword();
    const passwordHash = await this.hasher.hash(temporaryPassword);

    await this.transaction.run(async () => {
      const target = (await this.users.lock(id))?.user;
      if (!target) {
        throw new ResourceNotFoundException('User');
      }
      actor.assertNotSelf(target);
      actor.assertMayManage(target);
      if (!isStaff(target)) {
        throw new BusinessRuleException('id', 'not_staff', 'This person is not staff.');
      }

      await this.users.setPassword({
        id,
        passwordHash,
        mustChangePassword: true,
        actorId: actor.userId,
      });
      await this.sessions.revokeAllOf(id);
      await this.audit.record({
        actorId: actor.userId,
        action: 'user.password_reset',
        targetType: 'user',
        targetId: id,
      });
    });
    return temporaryPassword;
  }
}
