import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  ApiDataResponse,
  ApiPaginatedResponse,
} from '../../../shared/http/api-response.decorator.js';
import { PaginatedResult } from '../../../shared/http/envelope.interceptor.js';
import { LockVersionRequest } from '../../../shared/http/lock-version.request.js';
import { ParseIdPipe } from '../../../shared/http/parse-id.pipe.js';
import { AssignRolesAction } from '../application/actions/assign-roles.action.js';
import { CreateUserAction } from '../application/actions/create-user.action.js';
import { DeleteUserAction } from '../application/actions/delete-user.action.js';
import { LockUserAction } from '../application/actions/lock-user.action.js';
import { ResetPasswordAction } from '../application/actions/reset-password.action.js';
import { RevokeSessionsAction } from '../application/actions/revoke-sessions.action.js';
import { UnlockUserAction } from '../application/actions/unlock-user.action.js';
import { UpdateUserAction } from '../application/actions/update-user.action.js';
import { GetUserQuery } from '../application/queries/get-user.query.js';
import { ListUsersQuery } from '../application/queries/list-users.query.js';
import type { Access } from '../domain/access.js';
import { CurrentAccess } from '../public-api/current-user.decorator.js';
import { RequirePermission } from '../public-api/require-permission.decorator.js';
import {
  AssignRolesRequest,
  CreateUserRequest,
  ListUsersRequest,
  LockUserRequest,
  UpdateUserRequest,
} from './requests/user.request.js';
import {
  NewUserResource,
  TemporaryPasswordResource,
  UserDetailResource,
  UserResource,
} from './resources/user.resource.js';

@ApiTags('admin/users')
@Controller('admin/users')
export class AdminUserController {
  constructor(
    private readonly listUsers: ListUsersQuery,
    private readonly getUser: GetUserQuery,
    private readonly createUser: CreateUserAction,
    private readonly updateUser: UpdateUserAction,
    private readonly deleteUser: DeleteUserAction,
    private readonly lockUser: LockUserAction,
    private readonly unlockUser: UnlockUserAction,
    private readonly assignRoles: AssignRolesAction,
    private readonly resetPassword: ResetPasswordAction,
    private readonly revokeSessions: RevokeSessionsAction,
  ) {}

  @Get()
  @RequirePermission('user.view')
  @ApiPaginatedResponse(UserResource)
  async list(@Query() request: ListUsersRequest) {
    const page = await this.listUsers.execute({
      page: request.page,
      perPage: request.per_page,
      keyword: request.keyword,
      roleId: request.role_id,
      status: request.status,
      sort: request.sort,
    });
    return PaginatedResult.of(page, UserResource.from);
  }

  @Get(':id')
  @RequirePermission('user.view')
  @ApiDataResponse(UserDetailResource)
  async show(@Param('id', ParseIdPipe) id: number) {
    return UserDetailResource.fromDetail(await this.getUser.execute(id));
  }

  /** Creates an account for staff, with a temporary password. */
  @Post()
  @RequirePermission(['user.manage', 'user.assign_role'])
  @Header('Cache-Control', 'no-store')
  @ApiDataResponse(NewUserResource, HttpStatus.CREATED)
  async create(
    @CurrentAccess() actor: Access,
    @Body() request: CreateUserRequest,
  ): Promise<NewUserResource> {
    const { user, temporaryPassword } = await this.createUser.execute(actor, {
      email: request.email,
      fullName: request.full_name,
      roleIds: request.role_ids,
    });
    return Object.assign(UserResource.from(user), { temporary_password: temporaryPassword });
  }

  @Put(':id')
  @RequirePermission('user.manage')
  @ApiDataResponse(UserResource)
  async update(
    @CurrentAccess() actor: Access,
    @Param('id', ParseIdPipe) id: number,
    @Body() request: UpdateUserRequest,
  ) {
    const user = await this.updateUser.execute(actor, {
      id,
      email: request.email,
      fullName: request.full_name,
      lockVersion: request.lock_version,
    });
    return UserResource.from(user);
  }

  @Delete(':id')
  @RequirePermission('user.manage')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentAccess() actor: Access,
    @Param('id', ParseIdPipe) id: number,
    @Query() request: LockVersionRequest,
  ) {
    await this.deleteUser.execute(actor, { id, lockVersion: request.lock_version });
  }

  /** Signs the person out everywhere. */
  @Post(':id/lock')
  @RequirePermission('user.manage')
  @HttpCode(HttpStatus.OK)
  @ApiDataResponse(UserResource)
  async lock(
    @CurrentAccess() actor: Access,
    @Param('id', ParseIdPipe) id: number,
    @Body() { reason }: LockUserRequest,
  ) {
    return UserResource.from(await this.lockUser.execute(actor, { id, reason }));
  }

  @Post(':id/unlock')
  @RequirePermission('user.manage')
  @HttpCode(HttpStatus.OK)
  @ApiDataResponse(UserResource)
  async unlock(@CurrentAccess() actor: Access, @Param('id', ParseIdPipe) id: number) {
    return UserResource.from(await this.unlockUser.execute(actor, id));
  }

  /** Replaces the staff roles. BUYER and SELLER stay as they are. */
  @Put(':id/roles')
  @RequirePermission('user.assign_role')
  @ApiDataResponse(UserResource)
  async setRoles(
    @CurrentAccess() actor: Access,
    @Param('id', ParseIdPipe) id: number,
    @Body() request: AssignRolesRequest,
  ) {
    const user = await this.assignRoles.execute(actor, {
      id,
      roleIds: request.role_ids,
      lockVersion: request.lock_version,
    });
    return UserResource.from(user);
  }

  @Post(':id/reset-password')
  @RequirePermission('user.manage')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @ApiDataResponse(TemporaryPasswordResource)
  async renewPassword(
    @CurrentAccess() actor: Access,
    @Param('id', ParseIdPipe) id: number,
  ): Promise<TemporaryPasswordResource> {
    return { temporary_password: await this.resetPassword.execute(actor, id) };
  }

  @Post(':id/revoke-sessions')
  @RequirePermission('user.manage')
  @HttpCode(HttpStatus.NO_CONTENT)
  async signOut(@CurrentAccess() actor: Access, @Param('id', ParseIdPipe) id: number) {
    await this.revokeSessions.execute(actor, id);
  }
}
