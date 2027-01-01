import { Injectable } from '@nestjs/common';
import { ResourceNotFoundException } from '../../../../shared/kernel/domain-exception.js';
import type { Role } from '../../domain/role.js';
import { RoleRepository } from '../ports/role.repository.js';

@Injectable()
export class GetRoleQuery {
  constructor(private readonly roles: RoleRepository) {}

  async execute(id: number): Promise<Role> {
    const role = await this.roles.findById(id);
    if (!role) {
      throw new ResourceNotFoundException('Role');
    }
    return role;
  }
}
