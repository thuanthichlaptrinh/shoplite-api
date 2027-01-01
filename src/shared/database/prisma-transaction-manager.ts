import { AsyncLocalStorage } from 'node:async_hooks';
import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { TransactionManager } from '../kernel/transaction-manager.js';
import { PrismaService } from './prisma.service.js';

@Injectable()
export class PrismaTransactionManager extends TransactionManager {
  private readonly current = new AsyncLocalStorage<Prisma.TransactionClient>();

  constructor(private readonly prisma: PrismaService) {
    super();
  }

  /** What repositories query with: the open transaction, or the plain client outside of one. */
  get client(): Prisma.TransactionClient {
    return this.current.getStore() ?? this.prisma;
  }

  get isActive(): boolean {
    return this.current.getStore() !== undefined;
  }

  /** A nested call joins the transaction that is already open. */
  run<T>(work: () => Promise<T>): Promise<T> {
    return this.isActive
      ? work()
      : this.prisma.$transaction((tx) => this.current.run(tx, () => work()));
  }
}
