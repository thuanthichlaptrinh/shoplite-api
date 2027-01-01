import { Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { AuthenticationException } from '../../../../shared/kernel/domain-exception.js';
import { Tokens } from '../../application/ports/tokens.js';
import { passwordChangeRequired } from '../../application/queries/get-access.query.js';
import type { AuthenticatedRequest } from '../../public-api/current-user.decorator.js';
import { Public } from '../../public-api/public.decorator.js';
import { AllowTemporaryPassword } from '../allow-temporary-password.decorator.js';

/** Who is asking? Runs on every route and only reads the token, never the database. */
@Injectable()
export class AuthenticationGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: Tokens,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride(Public, targets)) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request & AuthenticatedRequest>();
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    const claims = type === 'Bearer' && token ? await this.tokens.verifyAccess(token) : null;
    if (!claims) {
      throw new AuthenticationException('UNAUTHENTICATED', 'Sign in first.');
    }
    if (
      claims.mustChangePassword &&
      !this.reflector.getAllAndOverride(AllowTemporaryPassword, targets)
    ) {
      throw passwordChangeRequired();
    }

    request.user = { id: claims.userId, roles: claims.roles, sessionId: claims.sessionId };
    return true;
  }
}
