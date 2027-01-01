import { Injectable } from '@nestjs/common';
import { ResourceNotFoundException } from '../../../../shared/kernel/domain-exception.js';
import { TransactionManager } from '../../../../shared/kernel/transaction-manager.js';
import type { Access } from '../../domain/access.js';
import type { User } from '../../domain/user.js';
import type { UserProfileInput } from '../dto/identity.dto.js';
import { AuditLog } from '../ports/audit-log.js';
import { SessionRepository } from '../ports/session.repository.js';
import { UserRepository } from '../ports/user.repository.js';

@Injectable()
export class UpdateUserAction {
  constructor(
    private readonly transaction: TransactionManager,
    private readonly users: UserRepository,
    private readonly sessions: SessionRepository,
    private readonly audit: AuditLog,
  ) {}

  execute(
    actor: Access,
    input: UserProfileInput & { id: number; lockVersion: number },
  ): Promise<User> {
    return this.transaction.run(async () => {
      const target = (await this.users.lock(input.id))?.user;
      if (!target) {
        throw new ResourceNotFoundException('User');
      }
      actor.assertMayManage(target);

      const updated = await this.users.updateProfile({ ...input, actorId: actor.userId });
      if (updated.email !== target.email) {
        await this.sessions.revokeAllOf(target.id);
      }
      await this.audit.record({
        actorId: actor.userId,
        action: 'user.updated',
        targetType: 'user',
        targetId: target.id,
        before: { email: target.email, full_name: target.fullName },
        after: { email: updated.email, full_name: updated.fullName },
      });
      return updated;
    });
  }
}
