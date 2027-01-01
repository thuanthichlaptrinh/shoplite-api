import { Injectable } from '@nestjs/common';
import { TransactionManager } from '../../../../shared/kernel/transaction-manager.js';
import type { Access } from '../../domain/access.js';
import { AuditLog } from '../ports/audit-log.js';
import { SessionRepository } from '../ports/session.repository.js';
import { UserRepository } from '../ports/user.repository.js';
import { SuperAdminKeeper } from '../super-admin-keeper.js';

@Injectable()
export class DeleteUserAction {
  constructor(
    private readonly transaction: TransactionManager,
    private readonly users: UserRepository,
    private readonly sessions: SessionRepository,
    private readonly superAdmins: SuperAdminKeeper,
    private readonly audit: AuditLog,
  ) {}

  // TODO(phase 3, 4): USER-06, refuse when the user has a shop or an order.
  execute(actor: Access, { id, lockVersion }: { id: number; lockVersion: number }): Promise<void> {
    return this.transaction.run(async () => {
      const { target, assertNotLast } = await this.superAdmins.lockTarget(id);
      actor.assertNotSelf(target);
      actor.assertMayManage(target);
      assertNotLast();

      await this.users.delete({ id, lockVersion, actorId: actor.userId });
      await this.sessions.revokeAllOf(id);
      await this.audit.record({
        actorId: actor.userId,
        action: 'user.deleted',
        targetType: 'user',
        targetId: id,
        before: { email: target.email },
      });
    });
  }
}
