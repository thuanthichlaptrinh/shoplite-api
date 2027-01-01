import { Injectable } from '@nestjs/common';
import { SessionRepository } from '../ports/session.repository.js';
import { Tokens } from '../ports/tokens.js';

/** Signing out twice, or with a token nobody knows, is fine. */
@Injectable()
export class LogoutAction {
  constructor(
    private readonly sessions: SessionRepository,
    private readonly tokens: Tokens,
  ) {}

  async execute(refreshToken: string | undefined): Promise<void> {
    if (!refreshToken) {
      return;
    }
    const session = await this.sessions.findByHash(this.tokens.hashRefreshToken(refreshToken));
    if (session) {
      await this.sessions.revokeFamily(session.familyId);
    }
  }
}
