import { Global, Module } from '@nestjs/common';
import { TransactionManager } from '../kernel/transaction-manager.js';
import { PrismaTransactionManager } from './prisma-transaction-manager.js';
import { PrismaService } from './prisma.service.js';

@Global()
@Module({
  providers: [
    PrismaService,
    PrismaTransactionManager,
    { provide: TransactionManager, useExisting: PrismaTransactionManager },
  ],
  exports: [PrismaTransactionManager, TransactionManager],
})
export class DatabaseModule {}
