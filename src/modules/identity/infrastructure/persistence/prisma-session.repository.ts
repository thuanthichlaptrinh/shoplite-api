import { Injectable } from '@nestjs/common';
import { PrismaTransactionManager } from '../../../../shared/database/prisma-transaction-manager.js';
import { SessionRepository, type Session } from '../../application/ports/session.repository.js';

@Injectable()
export class PrismaSessionRepository extends SessionRepository {
  constructor(private readonly transaction: PrismaTransactionManager) {
    super();
  }

  findByHash(tokenHash: string): Promise<Session | null> {
    return this.table.findUnique({ where: { tokenHash }, omit: { tokenHash: true } });
  }

  async open(data: Parameters<SessionRepository['open']>[0]): Promise<void> {
    await this.table.create({ data });
  }

  async markUsed(id: number): Promise<void> {
    await this.table.update({ where: { id }, data: { usedAt: new Date() } });
  }

  async revokeFamily(familyId: string): Promise<void> {
    await this.table.updateMany({
      where: { familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAllOf(userId: number): Promise<void> {
    await this.table.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  countActive(userId: number): Promise<number> {
    return this.table.count({
      where: { userId, usedAt: null, revokedAt: null, expiresAt: { gt: new Date() } },
    });
  }

  private get table() {
    return this.transaction.client.refreshToken;
  }
}
