import { Injectable } from '@nestjs/common';
import { TransactionManager } from '../../../../shared/kernel/transaction-manager.js';
import type { Access } from '../../domain/access.js';
import type { Role } from '../../domain/role.js';
import type { RoleInput } from '../dto/identity.dto.js';
import { AuditLog } from '../ports/audit-log.js';
import { RoleRepository } from '../ports/role.repository.js';

@Injectable()
export class CreateRoleAction {
  constructor(
    private readonly transaction: TransactionManager,
    private readonly roles: RoleRepository,
    private readonly audit: AuditLog,
  ) {}

  execute(actor: Access, input: RoleInput & { code: string }): Promise<Role> {
    actor.assertMayGrant(input.permissions);
    return this.transaction.run(async () => {
      const role = await this.roles.create({ ...input, actorId: actor.userId });
      await this.audit.record({
        actorId: actor.userId,
        action: 'role.created',
        targetType: 'role',
        targetId: role.id,
        after: { code: role.code, name: role.name, permissions: role.permissions },
      });
      return role;
    });
  }
}
