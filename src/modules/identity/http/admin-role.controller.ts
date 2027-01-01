import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  ApiDataListResponse,
  ApiDataResponse,
} from '../../../shared/http/api-response.decorator.js';
import { LockVersionRequest } from '../../../shared/http/lock-version.request.js';
import { ParseIdPipe } from '../../../shared/http/parse-id.pipe.js';
import { CreateRoleAction } from '../application/actions/create-role.action.js';
import { DeleteRoleAction } from '../application/actions/delete-role.action.js';
import { UpdateRoleAction } from '../application/actions/update-role.action.js';
import { GetRoleQuery } from '../application/queries/get-role.query.js';
import { ListRolesQuery } from '../application/queries/list-roles.query.js';
import type { Access } from '../domain/access.js';
import { PERMISSION_GROUPS } from '../domain/permission.js';
import { CurrentAccess } from '../public-api/current-user.decorator.js';
import { RequirePermission } from '../public-api/require-permission.decorator.js';
import { CreateRoleRequest, UpdateRoleRequest } from './requests/role.request.js';
import { PermissionGroupResource, RoleResource } from './resources/role.resource.js';

@ApiTags('admin/roles')
@Controller('admin')
export class AdminRoleController {
  constructor(
    private readonly listRoles: ListRolesQuery,
    private readonly getRole: GetRoleQuery,
    private readonly createRole: CreateRoleAction,
    private readonly updateRole: UpdateRoleAction,
    private readonly deleteRole: DeleteRoleAction,
  ) {}

  @Get('roles')
  @RequirePermission('role.view')
  @ApiDataListResponse(RoleResource)
  async list() {
    return (await this.listRoles.execute()).map(RoleResource.from);
  }

  /** The roles that the person who asks may give to somebody. */
  @Get('roles/assignable')
  @RequirePermission('user.assign_role')
  @ApiDataListResponse(RoleResource)
  async assignable(@CurrentAccess() actor: Access) {
    return (await this.listRoles.assignableBy(actor)).map(RoleResource.from);
  }

  @Get('roles/:id')
  @RequirePermission('role.view')
  @ApiDataResponse(RoleResource)
  async show(@Param('id', ParseIdPipe) id: number) {
    return RoleResource.from(await this.getRole.execute(id));
  }

  @Post('roles')
  @RequirePermission('role.manage')
  @ApiDataResponse(RoleResource, HttpStatus.CREATED)
  async create(@CurrentAccess() actor: Access, @Body() request: CreateRoleRequest) {
    return RoleResource.from(await this.createRole.execute(actor, request));
  }

  @Put('roles/:id')
  @RequirePermission('role.manage')
  @ApiDataResponse(RoleResource)
  async update(
    @CurrentAccess() actor: Access,
    @Param('id', ParseIdPipe) id: number,
    @Body() { lock_version: lockVersion, ...role }: UpdateRoleRequest,
  ) {
    return RoleResource.from(await this.updateRole.execute(actor, { ...role, id, lockVersion }));
  }

  @Delete('roles/:id')
  @RequirePermission('role.manage')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentAccess() actor: Access,
    @Param('id', ParseIdPipe) id: number,
    @Query() request: LockVersionRequest,
  ) {
    await this.deleteRole.execute(actor, { id, lockVersion: request.lock_version });
  }

  /** Everything a role can be allowed to do. */
  @Get('permissions')
  @RequirePermission('role.view')
  @ApiDataListResponse(PermissionGroupResource)
  permissions() {
    return PERMISSION_GROUPS;
  }
}
