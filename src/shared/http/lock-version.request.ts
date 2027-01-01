import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';
import { MAX_INT4 } from '../kernel/limits.js';

/** In the body of a PUT, on the query of a DELETE. */
export class LockVersionRequest {
  /** The number that was read when the form was opened. */
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(MAX_INT4)
  lock_version: number;
}
