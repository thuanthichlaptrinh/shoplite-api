import { Injectable } from '@nestjs/common';
import { ResourceNotFoundException } from '../../../../shared/kernel/domain-exception.js';
import { TransactionManager } from '../../../../shared/kernel/transaction-manager.js';
import type { Access } from '../../domain/access.js';
import { AuditLog } from '../ports/audit-log.js';
import { SessionRepository } from '../ports/session.repository.js';
import { UserRepository } from '../ports/user.repository.js';

@Injectable()
export class RevokeSessionsAction {
  constructor(
    private readonly transaction: TransactionManager,
    private readonly users: UserRepository,
    private readonly sessions: SessionRepository,
    private readonly audit: AuditLog,
  ) {}

  execute(actor: Access, id: number): Promise<void> {
    return this.transaction.run(async () => {
      // The lock makes a refresh that is under way finish first, so its new token is revoked too.
      const target = (await this.users.lock(id))?.user;
      if (!target) {
        throw new ResourceNotFoundException('User');
      }
      actor.assertMayManage(target);
      await this.sessions.revokeAllOf(id);
      await this.audit.record({
        actorId: actor.userId,
        action: 'user.sessions_revoked',
        targetType: 'user',
        targetId: id,
      });
    });
  }
}
