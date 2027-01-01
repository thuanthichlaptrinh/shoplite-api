import { Injectable, Logger } from '@nestjs/common';
import { AuthenticationException } from '../../../../shared/kernel/domain-exception.js';
import { TransactionManager } from '../../../../shared/kernel/transaction-manager.js';
import type { SignedIn } from '../dto/identity.dto.js';
import { SessionRepository } from '../ports/session.repository.js';
import { Tokens } from '../ports/tokens.js';
import { UserRepository } from '../ports/user.repository.js';
import { SessionIssuer } from '../session-issuer.js';

@Injectable()
export class RefreshSessionAction {
  private readonly logger = new Logger(RefreshSessionAction.name);

  constructor(
    private readonly transaction: TransactionManager,
    private readonly users: UserRepository,
    private readonly sessions: SessionRepository,
    private readonly tokens: Tokens,
    private readonly issuer: SessionIssuer,
  ) {}

  async execute(refreshToken: string | undefined): Promise<SignedIn> {
    const signedIn = refreshToken ? await this.exchange(refreshToken) : null;
    // Thrown out here, not in the transaction: that would roll back the revocation.
    if (!signedIn) {
      throw new AuthenticationException('REFRESH_TOKEN_INVALID', 'Sign in again.');
    }
    return signedIn;
  }

  private async exchange(refreshToken: string): Promise<SignedIn | null> {
    const hash = this.tokens.hashRefreshToken(refreshToken);
    const owner = await this.sessions.findByHash(hash);
    if (!owner) {
      return null;
    }

    return this.transaction.run(async () => {
      // One at a time per user, so the same token can never be exchanged twice, and a user who is
      // being locked cannot slip out with a new one.
      const credentials = await this.users.lock(owner.userId);
      const session = await this.sessions.findByHash(hash);
      if (!session || session.revokedAt || session.expiresAt <= new Date()) {
        return null;
      }
      if (session.usedAt) {
        // AUTH-07: somebody kept a copy. Nobody can tell who is the real one, so both are out.
        await this.sessions.revokeFamily(session.familyId);
        this.logger.warn(`auth.refresh_reused user=${session.userId} session=${session.familyId}`);
        return null;
      }
      if (credentials?.user.status !== 'ACTIVE') {
        return null;
      }
      await this.sessions.markUsed(session.id);
      return this.issuer.issue(credentials.user, session.familyId);
    });
  }
}
