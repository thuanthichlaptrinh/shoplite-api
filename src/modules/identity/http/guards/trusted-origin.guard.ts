import { Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import type { Env } from '../../../../shared/config/env.js';
import { AccessDeniedException } from '../../../../shared/kernel/domain-exception.js';

/**
 * For the routes that act on the refresh cookie. Browsers send the cookie by themselves, also for a
 * form on somebody else's page, and they always say in `Origin` which page it was.
 */
@Injectable()
export class TrustedOriginGuard implements CanActivate {
  constructor(private readonly config: ConfigService<Env, true>) {}

  canActivate(context: ExecutionContext): boolean {
    const { origin } = context.switchToHttp().getRequest<Request>().headers;
    if (origin && !this.config.get('CORS_ORIGINS', { infer: true }).includes(origin)) {
      throw new AccessDeniedException('This origin is not allowed.');
    }
    return true;
  }
}
