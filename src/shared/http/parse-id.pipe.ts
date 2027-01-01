import { Injectable, ParseIntPipe, type ArgumentMetadata } from '@nestjs/common';
import { MAX_INT4 } from '../kernel/limits.js';

/** Nest's ParseIntPipe, which also refuses numbers that no id column can hold. */
@Injectable()
export class ParseIdPipe extends ParseIntPipe {
  override async transform(value: string, metadata: ArgumentMetadata): Promise<number> {
    const id = Number(await super.transform(value, metadata));
    if (id < 1 || id > MAX_INT4) {
      throw this.exceptionFactory('Validation failed (id is out of range)');
    }
    return id;
  }
}
