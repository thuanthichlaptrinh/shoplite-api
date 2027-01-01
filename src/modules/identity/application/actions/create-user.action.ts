import { Injectable } from '@nestjs/common';
import { BusinessRuleException } from '../../../../shared/kernel/domain-exception.js';
import { TransactionManager } from '../../../../shared/kernel/transaction-manager.js';
import type { Access } from '../../domain/access.js';
import { BUYER } from '../../domain/role.js';
import type { User } from '../../domain/user.js';
import type { UserProfileInput } from '../dto/identity.dto.js';
import { AuditLog } from '../ports/audit-log.js';
import { PasswordHasher } from '../ports/password-hasher.js';
import { RoleRepository } from '../ports/role.repository.js';
import { Tokens } from '../ports/tokens.js';
import { UserRepository } from '../ports/user.repository.js';

/** Creates an account for staff. Buyers register themselves. */
@Injectable()
export class CreateUserAction {
  constructor(
    private readonly transaction: TransactionManager,
    private readonly users: UserRepository,
    private readonly roles: RoleRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: Tokens,
    private readonly audit: AuditLog,
  ) {}

  /** The password is returned this once and can never be read again. */
  async execute(
    actor: Access,
    { roleIds, ...profile }: UserProfileInput & { roleIds: number[] },
  ): Promise<{ user: User; temporaryPassword: string }> {
    const temporaryPassword = this.tokens.newTemporaryPassword();
    const passwordHash = await this.hasher.hash(temporaryPassword);

    const user = await this.transaction.run(async () => {
      const roles = await this.roles.lockForAssign(roleIds);
      if (roles.length !== roleIds.length) {
        throw new BusinessRuleException('roleIds', 'role_not_found', 'A role does not exist.');
      }
      actor.assertMayAssign(roles);

      const buyer = await this.roles.findByCode(BUYER);
      const created = await this.users.create({
        ...profile,
        passwordHash,
        mustChangePassword: true,
        roleIds: [buyer.id, ...roleIds],
        actorId: actor.userId,
      });
      await this.audit.record({
        actorId: actor.userId,
        action: 'user.created',
        targetType: 'user',
        targetId: created.id,
        after: { email: created.email, roles: created.roles.map((role) => role.code) },
      });
      return created;
    });
    return { user, temporaryPassword };
  }
}
