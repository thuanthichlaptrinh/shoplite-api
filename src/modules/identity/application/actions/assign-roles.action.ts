import { Injectable } from '@nestjs/common';
import { BusinessRuleException } from '../../../../shared/kernel/domain-exception.js';
import { TransactionManager } from '../../../../shared/kernel/transaction-manager.js';
import type { Access } from '../../domain/access.js';
import { isEarned, SUPER_ADMIN } from '../../domain/role.js';
import type { User } from '../../domain/user.js';
import { AuditLog } from '../ports/audit-log.js';
import { RoleRepository } from '../ports/role.repository.js';
import { UserRepository } from '../ports/user.repository.js';
import { SuperAdminKeeper } from '../super-admin-keeper.js';

/** Replaces the staff roles of a user. BUYER and SELLER stay as they are. */
@Injectable()
export class AssignRolesAction {
  constructor(
    private readonly transaction: TransactionManager,
    private readonly users: UserRepository,
    private readonly roles: RoleRepository,
    private readonly superAdmins: SuperAdminKeeper,
    private readonly audit: AuditLog,
  ) {}

  execute(
    actor: Access,
    { id, roleIds, lockVersion }: { id: number; roleIds: number[]; lockVersion: number },
  ): Promise<User> {
    return this.transaction.run(async () => {
      const { target, assertNotLast } = await this.superAdmins.lockTarget(id);
      actor.assertNotSelf(target);
      actor.assertMayManage(target);

      const wanted = await this.roles.lockForAssign(roleIds);
      if (wanted.length !== roleIds.length) {
        throw new BusinessRuleException('roleIds', 'role_not_found', 'A role does not exist.');
      }
      actor.assertMayAssign(wanted);

      const current = target.roles.filter((role) => !isEarned(role));
      const added = wanted.filter((role) => !current.some((held) => held.id === role.id));
      const removed = current.filter((role) => !roleIds.includes(role.id));
      if (target.status === 'ACTIVE' && removed.some((role) => role.code === SUPER_ADMIN)) {
        assertNotLast();
      }

      const changed = await this.users.changeRoles({
        id,
        lockVersion,
        add: added.map((role) => role.id),
        remove: removed.map((role) => role.id),
        actorId: actor.userId,
      });
      await this.audit.record({
        actorId: actor.userId,
        action: 'user.roles_changed',
        targetType: 'user',
        targetId: id,
        before: { roles: target.roles.map((role) => role.code) },
        after: { roles: changed.roles.map((role) => role.code) },
      });
      return changed;
    });
  }
}
