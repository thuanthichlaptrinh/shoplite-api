import { Injectable } from '@nestjs/common';
import {
  BusinessRuleException,
  ResourceNotFoundException,
} from '../../../../shared/kernel/domain-exception.js';
import { TransactionManager } from '../../../../shared/kernel/transaction-manager.js';
import type { Access } from '../../domain/access.js';
import { assertNotSystem, type Role } from '../../domain/role.js';
import type { RoleInput } from '../dto/identity.dto.js';
import { AuditLog } from '../ports/audit-log.js';
import { RoleRepository } from '../ports/role.repository.js';
import { UserRepository } from '../ports/user.repository.js';

@Injectable()
export class UpdateRoleAction {
  constructor(
    private readonly transaction: TransactionManager,
    private readonly roles: RoleRepository,
    private readonly users: UserRepository,
    private readonly audit: AuditLog,
  ) {}

  execute(actor: Access, input: RoleInput & { id: number; lockVersion: number }): Promise<Role> {
    return this.transaction.run(async () => {
      const role = await this.roles.lockForChange(input.id);
      if (!role) {
        throw new ResourceNotFoundException('Role');
      }
      assertNotSystem(role);
      await this.assertNotOwn(actor, role);
      // What is taken away counts as well: nobody weakens a role that is stronger than theirs.
      const wanted = new Set(input.permissions);
      actor.assertMayGrant(wanted.symmetricDifference(new Set(role.permissions)));

      const updated = await this.roles.update({ ...input, actorId: actor.userId });
      await this.audit.record({
        actorId: actor.userId,
        action: 'role.updated',
        targetType: 'role',
        targetId: role.id,
        before: { name: role.name, permissions: role.permissions },
        after: { name: updated.name, permissions: updated.permissions },
      });
      return updated;
    });
  }

  /** Changing the role one holds is changing one's own permissions (USER-04). */
  private async assertNotOwn(actor: Access, role: Role): Promise<void> {
    const self = actor.isSuperAdmin ? null : await this.users.findById(actor.userId);
    if (self?.roles.some((held) => held.id === role.id)) {
      throw new BusinessRuleException(
        'id',
        'cannot_change_own_role',
        'You cannot change a role that you hold.',
      );
    }
  }
}
