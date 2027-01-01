import { Injectable } from '@nestjs/common';
import { TransactionManager } from '../../../../shared/kernel/transaction-manager.js';
import type { DeleteCategoryInput } from '../dto/category.dto.js';
import { CategoryRepository } from '../ports/category.repository.js';

@Injectable()
export class DeleteCategoryAction {
  constructor(
    private readonly transaction: TransactionManager,
    private readonly categories: CategoryRepository,
  ) {}

  execute(input: DeleteCategoryInput): Promise<void> {
    return this.transaction.run(async () => {
      const tree = await this.categories.loadTreeForUpdate();
      tree.assertCanDelete(input.id);
      await this.categories.delete(input);
    });
  }
}
