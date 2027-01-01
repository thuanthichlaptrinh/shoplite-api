// The only file of this module that other modules may import.
export type { Access } from '../domain/access.js';
export type { Permission } from '../domain/permission.js';
export { CurrentAccess, CurrentUser, type AuthenticatedUser } from './current-user.decorator.js';
export { Public } from './public.decorator.js';
export { RequirePermission } from './require-permission.decorator.js';
