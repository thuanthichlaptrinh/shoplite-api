import { Reflector } from '@nestjs/core';
import type { Permission } from '../domain/permission.js';

/** Staff need all of these. Every route under /admin must carry it: a test checks that. */
export const RequirePermission = Reflector.createDecorator<Permission | Permission[], Permission[]>(
  { transform: (permissions) => [permissions].flat() },
);
