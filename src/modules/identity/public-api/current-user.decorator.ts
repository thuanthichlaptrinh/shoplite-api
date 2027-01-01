import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Access } from '../domain/access.js';

/** From the access token. Roles may be up to 15 minutes behind. */
export interface AuthenticatedUser {
  id: number;
  roles: string[];
  sessionId: string;
}

export interface AuthenticatedRequest {
  user?: AuthenticatedUser;
  access?: Access;
}

const requestOf = (context: ExecutionContext) =>
  context.switchToHttp().getRequest<AuthenticatedRequest>();

/** The signed-in user. Not on `@Public()` routes. */
export const CurrentUser = createParamDecorator(
  (_: unknown, context: ExecutionContext) => requestOf(context).user,
);

/** What the signed-in staff member may do. Only on routes with `@RequirePermission()`. */
export const CurrentAccess = createParamDecorator(
  (_: unknown, context: ExecutionContext) => requestOf(context).access,
);
