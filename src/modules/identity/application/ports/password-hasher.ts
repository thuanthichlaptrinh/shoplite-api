/** Port. Slow on purpose, so never call it inside a transaction. */
export abstract class PasswordHasher {
  abstract hash(password: string): Promise<string>;
  /** `null` takes as long as a real check, and is always false (AUTH-04). */
  abstract verify(hash: string | null, password: string): Promise<boolean>;
}
