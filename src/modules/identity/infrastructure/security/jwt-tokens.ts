import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Tokens, type AccessClaims } from '../../application/ports/tokens.js';

const DAY = 24 * 60 * 60 * 1000;
const REFRESH_TOKEN_LIFETIME = 7 * DAY;

interface AccessPayload {
  sub: number;
  roles: string[];
  sid: string;
  /** Present only while the password is a temporary one. */
  pwd?: true;
}

@Injectable()
export class JwtTokens extends Tokens {
  readonly accessTokenLifetime = 15 * 60;

  constructor(private readonly jwt: JwtService) {
    super();
  }

  signAccess({ userId, roles, sessionId, mustChangePassword }: AccessClaims): Promise<string> {
    const payload: AccessPayload = {
      sub: userId,
      roles,
      sid: sessionId,
      ...(mustChangePassword ? { pwd: true as const } : {}),
    };
    return this.jwt.signAsync(payload, { expiresIn: this.accessTokenLifetime });
  }

  async verifyAccess(token: string): Promise<AccessClaims | null> {
    try {
      const { sub, roles, sid, pwd } = await this.jwt.verifyAsync<AccessPayload>(token);
      return { userId: sub, roles, sessionId: sid, mustChangePassword: pwd === true };
    } catch {
      return null;
    }
  }

  newRefreshToken() {
    const token = randomBytes(32).toString('base64url');
    return {
      token,
      hash: this.hashRefreshToken(token),
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_LIFETIME),
    };
  }

  /** A fast hash is enough: the token is 256 random bits, so it cannot be guessed. */
  hashRefreshToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  newSessionId(): string {
    return randomUUID();
  }

  newTemporaryPassword(): string {
    return randomBytes(12).toString('base64url');
  }
}
