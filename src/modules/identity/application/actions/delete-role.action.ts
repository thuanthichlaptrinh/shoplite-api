import { Injectable } from '@nestjs/common';
import {
  BusinessRuleException,
  ResourceNotFoundException,
} from '../../../../shared/kernel/domain-exception.js';
import { TransactionManager } from '../../../../shared/kernel/transaction-manager.js';
import type { Access } from '../../domain/access.js';
import { assertNotSystem } from '../../domain/role.js';
import { AuditLog } from '../ports/audit-log.js';
import { RoleRepository } from '../ports/role.repository.js';

@Injectable()
export class DeleteRoleAction {
  constructor(
    private readonly transaction: TransactionManager,
    private readonly roles: RoleRepository,
    private readonly audit: AuditLog,
  ) {}

  execute(actor: Access, { id, lockVersion }: { id: number; lockVersion: number }): Promise<void> {
    return this.transaction.run(async () => {
      const role = await this.roles.lockForChange(id);
      if (!role) {
        throw new ResourceNotFoundException('Role');
      }
      assertNotSystem(role);
      if (role.userCount > 0) {
        throw new BusinessRuleException('id', 'role_in_use', 'People still hold this role.', {
          count: role.userCount,
        });
      }

      await this.roles.delete({ id, lockVersion, actorId: actor.userId });
      await this.audit.record({
        actorId: actor.userId,
        action: 'role.deleted',
        targetType: 'role',
        targetId: id,
        before: { code: role.code, name: role.name, permissions: role.permissions },
      });
    });
  }
}
