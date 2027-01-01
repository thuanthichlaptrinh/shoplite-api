import { Injectable } from '@nestjs/common';
import type { User } from '../domain/user.js';
import type { SignedIn } from './dto/identity.dto.js';
import { SessionRepository } from './ports/session.repository.js';
import { Tokens } from './ports/tokens.js';

/** The one place that turns a user into a pair of tokens. */
@Injectable()
export class SessionIssuer {
  constructor(
    private readonly sessions: SessionRepository,
    private readonly tokens: Tokens,
  ) {}

  async issue(user: User, sessionId = this.tokens.newSessionId()): Promise<SignedIn> {
    const { token, hash, expiresAt } = this.tokens.newRefreshToken();
    await this.sessions.open({ userId: user.id, familyId: sessionId, tokenHash: hash, expiresAt });
    const accessToken = await this.tokens.signAccess({
      userId: user.id,
      roles: user.roles.map((role) => role.code),
      sessionId,
      mustChangePassword: user.mustChangePassword,
    });
    return {
      user,
      accessToken,
      expiresIn: this.tokens.accessTokenLifetime,
      refreshToken: token,
    };
  }
}
