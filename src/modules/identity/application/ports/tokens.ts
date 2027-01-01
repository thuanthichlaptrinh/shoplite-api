export interface AccessClaims {
  userId: number;
  roles: string[];
  /** The `familyId` of the session. */
  sessionId: string;
  mustChangePassword: boolean;
}

/** Port: everything that needs randomness or a secret. */
export abstract class Tokens {
  /** Seconds (AUTH-05). */
  abstract readonly accessTokenLifetime: number;
  abstract signAccess(claims: AccessClaims): Promise<string>;
  /** `null` when it is forged or expired. */
  abstract verifyAccess(token: string): Promise<AccessClaims | null>;
  abstract newRefreshToken(): { token: string; hash: string; expiresAt: Date };
  abstract hashRefreshToken(token: string): string;
  abstract newSessionId(): string;
  abstract newTemporaryPassword(): string;
}
