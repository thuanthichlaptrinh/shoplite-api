import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../../../generated/prisma/client.js';
import { PrismaTransactionManager } from '../../../../shared/database/prisma-transaction-manager.js';
import { AuditLog, type AuditEntry, type AuditRecord } from '../../application/ports/audit-log.js';

const RECENT = 10;

@Injectable()
export class PrismaAuditLog extends AuditLog {
  constructor(private readonly transaction: PrismaTransactionManager) {
    super();
  }

  async record({ before, after, ...entry }: AuditEntry): Promise<void> {
    this.transaction.assertActive();
    await this.transaction.client.auditLog.create({
      data: {
        ...entry,
        before: before as Prisma.InputJsonObject | undefined,
        after: after as Prisma.InputJsonObject | undefined,
      },
    });
  }

  async recentOf(targetType: AuditEntry['targetType'], targetId: number): Promise<AuditRecord[]> {
    const rows = await this.transaction.client.auditLog.findMany({
      where: { targetType, targetId },
      include: { actor: { select: { fullName: true } } },
      orderBy: { id: 'desc' },
      take: RECENT,
    });
    return rows.map(({ action, actor, reason, createdAt }) => ({
      action,
      actorName: actor.fullName,
      reason,
      createdAt,
    }));
  }
}
