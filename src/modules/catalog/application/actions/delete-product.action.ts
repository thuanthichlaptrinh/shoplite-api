import { Injectable } from '@nestjs/common';
import { ResourceNotFoundException } from '../../../../shared/kernel/domain-exception.js';
import { TransactionManager } from '../../../../shared/kernel/transaction-manager.js';
import type { DeleteProductInput } from '../dto/product.dto.js';
import { ProductRepository } from '../ports/product.repository.js';

@Injectable()
export class DeleteProductAction {
  constructor(
    private readonly transaction: TransactionManager,
    private readonly products: ProductRepository,
  ) {}

  execute(input: DeleteProductInput): Promise<void> {
    return this.transaction.run(async () => {
      if (!(await this.products.findById(input.id))) {
        throw new ResourceNotFoundException('Product');
      }
      await this.products.delete(input);
    });
  }
}
