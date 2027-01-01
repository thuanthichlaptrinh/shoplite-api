import { Injectable } from '@nestjs/common';
import type { Page } from '../../../../shared/kernel/page.js';
import type { User } from '../../domain/user.js';
import type { ListUsersInput } from '../dto/identity.dto.js';
import { UserRepository } from '../ports/user.repository.js';

@Injectable()
export class ListUsersQuery {
  constructor(private readonly users: UserRepository) {}

  execute(input: ListUsersInput): Promise<Page<User>> {
    return this.users.list(input);
  }
}
