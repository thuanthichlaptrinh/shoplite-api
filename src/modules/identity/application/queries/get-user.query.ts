import { Injectable } from '@nestjs/common';
import { ResourceNotFoundException } from '../../../../shared/kernel/domain-exception.js';
import type { User } from '../../domain/user.js';
import { AuditLog, type AuditRecord } from '../ports/audit-log.js';
import { SessionRepository } from '../ports/session.repository.js';
import { UserRepository } from '../ports/user.repository.js';

export interface UserDetail {
  user: User;
  activeSessions: number;
  recentChanges: AuditRecord[];
}

@Injectable()
export class GetUserQuery {
  constructor(
    private readonly users: UserRepository,
    private readonly sessions: SessionRepository,
    private readonly audit: AuditLog,
  ) {}

  async execute(id: number): Promise<UserDetail> {
    const user = await this.users.findById(id);
    if (!user) {
      throw new ResourceNotFoundException('User');
    }
    const [activeSessions, recentChanges] = await Promise.all([
      this.sessions.countActive(id),
      this.audit.recentOf('user', id),
    ]);
    return { user, activeSessions, recentChanges };
  }
}
