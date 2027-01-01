import { Injectable } from '@nestjs/common';
import { hash, verify } from 'argon2';
import { PasswordHasher } from '../../application/ports/password-hasher.js';

/** argon2id with the defaults of the library. */
@Injectable()
export class Argon2PasswordHasher extends PasswordHasher {
  /** What a missing account is compared with. Same settings as real hashes, so it takes as long. */
  private readonly decoy = hash('no account has this password');

  hash(password: string): Promise<string> {
    return hash(password);
  }

  async verify(stored: string | null, password: string): Promise<boolean> {
    const isCorrect = await verify(stored ?? (await this.decoy), password);
    return stored !== null && isCorrect;
  }
}
