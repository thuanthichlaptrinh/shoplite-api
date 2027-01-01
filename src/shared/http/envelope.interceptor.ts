import {
  Injectable,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
} from '@nestjs/common';
import { map, type Observable } from 'rxjs';
import type { Page } from '../kernel/page.js';

/** What a controller returns for a list. It already is the envelope, with `meta`. */
export class PaginatedResult<R> {
  readonly data: R[];
  readonly meta: { total: number; page: number; per_page: number; total_pages: number };

  constructor({ items, total, page, perPage }: Page<R>) {
    this.data = items;
    this.meta = { total, page, per_page: perPage, total_pages: Math.ceil(total / perPage) };
  }

  static of<T, R>(page: Page<T>, toResource: (item: T) => R): PaginatedResult<R> {
    return new PaginatedResult({ ...page, items: page.items.map(toResource) });
  }
}

/** Wraps what controllers return in `{ data }`, so none of them has to. */
@Injectable()
export class EnvelopeInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler<unknown>): Observable<unknown> {
    return next.handle().pipe(
      map((body) => {
        if (body === undefined || body instanceof PaginatedResult) {
          return body;
        }
        return { data: body };
      }),
    );
  }
}
