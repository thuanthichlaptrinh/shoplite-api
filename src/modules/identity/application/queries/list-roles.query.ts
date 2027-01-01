import { Injectable } from '@nestjs/common';
import type { Access } from '../../domain/access.js';
import type { Role } from '../../domain/role.js';
import { RoleRepository } from '../ports/role.repository.js';

@Injectable()
export class ListRolesQuery {
  constructor(private readonly roles: RoleRepository) {}

  execute(): Promise<Role[]> {
    return this.roles.findAll();
  }

  /** Only the roles that `actor` may give to somebody. */
  async assignableBy(actor: Access): Promise<Role[]> {
    return (await this.roles.findAll()).filter((role) => actor.mayAssign(role));
  }
}
