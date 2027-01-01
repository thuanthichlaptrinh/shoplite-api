import { Injectable, Logger } from '@nestjs/common';
import {
  AccessDeniedException,
  AuthenticationException,
} from '../../../../shared/kernel/domain-exception.js';
import { TransactionManager } from '../../../../shared/kernel/transaction-manager.js';
import type { SignedIn } from '../dto/identity.dto.js';
import { PasswordHasher } from '../ports/password-hasher.js';
import { UserRepository } from '../ports/user.repository.js';
import { SessionIssuer } from '../session-issuer.js';

@Injectable()
export class LoginAction {
  private readonly logger = new Logger(LoginAction.name);

  constructor(
    private readonly transaction: TransactionManager,
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly sessions: SessionIssuer,
  ) {}

  async execute({ email, password }: { email: string; password: string }): Promise<SignedIn> {
    const found = await this.users.findByEmail(email);
    // Checked even when there is no such user: otherwise the answer comes back faster, and tells
    // which addresses have an account.
    const isCorrect = await this.hasher.verify(found?.passwordHash ?? null, password);
    if (!found || !isCorrect) {
      this.logger.warn(`auth.login_failed user=${found?.user.id ?? 'unknown'}`);
      throw invalidCredentials();
    }

    return this.transaction.run(async () => {
      // The password or the status may have changed while the hash was being checked.
      const current = await this.users.lock(found.user.id);
      if (!current || current.passwordHash !== found.passwordHash) {
        throw invalidCredentials();
      }
      if (current.user.status === 'LOCKED') {
        throw new AccessDeniedException('This account is locked.', 'ACCOUNT_LOCKED');
      }
      await this.users.recordLogin(current.user.id);
      return this.sessions.issue(current.user);
    });
  }
}

const invalidCredentials = () =>
  new AuthenticationException('INVALID_CREDENTIALS', 'Wrong email or password.');
