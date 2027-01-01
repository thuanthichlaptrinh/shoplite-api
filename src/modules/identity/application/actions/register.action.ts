import { Injectable, Logger } from '@nestjs/common';
import { TransactionManager } from '../../../../shared/kernel/transaction-manager.js';
import { BUYER } from '../../domain/role.js';
import type { SignedIn, UserProfileInput } from '../dto/identity.dto.js';
import { PasswordHasher } from '../ports/password-hasher.js';
import { RoleRepository } from '../ports/role.repository.js';
import { UserRepository } from '../ports/user.repository.js';
import { SessionIssuer } from '../session-issuer.js';

@Injectable()
export class RegisterAction {
  private readonly logger = new Logger(RegisterAction.name);

  constructor(
    private readonly transaction: TransactionManager,
    private readonly users: UserRepository,
    private readonly roles: RoleRepository,
    private readonly hasher: PasswordHasher,
    private readonly sessions: SessionIssuer,
  ) {}

  async execute(input: UserProfileInput & { password: string }): Promise<SignedIn> {
    const passwordHash = await this.hasher.hash(input.password);

    const signedIn = await this.transaction.run(async () => {
      const buyer = await this.roles.findByCode(BUYER);
      const user = await this.users.create({
        email: input.email,
        fullName: input.fullName,
        passwordHash,
        mustChangePassword: false,
        roleIds: [buyer.id],
        actorId: null,
      });
      return this.sessions.issue(user);
    });
    this.logger.log(`user.registered user=${signedIn.user.id}`);
    return signedIn;
  }
}
