import { Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AccessDeniedException } from '../../../../shared/kernel/domain-exception.js';
import { GetAccessQuery } from '../../application/queries/get-access.query.js';
import type { AuthenticatedRequest } from '../../public-api/current-user.decorator.js';
import { RequirePermission } from '../../public-api/require-permission.decorator.js';

/**
 * May they? Reads the roles from the database on every request, so a permission that is taken away
 * is gone at once (ROLE-06). Runs after AuthenticationGuard.
 */
@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly getAccess: GetAccessQuery,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride(RequirePermission, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const access = await this.getAccess.forStaff(request.user!.id);
    if (!required.every((permission) => access.has(permission))) {
      throw new AccessDeniedException();
    }
    request.access = access;
    return true;
  }
}
