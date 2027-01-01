import { Injectable, Logger } from '@nestjs/common';
import {
  InvalidFieldException,
  ResourceNotFoundException,
} from '../../../../shared/kernel/domain-exception.js';
import { TransactionManager } from '../../../../shared/kernel/transaction-manager.js';
import type { SignedIn } from '../dto/identity.dto.js';
import { PasswordHasher } from '../ports/password-hasher.js';
import { SessionRepository } from '../ports/session.repository.js';
import { UserRepository } from '../ports/user.repository.js';
import { SessionIssuer } from '../session-issuer.js';

@Injectable()
export class ChangePasswordAction {
  private readonly logger = new Logger(ChangePasswordAction.name);

  constructor(
    private readonly transaction: TransactionManager,
    private readonly users: UserRepository,
    private readonly sessions: SessionRepository,
    private readonly hasher: PasswordHasher,
    private readonly issuer: SessionIssuer,
  ) {}

  async execute(input: {
    userId: number;
    currentPassword: string;
    newPassword: string;
  }): Promise<SignedIn> {
    const user = await this.users.findById(input.userId);
    const found = user && (await this.users.findByEmail(user.email));
    if (!found) {
      throw new ResourceNotFoundException('User');
    }
    if (!(await this.hasher.verify(found.passwordHash, input.currentPassword))) {
      throw wrongPassword();
    }
    if (input.newPassword === input.currentPassword) {
      throw new InvalidFieldException('newPassword', 'password_same', 'Choose another password.');
    }
    const passwordHash = await this.hasher.hash(input.newPassword);

    const signedIn = await this.transaction.run(async () => {
      const current = await this.users.lock(input.userId);
      if (current?.passwordHash !== found.passwordHash) {
        throw wrongPassword();
      }
      const changed = await this.users.setPassword({
        id: input.userId,
        passwordHash,
        mustChangePassword: false,
        actorId: input.userId,
      });
      await this.sessions.revokeAllOf(input.userId);
      return this.issuer.issue(changed);
    });
    this.logger.log(`auth.password_changed user=${input.userId}`);
    return signedIn;
  }
}

const wrongPassword = () =>
  new InvalidFieldException('currentPassword', 'password_wrong', 'Wrong password.');
