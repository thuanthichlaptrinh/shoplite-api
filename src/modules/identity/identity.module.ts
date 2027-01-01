import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import type { Env } from '../../shared/config/env.js';
import { AssignRolesAction } from './application/actions/assign-roles.action.js';
import { ChangePasswordAction } from './application/actions/change-password.action.js';
import { CreateRoleAction } from './application/actions/create-role.action.js';
import { CreateUserAction } from './application/actions/create-user.action.js';
import { DeleteRoleAction } from './application/actions/delete-role.action.js';
import { DeleteUserAction } from './application/actions/delete-user.action.js';
import { LockUserAction } from './application/actions/lock-user.action.js';
import { LoginAction } from './application/actions/login.action.js';
import { LogoutAction } from './application/actions/logout.action.js';
import { RefreshSessionAction } from './application/actions/refresh-session.action.js';
import { RegisterAction } from './application/actions/register.action.js';
import { ResetPasswordAction } from './application/actions/reset-password.action.js';
import { RevokeSessionsAction } from './application/actions/revoke-sessions.action.js';
import { UnlockUserAction } from './application/actions/unlock-user.action.js';
import { UpdateRoleAction } from './application/actions/update-role.action.js';
import { UpdateUserAction } from './application/actions/update-user.action.js';
import { AuditLog } from './application/ports/audit-log.js';
import { PasswordHasher } from './application/ports/password-hasher.js';
import { RoleRepository } from './application/ports/role.repository.js';
import { SessionRepository } from './application/ports/session.repository.js';
import { Tokens } from './application/ports/tokens.js';
import { UserRepository } from './application/ports/user.repository.js';
import { GetAccessQuery } from './application/queries/get-access.query.js';
import { GetRoleQuery } from './application/queries/get-role.query.js';
import { GetUserQuery } from './application/queries/get-user.query.js';
import { ListRolesQuery } from './application/queries/list-roles.query.js';
import { ListUsersQuery } from './application/queries/list-users.query.js';
import { SessionIssuer } from './application/session-issuer.js';
import { SuperAdminKeeper } from './application/super-admin-keeper.js';
import { AdminRoleController } from './http/admin-role.controller.js';
import { AdminUserController } from './http/admin-user.controller.js';
import { AuthController } from './http/auth.controller.js';
import { AuthenticationGuard } from './http/guards/authentication.guard.js';
import { PermissionGuard } from './http/guards/permission.guard.js';
import { PrismaAuditLog } from './infrastructure/persistence/prisma-audit-log.js';
import { PrismaRoleRepository } from './infrastructure/persistence/prisma-role.repository.js';
import { PrismaSessionRepository } from './infrastructure/persistence/prisma-session.repository.js';
import { PrismaUserRepository } from './infrastructure/persistence/prisma-user.repository.js';
import { Argon2PasswordHasher } from './infrastructure/security/argon2-password-hasher.js';
import { JwtTokens } from './infrastructure/security/jwt-tokens.js';

const ACTIONS = [
  RegisterAction,
  LoginAction,
  RefreshSessionAction,
  LogoutAction,
  ChangePasswordAction,
  CreateUserAction,
  UpdateUserAction,
  DeleteUserAction,
  LockUserAction,
  UnlockUserAction,
  AssignRolesAction,
  ResetPasswordAction,
  RevokeSessionsAction,
  CreateRoleAction,
  UpdateRoleAction,
  DeleteRoleAction,
];
const QUERIES = [GetAccessQuery, ListUsersQuery, GetUserQuery, ListRolesQuery, GetRoleQuery];

@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        secret: config.get('JWT_SECRET', { infer: true }),
      }),
    }),
  ],
  controllers: [AuthController, AdminUserController, AdminRoleController],
  providers: [
    ...ACTIONS,
    ...QUERIES,
    SessionIssuer,
    SuperAdminKeeper,
    { provide: UserRepository, useClass: PrismaUserRepository },
    { provide: RoleRepository, useClass: PrismaRoleRepository },
    { provide: SessionRepository, useClass: PrismaSessionRepository },
    { provide: AuditLog, useClass: PrismaAuditLog },
    { provide: PasswordHasher, useClass: Argon2PasswordHasher },
    { provide: Tokens, useClass: JwtTokens },
    // For the whole application, in this order.
    { provide: APP_GUARD, useClass: AuthenticationGuard },
    { provide: APP_GUARD, useClass: PermissionGuard },
  ],
})
export class IdentityModule {}
