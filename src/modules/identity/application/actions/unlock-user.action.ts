import { Injectable } from '@nestjs/common';
import { ResourceNotFoundException } from '../../../../shared/kernel/domain-exception.js';
import { TransactionManager } from '../../../../shared/kernel/transaction-manager.js';
import type { Access } from '../../domain/access.js';
import type { User } from '../../domain/user.js';
import { AuditLog } from '../ports/audit-log.js';
import { UserRepository } from '../ports/user.repository.js';

@Injectable()
export class UnlockUserAction {
  constructor(
    private readonly transaction: TransactionManager,
    private readonly users: UserRepository,
    private readonly audit: AuditLog,
  ) {}

  execute(actor: Access, id: number): Promise<User> {
    return this.transaction.run(async () => {
      const target = (await this.users.lock(id))?.user;
      if (!target) {
        throw new ResourceNotFoundException('User');
      }
      actor.assertMayManage(target);
      if (target.status === 'ACTIVE') {
        return target;
      }
      const unlocked = await this.users.setStatus(id, 'ACTIVE', actor.userId);
      await this.audit.record({
        actorId: actor.userId,
        action: 'user.unlocked',
        targetType: 'user',
        targetId: id,
      });
      return unlocked;
    });
  }
}
