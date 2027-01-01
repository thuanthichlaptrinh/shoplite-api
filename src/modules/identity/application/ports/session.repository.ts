export interface Session {
  readonly id: number;
  readonly userId: number;
  /** Shared by every token that comes from one sign-in. */
  readonly familyId: string;
  readonly expiresAt: Date;
  readonly usedAt: Date | null;
  readonly revokedAt: Date | null;
}

/** Port. It only ever sees hashes of refresh tokens. */
export abstract class SessionRepository {
  abstract findByHash(tokenHash: string): Promise<Session | null>;
  abstract open(input: {
    userId: number;
    familyId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void>;
  abstract markUsed(id: number): Promise<void>;
  abstract revokeFamily(familyId: string): Promise<void>;
  abstract revokeAllOf(userId: number): Promise<void>;
  /** Sign-ins that can still be refreshed. */
  abstract countActive(userId: number): Promise<number>;
}
