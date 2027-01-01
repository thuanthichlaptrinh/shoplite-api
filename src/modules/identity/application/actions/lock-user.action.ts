import { Injectable } from '@nestjs/common';
import { TransactionManager } from '../../../../shared/kernel/transaction-manager.js';
import type { Access } from '../../domain/access.js';
import type { User } from '../../domain/user.js';
import { AuditLog } from '../ports/audit-log.js';
import { SessionRepository } from '../ports/session.repository.js';
import { UserRepository } from '../ports/user.repository.js';
import { SuperAdminKeeper } from '../super-admin-keeper.js';

@Injectable()
export class LockUserAction {
  constructor(
    private readonly transaction: TransactionManager,
    private readonly users: UserRepository,
    private readonly sessions: SessionRepository,
    private readonly superAdmins: SuperAdminKeeper,
    private readonly audit: AuditLog,
  ) {}

  execute(actor: Access, { id, reason }: { id: number; reason: string }): Promise<User> {
    return this.transaction.run(async () => {
      const { target, assertNotLast } = await this.superAdmins.lockTarget(id);
      actor.assertNotSelf(target);
      actor.assertMayManage(target);
      if (target.status === 'LOCKED') {
        return target;
      }
      assertNotLast();

      const locked = await this.users.setStatus(id, 'LOCKED', actor.userId);
      await this.sessions.revokeAllOf(id);
      await this.audit.record({
        actorId: actor.userId,
        action: 'user.locked',
        targetType: 'user',
        targetId: id,
        reason,
      });
      return locked;
    });
  }
}
